from __future__ import annotations

from datetime import date

from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from audit_logs.services import create_audit_entry
from games.models import Difficulty, GameSession, GameType, PersonalReferenceProfile
from games.permissions import IsGamePatient
from games.serializers import GameSessionSerializer
from games.questionnaire.services import build_questionnaire, evaluate_answers
from patients.models import DoctorPatientAssignment, PatientProfile

_PROFILE_FIELDS = (
    "first_name", "last_name", "age", "birth_date", "birth_city", "marital_status",
    "spouse_name", "children_count", "children_names", "grandchildren_count", "sibling_name",
    "current_city", "housing_type", "country", "former_occupation", "notable_school",
    "favorite_dish", "favorite_hobby",
)


class QuestionnaireQuerySerializer(serializers.Serializer):
    difficulty = serializers.ChoiceField(choices=Difficulty.choices, default=Difficulty.EASY)


class QuestionnaireSubmitSerializer(serializers.Serializer):
    difficulty = serializers.ChoiceField(choices=Difficulty.choices)
    answers = serializers.DictField(child=serializers.JSONField(), allow_empty=True)
    duration_seconds = serializers.IntegerField(min_value=0, max_value=7200, default=0)


class ReferenceProfileSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=120, allow_blank=True, required=False)
    last_name = serializers.CharField(max_length=120, allow_blank=True, required=False)
    age = serializers.CharField(max_length=3, allow_blank=True, required=False)
    birth_date = serializers.CharField(max_length=10, allow_blank=True, required=False)
    birth_city = serializers.CharField(max_length=120, allow_blank=True, required=False)
    marital_status = serializers.CharField(max_length=20, allow_blank=True, required=False)
    spouse_name = serializers.CharField(max_length=120, allow_blank=True, required=False)
    children_count = serializers.CharField(max_length=3, allow_blank=True, required=False)
    children_names = serializers.CharField(max_length=1000, allow_blank=True, required=False)
    grandchildren_count = serializers.CharField(max_length=3, allow_blank=True, required=False)
    sibling_name = serializers.CharField(max_length=120, allow_blank=True, required=False)
    current_city = serializers.CharField(max_length=120, allow_blank=True, required=False)
    housing_type = serializers.CharField(max_length=80, allow_blank=True, required=False)
    country = serializers.CharField(max_length=120, allow_blank=True, required=False)
    former_occupation = serializers.CharField(max_length=120, allow_blank=True, required=False)
    notable_school = serializers.CharField(max_length=160, allow_blank=True, required=False)
    favorite_dish = serializers.CharField(max_length=120, allow_blank=True, required=False)
    favorite_hobby = serializers.CharField(max_length=120, allow_blank=True, required=False)
    updated_at = serializers.DateTimeField(read_only=True)

    def validate_birth_date(self, value: str) -> str:
        if value:
            try:
                date.fromisoformat(value)
            except ValueError as error:
                raise serializers.ValidationError("Use the date format YYYY-MM-DD.") from error
        return value

    def to_representation(self, instance):
        data = {field: getattr(instance, field, "") for field in _PROFILE_FIELDS}
        data["updated_at"] = instance.updated_at if instance.pk else None
        return data


def _patient_for_user(request) -> PatientProfile | None:
    return getattr(request.user, "patient_profile", None)


def _audit(request, patient: PatientProfile, action: str) -> None:
    create_audit_entry(
        user=request.user,
        action=action,
        target_model="PersonalReferenceProfile",
        target_object_id=patient.pk,
        path=request.path,
        method=request.method,
        metadata={},
    )


class QuestionnaireView(APIView):
    permission_classes = [IsGamePatient]
    throttle_scope = "games"

    def get(self, request):
        query = QuestionnaireQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        patient = _patient_for_user(request)
        if patient is None:
            return Response({"detail": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
        _audit(request, patient, "reference_profile_read")
        questions = build_questionnaire(patient, query.validated_data["difficulty"])
        return Response({"questions": [question.as_dict() for question in questions]})

    def post(self, request):
        serializer = QuestionnaireSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        patient = _patient_for_user(request)
        if patient is None:
            return Response({"detail": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
        _audit(request, patient, "reference_profile_read")
        data = serializer.validated_data
        try:
            breakdown = evaluate_answers(
                patient,
                data["difficulty"],
                data["answers"],
                duration_seconds=data["duration_seconds"],
            )
        except ValueError as error:
            raise serializers.ValidationError({"answers": str(error)}) from error
        categories = {
            key: value
            for key, value in breakdown.category_results.items()
            if key != "question_results"
        }
        question_results = breakdown.category_results.get("question_results", {})
        safe_result = {
            "categories": categories,
            "question_results": question_results,
            "succeeded": breakdown.items_succeeded,
            "total": breakdown.items_total,
            "errors": sum(
                result == "incorrect"
                for result in question_results.values()
            ) if isinstance(question_results, dict) else 0,
            "duration_seconds": data["duration_seconds"],
        }
        session = GameSession.objects.create(
            patient=patient,
            game_type=GameType.PERSONAL_QUESTIONNAIRE,
            difficulty=data["difficulty"],
            score=breakdown.score,
            accuracy=breakdown.accuracy,
            duration_seconds=data["duration_seconds"],
            errors=safe_result["errors"],
            items_total=breakdown.items_total,
            completed=any(
                result != "passed"
                for result in question_results.values()
            ),
            raw_result=safe_result,
        )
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


class ReferenceProfileView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "games"

    def _permitted(self, request, patient: PatientProfile) -> bool:
        user = request.user
        allowed = (
            user.role == "patient" and patient.user_id == user.pk
        ) or (
            user.role == "doctor" and DoctorPatientAssignment.objects.filter(
                doctor__user_id=user.pk, patient=patient
            ).exists()
        )
        if not allowed:
            create_audit_entry(
                user=user,
                action="permission_denied_sensitive_object",
                target_model="PersonalReferenceProfile",
                target_object_id=patient.pk,
                path=request.path,
                method=request.method,
                metadata={"permission": "ReferenceProfileView"},
            )
        return allowed

    def get(self, request, pk: int):
        patient = PatientProfile.objects.filter(pk=pk).first()
        if patient is None:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        if not self._permitted(request, patient):
            return Response({"detail": "You do not have permission to access this profile"}, status=status.HTTP_403_FORBIDDEN)
        profile = PersonalReferenceProfile.objects.filter(patient=patient).first()
        _audit(request, patient, "reference_profile_read")
        if profile is None:
            return Response({**{field: "" for field in _PROFILE_FIELDS}, "updated_at": None})
        return Response(ReferenceProfileSerializer(profile).data)

    def put(self, request, pk: int):
        patient = PatientProfile.objects.filter(pk=pk).first()
        if patient is None:
            return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        if not self._permitted(request, patient):
            return Response({"detail": "You do not have permission to update this profile"}, status=status.HTTP_403_FORBIDDEN)
        serializer = ReferenceProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile, _ = PersonalReferenceProfile.objects.get_or_create(
            patient=patient,
            defaults={"filled_by": request.user},
        )
        for field, value in serializer.validated_data.items():
            if field in _PROFILE_FIELDS:
                setattr(profile, field, value)
        profile.filled_by = request.user
        profile.save()
        _audit(request, patient, "reference_profile_updated")
        return Response(ReferenceProfileSerializer(profile).data)
