from django.db import models
from django.db.models import Q

from patients.models import PatientProfile


class GameType(models.TextChoices):
    MEMORY_PAIRS = "memory_pairs", "Paires de cartes"
    SEQUENCE_RECALL = "sequence_recall", "Rappel de séquence"
    WORD_RECALL = "word_recall", "Rappel de mots"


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