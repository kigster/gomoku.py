import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { Player, PlayerType, GameState } from '../types/game.ts';

interface GameControlsProps {
  currentPlayer: Player;
  gameState: GameState;
  blackPlayerType: PlayerType;
  whitePlayerType: PlayerType;
  blackTime: number;
  whiteTime: number;
  aiThinking: boolean;
  positionsPerSecond: number;
  onNewGame: () => void;
  onColorChoice?: (color: 'black' | 'white') => void;
}

const ControlsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  min-width: 280px;
`;

const PlayerSection = styled(motion.div)<{ isActive: boolean; isAI: boolean }>`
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

const PlayerHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;

const PlayerInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const PlayerIcon = styled.div<{ player: Player }>`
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

const PlayerName = styled.div`
  color: white;
  font-weight: 600;
  font-size: 16px;
`;

const PlayerTypeText = styled.div`
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const Timer = styled.div<{ isActive: boolean }>`
  font-family: 'SF Mono', monospace;
  font-size: 18px;
  font-weight: bold;
  color: ${props => props.isActive ? '#FFD700' : 'rgba(255, 255, 255, 0.8)'};
  text-align: right;
`;

const AIStatus = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px;
  background: rgba(0, 123, 255, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(0, 123, 255, 0.3);
`;

const AIStatusText = styled.div`
  color: #007BFF;
  font-size: 14px;
  font-weight: 500;
`;

const AIMetrics = styled.div`
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-family: 'SF Mono', monospace;
`;

const ThinkingIndicator = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #007BFF;
  font-size: 14px;
`;

const ThinkingDots = styled.div`
  display: flex;
  gap: 4px;
  
  & > div {
    width: 4px;
    height: 4px;
    background: #007BFF;
    border-radius: 50%;
    animation: thinkingPulse 1.4s infinite ease-in-out both;
    
    &:nth-child(1) { animation-delay: -0.32s; }
    &:nth-child(2) { animation-delay: -0.16s; }
    &:nth-child(3) { animation-delay: 0; }
  }
  
  @keyframes thinkingPulse {
    0%, 80%, 100% {
      transform: scale(0);
    }
    40% {
      transform: scale(1);
    }
  }
`;

const ColorChoiceSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const ColorChoiceTitle = styled.div`
  color: white;
  font-weight: 600;
  font-size: 16px;
  text-align: center;
`;

const ColorButtons = styled.div`
  display: flex;
  gap: 12px;
`;

const ColorButton = styled(motion.button)<{ player: Player }>`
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

const NewGameButton = styled(motion.button)`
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
  aiThinking,
  positionsPerSecond,
  onNewGame,
  onColorChoice
}) => {
  const formatPositionsPerSecond = (pps: number): string => {
    if (pps >= 1000000) {
      return `${(pps / 1000000).toFixed(1)}M pos/s`;
    } else if (pps >= 1000) {
      return `${(pps / 1000).toFixed(1)}K pos/s`;
    } else {
      return `${pps} pos/s`;
    }
  };

  return (
    <ControlsContainer>
      {gameState === GameState.PLAYER_CHOICE && onColorChoice && (
        <ColorChoiceSection>
          <ColorChoiceTitle>Choose Your Color</ColorChoiceTitle>
          <ColorButtons>
            <ColorButton
              player={Player.BLACK}
              onClick={() => onColorChoice('black')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <PlayerIcon player={Player.BLACK}>●</PlayerIcon>
              Black (First)
            </ColorButton>
            <ColorButton
              player={Player.WHITE}
              onClick={() => onColorChoice('white')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <PlayerIcon player={Player.WHITE}>○</PlayerIcon>
              White (Second)
            </ColorButton>
          </ColorButtons>
        </ColorChoiceSection>
      )}

      <PlayerSection
        isActive={currentPlayer === Player.BLACK && gameState === GameState.RUNNING}
        isAI={blackPlayerType === PlayerType.AI}
        animate={{
          boxShadow: currentPlayer === Player.BLACK && gameState === GameState.RUNNING
            ? '0 0 20px rgba(255, 215, 0, 0.5)'
            : '0 0 0px rgba(255, 215, 0, 0)'
        }}
      >
        <PlayerHeader>
          <PlayerInfo>
            <PlayerIcon player={Player.BLACK}>●</PlayerIcon>
            <div>
              <PlayerName>Black</PlayerName>
              <PlayerTypeText>{blackPlayerType}</PlayerTypeText>
            </div>
          </PlayerInfo>
          <Timer isActive={currentPlayer === Player.BLACK && gameState === GameState.RUNNING}>
            {formatTime(blackTime)}
          </Timer>
        </PlayerHeader>
        
        {blackPlayerType === PlayerType.AI && aiThinking && currentPlayer === Player.BLACK && (
          <AIStatus
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <ThinkingIndicator>
              <span>AI is thinking</span>
              <ThinkingDots>
                <div></div>
                <div></div>
                <div></div>
              </ThinkingDots>
            </ThinkingIndicator>
            {positionsPerSecond > 0 && (
              <AIMetrics>{formatPositionsPerSecond(positionsPerSecond)}</AIMetrics>
            )}
          </AIStatus>
        )}
      </PlayerSection>

      <PlayerSection
        isActive={currentPlayer === Player.WHITE && gameState === GameState.RUNNING}
        isAI={whitePlayerType === PlayerType.AI}
        animate={{
          boxShadow: currentPlayer === Player.WHITE && gameState === GameState.RUNNING
            ? '0 0 20px rgba(255, 215, 0, 0.5)'
            : '0 0 0px rgba(255, 215, 0, 0)'
        }}
      >
        <PlayerHeader>
          <PlayerInfo>
            <PlayerIcon player={Player.WHITE}>○</PlayerIcon>
            <div>
              <PlayerName>White</PlayerName>
              <PlayerTypeText>{whitePlayerType}</PlayerTypeText>
            </div>
          </PlayerInfo>
          <Timer isActive={currentPlayer === Player.WHITE && gameState === GameState.RUNNING}>
            {formatTime(whiteTime)}
          </Timer>
        </PlayerHeader>
        
        {whitePlayerType === PlayerType.AI && aiThinking && currentPlayer === Player.WHITE && (
          <AIStatus
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <ThinkingIndicator>
              <span>AI is thinking</span>
              <ThinkingDots>
                <div></div>
                <div></div>
                <div></div>
              </ThinkingDots>
            </ThinkingIndicator>
            {positionsPerSecond > 0 && (
              <AIMetrics>{formatPositionsPerSecond(positionsPerSecond)}</AIMetrics>
            )}
          </AIStatus>
        )}
      </PlayerSection>

      <NewGameButton
        onClick={onNewGame}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        New Game
      </NewGameButton>
    </ControlsContainer>
  );
};