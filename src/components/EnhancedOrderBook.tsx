import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface OrderBookEntry {
  price: number;
  amount: number;
}

interface OrderBookData {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
}

interface EnhancedOrderBookProps {
  orderBook: OrderBookData;
  currentPrice: number;
  symbol: string;
}

interface OrderTooltip {
  type: 'bid' | 'ask';
  price: number;
  amount: number;
  total: number;
  x: number;
  y: number;
}

const EnhancedOrderBook: React.FC<EnhancedOrderBookProps> = ({
  orderBook,
  currentPrice,
  symbol
}) => {
  const [tooltip, setTooltip] = useState<OrderTooltip | null>(null);

  const formatPrice = (price: number): string => {
    if (price < 1) {
      return `$${price.toFixed(4)}`;
    }
    return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatAmount = (amount: number): string => {
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(2)}K`;
    }
    return amount.toFixed(4);
  };

  // Calculate cumulative amounts for depth visualization
  const calculateDepth = (orders: OrderBookEntry[]) => {
    let cumulative = 0;
    return orders.map(order => {
      cumulative += order.amount;
      return { ...order, cumulative };
    });
  };

  const bidsWithDepth = calculateDepth(orderBook.bids);
  const asksWithDepth = calculateDepth(orderBook.asks);

  const maxBidDepth = Math.max(...bidsWithDepth.map(b => b.cumulative));
  const maxAskDepth = Math.max(...asksWithDepth.map(a => a.cumulative));
  const maxDepth = Math.max(maxBidDepth, maxAskDepth);

  const handleOrderHover = (
    event: React.MouseEvent,
    type: 'bid' | 'ask',
    order: OrderBookEntry & { cumulative: number }
  ) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const containerRect = (event.currentTarget.closest('.order-book-container') as HTMLElement)?.getBoundingClientRect();
    
    if (!containerRect) return;

    setTooltip({
      type,
      price: order.price,
      amount: order.amount,
      total: order.cumulative,
      x: event.clientX - containerRect.left,
      y: event.clientY - containerRect.top
    });
  };

  const handleMouseLeave = () => {
    setTooltip(null);
  };

  return (
    <div className="order-book-container relative">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">Order Book</h3>
        <div className="text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded">
          ℹ️ Hover for details
        </div>
      </div>
      
      <div className="space-y-4">
        {/* Asks (Sell Orders) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm text-red-400 font-medium">Asks (Sell Orders)</h4>
            <div className="text-xs text-gray-500">Price | Amount | Total</div>
          </div>
          <div className="space-y-1">
            {asksWithDepth.slice(0, 5).reverse().map((ask, index) => {
              const depthPercentage = maxDepth > 0 ? (ask.cumulative / maxDepth) * 100 : 0;
              return (
                <motion.div
                  key={`ask-${index}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="relative cursor-pointer hover:bg-red-500/10 transition-colors rounded px-2 py-1"
                  onMouseMove={(e) => handleOrderHover(e, 'ask', ask)}
                  onMouseLeave={handleMouseLeave}
                >
                  {/* Depth Visualization */}
                  <div
                    className="absolute inset-0 bg-red-500/10 transition-all duration-200"
                    style={{ width: `${depthPercentage}%` }}
                  />
                  
                  {/* Order Data */}
                  <div className="relative flex justify-between text-sm font-medium">
                    <span className="text-red-400">{formatPrice(ask.price)}</span>
                    <span className="text-gray-300">{formatAmount(ask.amount)}</span>
                    <span className="text-gray-500">{formatAmount(ask.cumulative)}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Current Price Spread */}
        <div className="border-t border-b border-gray-600 py-3">
          <div className="text-center">
            <div className="text-sm text-gray-400 mb-1">Current Price</div>
            <div className="text-lg font-bold text-cyan-400">{formatPrice(currentPrice)}</div>
            {orderBook.asks.length > 0 && orderBook.bids.length > 0 && (
              <div className="text-xs text-gray-500 mt-1">
                Spread: {formatPrice(orderBook.asks[0].price - orderBook.bids[0].price)} 
                ({(((orderBook.asks[0].price - orderBook.bids[0].price) / currentPrice) * 100).toFixed(3)}%)
              </div>
            )}
          </div>
        </div>

        {/* Bids (Buy Orders) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm text-green-400 font-medium">Bids (Buy Orders)</h4>
            <div className="text-xs text-gray-500">Price | Amount | Total</div>
          </div>
          <div className="space-y-1">
            {bidsWithDepth.slice(0, 5).map((bid, index) => {
              const depthPercentage = maxDepth > 0 ? (bid.cumulative / maxDepth) * 100 : 0;
              return (
                <motion.div
                  key={`bid-${index}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="relative cursor-pointer hover:bg-green-500/10 transition-colors rounded px-2 py-1"
                  onMouseMove={(e) => handleOrderHover(e, 'bid', bid)}
                  onMouseLeave={handleMouseLeave}
                >
                  {/* Depth Visualization */}
                  <div
                    className="absolute inset-0 bg-green-500/10 transition-all duration-200"
                    style={{ width: `${depthPercentage}%` }}
                  />
                  
                  {/* Order Data */}
                  <div className="relative flex justify-between text-sm font-medium">
                    <span className="text-green-400">{formatPrice(bid.price)}</span>
                    <span className="text-gray-300">{formatAmount(bid.amount)}</span>
                    <span className="text-gray-500">{formatAmount(bid.cumulative)}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Educational Tooltip */}
      <AnimatePresence>
        {tooltip && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute z-20 bg-gray-900 border border-gray-600 rounded-lg p-4 shadow-xl max-w-xs"
            style={{
              left: Math.min(tooltip.x + 10, 250),
              top: Math.max(tooltip.y - 100, 10),
            }}
          >
            <div className="text-white font-medium mb-2">
              {tooltip.type === 'ask' ? '🔴 Sell Order' : '🟢 Buy Order'}
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Price:</span>
                <span className={tooltip.type === 'ask' ? 'text-red-400' : 'text-green-400'}>
                  {formatPrice(tooltip.price)}
                </span>
              </div>
              
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Amount:</span>
                <span className="text-gray-300">{formatAmount(tooltip.amount)} {symbol}</span>
              </div>
              
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Total Value:</span>
                <span className="text-cyan-400">{formatPrice(tooltip.price * tooltip.amount)}</span>
              </div>
              
              <div className="flex justify-between space-x-4">
                <span className="text-gray-400">Cumulative:</span>
                <span className="text-gray-300">{formatAmount(tooltip.total)} {symbol}</span>
              </div>
              
              <div className="border-t border-gray-700 pt-2 mt-2">
                <div className="text-xs text-gray-400">
                  {tooltip.type === 'ask' ? (
                    <>
                      <strong>Sell Order:</strong> Someone wants to sell {formatAmount(tooltip.amount)} {symbol} 
                      at {formatPrice(tooltip.price)} each.
                    </>
                  ) : (
                    <>
                      <strong>Buy Order:</strong> Someone wants to buy {formatAmount(tooltip.amount)} {symbol} 
                      at {formatPrice(tooltip.price)} each.
                    </>
                  )}
                </div>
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

export default EnhancedOrderBook; 