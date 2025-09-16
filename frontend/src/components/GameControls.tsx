import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { Player, PlayerType, GameState, Move } from '../types/game';

interface GameControlsProps {
  currentPlayer: Player;
  gameState: GameState;
  blackPlayerType: PlayerType;
  whitePlayerType: PlayerType;
  blackTime: number;
  whiteTime: number;
  moveStartTime: number | null;
  moveHistory: Move[];
  playerName: string;
  aiName: string;
  onNewGame: () => void;
  onColorChoice?: (color: 'black' | 'white') => void;
}

const GameControlsSidebarContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  min-width: 360px;
  width: 100%;
  min-height: 400px;
`;

const AnimatedPlayerInfoCard = styled(motion.div)<{ isActive: boolean; isAI: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 12px;
  background: ${props => props.isActive 
    ? 'linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 193, 7, 0.1))'
    : 'rgba(255, 255, 255, 0.05)'};
  border: 2px solid ${props => props.isActive ? '#FFD700' : 'rgba(255, 255, 255, 0.1)'};
  transition: all 0.3s ease;
`;

const PlayerInfoHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;

const PlayerNameWithIconSection = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const CircularPlayerGamePiece = styled.div<{ player: Player }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: bold;
  color: ${props => props.player === Player.BLACK ? '#fff' : '#333'};
  background: ${props => props.player === Player.BLACK 
    ? 'radial-gradient(circle at 30% 30%, #555, #000)'
    : 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)'};
  box-shadow: ${props => props.player === Player.BLACK
    ? '0 2px 4px rgba(0, 0, 0, 0.4), inset 1px 1px 2px rgba(255, 255, 255, 0.1)'
    : '0 2px 4px rgba(0, 0, 0, 0.3), inset 1px 1px 2px rgba(0, 0, 0, 0.1)'};
`;

const PlayerNameDisplayText = styled.div`
  color: white;
  font-weight: 700;
  font-size: 18px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const PlayerRoleDisplayText = styled.div`
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 2px;
`;


const TimerDisplayContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
`;

const LargeActivePlayerTimer = styled.div<{ isActive: boolean }>`
  font-family: 'SF Mono', monospace;
  font-size: 18px;
  font-weight: bold;
  color: ${props => props.isActive ? '#FFD700' : 'rgba(255, 255, 255, 0.8)'};
  text-align: right;
`;

const SmallLastMoveTimer = styled.div<{ isActive: boolean }>`
  font-family: 'SF Mono', monospace;
  font-size: 12px;
  font-weight: 500;
  color: ${props => props.isActive ? 'rgba(255, 215, 0, 0.7)' : 'rgba(255, 255, 255, 0.5)'};
  text-align: right;
  white-space: nowrap;
`;


const ColorChoiceInteractionArea = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const ColorChoiceInstructionText = styled.div`
  color: white;
  font-weight: 600;
  font-size: 16px;
  text-align: center;
`;

const ColorChoiceButtonRow = styled.div`
  display: flex;
  gap: 12px;
`;

const AnimatedColorChoiceButton = styled(motion.button)<{ player: Player }>`
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  background: ${props => props.player === Player.BLACK 
    ? 'linear-gradient(135deg, #333, #000)'
    : 'linear-gradient(135deg, #fff, #e0e0e0)'};
  color: ${props => props.player === Player.BLACK ? '#fff' : '#333'};
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
  }
`;

const AnimatedNewGameButton = styled(motion.button)`
  padding: 12px 24px;
  background: linear-gradient(135deg, #28a745, #20c997);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
  }
