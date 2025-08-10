/**
 * Multi-Agent Backend Service
 * Connects frontend to the 4-agent investment analysis system
 */

// Backend API Configuration
const API_BASE_URL = 'http://localhost:8000';

// TypeScript interfaces for the multi-agent system
export interface AgentStatus {
  news_agent: 'pending' | 'completed' | 'failed' | 'skipped';
  stock_agent: 'pending' | 'completed' | 'failed' | 'skipped';
  correlation_agent: 'pending' | 'completed' | 'failed' | 'skipped';
  forecasting_agent: 'pending' | 'completed' | 'failed' | 'skipped';
  gemini_agent: 'pending' | 'completed' | 'failed' | 'skipped';
}

export interface NewsData {
  company_symbol: string;
  company_name: string;
  total_news_found: number;
  news_breakdown: {
    positive: number;
    negative: number;
    neutral: number;
  };
  all_news: Array<{
    title: string;
    url: string;
    published?: string;
    summary: string;
    source: string;
    sentiment: 'positive' | 'negative' | 'neutral';
  }>;
  positive_news: Array<any>;
  negative_news: Array<any>;
  neutral_news: Array<any>;
  search_timestamp: string;
  agent_status: string;
}

export interface StockData {
  symbol: string;
  company_name: string;
  current_price: number;
  daily_change: number;
  volume: number;
  market_cap?: number;
  historical_data: number[];
  historical_dates?: string[];
  timeframe?: string;
  agent_status: string;
}

export interface CorrelationData {
  company_symbol: string;
  company_name: string;
  analysis_timestamp: string;
  news_sentiment: {
    sentiment_score: number;
    sentiment_strength: number;
    positive_ratio: number;
    negative_ratio: number;
    sentiment_classification: 'bullish' | 'bearish' | 'neutral';
    total_articles: number;
  };
  stock_momentum: {
    momentum: string;
    trend_strength: number;
    average_daily_change: number;
    volatility: number;
    days_analyzed: number;
  };
  correlation_analysis: {
    correlation_strength: number;
    correlation_direction: 'positive' | 'negative' | 'neutral';
    correlation_level: 'strong' | 'moderate' | 'weak' | 'none';
    correlation_confidence: number;
  };
  insights: string[];
  recommendation: string;
  agent_status: string;
}

export interface ExecutiveSummary {
  company_symbol: string;
  company_name: string;
  analysis_timestamp: string;
  overall_status: 'completed' | 'partial' | 'failed';
  data_quality: 'high' | 'medium' | 'low';
  key_metrics: {
    current_price?: number;
    daily_change?: number;
    volume?: number;
    total_news?: number;
    news_sentiment?: {
      positive: number;
      negative: number;
      neutral: number;
    };
    correlation_level?: string;
    correlation_confidence?: number;
  };
  recommendations: string[];
  risk_factors: string[];
  opportunities: string[];
  next_steps: string[];
}

export interface MultiAgentAnalysisResult {
  executive_summary: ExecutiveSummary;
  detailed_results: {
    company_symbol: string;
    company_name: string;
    analysis_timestamp: string;
    agents_status: AgentStatus;
    agents_data: {
      news?: NewsData;
      stock?: StockData;
      correlation?: CorrelationData;
      forecasting?: ForecastingData;
      gemini?: {
        analysis: string;
        recommendation: string;
        reasoning: string;
        confidence: number;
        risk_assessment: string;
        key_factors: string[];
        model_used: string;
        reasoning_enabled: boolean;
      };
    };
  };
  analysis_metadata: {
    total_agents_used: number;
    successful_agents: number;
    failed_agents: number;
    analysis_duration: string;
    timeframe?: string;
    data_sources: string[];
  };
  api_metadata?: {
    endpoint: string;
    symbol_requested: string;
    company_name_used: string;
    multi_agent_system: boolean;
    agents_involved: string[];
  };
}

export interface AgentInfo {
  name: string;
  description: string;
  primary_function: string;
  data_sources: string[];
  capabilities: string[];
  output_format: string;
}

export interface SystemStatus {
  multi_agent_system: {
    total_agents: number;
    agents: Array<{
      name: string;
      description: string;
      capabilities: string[];
      status: string;
    }>;
  };
  system_status: string;
  supported_symbols: string;
  data_sources: string[];
}

// Forecasting data structure
export interface ForecastData {
  dates: string[];
  predicted_prices: number[];
  lower_bound: number[];
  upper_bound: number[];
}

