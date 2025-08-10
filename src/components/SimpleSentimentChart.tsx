import React from 'react';
import { motion } from 'framer-motion';

interface SentimentData {
  overall: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  bullishPercentage: number;
  bearishPercentage: number;
  neutralPercentage: number;
  priceChange: number;
  volume: number;
}

interface SimpleSentimentChartProps {
  data: SentimentData;
  symbol: string;
}

const SimpleSentimentChart: React.FC<SimpleSentimentChartProps> = ({ data, symbol }) => {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-green-400';
      case 'bearish': return 'text-red-400';
      default: return 'text-yellow-400';
    }
  };

  const getSentimentBgColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'bg-green-500';
      case 'bearish': return 'bg-red-500';
      default: return 'bg-yellow-500';
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return '📈';
      case 'bearish': return '📉';
      default: return '➡️';
    }
  };

  const confidenceColor = data.confidence >= 80 ? 'text-green-400' : 
                         data.confidence >= 60 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white">Market Sentiment</h3>
        <div className="flex items-center space-x-2">
          <span className="text-2xl">{getSentimentIcon(data.overall)}</span>
          <span className={`text-lg font-bold capitalize ${getSentimentColor(data.overall)}`}>
            {data.overall}
          </span>
        </div>
      </div>

      {/* Confidence Gauge */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-300 font-medium">Confidence Level</span>
          <span className={`text-xl font-bold ${confidenceColor}`}>
            {data.confidence.toFixed(0)}%
          </span>
        </div>
        <div className="relative">
          <div className="w-full bg-gray-700 rounded-full h-4">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.confidence}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={`h-4 rounded-full ${
                data.confidence >= 80 ? 'bg-green-500' :
                data.confidence >= 60 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
            />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-white">
              {data.confidence >= 80 ? 'High' : data.confidence >= 60 ? 'Medium' : 'Low'} Confidence
            </span>
          </div>
        </div>
      </div>

      {/* Sentiment Distribution */}
      <div className="mb-6">
        <h4 className="text-lg font-semibold text-white mb-3">Sentiment Breakdown</h4>
        <div className="space-y-3">
          {/* Bullish */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-green-500 rounded-full"></div>
              <span className="text-gray-300">Bullish</span>
            </div>
            <span className="text-green-400 font-bold">{data.bullishPercentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.bullishPercentage}%` }}
              transition={{ duration: 1, delay: 0.2 }}
              className="bg-green-500 h-2 rounded-full"
            />
          </div>

          {/* Neutral */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
              <span className="text-gray-300">Neutral</span>
            </div>
            <span className="text-yellow-400 font-bold">{data.neutralPercentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.neutralPercentage}%` }}
              transition={{ duration: 1, delay: 0.4 }}
              className="bg-yellow-500 h-2 rounded-full"
            />
          </div>

          {/* Bearish */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-4 h-4 bg-red-500 rounded-full"></div>
              <span className="text-gray-300">Bearish</span>
            </div>
            <span className="text-red-400 font-bold">{data.bearishPercentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.bearishPercentage}%` }}
              transition={{ duration: 1, delay: 0.6 }}
              className="bg-red-500 h-2 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-700/50 rounded-lg p-4 text-center">
          <div className="text-2xl mb-2">
            {data.priceChange >= 0 ? '📈' : '📉'}
          </div>
          <div className="text-sm text-gray-400 mb-1">Price Impact</div>
          <div className={`text-lg font-bold ${data.priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {data.priceChange >= 0 ? '+' : ''}{data.priceChange.toFixed(2)}%
          </div>
        </div>

        <div className="bg-gray-700/50 rounded-lg p-4 text-center">
          <div className="text-2xl mb-2">📊</div>
          <div className="text-sm text-gray-400 mb-1">Volume</div>
          <div className="text-lg font-bold text-cyan-400">
            {data.volume >= 1000000 ? 
              `${(data.volume / 1000000).toFixed(1)}M` : 
              `${(data.volume / 1000).toFixed(0)}K`
            }
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 p-4 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-lg border border-cyan-500/30">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-3 h-3 bg-cyan-400 rounded-full"></div>
          <span className="text-cyan-400 font-medium">AI Summary</span>
        </div>
        <p className="text-gray-300 text-sm leading-relaxed">
          {data.overall === 'bullish' ? 
            `Market sentiment for ${symbol} is strongly bullish with ${data.confidence.toFixed(0)}% confidence. ${data.bullishPercentage.toFixed(0)}% of analyzed data points to positive momentum.` :
            data.overall === 'bearish' ?
            `Market sentiment for ${symbol} is bearish with ${data.confidence.toFixed(0)}% confidence. ${data.bearishPercentage.toFixed(0)}% of indicators suggest caution.` :
            `Market sentiment for ${symbol} is neutral with ${data.confidence.toFixed(0)}% confidence. Mixed signals suggest a wait-and-see approach.`
          }
        </p>
      </div>
    </div>
  );
};

export default SimpleSentimentChart; 