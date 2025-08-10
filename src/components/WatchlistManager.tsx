import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { watchlistService } from '../services/watchlistService';
import type { WatchlistAsset, UserWatchlist } from '../services/watchlistService';

interface WatchlistManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onWatchlistChange?: (watchlist: UserWatchlist) => void;
}

const WatchlistManager: React.FC<WatchlistManagerProps> = ({ isOpen, onClose, onWatchlistChange }) => {
  const [watchlist, setWatchlist] = useState<UserWatchlist>(watchlistService.getUserWatchlist());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'crypto' | 'stocks'>('crypto');
  const [popularAssets] = useState(watchlistService.getPopularAssets());
  const [filteredAssets, setFilteredAssets] = useState(popularAssets);
  const [customSymbol, setCustomSymbol] = useState('');
  const [isValidatingSymbol, setIsValidatingSymbol] = useState(false);
  const [symbolValidationError, setSymbolValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredAssets(watchlistService.searchAssets(searchQuery));
    } else {
      setFilteredAssets(popularAssets);
    }
  }, [searchQuery, popularAssets]);

  const handleAddAsset = (asset: WatchlistAsset) => {
    try {
      const updatedWatchlist = watchlistService.addAsset(asset);
      setWatchlist(updatedWatchlist);
      onWatchlistChange?.(updatedWatchlist);
      setSymbolValidationError(null); // Clear any errors on successful add
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to add asset';
      setSymbolValidationError(errorMessage);
    }
  };

  const handleRemoveAsset = (symbol: string, type: 'crypto' | 'stock') => {
    try {
      const updatedWatchlist = watchlistService.removeAsset(symbol, type);
      setWatchlist(updatedWatchlist);
      onWatchlistChange?.(updatedWatchlist);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to remove asset');
    }
  };

  const handleClearWatchlist = () => {
    if (confirm('Are you sure you want to clear your entire watchlist?')) {
      const clearedWatchlist = watchlistService.clearWatchlist();
      setWatchlist(clearedWatchlist);
      onWatchlistChange?.(clearedWatchlist);
    }
  };

  const isAssetInWatchlist = (asset: WatchlistAsset): boolean => {
    const targetList = asset.type === 'crypto' ? watchlist.crypto : watchlist.stocks;
    return targetList.some(a => a.symbol.toLowerCase() === asset.symbol.toLowerCase());
  };

  const getMaxAssetsMessage = (type: 'crypto' | 'stock'): string => {
    const count = type === 'crypto' ? watchlist.crypto.length : watchlist.stocks.length;
    return `${count}/5 selected`;
  };

  const isMaxAssetsReached = (type: 'crypto' | 'stock'): boolean => {
    const count = type === 'crypto' ? watchlist.crypto.length : watchlist.stocks.length;
    return count >= 5;
  };

  // Validate and add custom symbol using the new validation endpoint
  const handleAddCustomSymbol = async () => {
    if (!customSymbol.trim()) return;
    
    setIsValidatingSymbol(true);
    setSymbolValidationError(null);
    
    try {
      // Use the new validation endpoint that checks both yfinance and coingecko
      const response = await fetch(`http://localhost:8000/market-insights/validate-symbol?symbol=${encodeURIComponent(customSymbol.trim())}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const result = await response.json();
      
      if (!result.success || !result.data.valid) {
        setSymbolValidationError(result.message || `Symbol "${customSymbol}" not found. Please check the spelling and try again.`);
        return;
      }

      // Create asset from validated data
      const asset: WatchlistAsset = {
        symbol: result.data.symbol,
        name: result.data.name,
        type: result.data.type as 'crypto' | 'stock'
      };
      
      // Auto-switch to correct tab if needed
      if ((activeTab === 'crypto' && asset.type !== 'crypto') || 
          (activeTab === 'stocks' && asset.type !== 'stock')) {
        // Auto-switch to the correct tab
        setActiveTab(asset.type === 'crypto' ? 'crypto' : 'stocks');
        setSymbolValidationError(null);
        
        // Show a friendly message about the switch
        setTimeout(() => {
          setSymbolValidationError(`✅ Found ${asset.symbol} as a ${asset.type}! Switched to ${asset.type} tab for you.`);
          setTimeout(() => setSymbolValidationError(null), 3000);
        }, 100);
      }
      
      // Add the validated asset
      handleAddAsset(asset);
      setCustomSymbol('');
      
    } catch (error) {
      console.error('Symbol validation failed:', error);
      setSymbolValidationError(
        error instanceof Error 
          ? `Failed to validate symbol "${customSymbol}". Please check your connection and try again.`
          : 'Failed to validate symbol'
      );
    } finally {
      setIsValidatingSymbol(false);
    }
  };

  // Handle Enter key for custom symbol
  const handleCustomSymbolKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isValidatingSymbol) {
      handleAddCustomSymbol();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-4xl max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="border-b border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">My Watchlist</h2>
                <p className="text-gray-400 mt-1">
                  Select up to 5 cryptocurrencies and 5 stocks for personalized analysis
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors text-2xl"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="flex h-[calc(90vh-140px)]">
            {/* Current Watchlist - Left Side */}
            <div className="w-1/3 border-r border-gray-700 p-6 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Current Selection</h3>
                {(watchlist.crypto.length > 0 || watchlist.stocks.length > 0) && (
                  <button
                    onClick={handleClearWatchlist}
                    className="text-red-400 hover:text-red-300 text-sm transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Selected Cryptos */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-cyan-400 font-medium">Cryptocurrencies</h4>
                  <span className="text-xs text-gray-500">{getMaxAssetsMessage('crypto')}</span>
                </div>
                <div className="space-y-2">
                  {watchlist.crypto.length === 0 ? (
                    <p className="text-gray-500 text-sm">No cryptos selected</p>
                  ) : (
                    watchlist.crypto.map((asset) => (
                      <div
                        key={asset.symbol}
                        className="flex items-center justify-between bg-gray-800 rounded-lg p-3"
                      >
                        <div>
                          <div className="text-white font-medium">{asset.symbol}</div>
                          <div className="text-gray-400 text-xs">{asset.name}</div>
                        </div>
                        <button
                          onClick={() => handleRemoveAsset(asset.symbol, 'crypto')}
                          className="text-red-400 hover:text-red-300 text-sm transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Selected Stocks */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-cyan-400 font-medium">Stocks</h4>
                  <span className="text-xs text-gray-500">{getMaxAssetsMessage('stock')}</span>
                </div>
                <div className="space-y-2">
                  {watchlist.stocks.length === 0 ? (
                    <p className="text-gray-500 text-sm">No stocks selected</p>
                  ) : (
                    watchlist.stocks.map((asset) => (
                      <div
                        key={asset.symbol}
                        className="flex items-center justify-between bg-gray-800 rounded-lg p-3"
                      >
                        <div>
                          <div className="text-white font-medium">{asset.symbol}</div>
                          <div className="text-gray-400 text-xs">{asset.name}</div>
                        </div>
                        <button
                          onClick={() => handleRemoveAsset(asset.symbol, 'stock')}
                          className="text-red-400 hover:text-red-300 text-sm transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Asset Selection - Right Side */}
            <div className="flex-1 p-6 overflow-y-auto">
              {/* Add Custom Symbol */}
              <div className="mb-6">
                <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-lg p-4 mb-4">
                  <h4 className="text-cyan-400 font-medium mb-3">Add Any Symbol</h4>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder={`Enter any ${activeTab === 'crypto' ? 'crypto' : 'stock'} symbol (e.g., ${activeTab === 'crypto' ? 'BTC, ETH, Solana' : 'AAPL, GOOGL, Tesla'})`}
                      value={customSymbol}
                      onChange={(e) => setCustomSymbol(e.target.value.toUpperCase())}
                      onKeyPress={handleCustomSymbolKeyPress}
                      className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500"
                      disabled={isValidatingSymbol}
                    />
                    <button
                      onClick={handleAddCustomSymbol}
                      disabled={!customSymbol.trim() || isValidatingSymbol || isMaxAssetsReached(activeTab === 'crypto' ? 'crypto' : 'stock')}
                      className="px-4 py-2 bg-cyan-600 text-white rounded-lg font-medium hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {isValidatingSymbol ? 'Validating...' : 'Add'}
                    </button>
                  </div>
                  {symbolValidationError && (
                    <p className="text-red-400 text-sm mt-2">{symbolValidationError}</p>
                  )}
                  <p className="text-gray-400 text-xs mt-2">
                    We'll validate the symbol exists before adding it to your watchlist
                  </p>
                </div>

                {/* Search Popular Assets */}
                <input
                  type="text"
                  placeholder="Search popular assets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500 mb-4"
                />

                <div className="flex space-x-1 bg-gray-800 rounded-lg p-1">
                  <button
                    onClick={() => {
                      setActiveTab('crypto');
                      setSymbolValidationError(null);
                    }}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                      activeTab === 'crypto'
                        ? 'bg-cyan-600 text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Cryptocurrencies
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('stocks');
                      setSymbolValidationError(null);
                    }}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                      activeTab === 'stocks'
                        ? 'bg-cyan-600 text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Stocks
                  </button>
                </div>
              </div>

              {/* Popular Assets Grid */}
              <div className="mb-4">
                <h4 className="text-gray-300 font-medium mb-3">Popular {activeTab === 'crypto' ? 'Cryptocurrencies' : 'Stocks'}</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(activeTab === 'crypto' ? filteredAssets.crypto : filteredAssets.stocks).map((asset) => {
                  const inWatchlist = isAssetInWatchlist(asset);
                  const maxReached = isMaxAssetsReached(asset.type);
                  const canAdd = !inWatchlist && !maxReached;

                  return (
                    <div
                      key={asset.symbol}
                      className={`bg-gray-800 rounded-lg p-4 border transition-all ${
                        inWatchlist
                          ? 'border-green-500 bg-green-900/20'
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-white font-medium">{asset.symbol}</div>
                          <div className="text-gray-400 text-sm">{asset.name}</div>
                        </div>
                        <button
                          onClick={() => {
                            if (inWatchlist) {
                              handleRemoveAsset(asset.symbol, asset.type);
                            } else {
                              handleAddAsset(asset);
                            }
                          }}
                          disabled={!canAdd && !inWatchlist}
                          className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                            inWatchlist
                              ? 'bg-green-600 text-white hover:bg-green-700'
                              : canAdd
                              ? 'bg-cyan-600 text-white hover:bg-cyan-700'
                              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          {inWatchlist ? 'Added' : canAdd ? 'Add' : 'Full'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredAssets[activeTab].length === 0 && searchQuery && (
                <div className="text-center text-gray-500 mt-8">
                  <p>No popular {activeTab} found matching "{searchQuery}"</p>
                  <p className="text-sm mt-2">Try using the "Add Any Symbol" feature above to add it directly!</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-400">
                {watchlist.crypto.length + watchlist.stocks.length} assets selected •{' '}
                {watchlistService.isWatchlistValid(watchlist) ? (
                  <span className="text-green-400">Ready for analysis</span>
                ) : (
                  <span className="text-yellow-400">Select at least 1 crypto + 1 stock</span>
                )}
              </div>
              <div className="space-x-3">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default WatchlistManager; 