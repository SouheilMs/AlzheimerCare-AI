from datetime import timedelta

import pytest
from django.utils import timezone

from accounts.models import User, UserRole
from games.models import Difficulty, GameSession, GameType
from games.services import compute_score, get_progress, suggest_next_difficulty
from patients.models import PatientProfile

pytestmark = pytest.mark.django_db


@pytest.fixture
def patient():
    user = User.objects.create_user("games@example.com", role=UserRole.PATIENT)
    return PatientProfile.objects.create(user=user, pseudonym="games-patient")


def _raw(game_type=GameType.MEMORY_PAIRS, succeeded=4, total=6, errors=0, duration=30):
    score_keys = {
        GameType.MEMORY_PAIRS: ("pairs_found", "pairs_total"),
        GameType.SEQUENCE_RECALL: ("sequence_recalled", "sequence_length"),
        GameType.WORD_RECALL: ("words_recalled", "words_total"),
    }
    success_key, total_key = score_keys[game_type]
    return {
        success_key: succeeded,
        total_key: total,
        "errors": errors,
        "duration_seconds": duration,
    }


@pytest.mark.parametrize("difficulty", list(Difficulty.values))
def test_compute_score_stays_within_bounds(difficulty):
    breakdown = compute_score(GameType.MEMORY_PAIRS, difficulty, _raw())
    assert 0 <= breakdown.score <= 100
    assert breakdown.accuracy == pytest.approx(4 / 6)


def test_compute_score_applies_difficulty_and_handles_extremes():
    raw = _raw(succeeded=4, total=10, duration=100)
    easy = compute_score(GameType.MEMORY_PAIRS, Difficulty.EASY, raw).score
    hard = compute_score(GameType.MEMORY_PAIRS, Difficulty.HARD, raw).score
    assert hard > easy

    all_wrong = compute_score(
        GameType.WORD_RECALL,
        Difficulty.HARD,
        _raw(GameType.WORD_RECALL, succeeded=0, total=5, errors=20, duration=10**9),
    )
    assert all_wrong.score == 0

    perfect = compute_score(
        GameType.SEQUENCE_RECALL,
        Difficulty.HARD,
        _raw(GameType.SEQUENCE_RECALL, succeeded=8, total=8, errors=0, duration=0),
    )
    assert perfect.score == 100


@pytest.mark.parametrize(
    ("scores", "expected_trend"),
    [
        ([75, 80, 50, 55], "improving"),
        ([65, 65, 60, 70], "stable"),
        ([45, 50, 65, 70], "declining"),
    ],
)
def test_get_progress_aggregates_weeks_and_tendency(patient, scores, expected_trend):
    now = timezone.now()
    base_week = now.date() - timedelta(days=now.weekday())
    for week_offset, score in zip([1, 3, 5, 7], scores):
        session = GameSession.objects.create(
            patient=patient,
            game_type=GameType.MEMORY_PAIRS,
            difficulty=Difficulty.EASY,
            score=score,
            accuracy=score / 100,
            duration_seconds=60,
            errors=1,
            items_total=6,
        )
        played_at = timezone.make_aware(
            timezone.datetime.combine(base_week - timedelta(weeks=week_offset), timezone.datetime.min.time())
        )
        GameSession.objects.filter(pk=session.pk).update(played_at=played_at)

    progress = get_progress(patient, GameType.MEMORY_PAIRS, period_days=90).games[0]
    assert progress.sessions == 4
    assert len(progress.weekly) == 4
    assert progress.trend == expected_trend
    assert progress.difficulties[0].best_score == max(scores)


def test_get_progress_without_sessions_is_empty_valid_summary(patient):
    summary = get_progress(patient, period_days=30)
    assert summary.period_days == 30
    assert len(summary.games) == len(GameType)
    assert all(game.sessions == 0 and game.weekly == [] for game in summary.games)


@pytest.mark.parametrize(
    ("difficulty", "scores", "expected"),
    [
        (Difficulty.EASY, [80, 90, 85], Difficulty.MEDIUM),
        (Difficulty.MEDIUM, [20, 35, 40], Difficulty.EASY),
        (Difficulty.MEDIUM, [50, 60, 55], Difficulty.MEDIUM),
    ],
)
def test_suggest_next_difficulty(patient, difficulty, scores, expected):
    for score in scores:
        GameSession.objects.create(
            patient=patient,
            game_type=GameType.MEMORY_PAIRS,
            difficulty=difficulty,
            score=score,
            accuracy=score / 100,
            duration_seconds=60,
            errors=1,
            items_total=6,
        )
    assert suggest_next_difficulty(patient, GameType.MEMORY_PAIRS) == expected


def test_compute_score_rejects_invalid_counts():
    with pytest.raises(ValueError):
        compute_score(GameType.MEMORY_PAIRS, Difficulty.EASY, _raw(succeeded=7, total=6))
