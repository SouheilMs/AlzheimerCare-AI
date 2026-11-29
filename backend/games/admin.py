from django.contrib import admin

from games.models import GameSession


@admin.register(GameSession)
class GameSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "patient", "game_type", "difficulty", "score", "played_at")
    list_filter = ("game_type", "difficulty", "completed")
    readonly_fields = (
        "patient",
        "game_type",
        "difficulty",
        "score",
        "accuracy",
        "duration_seconds",
        "errors",
        "items_total",
        "completed",
        "raw_result",
        "played_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
