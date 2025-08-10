import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ChatMessage {
  id: string;
  type: 'user' | 'bot';
  content: string;
  timestamp: string;
  expert?: string;
  expertName?: string;
  imageAnalyzed?: boolean;
  contextUsed?: boolean;
}

interface ChatbotPopupProps {
  isOpen: boolean;
  onClose: () => void;
  context?: any; // Current analysis context
  onQuickQuestion?: (questionType: string) => void;
}

const ChatbotPopup: React.FC<ChatbotPopupProps> = ({ 
  isOpen, 
  onClose, 
  context,
  onQuickQuestion 
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedExpert, setSelectedExpert] = useState<string>('');
  const [experts, setExpertse] = useState<any[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [showQuickQuestions, setShowQuickQuestions] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const quickQuestions = [
    { id: 'chart', label: 'How to read charts?', icon: '📈' },
    { id: 'volatility', label: 'What is volatility?', icon: '📊' },
    { id: 'risk', label: 'Investment risks?', icon: '⚠️' },
    { id: 'recommendation', label: 'Explain AI recommendation', icon: '🤖' },
    { id: 'timeframe', label: 'Investment timeframe?', icon: '⏰' },
    { id: 'diversification', label: 'Portfolio diversification?', icon: '🎯' },
    { id: 'entry_point', label: 'Good entry point?', icon: '🚀' },
    { id: 'exit_strategy', label: 'Exit strategy?', icon: '🚪' }
  ];

  useEffect(() => {
    if (isOpen) {
      loadExperts();
      // Add welcome message
      if (messages.length === 0) {
        const welcomeMessage: ChatMessage = {
          id: Date.now().toString(),
          type: 'bot',
          content: `👋 Hello! I'm your AI Investment Assistant powered by Gemini 2.0 Flash. I can help you with:

• **Investment Analysis** - Understand market trends and opportunities
• **Chart Reading** - Learn how to interpret stock charts
• **Risk Assessment** - Evaluate investment risks
• **Strategy Planning** - Develop investment strategies
• **Image Analysis** - Analyze charts and financial documents

${context ? `I can see you're currently analyzing ${context.symbol || 'a stock'}. Feel free to ask me anything about it!` : 'Ask me anything about investing, or upload an image for analysis!'}

Choose an expert personality below or ask me anything directly! 🚀

💡 **Tip:** Click the expand button ⛶ in the header for a larger view!`,
          timestamp: new Date().toISOString(),
          expert: 'general',
          expertName: 'AI Investment Assistant'
        };
        setMessages([welcomeMessage]);
      }
    }
  }, [isOpen, context]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isOpen && event.key === 'Escape') {
        if (isExpanded) {
          setIsExpanded(false);
        } else {
          onClose();
        }
      }
      if (isOpen && event.ctrlKey && event.key === 'e') {
        event.preventDefault();
        setIsExpanded(!isExpanded);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isExpanded, onClose]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadExperts = async () => {
    try {
      const response = await fetch('http://localhost:8000/chatbot/experts');
      if (response.ok) {
        const data = await response.json();
        setExpertse(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load experts:', error);
    }
  };

  // Smart context detection - only include context when user is asking about current page
  const shouldIncludeContext = (message: string): boolean => {
    const contextKeywords = [
      'this stock', 'this analysis', 'this chart', 'this data', 'this result',
      'current analysis', 'current stock', 'current data', 'current chart',
      'the analysis', 'the stock', 'the chart', 'the data', 'the result',
      'explain this', 'explain the', 'what does this', 'what does the',
      'help me understand', 'clarify this', 'clarify the',
      'on this page', 'on the page', 'displayed here', 'shown here',
      'above analysis', 'above data', 'above result', 'above chart',
      'recommendation', 'insight', 'forecast', 'prediction'
    ];
    
    const lowerMessage = message.toLowerCase();
    return contextKeywords.some(keyword => lowerMessage.includes(keyword));
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() && !selectedImage) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage || 'Analyzing uploaded image...',
      timestamp: new Date().toISOString(),
      imageAnalyzed: !!selectedImage
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      let response;
      
      // Determine if we should include context based on user's message
      const includeContext = shouldIncludeContext(inputMessage);
      
      if (selectedImage) {
        // Send image with message
        const formData = new FormData();
        formData.append('message', inputMessage || 'Please analyze this image and provide investment insights.');
        formData.append('image', selectedImage);
        if (selectedExpert) {
          formData.append('expert_style', selectedExpert);
        }
        if (context && includeContext) {
          formData.append('context', JSON.stringify(context));
        }

        response = await fetch('http://localhost:8000/chatbot/chat-with-image', {
          method: 'POST',
          body: formData
        });
      } else {
        // Send text message
        response = await fetch('http://localhost:8000/chatbot/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: inputMessage,
            expert_style: selectedExpert || undefined,
            context: (context && includeContext) ? context : undefined
          })
        });
      }

      if (response.ok) {
        const data = await response.json();
        const botMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          type: 'bot',
          content: data.data.response,
          timestamp: data.data.timestamp,
          expert: data.data.expert,
          expertName: data.data.expert_name,
          imageAnalyzed: data.data.image_analyzed,
          contextUsed: data.data.context_used
        };
        setMessages(prev => [...prev, botMessage]);
      } else {
        throw new Error('Failed to get response');
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
        expert: 'system'
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setInputMessage('');
      setSelectedImage(null);
      setImagePreview(null);
      setShowImageUpload(false);
    }
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleQuickQuestion = async (questionType: string) => {
    setIsLoading(true);
    
    try {
      // Quick questions about chart, recommendation, etc. should include context
      const contextualQuestions = ['chart', 'recommendation', 'risk', 'volatility', 'entry_point', 'exit_strategy'];
      const includeContext = contextualQuestions.includes(questionType);
      
      const response = await fetch('http://localhost:8000/chatbot/quick-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question_type: questionType,
          context: (context && includeContext) ? context : undefined
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        const userMessage: ChatMessage = {
          id: Date.now().toString(),
          type: 'user',
          content: data.question,
          timestamp: new Date().toISOString()
        };

        const botMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          type: 'bot',
          content: data.data.response,
          timestamp: data.data.timestamp,
          expert: data.data.expert,
          expertName: data.data.expert_name,
          contextUsed: data.data.context_used
        };

        setMessages(prev => [...prev, userMessage, botMessage]);
        setShowQuickQuestions(false);
      }
    } catch (error) {
      console.error('Quick question error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getExpertIcon = (expertId: string) => {
    switch (expertId) {
      case 'buffett': return '🏛️';
      case 'musk': return '🚀';
      case 'graham': return '📚';
      case 'lynch': return '📈';
      default: return '🤖';
    }
  };

  const getExpertColor = (expertId: string) => {
    switch (expertId) {
      case 'buffett': return 'text-blue-400';
      case 'musk': return 'text-purple-400';
      case 'graham': return 'text-green-400';
      case 'lynch': return 'text-orange-400';
      default: return 'text-cyan-400';
    }
  };

  // Function to parse markdown and return JSX
  const parseMarkdown = (text: string) => {
    if (!text) return text;

    // Split text by markdown patterns while preserving the delimiters
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
    
    return parts.map((part, index) => {
      // Bold text **text**
      if (part.startsWith('**') && part.endsWith('**')) {
        const boldText = part.slice(2, -2);
        return <strong key={index} className="font-bold text-white">{boldText}</strong>;
      }
      // Italic text *text*
      else if (part.startsWith('*') && part.endsWith('*') && !part.startsWith('**')) {
        const italicText = part.slice(1, -1);
        return <em key={index} className="italic">{italicText}</em>;
      }
      // Code text `text`
      else if (part.startsWith('`') && part.endsWith('`')) {
        const codeText = part.slice(1, -1);
        return <code key={index} className="bg-gray-700 px-1 py-0.5 rounded text-cyan-400 font-mono text-xs">{codeText}</code>;
      }
      // Regular text
      else {
        return part;
      }
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop for expanded mode */}
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9998]"
              onClick={() => setIsExpanded(false)}
            />
          )}
          
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 100 }}
            animate={{ 
              opacity: 1, 
              scale: 1,
              width: isExpanded ? '800px' : '384px',
              height: isExpanded ? '700px' : '600px'
            }}
            exit={{ opacity: 0, scale: 0.8, y: 100 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`fixed bg-gray-900/95 backdrop-blur-md rounded-2xl border border-gray-700 shadow-2xl flex flex-col ring-2 ring-cyan-500/20 ${
              isExpanded 
                ? 'top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[9999]' 
                : 'bottom-20 right-4 z-[9999] max-h-[calc(100vh-8rem)]'
            }`}
            style={{
              ...(isExpanded ? {} : {
                maxWidth: 'calc(100vw - 2rem)',
                maxHeight: 'calc(100vh - 8rem)'
              })
            }}
          >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">🤖</span>
              </div>
              <div>
                <h3 className="text-white font-semibold">AI Investment Assistant</h3>
                <p className="text-xs text-gray-400">Powered by Gemini 2.0 Flash</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {/* Expand/Collapse Button */}
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-800 rounded-lg group relative"
                title={isExpanded ? 'Collapse (Esc or Ctrl+E)' : 'Expand (Ctrl+E)'}
              >
                {isExpanded ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M15 9V4.5M15 9h4.5M15 9l5.25-5.25M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 15v4.5M15 15h4.5m0 0l5.25 5.25" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                  </svg>
                )}
                {/* Tooltip */}
                <div className="absolute bottom-full right-0 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {isExpanded ? 'Collapse (Esc)' : 'Expand (Ctrl+E)'}
                </div>
              </button>
              {/* Close Button */}
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-800 rounded-lg"
                title="Close"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Expert Selection */}
          <div className="p-3 border-b border-gray-700">
            <div className={`flex items-center space-x-2 mb-2 ${isExpanded ? 'flex-wrap' : ''}`}>
              <span className="text-xs text-gray-400">Expert Style:</span>
              <select
                value={selectedExpert}
                onChange={(e) => setSelectedExpert(e.target.value)}
                className="text-xs bg-gray-800 text-white rounded px-2 py-1 border border-gray-600"
              >
                <option value="">General AI</option>
                {experts.map(expert => (
                  <option key={expert.id} value={expert.id}>
                    {expert.name}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Quick Questions */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowQuickQuestions(!showQuickQuestions)}
                className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Quick Questions
              </button>
              <button
                onClick={() => setShowImageUpload(!showImageUpload)}
                className="text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
              >
                📷 Image Analysis
              </button>
            </div>

            {/* Quick Questions Grid */}
            {showQuickQuestions && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className={`mt-2 grid gap-1 ${isExpanded ? 'grid-cols-4' : 'grid-cols-2'}`}
              >
                {quickQuestions.map(q => (
                  <button
                    key={q.id}
                    onClick={() => handleQuickQuestion(q.id)}
                    className="text-xs p-2 bg-gray-800 hover:bg-gray-700 text-white rounded transition-colors text-left"
                  >
                    <span className="mr-1">{q.icon}</span>
                    {q.label}
                  </button>
                ))}
              </motion.div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    message.type === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-800 text-gray-100'
                  }`}
                >
                  {message.type === 'bot' && message.expertName && (
                    <div className="flex items-center space-x-2 mb-2 text-xs">
                      <span>{getExpertIcon(message.expert || '')}</span>
                      <span className={getExpertColor(message.expert || '')}>
                        {message.expertName}
                      </span>
                      {message.contextUsed && (
                        <span className="text-yellow-400">📊 Context</span>
                      )}
                      {message.imageAnalyzed && (
                        <span className="text-green-400">🖼️ Image</span>
                      )}
                    </div>
                  )}
                  <div className="text-sm leading-relaxed">
                    {message.content.split('\n').map((line, lineIndex) => (
                      <div key={lineIndex} className={lineIndex > 0 ? 'mt-2' : ''}>
                        {parseMarkdown(line)}
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-800 text-gray-100 rounded-lg p-3 max-w-[80%]">
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-cyan-400"></div>
                    <span className="text-sm">AI is thinking...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Image Upload Preview */}
          {showImageUpload && (
            <div className="p-3 border-t border-gray-700">
              <div className="flex items-center space-x-2 mb-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                >
                  Select Image
                </button>
                {selectedImage && (
                  <span className="text-xs text-green-400">
                    {selectedImage.name}
                  </span>
                )}
              </div>
              {imagePreview && (
                <div className="mt-2">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-w-full h-20 object-cover rounded border border-gray-600"
                  />
                </div>
              )}
            </div>
          )}

          {/* Input */}
          <div className="p-4 border-t border-gray-700">
            <div className="flex space-x-2 items-end">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    !isLoading && sendMessage();
                  }
                }}
                placeholder={selectedImage ? "Ask about the image..." : "Ask me anything about investing..."}
                className="flex-1 bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none min-h-[40px] max-h-[120px] overflow-y-auto"
                disabled={isLoading}
                rows={1}
                style={{
                  height: 'auto',
                  minHeight: '40px',
                  maxHeight: '120px'
                }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                }}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || (!inputMessage.trim() && !selectedImage)}
                className="bg-cyan-600 text-white rounded-lg px-4 py-2 hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            {/* Context indicator */}
            {context && (
              <div className="mt-2 text-xs text-gray-400 flex items-center space-x-1">
                <span>💡</span>
                <span>Tip: Use phrases like "explain this analysis" or "what does this mean" to get context-aware help</span>
              </div>
            )}
            {/* Expand tip */}
            {!isExpanded && (
              <div className="mt-2 text-xs text-gray-400 flex items-center space-x-1">
                <span>⛶</span>
                <span>Press Ctrl+E to expand for better readability</span>
              </div>
            )}
          </div>
        </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ChatbotPopup; 