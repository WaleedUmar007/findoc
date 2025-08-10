import React from 'react';
import { motion } from 'framer-motion';

interface SentimentDataPoint {
  timestamp: string;
  sentiment: number; // -1 to 1 scale
  volume: number;
  price: number;
}

interface SentimentChartProps {
  data: SentimentDataPoint[];
  title?: string;
  height?: number;
  showPrice?: boolean;
  showVolume?: boolean;
}

const SentimentChart: React.FC<SentimentChartProps> = ({
  data,
  title = "Sentiment Analysis",
  height = 300,
  showPrice = true,
  showVolume = false
}) => {
  const maxPrice = Math.max(...data.map(d => d.price));
  const minPrice = Math.min(...data.map(d => d.price));
  const maxVolume = Math.max(...data.map(d => d.volume));
  
  const getSentimentColor = (sentiment: number) => {
    if (sentiment > 0.3) return '#10B981'; // green
    if (sentiment > -0.3) return '#F59E0B'; // yellow
    return '#EF4444'; // red
  };

  const getSentimentLabel = (sentiment: number) => {
    if (sentiment > 0.3) return 'Bullish';
    if (sentiment > -0.3) return 'Neutral';
    return 'Bearish';
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
      <h3 className="text-xl font-bold text-white mb-4">{title}</h3>
      
      {/* Chart Container */}
      <div className="relative" style={{ height: `${height}px` }}>
        <svg width="100%" height="100%" className="overflow-visible">
          {/* Grid Lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#374151" strokeWidth="1" opacity="0.3"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          
          {/* Sentiment Line */}
          {data.length > 1 && (
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: "easeInOut" }}
              d={`M ${data.map((point, index) => 
                `${(index / (data.length - 1)) * 100}% ${50 + (point.sentiment * -30)}%`
              ).join(' L ')}`}
              fill="none"
              stroke="#06B6D4"
              strokeWidth="3"
              className="drop-shadow-lg"
            />
          )}
          
          {/* Price Line (if enabled) */}
          {showPrice && data.length > 1 && (
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: "easeInOut", delay: 0.5 }}
              d={`M ${data.map((point, index) => 
                `${(index / (data.length - 1)) * 100}% ${100 - ((point.price - minPrice) / (maxPrice - minPrice)) * 80}%`
              ).join(' L ')}`}
              fill="none"
              stroke="#10B981"
              strokeWidth="2"
              strokeDasharray="5,5"
              opacity="0.7"
            />
          )}
          
          {/* Sentiment Points */}
          {data.map((point, index) => (
            <motion.circle
              key={index}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              cx={`${(index / (data.length - 1)) * 100}%`}
              cy={`${50 + (point.sentiment * -30)}%`}
              r="4"
              fill={getSentimentColor(point.sentiment)}
              className="drop-shadow-md cursor-pointer"
            />
          ))}
        </svg>
        
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-400 -ml-8">
          <span>Bullish</span>
          <span>Neutral</span>
          <span>Bearish</span>
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex items-center justify-between mt-4 text-sm">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-cyan-400 rounded-full"></div>
            <span className="text-gray-300">Sentiment</span>
          </div>
          {showPrice && (
            <div className="flex items-center space-x-2">
              <div className="w-3 h-0.5 bg-green-400"></div>
              <span className="text-gray-300">Price</span>
            </div>
          )}
        </div>
        
        {/* Current Sentiment */}
        {data.length > 0 && (
          <div className="flex items-center space-x-2">
            <span className="text-gray-400">Current:</span>
            <span 
              className="font-semibold"
              style={{ color: getSentimentColor(data[data.length - 1].sentiment) }}
            >
              {getSentimentLabel(data[data.length - 1].sentiment)}
            </span>
          </div>
        )}
      </div>
      
      {/* Volume Bars (if enabled) */}
      {showVolume && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-400 mb-2">Volume Activity</h4>
          <div className="flex items-end space-x-1 h-16">
            {data.map((point, index) => (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                animate={{ height: `${(point.volume / maxVolume) * 100}%` }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                className="bg-purple-500 rounded-t flex-1 min-h-[2px]"
                style={{ opacity: 0.7 }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SentimentChart; 