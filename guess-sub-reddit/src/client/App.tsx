import React from 'react';
import { ImageQuestion } from './components/ImageQuestion.js';
import { useGame } from './hooks/useGame.js';

export const App: React.FC = () => {
  const {
    currentQuestion,
    score,
    streak,
    isCorrect,
    error,
    isLoading,
    canGuess,
    hasAnswered,
    submitGuess,
    nextQuestion,
    resetGame
  } = useGame();

  // Loading state
  if (isLoading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>
          <div style={styles.spinner}></div>
          <p>Loading fresh questions...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.error}>
          <h2>Oops! Something went wrong</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} style={styles.retryButton}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // No question state
  if (!currentQuestion) {
    return (
      <div style={styles.container}>
        <div style={styles.empty}>
          <p>No questions available right now.</p>
          <button onClick={resetGame} style={styles.retryButton}>
            Reload Game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>🎯 Guess the Subreddit</h1>
        <p style={styles.subtitle}>Can you identify the subreddit from the image?</p>
        <button onClick={resetGame} style={styles.resetButton}>
          Reset Score
        </button>
      </header>

      <main style={styles.main}>
        <ImageQuestion
          question={currentQuestion}
          score={score}
          streak={streak}
          isCorrect={isCorrect}
          canGuess={canGuess}
          hasAnswered={hasAnswered}
          onGuess={submitGuess}
          onNext={nextQuestion}
        />
      </main>

      <footer style={styles.footer}>
        <p style={styles.instructions}>
          Use keys <strong>1-4</strong> to select options • <strong>Enter</strong> for next question
        </p>
      </footer>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#fafafa',
    display: 'flex',
    flexDirection: 'column' as const
  },
  header: {
    textAlign: 'center' as const,
    padding: '20px',
    backgroundColor: '#fff',
    borderBottom: '1px solid #eee'
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#ff4500',
    margin: '0 0 8px 0'
  },
  subtitle: {
    fontSize: '16px',
    color: '#666',
    margin: '0 0 16px 0'
  },
  resetButton: {
    padding: '8px 16px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '14px',
    cursor: 'pointer',
    ':hover': {
      backgroundColor: '#0056b3'
    }
  },
  main: {
    flex: 1,
    padding: '20px'
  },
  footer: {
    textAlign: 'center' as const,
    padding: '16px',
    backgroundColor: '#fff',
    borderTop: '1px solid #eee'
  },
  instructions: {
    fontSize: '14px',
    color: '#888',
    margin: 0
  },
  loading: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '50vh',
    color: '#666'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #f3f3f3',
    borderTop: '4px solid #ff4500',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '16px'
  },
  error: {
    textAlign: 'center' as const,
    padding: '40px',
    color: '#dc3545'
  },
  empty: {
    textAlign: 'center' as const,
    padding: '40px'
  },
  retryButton: {
    padding: '12px 24px',
    backgroundColor: '#ff4500',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    cursor: 'pointer',
    marginTop: '16px'
  }
};

// Add keyframe animation for spinner
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);
