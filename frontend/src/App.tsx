import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { GameBoard } from './components/GameBoard.tsx';
import { GameControls } from './components/GameControls.tsx';
import { MoveHistory } from './components/MoveHistory.tsx';
import { PlayerSetup } from './components/PlayerSetup.tsx';
import { GameAPI, handleApiError } from './services/api.ts';
import {
  GameSession,
  GameState,
  Player,
  PlayerType,
  GameConfig,
  MoveRequest,
  Difficulty,
  PlayerSetup as PlayerSetupType
} from './types/game.ts';

const AppContainer = styled.div`
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(45deg, #667eea, #764ba2, #f093fb, #f5576c, #4facfe, #00f2fe);
    background-size: 400% 400%;
    animation: lavaLamp 8s ease-in-out infinite;
    z-index: -2;
  }
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: 
      radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(255, 118, 117, 0.3) 0%, transparent 50%),
      radial-gradient(circle at 40% 40%, rgba(255, 201, 102, 0.3) 0%, transparent 50%);
    animation: lavaBlobs 12s ease-in-out infinite;
    z-index: -1;
  }
  
  @keyframes lavaLamp {
    0%, 100% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
  }
  
  @keyframes lavaBlobs {
    0%, 100% {
      transform: translate(0, 0) scale(1);
      opacity: 0.6;
    }
    33% {
      transform: translate(30px, -30px) scale(1.1);
      opacity: 0.8;
    }
    66% {
      transform: translate(-20px, 20px) scale(0.9);
      opacity: 0.7;
    }
  }
`;

const Header = styled(motion.header)`
  text-align: center;
  margin-bottom: 30px;
  color: white;
`;

const Title = styled.h1`
  font-size: 3rem;
  font-weight: 700;
  margin: 0;
  background: linear-gradient(135deg, #FFD700, #FFA500);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
`;

const Subtitle = styled.p`
  font-size: 1.2rem;
  margin: 10px 0 0 0;
  opacity: 0.9;
  font-weight: 300;
`;

const GameContainer = styled.div`
  display: grid;
  grid-template-columns: 300px 1fr 300px;
  gap: 30px;
  max-width: 1400px;
  width: 100%;
  align-items: start;
  
  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
    justify-items: center;
    gap: 20px;
  }
`;

const LeftPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  
  @media (max-width: 1200px) {
    order: 2;
  }
`;

const RightPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  
  @media (max-width: 1200px) {
    order: 3;
  }
`;

const BoardPanel = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  
  @media (max-width: 1200px) {
    order: 1;
  }
`;

const StatusMessage = styled(motion.div)<{ type: 'info' | 'success' | 'error' | 'warning' }>`
  padding: 16px 24px;
  border-radius: 12px;
  font-weight: 500;
  text-align: center;
  backdrop-filter: blur(10px);
  border: 1px solid;
  
  ${props => {
    switch (props.type) {
      case 'success':
        return `
          background: rgba(40, 167, 69, 0.1);
          border-color: rgba(40, 167, 69, 0.3);
          color: #28a745;
        `;
      case 'error':
        return `
          background: rgba(220, 53, 69, 0.1);
          border-color: rgba(220, 53, 69, 0.3);
          color: #dc3545;
        `;
      case 'warning':
        return `
          background: rgba(255, 193, 7, 0.1);
          border-color: rgba(255, 193, 7, 0.3);
          color: #ffc107;
        `;
      default:
        return `
          background: rgba(0, 123, 255, 0.1);
          border-color: rgba(0, 123, 255, 0.3);
          color: #007bff;
        `;
    }
  }}
`;

const GameResult = styled(motion.div)<{ winner: Player | null }>`
  padding: 24px;
  border-radius: 16px;
  text-align: center;
  backdrop-filter: blur(15px);
  border: 2px solid;
  font-size: 1.2rem;
  font-weight: 600;
  
  ${props => {
    if (props.winner === null) {
      return `
        background: rgba(108, 117, 125, 0.2);
        border-color: rgba(108, 117, 125, 0.4);
        color: #6c757d;
      `;
    } else if (props.winner === Player.BLACK) {
      return `
        background: rgba(52, 58, 64, 0.2);
        border-color: rgba(52, 58, 64, 0.4);
        color: #343a40;
      `;
    } else {
      return `
        background: rgba(248, 249, 250, 0.2);
        border-color: rgba(248, 249, 250, 0.4);
        color: #f8f9fa;
      `;
    }
  }}
