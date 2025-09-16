import { redditAPI } from './reddit.js';
import { Question } from '../shared/types/game.js';

// Simple in-memory cache with TTL
interface CacheEntry {
  data: Question[];
  expiry: number;
}

class QuestionCache {
  private cache: CacheEntry | null = null;
  private readonly TTL = 3 * 60 * 1000; // 3 minutes

  set(data: Question[]): void {
    this.cache = {
      data,
      expiry: Date.now() + this.TTL
    };
  }

  get(): Question[] | null {
    if (!this.cache || Date.now() > this.cache.expiry) {
      this.cache = null;
      return null;
    }
    return this.cache.data;
  }

  clear(): void {
    this.cache = null;
  }
}

const questionCache = new QuestionCache();

export async function getBatch(): Promise<Question[]> {
  try {
    // Try cache first
    const cached = questionCache.get();
    if (cached && cached.length > 0) {
      console.log('Serving cached questions');
      return cached;
    }

    console.log('Fetching fresh questions from Reddit API');
    
    // Fetch fresh data
    const questions = await redditAPI.fetchQuestions(10);
    
    if (questions.length === 0) {
      throw new Error('No questions could be fetched from Reddit');
    }

    // Cache the results
    questionCache.set(questions);
    
    console.log(`Successfully fetched ${questions.length} questions`);
    return questions;
  } catch (error) {
    console.error('Error in getBatch:', error);
    
    // Try to serve stale cache if available
    const stale = questionCache.get();
    if (stale && stale.length > 0) {
      console.log('Serving stale cached questions due to error');
      return stale;
    }
    
    // Last resort: return error-friendly fallback
    return [{
      id: 'fallback',
      snippet: 'Unable to load fresh content from Reddit. Please try refreshing.',
      image: {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgdmlld0JveD0iMCAwIDUxMiA1MTIiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIiBmaWxsPSIjZjBmMGYwIi8+Cjx0ZXh0IHg9IjI1NiIgeT0iMjU2IiBmb250LWZhbWlseT0ic3lzdGVtLXVpLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE4IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iMC4zZW0iPkNvbnRlbnQgVW5hdmFpbGFibGU8L3RleHQ+Cjwvc3ZnPg==',
        width: 512,
        height: 512,
        alt: 'Content unavailable'
      },
      correctSubreddit: 'pics',
      options: ['pics', 'funny', 'aww', 'gaming'],
      permalink: '/fallback',
      nsfw: false,
      spoiler: false
    }];
  }
}

export async function getQuestion(): Promise<Question | null> {
  try {
    const batch = await getBatch();
    // Since we check batch.length, we know batch[0] exists and is a Question
    return (batch && batch.length > 0) ? batch[0] as Question : null;
  } catch (error) {
    console.error('Error in getQuestion:', error);
    return null;
  }
}

// Health check endpoint
export async function healthCheck(): Promise<{ status: string; timestamp: number }> {
  return {
    status: 'ok',
    timestamp: Date.now()
  };
}
