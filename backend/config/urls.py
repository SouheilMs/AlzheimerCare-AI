from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/patients/", include("patients.urls")),
    path("api/dashboard/", include("dashboards.urls")),
    path("api/appointments/", include("appointments.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/consultations/", include("consultations.urls")),
    path("api/games/", include("games.urls")),
    path("", include("django_prometheus.urls")),

]
