/**
 * Market Insights Service - Manages dynamic market analysis data
 * Fetches real-time market insights updated every 6 hours by the multi-agent system
 */

const API_BASE_URL = 'http://localhost:8000';

export interface MarketInsight {
  generated_at: string;
  market_sentiment: {
    overall: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    confidence: number;
    assets: AssetAnalysis[];
  };
  ai_recommendations: Recommendation[];
  key_metrics: {
    fear_greed_index: number;
    market_volatility: 'Low' | 'Medium' | 'High';
    trend_strength: 'Weak' | 'Neutral' | 'Strong';
  };
  market_analysis: string;
  top_movers: TopMover[];
  analysis_summary: {
    total_assets_analyzed: number;
    crypto_count: number;
    stock_count: number;
    bullish_count: number;
    bearish_count: number;
    neutral_count: number;
  };
  status?: string;
}

export interface AssetAnalysis {
  symbol: string;
  name: string;
  type: 'crypto' | 'stock';
  sentiment: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  current_price: number;
  price_change: number;
  recommendation: string;
  recommendation_confidence: number;
  key_factors: string[];
  analysis_summary: any;
}

export interface Recommendation {
  type: 'BUY SIGNAL' | 'SELL SIGNAL' | 'WATCH' | 'CAUTION' | 'HOLD';
  message: string;
  confidence: number;
  priority?: number;
  symbol?: string;
  asset_type?: 'crypto' | 'stock';
}

export interface TopMover {
  symbol: string;
  name: string;
  price_change: number;
  sentiment: 'bullish' | 'bearish' | 'neutral';
}

export interface InsightsStatus {
  has_cache: boolean;
  last_update: string | null;
  next_update: string | null;
  cache_duration_hours: number;
  cache_file_exists: boolean;
  popular_assets: string[];
}

class MarketInsightsService {
  private baseUrl = `${API_BASE_URL}/market-insights`;
  private cache: MarketInsight | null = null;
  private lastFetch: Date | null = null;
  private cacheDuration = 5 * 60 * 1000; // 5 minutes cache on frontend

  /**
   * Get current market insights
   */
  async getCurrentInsights(forceRefresh: boolean = false): Promise<MarketInsight> {
    try {
      // Check frontend cache first (unless forcing refresh)
      if (!forceRefresh && this.cache && this.lastFetch) {
        const now = new Date();
        const timeSinceLastFetch = now.getTime() - this.lastFetch.getTime();
        
        if (timeSinceLastFetch < this.cacheDuration) {
          console.log('Returning cached market insights');
          return this.cache;
        }
      }

      console.log('Fetching fresh market insights from backend...');
      
      const response = await fetch(`${this.baseUrl}/current?force_refresh=${forceRefresh}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch market insights: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        this.cache = result.data;
        this.lastFetch = new Date();
        console.log('Market insights fetched successfully');
        return result.data;
      } else {
        throw new Error('Invalid response format');
      }

    } catch (error) {
      console.error('Error fetching market insights:', error);
      
      // Return fallback data if we have cache
      if (this.cache) {
        console.log('Returning cached data due to error');
        return this.cache;
      }
      
      // Return fallback insights
      return this.getFallbackInsights();
    }
  }

  /**
   * Force refresh market insights
   */
  async refreshInsights(): Promise<MarketInsight> {
    try {
      console.log('Force refreshing market insights...');
      
      const response = await fetch(`${this.baseUrl}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to refresh market insights: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        this.cache = result.data;
        this.lastFetch = new Date();
        console.log('Market insights refreshed successfully');
        return result.data;
      } else {
        throw new Error('Invalid response format');
      }

    } catch (error) {
      console.error('Error refreshing market insights:', error);
      
      // Fallback to regular fetch
      return this.getCurrentInsights(false);
    }
  }

