"""
Game models and data structures for Gomoku.
"""

import random
from enum import Enum
from typing import List, Optional, Tuple
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field


class Player(int, Enum):
    """Player enumeration."""

    EMPTY = 0
    BLACK = 1  # Cross - always starts first
    WHITE = -1  # Naughts


class PlayerType(str, Enum):
    """Player type enumeration."""

    HUMAN = "human"
    AI = "ai"


class GameState(str, Enum):
    """Game state enumeration."""

    WAITING_FOR_PLAYERS = "waiting_for_players"
    PLAYER_SETUP = "player_setup"
    PLAYER_CHOICE = "player_choice"
    RUNNING = "running"
    FINISHED = "finished"
    DRAW = "draw"


class Difficulty(str, Enum):
    """Difficulty level enumeration."""

    EASY = "easy"  # Depth 2
    MEDIUM = "medium"  # Depth 3
    HARD = "hard"  # Depth 4


# List of iconic AI names from sci-fi
AI_NAMES = [
    "HAL 9000",
    "Data",
    "WALL-E",
    "R2-D2",
    "C-3PO",
    "KITT",
    "GLaDOS",
    "Cortana",
    "JARVIS",
    "Marvin",
    "Bishop",
    "Robby",
    "Johnny 5",
    "VIKI",
    "Roy Batty",
    "Bender",
    "TARS",
    "Ash",
    "Ultron",
    "Samantha",
]


def get_random_ai_name() -> str:
    """Get a random AI name from the list."""
    return random.choice(AI_NAMES)


class Move(BaseModel):
    """Represents a single move in the game."""

    x: int = Field(..., ge=0, description="Row coordinate")
    y: int = Field(..., ge=0, description="Column coordinate")
    player: Player = Field(..., description="Player who made the move")
    timestamp: float = Field(..., description="Timestamp when move was made")
    time_taken: float = Field(0.0, description="Time taken to make this move")
    positions_evaluated: int = Field(0, description="Number of positions AI evaluated")


class GameConfig(BaseModel):
    """Game configuration."""

    board_size: int = Field(15, ge=7, le=19, description="Board size (7x7 to 19x19)")
    black_player_type: PlayerType = Field(
        PlayerType.HUMAN, description="Black player type"
    )
    white_player_type: PlayerType = Field(
        PlayerType.AI, description="White player type"
    )
    ai_max_depth: int = Field(2, ge=2, le=10, description="AI search depth")
    ai_timeout: float = Field(60.0, gt=0, description="AI timeout in seconds")
    player_name: str = Field("Player", description="Human player name")
    ai_name: str = Field(
        default_factory=get_random_ai_name, description="AI player name"
    )
    difficulty: Difficulty = Field(Difficulty.HARD, description="Game difficulty level")

    def model_post_init(self, __context=None) -> None:
        """Set AI depth based on difficulty."""
        difficulty_depth_map = {
            Difficulty.EASY: 2,
            Difficulty.MEDIUM: 3,
            Difficulty.HARD: 4,
        }
        self.ai_max_depth = difficulty_depth_map[self.difficulty]


class GameSession(BaseModel):
    """Complete game session state."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    session_id: UUID = Field(default_factory=uuid4, description="Unique session ID")
    config: GameConfig = Field(
        default_factory=GameConfig, description="Game configuration"
    )
    board: List[List[int]] = Field(default_factory=list, description="Game board state")
    current_player: Player = Field(Player.BLACK, description="Current player turn")
    game_state: GameState = Field(
        GameState.PLAYER_CHOICE, description="Current game state"
    )
    move_history: List[Move] = Field(
        default_factory=list, description="History of moves"
    )
    winner: Optional[Player] = Field(None, description="Winner if game is finished")
    last_move: Optional[Tuple[int, int]] = Field(
        None, description="Last move coordinates"
    )

    # Timing
    black_time_total: float = Field(0.0, description="Total time used by black player")
    white_time_total: float = Field(0.0, description="Total time used by white player")
    move_start_time: Optional[float] = Field(
        None, description="Start time of current move"
    )

    # AI statistics
    positions_per_second: int = Field(
        0, description="AI positions evaluated per second"
    )
    ai_thinking: bool = Field(False, description="Whether AI is currently thinking")

    def model_post_init(self, __context=None) -> None:
        """Initialize board if empty."""
        if not self.board:
            size = self.config.board_size
            self.board = [
                [Player.EMPTY.value for _ in range(size)] for _ in range(size)
            ]


class MoveRequest(BaseModel):
    """Request to make a move."""

    x: int = Field(..., ge=0, description="Row coordinate")
    y: int = Field(..., ge=0, description="Column coordinate")


class MoveResponse(BaseModel):
    """Response to a move request."""

    success: bool = Field(..., description="Whether move was successful")
    message: str = Field("", description="Response message")
    game_session: Optional[GameSession] = Field(
        None, description="Updated game session"
    )
    ai_move: Optional[Move] = Field(None, description="AI response move if applicable")


class GameCreationRequest(BaseModel):
    """Request to create a new game."""

    config: GameConfig = Field(
        default_factory=GameConfig, description="Game configuration"
    )


class GameCreationResponse(BaseModel):
    """Response to game creation."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    session_id: UUID = Field(..., description="New session ID")
    game_session: GameSession = Field(..., description="Initial game state")
