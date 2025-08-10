import yfinance as yf
import pandas as pd
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from loguru import logger
import asyncio
from concurrent.futures import ThreadPoolExecutor

class StockService:
    """
    Stock data service using yfinance
    NOTE: This service is specifically for STOCK data only.
    Cryptocurrency data should be fetched from dedicated crypto APIs.
    """
    
    def __init__(self):
        self.executor = ThreadPoolExecutor(max_workers=4)
    
    async def get_stock_info(self, symbol: str) -> Dict[str, Any]:
        """
        Get comprehensive stock information
        
        Args:
            symbol: Stock symbol (e.g., 'AAPL', 'TSLA', 'GOOGL')
        
        Returns:
            Dictionary containing stock information
        """
        try:
            logger.info(f"📈 Fetching stock info for {symbol}")
            
            # Run yfinance in thread pool to avoid blocking
            loop = asyncio.get_event_loop()
            stock_data = await loop.run_in_executor(
                self.executor,
                self._fetch_stock_data,
                symbol
            )
            
            return stock_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching stock info for {symbol}: {str(e)}")
            raise Exception(f"Failed to fetch stock data for {symbol}: {str(e)}")
    
    def _fetch_stock_data(self, symbol: str) -> Dict[str, Any]:
        """Synchronous function to fetch stock data using yfinance"""
        
        # Create ticker object
        ticker = yf.Ticker(symbol)
        
        # Get stock info
        info = ticker.info
        
        # Get historical data (last 30 days)
        hist = ticker.history(period="1mo")
        
        # Get current price data
        current_price = info.get('currentPrice', 0)
        if current_price == 0:
            # Fallback to last close price
            current_price = hist['Close'].iloc[-1] if not hist.empty else 0
        
        # Calculate 24h change (using last 2 days)
        price_change_24h = 0
        if len(hist) >= 2:
            yesterday_close = hist['Close'].iloc[-2]
            today_close = hist['Close'].iloc[-1]
            price_change_24h = ((today_close - yesterday_close) / yesterday_close) * 100
        
        # Get volume data
        volume_24h = hist['Volume'].iloc[-1] if not hist.empty else 0
        
        # Prepare stock data
        stock_data = {
            "symbol": symbol.upper(),
            "name": info.get('longName', symbol),
            "type": "stock",
            "currentPrice": float(current_price),
            "priceChange24h": float(price_change_24h),
            "marketCap": info.get('marketCap', 0),
            "volume24h": int(volume_24h),
            "high24h": float(hist['High'].iloc[-1]) if not hist.empty else 0,
            "low24h": float(hist['Low'].iloc[-1]) if not hist.empty else 0,
            "sector": info.get('sector', 'Unknown'),
            "industry": info.get('industry', 'Unknown'),
            "country": info.get('country', 'Unknown'),
            "currency": info.get('currency', 'USD'),
            "exchange": info.get('exchange', 'Unknown'),
            "beta": info.get('beta', 0),
            "peRatio": info.get('trailingPE', 0),
            "eps": info.get('trailingEps', 0),
            "dividendYield": info.get('dividendYield', 0),
            "fiftyTwoWeekHigh": info.get('fiftyTwoWeekHigh', 0),
            "fiftyTwoWeekLow": info.get('fiftyTwoWeekLow', 0),
            "avgVolume": info.get('averageVolume', 0),
            "historicalData": self._format_historical_data(hist),
            "lastUpdated": datetime.now().isoformat()
        }
        
        return stock_data
    
    def _format_historical_data(self, hist: pd.DataFrame) -> List[Dict[str, Any]]:
        """Format historical data for API response"""
        if hist.empty:
            return []
        
        historical_data = []
        for date, row in hist.iterrows():
            historical_data.append({
                "date": date.strftime("%Y-%m-%d"),
                "open": float(row['Open']),
                "high": float(row['High']),
                "low": float(row['Low']),
                "close": float(row['Close']),
                "volume": int(row['Volume'])
            })
        
        return historical_data[-30:]  # Return last 30 days
    
    async def get_multiple_stocks(self, symbols: List[str]) -> Dict[str, Dict[str, Any]]:
        """
        Get data for multiple stocks
        
        Args:
            symbols: List of stock symbols
        
        Returns:
            Dictionary with symbol as key and stock data as value
        """
        try:
            logger.info(f"📊 Fetching data for multiple stocks: {symbols}")
            
            # Create tasks for concurrent execution
            tasks = [self.get_stock_info(symbol) for symbol in symbols]
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Process results
            stock_data = {}
            for i, result in enumerate(results):
                symbol = symbols[i]
                if isinstance(result, Exception):
                    logger.error(f"❌ Error fetching {symbol}: {str(result)}")
                    stock_data[symbol] = {"error": str(result)}
                else:
                    stock_data[symbol] = result
            
            return stock_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching multiple stocks: {str(e)}")
            raise Exception(f"Failed to fetch multiple stocks: {str(e)}")
    
    async def search_stocks(self, query: str) -> List[Dict[str, Any]]:
        """
        Search for stocks by name or symbol
        
        Args:
            query: Search query
        
        Returns:
            List of matching stocks
        """
        try:
            logger.info(f"🔍 Searching stocks for query: {query}")
            
            # For now, return some popular stocks that match the query
            # In a real implementation, you might use a stock symbol API
            popular_stocks = [
                {"symbol": "AAPL", "name": "Apple Inc.", "sector": "Technology"},
                {"symbol": "GOOGL", "name": "Alphabet Inc.", "sector": "Technology"},
                {"symbol": "MSFT", "name": "Microsoft Corporation", "sector": "Technology"},
                {"symbol": "TSLA", "name": "Tesla, Inc.", "sector": "Automotive"},
                {"symbol": "AMZN", "name": "Amazon.com, Inc.", "sector": "E-commerce"},
                {"symbol": "META", "name": "Meta Platforms, Inc.", "sector": "Technology"},
                {"symbol": "NVDA", "name": "NVIDIA Corporation", "sector": "Technology"},
                {"symbol": "NFLX", "name": "Netflix, Inc.", "sector": "Entertainment"},
                {"symbol": "AMD", "name": "Advanced Micro Devices", "sector": "Technology"},
                {"symbol": "PYPL", "name": "PayPal Holdings, Inc.", "sector": "Financial Services"}
            ]
            
            # Filter stocks based on query
            query_lower = query.lower()
            matching_stocks = [
                stock for stock in popular_stocks
                if query_lower in stock["symbol"].lower() or query_lower in stock["name"].lower()
            ]
            
            return matching_stocks[:10]  # Return top 10 matches
            
        except Exception as e:
            logger.error(f"❌ Error searching stocks: {str(e)}")
            raise Exception(f"Failed to search stocks: {str(e)}")
    
    async def get_stock_data_for_forecasting(self, symbol: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Get stock data with extended historical data for forecasting
        Always fetches at least 3 months of data to ensure Prophet has enough data points
        
        Args:
            symbol: Stock symbol (e.g., 'AAPL', 'TSLA', 'GOOGL')
            timeframe: Display timeframe (used for analysis context)
        
        Returns:
            Dictionary containing stock data with extended historical prices for forecasting
        """
        try:
            logger.info(f"📈 Fetching extended stock data for forecasting: {symbol}")
            
            # Run yfinance in thread pool to avoid blocking
            loop = asyncio.get_event_loop()
            stock_data = await loop.run_in_executor(
                self.executor,
                self._fetch_extended_stock_data,
                symbol,
                timeframe
            )
            
            return stock_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching extended stock data for {symbol}: {str(e)}")
            raise Exception(f"Failed to fetch extended stock data for {symbol}: {str(e)}")
    
    def _fetch_extended_stock_data(self, symbol: str, timeframe: str) -> Dict[str, Any]:
        """Fetch stock data with extended historical data for forecasting"""
        
        # Create ticker object
        ticker = yf.Ticker(symbol)
        
        # Get stock info
        info = ticker.info
        
        # Always fetch at least 6 months of data for reliable forecasting
        # Use longer periods for better model training
        extended_period_map = {
            '1d': '6mo',   # 6 months for 1-day analysis
            '7d': '1y',    # 1 year for 7-day analysis  
            '30d': '2y',   # 2 years for 30-day analysis
            '90d': '3y',   # 3 years for 90-day analysis
            '1y': '5y'     # 5 years for 1-year analysis
        }
        
        # Get extended historical data for forecasting
        extended_period = extended_period_map.get(timeframe, '1y')
        extended_hist = ticker.history(period=extended_period)
        
        # Also get the display timeframe data for current analysis
        display_period_map = {
            '1d': '2d',    # Need 2 days to calculate 1d change
            '7d': '1mo',   # 1 month to get 7 days
            '30d': '3mo',  # 3 months to get 30 days
            '90d': '6mo',  # 6 months to get 90 days
            '1y': '2y'     # 2 years to get 1 year
        }
        
        display_period = display_period_map.get(timeframe, '1mo')
        display_hist = ticker.history(period=display_period)
        
        # Filter display data to exact timeframe
        if timeframe == '1d':
            display_hist = display_hist.tail(2)  # Last 2 days
        elif timeframe == '7d':
            display_hist = display_hist.tail(7)  # Last 7 days
        elif timeframe == '30d':
            display_hist = display_hist.tail(30)  # Last 30 days
        elif timeframe == '90d':
            display_hist = display_hist.tail(90)  # Last 90 days
        elif timeframe == '1y':
            display_hist = display_hist.tail(252)  # Last 252 trading days (1 year)
        
        # Get current price data
        current_price = info.get('currentPrice', 0)
        if current_price == 0:
            current_price = extended_hist['Close'].iloc[-1] if not extended_hist.empty else 0
        
        # Calculate change based on display timeframe
        price_change = 0
        if len(display_hist) >= 2:
            start_price = display_hist['Close'].iloc[0]
            end_price = display_hist['Close'].iloc[-1]
            price_change = ((end_price - start_price) / start_price) * 100
        
        # Get volume data
        volume = extended_hist['Volume'].iloc[-1] if not extended_hist.empty else 0
        
        # Prepare stock data with extended historical data for forecasting
        stock_data = {
            "symbol": symbol.upper(),
            "company_name": info.get('longName', symbol),
            "current_price": float(current_price),
            "daily_change": float(price_change),
            "volume": int(volume),
            "market_cap": info.get('marketCap', 0),
            "timeframe": timeframe,
            
            # Display data (for charts and current analysis)
            "historical_data": [float(price) for price in display_hist['Close'].tolist()],
            "historical_dates": [date.strftime("%Y-%m-%d") for date in display_hist.index],
            
            # Extended data (for forecasting)
            "extended_historical_data": [float(price) for price in extended_hist['Close'].tolist()],
            "extended_historical_dates": [date.strftime("%Y-%m-%d") for date in extended_hist.index],
            "extended_data_points": len(extended_hist),
            "display_data_points": len(display_hist),
            
            # Additional info for forecasting
            "sector": info.get('sector', 'Unknown'),
            "industry": info.get('industry', 'Unknown'),
            "beta": info.get('beta', 0),
            "fifty_two_week_high": info.get('fiftyTwoWeekHigh', 0),
            "fifty_two_week_low": info.get('fiftyTwoWeekLow', 0),
            
            "agent_status": "completed",
            "forecasting_ready": len(extended_hist) >= 30,  # Flag if we have enough data for forecasting
            "last_updated": datetime.now().isoformat()
        }
        
        return stock_data

    async def get_stock_data(self, symbol: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Get stock data with historical data for specified timeframe
        
        Args:
            symbol: Stock symbol (e.g., 'AAPL', 'TSLA', 'GOOGL')
            timeframe: Time period ('1d', '7d', '30d', '90d', '1y')
        
        Returns:
            Dictionary containing stock data with historical prices
        """
        try:
            logger.info(f"📈 Fetching stock data for {symbol} with {timeframe} timeframe")
            
            # Run yfinance in thread pool to avoid blocking
            loop = asyncio.get_event_loop()
            stock_data = await loop.run_in_executor(
                self.executor,
                self._fetch_stock_data_with_timeframe,
                symbol,
                timeframe
            )
            
            return stock_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching stock data for {symbol}: {str(e)}")
            raise Exception(f"Failed to fetch stock data for {symbol}: {str(e)}")
    
    def _fetch_stock_data_with_timeframe(self, symbol: str, timeframe: str) -> Dict[str, Any]:
        """Synchronous function to fetch stock data with specific timeframe"""
        
        # Create ticker object
        ticker = yf.Ticker(symbol)
        
        # Get stock info
        info = ticker.info
        
        # Map timeframe to yfinance period
        period_map = {
            '1d': '2d',    # Need 2 days to calculate 1d change
            '7d': '1mo',   # 1 month to get 7 days
            '30d': '3mo',  # 3 months to get 30 days
            '90d': '6mo',  # 6 months to get 90 days
            '1y': '2y'     # 2 years to get 1 year
        }
        
        period = period_map.get(timeframe, '1mo')
        
        # Get historical data
        hist = ticker.history(period=period)
        
        # Filter to exact timeframe
        if timeframe == '1d':
            hist = hist.tail(2)  # Last 2 days
        elif timeframe == '7d':
            hist = hist.tail(7)  # Last 7 days
        elif timeframe == '30d':
            hist = hist.tail(30)  # Last 30 days
        elif timeframe == '90d':
            hist = hist.tail(90)  # Last 90 days
        elif timeframe == '1y':
            hist = hist.tail(252)  # Last 252 trading days (1 year)
        
        # Get current price data
        current_price = info.get('currentPrice', 0)
        if current_price == 0:
            # Fallback to last close price
            current_price = hist['Close'].iloc[-1] if not hist.empty else 0
        
        # Calculate change based on timeframe
        price_change = 0
        if len(hist) >= 2:
            start_price = hist['Close'].iloc[0]
            end_price = hist['Close'].iloc[-1]
            price_change = ((end_price - start_price) / start_price) * 100
        
        # Get volume data
        volume = hist['Volume'].iloc[-1] if not hist.empty else 0
        
        # Prepare stock data for multi-agent system
        stock_data = {
            "symbol": symbol.upper(),
            "company_name": info.get('longName', symbol),
            "current_price": float(current_price),
            "daily_change": float(price_change),
            "volume": int(volume),
            "market_cap": info.get('marketCap', 0),
            "historical_data": [float(price) for price in hist['Close'].tolist()],
            "historical_dates": [date.strftime("%Y-%m-%d") for date in hist.index],
            "timeframe": timeframe,
            "agent_status": "completed"
        }
        
        return stock_data

    def is_stock_symbol(self, symbol: str) -> bool:
        """
        Check if a symbol is likely a stock symbol
        
        Args:
            symbol: Symbol to check
        
        Returns:
            True if likely a stock symbol, False otherwise
        """
        # Common crypto symbols that should NOT be handled by this service
        crypto_symbols = {
            'BTC', 'ETH', 'ADA', 'DOT', 'SOL', 'MATIC', 'LINK', 'UNI', 'AVAX', 'ATOM',
            'BNB', 'XRP', 'DOGE', 'SHIB', 'LTC', 'BCH', 'ETC', 'MANA', 'SAND', 'CRO'
        }
        
        symbol_upper = symbol.upper()
        
        # If it's a known crypto symbol, it's not a stock
        if symbol_upper in crypto_symbols:
            return False
        
        # If it's a typical stock symbol format, it's likely a stock
        # Stock symbols are usually 1-5 characters, all letters
        if len(symbol) <= 5 and symbol.isalpha():
            return True
        
        return False

# Create service instance
stock_service = StockService() 