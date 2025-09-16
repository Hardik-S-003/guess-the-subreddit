import React, { memo, useCallback, useEffect } from 'react';
import { Question } from '../../shared/types/game.js';

interface ImageQuestionProps {
  question: Question;
  score: number;
  streak: number;
  isCorrect: boolean | null;
  canGuess: boolean;
  hasAnswered: boolean;
  onGuess: (subreddit: string) => void;
  onNext: () => void;
}

export const ImageQuestion = memo<ImageQuestionProps>(({
  question,
  score,
  streak,
  isCorrect,
  canGuess,
  hasAnswered,
  onGuess,
  onNext
}) => {
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (canGuess) {
        const key = e.key;
        if (['1', '2', '3', '4'].includes(key)) {
          e.preventDefault();
          const index = parseInt(key) - 1;
          if (question.options[index]) {
            onGuess(question.options[index]);
          }
        }
      } else if (hasAnswered && e.key === 'Enter') {
        e.preventDefault();
        onNext();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [canGuess, hasAnswered, question.options, onGuess, onNext]);

  const handleOptionClick = useCallback((subreddit: string) => {
    if (canGuess) {
      onGuess(subreddit);
    }
  }, [canGuess, onGuess]);

  return (
    <div style={styles.container}>
      {/* Score Display */}
      <div style={styles.scoreBoard}>
        <div style={styles.scoreItem}>
          <span style={styles.scoreLabel}>Score:</span>
          <span style={styles.scoreValue}>{score}</span>
        </div>
        <div style={styles.scoreItem}>
          <span style={styles.scoreLabel}>Streak:</span>
          <span style={styles.scoreValue}>{streak}</span>
        </div>
      </div>

      {/* Image Display */}
      <div style={styles.imageContainer}>
        <img
          src={question.image.url}
          alt={question.image.alt}
          width={question.image.width}
          height={question.image.height}
          loading="lazy"
          decoding="async"
          style={styles.image}
          onError={(e) => {
            // Fallback to placeholder on error
            const img = e.target as HTMLImageElement;
            img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgdmlld0JveD0iMCAwIDUxMiA1MTIiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIiBmaWxsPSIjZjBmMGYwIi8+Cjx0ZXh0IHg9IjI1NiIgeT0iMjU2IiBmb250LWZhbWlseT0ic3lzdGVtLXVpLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iMC4zZW0iPkltYWdlIE5vdCBBdmFpbGFibGU8L3RleHQ+Cjwvc3ZnPg==';
          }}
        />
      </div>

      {/* Options */}
      <div style={styles.optionsContainer}>
        <p style={styles.question}>Which subreddit is this from?</p>
        <div style={styles.optionsGrid}>
          {question.options.map((option, index) => {
            let buttonStyle = { ...styles.optionButton };
            
            if (hasAnswered) {
              if (option === question.correctSubreddit) {
                buttonStyle = { ...buttonStyle, ...styles.correctButton };
              } else if (isCorrect === false && option === question.options.find(o => o === option)) {
                // This would need more logic to identify the selected wrong answer
                buttonStyle = { ...buttonStyle, ...styles.incorrectButton };
              }
            }

            return (
              <button
                key={option}
                onClick={() => handleOptionClick(option)}
                disabled={!canGuess}
                style={buttonStyle}
                aria-label={`Option ${index + 1}: r/${option}`}
              >
                <span style={styles.optionNumber}>{index + 1}</span>
                r/{option}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback */}
      {hasAnswered && (
        <div style={styles.feedback}>
          <div style={isCorrect ? styles.correctFeedback : styles.incorrectFeedback}>
            {isCorrect ? (
              <>✅ Correct! It was r/{question.correctSubreddit}</>
            ) : (
              <>❌ Wrong! It was r/{question.correctSubreddit}</>
            )}
          </div>
          <button
            onClick={onNext}
            style={styles.nextButton}
            autoFocus
          >
            Next Question (Enter)
          </button>
        </div>
      )}
    </div>
  );
});

const styles = {
  container: {
    maxWidth: '600px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'system-ui, -apple-system, sans-serif'
  },
  scoreBoard: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '20px',
    padding: '10px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px'
  },
  scoreItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  scoreLabel: {
    fontWeight: '500',
    color: '#666'
  },
  scoreValue: {
    fontWeight: 'bold',
    fontSize: '18px',
    color: '#ff4500'
  },
  imageContainer: {
    marginBottom: '20px',
    textAlign: 'center' as const
  },
  image: {
    maxWidth: '100%',
    height: 'auto',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  optionsContainer: {
    marginBottom: '20px'
  },
  question: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '16px',
    textAlign: 'center' as const
  },
  optionsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  optionButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    border: '2px solid #ddd',
    borderRadius: '8px',
    backgroundColor: '#fff',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: '500',
    transition: 'all 0.2s',
    ':hover': {
      backgroundColor: '#f8f9fa',
      borderColor: '#ff4500'
    },
    ':focus': {
      outline: 'none',
      borderColor: '#ff4500',
      boxShadow: '0 0 0 3px rgba(255,69,0,0.1)'
    },
    ':disabled': {
      cursor: 'not-allowed',
      opacity: 0.6
    }
  },
  optionNumber: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    backgroundColor: '#ff4500',
    color: 'white',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  correctButton: {
    borderColor: '#28a745',
    backgroundColor: '#d4edda'
  },
  incorrectButton: {
    borderColor: '#dc3545',
    backgroundColor: '#f8d7da'
  },
  feedback: {
    textAlign: 'center' as const
  },
  correctFeedback: {
    padding: '12px',
    backgroundColor: '#d4edda',
    border: '1px solid #c3e6cb',
    borderRadius: '8px',
    color: '#155724',
    fontSize: '16px',
    fontWeight: '500',
    marginBottom: '16px'
  },
  incorrectFeedback: {
    padding: '12px',
    backgroundColor: '#f8d7da',
    border: '1px solid #f5c6cb',
    borderRadius: '8px',
    color: '#721c24',
    fontSize: '16px',
    fontWeight: '500',
    marginBottom: '16px'
  },
  nextButton: {
    padding: '12px 24px',
    backgroundColor: '#ff4500',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    ':hover': {
      backgroundColor: '#e03d00'
    },
    ':focus': {
      outline: 'none',
      boxShadow: '0 0 0 3px rgba(255,69,0,0.3)'
    }
  }
};
