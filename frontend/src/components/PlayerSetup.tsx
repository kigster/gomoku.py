import React, { useState } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { Difficulty, PlayerSetup as PlayerSetupType } from '../types/game.ts';

const SetupContainer = styled(motion.div)`
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(15px);
  border-radius: 20px;
  padding: 40px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  max-width: 500px;
  width: 100%;
  text-align: center;
`;

const Title = styled.h2`
  color: white;
  font-size: 2rem;
  font-weight: 600;
  margin-bottom: 30px;
  background: linear-gradient(135deg, #FFD700, #FFA500);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const FormGroup = styled.div`
  margin-bottom: 25px;
  text-align: left;
`;

const Label = styled.label`
  display: block;
  color: white;
  font-size: 1.1rem;
  font-weight: 500;
  margin-bottom: 10px;
`;

const Input = styled.input`
  width: 100%;
  padding: 15px 20px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  font-size: 1.1rem;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    border-color: #FFD700;
    box-shadow: 0 0 20px rgba(255, 215, 0, 0.3);
  }

  &::placeholder {
    color: rgba(255, 255, 255, 0.6);
  }
`;

const DifficultyGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-top: 10px;
`;

const DifficultyButton = styled(motion.button)<{ selected: boolean }>`
  padding: 15px 20px;
  border: 2px solid ${props => props.selected ? '#FFD700' : 'rgba(255, 255, 255, 0.2)'};
  border-radius: 12px;
  background: ${props => props.selected ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 255, 255, 0.1)'};
  color: white;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;

  &:hover {
    border-color: #FFD700;
    background: rgba(255, 215, 0, 0.1);
    transform: translateY(-2px);
  }
`;

const DifficultyLabel = styled.div`
  font-weight: 600;
  margin-bottom: 5px;
`;

const DifficultySubtext = styled.div`
  font-size: 0.8rem;
  opacity: 0.8;
`;

const StartButton = styled(motion.button)`
  width: 100%;
  padding: 18px 30px;
  border: none;
  border-radius: 15px;
  background: linear-gradient(135deg, #FFD700, #FFA500);
  color: #333;
  font-size: 1.2rem;
  font-weight: 600;
  cursor: pointer;
  margin-top: 30px;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 30px rgba(255, 215, 0, 0.4);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
`;

interface PlayerSetupProps {
  onSetup: (setup: PlayerSetupType) => void;
  loading?: boolean;
}

const difficultyInfo = {
  [Difficulty.EASY]: { label: 'Easy', subtext: 'Quick moves' },
  [Difficulty.MEDIUM]: { label: 'Medium', subtext: 'Balanced play' },
  [Difficulty.HARD]: { label: 'Hard', subtext: 'Deep thinking' }
};

export const PlayerSetup: React.FC<PlayerSetupProps> = ({ onSetup, loading = false }) => {
  const [playerName, setPlayerName] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.EASY);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (playerName.trim()) {
      onSetup({
        player_name: playerName.trim(),
        difficulty
      });
    }
  };

  return (
    <SetupContainer
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Title>Welcome to Gomoku!</Title>
      
      <form onSubmit={handleSubmit}>
        <FormGroup>
          <Label htmlFor="playerName">Your Name</Label>
          <Input
            id="playerName"
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Enter your name..."
            required
            maxLength={20}
          />
        </FormGroup>

        <FormGroup>
          <Label>Difficulty Level</Label>
          <DifficultyGrid>
            {Object.values(Difficulty).map((diff) => (
              <DifficultyButton
                key={diff}
                selected={difficulty === diff}
                onClick={() => setDifficulty(diff)}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <DifficultyLabel>{difficultyInfo[diff].label}</DifficultyLabel>
                <DifficultySubtext>{difficultyInfo[diff].subtext}</DifficultySubtext>
              </DifficultyButton>
            ))}
          </DifficultyGrid>
        </FormGroup>

        <StartButton
          type="submit"
          disabled={!playerName.trim() || loading}
          whileHover={{ scale: loading ? 1 : 1.02 }}
          whileTap={{ scale: loading ? 1 : 0.98 }}
        >
          {loading ? 'Setting up...' : 'Start Game'}
        </StartButton>
      </form>
    </SetupContainer>
  );
};