import axios, { AxiosResponse } from 'axios';
import {
  GameCreationRequest,
  GameCreationResponse,
  GameSession,
  MoveRequest,
  MoveResponse,
  GameStatus,
  PlayerSetup
} from '../types/game';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds for AI moves
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('❌ API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for logging and error handling
api.interceptors.response.use(
  (response) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('❌ API Response Error:', error);
    if (error.response) {
      console.error('Error data:', error.response.data);
      console.error('Error status:', error.response.status);
    }
    return Promise.reject(error);
  }
);

export class GameAPI {
  /**
   * Check if the API is healthy
   */
  static async checkHealth(): Promise<boolean> {
    try {
      const response = await api.get('/health');
      return response.status === 200;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  /**
   * Create a new game session
   */
  static async createGame(config: GameCreationRequest): Promise<GameCreationResponse> {
    const response: AxiosResponse<GameCreationResponse> = await api.post('/game/create', config);
    return response.data;
  }

  /**
   * Get game session by ID
   */
  static async getGame(sessionId: string): Promise<GameSession> {
    const response: AxiosResponse<GameSession> = await api.get(`/game/${sessionId}`);
    return response.data;
  }

  /**
   * Setup player name and difficulty
   */
  static async setupPlayer(sessionId: string, setup: PlayerSetup): Promise<{
    message: string;
    game_session: GameSession;
  }> {
    const response = await api.post(`/game/${sessionId}/setup`, {
      game_mode: setup.game_mode,
      player_name: setup.player_name,
      player2_name: setup.player2_name,
      difficulty: setup.difficulty
    });
    return response.data;
  }

  /**
   * Start the game with player color choice
   */
  static async startGame(sessionId: string, humanColor: 'black' | 'white'): Promise<{
    message: string;
    game_session: GameSession;
  }> {
    const response = await api.post(`/game/${sessionId}/start`, {
      human_color: humanColor
    });
    return response.data;
  }

  /**
   * Make a move in the game
   */
  static async makeMove(sessionId: string, move: MoveRequest): Promise<MoveResponse> {
    const response: AxiosResponse<MoveResponse> = await api.post(`/game/${sessionId}/move`, move);
    return response.data;
  }

  /**
   * Get current game status
   */
  static async getGameStatus(sessionId: string): Promise<GameStatus> {
    const response: AxiosResponse<GameStatus> = await api.get(`/game/${sessionId}/status`);
    return response.data;
  }

  /**
   * Delete a game session
   */
  static async deleteGame(sessionId: string): Promise<void> {
    await api.delete(`/game/${sessionId}`);
  }

  /**
   * Get list of active games (for debugging)
   */
  static async listGames(): Promise<{ active_sessions: number; message: string }> {
    const response = await api.get('/game/');
    return response.data;
  }
}

// Utility function to handle API errors
export const handleApiError = (error: any): string => {
  if (error.response) {
    // Server responded with error status
    const message = error.response.data?.detail || error.response.data?.message || 'Server error';
    return `Server Error (${error.response.status}): ${message}`;
  } else if (error.request) {
    // Request was made but no response received
    return 'Network Error: Unable to reach the server. Please check your connection.';
  } else {
    // Something else happened
    return `Error: ${error.message || 'Something went wrong'}`;
  }
};

// Utility function to check if error is timeout
export const isTimeoutError = (error: any): boolean => {
  return error.code === 'ECONNABORTED' || error.message.includes('timeout');
};

export default api;