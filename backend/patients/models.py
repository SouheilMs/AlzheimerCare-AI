from django.conf import settings
from django.db import models

from doctors.models import DoctorProfile


class PatientProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="patient_profile",
    )
    birth_date = models.DateField(null=True, blank=True)
    pseudonym = models.CharField(max_length=64, unique=True)
    phone = models.CharField(max_length=32, blank=True)
    address = models.CharField(max_length=255, blank=True)
    emergency_contact_name = models.CharField(max_length=150, blank=True)
    emergency_contact_phone = models.CharField(max_length=32, blank=True)
    preferred_language = models.CharField(
        max_length=2,
        choices=[("fr", "Français"), ("en", "English"), ("ar", "العربية")],
        default="fr",
    )

    def __str__(self) -> str:
        return f"PatientProfile<{self.user.email}>"


class DoctorPatientAssignment(models.Model):
    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.CASCADE,
        related_name="assignments",
    )
    patient = models.ForeignKey(
        PatientProfile,
        on_delete=models.CASCADE,
        related_name="assignments",
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    analyzed_by = models.ForeignKey(
        DoctorProfile,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="analyzed_scans",
    )
    analyzed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("doctor", "patient")

    def __str__(self) -> str:
        return f"Assignment<{self.doctor_id}:{self.patient_id}>"


class MRIScan(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ANALYZING = "analyzing", "Analyzing"
        DONE = "done", "Done"
        FAILED = "failed", "Failed"

    patient = models.ForeignKey(
        PatientProfile,
        on_delete=models.CASCADE,
        related_name="mri_scans",
    )
    file = models.FileField(upload_to="mri_scans/")
    uploaded_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    risk_score = models.FloatField(null=True, blank=True)
    confidence = models.FloatField(null=True, blank=True)
    model_version = models.CharField(max_length=64, blank=True)
    simulated = models.BooleanField(default=False)
    analyzed_by = models.ForeignKey(
        DoctorProfile,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="analyzed_mri_scans",
    )
    analyzed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-uploaded_at"]

    def __str__(self) -> str:
        return f"MRIScan<{self.pk}:{self.patient_id}>"