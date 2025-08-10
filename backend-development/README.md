# Investment Analysis Backend - Multi-Agent System

A sophisticated FastAPI backend service that uses a **multi-agent architecture** to provide comprehensive investment analysis for stocks. The system coordinates multiple AI agents to browse the internet, fetch financial data, analyze correlations, and provide investment recommendations.

## 🤖 Multi-Agent Architecture

The backend implements a **4-agent system** where each agent has a specific role:

### 1. **News Agent** 🌐
- **Purpose**: Browses the internet for news about companies
- **Capabilities**:
  - Web scraping with Selenium
  - RSS feed parsing from multiple financial news sources
  - Google News search integration
  - Yahoo Finance news extraction
  - MarketWatch news scraping
  - News deduplication and sentiment classification
- **Data Sources**: Google News, Yahoo Finance, MarketWatch, Reuters, Bloomberg RSS
- **Output**: Structured news data with sentiment scores

### 2. **Stock Data Agent** 📈
- **Purpose**: Fetches comprehensive stock data from Yahoo Finance
- **Capabilities**:
  - Real-time stock prices
  - Historical price data
  - Company information retrieval
  - Market metrics calculation
  - Volume and volatility analysis
- **Data Sources**: Yahoo Finance API via yfinance
- **Output**: Structured financial data with technical metrics

### 3. **Correlation Agent** 🔗
- **Purpose**: Analyzes correlation between news sentiment and stock performance
- **Capabilities**:
  - Sentiment score calculation
  - Price momentum analysis
  - Correlation strength measurement
  - Trend identification and risk assessment
  - Confidence scoring
- **Data Sources**: News Agent + Stock Data Agent outputs
- **Output**: Correlation metrics with confidence levels

### 4. **Analysis Agent** 🎯
- **Purpose**: Master agent that coordinates all others and provides final recommendations
- **Capabilities**:
  - Agent coordination and orchestration
  - Data synthesis from all agents
  - Investment recommendations generation
  - Risk analysis and executive summaries
  - AI-powered insights via Google Gemini
- **Data Sources**: All other agents + Google Gemini AI
- **Output**: Comprehensive investment analysis with recommendations

## 🚀 How It Works

When you request analysis for a stock (e.g., "GOOGL"):

1. **Analysis Agent** receives the request and coordinates other agents
2. **News Agent** and **Stock Data Agent** work in parallel:
   - News Agent browses internet for GOOGL news
   - Stock Data Agent fetches GOOGL financial data
3. **Correlation Agent** analyzes the correlation between news sentiment and stock performance
4. **Analysis Agent** combines all data and uses Google Gemini AI for final recommendations
5. System returns comprehensive analysis with executive summary

## 🛠️ Tech Stack

- **FastAPI**: Modern, fast web framework
- **yfinance**: Stock data from Yahoo Finance (stocks only, NOT crypto)
- **Google Gemini AI**: Advanced AI analysis and recommendations
- **Selenium**: Web scraping for dynamic content
- **BeautifulSoup**: HTML parsing for news extraction
- **feedparser**: RSS feed parsing
- **newspaper3k**: Article content extraction
- **asyncio**: Asynchronous agent coordination

## 📦 Installation

1. **Clone and navigate to backend directory**:
```bash
cd backend-development
```

2. **Install dependencies**:
```bash
pip install -r requirements.txt
```

3. **Set up environment variables**:
```bash
# Copy the example environment file
cp env_example.txt .env

# Edit .env and add your API keys
# GOOGLE_GEMINI_API_KEY=your_gemini_api_key_here
```

4. **Run the server**:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file with:

```env
# Google Gemini AI API Key (required for AI analysis)
GOOGLE_GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Server configuration
HOST=0.0.0.0
PORT=8000
DEBUG=True
```

### Getting Google Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a new API key
3. Add it to your `.env` file

## 📚 API Endpoints

### Multi-Agent Analysis
```http
POST /ai-insights/analyze?symbol=GOOGL&company_name=Alphabet Inc.
```

Triggers the full multi-agent analysis pipeline.

**Response Structure**:
```json
{
  "executive_summary": {
    "company_symbol": "GOOGL",
    "company_name": "Alphabet Inc.",
    "overall_status": "completed",
    "data_quality": "high",
    "key_metrics": {
      "current_price": 142.56,
      "daily_change": 2.3,
      "total_news": 15,
      "news_sentiment": {"positive": 8, "negative": 3, "neutral": 4},
      "correlation_level": "moderate",
      "correlation_confidence": 0.75
    },
    "recommendations": ["CAUTIOUSLY BULLISH - Positive indicators..."],
    "risk_factors": [],
    "opportunities": ["Strong upward momentum detected"],
    "next_steps": ["Monitor for significant news or price movements"]
  },
  "detailed_results": {
    "agents_status": {
      "news_agent": "completed",
      "stock_agent": "completed", 
      "correlation_agent": "completed",
      "gemini_agent": "completed"
    },
    "agents_data": {
      "news": { /* News Agent results */ },
      "stock": { /* Stock Data Agent results */ },
      "correlation": { /* Correlation Agent results */ },
      "gemini": { /* Gemini AI results */ }
    }
  }
}
```

