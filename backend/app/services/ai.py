"""
AI service with minimax algorithm and alpha-beta pruning for Gomoku.
"""

import time
from dataclasses import dataclass
from enum import Enum
from typing import Dict, List, Optional, Tuple

from ..core.board import Board
from ..models.game import Player


class ThreatType(Enum):
    """Types of threats in Gomoku."""

    FIVE = "five"  # Winning threat
    STRAIGHT_FOUR = "straight_four"  # Immediate win threat
    FOUR = "four"  # Four with one gap
    THREE = "three"  # Three in a row
    BROKEN_THREE = "broken_three"  # Three with gap
    TWO = "two"  # Two in a row


@dataclass
class Threat:
    """Represents a threat pattern on the board."""

    type: ThreatType
    positions: List[Tuple[int, int]]
    player: Player
    direction: Tuple[int, int]
    priority: int
    blocking_moves: List[Tuple[int, int]]


class GomokuAI:
    """AI player using minimax with alpha-beta pruning and threat-space search."""

    # Score constants
    WIN_SCORE = 1000000
    LOSE_SCORE = -1000000

    # Threat priorities (higher = more urgent)
    THREAT_PRIORITIES = {
        ThreatType.FIVE: 1000000,
        ThreatType.STRAIGHT_FOUR: 100000,
        ThreatType.FOUR: 10000,
        ThreatType.THREE: 1000,
        ThreatType.BROKEN_THREE: 500,
        ThreatType.TWO: 100,
    }

    @staticmethod
    def _get_opponent(player: Player) -> Player:
        """Get the opponent of the given player."""
        return Player.WHITE if player == Player.BLACK else Player.BLACK

    # Threat scores based on pattern analysis
    THREAT_SCORES = {
        5: 100000,  # Five in a row (win)
        4: 10000,  # Four in a row (immediate threat)
        3: 1000,  # Three in a row
        2: 100,  # Two in a row
        1: 10,  # Single stone
    }

    def __init__(self, max_depth: int = 6, timeout: float = 60.0):
        """Initialize AI with configuration."""
        self.max_depth = max_depth
        self.timeout = timeout
        self.positions_evaluated = 0
        self.start_time = 0.0
        self.timed_out = False

        # Threat-space search components
        self.threat_cache: Dict[str, List[Threat]] = {}
        self.pattern_cache: Dict[str, float] = {}

        # Pre-computed direction vectors
        self.directions = [(0, 1), (1, 0), (1, 1), (1, -1)]

    def find_best_move(
        self, board: Board, player: Player
    ) -> Tuple[Optional[Tuple[int, int]], int]:
        """Find the best move for the given player."""
        self.positions_evaluated = 0
        self.start_time = time.time()
        self.timed_out = False

        best_move = None
        best_score = float("-inf")

        # Threat-space analysis first
        threats = self._analyze_threats(board)

        # Handle critical threats immediately
        critical_move = self._handle_critical_threats(board, threats, player)
        if critical_move:
            return critical_move, self.positions_evaluated

        # Get candidate moves with threat-aware filtering
        candidate_moves = self._get_threat_aware_moves(board, threats)

        if not candidate_moves:
            return None, 0

        # If first move, play near center (if available)
        if len(board.game_session.move_history) == 0:
            center = board.size // 2
            if board.is_valid_move(center, center):
                return (center, center), 1

        # Try each candidate move
        for x, y in candidate_moves:
            if self._is_timed_out():
                break

            if board.is_valid_move(x, y):
                # Simulate move
                board.board[x, y] = player.value
                board.game_session.board[x][y] = player.value

                # Check for immediate win
                if board.check_winner(x, y, player):
                    board.undo_move(x, y)
                    return (x, y), self.positions_evaluated

                # Evaluate position with minimax
                score = self._minimax(
                    board,
                    self.max_depth - 1,
                    float("-inf"),
                    float("inf"),
                    False,
                    player,
                    self._get_opponent(player),
                )

                # Undo move
                board.undo_move(x, y)

                if score > best_score:
                    best_score = score
                    best_move = (x, y)

        return best_move, self.positions_evaluated

    def _minimax(
        self,
        board: Board,
        depth: int,
        alpha: float,
        beta: float,
        maximizing: bool,
        ai_player: Player,
        current_player: Player,
    ) -> float:
        """Minimax algorithm with alpha-beta pruning."""
        self.positions_evaluated += 1

        # Check timeout
        if self._is_timed_out():
            self.timed_out = True
            return 0

        # Terminal conditions
        if depth == 0:
            return self._evaluate_position(board, ai_player)

        # Check for immediate wins/losses
        last_move = board.game_session.last_move
        if last_move:
            x, y = last_move
            opponent = self._get_opponent(current_player)
            if board.board[x, y] == opponent.value and board.check_winner(
                x, y, opponent
            ):
                return self.LOSE_SCORE if opponent != ai_player else self.WIN_SCORE

        candidate_moves = board.get_interesting_moves()
        if not candidate_moves:
            return self._evaluate_position(board, ai_player)

        # Sort moves using advanced threat-aware ordering
        candidate_moves = self._order_moves_with_threats(
            board, candidate_moves, current_player
        )

        if maximizing:
            max_eval = float("-inf")
            for x, y in candidate_moves:
                if board.is_valid_move(x, y):
                    # Make move
                    board.board[x, y] = current_player.value
                    board.game_session.board[x][y] = current_player.value
                    board.game_session.last_move = (x, y)

                    # Recursive call
                    eval_score = self._minimax(
                        board,
                        depth - 1,
                        alpha,
                        beta,
                        False,
                        ai_player,
                        self._get_opponent(current_player),
                    )

                    # Undo move
                    board.undo_move(x, y)

                    max_eval = max(max_eval, eval_score)
                    alpha = max(alpha, eval_score)

                    if beta <= alpha:
                        break  # Alpha-beta pruning

            return max_eval
        else:
            min_eval = float("inf")
            for x, y in candidate_moves:
                if board.is_valid_move(x, y):
                    # Make move
                    board.board[x, y] = current_player.value
                    board.game_session.board[x][y] = current_player.value
                    board.game_session.last_move = (x, y)

                    # Recursive call
                    eval_score = self._minimax(
                        board,
                        depth - 1,
                        alpha,
                        beta,
                        True,
                        ai_player,
                        self._get_opponent(current_player),
                    )

                    # Undo move
                    board.undo_move(x, y)

                    min_eval = min(min_eval, eval_score)
                    beta = min(beta, eval_score)

                    if beta <= alpha:
                        break  # Alpha-beta pruning

            return min_eval

    def _evaluate_position(self, board: Board, player: Player) -> float:
        """Evaluate the current position for the given player."""
        my_score = self._calculate_player_score(board, player)
        opponent_score = self._calculate_player_score(board, self._get_opponent(player))

        return my_score - opponent_score

    def _calculate_player_score(self, board: Board, player: Player) -> float:
        """Calculate score for a specific player."""
        score = 0.0
        directions = [(0, 1), (1, 0), (1, 1), (1, -1)]  # Horizontal, Vertical, Diagonal

        # Analyze all positions on the board
        for i in range(board.size):
            for j in range(board.size):
                if board.board[i, j] == player.value:
                    # Analyze patterns in all directions
                    for dx, dy in directions:
                        pattern_score = self._analyze_pattern(
                            board, i, j, dx, dy, player
                        )
                        score += pattern_score

        return score

    def _analyze_pattern(
        self, board: Board, x: int, y: int, dx: int, dy: int, player: Player
    ) -> float:
        """Analyze pattern in a specific direction from a given position."""
        consecutive = 0
        open_ends = 0

        # Count consecutive stones in positive direction
        i, j = x, y
        while (
            0 <= i < board.size
            and 0 <= j < board.size
            and board.board[i, j] == player.value
        ):
            consecutive += 1
            i, j = i + dx, j + dy

        # Check if end is open
        if (
            0 <= i < board.size
            and 0 <= j < board.size
            and board.board[i, j] == Player.EMPTY.value
        ):
            open_ends += 1

        # Count consecutive stones in negative direction
        i, j = x - dx, y - dy
        while (
            0 <= i < board.size
            and 0 <= j < board.size
            and board.board[i, j] == player.value
        ):
            consecutive += 1
            i, j = i - dx, j - dy

        # Check if other end is open
        if (
            0 <= i < board.size
            and 0 <= j < board.size
            and board.board[i, j] == Player.EMPTY.value
        ):
            open_ends += 1

        # Calculate score based on pattern
        if consecutive >= 5:
            return self.WIN_SCORE

        base_score = self.THREAT_SCORES.get(consecutive, 0)

        # Bonus for open ends
        if open_ends == 2:
            base_score *= 2  # Double bonus for open patterns
        elif open_ends == 1:
            base_score *= 1.5  # Moderate bonus for semi-open patterns

        return base_score

    def _order_moves(
        self, board: Board, moves: List[Tuple[int, int]], player: Player
    ) -> List[Tuple[int, int]]:
        """Order moves for better alpha-beta pruning efficiency."""
        move_scores = []

        for x, y in moves:
            if board.is_valid_move(x, y):
                # Quick evaluation for move ordering
                score = self._quick_move_evaluation(board, x, y, player)
                move_scores.append((score, x, y))

        # Sort by score descending (best moves first)
        move_scores.sort(reverse=True, key=lambda item: item[0])
        return [(x, y) for _, x, y in move_scores]

    def _quick_move_evaluation(
        self, board: Board, x: int, y: int, player: Player
    ) -> float:
        """Quick evaluation of a move without full board analysis."""
        score = 0.0
        directions = [(0, 1), (1, 0), (1, 1), (1, -1)]

        # Temporarily place the stone
        board.board[x, y] = player.value

        # Check immediate threats and opportunities
        for dx, dy in directions:
            # Check for winning move
            if self._check_line_threat(board, x, y, dx, dy, player, 5):
                score += 100000
            # Check for blocking opponent's win
            elif self._check_line_threat(
                board, x, y, dx, dy, self._get_opponent(player), 5
            ):
                score += 50000
            # Check for creating threats
            elif self._check_line_threat(board, x, y, dx, dy, player, 4):
                score += 10000
            # Check for blocking opponent threats
            elif self._check_line_threat(
                board, x, y, dx, dy, self._get_opponent(player), 4
            ):
                score += 5000

        # Remove the temporary stone
        board.board[x, y] = Player.EMPTY.value

        return score

    def _check_line_threat(
        self,
        board: Board,
        x: int,
        y: int,
        dx: int,
        dy: int,
        player: Player,
        target_length: int,
    ) -> bool:
        """Check if placing a stone creates a threat of target length."""
        count = 1  # Count the stone we just placed

        # Count in positive direction
        i, j = x + dx, y + dy
        while (
            0 <= i < board.size
            and 0 <= j < board.size
            and board.board[i, j] == player.value
        ):
            count += 1
            i, j = i + dx, j + dy

        # Count in negative direction
        i, j = x - dx, y - dy
        while (
            0 <= i < board.size
            and 0 <= j < board.size
            and board.board[i, j] == player.value
        ):
            count += 1
            i, j = i - dx, j - dy

        return count >= target_length

    def _is_timed_out(self) -> bool:
        """Check if AI has exceeded the time limit."""
        return time.time() - self.start_time > self.timeout

    def get_positions_per_second(self) -> int:
        """Calculate positions evaluated per second."""
        elapsed = time.time() - self.start_time
        if elapsed > 0:
            return int(self.positions_evaluated / elapsed)
        return 0

    def _analyze_threats(self, board: Board) -> Dict[Player, List[Threat]]:
        """Analyze all threats on the board using pattern recognition."""
        board_hash = self._get_board_hash(board)

        if board_hash in self.threat_cache:
            return self.threat_cache[board_hash]

        threats: Dict[Player, List[Threat]] = {Player.BLACK: [], Player.WHITE: []}

        for player in [Player.BLACK, Player.WHITE]:
            player_threats = self._find_player_threats(board, player)
            threats[player] = player_threats

        self.threat_cache[board_hash] = threats
        return threats

    def _find_player_threats(self, board: Board, player: Player) -> List[Threat]:
        """Find all threats for a specific player."""
        threats = []

        # Scan board for threat patterns
        for i in range(board.size):
            for j in range(board.size):
                if board.board[i, j] == player.value:
                    # Check all directions from this stone
                    for dx, dy in self.directions:
                        threat = self._analyze_line_threat(board, i, j, dx, dy, player)
                        if threat:
                            threats.append(threat)

        # Remove duplicate threats and sort by priority
        unique_threats = self._deduplicate_threats(threats)
        return sorted(unique_threats, key=lambda t: t.priority, reverse=True)

    def _analyze_line_threat(
        self, board: Board, x: int, y: int, dx: int, dy: int, player: Player
    ) -> Optional[Threat]:
        """Analyze threat pattern in a specific direction."""
        # Get the line pattern around this position
        pattern, positions = self._extract_line_pattern(board, x, y, dx, dy, player)

        # Classify the threat type
        threat_type = self._classify_pattern(pattern)
        if not threat_type:
            return None

        # Find blocking moves
        blocking_moves = self._find_blocking_moves(board, positions, pattern, player)

        return Threat(
            type=threat_type,
            positions=positions,
            player=player,
            direction=(dx, dy),
            priority=self.THREAT_PRIORITIES[threat_type],
            blocking_moves=blocking_moves,
        )

    def _extract_line_pattern(
        self, board: Board, x: int, y: int, dx: int, dy: int, player: Player
    ) -> Tuple[str, List[Tuple[int, int]]]:
        """Extract pattern string and positions along a line."""
        pattern = ""
        positions = []

        # Extend pattern in both directions
        start_x, start_y = x, y

        # Go back to find start of pattern
        while 0 <= start_x - dx < board.size and 0 <= start_y - dy < board.size:
            test_x, test_y = start_x - dx, start_y - dy
            cell_value = board.board[test_x, test_y]
            if cell_value == Player.EMPTY.value or cell_value == player.value:
                start_x, start_y = test_x, test_y
            else:
                break

        # Build pattern string from start position
        curr_x, curr_y = start_x, start_y
        for _ in range(9):  # Look at 9 positions max
            if 0 <= curr_x < board.size and 0 <= curr_y < board.size:
                cell_value = board.board[curr_x, curr_y]
                if cell_value == player.value:
                    pattern += "X"
                elif cell_value == Player.EMPTY.value:
                    pattern += "."
                else:
                    pattern += "O"
                positions.append((curr_x, curr_y))
                curr_x, curr_y = curr_x + dx, curr_y + dy
            else:
                break

        return pattern, positions

    def _classify_pattern(self, pattern: str) -> Optional[ThreatType]:
        """Classify threat type based on pattern."""
        # Five in a row
        if "XXXXX" in pattern:
            return ThreatType.FIVE

        # Straight four (immediate win threat)
        if ".XXXX." in pattern:
            return ThreatType.STRAIGHT_FOUR

        # Four patterns
        if "XXXX." in pattern or ".XXXX" in pattern:
            return ThreatType.FOUR
        if "XXX.X" in pattern or "X.XXX" in pattern:
            return ThreatType.FOUR

        # Three patterns
        if ".XXX." in pattern:
            return ThreatType.THREE
        if "XXX.." in pattern or "..XXX" in pattern:
            return ThreatType.THREE

        # Broken three
        if "XX.X." in pattern or ".X.XX" in pattern:
            return ThreatType.BROKEN_THREE
        if "X.XX." in pattern or ".XX.X" in pattern:
            return ThreatType.BROKEN_THREE

        # Two patterns
        if ".XX." in pattern or "XX.." in pattern or "..XX" in pattern:
            return ThreatType.TWO

        return None

    def _find_blocking_moves(
        self,
        board: Board,
        positions: List[Tuple[int, int]],
        pattern: str,
        player: Player,
    ) -> List[Tuple[int, int]]:
        """Find moves that can block this threat."""
        blocking_moves = []

        for i, (x, y) in enumerate(positions):
            if i < len(pattern) and pattern[i] == "." and board.is_valid_move(x, y):
                blocking_moves.append((x, y))

        return blocking_moves

    def _handle_critical_threats(
        self, board: Board, threats: Dict[Player, List[Threat]], player: Player
    ) -> Optional[Tuple[int, int]]:
        """Handle critical threats that require immediate response."""
        opponent = self._get_opponent(player)

        # Check for immediate wins
        for threat in threats[player]:
            if threat.type in [ThreatType.FIVE, ThreatType.STRAIGHT_FOUR]:
                if threat.blocking_moves:
                    return threat.blocking_moves[0]

        # Check for threats to block
        for threat in threats[opponent]:
            if threat.type in [ThreatType.FIVE, ThreatType.STRAIGHT_FOUR]:
                if threat.blocking_moves:
                    return threat.blocking_moves[0]

        return None

    def _get_threat_aware_moves(
        self, board: Board, threats: Dict[Player, List[Threat]]
    ) -> List[Tuple[int, int]]:
        """Get candidate moves prioritized by threat analysis."""
        candidate_moves = set()

        # Add all threat-related moves
        for player_threats in threats.values():
            for threat in player_threats:
                candidate_moves.update(threat.blocking_moves)

        # Add moves near existing stones
        interesting_moves = board.get_interesting_moves()
        candidate_moves.update(interesting_moves)

        return list(candidate_moves)

    def _order_moves_with_threats(
        self, board: Board, moves: List[Tuple[int, int]], player: Player
    ) -> List[Tuple[int, int]]:
        """Order moves using threat-aware evaluation."""
        move_scores = []

        for x, y in moves:
            if board.is_valid_move(x, y):
                score = self._evaluate_move_with_threats(board, x, y, player)
                move_scores.append((score, x, y))

        move_scores.sort(reverse=True, key=lambda item: item[0])
        return [(x, y) for _, x, y in move_scores]

    def _evaluate_move_with_threats(
        self, board: Board, x: int, y: int, player: Player
    ) -> float:
        """Evaluate move considering threat creation and blocking."""
        score = 0.0

        # Temporarily place the stone
        original_value = board.board[x, y]
        board.board[x, y] = player.value
        board.game_session.board[x][y] = player.value

        # Analyze threats created by this move
        new_threats = self._analyze_threats(board)

        # Score based on threats created for player
        for threat in new_threats[player]:
            score += float(threat.priority)

        # Score based on threats blocked for opponent
        opponent = self._get_opponent(player)
        for threat in new_threats[opponent]:
            if (x, y) in threat.blocking_moves:
                score += (
                    threat.priority * 0.8
                )  # Blocking is slightly less valuable than creating

        # Restore original state
        board.board[x, y] = original_value
        board.game_session.board[x][y] = original_value

        return score

    def _deduplicate_threats(self, threats: List[Threat]) -> List[Threat]:
        """Remove duplicate threats that cover the same positions."""
        unique_threats = []
        seen_positions = set()

        for threat in threats:
            positions_tuple = tuple(sorted(threat.positions))
            if positions_tuple not in seen_positions:
                unique_threats.append(threat)
                seen_positions.add(positions_tuple)

        return unique_threats

    def _get_board_hash(self, board: Board) -> str:
        """Generate a hash for the current board state for caching."""
        return str(board.board.tobytes())
