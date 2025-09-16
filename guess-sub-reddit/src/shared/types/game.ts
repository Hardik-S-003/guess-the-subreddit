export interface Question {
  id: string;
  snippet: string;
  image: {
    url: string;
    width: number;
    height: number;
    alt: string;
  };
  correctSubreddit: string;
  options: string[];
  permalink: string;
  nsfw: boolean;
  spoiler: boolean;
}

export interface GameState {
  currentQuestion: Question | null;
  score: number;
  streak: number;
  questionsRemaining: Question[];
  gameState: 'loading' | 'playing' | 'answered';
  isCorrect: boolean | null;
}

export interface RedditPost {
  id: string;
  title: string;
  selftext: string;
  subreddit: string;
  permalink: string;
  url: string;
  over_18: boolean;
  spoiler: boolean;
  preview?: {
    images: Array<{
      source: {
        url: string;
        width: number;
        height: number;
      };
      resolutions: Array<{
        url: string;
        width: number;
        height: number;
      }>;
    }>;
  };
  thumbnail?: string;
}
