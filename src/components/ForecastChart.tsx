import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ForecastData {
  dates: string[];
  predicted_prices: number[];
  lower_bound: number[];
  upper_bound: number[];
}

interface Forecast {
  period_days: number;
  current_price: number;
  predicted_price: number;
  price_change: number;
  price_change_percent: number;
  confidence_lower: number;
  confidence_upper: number;
  trend_direction: 'bullish' | 'bearish' | 'neutral';
  confidence_score: number;
  forecast_data: ForecastData;
}

interface ForecastResult {
  symbol: string;
  forecast_generated_at: string;
  model_type: string;
  forecasts: {
    [key: string]: Forecast;
  };
  summary: {
    overall_trend: 'bullish' | 'bearish' | 'neutral';
    average_confidence: number;
    short_term_outlook: {
      period: string;
      trend: string;
      price_change_percent: number;
    };
    medium_term_outlook: {
      period: string;
      trend: string;
      price_change_percent: number;
    };
    long_term_outlook: {
      period: string;
      trend: string;
      price_change_percent: number;
    };
    key_insights: string[];
  };
  model_performance: {
    mean_absolute_error: number;
    mean_absolute_percentage_error: number;
    r_squared: number;
    model_quality: string;
  };
}

interface ForecastChartProps {
  forecastData: ForecastResult;
  symbol: string;
  currentPrice: number;
  className?: string;
}

