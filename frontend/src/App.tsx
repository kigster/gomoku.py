import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { GameBoard } from './components/GameBoard';
import { GameControls } from './components/GameControls';
import { MoveHistory } from './components/MoveHistory';
import { PlayerSetup } from './components/PlayerSetup';
import { GameAPI, handleApiError } from './services/api';
import {
  GameSession,
  GameState,
  Player,
  PlayerType,
  GameConfig,
  MoveRequest,
  Difficulty,
  PlayerSetup as PlayerSetupType,
  GameMode
} from './types/game';

const FullScreenGameContainer = styled.div`
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, #1a1a2e, #16213e, #0f3460);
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
      radial-gradient(circle at 20% 80%, rgba(30, 60, 114, 0.15) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(79, 70, 229, 0.1) 0%, transparent 50%),
      radial-gradient(circle at 40% 40%, rgba(16, 185, 129, 0.08) 0%, transparent 50%);
    z-index: -1;
  }
  
`;

const FixedTopNavigationBar = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 80px;
  background: rgba(26, 26, 46, 0.95);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
`;


const NavigationLeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const GomokuTitleText = styled.h1`
  font-size: 1.8rem;
  font-weight: 700;
  margin: 0;
  background: linear-gradient(135deg, #FFD700, #FFA500);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
`;

const GameDescriptionText = styled.span`
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.7);
  font-weight: 600;
`;

const NavigationRightSection = styled.div`
  display: flex;
  font-weight: 600;
  align-items: center;
  gap: 20px;
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
`;

const HeaderCenterNotificationZone = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-100%, -10%);
  z-index: 1001;
  pointer-events: none;
  
  /* Ensure this doesn't affect layout */
  width: 200px;
  height: 40px;
  overflow: visible;
  
  > * {
    pointer-events: auto;
  }
`;

const ScrollableMainContentArea = styled.div`
  margin-top: 80px;
  min-height: calc(100vh - 80px);
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const ResponsiveThreeColumnGrid = styled.div`
  display: grid;
  grid-template-columns: 400px 1fr 600px;
  gap: 30px;
  max-width: 1900px;
  width: 100%;
  align-items: start;
  
  @media (max-width: 1700px) {
    grid-template-columns: 1fr;
    justify-items: center;
    gap: 20px;
  }
`;

const LeftSidePlayerControlsPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-self: start;
  position: sticky;
  top: 110px;
  
  @media (max-width: 1700px) {
    order: 2;
    position: static;
  }
`;

const RightSideMoveHistoryPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-self: start;
  position: sticky;
  top: 110px;
  
  @media (max-width: 1700px) {
    order: 3;
    position: static;
  }
`;

const CenterGameBoardContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  align-self: start;
  position: relative;
  
  @media (max-width: 1700px) {
    order: 1;
  }
`;

const FloatingStatusMessage = styled(motion.div)<{ type: 'info' | 'success' | 'error' | 'warning' }>`
  padding: 12px 20px;
  border-radius: 8px;
  font-weight: 500;
  text-align: center;
  backdrop-filter: blur(10px);
  border: 1px solid;
  font-size: 0.9rem;
  max-width: 400px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  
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
          background: rgba(255, 193, 7, 0.1);
          border-color: rgba(255, 193, 7, 0.3);
          color: #ffc107;
        `;
    }
  }}
`;

const AnimatedGameOverBanner = styled(motion.div)<{ winner: Player | null }>`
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
        background: rgba(108, 117, 125, 0.5);
        border-color: rgba(108, 117, 125, 0.8);
        color: #FFEC12;
      `;
    } else if (props.winner === Player.BLACK) {
      return `
        background: rgba(52, 58, 64, 0.6);
        border-color: rgba(52, 58, 64, 0.8);
        color: #71FF33;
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


