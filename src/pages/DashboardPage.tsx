import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import ChatbotButton from '../components/ChatbotButton';
import WatchlistManager from '../components/WatchlistManager';
import EnhancedPriceChart from '../components/EnhancedPriceChart';
import EnhancedOrderBook from '../components/EnhancedOrderBook';
import { cryptoService } from '../services/cryptoService';
import { marketInsightsService, type MarketInsight } from '../services/marketInsightsService';
import { watchlistService, type UserWatchlist } from '../services/watchlistService';

interface CryptoData {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  high24h: number;
  low24h: number;
  circulating_supply: number;
  sparkline: number[];
}

interface CoinDetailData {
  coin: CryptoData;
  priceHistory: Array<{ time: string; price: number; volume: number }>;
  orderBook: {
    bids: Array<{ price: number; amount: number }>;
    asks: Array<{ price: number; amount: number }>;
  };
}

const DashboardPage: React.FC = () => {
  const [cryptoData, setCryptoData] = useState<CryptoData[]>([]);
  const [selectedCoin, setSelectedCoin] = useState<CryptoData | null>(null);
  const [coinDetail, setCoinDetail] = useState<CoinDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<CryptoData[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingCoinId, setLoadingCoinId] = useState<string | null>(null);

  const [topCardData, setTopCardData] = useState({
    totalMarketCap: 0,
    btcDominance: 0,
    activeCoins: 0,
    portfolioValue: 24567
  });

  // Market insights state
  const [marketInsights, setMarketInsights] = useState<MarketInsight | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [lastInsightsUpdate, setLastInsightsUpdate] = useState<string | null>(null);

  // Watchlist state
  const [watchlistInsights, setWatchlistInsights] = useState<any>(null);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);
  const [showWatchlistManager, setShowWatchlistManager] = useState(false);
  const [userWatchlist, setUserWatchlist] = useState<UserWatchlist>(watchlistService.getUserWatchlist());
  const [analysisMode, setAnalysisMode] = useState<'market' | 'watchlist'>('market');

  // Fetch initial crypto data and market insights
  useEffect(() => {
    fetchTopCryptos();
    fetchMarketInsights();
  }, []);

  // Set up periodic refresh for market insights (every 6 hours)
  useEffect(() => {
    const REFRESH_INTERVAL = 6 * 60 * 60 * 1000; // 6 hours in milliseconds
    
    const interval = setInterval(() => {
      console.log('Auto-refreshing market insights...');
      fetchMarketInsights();
    }, REFRESH_INTERVAL);

    // Cleanup interval on component unmount
    return () => clearInterval(interval);
  }, []);

  const fetchTopCryptos = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Get top cryptocurrencies by market cap
      const marketData = await cryptoService.getCryptoMarkets(10, 1);
      
             // Convert to dashboard format
      const formattedData = marketData.map(crypto => ({
        id: crypto.id,
        name: crypto.name,
        symbol: crypto.symbol.toUpperCase(),
        price: crypto.current_price,
        change24h: crypto.price_change_percentage_24h,
        marketCap: crypto.market_cap,
        volume24h: crypto.volume_24h,
        rank: crypto.market_cap_rank,
        high24h: crypto.ath, // Using ATH as proxy for high24h
        low24h: crypto.atl, // Using ATL as proxy for low24h
        circulating_supply: crypto.circulating_supply,
        sparkline: [] // Would need separate API call for sparkline data
      }));

      setCryptoData(formattedData);
      
      // Update top cards with real market data
      const totalMarketCap = formattedData.reduce((sum, crypto) => sum + crypto.marketCap, 0);
      const btcData = formattedData.find(crypto => crypto.symbol === 'BTC');
      const btcDominance = btcData ? (btcData.marketCap / totalMarketCap) * 100 : 0;
      
      setTopCardData({
        totalMarketCap,
        btcDominance,
        activeCoins: formattedData.length,
        portfolioValue: 24567 // Keep this as mock for now
      });
      
    } catch (err) {
      console.error('Error fetching crypto data:', err);
      setError('Failed to fetch cryptocurrency data. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch market insights
  const fetchMarketInsights = async () => {
    try {
      setInsightsLoading(true);
      setInsightsError(null);
      
      const insights = await marketInsightsService.getCurrentInsights();
      setMarketInsights(insights);
      setLastInsightsUpdate(insights.generated_at);
      
      console.log('Market insights loaded:', insights);
    } catch (err) {
      console.error('Error fetching market insights:', err);
      setInsightsError('Failed to fetch market insights');
      // Set fallback insights
      const fallbackInsights = await marketInsightsService.getCurrentInsights();
      setMarketInsights(fallbackInsights);
    } finally {
      setInsightsLoading(false);
    }
  };

  // Refresh market insights manually
  const refreshMarketInsights = async () => {
    try {
      setInsightsLoading(true);
      const insights = await marketInsightsService.refreshInsights();
      setMarketInsights(insights);
      setLastInsightsUpdate(insights.generated_at);
      setInsightsError(null);
    } catch (err) {
      console.error('Error refreshing market insights:', err);
      setInsightsError('Failed to refresh market insights');
    } finally {
      setInsightsLoading(false);
    }
  };

  // Analyze user's watchlist
  const analyzeWatchlist = async () => {
    try {
      setWatchlistLoading(true);
      setWatchlistError(null);
      
      console.log('Starting watchlist analysis for:', userWatchlist);
      
      if (!watchlistService.isWatchlistValid(userWatchlist)) {
        throw new Error('Please add at least 1 crypto and 1 stock to your watchlist');
      }
      
      const analysis = await watchlistService.analyzeWatchlist(userWatchlist);
      console.log('Watchlist analysis response:', analysis);
      
      if (analysis.success && analysis.data) {
        setWatchlistInsights(analysis.data);
        console.log('Watchlist insights set:', analysis.data);
      } else {
        throw new Error(analysis.message || 'Analysis failed');
      }
      
    } catch (err) {
      console.error('Error analyzing watchlist:', err);
      setWatchlistError(err instanceof Error ? err.message : 'Failed to analyze watchlist');
      setWatchlistInsights(null);
    } finally {
      setWatchlistLoading(false);
    }
  };

  // Handle watchlist changes
  const handleWatchlistChange = (newWatchlist: UserWatchlist) => {
    setUserWatchlist(newWatchlist);
    // Clear existing analysis when watchlist changes
    setWatchlistInsights(null);
  };

  // Toggle analysis mode
  const toggleAnalysisMode = (mode: 'market' | 'watchlist') => {
    console.log('Switching to mode:', mode);
    console.log('Current watchlist:', userWatchlist);
    console.log('Watchlist valid?', watchlistService.isWatchlistValid(userWatchlist));
    
    setAnalysisMode(mode);
    
    if (mode === 'watchlist') {
      if (watchlistService.isWatchlistValid(userWatchlist)) {
        if (!watchlistInsights) {
          console.log('Running watchlist analysis...');
          analyzeWatchlist();
        } else {
          console.log('Watchlist insights already available');
        }
      } else {
        console.log('Watchlist not valid - need at least 1 crypto and 1 stock');
      }
    }
  };

  const handleSearch = async (term: string) => {
    setSearchTerm(term);
    
    if (term.trim() === '') {
      setSearchResults([]);
      return;
    }
    
    try {
      setIsSearching(true);
      setError(null);
      
      // Search for cryptocurrencies
      const results = await cryptoService.searchCrypto(term, 10);
      
      // Fetch full data for each search result
      const enrichedResults = await Promise.all(
        results.map(async (result) => {
          try {
            const fullData = await cryptoService.getCryptoInfo(result.id);
            return {
              id: result.id,
              name: result.name,
              symbol: result.symbol.toUpperCase(),
              price: fullData.current_price,
              change24h: fullData.price_change_percentage_24h,
              marketCap: fullData.market_cap,
              volume24h: fullData.volume_24h,
              rank: fullData.market_cap_rank || 0,
              high24h: fullData.ath,
              low24h: fullData.atl,
              circulating_supply: fullData.circulating_supply,
              sparkline: []
            };
          } catch (error) {
            console.error(`Error fetching data for ${result.id}:`, error);
            // Return basic data if full data fetch fails
            return {
              id: result.id,
              name: result.name,
              symbol: result.symbol.toUpperCase(),
              price: 0,
              change24h: 0,
              marketCap: 0,
              volume24h: 0,
              rank: result.market_cap_rank || 0,
              high24h: 0,
              low24h: 0,
              circulating_supply: 0,
              sparkline: []
            };
          }
        })
      );
      
      setSearchResults(enrichedResults);
      
    } catch (err) {
      console.error('Search error:', err);
      setError('Search failed. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const formatPrice = (price: number): string => {
    if (price < 1) {
      return `$${price.toFixed(4)}`;
    }
    return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatMarketCap = (marketCap: number): string => {
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    }
    if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    }
    return `$${(marketCap / 1e6).toFixed(2)}M`;
  };

  const handleWatchCoin = async (crypto: CryptoData) => {
    try {
      setLoadingCoinId(crypto.id);
      
      // If this is a search result without price data, fetch full data first
      if (crypto.price === 0) {
        const fullData = await cryptoService.getCryptoInfo(crypto.id);
        const enrichedCrypto = {
          ...crypto,
          price: fullData.current_price,
          change24h: fullData.price_change_percentage_24h,
          marketCap: fullData.market_cap,
          volume24h: fullData.volume_24h,
          rank: fullData.market_cap_rank,
          high24h: fullData.ath,
          low24h: fullData.atl,
          circulating_supply: fullData.circulating_supply
        };
        
        // Update the search results with the enriched data
        setSearchResults(prev => 
          prev.map(item => item.id === crypto.id ? enrichedCrypto : item)
        );
        
        crypto = enrichedCrypto;
      }
      
      setSelectedCoin(crypto);
      
      // Get detailed historical data for the selected coin
      const historicalData = await cryptoService.getCryptoHistoricalData(crypto.id, '7d');
      
      // Update top cards with selected coin data
      setTopCardData(prev => ({
        ...prev,
        portfolioValue: crypto.price * 10 // Simulate 10 coins owned
      }));

      // Generate mock detailed data (would need more API calls for real data)
      const mockPriceHistory = Array.from({ length: 24 }, (_, i) => ({
        time: `${i}:00`,
        price: crypto.price + (Math.random() - 0.5) * crypto.price * 0.1,
        volume: crypto.volume24h / 24 + (Math.random() - 0.5) * (crypto.volume24h / 24) * 0.3
      }));

      const mockOrderBook = {
        bids: Array.from({ length: 10 }, (_, i) => ({
          price: crypto.price - (i + 1) * (crypto.price * 0.001),
          amount: Math.random() * 100
        })),
        asks: Array.from({ length: 10 }, (_, i) => ({
          price: crypto.price + (i + 1) * (crypto.price * 0.001),
          amount: Math.random() * 100
        }))
      };

      setCoinDetail({
        coin: crypto,
        priceHistory: mockPriceHistory,
        orderBook: mockOrderBook
      });
      
    } catch (err) {
      console.error('Error getting coin details:', err);
      setError('Failed to load coin details. Please try again.');
    } finally {
      setLoadingCoinId(null);
    }
  };

  // Get the data to display (search results or default crypto data)
  const displayData = searchTerm.trim() !== '' ? searchResults : cryptoData;
  const isLoadingData = searchTerm.trim() !== '' ? isSearching : isLoading;

  // Create enhanced context for the chatbot with detailed asset information
  const getChatbotContext = () => {
    const baseContext = {
      page: 'dashboard',
      marketData: {
        totalMarketCap: topCardData.totalMarketCap,
        btcDominance: topCardData.btcDominance,
        activeCoins: topCardData.activeCoins,
        portfolioValue: topCardData.portfolioValue
      },
      topCryptos: displayData.map(crypto => ({
        symbol: crypto.symbol,
        name: crypto.name,
        price: crypto.price,
        change24h: crypto.change24h,
        marketCap: crypto.marketCap
      }))
    };

    // Enhanced context when a coin is selected
    if (selectedCoin && coinDetail) {
      return {
        ...baseContext,
        selectedAsset: {
          symbol: selectedCoin.symbol,
          name: selectedCoin.name,
          price: selectedCoin.price,
          change24h: selectedCoin.change24h,
          marketCap: selectedCoin.marketCap,
          volume24h: selectedCoin.volume24h,
          rank: selectedCoin.rank,
          high24h: selectedCoin.high24h,
          low24h: selectedCoin.low24h,
          circulatingSupply: selectedCoin.circulating_supply,
          // Technical data for educational questions
          orderBook: {
            topBids: coinDetail.orderBook.bids.slice(0, 3),
            topAsks: coinDetail.orderBook.asks.slice(0, 3),
            spread: coinDetail.orderBook.asks[0]?.price - coinDetail.orderBook.bids[0]?.price || 0
          },
          priceHistory: coinDetail.priceHistory,
          // Educational context
          educationalContext: {
            assetType: 'cryptocurrency',
            canExplain: [
              'order book', 'bid/ask spread', 'market cap', 'volume', 
              'price movements', 'technical analysis', 'market trends',
              'liquidity', 'volatility', 'trading concepts'
            ]
          }
        },
        // Flag to indicate detailed analysis mode
        detailedAnalysisMode: true
      };
    }

    return {
      ...baseContext,
      selectedAsset: null,
      detailedAnalysisMode: false
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-black">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-md border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-cyan-400">CryptoAI</h1>
            </Link>

            {/* Navigation */}
            <nav className="flex items-center space-x-8">
              <a href="#" className="text-white hover:text-cyan-400 transition-colors">Dashboard</a>
              <Link to="/ai-insights" className="text-gray-400 hover:text-cyan-400 transition-colors">AI Insights</Link>
              <Link to="/market-deep-research" className="text-gray-400 hover:text-cyan-400 transition-colors">Market Deep Research</Link>
              <Link to="/research-chat" className="text-gray-400 hover:text-cyan-400 transition-colors">Research Chat</Link>
            </nav>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-white">Welcome back,</p>
                <p className="text-sm text-cyan-400 font-medium">Trader</p>
              </div>
              
              {/* Settings Button */}
              <Link 
                to="/settings"
                className="p-2 text-gray-400 hover:text-cyan-400 hover:bg-gray-700 rounded-lg transition-all duration-200"
                title="Settings"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Link>

              {/* Logout Button */}
              <Link 
                to="/"
                onClick={() => {
                  // Add logout logic here (clear local storage, etc.)
                  localStorage.clear();
                }}
                className="flex items-center space-x-2 px-3 py-2 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-lg transition-all duration-200"
                title="Logout"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="text-sm font-medium">Logout</span>
              </Link>
              
              <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">T</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-2">Welcome to Your Dashboard</h1>
          <p className="text-gray-300 text-lg font-medium">
            {selectedCoin ? `Monitoring ${selectedCoin.name} (${selectedCoin.symbol})` : 'Monitor cryptocurrency markets and manage your portfolio'}
          </p>
        </motion.div>

        {/* Market Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">
                  {selectedCoin ? `${selectedCoin.symbol} Market Cap` : 'Total Market Cap'}
                </p>
                <p className="text-2xl font-bold text-white">{formatMarketCap(topCardData.totalMarketCap)}</p>
              </div>
              <div className="text-sm font-medium text-green-400">+2.34%</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">
                  {selectedCoin ? `${selectedCoin.symbol} Dominance` : 'Bitcoin Dominance'}
                </p>
                <p className="text-2xl font-bold text-white">{topCardData.btcDominance.toFixed(1)}%</p>
              </div>
              <div className="text-orange-400 text-2xl">₿</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">
                  {selectedCoin ? `${selectedCoin.symbol} Rank` : 'Active Coins'}
                </p>
                <p className="text-2xl font-bold text-white">
                  {selectedCoin ? `#${selectedCoin.rank}` : topCardData.activeCoins.toLocaleString()}
                </p>
              </div>
              <div className="text-cyan-400 text-2xl">📊</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">
                  {selectedCoin ? `${selectedCoin.symbol} Holdings` : 'Portfolio Value'}
                </p>
                <p className="text-2xl font-bold text-white">
                  {selectedCoin ? formatPrice(topCardData.portfolioValue) : `$${topCardData.portfolioValue.toLocaleString()}`}
                </p>
              </div>
              <div className="text-sm font-medium text-green-400">+5.29%</div>
            </div>
          </motion.div>
        </div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mb-8"
        >
          <div className="relative max-w-md">
            <input
              type="text"
              placeholder="Search cryptocurrencies..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-gray-800/50 border border-gray-600 rounded-lg px-4 py-3 pl-12 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
            />
            <svg className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          
          {/* Error Display */}
          {error && (
            <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}
        </motion.div>

        {/* Cryptocurrency Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-800/50 backdrop-blur-md rounded-xl border border-gray-700 overflow-hidden mb-8"
        >
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-bold text-white">
              {searchTerm ? `Search Results for "${searchTerm}"` : 'Top Cryptocurrencies'}
            </h2>
          </div>

          {isLoadingData ? (
            <div className="p-12 text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mb-4"></div>
              <p className="text-gray-400">Loading market data...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-700/50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Rank
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      24h Change
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Market Cap
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Volume (24h)
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {displayData.map((crypto, index) => (
                    <React.Fragment key={crypto.id}>
                      <motion.tr
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: index * 0.1 }}
                        className={`hover:bg-gray-700/50 transition-colors ${selectedCoin?.id === crypto.id ? 'bg-cyan-500/10 border-l-4 border-cyan-500' : ''}`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                          #{crypto.rank}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                              <span className="text-white font-bold text-xs">
                                {crypto.symbol.slice(0, 2)}
                              </span>
                            </div>
                            <div>
                              <div className="text-sm font-medium text-white">{crypto.name}</div>
                              <div className="text-lg font-bold text-cyan-400">{crypto.symbol}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                          {crypto.price > 0 ? formatPrice(crypto.price) : 'Click to load'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {crypto.change24h !== 0 ? (
                            <span className={`text-sm font-medium ${crypto.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                          {crypto.marketCap > 0 ? formatMarketCap(crypto.marketCap) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                          {crypto.volume24h > 0 ? formatMarketCap(crypto.volume24h) : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button 
                            onClick={() => handleWatchCoin(crypto)}
                            disabled={loadingCoinId === crypto.id}
                            className={`px-4 py-2 rounded text-xs transition-colors ${
                              selectedCoin?.id === crypto.id 
                                ? 'bg-cyan-500 text-white' 
                                : loadingCoinId === crypto.id
                                ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                : 'bg-gray-600 hover:bg-gray-500 text-white'
                            }`}
                          >
                            {loadingCoinId === crypto.id ? 'Loading...' : 
                             selectedCoin?.id === crypto.id ? 'Watching' : 'Watch'}
                          </button>
                        </td>
                      </motion.tr>
                      
                      {/* Inline Coin Detail View */}
                      <AnimatePresence>
                        {coinDetail && selectedCoin?.id === crypto.id && (
                          <motion.tr
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="bg-gray-900/50"
                          >
                            <td colSpan={7} className="px-0 py-0">
                              <motion.div
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 backdrop-blur-md border-l-4 border-cyan-500"
                              >
                                <div className="p-6">
                                  {/* Header */}
                                  <div className="flex justify-between items-center mb-6">
                                    <div>
                                      <h2 className="text-2xl font-bold text-white">{coinDetail.coin.name} ({coinDetail.coin.symbol})</h2>
                                      <p className="text-gray-300 font-medium">Real-time market data and analysis</p>
                                    </div>
                                    <button 
                                      onClick={() => {setCoinDetail(null); setSelectedCoin(null);}}
                                      className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-700 rounded-lg"
                                    >
                                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                    {/* Enhanced Price Chart */}
                                    <div className="lg:col-span-2">
                                      <EnhancedPriceChart
                                        data={coinDetail.priceHistory}
                                        currentPrice={coinDetail.coin.price}
                                        change24h={coinDetail.coin.change24h}
                                        high24h={coinDetail.coin.high24h}
                                        low24h={coinDetail.coin.low24h}
                                        symbol={coinDetail.coin.symbol}
                                      />
                                    </div>

                                    {/* Enhanced Order Book */}
                                    <div>
                                      <EnhancedOrderBook
                                        orderBook={coinDetail.orderBook}
                                        currentPrice={coinDetail.coin.price}
                                        symbol={coinDetail.coin.symbol}
                                      />
                                    </div>
                                  </div>

                                  {/* Trading Stats */}
                                  <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="bg-gray-800/50 rounded-lg p-4">
                                      <p className="text-gray-400 text-sm font-medium">Market Cap</p>
                                      <p className="text-white font-semibold text-lg">{formatMarketCap(coinDetail.coin.marketCap)}</p>
                                    </div>
                                    <div className="bg-gray-800/50 rounded-lg p-4">
                                      <p className="text-gray-400 text-sm font-medium">Volume (24h)</p>
                                      <p className="text-white font-semibold text-lg">{formatMarketCap(coinDetail.coin.volume24h)}</p>
                                    </div>
                                    <div className="bg-gray-800/50 rounded-lg p-4">
                                      <p className="text-gray-400 text-sm font-medium">Circulating Supply</p>
                                      <p className="text-white font-semibold text-lg">{coinDetail.coin.circulating_supply.toLocaleString()}</p>
                                    </div>
                                    <div className="bg-gray-800/50 rounded-lg p-4">
                                      <p className="text-gray-400 text-sm font-medium">Rank</p>
                                      <p className="text-white font-semibold text-lg">#{coinDetail.coin.rank}</p>
                                    </div>
                                  </div>

                                  {/* Educational Helper */}
                                  <div className="mt-6 bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4">
                                    <div className="flex items-center space-x-2 mb-2">
                                      <div className="w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center">
                                        <span className="text-white text-xs">💬</span>
                                      </div>
                                      <h4 className="text-cyan-400 font-medium">Ask the AI Assistant</h4>
                                    </div>
                                    <p className="text-gray-300 text-sm">
                                      Have questions about <strong>{coinDetail.coin.name}</strong>? Ask our AI assistant about order books, 
                                      price movements, technical analysis, or any trading concepts. The chatbot has detailed context 
                                      about this asset to help you understand the market data.
                                    </p>
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </motion.tr>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>



        {/* Enhanced AI Insights */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 backdrop-blur-md rounded-xl p-6 border border-cyan-500/30"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">AI</span>
              </div>
              <h2 className="text-xl font-bold text-white">
                {analysisMode === 'market' ? 'Market Insights & Analysis' : 'My Watchlist Analysis'}
              </h2>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Analysis Mode Toggle */}
              <div className="flex bg-gray-800 rounded-lg p-1">
                <button
                  onClick={() => toggleAnalysisMode('market')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    analysisMode === 'market'
                      ? 'bg-cyan-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Market Overview
                </button>
                <button
                  onClick={() => toggleAnalysisMode('watchlist')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    analysisMode === 'watchlist'
                      ? 'bg-cyan-600 text-white'
                      : !watchlistService.isWatchlistValid(userWatchlist)
                      ? 'text-orange-400 hover:text-orange-300'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title={!watchlistService.isWatchlistValid(userWatchlist) ? 'Click to see your watchlist (analysis requires at least 1 crypto + 1 stock)' : 'Analyze your personal watchlist'}
                >
                  My Watchlist
                  {!watchlistService.isWatchlistValid(userWatchlist) && (
                    <span className="ml-1 text-xs">⚠️</span>
                  )}
                </button>
              </div>

              {/* Manage Watchlist Button */}
              <button
                onClick={() => setShowWatchlistManager(true)}
                className="text-cyan-400 hover:text-cyan-300 text-sm px-3 py-1 border border-cyan-500/30 rounded transition-colors"
                title="Manage your personal watchlist"
              >
                ⚙️ Manage
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Market Sentiment */}
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-cyan-400 font-medium mb-3">
                {analysisMode === 'market' ? 'Market Sentiment' : 'Watchlist Sentiment'}
              </h3>
              {(analysisMode === 'market' ? insightsLoading : watchlistLoading) ? (
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-gray-500 rounded-full animate-pulse"></div>
                    <div className="w-32 h-4 bg-gray-700 animate-pulse rounded"></div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-gray-500 rounded-full animate-pulse"></div>
                    <div className="w-40 h-4 bg-gray-700 animate-pulse rounded"></div>
                  </div>
                </div>
              ) : (analysisMode === 'market' ? marketInsights : watchlistInsights) ? (
                <div className="space-y-3">
                  {(() => {
                    const insights = analysisMode === 'market' ? marketInsights : watchlistInsights;
                    
                    // Check if insights has the expected structure
                    if (!insights?.market_sentiment) {
                      return (
                        <div className="text-center py-4">
                          <p className="text-gray-400 text-sm">Analysis data is incomplete</p>
                          {analysisMode === 'watchlist' && (
                            <button
                              onClick={analyzeWatchlist}
                              className="mt-2 text-cyan-400 hover:text-cyan-300 text-sm underline"
                            >
                              Retry Analysis
                            </button>
                          )}
                        </div>
                      );
                    }
                    
                    return (
                      <>
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full animate-pulse ${
                            insights.market_sentiment.overall === 'BULLISH' ? 'bg-green-400' :
                            insights.market_sentiment.overall === 'BEARISH' ? 'bg-red-400' : 'bg-yellow-400'
                          }`}></div>
                          <div>
                            <span className={`text-sm font-bold ${marketInsightsService.getSentimentColor(insights.market_sentiment.overall)}`}>
                              {insights.market_sentiment.overall}
                            </span>
                            <p className="text-gray-200 text-sm font-medium leading-relaxed">
                              {analysisMode === 'market' ? 'Overall market sentiment' : 'Your watchlist sentiment'} ({insights.market_sentiment.confidence?.toFixed(1) || 0}% confidence)
                            </p>
                          </div>
                        </div>
                        {insights.market_sentiment.assets?.slice(0, 2).map((asset: any) => (
                          <div key={asset.symbol} className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full animate-pulse ${
                              asset.sentiment === 'bullish' ? 'bg-green-400' :
                              asset.sentiment === 'bearish' ? 'bg-red-400' : 'bg-yellow-400'
                            }`}></div>
                            <div>
                              <span className={`text-sm font-bold ${marketInsightsService.getSentimentColor(asset.sentiment)}`}>
                                {asset.sentiment.toUpperCase()}
                              </span>
                              <p className="text-gray-200 text-sm font-medium leading-relaxed">
                                {asset.symbol} {asset.sentiment} trend ({asset.confidence.toFixed(0)}% confidence)
                              </p>
                            </div>
                          </div>
                        ))}
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-gray-400 text-sm">
                  {analysisMode === 'market' ? 'Market sentiment data unavailable' : 
                   !watchlistService.isWatchlistValid(userWatchlist) ? (
                     <div>
                       <p>Add assets to your watchlist to see sentiment</p>
                       <p className="text-xs mt-1">
                         Current: {userWatchlist.crypto.length} crypto(s), {userWatchlist.stocks.length} stock(s)
                       </p>
                     </div>
                   ) :
                   watchlistError ? (
                     <div>
                       <p>{watchlistError}</p>
                       <button
                         onClick={analyzeWatchlist}
                         className="mt-1 text-cyan-400 hover:text-cyan-300 text-xs underline"
                       >
                         Retry Analysis
                       </button>
                     </div>
                   ) : (
                     <div>
                       <p>Watchlist analysis unavailable</p>
                       <button
                         onClick={analyzeWatchlist}
                         className="mt-1 text-cyan-400 hover:text-cyan-300 text-xs underline"
                       >
                         Run Analysis
                       </button>
                     </div>
                   )}
                </div>
              )}
            </div>

                          {/* Watchlist Assets Display (when in watchlist mode) */}
            {analysisMode === 'watchlist' && (
              <div className="bg-gray-800/50 rounded-lg p-4">
                <h3 className="text-cyan-400 font-medium mb-3">Your Watchlist</h3>
                <div className="space-y-2">
                  {userWatchlist.crypto.length > 0 ? (
                    <div>
                      <p className="text-gray-300 text-xs font-medium mb-1">Crypto ({userWatchlist.crypto.length})</p>
                      <div className="flex flex-wrap gap-1">
                        {userWatchlist.crypto.map((asset) => (
                          <span key={asset.symbol} className="text-xs bg-blue-600/20 text-blue-300 px-2 py-1 rounded">
                            {asset.symbol}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-300 text-xs font-medium mb-1">Crypto (0)</p>
                      <p className="text-gray-500 text-xs">No crypto assets added</p>
                    </div>
                  )}
                  
                  {userWatchlist.stocks.length > 0 ? (
                    <div>
                      <p className="text-gray-300 text-xs font-medium mb-1">Stocks ({userWatchlist.stocks.length})</p>
                      <div className="flex flex-wrap gap-1">
                        {userWatchlist.stocks.map((asset) => (
                          <span key={asset.symbol} className="text-xs bg-green-600/20 text-green-300 px-2 py-1 rounded">
                            {asset.symbol}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-gray-300 text-xs font-medium mb-1">Stocks (0)</p>
                      <p className="text-gray-500 text-xs">No stock assets added</p>
                    </div>
                  )}
                  
                  {!watchlistService.isWatchlistValid(userWatchlist) && (
                    <div className="mt-3 p-2 bg-orange-600/10 border border-orange-500/30 rounded">
                      <p className="text-orange-300 text-xs">
                        ⚠️ Add at least 1 crypto and 1 stock to enable analysis
                      </p>
                      <button
                        onClick={() => setShowWatchlistManager(true)}
                        className="mt-1 text-orange-400 hover:text-orange-300 text-xs underline"
                      >
                        Add Assets
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI Recommendations */}
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-cyan-400 font-medium mb-3">AI Recommendations</h3>
              {insightsLoading ? (
                <div className="space-y-3">
                  <div className="w-full h-4 bg-gray-700 animate-pulse rounded"></div>
                  <div className="w-full h-4 bg-gray-700 animate-pulse rounded"></div>
                  <div className="w-full h-4 bg-gray-700 animate-pulse rounded"></div>
                </div>
              ) : marketInsights ? (
                <div className="space-y-3">
                  {marketInsights.ai_recommendations.slice(0, 5).map((rec, index) => (
                    <div key={index} className="text-sm text-gray-200 font-medium leading-relaxed">
                      <span className={`font-bold ${marketInsightsService.getRecommendationColor(rec.type)}`}>
                        {rec.type}:
                      </span>{' '}
                      <span 
                        className="text-gray-200"
                        dangerouslySetInnerHTML={{ 
                          __html: marketInsightsService.parseMarkdown(rec.message) 
                        }}
                      />
                    </div>
                  ))}
                  {marketInsights.ai_recommendations.length === 0 && (
                    <div className="text-gray-400 text-sm">No recommendations available</div>
                  )}
                </div>
              ) : (
                <div className="text-gray-400 text-sm">AI recommendations unavailable</div>
              )}
            </div>

            {/* Market Metrics */}
            <div className="bg-gray-800/50 rounded-lg p-4">
              <h3 className="text-cyan-400 font-medium mb-3">Key Metrics</h3>
              {insightsLoading ? (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <div className="w-24 h-4 bg-gray-700 animate-pulse rounded"></div>
                    <div className="w-16 h-4 bg-gray-700 animate-pulse rounded"></div>
                  </div>
                  <div className="flex justify-between">
                    <div className="w-28 h-4 bg-gray-700 animate-pulse rounded"></div>
                    <div className="w-16 h-4 bg-gray-700 animate-pulse rounded"></div>
                  </div>
                  <div className="flex justify-between">
                    <div className="w-24 h-4 bg-gray-700 animate-pulse rounded"></div>
                    <div className="w-16 h-4 bg-gray-700 animate-pulse rounded"></div>
                  </div>
                </div>
              ) : marketInsights ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-300 font-medium">Fear & Greed Index</span>
                    <span className={`font-bold ${
                      marketInsights.key_metrics.fear_greed_index >= 75 ? 'text-green-400' :
                      marketInsights.key_metrics.fear_greed_index >= 50 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {marketInsights.key_metrics.fear_greed_index} ({
                        marketInsights.key_metrics.fear_greed_index >= 75 ? 'Greed' :
                        marketInsights.key_metrics.fear_greed_index >= 25 ? 'Neutral' : 'Fear'
                      })
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-300 font-medium">Market Volatility</span>
                    <span className={`font-bold ${
                      marketInsights.key_metrics.market_volatility === 'High' ? 'text-red-400' :
                      marketInsights.key_metrics.market_volatility === 'Medium' ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                      {marketInsights.key_metrics.market_volatility}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-300 font-medium">Trend Strength</span>
                    <span className={`font-bold ${
                      marketInsights.key_metrics.trend_strength === 'Strong' ? 'text-green-400' :
                      marketInsights.key_metrics.trend_strength === 'Neutral' ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {marketInsights.key_metrics.trend_strength}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-gray-400 text-sm">Market metrics unavailable</div>
              )}
            </div>
          </div>

          {/* Detailed Analysis */}
          <div className="mt-6 bg-gray-800/50 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-cyan-400 font-bold text-lg">Today's Market Analysis</h3>
              {marketInsights && (
                <div className="flex items-center space-x-4">
                  <span className="text-xs text-gray-400">
                    Last updated: {lastInsightsUpdate ? marketInsightsService.getTimeSinceUpdate(lastInsightsUpdate) : 'Unknown'}
                  </span>
                  <button
                    onClick={refreshMarketInsights}
                    disabled={insightsLoading}
                    className="text-xs text-cyan-400 hover:text-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Refresh market insights"
                  >
                    {insightsLoading ? '🔄 Updating...' : '🔄 Refresh'}
                  </button>
                </div>
              )}
            </div>
            
            {insightsLoading ? (
              <div className="space-y-3">
                <div className="w-full h-4 bg-gray-700 animate-pulse rounded"></div>
                <div className="w-3/4 h-4 bg-gray-700 animate-pulse rounded"></div>
                <div className="w-5/6 h-4 bg-gray-700 animate-pulse rounded"></div>
                <div className="w-2/3 h-4 bg-gray-700 animate-pulse rounded"></div>
              </div>
            ) : marketInsights ? (
              <div 
                className="text-gray-200 text-base font-medium leading-relaxed whitespace-pre-line"
                dangerouslySetInnerHTML={{ 
                  __html: marketInsightsService.parseMarkdown(marketInsights.market_analysis) 
                }}
              />
            ) : (
              <p className="text-gray-400 text-base font-medium leading-relaxed">
                Market analysis is currently unavailable. Please try refreshing the page.
              </p>
            )}
            
            {insightsError && (
              <div className="mt-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
                <div className="text-red-400 text-sm font-medium">
                  {insightsError}
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between mt-4">
              <Link to="/ai-insights" className="text-cyan-400 hover:text-cyan-300 text-base font-semibold transition-colors inline-block">
                Get Detailed Analysis →
              </Link>
              
              {marketInsights && marketInsights.analysis_summary && (
                <div className="text-xs text-gray-400 space-y-1">
                  <div>
                    {marketInsights.analysis_summary.total_assets_analyzed} assets analyzed • 
                    {marketInsights.analysis_summary.bullish_count} bullish • 
                    {marketInsights.analysis_summary.bearish_count} bearish • 
                    {marketInsights.analysis_summary.neutral_count} neutral
                  </div>
                  {marketInsights.market_sentiment?.assets && (
                    <div className="text-xs text-gray-500">
                      Currently analyzing: {marketInsights.market_sentiment.assets.slice(0, 6).map(asset => asset.symbol).join(', ')} • Rotates every 6h
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* New Unified Chatbot */}
      <ChatbotButton context={getChatbotContext()} />

      {/* Watchlist Manager Modal */}
      <WatchlistManager
        isOpen={showWatchlistManager}
        onClose={() => setShowWatchlistManager(false)}
        onWatchlistChange={handleWatchlistChange}
      />
    </div>
  );
};

export default DashboardPage; 