`;

const LoadingSpinner = styled(motion.div)`
  width: 50px;
  height: 50px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top: 3px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 20px auto;
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;

const ExportButton = styled(motion.button)`
  margin-top: 15px;
  padding: 12px 24px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #28a745, #20c997);
  color: white;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(40, 167, 69, 0.4);
  }
`;

const defaultConfig: GameConfig = {
  board_size: 15,
  black_player_type: PlayerType.HUMAN,
  white_player_type: PlayerType.AI,
  ai_max_depth: 2,
  ai_timeout: 60.0,
  player_name: "Player",
  ai_name: "AI Master",
  difficulty: Difficulty.EASY
};

function App() {
  const [gameSession, setGameSession] = useState<GameSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    type: 'info' | 'success' | 'error' | 'warning';
  } | null>(null);

  // Status polling for AI moves
  useEffect(() => {
    if (!gameSession || !gameSession.ai_thinking) return;

    const pollInterval = setInterval(async () => {
      try {
        const status = await GameAPI.getGameStatus(gameSession.session_id);
        
        // Update session with latest status
        const updatedSession = await GameAPI.getGame(gameSession.session_id);
        setGameSession(updatedSession);
        
        // Stop polling if AI is no longer thinking
        if (!status.ai_thinking) {
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Error polling game status:', error);
        clearInterval(pollInterval);
      }
    }, 1000); // Poll every second

    return () => clearInterval(pollInterval);
  }, [gameSession?.ai_thinking, gameSession?.session_id]);

  const showMessage = useCallback((text: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 5000);
  }, []);

  const createNewGame = useCallback(async () => {
    setLoading(true);
    try {
      const response = await GameAPI.createGame({ config: defaultConfig });
      setGameSession(response.game_session);
      showMessage('Game created! Please enter your name and choose difficulty.', 'info');
    } catch (error) {
      showMessage(handleApiError(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  const setupPlayer = useCallback(async (setup: PlayerSetupType) => {
    if (!gameSession) return;

    setLoading(true);
    try {
      const response = await GameAPI.setupPlayer(gameSession.session_id, setup);
      setGameSession(response.game_session);
      showMessage(response.message, 'success');
    } catch (error) {
      showMessage(handleApiError(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [gameSession, showMessage]);

  const startGame = useCallback(async (humanColor: 'black' | 'white') => {
    if (!gameSession) return;

    setLoading(true);
    try {
      const response = await GameAPI.startGame(gameSession.session_id, humanColor);
      setGameSession(response.game_session);
      showMessage(`Game started! You are playing as ${humanColor}.`, 'success');
    } catch (error) {
      showMessage(handleApiError(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [gameSession, showMessage]);

  const makeMove = useCallback(async (x: number, y: number) => {
    if (!gameSession || gameSession.game_state !== GameState.RUNNING) return;

    // Check if it's human's turn
    const currentPlayerType = gameSession.current_player === Player.BLACK 
      ? gameSession.config.black_player_type 
      : gameSession.config.white_player_type;
    
    if (currentPlayerType !== PlayerType.HUMAN) {
      showMessage("It's not your turn!", 'warning');
      return;
    }

    // Immediately update UI with human move for instant feedback
    const updatedSession = { ...gameSession };
    updatedSession.board[x][y] = gameSession.current_player;
    updatedSession.last_move = [x, y];
    setGameSession(updatedSession);

    setLoading(true);
    try {
      const moveRequest: MoveRequest = { x, y };
      const response = await GameAPI.makeMove(gameSession.session_id, moveRequest);
      
      if (response.success && response.game_session) {
        // Update with the full server response (includes any AI move)
        setGameSession(response.game_session);
        
        if (response.game_session.game_state === GameState.FINISHED) {
          const winner = response.game_session.winner;
          const winnerName = winner === Player.BLACK ? 'Black' : 'White';
          showMessage(`Game Over! ${winnerName} wins!`, 'success');
        } else if (response.game_session.game_state === GameState.DRAW) {
          showMessage('Game Over! It\'s a draw!', 'info');
        }
      } else {
        // Revert the optimistic update on error
        setGameSession(gameSession);
        showMessage(response.message, 'error');
      }
    } catch (error) {
      // Revert the optimistic update on error
      setGameSession(gameSession);
      showMessage(handleApiError(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [gameSession, showMessage]);

  // Initialize game on component mount
  useEffect(() => {
    createNewGame();
  }, []);

  const getGameResultMessage = (): string => {
    if (!gameSession) return '';
    
    if (gameSession.game_state === GameState.FINISHED && gameSession.winner) {
      const winnerName = gameSession.winner === Player.BLACK ? 'Black' : 'White';
      const winnerType = gameSession.winner === Player.BLACK 
        ? gameSession.config.black_player_type 
        : gameSession.config.white_player_type;
      
      if (winnerType === PlayerType.HUMAN) {
        return `🎉 Congratulations! You (${winnerName}) won!`;
      } else {
        return `🤖 AI (${winnerName}) wins! Better luck next time!`;
      }
    } else if (gameSession.game_state === GameState.DRAW) {
      return `🤝 It's a draw! Well played!`;
    }
    
    return '';
  };

  const isGameFinished = gameSession?.game_state === GameState.FINISHED || 
                        gameSession?.game_state === GameState.DRAW;

  const exportGameData = useCallback(() => {
    if (!gameSession) return;

    const gameExport = {
      player_name: gameSession.config.player_name,
      ai_name: gameSession.config.ai_name,
      difficulty: gameSession.config.difficulty,
      winner: gameSession.winner ? 
        (gameSession.winner === Player.BLACK ? "Black" : "White") : 
        "Draw",
      total_moves: gameSession.move_history.length,
      game_duration: gameSession.black_time_total + gameSession.white_time_total,
      moves: gameSession.move_history.map((move, index) => ({
        move_number: index + 1,
        player: move.player === Player.BLACK ? 
          (gameSession.config.black_player_type === "human" ? gameSession.config.player_name : gameSession.config.ai_name) :
          (gameSession.config.white_player_type === "human" ? gameSession.config.player_name : gameSession.config.ai_name),
        x: move.x,
        y: move.y,
        timestamp: move.timestamp,
        time_taken: move.time_taken
      }))
    };

    const dataStr = JSON.stringify(gameExport, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `gomoku-game-${new Date().toISOString().slice(0, 19)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showMessage('Game data exported successfully!', 'success');
  }, [gameSession, showMessage]);

  return (
    <AppContainer>
      <Header
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <Title>Gomoku</Title>
        <Subtitle>Strategic Board Game with AI</Subtitle>
      </Header>

      <AnimatePresence>
        {statusMessage && (
          <StatusMessage
            type={statusMessage.type}
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            transition={{ duration: 0.3 }}
          >
            {statusMessage.text}
          </StatusMessage>
        )}
      </AnimatePresence>

      {loading && <LoadingSpinner />}

      {gameSession && gameSession.game_state === GameState.PLAYER_SETUP && (
        <PlayerSetup onSetup={setupPlayer} loading={loading} />
      )}

      {gameSession && gameSession.game_state !== GameState.PLAYER_SETUP && (
        <GameContainer>
          <LeftPanel>
            <GameControls
              currentPlayer={gameSession.current_player}
              gameState={gameSession.game_state}
              blackPlayerType={gameSession.config.black_player_type}
              whitePlayerType={gameSession.config.white_player_type}
              blackTime={gameSession.black_time_total}
              whiteTime={gameSession.white_time_total}
              aiThinking={gameSession.ai_thinking}
              positionsPerSecond={gameSession.positions_per_second}
              onNewGame={createNewGame}
              onColorChoice={gameSession.game_state === GameState.PLAYER_CHOICE ? startGame : undefined}
            />
          </LeftPanel>

          <BoardPanel>
            <GameBoard
              board={gameSession.board}
              onCellClick={makeMove}
              lastMove={gameSession.last_move}
              isInteractive={
                gameSession.game_state === GameState.RUNNING && 
                !gameSession.ai_thinking &&
                (gameSession.current_player === Player.BLACK 
                  ? gameSession.config.black_player_type === PlayerType.HUMAN
                  : gameSession.config.white_player_type === PlayerType.HUMAN)
              }
            />

            <AnimatePresence>
              {isGameFinished && (
                <GameResult
                  winner={gameSession.winner}
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 20 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  {getGameResultMessage()}
                  <ExportButton
                    onClick={exportGameData}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                  >
                    📊 Export Game Data
                  </ExportButton>
                </GameResult>
              )}
            </AnimatePresence>
          </BoardPanel>

          <RightPanel>
            <MoveHistory moves={gameSession.move_history} />
          </RightPanel>
        </GameContainer>
      )}
    </AppContainer>
  );
}

export default App;