import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { Difficulty, PlayerSetup as PlayerSetupType, GameMode } from '../types/game';
import { getPlayerName, savePlayerName } from '../utils/cookies';

const PlayerSetupFormContainer = styled(motion.div)`
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(15px);
  border-radius: 20px;
  padding: 40px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  max-width: 500px;
  width: 100%;
  text-align: center;
`;

const WelcomeHeaderTitle = styled.h2`
  color: white;
  font-size: 2rem;
  font-weight: 600;
  margin-bottom: 30px;
  background: linear-gradient(135deg, #FFD700, #FFA500);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const FormFieldGroupContainer = styled.div`
  margin-bottom: 25px;
  text-align: left;
`;

const FormFieldLabel = styled.label`
  display: block;
  color: white;
  font-size: 1.1rem;
  font-weight: 500;
  margin-bottom: 10px;
`;

const PlayerNameInputField = styled.input`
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

const DifficultyButtonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 15px;
  margin-top: 10px;
`;

const SelectableDifficultyButton = styled(motion.button)<{ selected: boolean }>`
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

const DifficultyLevelName = styled.div`
  font-weight: 600;
  margin-bottom: 5px;
`;

const DifficultyDescription = styled.div`
  font-size: 0.8rem;
  opacity: 0.8;
`;

const AnimatedStartGameButton = styled(motion.button)`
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

const gameModeInfo = {
  [GameMode.HUMAN_VS_AI]: { label: 'Human vs AI', subtext: 'Challenge the computer' },
  [GameMode.HUMAN_VS_HUMAN]: { label: 'Human vs Human', subtext: 'Play with a friend' },
  [GameMode.AI_VS_AI]: { label: 'AI vs AI', subtext: 'Watch AIs compete' }
};



export const PlayerSetup: React.FC<PlayerSetupProps> = ({ onSetup, loading = false }) => {
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.HUMAN_VS_AI);
  const [playerName, setPlayerName] = useState('');
  const [player2Name, setPlayer2Name] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.HARD);
  const [step, setStep] = useState(1); // 1: game mode, 2: player names/difficulty
  
  useEffect(() => {
    // Load saved player name from cookie
    setPlayerName(getPlayerName());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Save human player names to cookies
    if (gameMode === GameMode.HUMAN_VS_AI || gameMode === GameMode.HUMAN_VS_HUMAN) {
      if (playerName.trim()) {
        savePlayerName(playerName.trim());
      }
    }
    
    const setup: PlayerSetupType = {
      game_mode: gameMode,
      difficulty
    };
    
    // Add player names based on game mode
    if (gameMode === GameMode.HUMAN_VS_AI) {
      setup.player_name = playerName.trim();
    } else if (gameMode === GameMode.HUMAN_VS_HUMAN) {
      setup.player_name = playerName.trim();
      setup.player2_name = player2Name.trim();
    }
    
    onSetup(setup);
  };
  
  const canProceed = () => {
    if (gameMode === GameMode.AI_VS_AI) return true;
    if (gameMode === GameMode.HUMAN_VS_AI) return playerName.trim().length > 0;
    if (gameMode === GameMode.HUMAN_VS_HUMAN) return playerName.trim().length > 0 && player2Name.trim().length > 0;
    return false;
  };
  
  const handleModeSelection = (mode: GameMode) => {
    setGameMode(mode);
    setStep(2);
  };
  
  const goBack = () => {
    setStep(1);
  };

  if (step === 1) {
    return (
      <PlayerSetupFormContainer
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <WelcomeHeaderTitle>Welcome to Gomoku!</WelcomeHeaderTitle>
        <FormFieldGroupContainer>
          <FormFieldLabel>Choose Game Mode</FormFieldLabel>
          <DifficultyButtonGrid>
            {Object.values(GameMode).map((mode) => (
              <SelectableDifficultyButton
                key={mode}
                selected={false}
                onClick={() => handleModeSelection(mode)}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <DifficultyLevelName>{gameModeInfo[mode].label}</DifficultyLevelName>
                <DifficultyDescription>{gameModeInfo[mode].subtext}</DifficultyDescription>
              </SelectableDifficultyButton>
            ))}
          </DifficultyButtonGrid>
        </FormFieldGroupContainer>
      </PlayerSetupFormContainer>
    );
  }

  return (
    <PlayerSetupFormContainer
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <WelcomeHeaderTitle>
        {gameModeInfo[gameMode].label}
      </WelcomeHeaderTitle>
      
      <form onSubmit={handleSubmit}>
        {gameMode !== GameMode.AI_VS_AI && (
          <FormFieldGroupContainer>
            <FormFieldLabel htmlFor="playerName">
              {gameMode === GameMode.HUMAN_VS_HUMAN ? 'Player 1 Name' : 'Your Name'}
            </FormFieldLabel>
            <PlayerNameInputField
              id="playerName"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter name..."
              required
              maxLength={20}
            />
          </FormFieldGroupContainer>
        )}

        {gameMode === GameMode.HUMAN_VS_HUMAN && (
          <FormFieldGroupContainer>
            <FormFieldLabel htmlFor="player2Name">Player 2 Name</FormFieldLabel>
            <PlayerNameInputField
              id="player2Name"
              type="text"
              value={player2Name}
              onChange={(e) => setPlayer2Name(e.target.value)}
              placeholder="Enter player 2 name..."
              required
              maxLength={20}
            />
          </FormFieldGroupContainer>
        )}

        <FormFieldGroupContainer>
          <FormFieldLabel>Difficulty Level</FormFieldLabel>
          <DifficultyButtonGrid>
            {Object.values(Difficulty).map((diff) => (
              <SelectableDifficultyButton
                key={diff}
                selected={difficulty === diff}
                onClick={() => setDifficulty(diff)}
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <DifficultyLevelName>{difficultyInfo[diff].label}</DifficultyLevelName>
                <DifficultyDescription>{difficultyInfo[diff].subtext}</DifficultyDescription>
              </SelectableDifficultyButton>
            ))}
          </DifficultyButtonGrid>
        </FormFieldGroupContainer>

        <div style={{ display: 'flex', gap: '12px' }}>
          <AnimatedStartGameButton
            type="button"
            onClick={goBack}
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            style={{ 
              background: 'linear-gradient(135deg, #6c757d, #495057)',
              flex: '0 0 auto',
              width: 'auto',
              padding: '12px 20px'
            }}
          >
            Back
          </AnimatedStartGameButton>
          <AnimatedStartGameButton
            type="submit"
            disabled={!canProceed() || loading}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            style={{ flex: '1' }}
          >
            {loading ? 'Setting up...' : 'Start Game'}
          </AnimatedStartGameButton>
        </div>
      </form>
    </PlayerSetupFormContainer>
  );
};