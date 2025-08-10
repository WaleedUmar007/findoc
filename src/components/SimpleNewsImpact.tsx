import React from 'react';
import { motion } from 'framer-motion';

interface NewsEvent {
  timestamp: string;
  title: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  impact: 'high' | 'medium' | 'low';
  priceChange: number;
  source: string;
  url?: string;
}

interface SimpleNewsImpactProps {
  events: NewsEvent[];
  symbol: string;
}

const SimpleNewsImpact: React.FC<SimpleNewsImpactProps> = ({ events, symbol }) => {
  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '✅';
      case 'negative': return '❌';
      default: return '⚪';
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'text-green-400';
      case 'negative': return 'text-red-400';
      default: return 'text-yellow-400';
    }
  };

  const getSentimentBg = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-green-500/20 border-green-500/50';
      case 'negative': return 'bg-red-500/20 border-red-500/50';
      default: return 'bg-yellow-500/20 border-yellow-500/50';
    }
  };

  const getImpactBadge = (impact: string) => {
    switch (impact) {
      case 'high': return 'bg-red-500 text-white';
      case 'medium': return 'bg-yellow-500 text-black';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case 'high': return '🔥';
      case 'medium': return '⚡';
      default: return '💧';
    }
  };

  // Calculate summary stats
  const positiveEvents = events.filter(e => e.sentiment === 'positive').length;
  const negativeEvents = events.filter(e => e.sentiment === 'negative').length;
  const neutralEvents = events.filter(e => e.sentiment === 'neutral').length;
  const totalPriceImpact = events.reduce((sum, e) => sum + e.priceChange, 0);

  return (
    <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white">News Impact Analysis</h3>
        <div className="flex items-center space-x-2">
          <span className="text-2xl">📰</span>
          <span className="text-gray-300">{events.length} Events</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-4 text-center">
          <div className="text-2xl mb-2">✅</div>
          <div className="text-sm text-gray-400">Positive News</div>
          <div className="text-lg font-bold text-green-400">{positiveEvents}</div>
        </div>

        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-center">
          <div className="text-2xl mb-2">❌</div>
          <div className="text-sm text-gray-400">Negative News</div>
          <div className="text-lg font-bold text-red-400">{negativeEvents}</div>
        </div>

        <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 text-center">
          <div className="text-2xl mb-2">⚪</div>
          <div className="text-sm text-gray-400">Neutral News</div>
          <div className="text-lg font-bold text-yellow-400">{neutralEvents}</div>
        </div>

        <div className="bg-cyan-500/20 border border-cyan-500/50 rounded-lg p-4 text-center">
          <div className="text-2xl mb-2">💰</div>
          <div className="text-sm text-gray-400">Total Impact</div>
          <div className={`text-lg font-bold ${totalPriceImpact >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {totalPriceImpact >= 0 ? '+' : ''}{totalPriceImpact.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* News Timeline */}
      <div>
        <h4 className="text-lg font-semibold text-white mb-4">Recent News Events</h4>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {events.map((event, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className={`border rounded-lg p-4 ${getSentimentBg(event.sentiment)}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">{getSentimentIcon(event.sentiment)}</div>
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${getImpactBadge(event.impact)}`}>
                        {getImpactIcon(event.impact)} {event.impact.toUpperCase()}
                      </span>
                      <span className="text-xs text-gray-400">{event.timestamp}</span>
                    </div>
                    <h5 className="text-white font-medium text-sm leading-relaxed">{event.title}</h5>
                    <div className="flex justify-between items-center mt-1">
                      <p className="text-xs text-gray-400">Source: {event.source}</p>
                      {event.url && (
                        <a 
                          href={event.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors flex items-center space-x-1"
                        >
                          <span>Read More</span>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${event.priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {event.priceChange >= 0 ? '+' : ''}{event.priceChange.toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-400">Price Impact</div>
                </div>
              </div>
              
              {/* Impact Visualization */}
              <div className="mt-3">
                <div className="flex items-center space-x-2 mb-2">
                  <span className="text-xs text-gray-400">Impact Level:</span>
                  <div className="flex-1 bg-gray-700 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        event.impact === 'high' ? 'bg-red-500' :
                        event.impact === 'medium' ? 'bg-yellow-500' : 'bg-gray-500'
                      }`}
                      style={{ 
                        width: event.impact === 'high' ? '100%' : 
                               event.impact === 'medium' ? '66%' : '33%' 
                      }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Overall Analysis */}
      <div className="mt-6 p-4 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-lg border border-cyan-500/30">
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-3 h-3 bg-cyan-400 rounded-full"></div>
          <span className="text-cyan-400 font-medium">News Analysis Summary</span>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <h5 className="text-white font-medium mb-2">Market Sentiment</h5>
            <p className="text-sm text-gray-300">
              {positiveEvents > negativeEvents ? 
                `Predominantly positive news sentiment with ${positiveEvents} positive vs ${negativeEvents} negative events.` :
                negativeEvents > positiveEvents ?
                `Predominantly negative news sentiment with ${negativeEvents} negative vs ${positiveEvents} positive events.` :
                `Balanced news sentiment with equal positive and negative coverage.`
              }
            </p>
          </div>
          <div>
            <h5 className="text-white font-medium mb-2">Price Impact</h5>
            <p className="text-sm text-gray-300">
              {Math.abs(totalPriceImpact) > 2 ?
                `Significant price impact of ${totalPriceImpact.toFixed(1)}% from recent news events.` :
                `Moderate price impact of ${totalPriceImpact.toFixed(1)}% from recent news events.`
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SimpleNewsImpact; 