import asyncio
import httpx
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
from loguru import logger
from concurrent.futures import ThreadPoolExecutor
import pandas as pd
import time
from ..core.config import settings

class CryptoService:
    """
    Cryptocurrency data service using CoinGecko API
    Provides comprehensive crypto data for analysis and forecasting
    """
    
    def __init__(self):
        self.base_url = "https://api.coingecko.com/api/v3"
        self.executor = ThreadPoolExecutor(max_workers=4)
        self.rate_limit_delay = 1.2  # Delay between requests for demo API
        self.last_request_time = 0
        self.api_key = settings.COINGECKO_API_KEY
        
        # Log API key status
        if self.api_key:
            logger.info(f"🔑 CoinGecko API key configured: {self.api_key[:10]}...{self.api_key[-4:]}")
        else:
            logger.info("🔓 CoinGecko API key not configured - using free tier")
        
        # Common crypto symbols mapping
        self.symbol_mapping = {
            'BTC': 'bitcoin',
            'ETH': 'ethereum',
            'BNB': 'binancecoin',
            'XRP': 'ripple',
            'ADA': 'cardano',
            'SOL': 'solana',
            'DOT': 'polkadot',
            'DOGE': 'dogecoin',
            'AVAX': 'avalanche-2',
            'SHIB': 'shiba-inu',
            'MATIC': 'matic-network',
            'LTC': 'litecoin',
            'UNI': 'uniswap',
            'LINK': 'chainlink',
            'ATOM': 'cosmos',
            'VET': 'vechain',
            'FIL': 'filecoin',
            'TRX': 'tron',
            'ETC': 'ethereum-classic',
            'XLM': 'stellar',
            'ALGO': 'algorand',
            'MANA': 'decentraland',
            'SAND': 'the-sandbox',
            'CRO': 'crypto-com-chain',
            'NEAR': 'near',
            'APE': 'apecoin',
            'FLOW': 'flow',
            'ICP': 'internet-computer',
            'HBAR': 'hedera-hashgraph',
            'EGLD': 'elrond-erd-2'
        }
    
    async def _rate_limit(self):
        """Implement rate limiting for demo API"""
        current_time = time.time()
        time_since_last = current_time - self.last_request_time
        if time_since_last < self.rate_limit_delay:
            await asyncio.sleep(self.rate_limit_delay - time_since_last)
        self.last_request_time = time.time()
    
    async def _make_request(self, endpoint: str, params: Dict[str, Any] = None) -> Dict[str, Any]:
        """Make HTTP request to CoinGecko API with rate limiting"""
        await self._rate_limit()
        
        url = f"{self.base_url}/{endpoint}"
        
        # Add API key to headers if available
        headers = {}
        if self.api_key:
            headers['x-cg-demo-api-key'] = self.api_key
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                logger.info(f"🌐 Making CoinGecko API request to: {endpoint}")
                response = await client.get(url, params=params, headers=headers)
                response.raise_for_status()
                logger.info(f"✅ CoinGecko API request successful: {endpoint}")
                return response.json()
            except httpx.HTTPError as e:
                logger.error(f"❌ HTTP error for {endpoint}: {e}")
                if hasattr(e, 'response') and e.response is not None:
                    logger.error(f"Response status: {e.response.status_code}")
                    logger.error(f"Response body: {e.response.text}")
                raise Exception(f"API request failed: {e}")
            except Exception as e:
                logger.error(f"❌ Request error for {endpoint}: {e}")
                raise Exception(f"Request failed: {e}")
    
    def _resolve_crypto_id(self, symbol_or_name: str) -> str:
        """
        Resolve crypto symbol or name to CoinGecko ID
        
        Args:
            symbol_or_name: Crypto symbol (BTC) or name (Bitcoin)
            
        Returns:
            CoinGecko ID for the cryptocurrency
        """
        # Convert to uppercase for symbol matching
        symbol_upper = symbol_or_name.upper()
        
        # Check if it's a known symbol
        if symbol_upper in self.symbol_mapping:
            return self.symbol_mapping[symbol_upper]
        
        # Convert to lowercase for name matching (CoinGecko IDs are lowercase)
        name_lower = symbol_or_name.lower().replace(' ', '-')
        
        # Common name mappings
        name_mappings = {
            'bitcoin': 'bitcoin',
            'ethereum': 'ethereum',
            'binance-coin': 'binancecoin',
            'ripple': 'ripple',
            'cardano': 'cardano',
            'solana': 'solana',
            'polkadot': 'polkadot',
            'dogecoin': 'dogecoin',
            'avalanche': 'avalanche-2',
            'shiba-inu': 'shiba-inu',
            'polygon': 'matic-network',
            'litecoin': 'litecoin',
            'uniswap': 'uniswap',
            'chainlink': 'chainlink',
            'cosmos': 'cosmos',
            'vechain': 'vechain',
            'filecoin': 'filecoin',
            'tron': 'tron',
            'ethereum-classic': 'ethereum-classic',
            'stellar': 'stellar',
            'algorand': 'algorand',
            'decentraland': 'decentraland',
            'the-sandbox': 'the-sandbox',
            'crypto-com-coin': 'crypto-com-chain',
            'near-protocol': 'near',
            'apecoin': 'apecoin',
            'flow': 'flow',
            'internet-computer': 'internet-computer',
            'hedera': 'hedera-hashgraph',
            'elrond': 'elrond-erd-2'
        }
        
        if name_lower in name_mappings:
            return name_mappings[name_lower]
        
        # If not found, return as-is (might be a valid CoinGecko ID)
        return name_lower
    
    async def get_crypto_info(self, symbol_or_name: str) -> Dict[str, Any]:
        """
        Get comprehensive cryptocurrency information
        
        Args:
            symbol_or_name: Crypto symbol (BTC) or name (Bitcoin)
        
        Returns:
            Dictionary containing crypto information
        """
        try:
            logger.info(f"🪙 Fetching crypto info for {symbol_or_name}")
            
            # Resolve to CoinGecko ID
            crypto_id = self._resolve_crypto_id(symbol_or_name)
            
            # Get detailed coin information
            coin_data = await self._make_request(
                f"coins/{crypto_id}",
                params={
                    "localization": "false",
                    "tickers": "false",
                    "market_data": "true",
                    "community_data": "false",
                    "developer_data": "false",
                    "sparkline": "false"
                }
            )
            
            # Format the data
            formatted_data = self._format_crypto_data(coin_data)
            
            logger.info(f"✅ Successfully fetched crypto info for {symbol_or_name}")
            return formatted_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching crypto info for {symbol_or_name}: {str(e)}")
            raise Exception(f"Failed to fetch crypto data for {symbol_or_name}: {str(e)}")
    
    def _format_crypto_data(self, coin_data: Dict[str, Any]) -> Dict[str, Any]:
        """Format CoinGecko API response to match our expected structure"""
        try:
            market_data = coin_data.get('market_data', {})
            
            # Extract current price information
            current_price = market_data.get('current_price', {}).get('usd', 0)
            market_cap = market_data.get('market_cap', {}).get('usd', 0)
            volume_24h = market_data.get('total_volume', {}).get('usd', 0)
            
            # Price changes
            price_change_24h = market_data.get('price_change_24h', 0)
            price_change_percentage_24h = market_data.get('price_change_percentage_24h', 0)
            price_change_percentage_7d = market_data.get('price_change_percentage_7d', 0)
            price_change_percentage_30d = market_data.get('price_change_percentage_30d', 0)
            
            # Market stats
            market_cap_rank = market_data.get('market_cap_rank', 0)
            circulating_supply = market_data.get('circulating_supply', 0)
            total_supply = market_data.get('total_supply', 0)
            max_supply = market_data.get('max_supply', 0)
            
            # All-time high/low
            ath = market_data.get('ath', {}).get('usd', 0)
            ath_change_percentage = market_data.get('ath_change_percentage', {}).get('usd', 0)
            ath_date = market_data.get('ath_date', {}).get('usd', '')
            
            atl = market_data.get('atl', {}).get('usd', 0)
            atl_change_percentage = market_data.get('atl_change_percentage', {}).get('usd', 0)
            atl_date = market_data.get('atl_date', {}).get('usd', '')
            
            formatted_data = {
                'symbol': coin_data.get('symbol', '').upper(),
                'name': coin_data.get('name', ''),
                'id': coin_data.get('id', ''),
                'current_price': current_price,
                'market_cap': market_cap,
                'market_cap_rank': market_cap_rank,
                'volume_24h': volume_24h,
                'price_change_24h': price_change_24h,
                'price_change_percentage_24h': price_change_percentage_24h,
                'price_change_percentage_7d': price_change_percentage_7d,
                'price_change_percentage_30d': price_change_percentage_30d,
                'circulating_supply': circulating_supply,
                'total_supply': total_supply,
                'max_supply': max_supply,
                'ath': ath,
                'ath_change_percentage': ath_change_percentage,
                'ath_date': ath_date,
                'atl': atl,
                'atl_change_percentage': atl_change_percentage,
                'atl_date': atl_date,
                'last_updated': market_data.get('last_updated', ''),
                'description': coin_data.get('description', {}).get('en', ''),
                'homepage': coin_data.get('links', {}).get('homepage', []),
                'blockchain_site': coin_data.get('links', {}).get('blockchain_site', []),
                'image': coin_data.get('image', {}).get('large', ''),
                'data_type': 'crypto'
            }
            
            return formatted_data
            
        except Exception as e:
            logger.error(f"Error formatting crypto data: {e}")
            raise Exception(f"Failed to format crypto data: {e}")
    
    async def get_crypto_historical_data(self, symbol_or_name: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Get historical price data for cryptocurrency
        
        Args:
            symbol_or_name: Crypto symbol or name
            timeframe: Time period (7d, 30d, 90d, 180d, 1y, 2y, 5y, max)
        
        Returns:
            Dictionary containing historical data
        """
        try:
            logger.info(f"📊 Fetching historical data for {symbol_or_name} ({timeframe})")
            
            # Resolve to CoinGecko ID
            crypto_id = self._resolve_crypto_id(symbol_or_name)
            
            # Convert timeframe to days
            days_mapping = {
                '7d': 7,
                '30d': 30,
                '90d': 90,
                '180d': 180,
                '1y': 365,
                '2y': 730,
                '5y': 1825,
                'max': 'max'
            }
            
            days = days_mapping.get(timeframe, 7)
            
            # Get historical market data - remove interval parameter for demo API compatibility
            params = {
                "vs_currency": "usd",
                "days": days
            }
            
            # Only add interval for longer periods where it's supported
            if isinstance(days, int) and days > 90:
                params["interval"] = "daily"
            
            historical_data = await self._make_request(
                f"coins/{crypto_id}/market_chart",
                params=params
            )
            
            # Format historical data
            formatted_data = self._format_historical_data(historical_data, timeframe)
            
            logger.info(f"✅ Successfully fetched historical data for {symbol_or_name}")
            return formatted_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching historical data for {symbol_or_name}: {str(e)}")
            raise Exception(f"Failed to fetch historical data for {symbol_or_name}: {str(e)}")
    
    def _format_historical_data(self, data: Dict[str, Any], timeframe: str) -> Dict[str, Any]:
        """Format historical data for analysis"""
        try:
            prices = data.get('prices', [])
            volumes = data.get('total_volumes', [])
            market_caps = data.get('market_caps', [])
            
            # Convert to lists
            historical_dates = []
            historical_prices = []
            historical_volumes = []
            historical_market_caps = []
            
            for i, price_data in enumerate(prices):
                timestamp = price_data[0]
                price = price_data[1]
                
                # Convert timestamp to date
                date = datetime.fromtimestamp(timestamp / 1000).strftime('%Y-%m-%d')
                historical_dates.append(date)
                historical_prices.append(price)
                
                # Add volume and market cap if available
                if i < len(volumes):
                    historical_volumes.append(volumes[i][1])
                if i < len(market_caps):
                    historical_market_caps.append(market_caps[i][1])
            
            return {
                'timeframe': timeframe,
                'dates': historical_dates,
                'prices': historical_prices,
                'volumes': historical_volumes,
                'market_caps': historical_market_caps,
                'data_points': len(historical_prices),
                'extended_historical_data': historical_prices,
                'extended_historical_dates': historical_dates
            }
            
        except Exception as e:
            logger.error(f"Error formatting historical data: {e}")
            raise Exception(f"Failed to format historical data: {e}")
    
    async def get_crypto_data_for_forecasting(self, symbol_or_name: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Get crypto data optimized for forecasting with extended historical data
        
        Args:
            symbol_or_name: Crypto symbol or name
            timeframe: Analysis timeframe
        
        Returns:
            Dictionary containing crypto data with extended historical data
        """
        try:
            logger.info(f"🔮 Fetching crypto data for forecasting: {symbol_or_name}")
            
            # For forecasting, we need more historical data
            # Use longer periods to get better predictions
            forecasting_timeframe_map = {
                '7d': '1y',    # For 7-day analysis, get 1 year of data
                '30d': '2y',   # For 30-day analysis, get 2 years of data
                '90d': '5y',   # For 90-day analysis, get 5 years of data
                '180d': '5y',  # For 180-day analysis, get 5 years of data
                '1y': '5y',    # For 1-year analysis, get 5 years of data
                '2y': '5y',    # For 2-year analysis, get 5 years of data
                '5y': '5y'     # For 5-year analysis, get 5 years of data
            }
            
            extended_timeframe = forecasting_timeframe_map.get(timeframe, '1y')
            
            # Get basic crypto info
            crypto_info = await self.get_crypto_info(symbol_or_name)
            
            # Get extended historical data for forecasting
            historical_data = await self.get_crypto_historical_data(symbol_or_name, extended_timeframe)
            
            # Combine data
            combined_data = {
                **crypto_info,
                **historical_data,
                'analysis_timeframe': timeframe,
                'forecasting_timeframe': extended_timeframe
            }
            
            logger.info(f"✅ Crypto forecasting data ready for {symbol_or_name}")
            return combined_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching crypto forecasting data for {symbol_or_name}: {str(e)}")
            raise Exception(f"Failed to fetch crypto forecasting data: {str(e)}")
    
    async def search_crypto(self, query: str) -> List[Dict[str, Any]]:
        """
        Search for cryptocurrencies by name or symbol
        
        Args:
            query: Search query (symbol or name)
        
        Returns:
            List of matching cryptocurrencies
        """
        try:
            logger.info(f"🔍 Searching crypto for: {query}")
            
            # Search using CoinGecko search endpoint
            search_results = await self._make_request(
                "search",
                params={"query": query}
            )
            
            # Format search results
            formatted_results = []
            coins = search_results.get('coins', [])[:10]  # Limit to top 10 results
            
            for coin in coins:
                formatted_results.append({
                    'id': coin.get('id', ''),
                    'symbol': coin.get('symbol', '').upper(),
                    'name': coin.get('name', ''),
                    'market_cap_rank': coin.get('market_cap_rank', 0),
                    'thumb': coin.get('thumb', ''),
                    'large': coin.get('large', ''),
                    'data_type': 'crypto'
                })
            
            logger.info(f"✅ Found {len(formatted_results)} crypto results for: {query}")
            return formatted_results
            
        except Exception as e:
            logger.error(f"❌ Error searching crypto for {query}: {str(e)}")
            return []
    
    async def get_multiple_cryptos(self, symbols_or_names: List[str]) -> Dict[str, Dict[str, Any]]:
        """
        Get data for multiple cryptocurrencies
        
        Args:
            symbols_or_names: List of crypto symbols or names
        
        Returns:
            Dictionary with symbol/name as key and crypto data as value
        """
        try:
            logger.info(f"📊 Fetching multiple crypto data for: {symbols_or_names}")
            
            results = {}
            
            # Process each crypto
            for symbol_or_name in symbols_or_names:
                try:
                    crypto_data = await self.get_crypto_info(symbol_or_name)
                    results[symbol_or_name] = crypto_data
                except Exception as e:
                    logger.error(f"Failed to fetch data for {symbol_or_name}: {e}")
                    results[symbol_or_name] = {'error': str(e)}
            
            logger.info(f"✅ Successfully fetched data for {len(results)} cryptos")
            return results
            
        except Exception as e:
            logger.error(f"❌ Error fetching multiple crypto data: {str(e)}")
            raise Exception(f"Failed to fetch multiple crypto data: {str(e)}")
    
    def is_crypto_symbol(self, symbol: str) -> bool:
        """
        Check if a symbol is likely a cryptocurrency
        
        Args:
            symbol: Symbol to check
        
        Returns:
            True if likely a crypto symbol
        """
        # Check against known crypto symbols
        if symbol.upper() in self.symbol_mapping:
            return True
        
        # Check common crypto patterns
        crypto_patterns = [
            # Common crypto symbols
            'BTC', 'ETH', 'BNB', 'XRP', 'ADA', 'SOL', 'DOT', 'DOGE', 'AVAX',
            'SHIB', 'MATIC', 'LTC', 'UNI', 'LINK', 'ATOM', 'VET', 'FIL',
            'TRX', 'ETC', 'XLM', 'ALGO', 'MANA', 'SAND', 'CRO', 'NEAR',
            'APE', 'FLOW', 'ICP', 'HBAR', 'EGLD'
        ]
        
        return symbol.upper() in crypto_patterns
    
    def is_crypto_name(self, name: str) -> bool:
        """
        Check if a name is likely a cryptocurrency
        
        Args:
            name: Name to check
        
        Returns:
            True if likely a crypto name
        """
        crypto_names = [
            'bitcoin', 'ethereum', 'binance coin', 'ripple', 'cardano',
            'solana', 'polkadot', 'dogecoin', 'avalanche', 'shiba inu',
            'polygon', 'litecoin', 'uniswap', 'chainlink', 'cosmos',
            'vechain', 'filecoin', 'tron', 'ethereum classic', 'stellar',
            'algorand', 'decentraland', 'the sandbox', 'crypto.com coin',
            'near protocol', 'apecoin', 'flow', 'internet computer',
            'hedera', 'elrond'
        ]
        
        return name.lower() in crypto_names
    
    async def get_crypto_data(self, symbol_or_name: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Get crypto data with historical information
        
        Args:
            symbol_or_name: Crypto symbol or name
            timeframe: Time period
        
        Returns:
            Dictionary containing crypto data
        """
        try:
            logger.info(f"📈 Fetching crypto data for {symbol_or_name} ({timeframe})")
            
            # Get basic crypto info
            crypto_info = await self.get_crypto_info(symbol_or_name)
            
            # Get historical data
            historical_data = await self.get_crypto_historical_data(symbol_or_name, timeframe)
            
            # Combine data
            combined_data = {
                **crypto_info,
                **historical_data
            }
            
            logger.info(f"✅ Successfully fetched crypto data for {symbol_or_name}")
            return combined_data
            
        except Exception as e:
            logger.error(f"❌ Error fetching crypto data for {symbol_or_name}: {str(e)}")
            raise Exception(f"Failed to fetch crypto data: {str(e)}") 