import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';

interface StockChartProps {
  symbol: string;
  historicalData: number[];
  historicalDates: string[];
  currentPrice: number;
  priceChange: number;
  timeframe: string;
}

const StockChart: React.FC<StockChartProps> = ({
  symbol,
  historicalData,
  historicalDates,
  currentPrice,
  priceChange,
  timeframe
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<{
    index: number;
    price: number;
    date: string;
    x: number;
    y: number;
  } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  if (!historicalData || historicalData.length === 0) {
    return (
      <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700">
        <h3 className="text-xl font-bold text-white mb-4">Price Chart - {symbol}</h3>
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">No chart data available</p>
        </div>
      </div>
    );
  }

  // Calculate chart dimensions
  const chartWidth = 800;
  const chartHeight = 300;
  const leftPadding = 80; // Increased for price labels
  const rightPadding = 40;
  const topPadding = 40;
  const bottomPadding = 50;
  const innerWidth = chartWidth - leftPadding - rightPadding;
  const innerHeight = chartHeight - topPadding - bottomPadding;

  // Find min and max values for scaling
  const minPrice = Math.min(...historicalData);
  const maxPrice = Math.max(...historicalData);
  const priceRange = maxPrice - minPrice;

  // Create SVG path for the price line
  const createPath = () => {
    if (historicalData.length < 2) return '';

    const points = historicalData.map((price, index) => {
      const x = leftPadding + (index / (historicalData.length - 1)) * innerWidth;
      const y = topPadding + ((maxPrice - price) / priceRange) * innerHeight;
      return `${x},${y}`;
    });

    return `M${points.join(' L')}`;
  };

  // Create gradient fill area
  const createAreaPath = () => {
    if (historicalData.length < 2) return '';

    const points = historicalData.map((price, index) => {
      const x = leftPadding + (index / (historicalData.length - 1)) * innerWidth;
      const y = topPadding + ((maxPrice - price) / priceRange) * innerHeight;
      return `${x},${y}`;
    });

    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    const lastX = lastPoint.split(',')[0];
    const firstX = firstPoint.split(',')[0];

    return `M${firstX},${chartHeight - bottomPadding} L${points.join(' L')} L${lastX},${chartHeight - bottomPadding} Z`;
  };

  const getTimeframeLabel = (timeframe: string) => {
    switch (timeframe) {
      case '1d': return 'Last 24 Hours';
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      case '90d': return 'Last 90 Days';
      case '1y': return 'Last Year';
      default: return 'Price History';
    }
  };

  const formatPrice = (price: number) => {
    return price.toFixed(2);
  };

  const formatDate = (dateStr: string, index: number) => {
    if (timeframe === '1d') {
      // For 1 day, show time
      const date = new Date(dateStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      // For other timeframes, show date
      const date = new Date(dateStr);
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const formatDateForTooltip = (dateStr: string) => {
    const date = new Date(dateStr);
    if (timeframe === '1d') {
      return date.toLocaleString([], { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return date.toLocaleDateString([], { 
        weekday: 'short',
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      });
    }
  };

  // Generate price intervals for Y-axis
  const generatePriceIntervals = (min: number, max: number, count: number = 5) => {
    const range = max - min;
    const step = range / (count - 1);
    const intervals = [];
    
    for (let i = 0; i < count; i++) {
      intervals.push(min + (step * i));
    }
    
    return intervals;
  };

  // Generate date intervals for X-axis
  const generateDateIntervals = () => {
    if (historicalDates.length <= 6) {
      return historicalDates.map((date, index) => ({ date, index }));
    }
    
    const intervals = [];
    const step = Math.floor(historicalDates.length / 5);
    
    for (let i = 0; i < historicalDates.length; i += step) {
      intervals.push({ date: historicalDates[i], index: i });
    }
    
    // Always include the last point
    if (intervals[intervals.length - 1].index !== historicalDates.length - 1) {
      intervals.push({ 
        date: historicalDates[historicalDates.length - 1], 
        index: historicalDates.length - 1 
      });
    }
    
    return intervals;
  };

  const priceIntervals = generatePriceIntervals(minPrice, maxPrice);
  const dateIntervals = generateDateIntervals();

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    
    const rect = svgRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Convert mouse position to data index
    const dataIndex = Math.round(((x - leftPadding) / innerWidth) * (historicalData.length - 1));
    
    if (dataIndex >= 0 && dataIndex < historicalData.length) {
      const price = historicalData[dataIndex];
      const date = historicalDates[dataIndex] || '';
      const pointX = leftPadding + (dataIndex / (historicalData.length - 1)) * innerWidth;
      const pointY = topPadding + ((maxPrice - price) / priceRange) * innerHeight;
      
      setHoveredPoint({
        index: dataIndex,
        price,
        date,
        x: pointX,
        y: pointY
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
    >
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-bold text-white">{symbol} Price Chart</h3>
          <p className="text-gray-400">{getTimeframeLabel(timeframe)}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-white">${formatPrice(currentPrice)}</p>
          <p className={`text-sm font-medium ${priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
          </p>
        </div>
      </div>

      <div className="relative">
        <svg 
          ref={svgRef}
          width={chartWidth} 
          height={chartHeight} 
          className="w-full h-auto cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* Gradient definition */}
          <defs>
            <linearGradient id="priceGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={priceChange >= 0 ? "#10b981" : "#ef4444"} stopOpacity="0.3" />
              <stop offset="100%" stopColor={priceChange >= 0 ? "#10b981" : "#ef4444"} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <g className="opacity-20">
            {/* Horizontal grid lines with price intervals */}
            {priceIntervals.map((price, index) => {
              const y = topPadding + ((maxPrice - price) / priceRange) * innerHeight;
              return (
                <line
                  key={index}
                  x1={leftPadding}
                  y1={y}
                  x2={chartWidth - rightPadding}
                  y2={y}
                  stroke="#6b7280"
                  strokeWidth="1"
                />
              );
            })}
            {/* Vertical grid lines with date intervals */}
            {dateIntervals.map((interval, index) => {
              const x = leftPadding + (interval.index / (historicalData.length - 1)) * innerWidth;
              return (
                <line
                  key={index}
                  x1={x}
                  y1={topPadding}
                  x2={x}
                  y2={chartHeight - bottomPadding}
                  stroke="#6b7280"
                  strokeWidth="1"
                />
              );
            })}
          </g>

          {/* Area fill */}
          <path
            d={createAreaPath()}
            fill="url(#priceGradient)"
          />

          {/* Price line */}
          <path
            d={createPath()}
            stroke={priceChange >= 0 ? "#10b981" : "#ef4444"}
            strokeWidth="2"
            fill="none"
          />

          {/* Price labels */}
          <g className="text-xs fill-gray-400">
            {priceIntervals.map((price, index) => {
              const y = topPadding + ((maxPrice - price) / priceRange) * innerHeight;
              return (
                <text key={index} x={leftPadding - 10} y={y + 4} textAnchor="end">
                  ${formatPrice(price)}
                </text>
              );
            })}
          </g>

          {/* Date labels */}
          <g className="text-xs fill-gray-400">
            {dateIntervals.map((interval, index) => {
              const x = leftPadding + (interval.index / (historicalData.length - 1)) * innerWidth;
              return (
                <text key={index} x={x} y={chartHeight - 10} textAnchor="middle">
                  {formatDate(interval.date, interval.index)}
                </text>
              );
            })}
          </g>

          {/* Hover point and lines */}
          {hoveredPoint && (
            <g>
              {/* Crosshair lines */}
              <line
                x1={leftPadding}
                y1={hoveredPoint.y}
                x2={chartWidth - rightPadding}
                y2={hoveredPoint.y}
                stroke="#60a5fa"
                strokeWidth="1"
                strokeDasharray="4,4"
                opacity="0.7"
              />
              <line
                x1={hoveredPoint.x}
                y1={topPadding}
                x2={hoveredPoint.x}
                y2={chartHeight - bottomPadding}
                stroke="#60a5fa"
                strokeWidth="1"
                strokeDasharray="4,4"
                opacity="0.7"
              />
              
              {/* Hover point */}
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.y}
                r="4"
                fill={priceChange >= 0 ? "#10b981" : "#ef4444"}
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* Tooltip */}
        {hoveredPoint && (
          <div 
            className="absolute z-10 bg-gray-800 border border-gray-600 rounded-lg p-3 shadow-lg pointer-events-none"
            style={{
              left: hoveredPoint.x + 10,
              top: hoveredPoint.y - 60,
              transform: hoveredPoint.x > chartWidth - 150 ? 'translateX(-100%)' : 'none'
            }}
          >
            <div className="text-white text-sm font-semibold">
              ${formatPrice(hoveredPoint.price)}
            </div>
            <div className="text-gray-400 text-xs">
              {formatDateForTooltip(hoveredPoint.date)}
            </div>
          </div>
        )}
      </div>

      {/* Chart statistics */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-700/50 rounded-lg p-3">
          <p className="text-xs text-gray-400">High</p>
          <p className="text-sm font-semibold text-white">${formatPrice(maxPrice)}</p>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-3">
          <p className="text-xs text-gray-400">Low</p>
          <p className="text-sm font-semibold text-white">${formatPrice(minPrice)}</p>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-3">
          <p className="text-xs text-gray-400">Change</p>
          <p className={`text-sm font-semibold ${priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
          </p>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-3">
          <p className="text-xs text-gray-400">Points</p>
          <p className="text-sm font-semibold text-white">{historicalData.length}</p>
        </div>
      </div>
    </motion.div>
  );
};

export default StockChart; 