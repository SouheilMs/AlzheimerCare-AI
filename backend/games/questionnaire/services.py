from __future__ import annotations

import unicodedata
import calendar
from dataclasses import dataclass
from datetime import date
from typing import Mapping, Sequence

from django.utils import timezone

from games.models import Difficulty, GameType, PersonalReferenceProfile
from games.questionnaire.questions import QUESTIONS, Question
from games.services import ScoreBreakdown, compute_score
from patients.models import PatientProfile

_WEEKDAYS = ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")
_MONTHS = (
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
)


@dataclass(frozen=True)
class PublicQuestion:
    id: str
    text: str
    answer_type: str
    options: tuple[str, ...]
    hint: str

    def as_dict(self) -> dict[str, object]:
        return {
            "id": self.id,
            "text": self.text,
            "answer_type": self.answer_type,
            "options": list(self.options),
            "hint": self.hint,
        }


def _expected(question: Question, profile: PersonalReferenceProfile | None, today: date) -> str:
    if question.key == "current_year":
        return str(today.year)
    if question.key == "current_month":
        return _MONTHS[today.month - 1]
    if question.key == "current_weekday":
        return _WEEKDAYS[today.weekday()]
    if question.key == "current_day_number":
        return str(today.day)
    if question.key == "current_date":
        return today.isoformat()
    if question.key == "current_month_number":
        return str(today.month)
    if question.key == "tomorrow_weekday":
        return _WEEKDAYS[(today.weekday() + 1) % 7]
    if question.key == "month_part":
        return "début" if today.day <= 10 else "milieu" if today.day <= 20 else "fin"
    if question.key == "current_quarter":
        quarter = (today.month - 1) // 3 + 1
        return "1er trimestre" if quarter == 1 else f"{quarter}e trimestre"
    if question.key == "current_half_year":
        return "première moitié" if today.month <= 6 else "seconde moitié"
    if question.key == "days_in_current_month":
        return str(calendar.monthrange(today.year, today.month)[1])
    if question.key == "current_decade":
        decade = today.year // 10 * 10
        return str(decade)
    if question.key == "marital_status" and profile is not None:
        value = _normalise(getattr(profile, question.profile_field or "") or "")
        return "Oui" if value in ("oui", "marie", "marie e", "mariee", "married", "true") else "Non"
    if question.key == "housing_type" and profile is not None:
        value = _normalise(getattr(profile, question.profile_field or "") or "")
        if value in ("maison", "house"):
            return "Maison"
        if value in ("appartement", "apartment", "flat"):
            return "Appartement"
        return "Autre"
    if question.key == "current_season":
        month = today.month
        return "hiver" if month in (12, 1, 2) else "printemps" if month in (3, 4, 5) else "été" if month in (6, 7, 8) else "automne"
    if profile is None or question.profile_field is None:
        return ""
    return str(getattr(profile, question.profile_field) or "")


def _normalise(value: object) -> str:
    decomposed = unicodedata.normalize("NFKD", str(value))
    without_accents = "".join(char for char in decomposed if not unicodedata.combining(char))
    words = "".join(char if char.isalnum() else " " for char in without_accents.casefold())
    return " ".join(words.strip().split())


def _distance(left: str, right: str) -> int:
    previous = list(range(len(right) + 1))
    for row, left_char in enumerate(left, start=1):
        current = [row]
        for column, right_char in enumerate(right, start=1):
            current.append(min(current[-1] + 1, previous[column] + 1, previous[column - 1] + (left_char != right_char)))
        previous = current
    return previous[-1]


def _matches(answer: object, expected: str, question: Question) -> float:
    normalized_expected = _normalise(expected)
    if question.answer_type == "names_list":
        expected_names = {_normalise(name) for name in expected.replace(";", ",").split(",") if name.strip()}
        given_names = answer if isinstance(answer, Sequence) and not isinstance(answer, (str, bytes)) else str(answer).replace(";", ",").split(",")
        given = [_normalise(name) for name in given_names if str(name).strip()]
        if not expected_names:
            return 0.0
        remaining = set(expected_names)
        matched = 0
        for name in given:
            match = next(
                (
                    expected_name
                    for expected_name in remaining
                    if _distance(name, expected_name) <= (2 if len(expected_name) > 5 else 1)
                ),
                None,
            )
            if match is not None:
                matched += 1
                remaining.remove(match)
        return min(1.0, matched / len(expected_names))
    normalized_answer = _normalise(answer)
    if normalized_answer == normalized_expected:
        return 1.0
    if question.answer_type == "text" and len(normalized_expected) > 2:
        if _distance(normalized_answer, normalized_expected) <= (2 if len(normalized_expected) > 5 else 1):
            return 1.0
    return 0.0


