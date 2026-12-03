import time

import pytest
from cryptography.fernet import Fernet
from django.conf import settings
from django.db import connection
from rest_framework.test import APIClient

from accounts.models import User, UserRole
from audit_logs.models import AuditLog
from doctors.models import DoctorProfile
from games.models import GameSession, GameType, PersonalReferenceProfile
from games.questionnaire.questions import QUESTIONS
from games.questionnaire.services import build_questionnaire, evaluate_answers
from games.services import get_progress, suggest_next_difficulty
from games.sudoku.generator import count_solutions, generate_puzzle, sudoku_shape
from games.sudoku.views import _decode, _encode
from patients.models import DoctorPatientAssignment, PatientProfile

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def encryption_key(settings):
    settings.PERSONAL_REFERENCE_ENCRYPTION_KEY = Fernet.generate_key().decode("ascii")


def _patient(email="patient@example.com", pseudonym="patient"):
    user = User.objects.create_user(email, role=UserRole.PATIENT)
    return PatientProfile.objects.create(user=user, pseudonym=pseudonym)


def _doctor(email="doctor@example.com"):
    user = User.objects.create_user(email, role=UserRole.DOCTOR)
    return DoctorProfile.objects.create(user=user, license_number=f"LICENSE-{email}")


def _valid_complete_grid(grid, solution, box_rows, box_columns):
    size = len(grid)
    expected = set(range(1, size + 1))
    assert all(set(row) == expected for row in solution)
    assert all({solution[row][column] for row in range(size)} == expected for column in range(size))
    for row in range(0, size, box_rows):
        for column in range(0, size, box_columns):
            block = {
                solution[r][c]
                for r in range(row, row + box_rows)
                for c in range(column, column + box_columns)
            }
            assert block == expected


@pytest.mark.parametrize("difficulty", ["easy", "medium", "hard"])
def test_sudoku_generation_is_reproducible_valid_and_unique(difficulty):
    puzzle, solution = generate_puzzle(difficulty, seed=9271)
    replay, replay_solution = generate_puzzle(difficulty, seed=9271)
    size, box_rows, box_columns = sudoku_shape(difficulty)
    assert puzzle == replay
    assert solution == replay_solution
    assert len(puzzle) == size
    _valid_complete_grid(puzzle, solution, box_rows, box_columns)
    assert count_solutions([row[:] for row in puzzle], box_rows, box_columns) == 1


def test_reference_profile_access_permissions_and_audit_entries():
    patient_a = _patient(pseudonym="patient-a")
    patient_b = _patient("other@example.com", "patient-b")
    client = APIClient()
    client.force_authenticate(patient_a.user)
    url = f"/api/patients/{patient_b.pk}/reference-profile/"
    assert client.get(url).status_code == 403
    assert AuditLog.objects.filter(action="permission_denied_sensitive_object").exists()

    doctor = _doctor()
    client.force_authenticate(doctor.user)
    assert client.get(f"/api/patients/{patient_a.pk}/reference-profile/").status_code == 403

    admin = User.objects.create_user("admin@example.com", role=UserRole.ADMIN)
    client.force_authenticate(admin)
    assert client.get(f"/api/patients/{patient_a.pk}/reference-profile/").status_code == 403
    assert client.put(
        f"/api/patients/{patient_a.pk}/reference-profile/",
        {"first_name": "Amine"},
        format="json",
    ).status_code == 403


def test_assigned_doctor_can_read_reference_profile_and_is_audited():
    patient = _patient()
    doctor = _doctor()
    DoctorPatientAssignment.objects.create(doctor=doctor, patient=patient)
    profile = PersonalReferenceProfile.objects.create(
        patient=patient,
        filled_by=patient.user,
        first_name="Amine",
    )
    client = APIClient()
    client.force_authenticate(doctor.user)

    response = client.get(f"/api/patients/{patient.pk}/reference-profile/")

    assert response.status_code == 200
    assert response.data["first_name"] == "Amine"
    updated = client.put(
        f"/api/patients/{patient.pk}/reference-profile/",
        {"first_name": "Amin"},
        format="json",
    )
    assert updated.status_code == 200
    profile.refresh_from_db()
    assert profile.first_name == "Amin"
    assert profile.filled_by == doctor.user
    assert AuditLog.objects.filter(
        user=doctor.user,
        action="reference_profile_read",
        target_object_id=str(patient.pk),
    ).exists()
    assert AuditLog.objects.filter(
        user=doctor.user,
        action="reference_profile_updated",
        target_object_id=str(patient.pk),
        metadata={},
    ).exists()


