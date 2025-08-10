import React from 'react';
import { motion } from 'framer-motion';

interface CorrelationData {
  newsCorrelation: number;
  sentimentCorrelation: number;
  historicalAccuracy: number;
  riskLevel: 'low' | 'medium' | 'high';
  volatility: number;
  liquidityRisk: number;
  marketRisk: number;
}

interface SimpleCorrelationMetricsProps {
  data: CorrelationData;
  symbol: string;
}

const SimpleCorrelationMetrics: React.FC<SimpleCorrelationMetricsProps> = ({ data, symbol }) => {
  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-400';
    if (score >= 0.6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 0.8) return 'bg-green-500';
    if (score >= 0.6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'text-green-400';
      case 'medium': return 'text-yellow-400';
      default: return 'text-red-400';
    }
  };

  const getRiskBg = (risk: string) => {
    switch (risk) {
      case 'low': return 'bg-green-500';
      case 'medium': return 'bg-yellow-500';
      default: return 'bg-red-500';
    }
  };

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'low': return '🟢';
      case 'medium': return '🟡';
      default: return '🔴';
    }
  };

  const getScoreIcon = (score: number) => {
    if (score >= 0.8) return '🎯';
    if (score >= 0.6) return '📊';
    return '⚠️';
  };

  return (
    <div className="space-y-6">
      {/* Correlation Analysis */}
      <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-4">
          <span className="text-2xl">🔗</span>
          <h3 className="text-xl font-bold text-white">Correlation Analysis</h3>
        </div>

        <div className="space-y-4">
          {/* News Correlation */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{getScoreIcon(data.newsCorrelation)}</span>
                <span className="text-gray-300 font-medium">News Impact Correlation</span>
              </div>
              <span className={`text-lg font-bold ${getScoreColor(data.newsCorrelation)}`}>
                {(data.newsCorrelation * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${data.newsCorrelation * 100}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className={`h-3 rounded-full ${getScoreBg(data.newsCorrelation)}`}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              How well news sentiment predicts price movements
            </p>
          </div>

          {/* Sentiment Correlation */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{getScoreIcon(data.sentimentCorrelation)}</span>
                <span className="text-gray-300 font-medium">Sentiment Correlation</span>
              </div>
              <span className={`text-lg font-bold ${getScoreColor(data.sentimentCorrelation)}`}>
                {(data.sentimentCorrelation * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${data.sentimentCorrelation * 100}%` }}
                transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
                className={`h-3 rounded-full ${getScoreBg(data.sentimentCorrelation)}`}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              How well market sentiment aligns with price trends
            </p>
          </div>

          {/* Historical Accuracy */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{getScoreIcon(data.historicalAccuracy)}</span>
                <span className="text-gray-300 font-medium">Historical Accuracy</span>
              </div>
              <span className={`text-lg font-bold ${getScoreColor(data.historicalAccuracy)}`}>
                {(data.historicalAccuracy * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${data.historicalAccuracy * 100}%` }}
                transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
                className={`h-3 rounded-full ${getScoreBg(data.historicalAccuracy)}`}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Track record of prediction accuracy
            </p>
          </div>
        </div>
      </div>

      {/* Risk Assessment */}
      <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
        <div className="flex items-center space-x-2 mb-4">
          <span className="text-2xl">⚖️</span>
          <h3 className="text-xl font-bold text-white">Risk Assessment</h3>
        </div>

        {/* Overall Risk Level */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-300 font-medium">Overall Risk Level</span>
            <div className="flex items-center space-x-2">
              <span className="text-xl">{getRiskIcon(data.riskLevel)}</span>
              <span className={`px-3 py-1 rounded-lg font-bold text-sm ${getRiskBg(data.riskLevel)} text-white`}>
                {data.riskLevel.toUpperCase()}
              </span>
            </div>
          </div>
          <div className="bg-gray-700 rounded-lg p-4">
            <p className="text-sm text-gray-300">
              {data.riskLevel === 'low' ? 
                `${symbol} shows low risk characteristics with stable patterns and predictable behavior.` :
                data.riskLevel === 'medium' ?
                `${symbol} presents moderate risk with some volatility but manageable exposure.` :
                `${symbol} carries high risk with significant volatility and unpredictable movements.`
              }
            </p>
          </div>
        </div>

        {/* Risk Breakdown */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-gray-700/50 rounded-lg p-4 text-center">
            <div className="text-2xl mb-2">📈</div>
            <div className="text-sm text-gray-400 mb-1">Volatility</div>
            <div className={`text-lg font-bold ${data.volatility > 50 ? 'text-red-400' : data.volatility > 30 ? 'text-yellow-400' : 'text-green-400'}`}>
              {data.volatility.toFixed(1)}%
            </div>
            <div className="w-full bg-gray-600 rounded-full h-2 mt-2">
              <div 
                className={`h-2 rounded-full ${data.volatility > 50 ? 'bg-red-500' : data.volatility > 30 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(data.volatility, 100)}%` }}
              />
            </div>
          </div>

          <div className="bg-gray-700/50 rounded-lg p-4 text-center">
            <div className="text-2xl mb-2">💧</div>
            <div className="text-sm text-gray-400 mb-1">Liquidity Risk</div>
            <div className={`text-lg font-bold ${data.liquidityRisk > 30 ? 'text-red-400' : data.liquidityRisk > 15 ? 'text-yellow-400' : 'text-green-400'}`}>
              {data.liquidityRisk.toFixed(1)}%
            </div>
            <div className="w-full bg-gray-600 rounded-full h-2 mt-2">
              <div 
                className={`h-2 rounded-full ${data.liquidityRisk > 30 ? 'bg-red-500' : data.liquidityRisk > 15 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(data.liquidityRisk * 2, 100)}%` }}
              />
            </div>
          </div>

          <div className="bg-gray-700/50 rounded-lg p-4 text-center">
            <div className="text-2xl mb-2">🌍</div>
            <div className="text-sm text-gray-400 mb-1">Market Risk</div>
            <div className={`text-lg font-bold ${data.marketRisk > 40 ? 'text-red-400' : data.marketRisk > 25 ? 'text-yellow-400' : 'text-green-400'}`}>
              {data.marketRisk.toFixed(1)}%
            </div>
            <div className="w-full bg-gray-600 rounded-full h-2 mt-2">
              <div 
                className={`h-2 rounded-full ${data.marketRisk > 40 ? 'bg-red-500' : data.marketRisk > 25 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(data.marketRisk * 2, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SimpleCorrelationMetrics; 