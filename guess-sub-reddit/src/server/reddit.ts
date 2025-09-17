import { RedditPost, Question } from '../shared/types/game.js';

interface RedditResponse {
  data: {
    children: Array<{
      data: RedditPost;
    }>;
  };
}

class RedditAPI {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly userAgent: string;
  private readonly subredditPool: string[];

  constructor() {
    // Use environment variables if available, otherwise use hardcoded values for competition
    this.clientId = process.env.REDDIT_CLIENT_ID || 'xbQ-xa-ABP_wOkFLBGMAJg';
    this.clientSecret = process.env.REDDIT_CLIENT_SECRET || 'HBxLmCsl0JTWCnYP-3XT0sN8S8gdjA';
    this.userAgent = process.env.REDDIT_USER_AGENT || 'guess-subredit-game/1.0.0 (by u/LumpyArgument5797)';
    this.subredditPool = (process.env.SUBREDDIT_POOL || 'pics,aww,mildlyinteresting,food,space,art').split(',');

    // Validation still needed, but now it should always pass with the hardcoded values
    if (!this.clientId || !this.clientSecret || !this.userAgent) {
      throw new Error('Missing required Reddit API environment variables');
    }
  }

  private async ensureToken(): Promise<void> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return;
    }

    try {
      const auth = btoa(`${this.clientId}:${this.clientSecret}`);
      const response = await fetch('https://www.reddit.com/api/v1/access_token', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'User-Agent': this.userAgent,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
      });

      if (!response.ok) {
        throw new Error(`Token request failed: ${response.status}`);
      }

      const data = await response.json() as { access_token: string; expires_in: number };
      this.accessToken = data.access_token;
      this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // 1 minute buffer
    } catch (error) {
      console.error('Failed to get access token:', error);
      throw error;
    }
  }

  private async fetchSubredditPosts(subreddit: string, limit = 25): Promise<RedditPost[]> {
    await this.ensureToken();

    try {
      const url = `https://oauth.reddit.com/r/${subreddit}/hot?limit=${limit}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'User-Agent': this.userAgent
        }
      });

      if (response.status === 429) {
        // Rate limited
        const retryAfter = response.headers.get('retry-after');
        throw new Error(`Rate limited. Retry after: ${retryAfter || '60'} seconds`);
      }

      if (!response.ok) {
        throw new Error(`Subreddit fetch failed: ${response.status}`);
      }

      const data = await response.json() as RedditResponse;
      return data.data.children.map(child => child.data);
    } catch (error) {
      console.error(`Failed to fetch r/${subreddit}:`, error);
      return [];
    }
  }

  private selectBestImage(post: RedditPost): { url: string; width: number; height: number; alt: string } | null {
    // Check for preview images
    if (post.preview?.images?.[0]) {
      const image = post.preview.images[0];
      
      // Find best resolution (~512px target)
      let selectedRes = image.source;
      if (image.resolutions) {
        for (const res of image.resolutions) {
          if (res.width >= 512 && (!selectedRes || res.width < selectedRes.width)) {
            selectedRes = res;
          }
        }
      }

      return {
        url: selectedRes.url.replace(/&amp;/g, '&'),
        width: selectedRes.width,
        height: selectedRes.height,
        alt: post.title.slice(0, 120)
      };
    }

    // Fallback to thumbnail if available and decent size
    if (post.thumbnail && post.thumbnail !== 'self' && post.thumbnail !== 'default' && 
        post.thumbnail.startsWith('http')) {
      return {
        url: post.thumbnail,
        width: 140,
        height: 140,
        alt: post.title.slice(0, 120)
      };
    }

    return null;
  }

  private isPostSafe(post: RedditPost): boolean {
    return !post.over_18 && !post.spoiler && post.title.length > 0;
  }

  private createDistractors(correctSubreddit: string): string[] {
    const available = this.subredditPool.filter(sub => sub !== correctSubreddit);
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  public async fetchQuestions(count = 10): Promise<Question[]> {
    const questions: Question[] = [];
    const selectedSubreddits = [...this.subredditPool]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(8, this.subredditPool.length));

    for (const subreddit of selectedSubreddits) {
      if (questions.length >= count) break;

      try {
        const posts = await this.fetchSubredditPosts(subreddit);
        const validPosts = posts
          .filter(this.isPostSafe)
          .filter(post => this.selectBestImage(post) !== null)
          .slice(0, 3); // Take up to 3 posts per subreddit

        for (const post of validPosts) {
          if (questions.length >= count) break;

          const image = this.selectBestImage(post);
          if (!image) continue;

          const distractors = this.createDistractors(subreddit);
          const options = [subreddit, ...distractors].sort(() => Math.random() - 0.5);

          questions.push({
            id: post.id,
            snippet: post.title || post.selftext?.slice(0, 200) || '',
            image,
            correctSubreddit: subreddit,
            options,
            permalink: post.permalink,
            nsfw: post.over_18,
            spoiler: post.spoiler
          });
        }

        // Add delay between subreddit requests to respect rate limits
        if (selectedSubreddits.indexOf(subreddit) < selectedSubreddits.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (error) {
        console.error(`Failed to process r/${subreddit}:`, error);
        continue;
      }
    }

    return questions.slice(0, count);
  }
}

export const redditAPI = new RedditAPI();