def _available_questions(patient: PatientProfile, difficulty: str, today: date) -> list[Question]:
    # Assumption: profile-backed questions are shown only at their assigned level; time questions remain available at every level.
    try:
        profile = patient.reference_profile
    except PersonalReferenceProfile.DoesNotExist:
        profile = None
    available: list[Question] = []
    for question in QUESTIONS:
        if question.difficulty != difficulty and not (question.profile_field is None and question.difficulty == Difficulty.EASY):
            continue
        if question.profile_field is not None and not _expected(question, profile, today).strip():
            continue
        available.append(question)
    return available


def build_questionnaire(patient: PatientProfile, difficulty: str) -> list[PublicQuestion]:
    if difficulty not in Difficulty.values:
        raise ValueError("Unsupported difficulty")
    # Assumption: temporal prompts use Django's configured timezone; patient-local time is not modeled.
    today = timezone.localdate()
    public_questions: list[PublicQuestion] = []
    for question in _available_questions(patient, difficulty, today)[:20]:
        options = question.options
        if question.key == "current_year":
            options = tuple(str(year) for year in (today.year - 1, today.year, today.year + 1))
        elif question.key == "current_day_number":
            options = tuple(str(day) for day in range(1, 32))
        elif question.key == "current_date":
            options = tuple(date.fromordinal(today.toordinal() + offset).isoformat() for offset in (-1, 0, 1))
        elif question.key == "current_month_number":
            options = tuple(str(month) for month in range(1, 13))
        elif question.key == "current_decade":
            current_decade = today.year // 10 * 10
            options = tuple(str(year) for year in (current_decade - 10, current_decade, current_decade + 10))
        public_questions.append(
            PublicQuestion(
                id=question.key,
                text=question.text_fr,
                answer_type=question.answer_type,
                options=options,
                hint=question.hint_fr if difficulty != Difficulty.HARD else "",
            )
        )
    return public_questions


def evaluate_answers(
    patient: PatientProfile,
    difficulty: str,
    answers: Mapping[str, object],
    duration_seconds: int = 0,
) -> ScoreBreakdown:
    if difficulty not in Difficulty.values or not isinstance(answers, Mapping):
        raise ValueError("Invalid questionnaire submission")
    today = timezone.localdate()
    questions = _available_questions(patient, difficulty, today)[:20]
    profile = _profile_for(patient)
    expected_by_key = {question.key: _expected(question, profile, today) for question in questions}
    allowed = {question.key: question for question in questions}
    if any(key not in allowed for key in answers):
        raise ValueError("Unknown questionnaire question")
    totals: dict[str, dict[str, int]] = {}
    question_results: dict[str, str] = {}
    earned = 0.0
    attempted = 0
    errors = 0
    for key, question in allowed.items():
        category = question.category
        category_counts = totals.setdefault(category, {"correct": 0, "partial": 0, "incorrect": 0, "passed": 0})
        if key not in answers or answers[key] is None or answers[key] == "":
            category_counts["passed"] += 1
            question_results[key] = "passed"
            continue
        attempted += 1
        result = _matches(answers[key], expected_by_key[key], question)
        if result >= 1:
            category_counts["correct"] += 1
            question_results[key] = "correct"
            earned += 1
        elif result > 0:
            category_counts["partial"] += 1
            question_results[key] = "partial"
            earned += result
        else:
            category_counts["incorrect"] += 1
            question_results[key] = "incorrect"
            errors += 1
    # Passed questions are excluded from the denominator, so passing never reduces a score.
    denominator = max(attempted, 1)
    raw = {
        "succeeded": round(earned * 100),
        "total": denominator * 100,
        "errors": errors,
        "duration_seconds": max(0, duration_seconds),
    }
    breakdown = compute_score(GameType.PERSONAL_QUESTIONNAIRE, difficulty, raw)
    return ScoreBreakdown(
        score=breakdown.score,
        accuracy=earned / denominator,
        items_succeeded=round(earned),
        items_total=len(questions),
        category_results={**totals, "question_results": question_results},
    )


def _profile_for(patient: PatientProfile) -> PersonalReferenceProfile | None:
    try:
        return patient.reference_profile
    except PersonalReferenceProfile.DoesNotExist:
        return None
