"""
Game API endpoints for Gomoku.
"""

from typing import Dict
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import JSONResponse

from ..models.game import (
    Difficulty,
    GameCreationRequest,
    GameCreationResponse,
    GameSession,
    MoveRequest,
    MoveResponse,
    PlayerType,
)
from ..services.session_manager import session_manager

router = APIRouter()


@router.post("/create", response_model=GameCreationResponse)
async def create_game(request: GameCreationRequest) -> GameCreationResponse:
    """Create a new game session."""
    try:
        session = session_manager.create_session(request.config)
        return GameCreationResponse(session_id=session.session_id, game_session=session)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create game: {str(e)}",
        )


@router.get("/{session_id}", response_model=GameSession)
async def get_game(session_id: UUID) -> GameSession:
    """Get game session by ID."""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game session not found"
        )
    return session


@router.post("/{session_id}/setup")
async def setup_player(session_id: UUID, data: Dict) -> JSONResponse:
    """Setup player name and difficulty."""
    player_name = data.get("player_name", "Player")
    player2_name = data.get("player2_name")
    game_mode = data.get("game_mode", "human_vs_ai")
    difficulty = data.get("difficulty", "hard").lower()

    if difficulty not in ["easy", "medium", "hard"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid difficulty. Must be 'easy', 'medium', or 'hard'",
        )

    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game session not found"
        )

    # Update config based on game mode
    session.config.difficulty = Difficulty(difficulty)

    if game_mode == "human_vs_ai":
        session.config.black_player_type = PlayerType.HUMAN
        session.config.white_player_type = PlayerType.AI
        session.config.player_name = player_name
    elif game_mode == "human_vs_human":
        session.config.black_player_type = PlayerType.HUMAN
        session.config.white_player_type = PlayerType.HUMAN
        session.config.player_name = player_name
        session.config.ai_name = player2_name or "Player 2"
    elif game_mode == "ai_vs_ai":
        session.config.black_player_type = PlayerType.AI
        session.config.white_player_type = PlayerType.AI
        # For AI vs AI, use random AI names
        from ..models.game import get_random_ai_name

        session.config.player_name = get_random_ai_name()
        session.config.ai_name = get_random_ai_name()
        # Make sure AI names are different
        while session.config.ai_name == session.config.player_name:
            session.config.ai_name = get_random_ai_name()

    # Set AI depth based on difficulty (update depth to 5 for hard)
    difficulty_depth_map = {
        Difficulty.EASY: 2,
        Difficulty.MEDIUM: 3,
        Difficulty.HARD: 5,
    }
    session.config.ai_max_depth = difficulty_depth_map[session.config.difficulty]

    # Move to player choice state for human games, or directly start AI vs AI
    from ..models.game import GameState

    if game_mode == "ai_vs_ai":
        session.game_state = GameState.RUNNING
        session.current_player = session.current_player  # Black starts first
        # For AI vs AI, we skip color choice and go straight to running
        message = f"Watching {session.config.player_name} vs {session.config.ai_name}"
    else:
        session.game_state = GameState.PLAYER_CHOICE
        message = f"Welcome {player_name}! Choose your color to start."

    session_manager.update_session(session)

    return {"message": message, "game_session": session}


@router.post("/{session_id}/start")
async def start_game(session_id: UUID, data: Dict[str, str]) -> JSONResponse:
    """Start the game with player color choice."""
    human_color = data.get("human_color", "black").lower()

    if human_color not in ["black", "white"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid color choice. Must be 'black' or 'white'",
        )

    success, message = session_manager.start_game(session_id, human_color)

    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=message)

    # Return updated session
    session = session_manager.get_session(session_id)
    return {"message": message, "game_session": session}


@router.post("/{session_id}/move", response_model=MoveResponse)
async def make_move(session_id: UUID, move: MoveRequest) -> MoveResponse:
    """Make a move in the game."""
    success, message, ai_move = session_manager.make_human_move(
        session_id, move.x, move.y
    )

    if not success:
        return MoveResponse(success=False, message=message)

    # Get updated session
    session = session_manager.get_session(session_id)

    return MoveResponse(
        success=True, message=message, game_session=session, ai_move=ai_move
    )


@router.delete("/{session_id}")
async def delete_game(session_id: UUID) -> JSONResponse:
    """Delete a game session."""
    success = session_manager.delete_session(session_id)

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game session not found"
        )

    return JSONResponse(content={"message": "Game session deleted"})


@router.get("/{session_id}/status")
async def get_game_status(session_id: UUID) -> JSONResponse:
    """Get current game status including AI thinking state."""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Game session not found"
        )

    return JSONResponse(
        content={
            "session_id": str(session.session_id),
            "game_state": session.game_state.value,
            "current_player": session.current_player.value,
            "ai_thinking": session.ai_thinking,
            "positions_per_second": session.positions_per_second,
            "winner": session.winner.value if session.winner else None,
            "move_count": len(session.move_history),
            "black_time": session.black_time_total,
            "white_time": session.white_time_total,
        }
    )


@router.get("/")
async def list_games() -> JSONResponse:
    """List all active game sessions (for debugging)."""
    active_count = session_manager.get_active_sessions_count()
    return JSONResponse(
        content={
            "active_sessions": active_count,
            "message": f"There are {active_count} active game sessions",
        }
    )
