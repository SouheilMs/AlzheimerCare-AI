from django.urls import path

from games.questionnaire.views import QuestionnaireView, ReferenceProfileView
from games.sudoku.views import SudokuHintView, SudokuNewView, SudokuSubmitView
from games.views import GameProgressView, GameSessionsView

urlpatterns = [
    path("", GameSessionsView.as_view(), name="game-sessions"),
    path("sessions/", GameSessionsView.as_view(), name="game-session-list"),
    path("progress/", GameProgressView.as_view(), name="game-progress"),
    path("questionnaire/", QuestionnaireView.as_view(), name="questionnaire"),
    path("questionnaire/submit/", QuestionnaireView.as_view(), name="questionnaire-submit"),
    path("sudoku/new/", SudokuNewView.as_view(), name="sudoku-new"),
    path("sudoku/submit/", SudokuSubmitView.as_view(), name="sudoku-submit"),
    path("sudoku/hint/", SudokuHintView.as_view(), name="sudoku-hint"),
]