export interface ForecastPeriod {
  period_days: number;
  start_date: string;
  end_date: string;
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

export interface ForecastingData {
  symbol: string;
  forecast_generated_at: string;
  historical_data_points: number;
  model_type: string;
  forecasts: {
    [key: string]: ForecastPeriod;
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

class MultiAgentService {
  private baseURL: string;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  /**
   * Analyze investment opportunity using multi-agent system
   */
  async analyzeInvestment(symbol: string, companyName?: string, timeframe: string = '7d'): Promise<MultiAgentAnalysisResult> {
    try {
      const params = new URLSearchParams({
        symbol: symbol.toUpperCase(),
        timeframe: timeframe,
        ...(companyName && { company_name: companyName })
      });

      const response = await fetch(`${this.baseURL}/ai-insights/analyze?${params}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.message || 'Analysis failed');
      }
      
      return data.analysis;
    } catch (error) {
      console.error('Multi-agent analysis failed:', error);
      throw new Error(`Failed to analyze ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get status of all agents in the system
   */
  async getAgentsStatus(): Promise<SystemStatus> {
    try {
      const response = await fetch(`${this.baseURL}/ai-insights/agents/status`);
      
      if (!response.ok) {
        throw new Error(`Failed to get agents status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to get agents status:', error);
      throw error;
    }
  }

  /**
   * Get detailed information about a specific agent
   */
  async getAgentInfo(agentName: string): Promise<AgentInfo> {
    try {
      const response = await fetch(`${this.baseURL}/ai-insights/agents/${agentName}/info`);
      
      if (!response.ok) {
        throw new Error(`Failed to get agent info: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Failed to get info for agent ${agentName}:`, error);
      throw error;
    }
  }

  /**
   * Get sample analysis to understand the output format
   */
  async getSampleAnalysis(): Promise<any> {
    try {
      const response = await fetch(`${this.baseURL}/ai-insights/sample-analysis`);
      
      if (!response.ok) {
        throw new Error(`Failed to get sample analysis: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to get sample analysis:', error);
      throw error;
    }
  }

  /**
   * Check if backend is available
   */
  async checkBackendHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/health`);
      return response.ok;
    } catch (error) {
      console.error('Backend health check failed:', error);
      return false;
    }
  }

  /**
   * Get system information
   */
  async getSystemInfo(): Promise<any> {
    try {
      const response = await fetch(`${this.baseURL}/system-info`);
      
      if (!response.ok) {
        throw new Error(`Failed to get system info: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to get system info:', error);
      throw error;
    }
  }

  /**
   * Convert multi-agent result to legacy format for compatibility
   */
  convertToLegacyFormat(result: MultiAgentAnalysisResult): any {
    const summary = result.executive_summary;
    const details = result.detailed_results;
    
    // Get asset type from backend response
    const assetType = (details as any).asset_type || 'stock';
    
    return {
      symbol: summary.company_symbol,
      name: summary.company_name,
      type: assetType, // Use the actual asset type from backend
      currentPrice: summary.key_metrics.current_price || 0,
      priceChange24h: summary.key_metrics.daily_change || 0,
      marketCap: details.agents_data.stock?.market_cap || 0,
      volume24h: summary.key_metrics.volume || 0,
      sentiment: {
        overall: details.agents_data.correlation?.news_sentiment.sentiment_classification || 'neutral',
        confidence: (details.agents_data.correlation?.correlation_analysis.correlation_confidence || 0) * 100,
        factors: details.agents_data.gemini?.key_factors || []
      },
      newsAnalysis: {
        totalArticles: summary.key_metrics.total_news || 0,
        positiveCount: summary.key_metrics.news_sentiment?.positive || 0,
        negativeCount: summary.key_metrics.news_sentiment?.negative || 0,
        neutralCount: summary.key_metrics.news_sentiment?.neutral || 0,
        keyTopics: [],
        recentNews: details.agents_data.news?.all_news.slice(0, 3).map(news => ({
          title: news.title,
          sentiment: news.sentiment,
          impact: 'medium' as const,
          timestamp: news.published || 'Recently'
        })) || []
      },
      priceCorrelation: {
        newsCorrelation: details.agents_data.correlation?.correlation_analysis.correlation_strength || 0,
        sentimentCorrelation: details.agents_data.correlation?.correlation_analysis.correlation_confidence || 0,
        historicalAccuracy: 0.8
      },
      recommendation: {
        action: this.extractAction(details.agents_data.gemini?.recommendation || summary.recommendations[0] || 'HOLD'),
        confidence: details.agents_data.gemini?.confidence || 75,
        reasoning: details.agents_data.gemini?.reasoning || summary.recommendations.join('. '),
        timeframe: this.getTimeframeDescription(result.analysis_metadata?.timeframe || '7d')
      },
      riskAnalysis: {
        riskLevel: this.extractRiskLevel(details.agents_data.gemini?.risk_assessment || 'MEDIUM'),
        volatility: details.agents_data.correlation?.stock_momentum.volatility || 0,
        liquidityRisk: 20,
        marketRisk: 25
      }
    };
  }

  private extractAction(recommendation: string): 'buy' | 'hold' | 'sell' | 'watch' {
    const rec = recommendation.toLowerCase();
    if (rec.includes('buy') || rec.includes('bullish')) return 'buy';
    if (rec.includes('sell') || rec.includes('bearish')) return 'sell';
    if (rec.includes('hold')) return 'hold';
    return 'watch';
  }

  private extractRiskLevel(riskAssessment: string): 'low' | 'medium' | 'high' {
    const risk = riskAssessment.toLowerCase();
    if (risk.includes('low')) return 'low';
    if (risk.includes('high')) return 'high';
    return 'medium';
  }

  private getTimeframeDescription(timeframe: string): string {
    switch (timeframe) {
      case '1d': return '1 day';
      case '7d': return '1 week';
      case '30d': return '1 month';
      case '90d': return '3 months';
      case '1y': return '1 year';
      default: return '1 week';
    }
  }
}

// Export singleton instance
export const multiAgentService = new MultiAgentService();
export default multiAgentService; 