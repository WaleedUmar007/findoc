const API_BASE_URL = 'http://localhost:8000';

export interface WatchlistAsset {
  symbol: string;
  name: string;
  type: 'crypto' | 'stock';
}

export interface UserWatchlist {
  crypto: WatchlistAsset[];
  stocks: WatchlistAsset[];
  lastUpdated: string;
}

export interface WatchlistAnalysis {
  success: boolean;
  message: string;
  data: any;
  analyzed_assets: {
    crypto: string[];
    stocks: string[];
    total: number;
  };
  timestamp: string;
}

class WatchlistService {
  private storageKey = 'user_watchlist';
  private defaultWatchlist: UserWatchlist = {
    crypto: [],
    stocks: [],
    lastUpdated: new Date().toISOString()
  };

  /**
   * Get user's watchlist from localStorage
   */
  getUserWatchlist(): UserWatchlist {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading watchlist from localStorage:', error);
    }
    return this.defaultWatchlist;
  }

  /**
   * Save user's watchlist to localStorage
   */
  saveUserWatchlist(watchlist: UserWatchlist): void {
    try {
      watchlist.lastUpdated = new Date().toISOString();
      localStorage.setItem(this.storageKey, JSON.stringify(watchlist));
    } catch (error) {
      console.error('Error saving watchlist to localStorage:', error);
    }
  }

  /**
   * Add asset to watchlist
   */
  addAsset(asset: WatchlistAsset): UserWatchlist {
    const watchlist = this.getUserWatchlist();
    const targetList = asset.type === 'crypto' ? watchlist.crypto : watchlist.stocks;
    
    // Check if asset already exists
    if (!targetList.find(a => a.symbol.toLowerCase() === asset.symbol.toLowerCase())) {
      // Check limits (max 5 per type)
      if (targetList.length < 5) {
        targetList.push(asset);
        this.saveUserWatchlist(watchlist);
      } else {
        throw new Error(`Maximum 5 ${asset.type} assets allowed`);
      }
    } else {
      throw new Error(`${asset.symbol} is already in your ${asset.type} watchlist`);
    }
    
    return watchlist;
  }

  /**
   * Remove asset from watchlist
   */
  removeAsset(symbol: string, type: 'crypto' | 'stock'): UserWatchlist {
    const watchlist = this.getUserWatchlist();
    const targetList = type === 'crypto' ? watchlist.crypto : watchlist.stocks;
    
    const index = targetList.findIndex(a => a.symbol.toLowerCase() === symbol.toLowerCase());
    if (index !== -1) {
      targetList.splice(index, 1);
      this.saveUserWatchlist(watchlist);
    }
    
    return watchlist;
  }

  /**
   * Clear entire watchlist
   */
  clearWatchlist(): UserWatchlist {
    this.saveUserWatchlist(this.defaultWatchlist);
    return this.defaultWatchlist;
  }

  /**
   * Check if watchlist has minimum required assets (at least 1 crypto + 1 stock)
   */
  isWatchlistValid(watchlist?: UserWatchlist): boolean {
    const wl = watchlist || this.getUserWatchlist();
    return wl.crypto.length >= 1 && wl.stocks.length >= 1;
  }

  /**
   * Analyze user's custom watchlist
   */
  async analyzeWatchlist(watchlist?: UserWatchlist): Promise<WatchlistAnalysis> {
    try {
      const wl = watchlist || this.getUserWatchlist();
      
      if (!this.isWatchlistValid(wl)) {
        throw new Error('Please select at least 1 crypto and 1 stock for analysis');
      }

      const response = await fetch(`${API_BASE_URL}/market-insights/analyze-custom`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          crypto_symbols: wl.crypto.map(c => c.symbol),
          stock_symbols: wl.stocks.map(s => s.symbol)
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to analyze watchlist');
      }

      const result = await response.json();
      return result;
      
    } catch (error) {
      console.error('Error analyzing watchlist:', error);
      throw error;
    }
  }

  /**
   * Get popular assets for selection
   */
  getPopularAssets(): { crypto: WatchlistAsset[], stocks: WatchlistAsset[] } {
    return {
      crypto: [
        { symbol: 'BTC', name: 'Bitcoin', type: 'crypto' },
        { symbol: 'ETH', name: 'Ethereum', type: 'crypto' },
        { symbol: 'SOL', name: 'Solana', type: 'crypto' },
        { symbol: 'ADA', name: 'Cardano', type: 'crypto' },
        { symbol: 'AVAX', name: 'Avalanche', type: 'crypto' },
        { symbol: 'DOT', name: 'Polkadot', type: 'crypto' },
        { symbol: 'MATIC', name: 'Polygon', type: 'crypto' },
        { symbol: 'LINK', name: 'Chainlink', type: 'crypto' },
        { symbol: 'UNI', name: 'Uniswap', type: 'crypto' },
        { symbol: 'LTC', name: 'Litecoin', type: 'crypto' },
        { symbol: 'BCH', name: 'Bitcoin Cash', type: 'crypto' },
        { symbol: 'XRP', name: 'Ripple', type: 'crypto' },
      ],
      stocks: [
        { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock' },
        { symbol: 'MSFT', name: 'Microsoft Corporation', type: 'stock' },
        { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'stock' },
        { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'stock' },
        { symbol: 'NVDA', name: 'NVIDIA Corporation', type: 'stock' },
        { symbol: 'TSLA', name: 'Tesla, Inc.', type: 'stock' },
        { symbol: 'META', name: 'Meta Platforms Inc.', type: 'stock' },
        { symbol: 'NFLX', name: 'Netflix Inc.', type: 'stock' },
        { symbol: 'AMD', name: 'Advanced Micro Devices', type: 'stock' },
        { symbol: 'CRM', name: 'Salesforce Inc.', type: 'stock' },
        { symbol: 'PYPL', name: 'PayPal Holdings Inc.', type: 'stock' },
        { symbol: 'INTC', name: 'Intel Corporation', type: 'stock' },
        { symbol: 'ORCL', name: 'Oracle Corporation', type: 'stock' },
        { symbol: 'IBM', name: 'International Business Machines', type: 'stock' },
      ]
    };
  }

  /**
   * Search assets by symbol or name
   */
  searchAssets(query: string): { crypto: WatchlistAsset[], stocks: WatchlistAsset[] } {
    const popular = this.getPopularAssets();
    const searchTerm = query.toLowerCase();
    
    return {
      crypto: popular.crypto.filter(asset => 
        asset.symbol.toLowerCase().includes(searchTerm) || 
        asset.name.toLowerCase().includes(searchTerm)
      ),
      stocks: popular.stocks.filter(asset => 
        asset.symbol.toLowerCase().includes(searchTerm) || 
        asset.name.toLowerCase().includes(searchTerm)
      )
    };
  }
}

// Export singleton instance
export const watchlistService = new WatchlistService(); 