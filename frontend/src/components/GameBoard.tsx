import React from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { Player } from '../types/game.ts';

interface GameBoardProps {
  board: number[][];
  onCellClick: (x: number, y: number) => void;
  lastMove: [number, number] | null;
  isInteractive: boolean;
  winningLine?: [number, number][] | null;
}

const BoardContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 20px 0;
  perspective: 1000px;
`;

const Board = styled(motion.div)<{ size: number }>`
  display: grid;
  grid-template-columns: repeat(${props => props.size}, 1fr);
  grid-template-rows: repeat(${props => props.size}, 1fr);
  gap: 1px;
  background: linear-gradient(45deg, #8B4513, #A0522D);
  padding: 20px;
  border-radius: 16px;
  box-shadow: 
    0 20px 40px rgba(0, 0, 0, 0.3),
    inset 0 2px 4px rgba(255, 255, 255, 0.1);
  border: 3px solid #654321;
  max-width: min(90vh, 70vw);
  width: 600px;
  height: 600px;
  aspect-ratio: 1;
`;

const Cell = styled(motion.button)<{ 
  isLastMove: boolean; 
  isWinning: boolean;
  isInteractive: boolean;
}>`
  width: 100%;
  aspect-ratio: 1;
  background: linear-gradient(135deg, #DEB887, #D2B48C);
  border: 1px solid #8B7355;
  cursor: ${props => props.isInteractive ? 'pointer' : 'default'};
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s ease;
  
  ${props => props.isLastMove && `
    box-shadow: 
      0 0 15px rgba(255, 215, 0, 0.8),
      inset 0 0 10px rgba(255, 215, 0, 0.3);
    border-color: #FFD700;
  `}
  
  ${props => props.isWinning && `
    background: linear-gradient(135deg, #FF6B6B, #FF8E53);
    box-shadow: 
      0 0 20px rgba(255, 107, 107, 0.8),
      inset 0 0 15px rgba(255, 255, 255, 0.2);
    animation: pulse 1s infinite;
  `}
  
  &:hover {
    ${props => props.isInteractive && `
      background: linear-gradient(135deg, #F0E68C, #DDBF50);
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    `}
  }
  
  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;

const Stone = styled(motion.div)<{ player: Player; isNew: boolean }>`
  width: 85%;
  height: 85%;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  
  ${props => props.player === Player.BLACK && `
    background: radial-gradient(circle at 30% 30%, #555, #000);
    box-shadow: 
      0 4px 8px rgba(0, 0, 0, 0.4),
      inset 2px 2px 4px rgba(255, 255, 255, 0.1);
  `}
  
  ${props => props.player === Player.WHITE && `
    background: radial-gradient(circle at 30% 30%, #fff, #e0e0e0);
    box-shadow: 
      0 4px 8px rgba(0, 0, 0, 0.3),
      inset 2px 2px 4px rgba(0, 0, 0, 0.1);
  `}
`;

const StoneLabel = styled.div<{ player: Player }>`
  font-size: clamp(0.6rem, 2vw, 1rem);
  font-weight: bold;
  color: ${props => props.player === Player.BLACK ? '#fff' : '#333'};
  text-shadow: ${props => props.player === Player.BLACK 
    ? '1px 1px 2px rgba(255, 255, 255, 0.3)' 
    : '1px 1px 2px rgba(0, 0, 0, 0.3)'};
`;

const GridLines = styled.div<{ size: number }>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 1;
`;

const GridLine = styled.div<{ isVertical: boolean; position: number; size: number }>`
  position: absolute;
  background: rgba(139, 115, 85, 0.3);
  ${props => props.isVertical ? `
    width: 1px;
    height: 100%;
    left: ${(props.position / props.size) * 100}%;
  ` : `
    height: 1px;
    width: 100%;
    top: ${(props.position / props.size) * 100}%;
  `}
`;

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  onCellClick,
  lastMove,
  isInteractive,
  winningLine = null
}) => {
  const boardSize = board.length;
  
  const isLastMoveCell = (x: number, y: number): boolean => {
    return lastMove ? lastMove[0] === x && lastMove[1] === y : false;
  };
  
  const isWinningCell = (x: number, y: number): boolean => {
    return winningLine ? winningLine.some(([wx, wy]) => wx === x && wy === y) : false;
  };
  
  const getCellKey = (x: number, y: number): string => `${x}-${y}`;
  
  return (
    <BoardContainer>
      <Board
        size={boardSize}
        initial={{ rotateX: 45, scale: 0.8, opacity: 0 }}
        animate={{ rotateX: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {board.map((row, x) =>
          row.map((cell, y) => (
            <Cell
              key={getCellKey(x, y)}
              onClick={() => isInteractive && cell === Player.EMPTY && onCellClick(x, y)}
              disabled={!isInteractive || cell !== Player.EMPTY}
              isLastMove={isLastMoveCell(x, y)}
              isWinning={isWinningCell(x, y)}
              isInteractive={isInteractive}
              whileHover={isInteractive && cell === Player.EMPTY ? { 
                scale: 1.05, 
                boxShadow: "0 6px 12px rgba(0, 0, 0, 0.3)" 
              } : {}}
              whileTap={isInteractive && cell === Player.EMPTY ? { scale: 0.95 } : {}}
            >
              <AnimatePresence>
                {cell !== Player.EMPTY && (
                  <Stone
                    player={cell as Player}
                    isNew={isLastMoveCell(x, y)}
                    initial={{ scale: 0, rotate: 180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: -180 }}
                    transition={{ 
                      type: "spring", 
                      stiffness: 200, 
                      damping: 15,
                      duration: 0.5 
                    }}
                    whileHover={{ scale: 1.1 }}
                  >
                    <StoneLabel player={cell as Player}>
                      {cell === Player.BLACK ? '●' : '○'}
                    </StoneLabel>
                  </Stone>
                )}
              </AnimatePresence>
            </Cell>
          ))
        )}
      </Board>
    </BoardContainer>
  );
};