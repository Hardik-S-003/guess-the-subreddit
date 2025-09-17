import { createServer } from '@devvit/web/server';
import express from 'express';
import { redditAPI } from './reddit.js';
import { Question } from '../shared/types/game.js';

// Create Express app
const app = express();

// Add JSON middleware
app.use(express.json());

// Create the web server with Express
const server = createServer(app);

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

async function getBatch(): Promise<Question[]> {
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

async function getQuestion(): Promise<Question | null> {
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
async function healthCheck(): Promise<{ status: string; timestamp: number }> {
  return {
    status: 'ok',
    timestamp: Date.now()
  };
}

// Middleware to log all requests
app.use((req, _res, next) => {
  console.log(`🔍 [${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Set up API endpoints
app.get('/api/getBatch', async (_req, res) => {
  try {
    console.log('📝 /api/getBatch endpoint called');
    
    const questions = await getBatch();
    console.log(`📝 getBatch returned ${questions.length} questions`);
    
    res.json(questions);
    console.log('📝 Response sent successfully');
  } catch (error) {
    console.error('❌ API Error in getBatch endpoint:', error);
    res.status(500).json({ error: 'Failed to fetch questions', message: String(error) });
  }
});

app.get('/api/getQuestion', async (_req, res) => {
  try {
    console.log('📝 /api/getQuestion endpoint called');
    const question = await getQuestion();
    res.json(question);
  } catch (error) {
    console.error('❌ API Error in getQuestion endpoint:', error);
    res.status(500).json({ error: 'Failed to fetch question' });
  }
});

app.get('/api/health', async (_req, res) => {
  try {
    console.log('📝 /api/health endpoint called');
    const health = await healthCheck();
    console.log('📝 Health check returned:', health);
    res.json(health);
  } catch (error) {
    console.error('❌ API Error in health endpoint:', error);
    res.status(500).json({ error: 'Health check failed', message: String(error) });
  }
});

// Extra simple endpoint for testing basic connectivity
app.get('/api/ping', (_req, res) => {
  console.log('📝 /api/ping endpoint called');
  res.json({ pong: true, time: new Date().toISOString() });
});

// Add initialization logging
console.log('🚀 Server initializing');
console.log('📋 API routes registered:');
console.log('   - /api/getBatch (GET)');
console.log('   - /api/getQuestion (GET)');
console.log('   - /api/health (GET)');
console.log('   - /api/ping (GET)');

// Export the server for Devvit to use
export default server;