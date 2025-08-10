import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const LandingPage: React.FC = () => {
  // Sample data for the chart
  const chartData = [
    { x: 0, y: 80 }, { x: 50, y: 65 }, { x: 100, y: 70 }, { x: 150, y: 45 },
    { x: 200, y: 55 }, { x: 250, y: 40 }, { x: 300, y: 35 }, { x: 350, y: 50 },
    { x: 400, y: 30 }, { x: 450, y: 25 }, { x: 500, y: 35 }
  ];

  const pathData = chartData.map((point, index) => 
    `${index === 0 ? 'M' : 'L'} ${point.x * 0.6} ${point.y}`
  ).join(' ');

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white">
      {/* Navigation */}
      <nav className="p-6 border-b border-gray-800 bg-black/20 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto flex justify-between items-center">
          <motion.h2 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-3xl font-bold text-cyan-400"
          >
            CryptoAI
          </motion.h2>
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden md:flex space-x-8"
          >
            <a href="#features" className="hover:text-cyan-400 transition-colors text-lg">Features</a>
            <a href="#about" className="hover:text-cyan-400 transition-colors text-lg">About</a>
            <a href="#pricing" className="hover:text-cyan-400 transition-colors text-lg">Pricing</a>
            <a href="#contact" className="hover:text-cyan-400 transition-colors text-lg">Contact</a>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex space-x-4"
          >
            <Link to="/login">
              <button className="border border-cyan-500 text-cyan-400 hover:bg-cyan-500 hover:text-white px-6 py-2 rounded-lg transition-colors">
                Login
              </button>
            </Link>
            <Link to="/signup">
              <button className="bg-cyan-500 hover:bg-cyan-600 px-6 py-2 rounded-lg transition-colors">
                Sign Up
              </button>
            </Link>
          </motion.div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left Content */}
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            <h1 className="text-7xl font-bold leading-tight">
              <span className="text-white">Unlock the</span>{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                Future
              </span>{" "}
              <span className="text-white">of Investing</span>
            </h1>
            
            <p className="text-2xl text-gray-300 leading-relaxed">
              Harness AI-powered insights for both cryptocurrencies and stocks with real-time data analysis. 
              Get personalized recommendations, sentiment analysis, and understand market trends like never before.
            </p>

            <div className="flex flex-col sm:flex-row gap-6">
              <Link to="/signup">
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold py-4 px-10 rounded-lg transition-all duration-300 shadow-lg text-lg"
                >
                  Get Started Free
                </motion.button>
              </Link>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="border-2 border-cyan-500 text-cyan-400 hover:bg-cyan-500 hover:text-white font-bold py-4 px-10 rounded-lg transition-all duration-300 text-lg"
              >
                Watch Demo
              </motion.button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-8 pt-12">
              <div className="text-center">
                <div className="text-4xl font-bold text-cyan-400">1000+</div>
                <div className="text-lg text-gray-400">Crypto & Stocks</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-cyan-400">24/7</div>
                <div className="text-lg text-gray-400">AI Analysis</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold text-cyan-400">99.9%</div>
                <div className="text-lg text-gray-400">Uptime</div>
              </div>
            </div>
          </motion.div>

          {/* Right Content - Enhanced Dashboard */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            {/* Main Dashboard Mockup */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="bg-gradient-to-br from-gray-800 to-gray-900 p-8 rounded-2xl shadow-2xl border border-gray-700 relative overflow-hidden"
            >
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-2xl"></div>
              
              {/* Header */}
              <div className="flex justify-between items-center mb-6 relative z-10">
                <h3 className="text-xl font-semibold text-white">AI Market Analysis</h3>
                <div className="flex space-x-2">
                  <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                  <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                  <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                </div>
              </div>

              {/* Chart Area - More Realistic */}
              <div className="h-64 bg-black rounded-lg p-6 mb-6 relative overflow-hidden">
                {/* Grid Lines */}
                <svg className="absolute inset-0 w-full h-full opacity-20">
                  <defs>
                    <pattern id="grid" width="40" height="30" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 30" fill="none" stroke="#374151" strokeWidth="1"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>

                {/* Main Chart */}
                <svg className="w-full h-full relative z-10" viewBox="0 0 300 180">
                  {/* Chart Line */}
                  <motion.path
                    d={pathData}
                    stroke="url(#chartGradient)"
                    strokeWidth="3"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 3, repeat: Infinity, repeatType: "reverse" }}
                  />
                  
                  {/* Area under curve */}
                  <motion.path
                    d={`${pathData} L 300 160 L 0 160 Z`}
                    fill="url(#areaGradient)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 3, repeat: Infinity, repeatType: "reverse" }}
                  />

                  {/* Data Points */}
                  {chartData.map((point, index) => (
                    <motion.circle
                      key={index}
                      cx={point.x * 0.6}
                      cy={point.y}
                      r="4"
                      fill="#06b6d4"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.1, repeat: Infinity, repeatDelay: 2 }}
                    />
                  ))}

                  <defs>
                    <linearGradient id="chartGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#06b6d4" />
                      <stop offset="50%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                    <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>
                </svg>
                
                {/* Price Labels */}
                <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm rounded px-3 py-1">
                  <div className="text-lg font-bold text-white">$45,230.52</div>
                  <div className="text-xs text-gray-400">Bitcoin (BTC)</div>
                </div>
                <div className="absolute bottom-4 right-4 bg-green-500/20 backdrop-blur-sm rounded px-3 py-1">
                  <div className="text-sm font-bold text-green-400">+5.2% (24h)</div>
                </div>

                {/* Volume indicator */}
                <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded px-3 py-1">
                  <div className="text-xs text-gray-400">Volume: $2.3B</div>
                </div>
              </div>

              {/* AI Insights */}
              <div className="space-y-4 relative z-10">
                <motion.div 
                  className="flex items-center space-x-3"
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 1 }}
                >
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-300">BTC showing strong upward momentum (94% confidence)</span>
                </motion.div>
                <motion.div 
                  className="flex items-center space-x-3"
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 1.2 }}
                >
                  <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-300">ETH consolidation phase detected (87% confidence)</span>
                </motion.div>
                <motion.div 
                  className="flex items-center space-x-3"
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 1.4 }}
                >
                  <div className="w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-300">Market sentiment: Bullish (Fear & Greed: 78)</span>
                </motion.div>
              </div>
            </motion.div>

            {/* Floating Elements */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute -top-4 -right-4 w-20 h-20 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full opacity-20"
            ></motion.div>
            
            <motion.div
              animate={{ y: [0, -20, 0] }}
              transition={{ duration: 3, repeat: Infinity, delay: 1 }}
              className="absolute -bottom-6 -left-6 w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-20"
            ></motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-gradient-to-r from-gray-900/50 to-slate-800/50">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl font-bold text-white mb-6">Powerful Features</h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              Experience the next generation of investment analysis with our AI-powered platform for both crypto and stocks
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-10">
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="text-center p-8 bg-gray-800/50 rounded-2xl border border-gray-700 hover:border-cyan-500/50 transition-all duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-2xl mx-auto mb-6 flex items-center justify-center">
                <span className="text-3xl">🤖</span>
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">AI-Powered Analysis</h3>
              <p className="text-gray-400 leading-relaxed">
                Advanced machine learning algorithms analyze market patterns, news sentiment, and technical indicators 
                for both cryptocurrencies and stocks to provide you with actionable insights 24/7.
              </p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-center p-8 bg-gray-800/50 rounded-2xl border border-gray-700 hover:border-cyan-500/50 transition-all duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl mx-auto mb-6 flex items-center justify-center">
                <span className="text-3xl">📊</span>
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">Real-time Data</h3>
              <p className="text-gray-400 leading-relaxed">
                Live market data from major crypto exchanges and stock markets, plus real-time news sentiment analysis. 
                Never miss a trading opportunity with instant notifications and alerts.
              </p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="text-center p-8 bg-gray-800/50 rounded-2xl border border-gray-700 hover:border-cyan-500/50 transition-all duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl mx-auto mb-6 flex items-center justify-center">
                <span className="text-3xl">🎯</span>
              </div>
              <h3 className="text-2xl font-semibold text-white mb-4">Smart Recommendations</h3>
              <p className="text-gray-400 leading-relaxed">
                Personalized investment suggestions based on your risk tolerance, goals, and market conditions. 
                Make informed decisions with confidence.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* AI Insights Feature Highlight */}
      <section className="py-24 bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl font-bold text-white mb-6">🧠 AI Insights</h2>
            <p className="text-xl text-gray-300 max-w-4xl mx-auto">
              Our advanced AI Insights feature analyzes both cryptocurrencies and stocks using multiple intelligent agents
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="text-center p-6 bg-gray-800/50 rounded-xl border border-cyan-500/30"
            >
              <div className="text-4xl mb-4">📰</div>
              <h3 className="text-lg font-semibold text-white mb-3">News Sentiment Agent</h3>
              <p className="text-gray-400 text-sm">
                Scans and analyzes news articles from multiple sources to gauge market sentiment
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-center p-6 bg-gray-800/50 rounded-xl border border-cyan-500/30"
            >
              <div className="text-4xl mb-4">📈</div>
              <h3 className="text-lg font-semibold text-white mb-3">Price Data Agent</h3>
              <p className="text-gray-400 text-sm">
                Fetches real-time price data and technical indicators from multiple exchanges
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="text-center p-6 bg-gray-800/50 rounded-xl border border-cyan-500/30"
            >
              <div className="text-4xl mb-4">🔗</div>
              <h3 className="text-lg font-semibold text-white mb-3">Correlation Agent</h3>
              <p className="text-gray-400 text-sm">
                Analyzes correlation between news sentiment and price movements over time
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-center p-6 bg-gray-800/50 rounded-xl border border-cyan-500/30"
            >
              <div className="text-4xl mb-4">🎯</div>
              <h3 className="text-lg font-semibold text-white mb-3">Analysis Agent</h3>
              <p className="text-gray-400 text-sm">
                Combines all data to provide comprehensive investment recommendations
              </p>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="text-center mt-12"
          >
            <div className="bg-gray-800/50 rounded-xl p-8 border border-cyan-500/30 max-w-4xl mx-auto">
              <h3 className="text-2xl font-bold text-white mb-4">Supports Both Crypto & Stocks</h3>
              <p className="text-gray-300 mb-6">
                Enter any cryptocurrency (BTC, ETH, ADA) or stock symbol (TSLA, GOOGL, AAPL) and get comprehensive AI analysis including:
              </p>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="text-green-400 font-semibold mb-2">✅ Sentiment Analysis</div>
                  <p className="text-gray-400">Real-time news sentiment with confidence scores</p>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="text-blue-400 font-semibold mb-2">📊 Risk Assessment</div>
                  <p className="text-gray-400">Volatility and risk level analysis</p>
                </div>
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="text-purple-400 font-semibold mb-2">🎯 AI Recommendations</div>
                  <p className="text-gray-400">Buy, hold, or sell recommendations with reasoning</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl font-bold text-white mb-6">How It Works</h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              Get started in minutes and begin making smarter investment decisions
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: "1", title: "Connect", desc: "Link your exchange accounts securely" },
              { step: "2", title: "Analyze", desc: "AI analyzes market data and trends" },
              { step: "3", title: "Recommend", desc: "Get personalized investment suggestions" },
              { step: "4", title: "Trade", desc: "Execute trades with confidence" }
            ].map((item, index) => (
              <motion.div 
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl font-bold">
                  {item.step}
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-gray-400">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="container mx-auto px-4 text-center">
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-5xl font-bold text-white mb-6">Ready to Transform Your Trading?</h2>
            <p className="text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
              Join thousands of traders who are already using AI to make smarter investment decisions.
            </p>
            <Link to="/signup">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold py-6 px-12 rounded-lg transition-all duration-300 shadow-lg text-xl"
              >
                Start Free Trial
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage; 