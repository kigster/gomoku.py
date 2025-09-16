"""
Tests for AI minimax algorithm and move finding.
"""

import time

from app.core.board import Board
from app.services.ai import GomokuAI
from app.models.game import GameSession, GameConfig, Player


class TestGomokuAI:
    """Test cases for GomokuAI class."""

    def test_ai_initialization(self):
        """Test AI initialization with parameters."""
        ai = GomokuAI(max_depth=4, timeout=30.0)
        
        assert ai.max_depth == 4
        assert ai.timeout == 30.0
        assert ai.positions_evaluated == 0

    def test_find_best_move_empty_board(self):
        """Test AI finding best move on empty board."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=2, timeout=5.0)
        
        best_move, positions = ai.find_best_move(board, Player.BLACK)
        
        assert best_move is not None
        assert len(best_move) == 2
        assert 0 <= best_move[0] < 15
        assert 0 <= best_move[1] < 15
        assert positions > 0

    def test_find_best_move_center_preference(self):
        """Test AI prefers center on first move."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=2, timeout=5.0)
        
        best_move, _ = ai.find_best_move(board, Player.BLACK)
        
        # Should return center position for first move
        assert best_move == (7, 7)

    def test_find_winning_move(self):
        """Test AI finds immediate winning move."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=2, timeout=5.0)
        
        # Set up a winning scenario for black (4 in a row, need 5th)
        for i in range(4):
            board.board[7, 7 + i] = Player.BLACK.value
            board.game_session.board[7][7 + i] = Player.BLACK.value
        
        best_move, _ = ai.find_best_move(board, Player.BLACK)
        
        # Should find the winning move at (7, 11)
        assert best_move == (7, 11)

    def test_block_opponent_win(self):
        """Test AI blocks opponent's winning move."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=3, timeout=5.0)
        
        # Set up opponent winning threat (4 in a row)
        for i in range(4):
            board.board[7, 7 + i] = Player.WHITE.value
            board.game_session.board[7][7 + i] = Player.WHITE.value
        
        best_move, _ = ai.find_best_move(board, Player.BLACK)
        
        # Should block at (7, 11) or (7, 6)
        assert best_move in [(7, 11), (7, 6)]

    def test_positions_per_second_calculation(self):
        """Test positions per second calculation."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=2, timeout=5.0)
        
        # Make a move to trigger evaluation
        board.make_move(7, 7, Player.BLACK)
        ai.find_best_move(board, Player.WHITE)
        
        pps = ai.get_positions_per_second()
        assert pps > 0

    def test_timeout_handling(self):
        """Test AI timeout handling."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=10, timeout=0.1)  # Very short timeout
        
        # Add some moves to make search more complex
        for i in range(5):
            board.make_move(7, 7 + i, Player.BLACK if i % 2 == 0 else Player.WHITE)
        
        start_time = time.time()
        best_move, _ = ai.find_best_move(board, Player.BLACK)
        elapsed = time.time() - start_time
        
        # Should timeout quickly and still return a move
        assert elapsed < 1.0  # Should be much less than 1 second
        assert best_move is not None

    def test_evaluate_position_basic(self):
        """Test basic position evaluation."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Empty board should have neutral evaluation
        score = ai._evaluate_position(board, Player.BLACK)
        assert score == 0

    def test_evaluate_position_with_stones(self):
        """Test position evaluation with stones on board."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Place some stones for black
        board.board[7, 7] = Player.BLACK.value
        board.board[7, 8] = Player.BLACK.value
        
        score = ai._evaluate_position(board, Player.BLACK)
        assert score > 0  # Should be positive for black

    def test_move_ordering(self):
        """Test move ordering for alpha-beta pruning."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Place a stone to create interesting moves
        board.make_move(7, 7, Player.BLACK)
        
        candidate_moves = board.get_interesting_moves()
        ordered_moves = ai._order_moves(board, candidate_moves, Player.WHITE)
        
        assert len(ordered_moves) > 0
        assert len(ordered_moves) <= len(candidate_moves)

    def test_quick_move_evaluation(self):
        """Test quick move evaluation for ordering."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Quick evaluation should work without errors
        score = ai._quick_move_evaluation(board, 7, 7, Player.BLACK)
        assert isinstance(score, (int, float))

    def test_check_line_threat(self):
        """Test line threat detection."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Set up a line of 3 stones
        board.board[7, 7] = Player.BLACK.value
        board.board[7, 8] = Player.BLACK.value
        board.board[7, 9] = Player.BLACK.value
        
        # Place a stone at position that would create 4 in a row
        board.board[7, 10] = Player.BLACK.value
        
        # Check if this creates a threat of length 4
        threat = ai._check_line_threat(board, 7, 10, 0, 1, Player.BLACK, 4)
        assert threat is True

    def test_pattern_analysis_horizontal(self):
        """Test pattern analysis for horizontal lines."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Create horizontal pattern
        board.board[7, 7] = Player.BLACK.value
        board.board[7, 8] = Player.BLACK.value
        board.board[7, 9] = Player.BLACK.value
        
        score = ai._analyze_pattern(board, 7, 7, 0, 1, Player.BLACK)
        assert score > 0

    def test_pattern_analysis_blocked(self):
        """Test pattern analysis with blocked ends."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI()
        
        # Create pattern with one end blocked
        board.board[7, 6] = Player.WHITE.value  # Blocker
        board.board[7, 7] = Player.BLACK.value
        board.board[7, 8] = Player.BLACK.value
        board.board[7, 9] = Player.BLACK.value
        
        score = ai._analyze_pattern(board, 7, 7, 0, 1, Player.BLACK)
        
        # Score should be lower than unblocked pattern
        # Create unblocked pattern for comparison
        board2 = Board(GameSession(config=GameConfig(board_size=15)))
        board2.board[7, 7] = Player.BLACK.value
        board2.board[7, 8] = Player.BLACK.value
        board2.board[7, 9] = Player.BLACK.value
        
        score_unblocked = ai._analyze_pattern(board2, 7, 7, 0, 1, Player.BLACK)
        assert score < score_unblocked

    def test_no_valid_moves(self):
        """Test AI behavior when no valid moves available."""
        config = GameConfig(board_size=3)  # Small board
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=2, timeout=5.0)
        
        # Fill the entire board
        for i in range(3):
            for j in range(3):
                board.board[i, j] = Player.BLACK.value
                board.game_session.board[i][j] = Player.BLACK.value
        
        best_move, positions = ai.find_best_move(board, Player.WHITE)
        
        # Should return None when no moves available
        assert best_move is None
        assert positions == 0

    def test_minimax_depth_limit(self):
        """Test minimax respects depth limit."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        ai = GomokuAI(max_depth=1, timeout=5.0)
        
        # Place a stone to create non-trivial position
        board.make_move(7, 7, Player.BLACK)
        
        best_move, positions = ai.find_best_move(board, Player.WHITE)
        
        # With depth 1, should evaluate relatively few positions
        assert best_move is not None
        assert positions > 0
        assert positions < 1000  # Should be small number for depth 1

    def test_ai_score_constants(self):
        """Test AI score constants are properly defined."""
        ai = GomokuAI()
        
        assert ai.WIN_SCORE > 0
        assert ai.LOSE_SCORE < 0
        assert abs(ai.WIN_SCORE) == abs(ai.LOSE_SCORE)
        assert ai.WIN_SCORE > max(ai.THREAT_SCORES.values())

    def test_threat_scores_ordering(self):
        """Test threat scores are properly ordered."""
        ai = GomokuAI()
        
        # Scores should be in descending order
        assert ai.THREAT_SCORES[5] > ai.THREAT_SCORES[4]
        assert ai.THREAT_SCORES[4] > ai.THREAT_SCORES[3]
        assert ai.THREAT_SCORES[3] > ai.THREAT_SCORES[2]
        assert ai.THREAT_SCORES[2] > ai.THREAT_SCORES[1]