### Agent Status
```http
GET /ai-insights/agents/status
```

Get status of all agents in the multi-agent system.

### Individual Agent Info
```http
GET /ai-insights/agents/{agent_name}/info
```

Get detailed information about a specific agent.

### Stock Data
```http
GET /stocks/{symbol}
POST /stocks/search
```

Direct access to stock data without full analysis.

### Health Monitoring
```http
GET /health
GET /health/detailed
```

System health and dependency status.

## 🔍 Example Usage

### Python Client Example
```python
import httpx
import asyncio

async def analyze_stock(symbol: str, company_name: str):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "http://localhost:8000/ai-insights/analyze",
            params={"symbol": symbol, "company_name": company_name}
        )
        return response.json()

# Analyze Google stock
result = asyncio.run(analyze_stock("GOOGL", "Alphabet Inc."))
print(f"Recommendation: {result['executive_summary']['recommendations'][0]}")
```

### JavaScript/Node.js Example
```javascript
const axios = require('axios');

async function analyzeStock(symbol, companyName) {
    try {
        const response = await axios.post(
            'http://localhost:8000/ai-insights/analyze',
            null,
            { params: { symbol, company_name: companyName } }
        );
        return response.data;
    } catch (error) {
        console.error('Analysis failed:', error.response?.data || error.message);
    }
}

// Analyze Tesla stock
analyzeStock('TSLA', 'Tesla Inc.')
    .then(result => {
        console.log('Analysis completed:', result.executive_summary);
    });
```

## 🎯 Supported Stocks

The system supports **all stocks available on Yahoo Finance**, including:

- **Tech**: GOOGL, AAPL, MSFT, TSLA, NVDA, META, AMZN
- **Finance**: JPM, BAC, WFC, GS, MS
- **Healthcare**: JNJ, PFE, UNH, ABBV
- **And thousands more...**

**Note**: This system is designed for **stocks only**. For cryptocurrency analysis, use the main dashboard's crypto features.

## 🔧 Development

### Project Structure
```
backend-development/
├── app/
│   ├── core/
│   │   ├── config.py          # Configuration management
│   │   └── __init__.py
│   ├── services/
│   │   ├── stock_service.py   # Stock Data Agent
│   │   ├── news_agent.py      # News Agent
│   │   ├── correlation_agent.py  # Correlation Agent
│   │   ├── analysis_agent.py  # Analysis Agent (Master)
│   │   ├── gemini_service.py  # Google Gemini AI
│   │   └── __init__.py
│   ├── routers/
│   │   ├── ai_insights.py     # Multi-agent analysis endpoints
│   │   ├── stocks.py          # Stock data endpoints
│   │   ├── health.py          # Health monitoring
│   │   └── __init__.py
│   ├── main.py                # FastAPI application
│   └── __init__.py
├── requirements.txt           # Python dependencies
├── env_example.txt           # Environment variables template
└── README.md                 # This file
```

### Adding New Agents

To add a new agent to the system:

1. Create agent file in `app/services/`
2. Implement agent class with async methods
3. Add agent to `analysis_agent.py` coordination
4. Update `__init__.py` imports
5. Add agent info to API endpoints

### Testing

```bash
# Test individual endpoints
curl -X POST "http://localhost:8000/ai-insights/analyze?symbol=GOOGL"

# Check agent status
curl "http://localhost:8000/ai-insights/agents/status"

# Health check
curl "http://localhost:8000/health/detailed"
```

## 🚨 Important Notes

1. **Stock Data Only**: This backend uses yfinance for **stocks only**, not cryptocurrencies
2. **Internet Browsing**: The News Agent actively browses the internet and may take 30-60 seconds
3. **API Keys**: Google Gemini API key is required for AI analysis
4. **Rate Limits**: Be mindful of API rate limits when making frequent requests
5. **Web Scraping**: Some news sources may block automated scraping

## 🔒 Security

- Environment variables for sensitive API keys
- Input validation on all endpoints
- CORS configuration for frontend integration
- Error handling without exposing internal details

## 📊 Monitoring

The system includes comprehensive health monitoring:
- Individual agent status
- External API connectivity
- System resource usage
- Error tracking and logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**Built with ❤️ for intelligent investment analysis** 