const AIThinkingProgressIndicator = styled(motion.div)`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #FFD700;
  font-size: 16px;
  font-weight: 600;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  background: rgba(0, 0, 0, 0.3);
  padding: 8px 16px;
  border-radius: 20px;
  border: 1px solid rgba(255, 215, 0, 0.3);
  backdrop-filter: blur(10px);
  width: 300px;
  max-width: 300px;
`;

const PulsingThinkingDots = styled.div`
  display: flex;
  gap: 4px;
  
  & > div {
    width: 6px;
    height: 6px;
    background: #FFD700;
    border-radius: 50%;
    animation: headerThinkingPulse 1.2s infinite ease-in-out both;
    box-shadow: 0 0 6px rgba(255, 215, 0, 0.8);
    
    &:nth-child(1) { animation-delay: -0.24s; }
    &:nth-child(2) { animation-delay: -0.12s; }
    &:nth-child(3) { animation-delay: 0; }
  }
  
  @keyframes headerThinkingPulse {
    0%, 80%, 100% {
      transform: scale(0.3);
      opacity: 0.4;
    }
    40% {
      transform: scale(1.2);
      opacity: 1;
    }
  }
`;

const AnimatedExportDataButton = styled(motion.button)`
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

// List of iconic AI names from sci-fi
const AI_NAMES = [
  'HAL 9000',
  'Data',
  'WALL-E',
  'R2-D2',
  'C-3PO',
  'KITT',
  'GLaDOS',
  'Cortana',
  'JARVIS',
  'Marvin',
  'Bishop',
  'Robby',
  'Johnny 5',
  'VIKI',
  'Roy Batty',
  'Bender',
  'TARS',
  'Ash',
  'Ultron',
  'Samantha'
];

// Function to get a random AI name
const getRandomAIName = (): string => {
  const randomIndex = Math.floor(Math.random() * AI_NAMES.length);
  return AI_NAMES[randomIndex];
};

// Function to get multiple different random AI names
const getRandomAINames = (count: number): string[] => {
  const shuffled = [...AI_NAMES].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

const defaultConfig: GameConfig = {
  board_size: 19,
  black_player_type: PlayerType.HUMAN,
  white_player_type: PlayerType.AI,
  ai_max_depth: 2,
  ai_timeout: 60.0,
  player_name: "Player",
  ai_name: getRandomAIName(),
  difficulty: Difficulty.HARD
};

function App() {
  const [gameSession, setGameSession] = useState<GameSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    type: 'info' | 'success' | 'error' | 'warning';
  } | null>(null);
  const [showAIIndicator, setShowAIIndicator] = useState(false);

  // Manage AI indicator visibility with minimum display time
  useEffect(() => {
    const shouldShow = gameSession?.ai_thinking || (gameSession?.positions_per_second && gameSession.positions_per_second > 0);
    
    if (shouldShow && !showAIIndicator) {
      setShowAIIndicator(true);
    } else if (!shouldShow && showAIIndicator) {
      // Add a small delay before hiding to ensure visibility
      const timer = setTimeout(() => {
        setShowAIIndicator(false);
      }, 500); // Show for at least 500ms
      
      return () => clearTimeout(timer);
    }
  }, [gameSession?.ai_thinking, gameSession?.positions_per_second, showAIIndicator]);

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
      // For now, just configure based on the first mode (Human vs AI)
      // We'll extend the backend later to handle all modes properly
      let playerName = setup.player_name || 'Player';
      
      if (setup.game_mode === GameMode.HUMAN_VS_HUMAN) {
        playerName = setup.player_name || 'Player 1';
      } else if (setup.game_mode === GameMode.AI_VS_AI) {
        const aiNames = getRandomAINames(2);
        playerName = aiNames[0];
      }
      
      const response = await GameAPI.setupPlayer(gameSession.session_id, {
        game_mode: setup.game_mode,
        player_name: playerName,
        player2_name: setup.player2_name,
        difficulty: setup.difficulty
      });
      
      setGameSession(response.game_session);
      
      showMessage(
        setup.game_mode === GameMode.AI_VS_AI 
          ? `Watching ${playerName} vs AI` 
          : 'Game configured successfully!', 
        'success'
      );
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
    <FullScreenGameContainer>
      <FixedTopNavigationBar>
        <NavigationLeftSection>
          <GomokuTitleText>Gomoku</GomokuTitleText>
          <GameDescriptionText>Strategic Board Game with AI</GameDescriptionText>
        </NavigationLeftSection>
        
        <HeaderCenterNotificationZone>
          <AnimatePresence>
            {statusMessage && !gameSession?.ai_thinking && (
              <FloatingStatusMessage
                type={statusMessage.type}
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.9 }}
                transition={{ duration: 0.3 }}
              >
                {statusMessage.text}
              </FloatingStatusMessage>
            )}
            {showAIIndicator && (
              <AIThinkingProgressIndicator
                initial={{ opacity: 1, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <span>{gameSession?.ai_thinking ? 'AI is thinking' : 'AI evaluating positions'}</span>
                <PulsingThinkingDots>
                  <div></div>
                  <div></div>
                  <div></div>
                </PulsingThinkingDots>
                {gameSession?.positions_per_second && gameSession.positions_per_second > 0 && (
                  <span style={{ marginLeft: '8px', fontSize: '14px', opacity: 0.9 }}>
                    ({(gameSession.positions_per_second / 1000).toFixed(1)}K pos/s)
                  </span>
                )}
              </AIThinkingProgressIndicator>
            )}
          </AnimatePresence>
        </HeaderCenterNotificationZone>
        
        <NavigationRightSection>
          <div>© 2025 Konstantin Gredeskoul</div>
          <div>Version 1.2.0</div>
        </NavigationRightSection>
      </FixedTopNavigationBar>

      <ScrollableMainContentArea>

      {gameSession && gameSession.game_state === GameState.PLAYER_SETUP && (
        <PlayerSetup onSetup={setupPlayer} loading={loading} />
      )}

      {gameSession && gameSession.game_state !== GameState.PLAYER_SETUP && (
        <ResponsiveThreeColumnGrid>
          <LeftSidePlayerControlsPanel>
            <GameControls
              currentPlayer={gameSession.current_player}
              gameState={gameSession.game_state}
              blackPlayerType={gameSession.config.black_player_type}
              whitePlayerType={gameSession.config.white_player_type}
              blackTime={gameSession.black_time_total}
              whiteTime={gameSession.white_time_total}
              moveStartTime={gameSession.move_start_time}
              moveHistory={gameSession.move_history}
              playerName={gameSession.config.player_name}
              aiName={gameSession.config.ai_name}
              onNewGame={createNewGame}
              onColorChoice={gameSession.game_state === GameState.PLAYER_CHOICE ? startGame : undefined}
            />
          </LeftSidePlayerControlsPanel>

          <CenterGameBoardContainer>
            <GameBoard
              board={gameSession.board}
              onCellClick={makeMove}
              lastMove={gameSession.last_move}
              moveHistory={gameSession.move_history}
              blackPlayerType={gameSession.config.black_player_type}
              whitePlayerType={gameSession.config.white_player_type}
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
                <AnimatedGameOverBanner
                  winner={gameSession.winner}
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 20 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  {getGameResultMessage()}
                  <AnimatedExportDataButton
                    onClick={exportGameData}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                  >
                    📊 Export Game Data
                  </AnimatedExportDataButton>
                </AnimatedGameOverBanner>
              )}
            </AnimatePresence>
          </CenterGameBoardContainer>

          <RightSideMoveHistoryPanel>
            <MoveHistory moves={gameSession.move_history} />
          </RightSideMoveHistoryPanel>
        </ResponsiveThreeColumnGrid>
      )}
      </ScrollableMainContentArea>
    </FullScreenGameContainer>
  );
}

export default App;
