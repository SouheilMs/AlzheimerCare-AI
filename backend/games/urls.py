from django.urls import path

from games.views import GameProgressView, GameSessionsView

urlpatterns = [
    path("", GameSessionsView.as_view(), name="game-sessions"),
    path("sessions/", GameSessionsView.as_view(), name="game-session-list"),
    path("progress/", GameProgressView.as_view(), name="game-progress"),
]