def test_reference_profile_is_encrypted_in_database_and_audited():
    patient = _patient()
    client = APIClient()
    client.force_authenticate(patient.user)
    response = client.put(
        f"/api/patients/{patient.pk}/reference-profile/",
        {"first_name": "Amine"},
        format="json",
    )
    assert response.status_code == 200
    assert response.data["first_name"] == "Amine"
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT first_name FROM games_personalreferenceprofile WHERE patient_id = %s",
            [patient.pk],
        )
        stored = cursor.fetchone()[0]
    assert stored != "Amine"
    assert Fernet(settings.PERSONAL_REFERENCE_ENCRYPTION_KEY.encode()).decrypt(stored.encode()).decode() == "Amine"
    assert AuditLog.objects.filter(
        user=patient.user,
        action="reference_profile_updated",
        target_object_id=str(patient.pk),
        metadata={},
    ).exists()


def test_public_questions_omit_reference_values_and_skip_empty_fields():
    patient = _patient()
    PersonalReferenceProfile.objects.create(
        patient=patient,
        filled_by=patient.user,
        first_name="Amine",
    )
    client = APIClient()
    client.force_authenticate(patient.user)
    response = client.get("/api/games/questionnaire/?difficulty=medium")

    assert response.status_code == 200
    assert "Amine" not in str(response.data)
    question_ids = {question["id"] for question in response.data["questions"]}
    assert "first_name" in question_ids
    assert "last_name" not in question_ids


def test_questionnaire_submit_stores_only_outcomes_and_all_passed_session_is_not_tracked():
    patient = _patient()
    PersonalReferenceProfile.objects.create(
        patient=patient,
        filled_by=patient.user,
        first_name="Amine",
    )
    client = APIClient()
    client.force_authenticate(patient.user)
    submitted = client.post(
        "/api/games/questionnaire/submit/",
        {
            "difficulty": "medium",
            "answers": {"first_name": "Amine"},
            "duration_seconds": 18,
        },
        format="json",
    )
    assert submitted.status_code == 201
    session = GameSession.objects.get(patient=patient, game_type=GameType.PERSONAL_QUESTIONNAIRE)
    assert "Amine" not in str(session.raw_result)
    assert session.raw_result["question_results"]["first_name"] == "correct"
    assert AuditLog.objects.filter(action="game_session_created", target_object_id=str(session.pk)).exists()

    empty = client.post(
        "/api/games/questionnaire/submit/",
        {"difficulty": "medium", "answers": {}, "duration_seconds": 10},
        format="json",
    )
    assert empty.status_code == 201
    passed_session = GameSession.objects.filter(patient=patient, game_type=GameType.PERSONAL_QUESTIONNAIRE).order_by("-id").first()
    assert passed_session is not None
    assert passed_session.completed is False
    assert passed_session.errors == 0
    progress = get_progress(patient, GameType.PERSONAL_QUESTIONNAIRE).games[0]
    assert progress.sessions == 1
    assert suggest_next_difficulty(patient, GameType.PERSONAL_QUESTIONNAIRE) == "hard"


def test_questionnaire_no_profile_uses_time_questions_only_and_passes_are_not_errors():
    patient = _patient()
    questions = build_questionnaire(patient, "easy")
    assert len(questions) >= 10
    profile_fields = {question.key for question in QUESTIONS if question.profile_field}
    assert all(question.id not in profile_fields for question in questions)

    breakdown = evaluate_answers(patient, "easy", {})
    assert breakdown.items_succeeded == 0
    assert all(value == "passed" for value in breakdown.category_results["question_results"].values())


