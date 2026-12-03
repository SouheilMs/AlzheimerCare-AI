from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from statistics import mean
from typing import Literal, Mapping

from django.utils import timezone

from games.models import Difficulty, GameSession, GameType
from patients.models import PatientProfile

Trend = Literal["improving", "stable", "declining"]

_RESULT_KEYS: dict[str, tuple[str, str]] = {
    GameType.MEMORY_PAIRS: ("pairs_found", "pairs_total"),
    GameType.SEQUENCE_RECALL: ("sequence_recalled", "sequence_length"),
    GameType.WORD_RECALL: ("words_recalled", "words_total"),
    GameType.SUDOKU: ("succeeded", "total"),
    GameType.PERSONAL_QUESTIONNAIRE: ("succeeded", "total"),
}
_DIFFICULTY_MULTIPLIERS = {
    Difficulty.EASY: 1.0,
    Difficulty.MEDIUM: 1.15,
    Difficulty.HARD: 1.3,
}


@dataclass(frozen=True)
class ScoreBreakdown:
    score: int
    accuracy: float
    items_succeeded: int
    items_total: int
    category_results: Mapping[str, object] = field(default_factory=dict)


@dataclass(frozen=True)
class WeeklyPoint:
    week_start: date
    average_score: float
    sessions: int


@dataclass(frozen=True)
class DifficultyProgress:
    difficulty: str
    sessions: int
    best_score: int | None
    average_score: float | None
    last_session: GameSession | None
    weekly: list[WeeklyPoint]
    trend: Trend


@dataclass(frozen=True)
class GameProgress:
    game_type: str
    sessions: int
    best_score: int | None
    average_score: float | None
    last_session: GameSession | None
    weekly: list[WeeklyPoint]
    trend: Trend
    difficulties: list[DifficultyProgress]
    category_summary: dict[str, dict[str, int]] = field(default_factory=dict)


@dataclass(frozen=True)
class ProgressSummary:
    period_days: int
    games: list[GameProgress]


def _result_counts(game_type: str, raw_result: Mapping[str, object]) -> tuple[int, int]:
    try:
        success_key, total_key = _RESULT_KEYS[game_type]
        succeeded = int(raw_result[success_key])
        total = int(raw_result[total_key])
    except (KeyError, TypeError, ValueError) as error:
        raise ValueError("Invalid raw_result for the selected game type") from error
    if total < 1 or succeeded < 0 or succeeded > total:
        raise ValueError("raw_result item counts are out of range")
    return succeeded, total


def compute_score(game_type: str, difficulty: str, raw_result: Mapping[str, object]) -> ScoreBreakdown:
    """Calculate score as accuracy minus errors plus a bounded time bonus, then difficulty multiplier.

    Base score is accuracy * 100. Each error deducts 2 points (up to 30 points),
    completion faster than the target of 10 seconds per item adds up to 10 points,
    and the difficulty multiplier is 1.0 / 1.15 / 1.3. Final scores are clamped
    to 0-100. A zero or very long duration earns no time bonus.
    """
    if game_type not in _RESULT_KEYS or difficulty not in _DIFFICULTY_MULTIPLIERS:
        raise ValueError("Unsupported game type or difficulty")

    succeeded, total = _result_counts(game_type, raw_result)
    try:
        errors = int(raw_result["errors"])
        duration_seconds = int(raw_result["duration_seconds"])
    except (KeyError, TypeError, ValueError) as error:
        raise ValueError("raw_result must include errors and duration_seconds") from error
    if errors < 0 or duration_seconds < 0:
        raise ValueError("errors and duration_seconds cannot be negative")

    accuracy = succeeded / total
    error_penalty = min(errors * 2, 30)
    target_duration = total * 10
    time_bonus = (
        0.0
        if game_type == GameType.PERSONAL_QUESTIONNAIRE
        or (game_type == GameType.SUDOKU and difficulty == Difficulty.EASY)
        else max(0.0, 10.0 * (1 - duration_seconds / target_duration))
    )
    adjusted = (accuracy * 100 - error_penalty + time_bonus) * _DIFFICULTY_MULTIPLIERS[difficulty]
    return ScoreBreakdown(
        score=max(0, min(100, round(adjusted))),
        accuracy=accuracy,
        items_succeeded=succeeded,
        items_total=total,
    )


def record_session(patient: PatientProfile, payload: Mapping[str, object]) -> GameSession:
    game_type = str(payload["game_type"])
    difficulty = str(payload["difficulty"])
    raw_result = payload["raw_result"]
    if not isinstance(raw_result, Mapping):
        raise ValueError("raw_result must be an object")

    breakdown = compute_score(game_type, difficulty, raw_result)
    return GameSession.objects.create(
        patient=patient,
        game_type=game_type,
        difficulty=difficulty,
        score=breakdown.score,
        accuracy=breakdown.accuracy,
        duration_seconds=int(raw_result["duration_seconds"]),
        errors=int(raw_result["errors"]),
        items_total=breakdown.items_total,
        completed=True,
        raw_result=dict(raw_result),
    )


