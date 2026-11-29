import uuid

from django.db import models

from appointments.models import Appointment


def _room_name() -> str:
    return f"consult-{uuid.uuid4().hex[:16]}"


class Consultation(models.Model):
    class Status(models.TextChoices):
        WAITING = "waiting", "En attente"
        IN_PROGRESS = "in_progress", "En cours"
        ENDED = "ended", "Terminée"

    class ReportStatus(models.TextChoices):
        PENDING = "pending", "Pas commencé"
        GENERATING = "generating", "En cours de génération"
        DONE = "done", "Prêt"
        ERROR = "error", "Erreur"

    appointment = models.OneToOneField(Appointment, on_delete=models.CASCADE, related_name="consultation")
    room_name = models.CharField(max_length=64, unique=True, default=_room_name)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.WAITING)
    patient_consent_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)

    # Texte brut (gardé pour compatibilité) + segments structurés
    transcript = models.TextField(blank=True)
    # [{"speaker": "doctor", "text": "...", "at": "iso", "low_confidence": false, "fr": "..."}]
    segments = models.JSONField(default=list, blank=True)
    summary = models.JSONField(default=dict, blank=True)
    report_status = models.CharField(
        max_length=20, choices=ReportStatus.choices, default=ReportStatus.PENDING
    )
    report_validated_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return f"Consultation {self.room_name} ({self.status})"