def test_questionnaire_accepts_small_typos_accents_and_unordered_name_lists():
    patient = _patient()
    PersonalReferenceProfile.objects.create(
        patient=patient,
        filled_by=patient.user,
        first_name="Aminé",
        children_names="Leïla, Sami",
    )
    breakdown = evaluate_answers(
        patient,
        "medium",
        {"first_name": "Amin"},
    )
    # Name-list questions belong to hard, so check the same matching behavior at that level.
    hard_result = evaluate_answers(
        patient,
        "hard",
        {"children_names": ["Sami", "Leila"]},
    )
    partial_result = evaluate_answers(
        patient,
        "hard",
        {"children_names": ["Sami"]},
    )
    assert breakdown.category_results["question_results"]["first_name"] == "correct"
    assert hard_result.category_results["question_results"]["children_names"] == "correct"
    assert partial_result.category_results["question_results"]["children_names"] == "partial"
    assert partial_result.category_results["famille"]["partial"] == 1


def test_sudoku_api_hides_solution_rejects_bad_tokens_and_counts_hints():
    patient = _patient()
    client = APIClient()
    assert client.get("/api/games/sudoku/new/?difficulty=easy").status_code == 403
    client.force_authenticate(patient.user)
    response = client.get("/api/games/sudoku/new/?difficulty=easy")
    assert response.status_code == 200
    assert set(response.data) == {"puzzle_id", "size", "grid"}
    assert "solution" not in response.data

    bad_token = response.data["puzzle_id"][:-1] + ("A" if response.data["puzzle_id"][-1] != "A" else "B")
    invalid = client.post(
        "/api/games/sudoku/submit/",
        {"puzzle_id": bad_token, "grid": response.data["grid"], "duration_seconds": 1},
        format="json",
    )
    assert invalid.status_code == 400
    expired_token = _encode(
        {
            "seed": 12,
            "difficulty": "easy",
            "hints_used": 0,
            "started_at": int(time.time()) - 86401,
        }
    )
    expired = client.post(
        "/api/games/sudoku/submit/",
        {"puzzle_id": expired_token, "grid": response.data["grid"], "duration_seconds": 1},
        format="json",
    )
    assert expired.status_code == 400

    puzzle_id = response.data["puzzle_id"]
    hint = client.post(
        "/api/games/sudoku/hint/",
        {"puzzle_id": puzzle_id, "grid": response.data["grid"]},
        format="json",
    )
    assert hint.status_code == 200
    assert hint.data["hints_used"] == 1
    assert hint.data["grid"][hint.data["row"]][hint.data["column"]] == hint.data["value"]


def test_sudoku_score_uses_server_grid_not_client_error_or_duration_fields():
    patient = _patient()
    client = APIClient()
    client.force_authenticate(patient.user)
    puzzle_data = client.get("/api/games/sudoku/new/?difficulty=easy").data
    payload = _decode(puzzle_data["puzzle_id"])
    _, solution = generate_puzzle(payload["difficulty"], payload["seed"])
    response = client.post(
        "/api/games/sudoku/submit/",
        {
            "puzzle_id": puzzle_data["puzzle_id"],
            "grid": solution,
            "duration_seconds": 0,
            "errors": 9999,
            "hints_used": 81,
        },
        format="json",
    )

    assert response.status_code == 201
    session = GameSession.objects.get(game_type=GameType.SUDOKU, patient=patient)
    assert response.data["score"] == 100
    assert session.errors == 0
    assert session.raw_result["hints_used"] == 0
    assert session.duration_seconds >= int(time.time()) - payload["started_at"] - 2
    assert session.completed is True


def test_doctor_cannot_play_sudoku():
    client = APIClient()
    client.force_authenticate(_doctor().user)
    assert client.get("/api/games/sudoku/new/").status_code == 403
