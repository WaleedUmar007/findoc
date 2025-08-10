/**
 * Chatbot Service
 * Handles communication with the investment chatbot backend
 */

const API_BASE_URL = 'http://localhost:8000';

export interface ChatResponse {
  success: boolean;
  data: {
    response: string;
    expert: string;
    expert_name: string;
    context_used: boolean;
    image_analyzed: boolean;
    timestamp: string;
  };
}

export interface Expert {
  id: string;
  name: string;
  style: string;
  approach: string;
}

export interface QuickQuestion {
  id: string;
  label: string;
  icon: string;
}

class ChatbotService {
  private baseUrl = `${API_BASE_URL}/chatbot`;

  /**
   * Send a text message to the chatbot
   */
  async sendMessage(
    message: string,
    expertStyle?: string,
    context?: any
  ): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        expert_style: expertStyle,
        context,
      }),
    });

    if (!response.ok) {
      throw new Error(`Chat request failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Send a message with an image for analysis
   */
  async sendMessageWithImage(
    message: string,
    image: File,
    expertStyle?: string,
    context?: any
  ): Promise<ChatResponse> {
    const formData = new FormData();
    formData.append('message', message);
    formData.append('image', image);
    
    if (expertStyle) {
      formData.append('expert_style', expertStyle);
    }
    
    if (context) {
      formData.append('context', JSON.stringify(context));
    }

    const response = await fetch(`${this.baseUrl}/chat-with-image`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Image chat request failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get explanation for an investment concept
   */
  async explainConcept(concept: string, context?: any): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/explain-concept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        concept,
        context,
      }),
    });

    if (!response.ok) {
      throw new Error(`Concept explanation failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get help with chart analysis
   */
  async getChartHelp(chartContext: any): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/chart-help`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chartContext),
    });

    if (!response.ok) {
      throw new Error(`Chart help request failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Handle quick questions
   */
  async askQuickQuestion(
    questionType: string,
    context?: any
  ): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/quick-questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question_type: questionType,
        context,
      }),
    });

    if (!response.ok) {
      throw new Error(`Quick question failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get available expert personalities
   */
  async getExperts(): Promise<Expert[]> {
    const response = await fetch(`${this.baseUrl}/experts`);

    if (!response.ok) {
      throw new Error(`Get experts failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Get chatbot status
   */
  async getStatus(): Promise<any> {
    const response = await fetch(`${this.baseUrl}/status`);

    if (!response.ok) {
      throw new Error(`Status check failed: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Check if chatbot is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const status = await this.getStatus();
      return status.configured;
    } catch (error) {
      console.error('Chatbot availability check failed:', error);
      return false;
    }
  }

  /**
   * Get quick questions list
   */
  getQuickQuestions(): QuickQuestion[] {
    return [
      { id: 'chart', label: 'How to read charts?', icon: '📈' },
      { id: 'volatility', label: 'What is volatility?', icon: '📊' },
      { id: 'risk', label: 'Investment risks?', icon: '⚠️' },
      { id: 'recommendation', label: 'Explain AI recommendation', icon: '🤖' },
      { id: 'timeframe', label: 'Investment timeframe?', icon: '⏰' },
      { id: 'diversification', label: 'Portfolio diversification?', icon: '🎯' },
      { id: 'entry_point', label: 'Good entry point?', icon: '🚀' },
      { id: 'exit_strategy', label: 'Exit strategy?', icon: '🚪' },
    ];
  }

  /**
   * Format context for the chatbot based on current page
   */
  formatContext(pageData: any): any {
    if (!pageData) return null;

    // AI Insights page context
    if (pageData.analysisResult) {
      return {
        current_analysis: {
          symbol: pageData.analysisResult.symbol,
          company_name: pageData.analysisResult.name,
          current_price: pageData.analysisResult.currentPrice,
          price_change: pageData.analysisResult.priceChange24h,
          recommendation: pageData.analysisResult.recommendation?.action,
          risk_level: pageData.analysisResult.riskAnalysis?.riskLevel,
          timeframe: pageData.selectedTimeframe,
        },
        market_data: {
          sentiment: pageData.analysisResult.sentiment?.overall,
          news_count: pageData.analysisResult.newsAnalysis?.totalArticles,
          volatility: pageData.analysisResult.riskAnalysis?.volatility,
        },
        user_viewing: 'AI Insights Analysis Page',
      };
    }

    // Chart context
    if (pageData.chartData) {
      return {
        chart_context: {
          symbol: pageData.chartData.symbol,
          timeframe: pageData.chartData.timeframe,
          current_price: pageData.chartData.currentPrice,
          price_change: pageData.chartData.priceChange,
          high: pageData.chartData.high,
          low: pageData.chartData.low,
        },
        user_viewing: 'Stock Chart',
      };
    }

    return pageData;
  }
}

export const chatbotService = new ChatbotService(); 