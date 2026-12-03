from rest_framework.permissions import BasePermission
from rest_framework.exceptions import PermissionDenied

from accounts.models import UserRole
from audit_logs.services import create_audit_entry
from patients.models import PatientProfile
from patients.permissions import IsAssignedDoctor, IsPatientSelf


class IsGamePatient(BasePermission):
    def has_permission(self, request, view) -> bool:
        if not request.user.is_authenticated:
            raise PermissionDenied()
        allowed = request.user.role == UserRole.PATIENT
        if not allowed and request.user.is_authenticated:
            create_audit_entry(
                user=request.user,
                action="permission_denied_sensitive_object",
                target_model="PatientProfile",
                target_object_id=getattr(getattr(request.user, "patient_profile", None), "pk", "unknown"),
                path=request.path,
                method=request.method,
                metadata={"permission": self.__class__.__name__},
            )
        return allowed


class IsGamePatientSelfOrAssignedDoctor(BasePermission):
    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, patient: PatientProfile) -> bool:
        allowed = IsPatientSelf().has_object_permission(request, view, patient) or (
            IsAssignedDoctor().has_object_permission(request, view, patient)
        )
        if not allowed:
            create_audit_entry(
                user=request.user,
                action="permission_denied_sensitive_object",
                target_model=patient.__class__.__name__,
                target_object_id=patient.pk,
                path=request.path,
                method=request.method,
                metadata={"permission": self.__class__.__name__},
            )
        return allowed
