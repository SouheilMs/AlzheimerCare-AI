from __future__ import annotations

import uuid
from typing import Any

from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework.request import Request
from rest_framework.utils.serializer_helpers import ReturnDict

from accounts.models import AdminProfile, UserRole
from accounts.serializers import (
    AdminProfileSelfSerializer,
    DoctorProfileSelfSerializer,
    PatientProfileSelfSerializer,
)
from audit_logs.services import create_audit_entry
from doctors.models import DoctorProfile
from patients.models import PatientProfile
from services.keycloak_admin import KeycloakAdminClient, KeycloakAdminError

User = get_user_model()

PROFILE_SERIALIZERS = {
    UserRole.PATIENT: PatientProfileSelfSerializer,
    UserRole.DOCTOR: DoctorProfileSelfSerializer,
    UserRole.ADMIN: AdminProfileSelfSerializer,
}


def _profile_for_user(user: User) -> PatientProfile | DoctorProfile | AdminProfile:
    if user.role == UserRole.PATIENT:
        profile, _ = PatientProfile.objects.get_or_create(
            user=user,
            defaults={"pseudonym": f"patient-{uuid.uuid4().hex[:12]}"},
        )
        return profile
    if user.role == UserRole.DOCTOR:
        profile, _ = DoctorProfile.objects.get_or_create(
            user=user,
            defaults={"license_number": f"TMP-{uuid.uuid4().hex[:10]}"},
        )
        return profile
    if user.role == UserRole.ADMIN:
        profile, _ = AdminProfile.objects.get_or_create(user=user)
        return profile
    raise ValueError(f"Unsupported user role: {user.role}")


def serialize_self_profile(user: User) -> ReturnDict:
    profile = _profile_for_user(user)
    serializer_class = PROFILE_SERIALIZERS[user.role]
    return serializer_class(profile).data


def update_self_profile(*, user: User, data: dict[str, Any], request: Request) -> ReturnDict:
    profile = _profile_for_user(user)
    serializer_class = PROFILE_SERIALIZERS[user.role]
    serializer = serializer_class(profile, data=data, partial=True)
    serializer.is_valid(raise_exception=True)
    changes = serializer.validated_data

    user_changes = changes.pop("user", {})
    changed_fields = [
        field for field, value in user_changes.items() if getattr(user, field) != value
    ]
    changed_fields.extend(
        field for field, value in changes.items() if getattr(profile, field) != value
    )

    with transaction.atomic():
        if any(field in {"first_name", "last_name"} for field in changed_fields):
            try:
                KeycloakAdminClient().update_user_profile(
                    user.keycloak_id,
                    first_name=user_changes.get("first_name", user.first_name),
                    last_name=user_changes.get("last_name", user.last_name),
                )
            except KeycloakAdminError as exc:
                raise KeycloakAdminError("Unable to synchronize profile with Keycloak") from exc

        for field, value in user_changes.items():
            setattr(user, field, value)
        if user_changes:
            user.save(update_fields=list(user_changes))
        for field, value in changes.items():
            setattr(profile, field, value)
        if changes:
            profile.save(update_fields=list(changes))

        if changed_fields:
            create_audit_entry(
                user=user,
                action="profile_updated",
                target_model="User",
                target_object_id=user.pk,
                path=request.path,
                method=request.method,
                metadata={"fields": sorted(changed_fields)},
            )

    return serializer_class(profile).data


def audit_self_profile_read(*, user: User, request: Request) -> None:
    create_audit_entry(
        user=user,
        action="profile_read",
        target_model="User",
        target_object_id=user.pk,
        path=request.path,
        method=request.method,
    )
