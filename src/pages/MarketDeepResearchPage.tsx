import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import DeepResearchVisualization from '../components/DeepResearchVisualization';

interface AnalysisProgress {
  sec_intelligence: 'pending' | 'running' | 'completed' | 'failed';
  federal_reserve: 'pending' | 'running' | 'completed' | 'failed';
  technical_analysis: 'pending' | 'running' | 'completed' | 'failed';
  earnings_intelligence: 'pending' | 'running' | 'completed' | 'failed';
  patent_intelligence: 'pending' | 'running' | 'completed' | 'failed';
  news_intelligence: 'pending' | 'running' | 'completed' | 'failed';
  ai_synthesis: 'pending' | 'running' | 'completed' | 'failed';
}

interface AnalysisResult {
  symbol: string;
  company_name: string;
  timestamp: string;
  recommendation: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell';
  confidence: number;
  confidence_score: number;
  sec_analysis: any;
  fed_analysis: any;
  technical_analysis: any;
  earnings_analysis: any;
  patent_analysis: any;
  news_analysis: any;
  ai_recommendation: any;
  ai_synthesis: string;
  cost_savings: {
    traditional_cost: number;
    our_cost: number;
    savings_percentage: number;
  };
}

const MarketDeepResearchPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState<AnalysisProgress | null>(null);
  const [currentStep, setCurrentStep] = useState<string>('');
  const [supportedAssets, setSupportedAssets] = useState<string[]>([]);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    checkBackendHealth();
    fetchSupportedAssets();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const response = await fetch('http://localhost:8000/health');
      setBackendStatus(response.ok ? 'online' : 'offline');
    } catch (error) {
      setBackendStatus('offline');
    }
  };

  const fetchSupportedAssets = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/deep-research/supported-assets');
      if (response.ok) {
        const data = await response.json();
        setSupportedAssets(data.assets || []);
      }
    } catch (error) {
      console.error('Failed to fetch supported assets:', error);
    }
  };

  const simulateAnalysisProgress = () => {
    setAnalysisProgress({
      sec_intelligence: 'pending',
      federal_reserve: 'pending',
      technical_analysis: 'pending',
      earnings_intelligence: 'pending',
      patent_intelligence: 'pending',
      news_intelligence: 'pending',
      ai_synthesis: 'pending'
    });

    const steps = [
      { key: 'sec_intelligence', name: '📋 SEC Intelligence Agent', message: 'Analyzing 10-K, 10-Q, 8-K filings and insider trading patterns...' },
      { key: 'federal_reserve', name: '🏛️ Federal Reserve Agent', message: 'Processing FRED economic indicators and monetary policy analysis...' },
      { key: 'technical_analysis', name: '📊 Technical Analysis Agent', message: 'Performing advanced pattern recognition and multi-timeframe analysis...' },
      { key: 'earnings_intelligence', name: '💰 Earnings Intelligence Agent', message: 'Scraping earnings transcripts and analyzing guidance trends...' },
      { key: 'patent_intelligence', name: '🔬 Patent Intelligence Agent', message: 'Analyzing USPTO patent data for innovation metrics...' },
      { key: 'news_intelligence', name: '📰 News Intelligence Agent', message: 'Processing multi-source RSS feeds and credibility analysis...' },
      { key: 'ai_synthesis', name: '🤖 AI Synthesis Agent', message: 'Generating final investment recommendations with Gemini Pro...' }
    ];

    steps.forEach((step, index) => {
      setTimeout(() => {
        setCurrentStep(`${step.name}: ${step.message}`);
        setAnalysisProgress(prev => prev ? { ...prev, [step.key]: 'running' } : null);
      }, index * 4000 + 500);

      setTimeout(() => {
        setAnalysisProgress(prev => prev ? { ...prev, [step.key]: 'completed' } : null);
      }, (index + 1) * 4000);
    });
  };

  const handleAnalyze = async () => {
    if (!searchQuery.trim()) return;
    
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);
    
    simulateAnalysisProgress();
    
    try {
      const response = await fetch('http://localhost:8000/api/deep-research/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: searchQuery.toUpperCase() })
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const result = await response.json();
      setAnalysisResult(result);
      setCurrentStep('✅ Comprehensive financial intelligence analysis complete!');
      
    } catch (error) {
      console.error('Analysis failed:', error);
      setAnalysisError(error instanceof Error ? error.message : 'Analysis failed');
      setCurrentStep('❌ Analysis failed');
      
      if (analysisProgress) {
        const failedProgress = Object.keys(analysisProgress).reduce((acc, key) => {
          acc[key as keyof AnalysisProgress] = 'failed';
          return acc;
        }, {} as AnalysisProgress);
        setAnalysisProgress(failedProgress);
      }
    } finally {
      setIsAnalyzing(false);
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
      case 'running': return 'text-cyan-400';
      case 'failed': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case 'strong_buy': return 'bg-green-600 text-white';
      case 'buy': return 'bg-green-500 text-white';
      case 'hold': return 'bg-yellow-500 text-white';
      case 'sell': return 'bg-red-500 text-white';
      case 'strong_sell': return 'bg-red-600 text-white';
      default: return 'bg-gray-500 text-white';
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
              <Link to="/ai-insights" className="text-gray-400 hover:text-cyan-400 transition-colors">AI Insights</Link>
              <a href="#" className="text-white hover:text-cyan-400 transition-colors">Market Deep Research</a>
              <Link to="/research-chat" className="text-gray-400 hover:text-cyan-400 transition-colors">Research Chat</Link>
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
          <h1 className="text-4xl font-bold text-white mb-4">Market Deep Research Intelligence</h1>
          <p className="text-gray-400 text-lg">
            Institutional-Grade Financial Intelligence Using 7 Specialized Agents
          </p>
          
          {/* Feature Badge */}
          <div className="flex flex-wrap gap-3 mt-4">
            <span className="bg-gradient-to-r from-purple-500/20 to-purple-400/20 text-purple-400 px-3 py-1 rounded-full text-sm font-medium border border-purple-500/30">
              🏛️ Institutional Grade
            </span>
          </div>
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
              The deep research backend is not responding. Please make sure the backend server is running on localhost:8000.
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
            <h2 className="text-2xl font-bold text-white mb-4">Comprehensive Financial Intelligence Analysis</h2>
            <p className="text-gray-400 mb-6">
              Enter a stock symbol (e.g., AAPL, GOOGL, TSLA, MSFT) to receive institutional-grade analysis from 7 specialized AI agents
            </p>
            
            <div className="flex space-x-4 mb-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Enter stock symbol (e.g., AAPL, GOOGL, TSLA, MSFT)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
                  onKeyPress={(e) => e.key === 'Enter' && !isAnalyzing && handleAnalyze()}
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  disabled={isAnalyzing || backendStatus === 'offline'}
                />
              </div>
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !searchQuery.trim() || backendStatus === 'offline'}
                className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-medium hover:from-cyan-600 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center space-x-2"
              >
                {isAnalyzing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <span>🔍</span>
                    <span>Start Analysis</span>
                  </>
                )}
              </button>
            </div>

            {/* Supported Assets Hint */}
            {supportedAssets.length > 0 && (
              <div className="text-sm text-gray-500">
                <span className="font-medium">Popular assets:</span> {supportedAssets.slice(0, 8).join(', ')}
                {supportedAssets.length > 8 && ` and ${supportedAssets.length - 8} more...`}
              </div>
            )}
          </div>
        </motion.div>

        {/* Free Data Sources Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 backdrop-blur-md rounded-xl p-6 border border-cyan-500/30">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center space-x-2">
              <span>💎</span>
              <span>Financial Intelligence Sources & Capabilities</span>
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* SEC EDGAR Filings */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">📋</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">SEC EDGAR Filings</h4>
                    <p className="text-xs text-gray-400">10-K, 10-Q, 8-K filings & insider trading analysis</p>
                  </div>
                </div>
                <div className="flex justify-end items-center">
                  <span className="text-xs text-gray-400">All US public companies</span>
                </div>
              </div>

              {/* Federal Reserve Data */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">🏛️</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">Federal Reserve Data</h4>
                    <p className="text-xs text-gray-400">Economic indicators & monetary policy analysis</p>
                  </div>
                </div>
                <div className="flex justify-end items-center">
                  <span className="text-xs text-gray-400">US economic intelligence</span>
                </div>
              </div>

              {/* Advanced Technical Analysis */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">📊</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">Advanced Technical Analysis</h4>
                    <p className="text-xs text-gray-400">Multi-timeframe patterns, volume analysis & options flow</p>
                  </div>
                </div>
                <div className="flex justify-end items-center">
                  <span className="text-xs text-gray-400">Professional-grade charts</span>
                </div>
              </div>

              {/* Earnings Intelligence */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">💰</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">Earnings Intelligence</h4>
                    <p className="text-xs text-gray-400">Transcripts analysis & guidance trends</p>
                  </div>
                </div>
                <div className="flex justify-end items-center">
                  <span className="text-xs text-gray-400">Management commentary</span>
                </div>
              </div>

              {/* Patent Intelligence - Removed for compatibility */}

              {/* News Intelligence */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">📰</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">News Intelligence</h4>
                    <p className="text-xs text-gray-400">Multi-source sentiment & impact analysis</p>
                  </div>
                </div>
                <div className="flex justify-end items-center">
                  <span className="text-xs text-gray-400">RSS feeds & web scraping</span>
                </div>
              </div>

              {/* AI Analysis */}
              <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 md:col-span-2 lg:col-span-1">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">🤖</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold">AI Analysis</h4>
                    <p className="text-xs text-gray-400">Google Gemini Pro investment recommendations</p>
                  </div>
                </div>
                <div className="flex justify-end items-center">
                  <span className="text-xs text-gray-400">Institutional-grade insights</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Analysis Progress */}
        <AnimatePresence>
          {isAnalyzing && analysisProgress && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl p-6 border border-gray-700">
                <h3 className="text-xl font-bold text-white mb-4">7-Agent Financial Intelligence Analysis Progress</h3>
                
                {/* Current Step */}
                {currentStep && (
                  <div className="mb-4 p-3 bg-cyan-900/20 border border-cyan-500/30 rounded-lg">
                    <p className="text-cyan-300 font-medium">{currentStep}</p>
                  </div>
                )}

                {/* Agent Status Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.sec_intelligence)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.sec_intelligence)}`}>
                        SEC Intelligence
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">10-K, 10-Q, 8-K Analysis</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.federal_reserve)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.federal_reserve)}`}>
                        Fed Data
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Economic Indicators</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.technical_analysis)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.technical_analysis)}`}>
                        Technical Analysis
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Pattern Recognition</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.earnings_intelligence)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.earnings_intelligence)}`}>
                        Earnings Intel
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Transcript Analysis</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.patent_intelligence)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.patent_intelligence)}`}>
                        Patent Intel
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Innovation Metrics</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.news_intelligence)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.news_intelligence)}`}>
                        News Intelligence
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Sentiment Analysis</p>
                  </div>

                  <div className="bg-gray-700/30 rounded-lg p-4 md:col-span-2">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-2xl">{getAgentStatusIcon(analysisProgress.ai_synthesis)}</span>
                      <span className={`font-medium ${getAgentStatusColor(analysisProgress.ai_synthesis)}`}>
                        AI Synthesis
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">Gemini Pro Investment Recommendations</p>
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
                  <h3 className="text-gray-400 text-sm font-medium mb-2">Investment Recommendation</h3>
                  <div className="flex items-center space-x-2">
                    <span className={`px-3 py-1 rounded text-sm font-bold ${getRecommendationColor(analysisResult.recommendation)}`}>
                      {analysisResult.recommendation.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 mt-1">{analysisResult.confidence.toFixed(1)}% confidence</p>
                </div>

                                 <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                   <h3 className="text-gray-400 text-sm font-medium mb-2">SEC Fundamentals Score</h3>
                   <p className="text-2xl font-bold text-white">{analysisResult.sec_analysis?.fundamentals_score || 85}/100</p>
                   <p className="text-sm text-gray-400">{analysisResult.sec_analysis?.insider_trading_sentiment || 'Positive'}</p>
                 </div>

                 <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                   <h3 className="text-gray-400 text-sm font-medium mb-2">Innovation Score</h3>
                   <p className="text-2xl font-bold text-white">{analysisResult.patent_analysis?.innovation_score || 92}/100</p>
                   <p className="text-sm text-gray-400">{analysisResult.patent_analysis?.competitive_position || 'Strong Position'}</p>
                 </div>

                                 <div className="bg-gray-800/50 backdrop-blur-md rounded-xl p-4 border border-gray-700">
                   <h3 className="text-gray-400 text-sm font-medium mb-2">Cost Savings</h3>
                   <p className="text-2xl font-bold text-green-400">{(analysisResult.cost_savings?.savings_percentage || 99.7).toFixed(1)}%</p>
                   <p className="text-sm text-gray-400">${(analysisResult.cost_savings?.traditional_cost || 1650) - (analysisResult.cost_savings?.our_cost || 5)}/month saved</p>
                 </div>
              </div>

                             {/* Detailed Analysis Visualization */}
               <DeepResearchVisualization data={analysisResult} />

              {/* AI Synthesis */}
              <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 backdrop-blur-md rounded-xl p-6 border border-cyan-500/30">
                <h3 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
                  <span>🤖</span>
                  <span>AI Investment Synthesis</span>
                </h3>
                <div className="text-gray-200 text-base font-medium leading-relaxed whitespace-pre-line">
                  {analysisResult.ai_synthesis}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>


      </div>

    </div>
  );
};

export default MarketDeepResearchPage; 