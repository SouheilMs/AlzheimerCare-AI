import pytest
from rest_framework.test import APIClient

from accounts.models import User, UserRole
from audit_logs.models import AuditLog
from doctors.models import DoctorProfile
from games.models import GameSession, GameType
from patients.models import DoctorPatientAssignment, PatientProfile

pytestmark = pytest.mark.django_db


def _patient(email, pseudonym):
    user = User.objects.create_user(email, role=UserRole.PATIENT)
    return PatientProfile.objects.create(user=user, pseudonym=pseudonym)


def _payload(**extra):
    payload = {
        "game_type": GameType.MEMORY_PAIRS,
        "difficulty": "easy",
        "raw_result": {
            "pairs_found": 3,
            "pairs_total": 3,
            "errors": 0,
            "duration_seconds": 30,
        },
    }
    return {**payload, **extra}


def test_patient_sessions_and_progress_are_scoped_to_self():
    patient_a = _patient("a@example.com", "patient-a")
    patient_b = _patient("b@example.com", "patient-b")
    for patient in (patient_a, patient_b):
        GameSession.objects.create(
            patient=patient,
            game_type=GameType.MEMORY_PAIRS,
            difficulty="easy",
            score=50,
            accuracy=0.5,
            duration_seconds=30,
            errors=1,
            items_total=3,
        )

    client = APIClient()
    client.force_authenticate(patient_a.user)
    sessions = client.get("/api/games/sessions/")
    progress = client.get(f"/api/patients/{patient_b.pk}/games/progress/")
    own_progress = client.get("/api/games/progress/")

    assert sessions.status_code == 200
    assert len(sessions.data) == 1
    assert own_progress.status_code == 200
    assert own_progress.data["games"][0]["sessions"] == 1
    assert progress.status_code == 403


def test_assigned_doctor_can_read_progress_and_access_is_audited():
    patient = _patient("patient@example.com", "patient")
    doctor_user = User.objects.create_user("doctor@example.com", role=UserRole.DOCTOR)
    doctor = DoctorProfile.objects.create(user=doctor_user, license_number="GAMES-DOCTOR")
    DoctorPatientAssignment.objects.create(doctor=doctor, patient=patient)

    client = APIClient()
    client.force_authenticate(doctor_user)
    response = client.get(f"/api/patients/{patient.pk}/games/progress/")

    assert response.status_code == 200
    assert AuditLog.objects.filter(
        user=doctor_user,
        action="games_progress_read",
        target_model="PatientProfile",
        target_object_id=str(patient.pk),
    ).exists()


def test_unassigned_doctor_is_denied_and_denial_is_audited():
    patient = _patient("patient@example.com", "patient")
    doctor_user = User.objects.create_user("doctor@example.com", role=UserRole.DOCTOR)
    DoctorProfile.objects.create(user=doctor_user, license_number="GAMES-DOCTOR-2")

    client = APIClient()
    client.force_authenticate(doctor_user)
    response = client.get(f"/api/patients/{patient.pk}/games/progress/")

    assert response.status_code == 403
    assert AuditLog.objects.filter(
        user=doctor_user,
        action="permission_denied_sensitive_object",
        target_object_id=str(patient.pk),
    ).exists()


def test_admin_cannot_create_or_read_clinical_progress():
    patient = _patient("patient@example.com", "patient")
    admin = User.objects.create_user("admin@example.com", role=UserRole.ADMIN)
    client = APIClient()
    client.force_authenticate(admin)

    create_response = client.post("/api/games/", _payload(), format="json")
    progress_response = client.get(f"/api/patients/{patient.pk}/games/progress/")

    assert create_response.status_code == 403
    assert progress_response.status_code == 403


def test_session_score_is_recomputed_and_invalid_results_are_rejected():
    patient = _patient("patient@example.com", "patient")
    client = APIClient()
    client.force_authenticate(patient.user)

    response = client.post("/api/games/", _payload(score=1), format="json")
    assert response.status_code == 201
    assert response.data["score"] == 100
    assert GameSession.objects.get(patient=patient).score == 100

    invalid = _payload(
        raw_result={
            "pairs_found": 4,
            "pairs_total": 3,
            "errors": 0,
            "duration_seconds": 30,
        }
    )
    assert client.post("/api/games/", invalid, format="json").status_code == 400
    invalid["raw_result"]["pairs_found"] = 3
    invalid["raw_result"]["duration_seconds"] = 7201
    assert client.post("/api/games/", invalid, format="json").status_code == 400
