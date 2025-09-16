"""
Board management and game logic for Gomoku.
"""

import time
from typing import List, Tuple

import numpy as np

from ..models.game import GameSession, GameState, Move, Player


class Board:
    """Manages the Gomoku game board and game logic."""

    def __init__(self, game_session: GameSession):
        """Initialize board with game session."""
        self.game_session = game_session
        self.size = game_session.config.board_size
        self.board = np.array(game_session.board, dtype=np.int8)

    def is_valid_move(self, x: int, y: int) -> bool:
        """Check if a move is valid."""
        if not (0 <= x < self.size and 0 <= y < self.size):
            return False
        return self.board[x, y] == Player.EMPTY.value

    def make_move(
        self,
        x: int,
        y: int,
        player: Player,
        time_taken: float = 0.0,
        positions_evaluated: int = 0,
    ) -> bool:
        """Make a move on the board."""
        if not self.is_valid_move(x, y):
            return False

        # Place the stone
        self.board[x, y] = player.value

        # Update game session
        self.game_session.board[x][y] = player.value
        self.game_session.last_move = (x, y)

        # Create move record
        move = Move(
            x=x,
            y=y,
            player=player,
            timestamp=time.time(),
            time_taken=time_taken,
            positions_evaluated=positions_evaluated,
        )
        self.game_session.move_history.append(move)

        # Update timing
        if player == Player.BLACK:
            self.game_session.black_time_total += time_taken
        else:
            self.game_session.white_time_total += time_taken

        # Check for win or draw
        if self.check_winner(x, y, player):
            self.game_session.winner = player
            self.game_session.game_state = GameState.FINISHED
        elif self.is_board_full():
            self.game_session.game_state = GameState.DRAW
        else:
            # Switch to next player
            self.game_session.current_player = (
                Player.WHITE if player == Player.BLACK else Player.BLACK
            )

        return True

    def check_winner(self, x: int, y: int, player: Player) -> bool:
        """Check if the player has won after placing a stone at (x, y)."""
        directions = [
            (0, 1),  # Horizontal
            (1, 0),  # Vertical
            (1, 1),  # Diagonal \
            (1, -1),  # Diagonal /
        ]

        for dx, dy in directions:
            count = 1  # Count the stone just placed

            # Check in positive direction
            i, j = x + dx, y + dy
            while (
                0 <= i < self.size
                and 0 <= j < self.size
                and self.board[i, j] == player.value
            ):
                count += 1
                i, j = i + dx, j + dy

            # Check in negative direction
            i, j = x - dx, y - dy
            while (
                0 <= i < self.size
                and 0 <= j < self.size
                and self.board[i, j] == player.value
            ):
                count += 1
                i, j = i - dx, j - dy

            if count >= 5:
                return True

        return False

    def is_board_full(self) -> bool:
        """Check if the board is full."""
        return not np.any(self.board == Player.EMPTY.value)

    def get_empty_positions(self) -> List[Tuple[int, int]]:
        """Get all empty positions on the board."""
        empty_positions = []
        for i in range(self.size):
            for j in range(self.size):
                if self.board[i, j] == Player.EMPTY.value:
                    empty_positions.append((i, j))
        return empty_positions

    def get_interesting_moves(self, radius: int = 2) -> List[Tuple[int, int]]:
        """Get moves within radius of existing stones for AI optimization."""
        if len(self.game_session.move_history) == 0:
            # First move - return center positions
            center = self.size // 2
            return [
                (center, center),
                (center - 1, center),
                (center + 1, center),
                (center, center - 1),
                (center, center + 1),
            ]

        interesting = set()

        # Add positions around all existing stones
        for i in range(self.size):
            for j in range(self.size):
                if self.board[i, j] != Player.EMPTY.value:
                    for di in range(-radius, radius + 1):
                        for dj in range(-radius, radius + 1):
                            ni, nj = i + di, j + dj
                            if (
                                0 <= ni < self.size
                                and 0 <= nj < self.size
                                and self.board[ni, nj] == Player.EMPTY.value
                            ):
                                interesting.add((ni, nj))

        return list(interesting)

    def evaluate_position(self, player: Player) -> int:
        """Evaluate the current board position for the given player."""
        score = 0
        directions = [(0, 1), (1, 0), (1, 1), (1, -1)]

        for i in range(self.size):
            for j in range(self.size):
                if self.board[i, j] == player.value:
                    for dx, dy in directions:
                        score += self._evaluate_line(i, j, dx, dy, player)

        return score

    def _evaluate_line(self, x: int, y: int, dx: int, dy: int, player: Player) -> int:
        """Evaluate a line starting from (x, y) in direction (dx, dy)."""
        count = 0
        blocked = 0

        # Count stones in this direction
        i, j = x, y
        while (
            0 <= i < self.size
            and 0 <= j < self.size
            and self.board[i, j] == player.value
        ):
            count += 1
            i, j = i + dx, j + dy

        # Check if blocked at the end
        if (
            i < 0
            or i >= self.size
            or j < 0
            or j >= self.size
            or self.board[i, j] == -player.value
        ):
            blocked += 1

        # Check in reverse direction
        i, j = x - dx, y - dy
        while (
            0 <= i < self.size
            and 0 <= j < self.size
            and self.board[i, j] == player.value
        ):
            count += 1
            i, j = i - dx, j - dy

        # Check if blocked at the other end
        if (
            i < 0
            or i >= self.size
            or j < 0
            or j >= self.size
            or self.board[i, j] == -player.value
        ):
            blocked += 1

        # Score based on count and blocking
        if count >= 5:
            return 100000
        elif count == 4 and blocked == 0:
            return 10000
        elif count == 4 and blocked == 1:
            return 1000
        elif count == 3 and blocked == 0:
            return 1000
        elif count == 3 and blocked == 1:
            return 100
        elif count == 2 and blocked == 0:
            return 100
        elif count == 2 and blocked == 1:
            return 10
        else:
            return 1

    def copy(self) -> "Board":
        """Create a copy of the board for AI simulation."""
        import copy

        new_session = copy.deepcopy(self.game_session)
        return Board(new_session)

    def undo_move(self, x: int, y: int) -> None:
        """Undo a move (for AI simulation)."""
        self.board[x, y] = Player.EMPTY.value
        self.game_session.board[x][y] = Player.EMPTY.value
