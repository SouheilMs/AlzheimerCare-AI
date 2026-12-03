from __future__ import annotations

import secrets
import time
from base64 import urlsafe_b64encode
from hashlib import sha256
from typing import Any

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core import signing
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from audit_logs.services import create_audit_entry
from games.models import Difficulty, GameSession, GameType
from games.permissions import IsGamePatient
from games.serializers import GameSessionSerializer
from games.services import compute_score
from games.sudoku.generator import generate_puzzle, sudoku_shape
from patients.models import PatientProfile

_TOKEN_SALT = "games.sudoku.puzzle.v1"
_TOKEN_MAX_AGE = 24 * 60 * 60


class SudokuQuerySerializer(serializers.Serializer):
    difficulty = serializers.ChoiceField(choices=Difficulty.choices, default=Difficulty.EASY)


class SudokuSubmitSerializer(serializers.Serializer):
    puzzle_id = serializers.CharField(max_length=2000)
    grid = serializers.ListField(child=serializers.ListField(child=serializers.IntegerField(min_value=0, max_value=9)))
    duration_seconds = serializers.IntegerField(min_value=0, max_value=86400)
    hints_used = serializers.IntegerField(min_value=0, max_value=81, required=False, default=0)
    errors = serializers.IntegerField(min_value=0, max_value=10000, required=False, default=0)


class SudokuHintSerializer(serializers.Serializer):
    puzzle_id = serializers.CharField(max_length=2000)
    grid = serializers.ListField(child=serializers.ListField(child=serializers.IntegerField(min_value=0, max_value=9)))


def _encode(payload: dict[str, Any]) -> str:
    signed = signing.dumps(payload, salt=_TOKEN_SALT, compress=True)
    key = urlsafe_b64encode(sha256(f"{settings.SECRET_KEY}:{_TOKEN_SALT}".encode()).digest())
    return Fernet(key).encrypt(signed.encode("ascii")).decode("ascii")


def _decode(token: str) -> dict[str, Any]:
    try:
        key = urlsafe_b64encode(sha256(f"{settings.SECRET_KEY}:{_TOKEN_SALT}".encode()).digest())
        signed = Fernet(key).decrypt(token.encode("ascii")).decode("ascii")
        payload = signing.loads(signed, salt=_TOKEN_SALT, max_age=_TOKEN_MAX_AGE)
    except (InvalidToken, UnicodeEncodeError, UnicodeDecodeError, signing.BadSignature) as error:
        raise serializers.ValidationError({"puzzle_id": "Puzzle identifier is invalid or expired"}) from error
    if not isinstance(payload, dict) or payload.get("difficulty") not in Difficulty.values:
        raise serializers.ValidationError({"puzzle_id": "Puzzle identifier is invalid or expired"})
    started_at = payload.get("started_at")
    if not isinstance(started_at, int) or time.time() - started_at > _TOKEN_MAX_AGE:
        raise serializers.ValidationError({"puzzle_id": "Puzzle identifier is invalid or expired"})
    return payload


def _validate_grid(grid: list[list[int]], size: int) -> None:
    if len(grid) != size or any(len(row) != size for row in grid):
        raise serializers.ValidationError({"grid": "Grid dimensions do not match the puzzle"})
    if any(type(value) is not int or not 0 <= value <= size for row in grid for value in row):
        raise serializers.ValidationError({"grid": "Grid contains an invalid value"})


def _puzzle(payload: dict[str, Any]):
    return generate_puzzle(payload["difficulty"], payload["seed"])


class SudokuNewView(APIView):
    permission_classes = [IsGamePatient]
    throttle_scope = "games"

    def get(self, request):
        query = SudokuQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        difficulty = query.validated_data["difficulty"]
        seed = secrets.randbits(64)
        payload = {
            "seed": seed,
            "difficulty": difficulty,
            "hints_used": 0,
            "started_at": int(time.time()),
        }
        grid, _ = generate_puzzle(difficulty, seed)
        return Response({
            "puzzle_id": _encode(payload),
            "size": len(grid),
            "grid": grid,
        })


class SudokuHintView(APIView):
    permission_classes = [IsGamePatient]
    throttle_scope = "games"

    def post(self, request):
        serializer = SudokuHintSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = _decode(serializer.validated_data["puzzle_id"])
        puzzle, solution = _puzzle(payload)
        size = len(puzzle)
        grid = serializer.validated_data["grid"]
        _validate_grid(grid, size)
        for row in range(size):
            for column in range(size):
                if puzzle[row][column] and grid[row][column] != puzzle[row][column]:
                    raise serializers.ValidationError({"grid": "Given cells cannot be changed"})
        empty = next(
            ((row, column) for row in range(size) for column in range(size) if grid[row][column] == 0),
            None,
        )
        if empty is None:
            return Response({"detail": "There are no empty cells"})
        row, column = empty
        grid[row][column] = solution[row][column]
        payload["hints_used"] = min(size * size, int(payload.get("hints_used", 0)) + 1)
        return Response({
            "puzzle_id": _encode(payload),
            "grid": grid,
            "row": row,
            "column": column,
            "value": solution[row][column],
            "hints_used": payload["hints_used"],
        })


class SudokuSubmitView(APIView):
    permission_classes = [IsGamePatient]
    throttle_scope = "games"

    def post(self, request):
        serializer = SudokuSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        payload = _decode(data["puzzle_id"])
        puzzle, solution = _puzzle(payload)
        size = len(solution)
        grid = data["grid"]
        _validate_grid(grid, size)
        for row in range(size):
            for column in range(size):
                if puzzle[row][column] and grid[row][column] != puzzle[row][column]:
                    raise serializers.ValidationError({"grid": "Given cells cannot be changed"})
        errors = sum(
            grid[row][column] != 0 and grid[row][column] != solution[row][column]
            for row in range(size)
            for column in range(size)
        )
        succeeded = sum(
            grid[row][column] == solution[row][column]
            for row in range(size)
            for column in range(size)
        )
        completed = all(grid[row][column] == solution[row][column] for row in range(size) for column in range(size))
        # Use the signed server start time rather than trusting client-provided timing or error counts.
        duration = min(_TOKEN_MAX_AGE, max(0, int(time.time()) - payload["started_at"]))
        hints_used = int(payload.get("hints_used", 0))
        result = {
            "succeeded": succeeded,
            "total": size * size,
            "errors": errors,
            "hints_used": hints_used,
            "duration_seconds": duration,
        }
        scoring_result = {**result, "errors": errors + hints_used * 3}
        breakdown = compute_score(GameType.SUDOKU, payload["difficulty"], scoring_result)
        patient: PatientProfile | None = getattr(request.user, "patient_profile", None)
        if patient is None:
            return Response({"detail": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
        session = GameSession.objects.create(
            patient=patient,
            game_type=GameType.SUDOKU,
            difficulty=payload["difficulty"],
            score=breakdown.score,
            accuracy=breakdown.accuracy,
            duration_seconds=duration,
            errors=errors,
            items_total=size * size,
            completed=completed,
            raw_result=result,
        )
        create_audit_entry(
            user=request.user,
            action="game_session_created",
            target_model="GameSession",
            target_object_id=session.pk,
            path=request.path,
            method=request.method,
            metadata={"game_type": GameType.SUDOKU, "difficulty": payload["difficulty"]},
        )
        return Response(GameSessionSerializer(session).data, status=status.HTTP_201_CREATED)
