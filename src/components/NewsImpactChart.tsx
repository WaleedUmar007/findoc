import React from 'react';
import { motion } from 'framer-motion';

interface NewsEvent {
  timestamp: string;
  title: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  impact: 'high' | 'medium' | 'low';
  priceChange: number;
}

interface NewsImpactChartProps {
  events: NewsEvent[];
  title?: string;
  height?: number;
}

const NewsImpactChart: React.FC<NewsImpactChartProps> = ({
  events,
  title = "News Impact Analysis",
  height = 400
}) => {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '#10B981';
      case 'negative': return '#EF4444';
      default: return '#F59E0B';
    }
  };

  const getImpactSize = (impact: string) => {
    switch (impact) {
      case 'high': return 8;
      case 'medium': return 6;
      default: return 4;
    }
  };

  const getImpactOpacity = (impact: string) => {
    switch (impact) {
      case 'high': return 1;
      case 'medium': return 0.7;
      default: return 0.5;
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
      <h3 className="text-xl font-bold text-white mb-4">{title}</h3>
      
      {/* Chart Container */}
      <div className="relative" style={{ height: `${height}px` }}>
        <svg width="100%" height="100%" className="overflow-visible">
          {/* Grid Lines */}
          <defs>
            <pattern id="newsGrid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#374151" strokeWidth="1" opacity="0.2"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#newsGrid)" />
          
          {/* Zero Line */}
          <line
            x1="0"
            y1="50%"
            x2="100%"
            y2="50%"
            stroke="#6B7280"
            strokeWidth="2"
            strokeDasharray="5,5"
            opacity="0.5"
          />
          
          {/* Price Impact Line */}
          {events.length > 1 && (
            <motion.path
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2, ease: "easeInOut" }}
              d={`M ${events.map((event, index) => 
                `${(index / (events.length - 1)) * 100}% ${50 - (event.priceChange * 2)}%`
              ).join(' L ')}`}
              fill="none"
              stroke="#06B6D4"
              strokeWidth="3"
              className="drop-shadow-lg"
            />
          )}
          
          {/* News Events */}
          {events.map((event, index) => (
            <g key={index}>
              {/* Event Point */}
              <motion.circle
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                cx={`${(index / (events.length - 1)) * 100}%`}
                cy={`${50 - (event.priceChange * 2)}%`}
                r={getImpactSize(event.impact)}
                fill={getSentimentColor(event.sentiment)}
                opacity={getImpactOpacity(event.impact)}
                className="drop-shadow-md cursor-pointer"
              />
              
              {/* Impact Lines */}
              {event.impact === 'high' && (
                <motion.line
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.3 }}
                  transition={{ duration: 0.5, delay: index * 0.1 + 0.2 }}
                  x1={`${(index / (events.length - 1)) * 100}%`}
                  y1="0%"
                  x2={`${(index / (events.length - 1)) * 100}%`}
                  y2="100%"
                  stroke={getSentimentColor(event.sentiment)}
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
              )}
            </g>
          ))}
        </svg>
        
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-400 -ml-12">
          <span>+10%</span>
          <span>+5%</span>
          <span>0%</span>
          <span>-5%</span>
          <span>-10%</span>
        </div>
        
        {/* X-axis labels */}
        <div className="absolute bottom-0 left-0 w-full flex justify-between text-xs text-gray-400 -mb-6">
          {events.map((event, index) => (
            <span key={index} className="transform -rotate-45 origin-top-left">
              {event.timestamp}
            </span>
          ))}
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex items-center justify-between mt-6 text-sm">
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-300">Positive News</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="text-gray-300">Negative News</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="text-gray-300">Neutral News</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-4 text-xs">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            <span className="text-gray-400">Low Impact</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span className="text-gray-400">Medium Impact</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-4 h-4 bg-gray-400 rounded-full"></div>
            <span className="text-gray-400">High Impact</span>
          </div>
        </div>
      </div>
      
      {/* News Events List */}
      <div className="mt-6 max-h-40 overflow-y-auto">
        <h4 className="text-sm font-medium text-gray-400 mb-3">Recent Events</h4>
        <div className="space-y-2">
          {events.slice(0, 5).map((event, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="flex items-center justify-between bg-gray-700/30 rounded-lg p-3"
            >
              <div className="flex items-center space-x-3">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: getSentimentColor(event.sentiment) }}
                />
                <div>
                  <p className="text-sm text-white font-medium">{event.title}</p>
                  <p className="text-xs text-gray-400">{event.timestamp}</p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-sm font-bold ${event.priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {event.priceChange >= 0 ? '+' : ''}{event.priceChange.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-400 capitalize">{event.impact} impact</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NewsImpactChart; 