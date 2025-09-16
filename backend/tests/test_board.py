"""
Tests for board management and game logic.
"""

import numpy as np

from app.core.board import Board
from app.models.game import GameSession, GameConfig, Player, GameState


class TestBoard:
    """Test cases for Board class."""

    def test_board_initialization(self):
        """Test board initialization with game session."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        assert board.size == 15
        assert board.board.shape == (15, 15)
        assert np.all(board.board == Player.EMPTY.value)

    def test_valid_move_empty_cell(self):
        """Test valid move on empty cell."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        assert board.is_valid_move(7, 7) is True

    def test_valid_move_occupied_cell(self):
        """Test invalid move on occupied cell."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place a stone first
        board.make_move(7, 7, Player.BLACK)
        
        # Try to place another stone on the same position
        assert board.is_valid_move(7, 7) is False

    def test_valid_move_out_of_bounds(self):
        """Test invalid move out of bounds."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        assert board.is_valid_move(-1, 0) is False
        assert board.is_valid_move(15, 0) is False
        assert board.is_valid_move(0, -1) is False
        assert board.is_valid_move(0, 15) is False

    def test_make_move_success(self):
        """Test successful move placement."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        result = board.make_move(7, 7, Player.BLACK, 1.5)
        
        assert result is True
        assert board.board[7, 7] == Player.BLACK.value
        assert session.board[7][7] == Player.BLACK.value
        assert session.last_move == (7, 7)
        assert len(session.move_history) == 1
        assert session.move_history[0].x == 7
        assert session.move_history[0].y == 7
        assert session.move_history[0].player == Player.BLACK
        assert session.move_history[0].time_taken == 1.5

    def test_make_move_invalid(self):
        """Test failed move placement."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place first stone
        board.make_move(7, 7, Player.BLACK)
        
        # Try to place on same position
        result = board.make_move(7, 7, Player.WHITE)
        
        assert result is False
        assert len(session.move_history) == 1  # Should still be 1

    def test_player_alternation(self):
        """Test that players alternate correctly."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Black plays first
        assert session.current_player == Player.BLACK
        board.make_move(7, 7, Player.BLACK)
        assert session.current_player == Player.WHITE
        
        # White plays second
        board.make_move(7, 8, Player.WHITE)
        assert session.current_player == Player.BLACK

    def test_check_winner_horizontal(self):
        """Test horizontal win detection."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place 5 stones horizontally
        for i in range(5):
            board.board[7, 7 + i] = Player.BLACK.value
        
        assert board.check_winner(7, 7, Player.BLACK) is True
        assert board.check_winner(7, 8, Player.BLACK) is True
        assert board.check_winner(7, 11, Player.BLACK) is True

    def test_check_winner_vertical(self):
        """Test vertical win detection."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place 5 stones vertically
        for i in range(5):
            board.board[7 + i, 7] = Player.BLACK.value
        
        assert board.check_winner(7, 7, Player.BLACK) is True
        assert board.check_winner(8, 7, Player.BLACK) is True
        assert board.check_winner(11, 7, Player.BLACK) is True

    def test_check_winner_diagonal_down(self):
        """Test diagonal (\\) win detection."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place 5 stones diagonally
        for i in range(5):
            board.board[7 + i, 7 + i] = Player.BLACK.value
        
        assert board.check_winner(7, 7, Player.BLACK) is True
        assert board.check_winner(9, 9, Player.BLACK) is True
        assert board.check_winner(11, 11, Player.BLACK) is True

    def test_check_winner_diagonal_up(self):
        """Test diagonal (/) win detection."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place 5 stones diagonally
        for i in range(5):
            board.board[11 - i, 7 + i] = Player.BLACK.value
        
        assert board.check_winner(11, 7, Player.BLACK) is True
        assert board.check_winner(9, 9, Player.BLACK) is True
        assert board.check_winner(7, 11, Player.BLACK) is True

    def test_check_winner_no_win(self):
        """Test no win detection with 4 stones."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place only 4 stones horizontally
        for i in range(4):
            board.board[7, 7 + i] = Player.BLACK.value
        
        assert board.check_winner(7, 7, Player.BLACK) is False

    def test_game_state_win(self):
        """Test game state changes to finished on win."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        session.game_state = GameState.RUNNING
        board = Board(session)
        
        # Set up a winning scenario
        for i in range(4):
            board.board[7, 7 + i] = Player.BLACK.value
        
        # Make the winning move
        board.make_move(7, 11, Player.BLACK)
        
        assert session.game_state == GameState.FINISHED
        assert session.winner == Player.BLACK

    def test_is_board_full_empty(self):
        """Test board full detection on empty board."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        assert board.is_board_full() is False

    def test_is_board_full_partial(self):
        """Test board full detection on partially filled board."""
        config = GameConfig(board_size=3)  # Small board for testing
        session = GameSession(config=config)
        board = Board(session)
        
        # Fill most cells
        board.board[0, 0] = Player.BLACK.value
        board.board[0, 1] = Player.WHITE.value
        board.board[1, 0] = Player.BLACK.value
        
        assert board.is_board_full() is False

    def test_is_board_full_complete(self):
        """Test board full detection on completely filled board."""
        config = GameConfig(board_size=3)  # Small board for testing
        session = GameSession(config=config)
        board = Board(session)
        
        # Fill all cells
        board.board.fill(Player.BLACK.value)
        
        assert board.is_board_full() is True

    def test_get_interesting_moves_first_move(self):
        """Test interesting moves for first move."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        moves = board.get_interesting_moves()
        
        # Should return center positions
        assert len(moves) == 5
        assert (7, 7) in moves  # Center

    def test_get_interesting_moves_with_stones(self):
        """Test interesting moves around existing stones."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place a stone
        board.make_move(7, 7, Player.BLACK)
        
        moves = board.get_interesting_moves()
        
        # Should include positions around the placed stone
        assert (6, 6) in moves
        assert (6, 7) in moves
        assert (6, 8) in moves
        assert (7, 6) in moves
        assert (7, 8) in moves
        assert (8, 6) in moves
        assert (8, 7) in moves
        assert (8, 8) in moves

    def test_time_tracking(self):
        """Test time tracking for different players."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Black move
        board.make_move(7, 7, Player.BLACK, 2.5)
        assert session.black_time_total == 2.5
        assert session.white_time_total == 0.0
        
        # White move
        board.make_move(7, 8, Player.WHITE, 3.0)
        assert session.black_time_total == 2.5
        assert session.white_time_total == 3.0

    def test_copy_board(self):
        """Test board copying functionality."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Make some moves
        board.make_move(7, 7, Player.BLACK)
        board.make_move(7, 8, Player.WHITE)
        
        # Copy the board
        board_copy = board.copy()
        
        # Verify the copy
        assert np.array_equal(board.board, board_copy.board)
        assert board_copy.size == board.size
        assert len(board_copy.game_session.move_history) == len(board.game_session.move_history)

    def test_undo_move(self):
        """Test move undo functionality."""
        config = GameConfig(board_size=15)
        session = GameSession(config=config)
        board = Board(session)
        
        # Place a stone
        board.make_move(7, 7, Player.BLACK)
        assert board.board[7, 7] == Player.BLACK.value
        
        # Undo the move
        board.undo_move(7, 7)
        assert board.board[7, 7] == Player.EMPTY.value
        assert session.board[7][7] == Player.EMPTY.value