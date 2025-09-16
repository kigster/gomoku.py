"""
Game API endpoints for Gomoku.
"""

from typing import Dict
from uuid import UUID

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import JSONResponse

from ..models.game import (
    GameCreationRequest, GameCreationResponse, GameSession,
    MoveRequest, MoveResponse, Difficulty
)
from ..services.session_manager import session_manager

router = APIRouter()


@router.post("/create", response_model=GameCreationResponse)
async def create_game(request: GameCreationRequest) -> GameCreationResponse:
    """Create a new game session."""
    try:
        session = session_manager.create_session(request.config)
        return GameCreationResponse(
            session_id=session.session_id,
            game_session=session
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create game: {str(e)}"
        )


@router.get("/{session_id}", response_model=GameSession)
async def get_game(session_id: UUID) -> GameSession:
    """Get game session by ID."""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game session not found"
        )
    return session


@router.post("/{session_id}/setup")
async def setup_player(session_id: UUID, data: Dict[str, str]) -> JSONResponse:
    """Setup player name and difficulty."""
    player_name = data.get("player_name", "Player")
    difficulty = data.get("difficulty", "easy").lower()
    
    if difficulty not in ["easy", "medium", "hard"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid difficulty. Must be 'easy', 'medium', or 'hard'"
        )
    
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game session not found"
        )
    
    # Update config with player info
    session.config.player_name = player_name
    session.config.difficulty = Difficulty(difficulty)
    
    # Set AI depth based on difficulty
    difficulty_depth_map = {
        Difficulty.EASY: 2,
        Difficulty.MEDIUM: 3,
        Difficulty.HARD: 4
    }
    session.config.ai_max_depth = difficulty_depth_map[session.config.difficulty]
    
    # Move to player choice state
    from ..models.game import GameState
    session.game_state = GameState.PLAYER_CHOICE
    session_manager.update_session(session)
    
    return {
        "message": f"Welcome {player_name}! Choose your color to start.",
        "game_session": session
    }


@router.post("/{session_id}/start")
async def start_game(session_id: UUID, data: Dict[str, str]) -> JSONResponse:
    """Start the game with player color choice."""
    human_color = data.get("human_color", "black").lower()
    
    if human_color not in ["black", "white"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid color choice. Must be 'black' or 'white'"
        )
    
    success, message = session_manager.start_game(session_id, human_color)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message
        )
    
    # Return updated session
    session = session_manager.get_session(session_id)
    return {
        "message": message,
        "game_session": session
    }


@router.post("/{session_id}/move", response_model=MoveResponse)
async def make_move(session_id: UUID, move: MoveRequest) -> MoveResponse:
    """Make a move in the game."""
    success, message, ai_move = session_manager.make_human_move(
        session_id, move.x, move.y
    )
    
    if not success:
        return MoveResponse(
            success=False,
            message=message
        )
    
    # Get updated session
    session = session_manager.get_session(session_id)
    
    return MoveResponse(
        success=True,
        message=message,
        game_session=session,
        ai_move=ai_move
    )


@router.delete("/{session_id}")
async def delete_game(session_id: UUID) -> JSONResponse:
    """Delete a game session."""
    success = session_manager.delete_session(session_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game session not found"
        )
    
    return JSONResponse(content={"message": "Game session deleted"})


@router.get("/{session_id}/status")
async def get_game_status(session_id: UUID) -> JSONResponse:
    """Get current game status including AI thinking state."""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game session not found"
        )
    
    return JSONResponse(content={
        "session_id": str(session.session_id),
        "game_state": session.game_state.value,
        "current_player": session.current_player.value,
        "ai_thinking": session.ai_thinking,
        "positions_per_second": session.positions_per_second,
        "winner": session.winner.value if session.winner else None,
        "move_count": len(session.move_history),
        "black_time": session.black_time_total,
        "white_time": session.white_time_total
    })


@router.get("/")
async def list_games() -> JSONResponse:
    """List all active game sessions (for debugging)."""
    active_count = session_manager.get_active_sessions_count()
    return JSONResponse(content={
        "active_sessions": active_count,
        "message": f"There are {active_count} active game sessions"
    })