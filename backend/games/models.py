from cryptography.fernet import Fernet
from django.db import models
from django.db.models import Q
from django.conf import settings

from patients.models import PatientProfile


class GameType(models.TextChoices):
    MEMORY_PAIRS = "memory_pairs", "Paires de cartes"
    SEQUENCE_RECALL = "sequence_recall", "Rappel de séquence"
    WORD_RECALL = "word_recall", "Rappel de mots"
    SUDOKU = "sudoku", "Sudoku"
    PERSONAL_QUESTIONNAIRE = "personal_questionnaire", "Questionnaire d’orientation personnelle"


class Difficulty(models.TextChoices):
    EASY = "easy", "Facile"
    MEDIUM = "medium", "Moyen"
    HARD = "hard", "Difficile"


class Game(models.Model):
    name = models.CharField(max_length=120)
    duration_minutes = models.PositiveSmallIntegerField()
    level = models.CharField(max_length=60)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]


class GameSession(models.Model):
    patient = models.ForeignKey(
        PatientProfile,
        on_delete=models.CASCADE,
        related_name="game_sessions",
    )
    game_type = models.CharField(max_length=32, choices=GameType.choices)
    difficulty = models.CharField(max_length=16, choices=Difficulty.choices)
    score = models.PositiveSmallIntegerField()
    accuracy = models.FloatField()
    duration_seconds = models.PositiveIntegerField()
    errors = models.PositiveIntegerField()
    items_total = models.PositiveIntegerField()
    completed = models.BooleanField(default=True)
    raw_result = models.JSONField(default=dict, blank=True)
    played_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-played_at"]
        indexes = [
            models.Index(fields=["patient", "game_type", "played_at"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(score__gte=0) & Q(score__lte=100),
                name="games_score_0_100",
            ),
            models.CheckConstraint(
                condition=Q(accuracy__gte=0) & Q(accuracy__lte=1),
                name="games_accuracy_0_1",
            ),
        ]

    def __str__(self) -> str:
        return f"GameSession<{self.pk}:{self.game_type}:{self.patient_id}>"


class EncryptedTextField(models.TextField):
    """Fernet-encrypted text using a key supplied through the environment."""

    def _fernet(self) -> Fernet:
        key = getattr(settings, "PERSONAL_REFERENCE_ENCRYPTION_KEY", "")
        if not key:
            raise RuntimeError("PERSONAL_REFERENCE_ENCRYPTION_KEY must be configured")
        try:
            return Fernet(key.encode("ascii"))
        except (ValueError, UnicodeEncodeError) as error:
            raise RuntimeError("PERSONAL_REFERENCE_ENCRYPTION_KEY must be a valid Fernet key") from error

    def get_prep_value(self, value):
        if value is None:
            return None
        return self._fernet().encrypt(str(value).encode("utf-8")).decode("ascii")

    def from_db_value(self, value, expression, connection):
        if value is None:
            return None
        try:
            return self._fernet().decrypt(value.encode("ascii")).decode("utf-8")
        except (ValueError, UnicodeEncodeError) as error:
            raise RuntimeError("Unable to decrypt personal reference data") from error


class PersonalReferenceProfile(models.Model):
    patient = models.OneToOneField(
        PatientProfile,
        on_delete=models.CASCADE,
        related_name="reference_profile",
    )
    first_name = EncryptedTextField(blank=True, default="")
    last_name = EncryptedTextField(blank=True, default="")
    age = EncryptedTextField(blank=True, default="")
    birth_date = EncryptedTextField(blank=True, default="")
    birth_city = EncryptedTextField(blank=True, default="")
    marital_status = EncryptedTextField(blank=True, default="")
    spouse_name = EncryptedTextField(blank=True, default="")
    children_count = EncryptedTextField(blank=True, default="")
    children_names = EncryptedTextField(blank=True, default="")
    grandchildren_count = EncryptedTextField(blank=True, default="")
    sibling_name = EncryptedTextField(blank=True, default="")
    current_city = EncryptedTextField(blank=True, default="")
    housing_type = EncryptedTextField(blank=True, default="")
    country = EncryptedTextField(blank=True, default="")
    former_occupation = EncryptedTextField(blank=True, default="")
    notable_school = EncryptedTextField(blank=True, default="")
    favorite_dish = EncryptedTextField(blank=True, default="")
    favorite_hobby = EncryptedTextField(blank=True, default="")
    filled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="filled_reference_profiles",
    )
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"PersonalReferenceProfile<{self.patient_id}>"