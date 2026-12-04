from django.contrib.auth import get_user_model
from rest_framework import serializers

from accounts.models import AdminProfile, UserRole
from doctors.models import DoctorProfile
from patients.models import PatientProfile
from django.utils import timezone
User = get_user_model()


class AuthMeSerializer(serializers.ModelSerializer):
    profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "role", "profile"]

    def get_profile(self, obj):
        if obj.role == UserRole.PATIENT and hasattr(obj, "patient_profile"):
            return {
                "patient_profile_id": obj.patient_profile.id,
                "pseudonym": obj.patient_profile.pseudonym,
            }
        if obj.role == UserRole.DOCTOR and hasattr(obj, "doctor_profile"):
            return {
                "doctor_profile_id": obj.doctor_profile.id,
                "license_number": obj.doctor_profile.license_number,
                "specialty": obj.doctor_profile.specialty,
            }
        return {}


class AdminCreateUserSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=[UserRole.PATIENT, UserRole.DOCTOR])
    temporary_password = serializers.CharField(required=False, write_only=True, min_length=12)


class AdminChangeRoleSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=[UserRole.PATIENT, UserRole.DOCTOR])


class AdminToggleUserSerializer(serializers.Serializer):
    enabled = serializers.BooleanField()

class AdminResetPasswordSerializer(serializers.Serializer):
    temporary_password = serializers.CharField(required=False, write_only=True, min_length=12)


class SelfProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", max_length=150, required=False)
    last_name = serializers.CharField(source="user.last_name", max_length=150, required=False)
    role = serializers.CharField(source="user.role", read_only=True)

    def validate(self, attrs: dict) -> dict:
        forbidden_fields = {"email", "role", "keycloak_id", "pseudonym", "license_number"}
        read_only_fields = set(self.Meta.read_only_fields)
        supplied_fields = set(self.initial_data)
        forbidden = supplied_fields & (forbidden_fields | read_only_fields)
        unsupported = supplied_fields - set(self.fields)
        errors = {field: "Ce champ ne peut pas être modifié." for field in forbidden}
        errors.update({field: "Ce champ n'est pas modifiable pour ce profil." for field in unsupported})
        if errors:
            raise serializers.ValidationError(errors)
        return attrs


class PatientProfileSelfSerializer(SelfProfileSerializer):
    class Meta:
        model = PatientProfile
        fields = [
            "email",
            "first_name",
            "last_name",
            "role",
            "pseudonym",
            "birth_date",
            "phone",
            "address",
            "emergency_contact_name",
            "emergency_contact_phone",
            "preferred_language",
        ]
        # Hypothèse : la date de naissance est gérée par le personnel, pas modifiée ici.
        read_only_fields = ["email", "role", "pseudonym"]

    def validate_birth_date(self, value):
        if value and value > timezone.localdate():
            raise serializers.ValidationError("La date de naissance ne peut pas être dans le futur.")
        return value

class DoctorProfileSelfSerializer(SelfProfileSerializer):
    class Meta:
        model = DoctorProfile
        fields = [
            "email",
            "first_name",
            "last_name",
            "role",
            "specialty",
            "license_number",
            "phone",
            "bio",
            "availability",
        ]
        read_only_fields = ["email", "role", "license_number"]


class AdminProfileSelfSerializer(SelfProfileSerializer):
    class Meta:
        model = AdminProfile
        fields = ["email", "first_name", "last_name", "role", "phone", "department"]
        read_only_fields = ["email", "role"]