  /**
   * Get insights status and metadata
   */
  async getInsightsStatus(): Promise<InsightsStatus> {
    try {
      const response = await fetch(`${this.baseUrl}/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get insights status: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error('Invalid response format');
      }

    } catch (error) {
      console.error('Error getting insights status:', error);
      throw error;
    }
  }

  /**
   * Get list of analyzed assets
   */
  async getAnalyzedAssets(): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/assets`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get analyzed assets: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error('Invalid response format');
      }

    } catch (error) {
      console.error('Error getting analyzed assets:', error);
      throw error;
    }
  }

  /**
   * Check if market insights service is healthy
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return false;
      }

      const result = await response.json();
      return result.success && result.status === 'healthy';

    } catch (error) {
      console.error('Market insights health check failed:', error);
      return false;
    }
  }

  /**
   * Clear frontend cache
   */
  clearCache(): void {
    this.cache = null;
    this.lastFetch = null;
    console.log('Market insights cache cleared');
  }

  /**
   * Get fallback insights when service is unavailable
   */
  private getFallbackInsights(): MarketInsight {
    return {
      generated_at: new Date().toISOString(),
      market_sentiment: {
        overall: 'NEUTRAL',
        confidence: 50.0,
        assets: []
      },
      ai_recommendations: [
        { type: 'WATCH', message: 'Market analysis in progress', confidence: 50 },
        { type: 'HOLD', message: 'Maintain current positions', confidence: 50 },
        { type: 'WATCH', message: 'Monitor key support levels', confidence: 50 }
      ],
      key_metrics: {
        fear_greed_index: 50,
        market_volatility: 'Medium',
        trend_strength: 'Neutral'
      },
      market_analysis: 'Market insights are currently being updated. Our AI agents are processing real-time data from multiple sources to provide you with the most accurate analysis. Please check back in a few minutes for fresh insights.',
      top_movers: [],
      analysis_summary: {
        total_assets_analyzed: 0,
        crypto_count: 0,
        stock_count: 0,
        bullish_count: 0,
        bearish_count: 0,
        neutral_count: 0
      },
      status: 'fallback'
    };
  }

  /**
   * Format time since last update
   */
  getTimeSinceUpdate(lastUpdate: string): string {
    try {
      const updateTime = new Date(lastUpdate);
      const now = new Date();
      const diffMs = now.getTime() - updateTime.getTime();
      
      const minutes = Math.floor(diffMs / (1000 * 60));
      const hours = Math.floor(minutes / 60);
      const days = Math.floor(hours / 24);
      
      if (days > 0) {
        return `${days} day${days > 1 ? 's' : ''} ago`;
      } else if (hours > 0) {
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
      } else if (minutes > 0) {
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
      } else {
        return 'Just now';
      }
    } catch (error) {
      return 'Unknown';
    }
  }

  /**
   * Get color for sentiment
   */
  getSentimentColor(sentiment: string): string {
    switch (sentiment.toLowerCase()) {
      case 'bullish':
        return 'text-green-400';
      case 'bearish':
        return 'text-red-400';
      default:
        return 'text-yellow-400';
    }
  }

  /**
   * Get color for recommendation type
   */
  getRecommendationColor(type: string): string {
    switch (type) {
      case 'BUY SIGNAL':
        return 'text-green-400';
      case 'SELL SIGNAL':
        return 'text-red-400';
      case 'WATCH':
        return 'text-yellow-400';
      case 'CAUTION':
        return 'text-orange-400';
      case 'HOLD':
        return 'text-blue-400';
      default:
        return 'text-gray-400';
    }
  }

  /**
   * Parse markdown text for display
   */
  parseMarkdown(text: string): string {
    if (!text) return text;
    
    // Convert **text** to <strong>text</strong>
    let parsed = text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold">$1</strong>');
    
    // Convert *text* to <em>text</em>
    parsed = parsed.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
    
    // Convert `code` to <code>code</code>
    parsed = parsed.replace(/`(.*?)`/g, '<code class="bg-gray-700 px-1 rounded text-cyan-300">$1</code>');
    
    return parsed;
  }
}

// Export singleton instance
export const marketInsightsService = new MarketInsightsService(); 