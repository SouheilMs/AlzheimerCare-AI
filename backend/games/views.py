from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from audit_logs.services import create_audit_entry
from games.models import Difficulty, GameSession, GameType
from games.permissions import IsGamePatient, IsGamePatientSelfOrAssignedDoctor
from games.serializers import (
    GameSessionCreateSerializer,
    GameSessionSerializer,
    serialize_progress,
)
from games.services import get_progress, record_session, suggest_next_difficulty
from patients.models import PatientProfile


class GameSessionQuerySerializer(serializers.Serializer):
    game_type = serializers.ChoiceField(choices=GameType.choices, required=False)
    difficulty = serializers.ChoiceField(choices=Difficulty.choices, required=False)
    limit = serializers.IntegerField(min_value=1, max_value=100, default=20)


class ProgressQuerySerializer(serializers.Serializer):
    game_type = serializers.ChoiceField(choices=GameType.choices, required=False)
    period_days = serializers.IntegerField(min_value=1, max_value=365, default=90)


def _progress_data(patient: PatientProfile, game_type: str | None, period_days: int) -> dict:
    summary = get_progress(patient, game_type=game_type, period_days=period_days)
    suggestions = {
        game.game_type: suggest_next_difficulty(patient, game.game_type)
        for game in summary.games
    }
    return serialize_progress(summary, suggestions)


def _audit_progress_read(request, patient: PatientProfile, game_type: str | None) -> None:
    create_audit_entry(
        user=request.user,
        action="games_progress_read",
        target_model="PatientProfile",
        target_object_id=patient.pk,
        path=request.path,
        method=request.method,
        metadata={"game_type": game_type},
    )


class GameSessionsView(APIView):
    permission_classes = [IsAuthenticated, IsGamePatient]
    throttle_scope = "games"

    def get(self, request):
        query = GameSessionQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        patient = getattr(request.user, "patient_profile", None)
        if patient is None:
            return Response({"detail": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)

        filters = {"patient": patient}
        if game_type := query.validated_data.get("game_type"):
            filters["game_type"] = game_type
        if difficulty := query.validated_data.get("difficulty"):
            filters["difficulty"] = difficulty
        sessions = GameSession.objects.filter(**filters).order_by("-played_at")[
            : query.validated_data["limit"]
        ]
        create_audit_entry(
            user=request.user,
            action="games_sessions_read",
            target_model="PatientProfile",
            target_object_id=patient.pk,
            path=request.path,
            method=request.method,
            metadata={"game_type": query.validated_data.get("game_type")},
        )
        return Response(GameSessionSerializer(sessions, many=True).data)

    def post(self, request):
        serializer = GameSessionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        patient = getattr(request.user, "patient_profile", None)
        if patient is None:
            return Response({"detail": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
        session = record_session(patient, serializer.validated_data)
        create_audit_entry(
            user=request.user,
            action="game_session_created",
            target_model="GameSession",
            target_object_id=session.pk,
            path=request.path,
            method=request.method,
            metadata={"game_type": session.game_type, "difficulty": session.difficulty},
        )
        return Response(GameSessionSerializer(session).data, status=status.HTTP_201_CREATED)


class GameProgressView(APIView):
    permission_classes = [IsAuthenticated, IsGamePatient]
    throttle_scope = "games"

    def get(self, request):
        query = ProgressQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        patient = getattr(request.user, "patient_profile", None)
        if patient is None:
            return Response({"detail": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
        game_type = query.validated_data.get("game_type")
        _audit_progress_read(request, patient, game_type)
        return Response(
            _progress_data(patient, game_type, query.validated_data["period_days"])
        )


class PatientGameProgressView(APIView):
    permission_classes = [IsAuthenticated, IsGamePatientSelfOrAssignedDoctor]
    throttle_scope = "games"

    def get(self, request, pk: int):
        patient = get_object_or_404(PatientProfile, pk=pk)
        self.check_object_permissions(request, patient)
        query = ProgressQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        game_type = query.validated_data.get("game_type")
        _audit_progress_read(request, patient, game_type)
        return Response(
            _progress_data(patient, game_type, query.validated_data["period_days"])
        )
