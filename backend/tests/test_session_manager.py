"""
Tests for session manager.
"""

from unittest.mock import patch, MagicMock
import time

from app.services.session_manager import SessionManager
from app.models.game import GameConfig, Player, PlayerType, GameState


class TestSessionManager:
    """Test cases for SessionManager class."""

    def test_session_manager_initialization(self):
        """Test session manager initialization."""
        manager = SessionManager()
        
        assert len(manager.sessions) == 0
        assert len(manager.ai_instances) == 0

    def test_create_session_human_vs_ai(self):
        """Test creating session with human vs AI."""
        manager = SessionManager()
        config = GameConfig(
            board_size=15,
            black_player_type=PlayerType.HUMAN,
            white_player_type=PlayerType.AI
        )
        
        session = manager.create_session(config)
        
        assert session.session_id in manager.sessions
        assert session.session_id in manager.ai_instances
        assert session.config.black_player_type == PlayerType.HUMAN
        assert session.config.white_player_type == PlayerType.AI
        assert session.current_player == Player.BLACK
        assert session.game_state == GameState.PLAYER_CHOICE

    def test_create_session_human_vs_human(self):
        """Test creating session with human vs human."""
        manager = SessionManager()
        config = GameConfig(
            board_size=15,
            black_player_type=PlayerType.HUMAN,
            white_player_type=PlayerType.HUMAN
        )
        
        session = manager.create_session(config)
        
        assert session.session_id in manager.sessions
        assert session.session_id not in manager.ai_instances  # No AI needed

    def test_get_session_exists(self):
        """Test getting existing session."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        
        retrieved = manager.get_session(session.session_id)
        
        assert retrieved == session

    def test_get_session_not_exists(self):
        """Test getting non-existent session."""
        manager = SessionManager()
        
        from uuid import uuid4
        result = manager.get_session(uuid4())
        
        assert result is None

    def test_update_session(self):
        """Test updating session."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        
        # Modify session
        session.game_state = GameState.RUNNING
        manager.update_session(session)
        
        # Verify update
        retrieved = manager.get_session(session.session_id)
        assert retrieved.game_state == GameState.RUNNING

    def test_delete_session_exists(self):
        """Test deleting existing session."""
        manager = SessionManager()
        config = GameConfig(white_player_type=PlayerType.AI)
        session = manager.create_session(config)
        
        result = manager.delete_session(session.session_id)
        
        assert result is True
        assert session.session_id not in manager.sessions
        assert session.session_id not in manager.ai_instances

    def test_delete_session_not_exists(self):
        """Test deleting non-existent session."""
        manager = SessionManager()
        
        from uuid import uuid4
        result = manager.delete_session(uuid4())
        
        assert result is False

    def test_start_game_human_black(self):
        """Test starting game with human as black."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        
        success, message = manager.start_game(session.session_id, "black")
        
        assert success is True
        assert "Game started" in message
        
        updated_session = manager.get_session(session.session_id)
        assert updated_session.config.black_player_type == PlayerType.HUMAN
        assert updated_session.config.white_player_type == PlayerType.AI
        assert updated_session.game_state == GameState.RUNNING

    def test_start_game_human_white(self):
        """Test starting game with human as white."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        
        success, message = manager.start_game(session.session_id, "white")
        
        assert success is True
        updated_session = manager.get_session(session.session_id)
        assert updated_session.config.black_player_type == PlayerType.AI
        assert updated_session.config.white_player_type == PlayerType.HUMAN

    def test_start_game_session_not_found(self):
        """Test starting game with non-existent session."""
        manager = SessionManager()
        
        from uuid import uuid4
        success, message = manager.start_game(uuid4(), "black")
        
        assert success is False
        assert "Session not found" in message

    def test_start_game_already_started(self):
        """Test starting already started game."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        session.game_state = GameState.RUNNING
        manager.update_session(session)
        
        success, message = manager.start_game(session.session_id, "black")
        
        assert success is False
        assert "Game already started" in message

    def test_make_human_move_success(self):
        """Test successful human move."""
        manager = SessionManager()
        config = GameConfig(
            black_player_type=PlayerType.HUMAN,
            white_player_type=PlayerType.AI
        )
        session = manager.create_session(config)
        session.game_state = GameState.RUNNING
        session.move_start_time = time.time()
        manager.update_session(session)
        
        success, message, ai_move = manager.make_human_move(session.session_id, 7, 7)
        
        assert success is True
        assert "Move successful" in message
        
        updated_session = manager.get_session(session.session_id)
        assert len(updated_session.move_history) >= 1
        assert updated_session.board[7][7] == Player.BLACK.value

    def test_make_human_move_invalid_position(self):
        """Test human move on occupied position."""
        manager = SessionManager()
        config = GameConfig(black_player_type=PlayerType.HUMAN)
        session = manager.create_session(config)
        session.game_state = GameState.RUNNING
        session.board[7][7] = Player.BLACK.value  # Occupy position
        manager.update_session(session)
        
        success, message, ai_move = manager.make_human_move(session.session_id, 7, 7)
        
        assert success is False
        assert "Invalid move" in message
        assert ai_move is None

    def test_make_human_move_not_human_turn(self):
        """Test human move when it's not human's turn."""
        manager = SessionManager()
        config = GameConfig(
            black_player_type=PlayerType.AI,  # AI is black
            white_player_type=PlayerType.HUMAN
        )
        session = manager.create_session(config)
        session.game_state = GameState.RUNNING
        # Current player is black (AI), so human move should fail
        manager.update_session(session)
        
        success, message, ai_move = manager.make_human_move(session.session_id, 7, 7)
        
        assert success is False
        assert "not human player's turn" in message

    def test_make_human_move_game_not_running(self):
        """Test human move when game is not running."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        # Game state is PLAYER_CHOICE, not RUNNING
        
        success, message, ai_move = manager.make_human_move(session.session_id, 7, 7)
        
        assert success is False
        assert "Game is not running" in message

    def test_is_ai_turn_black_ai(self):
        """Test AI turn detection for black AI."""
        manager = SessionManager()
        config = GameConfig(black_player_type=PlayerType.AI)
        session = manager.create_session(config)
        session.current_player = Player.BLACK
        
        is_ai = manager._is_ai_turn(session)
        
        assert is_ai is True

    def test_is_ai_turn_white_ai(self):
        """Test AI turn detection for white AI."""
        manager = SessionManager()
        config = GameConfig(white_player_type=PlayerType.AI)
        session = manager.create_session(config)
        session.current_player = Player.WHITE
        
        is_ai = manager._is_ai_turn(session)
        
        assert is_ai is True

    def test_is_ai_turn_human(self):
        """Test AI turn detection for human player."""
        manager = SessionManager()
        config = GameConfig(black_player_type=PlayerType.HUMAN)
        session = manager.create_session(config)
        session.current_player = Player.BLACK
        
        is_ai = manager._is_ai_turn(session)
        
        assert is_ai is False

    @patch('app.services.session_manager.GomokuAI')
    def test_make_ai_move_success(self, mock_ai_class):
        """Test successful AI move."""
        # Setup mock AI
        mock_ai = MagicMock()
        mock_ai.find_best_move.return_value = ((8, 8), 1000)
        mock_ai.get_positions_per_second.return_value = 2500
        mock_ai_class.return_value = mock_ai
        
        manager = SessionManager()
        config = GameConfig(white_player_type=PlayerType.AI)
        session = manager.create_session(config)
        session.game_state = GameState.RUNNING
        session.current_player = Player.WHITE
        manager.update_session(session)
        
        ai_move = manager._make_ai_move(session)
        
        assert ai_move is not None
        assert ai_move["x"] == 8
        assert ai_move["y"] == 8
        assert ai_move["positions_evaluated"] == 1000
        
        updated_session = manager.get_session(session.session_id)
        assert updated_session.positions_per_second == 2500
        assert updated_session.ai_thinking is False

    @patch('app.services.session_manager.GomokuAI')
    def test_make_ai_move_no_valid_move(self, mock_ai_class):
        """Test AI move when no valid moves available."""
        # Setup mock AI to return no move
        mock_ai = MagicMock()
        mock_ai.find_best_move.return_value = (None, 0)
        mock_ai_class.return_value = mock_ai
        
        manager = SessionManager()
        config = GameConfig(white_player_type=PlayerType.AI)
        session = manager.create_session(config)
        session.game_state = GameState.RUNNING
        session.current_player = Player.WHITE
        manager.update_session(session)
        
        ai_move = manager._make_ai_move(session)
        
        assert ai_move is None
        
        updated_session = manager.get_session(session.session_id)
        assert updated_session.ai_thinking is False

    def test_get_active_sessions_count(self):
        """Test getting active sessions count."""
        manager = SessionManager()
        
        # No sessions initially
        assert manager.get_active_sessions_count() == 0
        
        # Create some sessions
        config = GameConfig()
        session1 = manager.create_session(config)
        manager.create_session(config)  # Create second session
        
        assert manager.get_active_sessions_count() == 2
        
        # Delete one session
        manager.delete_session(session1.session_id)
        
        assert manager.get_active_sessions_count() == 1

    def test_cleanup_old_sessions(self):
        """Test cleanup of old sessions."""
        manager = SessionManager()
        config = GameConfig()
        session = manager.create_session(config)
        
        # Make a move to set timestamp
        session.game_state = GameState.RUNNING
        manager.update_session(session)
        manager.make_human_move(session.session_id, 7, 7)
        
        # Should not clean up recent session
        cleaned = manager.cleanup_old_sessions(max_age_hours=24)
        assert cleaned == 0
        assert manager.get_active_sessions_count() == 1
        
        # Mock old timestamp
        old_session = manager.get_session(session.session_id)
        old_session.move_history[0].timestamp = time.time() - (25 * 3600)  # 25 hours ago
        manager.update_session(old_session)
        
        # Should clean up old session
        cleaned = manager.cleanup_old_sessions(max_age_hours=24)
        assert cleaned == 1
        assert manager.get_active_sessions_count() == 0

    def test_ai_first_move_handling(self):
        """Test AI making first move when playing as black."""
        manager = SessionManager()
        config = GameConfig(
            black_player_type=PlayerType.AI,
            white_player_type=PlayerType.HUMAN
        )
        session = manager.create_session(config)
        
        # Start game - AI should make first move
        with patch.object(manager, '_make_ai_move') as mock_ai_move:
            mock_ai_move.return_value = {"x": 7, "y": 7}
            success, message = manager.start_game(session.session_id, "white")
            
            assert success is True
            mock_ai_move.assert_called_once()

    def test_session_manager_thread_safety(self):
        """Test basic thread safety considerations."""
        manager = SessionManager()
        
        # Test that sessions dict operations don't raise errors
        # In a real implementation, you might want to use locks
        config = GameConfig()
        session1 = manager.create_session(config)
        session2 = manager.create_session(config)
        
        # Concurrent-like operations
        manager.get_session(session1.session_id)
        manager.get_session(session2.session_id)
        manager.delete_session(session1.session_id)
        manager.get_session(session1.session_id)  # Should return None
        
        assert manager.get_active_sessions_count() == 1