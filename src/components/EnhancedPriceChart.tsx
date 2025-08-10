import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PriceDataPoint {
  time: string;
  price: number;
  volume: number;
}

interface EnhancedPriceChartProps {
  data: PriceDataPoint[];
  currentPrice: number;
  change24h: number;
  high24h: number;
  low24h: number;
  symbol: string;
}

interface TooltipData {
  time: string;
  price: number;
  volume: number;
  x: number;
  y: number;
}

const EnhancedPriceChart: React.FC<EnhancedPriceChartProps> = ({
  data,
  currentPrice,
  change24h,
  high24h,
  low24h,
  symbol
}) => {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  const formatPrice = (price: number): string => {
    if (price < 1) {
      return `$${price.toFixed(4)}`;
    }
    return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatVolume = (volume: number): string => {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    }
    if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    }
    return `$${(volume / 1e3).toFixed(2)}K`;
  };

  const maxPrice = Math.max(...data.map(d => d.price));
  const minPrice = Math.min(...data.map(d => d.price));
  const priceRange = maxPrice - minPrice;

  const handleMouseMove = (event: React.MouseEvent, dataPoint: PriceDataPoint, index: number) => {
    if (!chartRef.current) return;

    const rect = chartRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    setTooltip({
      time: dataPoint.time,
      price: dataPoint.price,
      volume: dataPoint.volume,
      x,
      y
    });
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  const getBarColor = (price: number, index: number) => {
    if (index === 0) return 'bg-cyan-500';
    const prevPrice = data[index - 1]?.price || price;
    return price >= prevPrice ? 'bg-green-500' : 'bg-red-500';
  };

  return (
    <div className="bg-black rounded-lg p-4 h-96 relative">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <div className="text-3xl font-bold text-white">{formatPrice(currentPrice)}</div>
          <div className={`text-sm font-medium ${change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}% (24h)
          </div>
        </div>
        <div className="text-right text-sm text-gray-300 font-medium">
          <div>24h High: <span className="text-green-400">{formatPrice(high24h)}</span></div>
          <div>24h Low: <span className="text-red-400">{formatPrice(low24h)}</span></div>
        </div>
      </div>
      
      {/* Chart Area */}
      <div ref={chartRef} className="h-64 relative">
        {/* Price Chart */}
        <div className="h-full flex items-end justify-between space-x-1">
          {data.map((dataPoint, index) => {
            const heightPercentage = priceRange > 0 ? ((dataPoint.price - minPrice) / priceRange) * 100 : 50;
            return (
              <div
                key={index}
                className={`flex-1 rounded-t cursor-pointer transition-all duration-200 hover:opacity-80 ${getBarColor(dataPoint.price, index)}`}
                style={{ height: `${Math.max(heightPercentage, 5)}%` }}
                onMouseMove={(e) => handleMouseMove(e, dataPoint, index)}
                onMouseLeave={handleMouseLeave}
              />
            );
          })}
        </div>

        {/* Price Grid Lines */}
        <div className="absolute inset-0 pointer-events-none">
          {[25, 50, 75].map((percentage) => (
            <div
              key={percentage}
              className="absolute w-full border-t border-gray-700/30"
              style={{ top: `${100 - percentage}%` }}
            />
          ))}
        </div>

        {/* Price Labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-400 -ml-12">
          <span>{formatPrice(maxPrice)}</span>
          <span>{formatPrice((maxPrice + minPrice) / 2)}</span>
          <span>{formatPrice(minPrice)}</span>
        </div>
      </div>
      
      {/* Time Labels */}
      <div className="flex justify-between text-sm text-gray-300 font-medium mt-2">
        <span>{data[0]?.time || '00:00'}</span>
        <span>{data[Math.floor(data.length / 2)]?.time || '12:00'}</span>
        <span>{data[data.length - 1]?.time || '24:00'}</span>
      </div>

      {/* Enhanced Tooltip */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute z-10 bg-gray-900 border border-gray-600 rounded-lg p-3 shadow-xl"
            style={{
              left: Math.min(tooltip.x + 10, (chartRef.current?.clientWidth || 0) - 200),
              top: Math.max(tooltip.y - 80, 10),
            }}
          >
            <div className="text-white font-medium mb-1">
              {symbol} at {tooltip.time}
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Price:</span>
                <span className="text-cyan-400 font-medium">{formatPrice(tooltip.price)}</span>
              </div>
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Volume:</span>
                <span className="text-green-400 font-medium">{formatVolume(tooltip.volume)}</span>
              </div>
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Change:</span>
                <span className={`font-medium ${
                  tooltip.price >= currentPrice ? 'text-green-400' : 'text-red-400'
                }`}>
                  {tooltip.price >= currentPrice ? '+' : ''}
                  {(((tooltip.price - currentPrice) / currentPrice) * 100).toFixed(2)}%
                </span>
              </div>
            </div>
            
            {/* Tooltip Arrow */}
            <div
              className="absolute w-2 h-2 bg-gray-900 border-b border-r border-gray-600 transform rotate-45"
              style={{
                left: '10px',
                top: '-4px',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EnhancedPriceChart; 