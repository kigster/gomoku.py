export enum Player {
  EMPTY = 0,
  BLACK = 1,
  WHITE = -1
}

export enum PlayerType {
  HUMAN = 'human',
  AI = 'ai'
}

export enum GameState {
  WAITING_FOR_PLAYERS = 'waiting_for_players',
  PLAYER_SETUP = 'player_setup',
  PLAYER_CHOICE = 'player_choice',
  RUNNING = 'running',
  FINISHED = 'finished',
  DRAW = 'draw'
}

export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard'
}

export interface Move {
  x: number;
  y: number;
  player: Player;
  timestamp: number;
  time_taken: number;
  positions_evaluated: number;
}

export interface GameConfig {
  board_size: number;
  black_player_type: PlayerType;
  white_player_type: PlayerType;
  ai_max_depth: number;
  ai_timeout: number;
  player_name: string;
  ai_name: string;
  difficulty: Difficulty;
}

export interface GameSession {
  session_id: string;
  config: GameConfig;
  board: number[][];
  current_player: Player;
  game_state: GameState;
  move_history: Move[];
  winner: Player | null;
  last_move: [number, number] | null;
  black_time_total: number;
  white_time_total: number;
  move_start_time: number | null;
  positions_per_second: number;
  ai_thinking: boolean;
}

export enum GameMode {
  HUMAN_VS_AI = 'human_vs_ai',
  HUMAN_VS_HUMAN = 'human_vs_human',
  AI_VS_AI = 'ai_vs_ai'
}

export interface PlayerSetup {
  game_mode: GameMode;
  player_name?: string;
  player2_name?: string;
  difficulty: Difficulty;
}

export interface GameExport {
  player_name: string;
  ai_name: string;
  difficulty: Difficulty;
  winner: string | null;
  total_moves: number;
  game_duration: number;
  moves: {
    move_number: number;
    player: string;
    x: number;
    y: number;
    timestamp: number;
    time_taken: number;
  }[];
}

export interface MoveRequest {
  x: number;
  y: number;
}

export interface MoveResponse {
  success: boolean;
  message: string;
  game_session: GameSession | null;
  ai_move: Move | null;
}

export interface GameCreationRequest {
  config: GameConfig;
}

export interface GameCreationResponse {
  session_id: string;
  game_session: GameSession;
}

export interface GameStatus {
  session_id: string;
  game_state: GameState;
  current_player: Player;
  ai_thinking: boolean;
  positions_per_second: number;
  winner: Player | null;
  move_count: number;
  black_time: number;
  white_time: number;
}