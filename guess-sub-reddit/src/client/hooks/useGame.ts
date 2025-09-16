import { useState, useCallback, useEffect, useMemo } from 'react';
import { Question, GameState } from '../../shared/types/game.js';

const STORAGE_KEYS = {
  SCORE: 'guess-subreddit-score',
  STREAK: 'guess-subreddit-streak'
};

export const useGame = () => {
  const [gameState, setGameState] = useState<GameState>({
    currentQuestion: null,
    score: parseInt(localStorage.getItem(STORAGE_KEYS.SCORE) || '0'),
    streak: parseInt(localStorage.getItem(STORAGE_KEYS.STREAK) || '0'),
    questionsRemaining: [],
    gameState: 'loading',
    isCorrect: null
  });

  const [error, setError] = useState<string | null>(null);

  // Load initial batch
  const loadBatch = useCallback(async () => {
    try {
      setGameState(prev => ({ ...prev, gameState: 'loading' }));
      setError(null);
      
      const response = await fetch('/api/getBatch');
      if (!response.ok) {
        throw new Error(`Failed to fetch batch: ${response.status}`);
      }
      
      const questions: Question[] = await response.json();
      if (!questions.length) {
        throw new Error('No questions received');
      }

      const [firstQuestion, ...remaining] = questions;
      setGameState(prev => ({
        ...prev,
        currentQuestion: firstQuestion || null,
        questionsRemaining: remaining,
        gameState: 'playing',
        isCorrect: null
      }));
    } catch (err) {
      console.error('Failed to load batch:', err);
      setError(err instanceof Error ? err.message : 'Failed to load questions');
    }
  }, []);

  // Load next question
  const nextQuestion = useCallback(() => {
    setGameState(prev => {
      if (prev.questionsRemaining.length === 0) {
        // Need new batch
        loadBatch();
        return prev;
      }

      const [nextQ, ...remaining] = prev.questionsRemaining;
      return {
        ...prev,
        currentQuestion: nextQ || null,
        questionsRemaining: remaining,
        gameState: 'playing',
        isCorrect: null
      };
    });
  }, [loadBatch]);

  // Submit guess
  const submitGuess = useCallback((selectedSubreddit: string) => {
    setGameState(prev => {
      if (!prev.currentQuestion || prev.gameState !== 'playing') {
        return prev;
      }

      const isCorrect = selectedSubreddit === prev.currentQuestion.correctSubreddit;
      const newScore = isCorrect ? prev.score + 1 : prev.score;
      const newStreak = isCorrect ? prev.streak + 1 : 0;

      // Persist to localStorage
      localStorage.setItem(STORAGE_KEYS.SCORE, newScore.toString());
      localStorage.setItem(STORAGE_KEYS.STREAK, newStreak.toString());

      return {
        ...prev,
        score: newScore,
        streak: newStreak,
        gameState: 'answered',
        isCorrect
      };
    });
  }, []);

  // Reset game
  const resetGame = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.SCORE);
    localStorage.removeItem(STORAGE_KEYS.STREAK);
    setGameState(prev => ({
      ...prev,
      score: 0,
      streak: 0
    }));
    loadBatch();
  }, [loadBatch]);

  // Initialize on mount
  useEffect(() => {
    loadBatch();
  }, [loadBatch]);

  // Memoized values
  const isLoading = useMemo(() => gameState.gameState === 'loading', [gameState.gameState]);
  const canGuess = useMemo(() => gameState.gameState === 'playing', [gameState.gameState]);
  const hasAnswered = useMemo(() => gameState.gameState === 'answered', [gameState.gameState]);

  return {
    ...gameState,
    error,
    isLoading,
    canGuess,
    hasAnswered,
    submitGuess,
    nextQuestion,
    resetGame,
    loadBatch
  };
};