def _weekly_points(sessions: list[GameSession]) -> list[WeeklyPoint]:
    grouped: dict[date, list[int]] = {}
    for session in sessions:
        local_date = timezone.localtime(session.played_at).date()
        week_start = local_date - timedelta(days=local_date.weekday())
        grouped.setdefault(week_start, []).append(session.score)
    return [
        WeeklyPoint(week_start=week, average_score=round(mean(scores), 2), sessions=len(scores))
        for week, scores in sorted(grouped.items())
    ]


def _trend(sessions: list[GameSession], now: datetime) -> Trend:
    current_week = timezone.localtime(now).date()
    current_week -= timedelta(days=current_week.weekday())
    weekly_scores: dict[date, list[int]] = {}
    for session in sessions:
        session_date = timezone.localtime(session.played_at).date()
        week_start = session_date - timedelta(days=session_date.weekday())
        weekly_scores.setdefault(week_start, []).append(session.score)
    recent_scores: list[float] = []
    previous_scores: list[float] = []
    for week_start, scores in weekly_scores.items():
        week_offset = (current_week - week_start).days // 7
        if 0 <= week_offset < 4:
            recent_scores.append(mean(scores))
        elif 4 <= week_offset < 8:
            previous_scores.append(mean(scores))
    if not recent_scores or not previous_scores:
        return "stable"
    difference = mean(recent_scores) - mean(previous_scores)
    if difference > 5:
        return "improving"
    if difference < -5:
        return "declining"
    return "stable"


def _progress_for_sessions(
    difficulty: str | None,
    sessions: list[GameSession],
    now: datetime,
) -> tuple[int, int | None, float | None, GameSession | None, list[WeeklyPoint], Trend]:
    filtered = [s for s in sessions if difficulty is None or s.difficulty == difficulty]
    if not filtered:
        return 0, None, None, None, [], "stable"
    return (
        len(filtered),
        max(s.score for s in filtered),
        round(mean(s.score for s in filtered), 2),
        filtered[0],
        _weekly_points(filtered),
        _trend(filtered, now),
    )


def get_progress(
    patient: PatientProfile,
    game_type: str | None = None,
    period_days: int = 90,
) -> ProgressSummary:
    now = timezone.now()
    sessions = list(
        GameSession.objects.filter(
            patient=patient,
            completed=True,
            played_at__gte=now - timedelta(days=period_days),
        )
        .order_by("-played_at")
    )
    game_types = [game_type] if game_type else [choice.value for choice in GameType]
    games: list[GameProgress] = []
    for selected_type in game_types:
        game_sessions = [s for s in sessions if s.game_type == selected_type]
        count, best, average, last, weekly, trend = _progress_for_sessions(
            None, game_sessions, now
        )
        difficulties: list[DifficultyProgress] = []
        for selected_difficulty in Difficulty:
            d_count, d_best, d_average, d_last, d_weekly, d_trend = _progress_for_sessions(
                selected_difficulty.value, game_sessions, now
            )
            difficulties.append(
                DifficultyProgress(
                    difficulty=selected_difficulty.value,
                    sessions=d_count,
                    best_score=d_best,
                    average_score=d_average,
                    last_session=d_last,
                    weekly=d_weekly,
                    trend=d_trend,
                )
            )
        category_summary: dict[str, dict[str, int]] = {}
        for session in game_sessions:
            categories = session.raw_result.get("categories", {})
            if not isinstance(categories, dict):
                continue
            for category, values in categories.items():
                if not isinstance(values, dict):
                    continue
                totals = category_summary.setdefault(category, {})
                for result, category_count in values.items():
                    if result in ("correct", "partial", "incorrect", "passed") and type(category_count) is int:
                        totals[result] = totals.get(result, 0) + category_count
        games.append(
            GameProgress(
                game_type=selected_type,
                sessions=count,
                best_score=best,
                average_score=average,
                last_session=last,
                weekly=weekly,
                trend=trend,
                difficulties=difficulties,
                category_summary=category_summary,
            )
        )
    return ProgressSummary(period_days=period_days, games=games)


def suggest_next_difficulty(patient: PatientProfile, game_type: str) -> str:
    recent = list(
        GameSession.objects.filter(patient=patient, game_type=game_type, completed=True)
        .order_by("-played_at")[:3]
    )
    if not recent:
        return Difficulty.EASY
    average = mean(session.score for session in recent)
    levels = [Difficulty.EASY, Difficulty.MEDIUM, Difficulty.HARD]
    current = levels.index(Difficulty(recent[0].difficulty))
    if average >= 80 and current < len(levels) - 1:
        current += 1
    elif average <= 40 and current > 0:
        current -= 1
    return levels[current]
