import React from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { Move, Player } from '../types/game.ts';

interface MoveHistoryProps {
  moves: Move[];
  onMoveClick?: (moveIndex: number) => void;
}

const HistoryContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  height: calc(100vh - 200px);
  min-width: 280px;
  max-width: 320px;
`;

const HistoryTitle = styled.h3`
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  text-align: center;
`;

const MovesContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
  padding-right: 8px;
  
  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
  }
`;

const MoveItem = styled(motion.div)<{ isLatest: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  border-radius: 8px;
  background: ${props => props.isLatest 
    ? 'linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 193, 7, 0.1))'
    : 'rgba(255, 255, 255, 0.05)'};
  border: 1px solid ${props => props.isLatest ? 'rgba(255, 215, 0, 0.3)' : 'rgba(255, 255, 255, 0.1)'};
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    border-color: rgba(255, 255, 255, 0.3);
    transform: translateX(4px);
  }
`;

const MoveInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const MoveNumber = styled.div`
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  font-weight: 500;
  min-width: 24px;
`;

const PlayerIcon = styled.div<{ player: Player }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
  color: ${props => props.player === Player.BLACK ? '#fff' : '#333'};
  background: ${props => props.player === Player.BLACK 
    ? 'radial-gradient(circle at 30% 30%, #555, #000)'
    : 'radial-gradient(circle at 30% 30%, #fff, #e0e0e0)'};
  box-shadow: ${props => props.player === Player.BLACK
    ? '0 2px 4px rgba(0, 0, 0, 0.4), inset 1px 1px 2px rgba(255, 255, 255, 0.1)'
    : '0 2px 4px rgba(0, 0, 0, 0.3), inset 1px 1px 2px rgba(0, 0, 0, 0.1)'};
`;

const MovePosition = styled.div`
  color: white;
  font-size: 14px;
  font-weight: 500;
  font-family: 'SF Mono', monospace;
  min-width: 50px;
`;

const MoveStats = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
`;

const MoveTime = styled.div`
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-family: 'SF Mono', monospace;
`;

const AIStats = styled.div`
  color: rgba(0, 123, 255, 0.8);
  font-size: 11px;
  font-family: 'SF Mono', monospace;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px 20px;
  color: rgba(255, 255, 255, 0.5);
  text-align: center;
`;

const EmptyIcon = styled.div`
  font-size: 48px;
  opacity: 0.3;
`;

const EmptyText = styled.div`
  font-size: 14px;
  line-height: 1.4;
`;

const formatTime = (seconds: number): string => {
  if (seconds < 1) {
    return `${Math.round(seconds * 1000)}ms`;
  } else if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  } else {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
};

const formatPositions = (positions: number): string => {
  if (positions >= 1000000) {
    return `${(positions / 1000000).toFixed(1)}M`;
  } else if (positions >= 1000) {
    return `${(positions / 1000).toFixed(1)}K`;
  } else {
    return positions.toString();
  }
};

const getCoordinateString = (x: number, y: number): string => {
  // Convert to chess-like notation (A1, B2, etc.)
  const letter = String.fromCharCode(65 + y); // A, B, C, ...
  const number = x + 1;
  return `${letter}${number}`;
};

export const MoveHistory: React.FC<MoveHistoryProps> = ({
  moves,
  onMoveClick
}) => {
  if (moves.length === 0) {
    return (
      <HistoryContainer>
        <HistoryTitle>Move History</HistoryTitle>
        <EmptyState>
          <EmptyIcon>🎯</EmptyIcon>
          <EmptyText>
            No moves yet.<br />
            Make your first move to start!
          </EmptyText>
        </EmptyState>
      </HistoryContainer>
    );
  }

  return (
    <HistoryContainer>
      <HistoryTitle>Move History ({moves.length})</HistoryTitle>
      <MovesContainer>
        <AnimatePresence>
          {moves.map((move, index) => (
            <MoveItem
              key={`move-${index}-${move.x}-${move.y}`}
              isLatest={index === moves.length - 1}
              onClick={() => onMoveClick?.(index)}
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              transition={{ 
                duration: 0.3, 
                delay: index === moves.length - 1 ? 0.1 : 0,
                type: "spring",
                stiffness: 300,
                damping: 25
              }}
              whileHover={{ 
                scale: 1.02,
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)"
              }}
            >
              <MoveInfo>
                <MoveNumber>#{index + 1}</MoveNumber>
                <PlayerIcon player={move.player}>
                  {move.player === Player.BLACK ? '●' : '○'}
                </PlayerIcon>
                <MovePosition>
                  {getCoordinateString(move.x, move.y)}
                </MovePosition>
              </MoveInfo>
              
              <MoveStats>
                <MoveTime>{formatTime(move.time_taken)}</MoveTime>
                {move.positions_evaluated > 0 && (
                  <AIStats>{formatPositions(move.positions_evaluated)} pos</AIStats>
                )}
              </MoveStats>
            </MoveItem>
          ))}
        </AnimatePresence>
      </MovesContainer>
    </HistoryContainer>
  );
};