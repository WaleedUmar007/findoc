/**
 * Crypto Service - Frontend service for cryptocurrency data
 * Connects to the backend CoinGecko API integration
 */

const API_BASE_URL = 'http://localhost:8000/api/v1';

export interface CryptoData {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  volume_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d: number;
  price_change_percentage_30d: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  last_updated: string;
  description: string;
  homepage: string[];
  blockchain_site: string[];
  image: string;
  data_type: string;
}

export interface CryptoHistoricalData {
  timeframe: string;
  dates: string[];
  prices: number[];
  volumes: number[];
  market_caps: number[];
  data_points: number;
}

export interface CryptoSearchResult {
  id: string;
  symbol: string;
  name: string;
  market_cap_rank: number;
  thumb: string;
  large: string;
  data_type: string;
}

export interface CryptoMarketData {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  volume_24h: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  last_updated: string;
  data_type: string;
}

export interface TrendingCrypto {
  id: string;
  symbol: string;
  name: string;
  market_cap_rank: number;
  thumb: string;
  large: string;
  price_btc: number;
  score: number;
  data_type: string;
}

class CryptoService {
  private baseURL: string;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async getCryptoData(symbolOrName: string, timeframe: string = '7d'): Promise<CryptoData> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/${symbolOrName}?timeframe=${timeframe}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch crypto data');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error fetching crypto data:', error);
      throw error;
    }
  }

  async getCryptoInfo(symbolOrName: string): Promise<CryptoData> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/${symbolOrName}/info`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch crypto info');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error fetching crypto info:', error);
      throw error;
    }
  }

  async getCryptoHistoricalData(symbolOrName: string, timeframe: string = '7d'): Promise<CryptoHistoricalData> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/${symbolOrName}/historical?timeframe=${timeframe}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch crypto historical data');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error fetching crypto historical data:', error);
      throw error;
    }
  }

  async getMultipleCryptos(symbolsOrNames: string[]): Promise<Record<string, CryptoData>> {
    try {
      const params = new URLSearchParams();
      symbolsOrNames.forEach(symbol => params.append('symbols_or_names', symbol));
      
      const response = await fetch(`${this.baseURL}/crypto?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch multiple crypto data');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error fetching multiple crypto data:', error);
      throw error;
    }
  }

  async searchCrypto(query: string, limit: number = 10): Promise<CryptoSearchResult[]> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/search?q=${encodeURIComponent(query)}&limit=${limit}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to search crypto');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error searching crypto:', error);
      throw error;
    }
  }

  async validateCrypto(symbolOrName: string): Promise<{
    symbol_or_name: string;
    is_valid: boolean;
    is_crypto_symbol: boolean;
    is_crypto_name: boolean;
    crypto_data: CryptoData | null;
  }> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/${symbolOrName}/validate`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to validate crypto');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error validating crypto:', error);
      throw error;
    }
  }

  async getTrendingCrypto(): Promise<TrendingCrypto[]> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/trending`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch trending crypto');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error fetching trending crypto:', error);
      throw error;
    }
  }

  async getCryptoMarkets(limit: number = 100, page: number = 1): Promise<CryptoMarketData[]> {
    try {
      const response = await fetch(`${this.baseURL}/crypto/markets?limit=${limit}&page=${page}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch crypto markets');
      }
      
      return result.data;
    } catch (error) {
      console.error('Error fetching crypto markets:', error);
      throw error;
    }
  }

  // Utility methods
  formatPrice(price: number): string {
    if (price < 1) {
      return `$${price.toFixed(4)}`;
    }
    return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  formatMarketCap(marketCap: number): string {
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    }
    if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    }
    if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    }
    return `$${marketCap.toLocaleString()}`;
  }

  formatVolume(volume: number): string {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    }
    if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    }
    if (volume >= 1e3) {
      return `$${(volume / 1e3).toFixed(2)}K`;
    }
    return `$${volume.toLocaleString()}`;
  }

  formatPercentage(percentage: number): string {
    const formatted = percentage.toFixed(2);
    return `${percentage >= 0 ? '+' : ''}${formatted}%`;
  }

  getPercentageColor(percentage: number): string {
    if (percentage > 0) return 'text-green-400';
    if (percentage < 0) return 'text-red-400';
    return 'text-gray-400';
  }

  // Convert backend crypto data to dashboard format
  convertToDashboardFormat(cryptoData: CryptoData): any {
    return {
      id: cryptoData.id,
      name: cryptoData.name,
      symbol: cryptoData.symbol,
      price: cryptoData.current_price,
      change24h: cryptoData.price_change_percentage_24h,
      marketCap: cryptoData.market_cap,
      volume24h: cryptoData.volume_24h,
      rank: cryptoData.market_cap_rank,
      high24h: cryptoData.ath, // Using ATH as proxy for high24h
      low24h: cryptoData.atl, // Using ATL as proxy for low24h
      circulating_supply: cryptoData.circulating_supply,
      sparkline: [] // Would need separate API call for sparkline data
    };
  }

  // Check if a string is likely a crypto symbol
  isLikelyCryptoSymbol(symbol: string): boolean {
    const cryptoPatterns = [
      'BTC', 'ETH', 'BNB', 'XRP', 'ADA', 'SOL', 'DOT', 'DOGE', 'AVAX',
      'SHIB', 'MATIC', 'LTC', 'UNI', 'LINK', 'ATOM', 'VET', 'FIL',
      'TRX', 'ETC', 'XLM', 'ALGO', 'MANA', 'SAND', 'CRO', 'NEAR',
      'APE', 'FLOW', 'ICP', 'HBAR', 'EGLD'
    ];
    
    return cryptoPatterns.includes(symbol.toUpperCase());
  }

  // Check if a string is likely a crypto name
  isLikelyCryptoName(name: string): boolean {
    const cryptoNames = [
      'bitcoin', 'ethereum', 'binance coin', 'ripple', 'cardano',
      'solana', 'polkadot', 'dogecoin', 'avalanche', 'shiba inu',
      'polygon', 'litecoin', 'uniswap', 'chainlink', 'cosmos',
      'vechain', 'filecoin', 'tron', 'ethereum classic', 'stellar',
      'algorand', 'decentraland', 'the sandbox', 'crypto.com coin',
      'near protocol', 'apecoin', 'flow', 'internet computer',
      'hedera', 'elrond'
    ];
    
    return cryptoNames.includes(name.toLowerCase());
  }
}

export const cryptoService = new CryptoService();
export default cryptoService; 