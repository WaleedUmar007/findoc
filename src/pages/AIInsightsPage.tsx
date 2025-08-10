import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import SimpleSentimentChart from '../components/SimpleSentimentChart';
import SimpleNewsImpact from '../components/SimpleNewsImpact';
import SimpleCorrelationMetrics from '../components/SimpleCorrelationMetrics';
import StockChart from '../components/StockChart';
import AIAnalysisDisplay from '../components/AIAnalysisDisplay';
import ChatbotButton from '../components/ChatbotButton';
import ForecastChart from '../components/ForecastChart';
import { multiAgentService, type MultiAgentAnalysisResult } from '../services/multiAgentService';
import { chatbotService } from '../services/chatbotService';

interface AnalysisResult {
  symbol: string;
  name: string;
  type: 'crypto' | 'stock';
  currentPrice: number;
  priceChange24h: number;
  marketCap: number;
  volume24h: number;
  sentiment: {
    overall: 'bullish' | 'bearish' | 'neutral';
    confidence: number;
    factors: string[];
  };
  newsAnalysis: {
    totalArticles: number;
    positiveCount: number;
    negativeCount: number;
    neutralCount: number;
    keyTopics: string[];
    recentNews: Array<{
      title: string;
      sentiment: 'positive' | 'negative' | 'neutral';
      impact: 'high' | 'medium' | 'low';
      timestamp: string;
    }>;
  };
  priceCorrelation: {
    newsCorrelation: number;
    sentimentCorrelation: number;
    historicalAccuracy: number;
  };
  recommendation: {
    action: 'buy' | 'hold' | 'sell' | 'watch';
    confidence: number;
    reasoning: string;
    timeframe: string;
    targetPrice?: number;
    stopLoss?: number;
  };
  riskAnalysis: {
    riskLevel: 'low' | 'medium' | 'high';
    volatility: number;
    liquidityRisk: number;
    marketRisk: number;
  };
}

interface AgentProgress {
  news_agent: 'pending' | 'running' | 'completed' | 'failed';
  stock_agent: 'pending' | 'running' | 'completed' | 'failed';
  correlation_agent: 'pending' | 'running' | 'completed' | 'failed';
  forecasting_agent: 'pending' | 'running' | 'completed' | 'failed';
  gemini_agent: 'pending' | 'running' | 'completed' | 'failed';
}

const AIInsightsPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [rawAnalysisResult, setRawAnalysisResult] = useState<MultiAgentAnalysisResult | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('7d');
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisResult[]>([]);
  const [agentProgress, setAgentProgress] = useState<AgentProgress | null>(null);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<string>('');

  // Check backend health on component mount
  useEffect(() => {
    checkBackendHealth();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const isHealthy = await multiAgentService.checkBackendHealth();
      setBackendStatus(isHealthy ? 'online' : 'offline');
    } catch (error) {
      setBackendStatus('offline');
    }
  };

  const simulateAgentProgress = () => {
    setAgentProgress({
      news_agent: 'pending',
      stock_agent: 'pending',
      correlation_agent: 'pending',
      forecasting_agent: 'pending',
      gemini_agent: 'pending'
    });

    // Simulate News Agent
    setTimeout(() => {
      setCurrentStep('🌐 News Agent: Browsing internet for news...');
      setAgentProgress(prev => prev ? { ...prev, news_agent: 'running' } : null);
    }, 500);

    setTimeout(() => {
      setAgentProgress(prev => prev ? { ...prev, news_agent: 'completed', stock_agent: 'running' } : null);
      setCurrentStep('📈 Stock Agent: Fetching financial data...');
    }, 8000);

    setTimeout(() => {
      setAgentProgress(prev => prev ? { ...prev, stock_agent: 'completed', correlation_agent: 'running' } : null);
      setCurrentStep('🔗 Correlation Agent: Analyzing news-price correlation...');
    }, 12000);

    setTimeout(() => {
      setAgentProgress(prev => prev ? { ...prev, correlation_agent: 'completed', forecasting_agent: 'running' } : null);
      setCurrentStep('🔮 Forecasting Agent: Generating price predictions with Prophet AI...');
    }, 16000);

    setTimeout(() => {
      setAgentProgress(prev => prev ? { ...prev, forecasting_agent: 'completed', gemini_agent: 'running' } : null);
      setCurrentStep('🤖 Analysis Agent: Generating AI insights with Gemini 2.5 Pro...');
    }, 20000);
  };

  const handleAnalyze = async () => {
    if (!searchQuery.trim()) return;
    
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);
    setRawAnalysisResult(null);
    
    // Start progress simulation
    simulateAgentProgress();
    
    try {
      // Call the real multi-agent backend
      const result = await multiAgentService.analyzeInvestment(searchQuery, undefined, selectedTimeframe);
      
      // Convert to legacy format for UI compatibility
      const legacyResult = multiAgentService.convertToLegacyFormat(result);
      
      setAnalysisResult(legacyResult);
      setRawAnalysisResult(result);
      setAnalysisHistory(prev => [legacyResult, ...prev.slice(0, 4)]);
      setCurrentStep('✅ Analysis complete!');
      
      // Mark all agents as completed
      setAgentProgress({
        news_agent: 'completed',
        stock_agent: 'completed',
        correlation_agent: 'completed',
        forecasting_agent: 'completed',
        gemini_agent: 'completed'
      });
      
    } catch (error) {
      console.error('Analysis failed:', error);
      setAnalysisError(error instanceof Error ? error.message : 'Analysis failed');
      setCurrentStep('❌ Analysis failed');
      
      // Mark agents as failed
      setAgentProgress({
        news_agent: 'failed',
        stock_agent: 'failed',
        correlation_agent: 'failed',
        forecasting_agent: 'failed',
        gemini_agent: 'failed'
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-green-400';
      case 'bearish': return 'text-red-400';
      default: return 'text-yellow-400';
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'buy': return 'bg-green-500';
      case 'sell': return 'bg-red-500';
      case 'hold': return 'bg-blue-500';
      default: return 'bg-yellow-500';
    }
  };

  const getAgentStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return '✅';
      case 'running': return '🔄';
      case 'failed': return '❌';
      default: return '⏳';
    }
  };

  const getAgentStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-400';
      case 'running': return 'text-blue-400';
      case 'failed': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-black">
      {/* Header */}
      <header className="bg-gray-800/50 backdrop-blur-md border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/dashboard" className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-cyan-400">CryptoAI</h1>
            </Link>
            <nav className="flex items-center space-x-8">
              <Link to="/dashboard" className="text-gray-400 hover:text-cyan-400 transition-colors">Dashboard</Link>
              <a href="#" className="text-white hover:text-cyan-400 transition-colors">AI Insights</a>
              <Link to="/market-deep-research" className="text-gray-400 hover:text-cyan-400 transition-colors">Market Deep Research</Link>
            </nav>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  backendStatus === 'online' ? 'bg-green-400' : 
                  backendStatus === 'offline' ? 'bg-red-400' : 'bg-yellow-400'
                }`}></div>
                <span className="text-sm text-gray-400">
                  Backend: {backendStatus === 'online' ? 'Online' : backendStatus === 'offline' ? 'Offline' : 'Checking...'}
                </span>
              </div>
              <span className="text-gray-300">Welcome back, Trader</span>
              <Link to="/settings" className="text-gray-400 hover:text-cyan-400 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Link>
              <Link to="/" className="text-gray-400 hover:text-cyan-400 transition-colors">Logout</Link>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-4">AI Market Analysis</h1>
          <p className="text-gray-400 text-lg">
            Powered by our 4-agent system: News Agent, Stock Agent, Correlation Agent & Gemini 2.5 Pro
          </p>
        </motion.div>

        {/* Backend Status Alert */}
        {backendStatus === 'offline' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-lg"
          >
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-red-400 rounded-full"></div>
              <span className="text-red-400 font-medium">Backend Offline</span>
            </div>
            <p className="text-red-300 text-sm mt-2">
              The multi-agent backend is not responding. Please make sure the backend server is running on localhost:8000.
            </p>
            <button 
              onClick={checkBackendHealth}
              className="mt-2 text-sm text-red-400 hover:text-red-300 underline"
            >
              Retry Connection
            </button>
          </motion.div>
        )}

        {/* Search Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-6 border border-gray-700">
            <h2 className="text-2xl font-bold text-white mb-4">Investment Analysis</h2>
            <p className="text-gray-400 mb-6">
              Enter a stock symbol (e.g., GOOGL, TSLA, AAPL) or cryptocurrency (e.g., BTC, ETH, Bitcoin) to get comprehensive AI-powered analysis
            </p>
            
            <div className="space-y-4">
              {/* Timeframe Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Analysis Timeframe</label>
                <div className="flex space-x-2">
                  {['1d', '7d', '30d', '90d', '1y'].map((timeframe) => (
                    <button
                      key={timeframe}
                      onClick={() => setSelectedTimeframe(timeframe)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        selectedTimeframe === timeframe
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white'
                          : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600/50'
                      }`}
                      disabled={isAnalyzing || backendStatus === 'offline'}
                    >
                      {timeframe === '1d' ? '24 Hours' : 
                       timeframe === '7d' ? '7 Days' : 
                       timeframe === '30d' ? '1 Month' : 
                       timeframe === '90d' ? '3 Months' : '1 Year'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Input and Analyze Button */}
              <div className="flex space-x-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Enter stock symbol (e.g., GOOGL, TSLA) or crypto (e.g., BTC, ETH, Bitcoin)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !isAnalyzing && handleAnalyze()}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    disabled={isAnalyzing || backendStatus === 'offline'}
                  />
                </div>
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !searchQuery.trim() || backendStatus === 'offline'}
                  className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-medium hover:from-cyan-600 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {isAnalyzing ? 'Analyzing...' : 'Analyze'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Multi-Agent Progress */}
        <AnimatePresence>
          {isAnalyzing && agentProgress && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-6 border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-4">Multi-Agent Analysis Progress</h3>
                
                {/* Current Step */}
                {currentStep && (
                  <div className="mb-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                    <p className="text-blue-300 font-medium">{currentStep}</p>
                  </div>
                )}

                {/* Agent Status Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(agentProgress.news_agent)}</span>
                      <span className={`font-medium ${getAgentStatusColor(agentProgress.news_agent)}`}>
                        News Agent
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Browsing internet for news</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(agentProgress.stock_agent)}</span>
                      <span className={`font-medium ${getAgentStatusColor(agentProgress.stock_agent)}`}>
                        Stock Agent
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Fetching financial data</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(agentProgress.correlation_agent)}</span>
                      <span className={`font-medium ${getAgentStatusColor(agentProgress.correlation_agent)}`}>
                        Correlation Agent
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Analyzing correlations</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(agentProgress.forecasting_agent)}</span>
                      <span className={`font-medium ${getAgentStatusColor(agentProgress.forecasting_agent)}`}>
                        Forecasting Agent
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Generating price predictions</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(agentProgress.gemini_agent)}</span>
                      <span className={`font-medium ${getAgentStatusColor(agentProgress.gemini_agent)}`}>
                        Gemini AI
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Generating insights</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Display */}
        <AnimatePresence>
          {analysisError && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-6">
                <div className="flex items-center space-x-2 mb-2">
                  <span className="text-red-400 text-xl">❌</span>
                  <h3 className="text-xl font-bold text-red-400">Analysis Failed</h3>
                </div>
                <p className="text-red-300">{analysisError}</p>
                <button
                  onClick={() => setAnalysisError(null)}
                  className="mt-3 text-sm text-red-400 hover:text-red-300 underline"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Analysis Results */}
        <AnimatePresence>
          {analysisResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Overview Cards */}
              <div className="grid md:grid-cols-4 gap-4">
                <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                  <h3 className="text-gray-400 text-sm font-medium mb-2">Current Price</h3>
                  <p className="text-2xl font-bold text-white">${analysisResult.currentPrice.toFixed(2)}</p>
                  <p className={`text-sm font-medium ${analysisResult.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {analysisResult.priceChange24h >= 0 ? '+' : ''}{analysisResult.priceChange24h.toFixed(2)}%
                  </p>
                </div>

                <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                  <h3 className="text-gray-400 text-sm font-medium mb-2">Market Sentiment</h3>
                  <p className={`text-xl font-bold capitalize ${getSentimentColor(analysisResult.sentiment.overall)}`}>
                    {analysisResult.sentiment.overall}
                  </p>
                  <p className="text-sm text-gray-400">{analysisResult.sentiment.confidence.toFixed(1)}% confidence</p>
                </div>

                <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                  <h3 className="text-gray-400 text-sm font-medium mb-2">News Articles</h3>
                  <p className="text-2xl font-bold text-white">{analysisResult.newsAnalysis.totalArticles}</p>
                  <p className="text-sm text-gray-400">Last 24 hours</p>
                </div>

                <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                  <h3 className="text-gray-400 text-sm font-medium mb-2">AI Recommendation</h3>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded text-xs font-bold text-white ${getActionColor(analysisResult.recommendation.action)}`}>
                      {analysisResult.recommendation.action.toUpperCase()}
                    </span>
                    <span className="text-sm text-gray-400">{analysisResult.recommendation.confidence.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              {/* Stock Price Chart */}
              {rawAnalysisResult?.detailed_results?.agents_data?.stock && (
                <div className="mb-6">
                  <StockChart
                    symbol={analysisResult.symbol}
                    historicalData={rawAnalysisResult.detailed_results.agents_data.stock.historical_data || []}
                    historicalDates={rawAnalysisResult.detailed_results.agents_data.stock.historical_dates || []}
                    currentPrice={analysisResult.currentPrice}
                    priceChange={analysisResult.priceChange24h}
                    timeframe={rawAnalysisResult.analysis_metadata?.timeframe || selectedTimeframe}
                  />
                </div>
              )}

              {/* Sentiment Visualization */}
              <div className="mb-6">
                <SimpleSentimentChart
                  data={{
                    overall: analysisResult.sentiment.overall,
                    confidence: analysisResult.sentiment.confidence,
                    bullishPercentage: analysisResult.newsAnalysis.positiveCount / analysisResult.newsAnalysis.totalArticles * 100,
                    bearishPercentage: analysisResult.newsAnalysis.negativeCount / analysisResult.newsAnalysis.totalArticles * 100,
                    neutralPercentage: analysisResult.newsAnalysis.neutralCount / analysisResult.newsAnalysis.totalArticles * 100,
                    priceChange: analysisResult.priceChange24h,
                    volume: analysisResult.volume24h
                  }}
                  symbol={analysisResult.symbol}
                />
              </div>

              {/* News Impact Analysis */}
              <div className="mb-6">
                <SimpleNewsImpact
                  events={rawAnalysisResult?.detailed_results?.agents_data?.news?.all_news?.map(news => ({
                    timestamp: news.published || 'Recently',
                    title: news.title,
                    sentiment: news.sentiment,
                    impact: 'medium' as const,
                    priceChange: Math.random() * 4 - 2, // Random price change for demo
                    source: news.source,
                    url: news.url
                  })) || [
                    { timestamp: '6h ago', title: 'Major institutional adoption announced', sentiment: 'positive' as const, impact: 'high' as const, priceChange: 3.2, source: 'Reuters' },
                    { timestamp: '4h ago', title: 'Regulatory developments in key markets', sentiment: 'neutral' as const, impact: 'medium' as const, priceChange: -0.8, source: 'Bloomberg' },
                    { timestamp: '3h ago', title: 'Technical analysis shows bullish pattern', sentiment: 'positive' as const, impact: 'medium' as const, priceChange: 1.5, source: 'Financial Times' },
                    { timestamp: '2h ago', title: 'Market volatility concerns raised', sentiment: 'negative' as const, impact: 'low' as const, priceChange: -0.5, source: 'MarketWatch' },
                    { timestamp: '1h ago', title: 'Partnership announcement with major tech firm', sentiment: 'positive' as const, impact: 'high' as const, priceChange: 2.8, source: 'TechCrunch' },
                    { timestamp: 'Now', title: 'Strong trading volume indicates bullish sentiment', sentiment: 'positive' as const, impact: 'medium' as const, priceChange: 1.2, source: 'Yahoo Finance' }
                  ]}
                  symbol={analysisResult.symbol}
                />
              </div>

              {/* Correlation & Risk Analysis */}
              <div className="mb-6">
                <SimpleCorrelationMetrics
                  data={{
                    newsCorrelation: analysisResult.priceCorrelation.newsCorrelation,
                    sentimentCorrelation: analysisResult.priceCorrelation.sentimentCorrelation,
                    historicalAccuracy: analysisResult.priceCorrelation.historicalAccuracy,
                    riskLevel: analysisResult.riskAnalysis.riskLevel,
                    volatility: analysisResult.riskAnalysis.volatility,
                    liquidityRisk: analysisResult.riskAnalysis.liquidityRisk,
                    marketRisk: analysisResult.riskAnalysis.marketRisk
                  }}
                  symbol={analysisResult.symbol}
                />
              </div>

              {/* AI Analysis Display */}
              {rawAnalysisResult?.detailed_results?.agents_data?.gemini?.analysis && (
                <AIAnalysisDisplay
                  analysis={rawAnalysisResult.detailed_results.agents_data.gemini.analysis}
                  recommendation={rawAnalysisResult.detailed_results.agents_data.gemini.recommendation || analysisResult.recommendation.action}
                  confidence={rawAnalysisResult.detailed_results.agents_data.gemini.confidence || analysisResult.recommendation.confidence}
                  riskAssessment={rawAnalysisResult.detailed_results.agents_data.gemini.risk_assessment || analysisResult.riskAnalysis.riskLevel}
                  keyFactors={rawAnalysisResult.detailed_results.agents_data.gemini.key_factors || analysisResult.sentiment.factors}
                  modelUsed={rawAnalysisResult.detailed_results.agents_data.gemini.model_used || 'Gemini AI'}
                  symbol={analysisResult.symbol}
                />
              )}

              {/* Price Forecast Display */}
              {rawAnalysisResult?.detailed_results?.agents_data?.forecasting && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="mb-6"
                >
                  <ForecastChart
                    forecastData={rawAnalysisResult.detailed_results.agents_data.forecasting}
                    symbol={analysisResult.symbol}
                    currentPrice={analysisResult.currentPrice}
                  />
                </motion.div>
              )}

              {/* Debug: Show forecasting status */}
              {rawAnalysisResult && (
                <div className="mb-4 p-3 bg-gray-800/30 rounded-lg border border-gray-700">
                  <h4 className="text-sm font-medium text-gray-300 mb-2">🔍 Forecasting Debug Info</h4>
                  <div className="text-xs text-gray-400 space-y-1">
                    <div>Forecasting Agent Status: <span className="text-cyan-400">{rawAnalysisResult.detailed_results?.agents_status?.forecasting_agent || 'Not found'}</span></div>
                    <div>Has Forecasting Data: <span className="text-cyan-400">{rawAnalysisResult.detailed_results?.agents_data?.forecasting ? 'Yes' : 'No'}</span></div>
                    {rawAnalysisResult.detailed_results?.agents_data?.forecasting && (
                      <div>Forecast Periods: <span className="text-cyan-400">{Object.keys(rawAnalysisResult.detailed_results.agents_data.forecasting.forecasts || {}).join(', ')}</span></div>
                    )}
                    <div>All Agent Statuses: <span className="text-cyan-400">{JSON.stringify(rawAnalysisResult.detailed_results?.agents_status)}</span></div>
                  </div>
                </div>
              )}

              {/* Fallback AI Recommendation (if no detailed analysis) */}
              {!rawAnalysisResult?.detailed_results?.agents_data?.gemini?.analysis && (
                <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 backdrop-blur-md rounded-xl p-6 border border-cyan-500/30">
                  <h3 className="text-xl font-bold text-white mb-4">🤖 AI Investment Recommendation</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <div className="flex items-center space-x-3 mb-4">
                        <span className={`px-4 py-2 rounded-lg font-bold text-white ${getActionColor(analysisResult.recommendation.action)}`}>
                          {analysisResult.recommendation.action.toUpperCase()}
                        </span>
                        <span className="text-gray-300">
                          {analysisResult.recommendation.confidence.toFixed(1)}% confidence
                        </span>
                      </div>
                      <p className="text-gray-300 mb-4 leading-relaxed">{analysisResult.recommendation.reasoning}</p>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Timeframe:</span>
                          <span className="text-white">{analysisResult.recommendation.timeframe}</span>
                        </div>
                        {analysisResult.recommendation.targetPrice && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Target Price:</span>
                            <span className="text-green-400">${analysisResult.recommendation.targetPrice.toFixed(2)}</span>
                          </div>
                        )}
                        {analysisResult.recommendation.stopLoss && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Stop Loss:</span>
                            <span className="text-red-400">${analysisResult.recommendation.stopLoss.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <h4 className="text-lg font-semibold text-white mb-3">Key Factors</h4>
                      <div className="space-y-2">
                        {analysisResult.sentiment.factors.map((factor, index) => (
                          <div key={index} className="flex items-start space-x-2">
                            <div className="w-2 h-2 bg-cyan-400 rounded-full mt-2"></div>
                            <span className="text-sm text-gray-300 leading-relaxed">{factor}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Analysis History */}
        {analysisHistory.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gray-800/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
          >
            <h3 className="text-xl font-bold text-white mb-4">Recent Analysis</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analysisHistory.map((analysis, index) => (
                <div key={index} className="bg-gray-700/50 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-white font-semibold">{analysis.symbol}</h4>
                      <p className="text-sm text-gray-400">{analysis.name}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-bold text-white ${getActionColor(analysis.recommendation.action)}`}>
                      {analysis.recommendation.action.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Sentiment:</span>
                    <span className={getSentimentColor(analysis.sentiment.overall)}>
                      {analysis.sentiment.overall}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Confidence:</span>
                    <span className="text-white">{analysis.recommendation.confidence.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Chatbot Button with Context */}
      <ChatbotButton 
        context={chatbotService.formatContext({
          analysisResult,
          rawAnalysisResult,
          selectedTimeframe,
          isAnalyzing,
          currentStep
        })}
      />
    </div>
  );
};

export default AIInsightsPage; 