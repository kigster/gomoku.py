"""
Session management for Gomoku games.
"""

import time
from typing import Dict, Optional
from uuid import UUID

from ..core.board import Board
from ..models.game import GameSession, Player, PlayerType, GameState
from ..services.ai import GomokuAI


class SessionManager:
    """Manages game sessions and their states."""
    
    def __init__(self):
        """Initialize session manager."""
        self.sessions: Dict[UUID, GameSession] = {}
        self.ai_instances: Dict[UUID, GomokuAI] = {}

    def create_session(self, config) -> GameSession:
        """Create a new game session."""
        # Start with player setup state
        session = GameSession(config=config, game_state=GameState.PLAYER_SETUP)
        self.sessions[session.session_id] = session
        
        # Create AI instance if needed
        if (config.black_player_type == PlayerType.AI or 
            config.white_player_type == PlayerType.AI):
            ai = GomokuAI(
                max_depth=config.ai_max_depth,
                timeout=config.ai_timeout
            )
            self.ai_instances[session.session_id] = ai
        
        return session

    def get_session(self, session_id: UUID) -> Optional[GameSession]:
        """Get a game session by ID."""
        return self.sessions.get(session_id)

    def update_session(self, session: GameSession) -> None:
        """Update a game session."""
        self.sessions[session.session_id] = session

    def delete_session(self, session_id: UUID) -> bool:
        """Delete a game session."""
        if session_id in self.sessions:
            del self.sessions[session_id]
            if session_id in self.ai_instances:
                del self.ai_instances[session_id]
            return True
        return False

    def make_human_move(self, session_id: UUID, x: int, y: int) -> tuple[bool, str, Optional[dict]]:
        """Process a human move."""
        session = self.get_session(session_id)
        if not session:
            return False, "Session not found", None

        if session.game_state != GameState.RUNNING:
            return False, "Game is not running", None

        # Check if it's actually a human player's turn
        current_player_type = (
            session.config.black_player_type 
            if session.current_player == Player.BLACK 
            else session.config.white_player_type
        )
        
        if current_player_type != PlayerType.HUMAN:
            return False, "It's not human player's turn", None

        # Calculate move time
        move_time = 0.0
        if session.move_start_time:
            move_time = time.time() - session.move_start_time

        # Make the move
        board = Board(session)
        if board.make_move(x, y, session.current_player, move_time):
            session.move_start_time = time.time() if session.game_state == GameState.RUNNING else None
            self.update_session(session)
            
            # Check if AI should move next
            ai_move = None
            if (session.game_state == GameState.RUNNING and 
                self._is_ai_turn(session)):
                ai_move = self._make_ai_move(session)
            
            return True, "Move successful", ai_move
        else:
            return False, "Invalid move", None

    def start_game(self, session_id: UUID, human_color: str) -> tuple[bool, str]:
        """Start the game with player color choice."""
        session = self.get_session(session_id)
        if not session:
            return False, "Session not found"

        if session.game_state != GameState.PLAYER_CHOICE:
            return False, "Game already started"

        # Set player types based on choice
        if human_color.lower() == "black":
            session.config.black_player_type = PlayerType.HUMAN
            session.config.white_player_type = PlayerType.AI
        else:  # white
            session.config.black_player_type = PlayerType.AI
            session.config.white_player_type = PlayerType.HUMAN

        session.game_state = GameState.RUNNING
        session.move_start_time = time.time()
        self.update_session(session)

        # If AI plays first (black), make AI move
        if (session.current_player == Player.BLACK and 
            session.config.black_player_type == PlayerType.AI):
            self._make_ai_move(session)

        return True, "Game started"

    def _is_ai_turn(self, session: GameSession) -> bool:
        """Check if it's AI's turn."""
        if session.current_player == Player.BLACK:
            return session.config.black_player_type == PlayerType.AI
        else:
            return session.config.white_player_type == PlayerType.AI

    def _make_ai_move(self, session: GameSession) -> Optional[dict]:
        """Make an AI move."""
        ai = self.ai_instances.get(session.session_id)
        if not ai:
            return None

        session.ai_thinking = True
        session.positions_per_second = 0
        self.update_session(session)

        board = Board(session)
        start_time = time.time()
        
        # Find best move
        best_move, positions_evaluated = ai.find_best_move(board, session.current_player)
        
        if best_move:
            x, y = best_move
            move_time = time.time() - start_time
            
            # Make the AI move
            if board.make_move(x, y, session.current_player, move_time, positions_evaluated):
                session.positions_per_second = ai.get_positions_per_second()
                session.ai_thinking = False
                session.move_start_time = time.time() if session.game_state == GameState.RUNNING else None
                self.update_session(session)
                
                from ..models.game import Move
                return Move(
                    x=x,
                    y=y,
                    player=session.current_player,
                    timestamp=time.time(),
                    time_taken=move_time,
                    positions_evaluated=positions_evaluated
                )

        session.ai_thinking = False
        self.update_session(session)
        return None

    def get_active_sessions_count(self) -> int:
        """Get the number of active sessions."""
        return len(self.sessions)

    def cleanup_old_sessions(self, max_age_hours: int = 24) -> int:
        """Clean up sessions older than max_age_hours."""
        current_time = time.time()
        max_age_seconds = max_age_hours * 3600
        
        sessions_to_remove = []
        for session_id, session in self.sessions.items():
            # Check if session is old (based on last move or creation time)
            last_activity = current_time
            if session.move_history:
                last_activity = session.move_history[-1].timestamp
            
            if current_time - last_activity > max_age_seconds:
                sessions_to_remove.append(session_id)
        
        for session_id in sessions_to_remove:
            self.delete_session(session_id)
        
        return len(sessions_to_remove)


# Global session manager instance
session_manager = SessionManager()