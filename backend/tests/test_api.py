"""
Tests for API endpoints.
"""

from unittest.mock import MagicMock, patch
from uuid import uuid4

import pytest
from app.main import create_app
from app.models.game import GameConfig, GameSession, GameState, Player
from fastapi.testclient import TestClient


@pytest.fixture
def client():
    """Create test client."""
    app = create_app()
    return TestClient(app)


@pytest.fixture
def mock_session_manager():
    """Mock session manager for testing."""
    with patch("app.routers.game.session_manager") as mock:
        yield mock


class TestHealthEndpoints:
    """Test health check endpoints."""

    def test_health_check(self, client):
        """Test health check endpoint."""
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "gomoku-backend"

    def test_version_check(self, client):
        """Test version endpoint."""
        response = client.get("/api/version")
        assert response.status_code == 200
        data = response.json()
        assert data["version"] == "0.1.0"
        assert data["service"] == "gomoku-backend"


class TestGameEndpoints:
    """Test game API endpoints."""

    def test_create_game_success(self, client, mock_session_manager):
        """Test successful game creation."""
        test_session_id = uuid4()
        config = GameConfig(
            board_size=15,
            black_player_type="human",
            white_player_type="ai",
            ai_max_depth=6,
            ai_timeout=60.0,
        )
        mock_session = GameSession(session_id=test_session_id, config=config)
        mock_session_manager.create_session.return_value = mock_session

        response = client.post(
            "/api/game/create",
            json={
                "config": {
                    "board_size": 15,
                    "black_player_type": "human",
                    "white_player_type": "ai",
                    "ai_max_depth": 6,
                    "ai_timeout": 60.0,
                }
            },
        )

        if response.status_code != 200:
            print(f"Response: {response.json()}")
        assert response.status_code == 200
        data = response.json()
        assert data["session_id"] == str(test_session_id)
        assert mock_session_manager.create_session.called

    def test_create_game_error(self, client, mock_session_manager):
        """Test game creation error handling."""
        mock_session_manager.create_session.side_effect = Exception("Database error")

        response = client.post(
            "/api/game/create",
            json={
                "config": {
                    "board_size": 15,
                    "black_player_type": "human",
                    "white_player_type": "ai",
                    "ai_max_depth": 6,
                    "ai_timeout": 60.0,
                }
            },
        )

        assert response.status_code == 500
        data = response.json()
        assert "Failed to create game" in data["detail"]

    def test_get_game_success(self, client, mock_session_manager):
        """Test successful game retrieval."""
        mock_session = MagicMock()
        mock_session_manager.get_session.return_value = mock_session

        response = client.get("/api/game/test-session-id")

        assert response.status_code == 200
        mock_session_manager.get_session.assert_called_with("test-session-id")

    def test_get_game_not_found(self, client, mock_session_manager):
        """Test game not found error."""
        mock_session_manager.get_session.return_value = None

        response = client.get("/api/game/nonexistent-session")

        assert response.status_code == 404
        data = response.json()
        assert data["detail"] == "Game session not found"

    def test_start_game_success(self, client, mock_session_manager):
        """Test successful game start."""
        mock_session = MagicMock()
        mock_session.model_dump.return_value = {"session_id": "test-id"}
        mock_session_manager.start_game.return_value = (True, "Game started")
        mock_session_manager.get_session.return_value = mock_session

        response = client.post(
            "/api/game/test-session-id/start", json={"human_color": "black"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "Game started"
        mock_session_manager.start_game.assert_called_with("test-session-id", "black")

    def test_start_game_invalid_color(self, client, mock_session_manager):
        """Test game start with invalid color."""
        response = client.post(
            "/api/game/test-session-id/start", json={"human_color": "purple"}
        )

        assert response.status_code == 400
        data = response.json()
        assert "Invalid color choice" in data["detail"]

    def test_start_game_failure(self, client, mock_session_manager):
        """Test game start failure."""
        mock_session_manager.start_game.return_value = (False, "Game already started")

        response = client.post(
            "/api/game/test-session-id/start", json={"human_color": "black"}
        )

        assert response.status_code == 400
        data = response.json()
        assert data["detail"] == "Game already started"

    def test_make_move_success(self, client, mock_session_manager):
        """Test successful move."""
        mock_session = MagicMock()
        mock_session_manager.make_human_move.return_value = (
            True,
            "Move successful",
            None,
        )
        mock_session_manager.get_session.return_value = mock_session

        response = client.post("/api/game/test-session-id/move", json={"x": 7, "y": 7})

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["message"] == "Move successful"
        mock_session_manager.make_human_move.assert_called_with("test-session-id", 7, 7)

    def test_make_move_failure(self, client, mock_session_manager):
        """Test failed move."""
        mock_session_manager.make_human_move.return_value = (
            False,
            "Invalid move",
            None,
        )

        response = client.post("/api/game/test-session-id/move", json={"x": 7, "y": 7})

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is False
        assert data["message"] == "Invalid move"

    def test_make_move_with_ai_response(self, client, mock_session_manager):
        """Test move with AI response."""
        mock_session = MagicMock()
        ai_move = {
            "x": 8,
            "y": 8,
            "player": Player.WHITE.value,
            "time_taken": 2.5,
            "positions_evaluated": 1000,
        }
        mock_session_manager.make_human_move.return_value = (
            True,
            "Move successful",
            ai_move,
        )
        mock_session_manager.get_session.return_value = mock_session

        response = client.post("/api/game/test-session-id/move", json={"x": 7, "y": 7})

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["ai_move"] == ai_move

    def test_delete_game_success(self, client, mock_session_manager):
        """Test successful game deletion."""
        mock_session_manager.delete_session.return_value = True

        response = client.delete("/api/game/test-session-id")

        assert response.status_code == 200
        data = response.json()
        assert data["message"] == "Game session deleted"
        mock_session_manager.delete_session.assert_called_with("test-session-id")

    def test_delete_game_not_found(self, client, mock_session_manager):
        """Test game deletion when not found."""
        mock_session_manager.delete_session.return_value = False

        response = client.delete("/api/game/nonexistent-session")

        assert response.status_code == 404
        data = response.json()
        assert data["detail"] == "Game session not found"

    def test_get_game_status(self, client, mock_session_manager):
        """Test game status retrieval."""
        mock_session = MagicMock()
        mock_session.session_id = "test-session-id"
        mock_session.game_state = GameState.RUNNING
        mock_session.current_player = Player.BLACK
        mock_session.ai_thinking = False
        mock_session.positions_per_second = 1500
        mock_session.winner = None
        mock_session.move_history = []
        mock_session.black_time_total = 45.5
        mock_session.white_time_total = 30.2
        mock_session_manager.get_session.return_value = mock_session

        response = client.get("/api/game/test-session-id/status")

        assert response.status_code == 200
        data = response.json()
        assert data["session_id"] == "test-session-id"
        assert data["game_state"] == GameState.RUNNING.value
        assert data["current_player"] == Player.BLACK.value
        assert data["ai_thinking"] is False
        assert data["positions_per_second"] == 1500

    def test_get_game_status_not_found(self, client, mock_session_manager):
        """Test game status when session not found."""
        mock_session_manager.get_session.return_value = None

        response = client.get("/api/game/nonexistent-session/status")

        assert response.status_code == 404
        data = response.json()
        assert data["detail"] == "Game session not found"

    def test_list_games(self, client, mock_session_manager):
        """Test listing active games."""
        mock_session_manager.get_active_sessions_count.return_value = 5

        response = client.get("/api/game/")

        assert response.status_code == 200
        data = response.json()
        assert data["active_sessions"] == 5
        assert "5 active game sessions" in data["message"]

    def test_invalid_move_coordinates(self, client, mock_session_manager):
        """Test move with invalid coordinates."""
        response = client.post("/api/game/test-session-id/move", json={"x": -1, "y": 7})

        # Should fail validation
        assert response.status_code == 422

    def test_invalid_board_size(self, client, mock_session_manager):
        """Test game creation with invalid board size."""
        response = client.post(
            "/api/game/create",
            json={
                "config": {
                    "board_size": 10,  # Invalid size
                    "black_player_type": "human",
                    "white_player_type": "ai",
                    "ai_max_depth": 6,
                    "ai_timeout": 60.0,
                }
            },
        )

        # Should fail validation
        assert response.status_code == 422

    def test_invalid_ai_depth(self, client, mock_session_manager):
        """Test game creation with invalid AI depth."""
        response = client.post(
            "/api/game/create",
            json={
                "config": {
                    "board_size": 15,
                    "black_player_type": "human",
                    "white_player_type": "ai",
                    "ai_max_depth": 15,  # Too high
                    "ai_timeout": 60.0,
                }
            },
        )

        # Should fail validation
        assert response.status_code == 422

    def test_invalid_timeout(self, client, mock_session_manager):
        """Test game creation with invalid timeout."""
        response = client.post(
            "/api/game/create",
            json={
                "config": {
                    "board_size": 15,
                    "black_player_type": "human",
                    "white_player_type": "ai",
                    "ai_max_depth": 6,
                    "ai_timeout": -5.0,  # Negative timeout
                }
            },
        )

        # Should fail validation
        assert response.status_code == 422
