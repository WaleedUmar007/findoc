# 🚀 Stocks Investment Dashboard

## 📋 Overview
A comprehensive AI-powered stock investment platform featuring real-time analysis, intelligent chatbot assistance, and advanced market insights. Built with React TypeScript frontend and FastAPI Python backend, powered by Google Gemini 2.0 Flash AI.

## ✨ Current Features

### 🤖 **AI-Powered Chatbot**
- **Expert Personalities**: Warren Buffett, Elon Musk, Benjamin Graham, Peter Lynch
- **Smart Context Awareness**: Only includes page context when relevant
- **Multi-line Input**: Expandable textarea with keyboard shortcuts
- **Image Analysis**: Upload charts and financial documents for AI analysis
- **Expandable Interface**: Compact (384×600px) and Expanded (800×700px) modes
- **Quick Questions**: Pre-built queries for common investment topics

### 📊 **Stock Analysis**
- **Multiple Timeframes**: 24 Hours, 7 Days, 1 Month, 3 Months, 1 Year
- **Interactive Charts**: SVG-based with hover functionality and tooltips
- **Symbol Resolution**: Enter company names instead of stock symbols
- **AI Insights**: Comprehensive analysis with executive summaries
- **News Integration**: Latest news with external links

### 🎯 **Dashboard Features**
- **Crypto Market Data**: Real-time cryptocurrency prices and trends
- **Market Insights**: AI-powered sentiment analysis and recommendations
- **Responsive Design**: Modern UI with smooth animations
- **Search Functionality**: Find stocks and cryptocurrencies easily

### 🔧 **Technical Features**
- **Real-time Data**: Live market data integration
- **Fast Performance**: Optimized React components with TypeScript
- **Modern UI**: Tailwind CSS with Framer Motion animations
- **API Architecture**: RESTful backend with comprehensive endpoints

## 🛠️ Technology Stack

### **Frontend**
- React 18 with TypeScript
- Tailwind CSS for styling
- Framer Motion for animations
- React Router for navigation
- Vite for build tooling

### **Backend**
- FastAPI with Python 3.9+
- Google Gemini 2.0 Flash AI
- Pydantic for data validation
- Uvicorn ASGI server
- Yahoo Finance API integration

### **Development Tools**
- ESLint for code quality
- Git for version control
- npm for package management
- Hot reload for development

## 🚀 Quick Start

### **Prerequisites**
- Node.js 16+ and npm
- Python 3.9+
- Git

### **1. Clone Repository**
```bash
git clone https://github.com/WaleedUmar007/Stock-Price-Analyzer.git
cd Stock-Price-Analyzer
```

### **2. Frontend Setup**
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```
Frontend will be available at `http://localhost:5173`

### **3. Backend Setup**
```bash
# Navigate to backend directory
cd backend-development

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
# Create .env file with:
GOOGLE_API_KEY=your_gemini_api_key_here

# Start backend server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Backend will be available at `http://localhost:8000`

### **4. Get Google Gemini API Key**
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Add it to your `.env` file

## 📁 Project Structure

```
Stocks Investment Dashboard/
├── src/                          # Frontend source code
│   ├── components/              # React components
│   │   ├── ChatbotPopup.tsx    # AI chatbot interface
│   │   ├── ChatbotButton.tsx   # Floating chatbot button
│   │   ├── StockChart.tsx      # Interactive stock charts
│   │   └── ...
│   ├── pages/                  # Page components
│   │   ├── AIInsightsPage.tsx  # Stock analysis page
│   │   ├── DashboardPage.tsx   # Main dashboard
│   │   └── ...
│   ├── services/               # API services
│   └── styles/                 # CSS and styling
├── backend-development/         # Backend source code
│   ├── app/
│   │   ├── routers/            # API endpoints
│   │   ├── services/           # Business logic
│   │   ├── core/               # Configuration
│   │   └── main.py             # FastAPI app
│   └── requirements.txt        # Python dependencies
├── public/                     # Static assets
├── package.json               # Frontend dependencies
└── README.md                  # This file
```

## 🎮 Usage Guide

### **Basic Usage**
1. **Start the Application**: Run both frontend and backend servers
2. **Explore Dashboard**: View crypto market data and trends
3. **Analyze Stocks**: Go to AI Insights page, enter a stock symbol or company name
4. **Chat with AI**: Click the chatbot button for investment assistance
5. **Expand Chatbot**: Use Ctrl+E or click expand button for better readability

### **Chatbot Features**
- **General Questions**: Ask about investment strategies, market trends
- **Context-Aware Help**: Use phrases like "explain this analysis" for page-specific help
- **Expert Modes**: Select Warren Buffett, Elon Musk, or other expert personalities
- **Image Analysis**: Upload charts or financial documents for AI analysis
- **Quick Questions**: Use pre-built questions for common topics

### **Keyboard Shortcuts**
- `Ctrl+E`: Toggle chatbot expand/collapse
- `Esc`: Collapse chatbot (if expanded) or close (if compact)
- `Enter`: Send message
- `Shift+Enter`: New line in message

## 🔌 API Endpoints

### **Stock Analysis**
- `GET /ai-insights/analyze/{symbol}` - Get AI analysis for a stock
- `GET /ai-insights/stock-data/{symbol}` - Get stock price data
- `GET /ai-insights/news/{symbol}` - Get latest news

### **Chatbot**
- `POST /chatbot/chat` - Send text message to AI
- `POST /chatbot/chat-with-image` - Send image for analysis
- `POST /chatbot/quick-questions` - Handle quick questions
- `GET /chatbot/experts` - Get available expert personalities

### **Utilities**
- `POST /resolve-symbol` - Convert company name to stock symbol
- `GET /health` - Health check endpoint

## 🔮 Future Roadmap

See [FUTURE_ROADMAP.md](FUTURE_ROADMAP.md) for detailed development plans including:

### **Phase 1 (Next 2-3 months)**
- Price alerts system
- Weekly AI reports with PDF generation
- User authentication & profiles
- Pricing tiers implementation

### **Phase 2 (3-6 months)**
- Mobile application
- Advanced AI features (sentiment analysis)
- Social features and communities
- Portfolio management suite

### **Phase 3 (6-12 months)**
- API marketplace
- Educational platform
- International expansion
- Institutional features

## 🤝 Contributing

### **Development Workflow**
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### **Code Standards**
- Use TypeScript for all React components
- Follow ESLint configuration
- Write descriptive commit messages
- Add comments for complex logic
- Test new features thoroughly

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Google Gemini 2.0 Flash** for AI capabilities
- **Yahoo Finance** for market data
- **React & FastAPI** communities for excellent frameworks
- **Tailwind CSS** for beautiful styling
- **Framer Motion** for smooth animations

## 📞 Support

For support, email waleed@example.com or create an issue in this repository.

## 🌟 Star History

If you find this project helpful, please consider giving it a star! ⭐

---

**Built with ❤️ by Waleed Umar**

*Last Updated: December 2024*
