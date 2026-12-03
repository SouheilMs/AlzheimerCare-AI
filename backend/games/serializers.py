from rest_framework import serializers

from games.models import Difficulty, GameSession, GameType
from games.services import DifficultyProgress, GameProgress, ProgressSummary, WeeklyPoint

_RESULT_FIELDS = {
    GameType.MEMORY_PAIRS: ("pairs_found", "pairs_total"),
    GameType.SEQUENCE_RECALL: ("sequence_recalled", "sequence_length"),
    GameType.WORD_RECALL: ("words_recalled", "words_total"),
}
_ITEM_TOTALS = {
    GameType.MEMORY_PAIRS: {
        Difficulty.EASY: 3,
        Difficulty.MEDIUM: 4,
        Difficulty.HARD: 6,
    },
    GameType.SEQUENCE_RECALL: {
        Difficulty.EASY: 4,
        Difficulty.MEDIUM: 6,
        Difficulty.HARD: 8,
    },
    GameType.WORD_RECALL: {
        Difficulty.EASY: 5,
        Difficulty.MEDIUM: 8,
        Difficulty.HARD: 12,
    },
}


class GameSessionCreateSerializer(serializers.Serializer):
    game_type = serializers.ChoiceField(choices=GameType.choices)
    difficulty = serializers.ChoiceField(choices=Difficulty.choices)
    raw_result = serializers.DictField()

    def validate(self, attrs):
        raw_result = attrs["raw_result"]
        if attrs["game_type"] not in _ITEM_TOTALS:
            raise serializers.ValidationError(
                {"game_type": "Use the dedicated submission endpoint for this game."}
            )
        success_key, total_key = _RESULT_FIELDS[attrs["game_type"]]
        required_fields = {success_key, total_key, "errors", "duration_seconds"}
        if set(raw_result) != required_fields:
            raise serializers.ValidationError(
                {"raw_result": f"Expected exactly these fields: {', '.join(sorted(required_fields))}."}
            )
        if any(type(value) is not int for value in raw_result.values()):
            raise serializers.ValidationError({"raw_result": "All result values must be integers."})
        succeeded = raw_result[success_key]
        total = raw_result[total_key]
        errors = raw_result["errors"]
        duration = raw_result["duration_seconds"]
        expected_total = _ITEM_TOTALS[attrs["game_type"]][attrs["difficulty"]]
        if total != expected_total:
            raise serializers.ValidationError(
                {"raw_result": f"{total_key} must equal {expected_total} for this difficulty."}
            )
        if not 0 <= succeeded <= total:
            raise serializers.ValidationError({"raw_result": f"{success_key} must be between 0 and {total}."})
        if not 0 <= errors <= 1000:
            raise serializers.ValidationError({"raw_result": "errors must be between 0 and 1000."})
        if not 0 <= duration <= 7200:
            raise serializers.ValidationError(
                {"raw_result": "duration_seconds must be between 0 and 7200."}
            )
        return attrs


class GameSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = GameSession
        fields = (
            "id",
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
        read_only_fields = fields


class WeeklyPointSerializer(serializers.Serializer):
    week_start = serializers.DateField()
    average_score = serializers.FloatField()
    sessions = serializers.IntegerField()


class LastSessionSerializer(serializers.Serializer):
    score = serializers.IntegerField()
    played_at = serializers.DateTimeField()
    difficulty = serializers.ChoiceField(choices=Difficulty.choices)


class DifficultyProgressSerializer(serializers.Serializer):
    difficulty = serializers.ChoiceField(choices=Difficulty.choices)
    sessions = serializers.IntegerField()
    best_score = serializers.IntegerField(allow_null=True)
    average_score = serializers.FloatField(allow_null=True)
    last_session = LastSessionSerializer(allow_null=True)
    weekly = WeeklyPointSerializer(many=True)
    trend = serializers.ChoiceField(choices=("improving", "stable", "declining"))


class GameProgressSerializer(serializers.Serializer):
    game_type = serializers.ChoiceField(choices=GameType.choices)
    sessions = serializers.IntegerField()
    best_score = serializers.IntegerField(allow_null=True)
    average_score = serializers.FloatField(allow_null=True)
    last_session = LastSessionSerializer(allow_null=True)
    weekly = WeeklyPointSerializer(many=True)
    trend = serializers.ChoiceField(choices=("improving", "stable", "declining"))
    difficulties = DifficultyProgressSerializer(many=True)
    category_summary = serializers.DictField(
        child=serializers.DictField(child=serializers.IntegerField()),
        required=False,
        default=dict,
    )


class ProgressSummarySerializer(serializers.Serializer):
    period_days = serializers.IntegerField()
    games = GameProgressSerializer(many=True)
    suggested_difficulty = serializers.DictField(
        child=serializers.ChoiceField(choices=Difficulty.choices)
    )


def serialize_progress(summary: ProgressSummary, suggested: dict[str, str]) -> dict:
    return ProgressSummarySerializer(
        {"period_days": summary.period_days, "games": summary.games, "suggested_difficulty": suggested}
    ).data