`;

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const GameControls: React.FC<GameControlsProps> = ({
  currentPlayer,
  gameState,
  blackPlayerType,
  whitePlayerType,
  blackTime,
  whiteTime,
  moveStartTime,
  moveHistory,
  playerName,
  aiName,
  onNewGame,
  onColorChoice
}) => {
  const [currentTime, setCurrentTime] = useState<number>(Date.now());
  
  // Update current time every 100ms for smooth timer updates
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);
    
    return () => clearInterval(interval);
  }, []);
  
  // Get the last move time for a specific player
  const getLastMoveTime = (player: Player): number => {
    if (moveHistory.length === 0) return 0;
    
    // Find the most recent move by this player
    for (let i = moveHistory.length - 1; i >= 0; i--) {
      if (moveHistory[i].player === player) {
        return moveHistory[i].time_taken;
      }
    }
    return 0;
  };
  
  // Calculate real-time elapsed time for current player
  const getCurrentPlayerTime = (baseTime: number, player: Player): number => {
    const isCurrentPlayer = player === currentPlayer;
    
    if (!isCurrentPlayer || gameState !== GameState.RUNNING || !moveStartTime) {
      return baseTime;
    }
    
    // Calculate elapsed time since move started (moveStartTime is in seconds, convert to milliseconds)
    const elapsedSeconds = (currentTime - (moveStartTime * 1000)) / 1000;
    return Math.max(baseTime, baseTime + elapsedSeconds);
  };

  return (
    <GameControlsSidebarContainer>
      {gameState === GameState.PLAYER_CHOICE && onColorChoice && (
        <ColorChoiceInteractionArea>
          <ColorChoiceInstructionText>Choose Your Color</ColorChoiceInstructionText>
          <ColorChoiceButtonRow>
            <AnimatedColorChoiceButton
              player={Player.BLACK}
              onClick={() => onColorChoice('black')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <CircularPlayerGamePiece player={Player.BLACK}>●</CircularPlayerGamePiece>
              Black (First)
            </AnimatedColorChoiceButton>
            <AnimatedColorChoiceButton
              player={Player.WHITE}
              onClick={() => onColorChoice('white')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <CircularPlayerGamePiece player={Player.WHITE}>○</CircularPlayerGamePiece>
              White (Second)
            </AnimatedColorChoiceButton>
          </ColorChoiceButtonRow>
        </ColorChoiceInteractionArea>
      )}

      <AnimatedPlayerInfoCard
        isActive={currentPlayer === Player.BLACK && gameState === GameState.RUNNING}
        isAI={blackPlayerType === PlayerType.AI}
        animate={{
          boxShadow: currentPlayer === Player.BLACK && gameState === GameState.RUNNING
            ? '0 0 20px rgba(255, 215, 0, 0.5)'
            : '0 0 0px rgba(255, 215, 0, 0)'
        }}
      >
        <PlayerInfoHeaderRow>
          <PlayerNameWithIconSection>
            <CircularPlayerGamePiece player={Player.BLACK}>●</CircularPlayerGamePiece>
            <div>
              <PlayerRoleDisplayText>Black Player</PlayerRoleDisplayText>
              <PlayerNameDisplayText>{blackPlayerType === PlayerType.HUMAN ? playerName : aiName}</PlayerNameDisplayText>
            </div>
          </PlayerNameWithIconSection>
          <TimerDisplayContainer>
            <LargeActivePlayerTimer isActive={currentPlayer === Player.BLACK && gameState === GameState.RUNNING}>
              {formatTime(getCurrentPlayerTime(blackTime, Player.BLACK))}
            </LargeActivePlayerTimer>
            <SmallLastMoveTimer isActive={currentPlayer === Player.BLACK && gameState === GameState.RUNNING}>
              Last: {formatTime(getLastMoveTime(Player.BLACK))}
            </SmallLastMoveTimer>
          </TimerDisplayContainer>
        </PlayerInfoHeaderRow>
        
      </AnimatedPlayerInfoCard>

      <AnimatedPlayerInfoCard
        isActive={currentPlayer === Player.WHITE && gameState === GameState.RUNNING}
        isAI={whitePlayerType === PlayerType.AI}
        animate={{
          boxShadow: currentPlayer === Player.WHITE && gameState === GameState.RUNNING
            ? '0 0 20px rgba(255, 215, 0, 0.5)'
            : '0 0 0px rgba(255, 215, 0, 0)'
        }}
      >
        <PlayerInfoHeaderRow>
          <PlayerNameWithIconSection>
            <CircularPlayerGamePiece player={Player.WHITE}>○</CircularPlayerGamePiece>
            <div>
              <PlayerRoleDisplayText>White Player</PlayerRoleDisplayText>
              <PlayerNameDisplayText>{whitePlayerType === PlayerType.HUMAN ? playerName : aiName}</PlayerNameDisplayText>
            </div>
          </PlayerNameWithIconSection>
          <TimerDisplayContainer>
            <LargeActivePlayerTimer isActive={currentPlayer === Player.WHITE && gameState === GameState.RUNNING}>
              {formatTime(getCurrentPlayerTime(whiteTime, Player.WHITE))}
            </LargeActivePlayerTimer>
            <SmallLastMoveTimer isActive={currentPlayer === Player.WHITE && gameState === GameState.RUNNING}>
              Last: {formatTime(getLastMoveTime(Player.WHITE))}
            </SmallLastMoveTimer>
          </TimerDisplayContainer>
        </PlayerInfoHeaderRow>
        
      </AnimatedPlayerInfoCard>

      <AnimatedNewGameButton
        onClick={onNewGame}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        New Game
      </AnimatedNewGameButton>
    </GameControlsSidebarContainer>
  );
};