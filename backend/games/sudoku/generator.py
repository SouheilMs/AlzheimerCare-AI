from __future__ import annotations

import random
from typing import TypeAlias

Grid: TypeAlias = list[list[int]]
_SHAPES: dict[str, tuple[int, int, int]] = {
    "easy": (4, 2, 2),
    "medium": (6, 2, 3),
    "hard": (9, 3, 3),
}
_CLUES = {"easy": 8, "medium": 16, "hard": 38}


def _candidates(grid: Grid, row: int, column: int, size: int, box_rows: int, box_columns: int) -> list[int]:
    used = set(grid[row])
    used.update(grid[index][column] for index in range(size))
    start_row = row // box_rows * box_rows
    start_column = column // box_columns * box_columns
    used.update(
        grid[r][c]
        for r in range(start_row, start_row + box_rows)
        for c in range(start_column, start_column + box_columns)
    )
    return [value for value in range(1, size + 1) if value not in used]


def count_solutions(grid: Grid, box_rows: int, box_columns: int, limit: int = 2) -> int:
    """Count solutions, stopping as soon as the requested limit is reached."""
    size = len(grid)
    if size not in (4, 6, 9) or any(len(row) != size for row in grid):
        return 0
    first_empty: tuple[int, int] | None = None
    best: list[int] | None = None
    for row in range(size):
        for column in range(size):
            if grid[row][column] == 0:
                options = _candidates(grid, row, column, size, box_rows, box_columns)
                if not options:
                    return 0
                if best is None or len(options) < len(best):
                    first_empty, best = (row, column), options
    if first_empty is None:
        return 1
    row, column = first_empty
    solutions = 0
    for value in best or []:
        grid[row][column] = value
        solutions += count_solutions(grid, box_rows, box_columns, limit - solutions)
        grid[row][column] = 0
        if solutions >= limit:
            break
    return solutions


def _fill_grid(size: int, box_rows: int, box_columns: int, rng: random.Random) -> Grid:
    grid = [[0] * size for _ in range(size)]

    def fill() -> bool:
        empty = [
            (len(options), row, column, options)
            for row in range(size)
            for column in range(size)
            if grid[row][column] == 0
            for options in [_candidates(grid, row, column, size, box_rows, box_columns)]
        ]
        if not empty:
            return True
        _, row, column, options = min(empty, key=lambda item: item[0])
        rng.shuffle(options)
        for value in options:
            grid[row][column] = value
            if fill():
                return True
            grid[row][column] = 0
        return False

    if not fill():
        raise RuntimeError("Unable to generate a complete Sudoku grid")
    return grid


def generate_puzzle(difficulty: str, seed: int) -> tuple[Grid, Grid]:
    """Generate a deterministic puzzle and its unique solution for the seed."""
    if difficulty not in _SHAPES:
        raise ValueError("Unsupported Sudoku difficulty")
    size, box_rows, box_columns = _SHAPES[difficulty]
    rng = random.Random(seed)
    solution = _fill_grid(size, box_rows, box_columns, rng)
    puzzle = [row[:] for row in solution]
    positions = [(row, column) for row in range(size) for column in range(size)]
    rng.shuffle(positions)
    clues = _CLUES[difficulty]
    for row, column in positions:
        if sum(value != 0 for puzzle_row in puzzle for value in puzzle_row) <= clues:
            break
        previous = puzzle[row][column]
        puzzle[row][column] = 0
        if count_solutions(puzzle, box_rows, box_columns) != 1:
            puzzle[row][column] = previous
    return puzzle, solution


def sudoku_shape(difficulty: str) -> tuple[int, int, int]:
    try:
        return _SHAPES[difficulty]
    except KeyError as error:
        raise ValueError("Unsupported Sudoku difficulty") from error