const ForecastChart: React.FC<ForecastChartProps> = ({
  forecastData,
  symbol,
  currentPrice,
  className = ""
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState(Object.keys(forecastData.forecasts)[0]);
  const [showConfidenceInterval, setShowConfidenceInterval] = useState(true);

  const formatPrice = (price: number): string => {
    return `$${price.toFixed(2)}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getTrendColor = (trend: string): string => {
    return trend === 'bullish' ? 'text-green-400' : 
           trend === 'bearish' ? 'text-red-400' : 'text-yellow-400';
  };

  const getTrendIcon = (trend: string): string => {
    return trend === 'bullish' ? '📈' : 
           trend === 'bearish' ? '📉' : '➡️';
  };

  const selectedForecast = forecastData.forecasts[selectedPeriod];
  if (!selectedForecast) return null;

  const chartData = selectedForecast.forecast_data;
  const maxPrice = Math.max(...chartData.predicted_prices, ...chartData.upper_bound);
  const minPrice = Math.min(...chartData.predicted_prices, ...chartData.lower_bound);
  const priceRange = maxPrice - minPrice;
  
  // Enhanced chart dimensions with proper margins
  const chartMargin = { top: 20, right: 60, bottom: 60, left: 80 };
  const chartWidth = 800;
  const chartHeight = 400;
  const plotWidth = chartWidth - chartMargin.left - chartMargin.right;
  const plotHeight = chartHeight - chartMargin.top - chartMargin.bottom;

  // Calculate chart points with proper margins
  const getChartX = (index: number) => {
    return chartMargin.left + (index / (chartData.dates.length - 1)) * plotWidth;
  };

  const getChartY = (price: number) => {
    return chartMargin.top + plotHeight - ((price - minPrice) / priceRange) * plotHeight;
  };

  // Generate y-axis tick values
  const yAxisTicks = 6;
  const yTickValues = Array.from({ length: yAxisTicks }, (_, i) => {
    return minPrice + (priceRange * i) / (yAxisTicks - 1);
  });

  // Generate x-axis tick indices (show 5 date labels)
  const xAxisTicks = 5;
  const xTickIndices = Array.from({ length: xAxisTicks }, (_, i) => {
    return Math.round((i / (xAxisTicks - 1)) * (chartData.dates.length - 1));
  });

  return (
    <div className={`bg-gray-800/50 backdrop-blur-md rounded-xl border border-gray-700 p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-bold text-white mb-1">Price Forecast</h3>
          <p className="text-gray-400">Prophet AI Model • {forecastData.model_type}</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-400">Model Quality</div>
          <div className={`text-sm font-bold ${
            forecastData.model_performance.model_quality === 'good' ? 'text-green-400' :
            forecastData.model_performance.model_quality === 'moderate' ? 'text-yellow-400' : 'text-red-400'
          }`}>
            {forecastData.model_performance.model_quality?.toUpperCase() || 'UNKNOWN'}
          </div>
        </div>
      </div>

      {/* Period Selection */}
      <div className="flex flex-wrap gap-3 mb-6">
        {Object.entries(forecastData.forecasts).map(([periodKey, forecast]) => (
          <motion.button
            key={periodKey}
            onClick={() => setSelectedPeriod(periodKey)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
              selectedPeriod === periodKey
                ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/25'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600/50 hover:text-white'
            }`}
          >
            {forecast.period_days} Days
          </motion.button>
        ))}
      </div>

      {/* Forecast Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <motion.div 
          className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30"
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Current Price</div>
              <div className="text-white font-bold text-xl">{formatPrice(selectedForecast.current_price)}</div>
            </div>
            <div className="text-blue-400 text-3xl">💰</div>
          </div>
        </motion.div>

        <motion.div 
          className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30"
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Predicted ({selectedForecast.period_days}d)</div>
              <div className="text-white font-bold text-xl">{formatPrice(selectedForecast.predicted_price)}</div>
            </div>
            <div className="text-cyan-400 text-3xl">🎯</div>
          </div>
        </motion.div>

        <motion.div 
          className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30"
          whileHover={{ y: -2 }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Expected Change</div>
              <div className={`font-bold text-xl ${
                selectedForecast.price_change_percent >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {selectedForecast.price_change_percent >= 0 ? '+' : ''}
                {selectedForecast.price_change_percent.toFixed(2)}%
              </div>
            </div>
            <div className="text-3xl">
              {getTrendIcon(selectedForecast.trend_direction)}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Chart Controls */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={showConfidenceInterval}
              onChange={(e) => setShowConfidenceInterval(e.target.checked)}
              className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-cyan-500 focus:ring-cyan-500"
            />
            <span className="text-gray-300 text-sm font-medium">Show Confidence Interval</span>
          </label>
        </div>
        <div className="text-sm text-gray-400 bg-gray-700/30 px-3 py-1 rounded-lg">
          Confidence: <span className="text-cyan-400 font-bold">{(selectedForecast.confidence_score * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* Enhanced Chart */}
      <div className="bg-gray-900/50 rounded-lg border border-gray-700/50 p-6 mb-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedPeriod}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="relative w-full overflow-x-auto"
          >
            <svg 
              width={chartWidth} 
              height={chartHeight} 
              className="min-w-full bg-gray-800/30 rounded-lg"
              style={{ minWidth: `${chartWidth}px` }}
            >
              {/* Gradient Definitions */}
              <defs>
                <linearGradient id="confidenceGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.05" />
                </linearGradient>
                <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0891b2" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
                
                {/* Glow effect for the line */}
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge> 
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Chart Background */}
              <rect 
                x={chartMargin.left} 
                y={chartMargin.top} 
                width={plotWidth} 
                height={plotHeight} 
                fill="rgba(17, 24, 39, 0.5)" 
                stroke="rgba(75, 85, 99, 0.3)" 
                strokeWidth="1" 
                rx="4"
              />

              {/* Horizontal Grid Lines */}
              {yTickValues.map((tickValue, index) => {
                const y = getChartY(tickValue);
                return (
                  <g key={index}>
                    <line
                      x1={chartMargin.left}
                      y1={y}
                      x2={chartMargin.left + plotWidth}
                      y2={y}
                      stroke="rgba(75, 85, 99, 0.3)"
                      strokeWidth="1"
                      strokeDasharray={index === 0 || index === yTickValues.length - 1 ? "none" : "2,2"}
                    />
                  </g>
                );
              })}

              {/* Vertical Grid Lines */}
              {xTickIndices.map((tickIndex, index) => {
                const x = getChartX(tickIndex);
                return (
                  <line
                    key={index}
                    x1={x}
                    y1={chartMargin.top}
                    x2={x}
                    y2={chartMargin.top + plotHeight}
                    stroke="rgba(75, 85, 99, 0.2)"
                    strokeWidth="1"
                    strokeDasharray="2,2"
                  />
                );
              })}

              {/* Confidence Interval Area */}
              {showConfidenceInterval && (
                <path
                  d={`
                    M ${chartData.dates.map((_, index) => {
                      const x = getChartX(index);
                      const y = getChartY(chartData.upper_bound[index]);
                      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                    }).join(' ')}
                    L ${chartData.dates.map((_, index) => {
                      const reverseIndex = chartData.dates.length - 1 - index;
                      const x = getChartX(reverseIndex);
                      const y = getChartY(chartData.lower_bound[reverseIndex]);
                      return `${x} ${y}`;
                    }).join(' L ')}
                    Z
                  `}
                  fill="url(#confidenceGradient)"
                  stroke="rgba(6, 182, 212, 0.3)"
                  strokeWidth="1"
                />
              )}

              {/* Main Prediction Line */}
              <path
                d={chartData.dates.map((_, index) => {
                  const x = getChartX(index);
                  const y = getChartY(chartData.predicted_prices[index]);
                  return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                }).join(' ')}
                fill="none"
                stroke="url(#lineGradient)"
                strokeWidth="3"
                filter="url(#glow)"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data Points */}
              {chartData.dates.map((_, index) => {
                const x = getChartX(index);
                const y = getChartY(chartData.predicted_prices[index]);
                return (
                  <g key={index}>
                    <circle
                      cx={x}
                      cy={y}
                      r="4"
                      fill="#06b6d4"
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="drop-shadow-lg"
                    />
                    {/* Hover target for tooltips */}
                    <circle
                      cx={x}
                      cy={y}
                      r="8"
                      fill="transparent"
                      className="cursor-pointer hover:fill-cyan-500/20"
                    >
                      <title>
                        {formatDate(chartData.dates[index])}: {formatPrice(chartData.predicted_prices[index])}
                      </title>
                    </circle>
                  </g>
                );
              })}

              {/* Y-Axis Labels */}
              {yTickValues.map((tickValue, index) => {
                const y = getChartY(tickValue);
                return (
                  <text
                    key={index}
                    x={chartMargin.left - 10}
                    y={y + 4}
                    fill="#9CA3AF"
                    fontSize="12"
                    fontFamily="monospace"
                    textAnchor="end"
                    className="font-medium"
                  >
                    {formatPrice(tickValue)}
                  </text>
                );
              })}

              {/* X-Axis Labels */}
              {xTickIndices.map((tickIndex, index) => {
                const x = getChartX(tickIndex);
                return (
                  <text
                    key={index}
                    x={x}
                    y={chartHeight - 15}
                    fill="#9CA3AF"
                    fontSize="11"
                    fontFamily="system-ui"
                    textAnchor="middle"
                    className="font-medium"
                  >
                    {formatDate(chartData.dates[tickIndex])}
                  </text>
                );
              })}

              {/* Axis Lines */}
              <line
                x1={chartMargin.left}
                y1={chartMargin.top + plotHeight}
                x2={chartMargin.left + plotWidth}
                y2={chartMargin.top + plotHeight}
                stroke="#6B7280"
                strokeWidth="2"
              />
              <line
                x1={chartMargin.left}
                y1={chartMargin.top}
                x2={chartMargin.left}
                y2={chartMargin.top + plotHeight}
                stroke="#6B7280"
                strokeWidth="2"
              />
            </svg>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Key Insights and Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Key Insights */}
        <div className="bg-gray-700/30 rounded-lg p-5 border border-gray-600/30">
          <h4 className="text-lg font-bold text-white mb-4 flex items-center">
            <span className="mr-2">💡</span>
            Key Insights
          </h4>
          <ul className="space-y-3">
            {forecastData.summary.key_insights.map((insight, index) => (
              <motion.li
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-gray-300 text-sm flex items-start"
              >
                <span className="text-cyan-400 mr-2 mt-1">•</span>
                {insight}
              </motion.li>
            ))}
          </ul>
        </div>

        {/* Outlook Summary */}
        <div className="bg-gray-700/30 rounded-lg p-5 border border-gray-600/30">
          <h4 className="text-lg font-bold text-white mb-4 flex items-center">
            <span className="mr-2">📊</span>
            Outlook Summary
          </h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-sm">Short-term (30d):</span>
              <span className={`text-sm font-bold ${
                forecastData.summary.short_term_outlook.trend === 'bullish' ? 'text-green-400' :
                forecastData.summary.short_term_outlook.trend === 'bearish' ? 'text-red-400' : 'text-yellow-400'
              }`}>
                {forecastData.summary.short_term_outlook.trend.toUpperCase()}
                ({forecastData.summary.short_term_outlook.price_change_percent.toFixed(1)}%)
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-sm">Medium-term (60d):</span>
              <span className={`text-sm font-bold ${
                forecastData.summary.medium_term_outlook.trend === 'bullish' ? 'text-green-400' :
                forecastData.summary.medium_term_outlook.trend === 'bearish' ? 'text-red-400' : 'text-yellow-400'
              }`}>
                {forecastData.summary.medium_term_outlook.trend.toUpperCase()}
                ({forecastData.summary.medium_term_outlook.price_change_percent.toFixed(1)}%)
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300 text-sm">Long-term (90d):</span>
              <span className={`text-sm font-bold ${
                forecastData.summary.long_term_outlook.trend === 'bullish' ? 'text-green-400' :
                forecastData.summary.long_term_outlook.trend === 'bearish' ? 'text-red-400' : 'text-yellow-400'
              }`}>
                {forecastData.summary.long_term_outlook.trend.toUpperCase()}
                ({forecastData.summary.long_term_outlook.price_change_percent.toFixed(1)}%)
              </span>
            </div>
            
            <div className="border-t border-gray-600 pt-3 mt-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-300 text-sm font-medium">Overall Trend:</span>
                <span className={`text-sm font-bold px-3 py-1 rounded-full ${
                  forecastData.summary.overall_trend === 'bullish' ? 'bg-green-400/20 text-green-400' :
                  forecastData.summary.overall_trend === 'bearish' ? 'bg-red-400/20 text-red-400' : 'bg-yellow-400/20 text-yellow-400'
                }`}>
                  📈 {forecastData.summary.overall_trend.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-gray-300 text-sm font-medium">Model Confidence:</span>
                <span className="text-cyan-400 font-bold text-sm">
                  {(forecastData.summary.average_confidence * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForecastChart; 