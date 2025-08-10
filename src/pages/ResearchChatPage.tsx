import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const ResearchChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [deepAnalysis, setDeepAnalysis] = useState(false);

  // Format message content with proper HTML
  const formatMessageContent = (content: string): string => {
    let formatted = content;
    
    // Replace **text** with <strong>text</strong>
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="text-cyan-300 font-semibold">$1</strong>');
    
    // Replace *text* with <em>text</em>
    formatted = formatted.replace(/\*(.*?)\*/g, '<em class="text-blue-300 italic">$1</em>');
    
    // Convert line breaks to <br>
    formatted = formatted.replace(/\n/g, '<br>');
    
    // Format bullet points with proper styling
    formatted = formatted.replace(/\* (.*?)(<br>|$)/g, '<div class="flex items-start space-x-2 my-1"><span class="text-cyan-400 mt-1">•</span><span>$1</span></div>');
    
    // Format numbered sections (e.g., **1. Title:** content)
    formatted = formatted.replace(/<strong class="text-cyan-300 font-semibold">(\d+\.\s+[^:]+):?<\/strong>/g, 
      '<div class="mt-4 mb-2"><h3 class="text-lg font-bold text-cyan-400 border-b border-cyan-600/30 pb-1">$1</h3></div>');
    
    // Format sub-sections (e.g., **Title:** without numbers)
    formatted = formatted.replace(/<strong class="text-cyan-300 font-semibold">([^0-9][^:]*):?<\/strong>/g, 
      '<div class="mt-3 mb-1"><h4 class="text-base font-semibold text-blue-300">$1</h4></div>');
    
    // Format **Analysis Summary:** and similar headers
    formatted = formatted.replace(/<strong class="text-cyan-300 font-semibold">(📊\s*Market Intelligence|Analysis Summary|Calculation Details|Justification):?<\/strong>/g, 
      '<div class="mt-4 mb-2"><h3 class="text-base font-bold text-green-400 bg-green-400/10 px-2 py-1 rounded">$1</h3></div>');
    
    // Format emoji sections
    formatted = formatted.replace(/📄\s*\*(.*?)\*/g, '<div class="mt-3 text-sm text-gray-400 italic">📄 $1</div>');
    
    // Clean up extra line breaks
    formatted = formatted.replace(/(<br>\s*){3,}/g, '<br><br>');
    
    return formatted;
  };

  const handleUpload = async () => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const form = new FormData();
      Array.from(files).forEach(f => form.append('files', f));
      const res = await fetch('http://localhost:8000/api/rag/upload', {
        method: 'POST',
        body: form
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'system', content: `Indexed ${data.chunks_indexed} chunks from ${data.documents} document(s).` }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'system', content: `Upload failed: ${e}` }]);
    } finally {
      setIsUploading(false);
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    setIsSending(true);
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setInput('');
    try {
      const res = await fetch('http://localhost:8000/api/rag/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, want_analysis: deepAnalysis })
      });
      const data = await res.json();
      
      // Format the response properly
      let response = data.answer || '';
      
      // Add template information if available
      if (data?.template) {
        response += `\n\n**Analysis Summary:**\n`;
        response += `• **Sentiment:** ${data.template['Sentiment']}\n`;
        response += `• **Market Trend:** ${data.template['Market Trend']}\n`;
        response += `• **Recommendation:** ${data.template['Recommendation']}\n`;
        response += `• **Analysis:** ${data.template['Analysis']}`;
      }
      
      // Add calculation details if available
      if (data?.calc) {
        const calc = data.calc;
        response += `\n\n**Calculation Details:**\n`;
        if (calc.revenue) response += `• Revenue (${calc.year || 'N/A'}): ${calc.revenue} ${calc.units || ''}\n`;
        if (calc.ppe_prev) response += `• PP&E Previous Year: ${calc.ppe_prev} ${calc.units || ''}\n`;
        if (calc.ppe_curr) response += `• PP&E Current Year: ${calc.ppe_curr} ${calc.units || ''}\n`;
        if (calc.ratio) response += `• **Final Ratio: ${calc.ratio}**\n`;
        if (calc.justification) response += `\n**Justification:** ${calc.justification}`;
      }
      
      // Add agent analysis data if available (for enhanced Gemini responses)
      if (data?.agent_data) {
        const agentData = data.agent_data;
        response += `\n\n**📊 Market Intelligence:**\n`;
        
        if (agentData.news) {
          response += `\n**News Sentiment:**\n`;
          response += `• Articles analyzed: ${agentData.news.total_news_found || 0}\n`;
          if (agentData.news.news_breakdown) {
            const breakdown = agentData.news.news_breakdown;
            response += `• Positive: ${breakdown.positive || 0}, Negative: ${breakdown.negative || 0}, Neutral: ${breakdown.neutral || 0}\n`;
          }
        }
        
        if (agentData.forecast) {
          response += `\n**Price Forecast:**\n`;
          const forecasts = agentData.forecast.forecasts || {};
          if (forecasts['30_days']) {
            response += `• 30-day: ${forecasts['30_days'].trend_direction || 'N/A'}\n`;
          }
          if (agentData.forecast.summary?.overall_trend) {
            response += `• Overall trend: ${agentData.forecast.summary.overall_trend}\n`;
          }
        }
      }
      
      // Indicate if 10-K filing data was used
      if (data?.has_filing_data) {
        response += `\n\n📄 *Analysis includes 10-K filing data from uploaded documents*`;
      }
      
      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${e}` }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-black">
      <header className="bg-gray-800/50 backdrop-blur-md border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/dashboard" className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-cyan-400">CryptoAI</h1>
            </Link>
            <nav className="flex items-center space-x-8">
              <Link to="/dashboard" className="text-gray-400 hover:text-cyan-400 transition-colors">Dashboard</Link>
              <Link to="/ai-insights" className="text-gray-400 hover:text-cyan-400 transition-colors">AI Insights</Link>
              <Link to="/market-deep-research" className="text-gray-400 hover:text-cyan-400 transition-colors">Market Deep Research</Link>
              <a className="text-white">Research Chat</a>
            </nav>
            <div className="flex items-center space-x-4" />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6 space-y-6">

        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 h-[60vh] overflow-y-auto space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
              {m.role === 'user' ? (
                <div className="inline-block px-4 py-2 rounded-lg bg-cyan-600 text-white max-w-[80%]">
                  {m.content}
                </div>
              ) : m.role === 'assistant' ? (
                <div className="bg-gray-700/80 rounded-lg p-4 max-w-[95%] text-gray-100">
                  <div className="prose prose-invert prose-sm max-w-none">
                    <div dangerouslySetInnerHTML={{ 
                      __html: formatMessageContent(m.content) 
                    }} />
                  </div>
                </div>
              ) : (
                <div className="inline-block px-3 py-2 rounded-lg bg-gray-700/50 text-gray-300 max-w-[80%]">
                  {m.content}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3 items-center">
          <label className="cursor-pointer inline-flex items-center justify-center p-3 rounded-lg bg-gray-700/50 border border-gray-600 text-gray-200 hover:bg-gray-700">
            <input type="file" multiple className="hidden" onChange={(e)=>setFiles(e.target.files)} />
            <span className="text-lg">📎</span>
          </label>
          <button onClick={handleUpload} disabled={isUploading || !files || files.length===0} className="px-3 py-2 bg-gray-700/50 border border-gray-600 rounded text-gray-200 disabled:opacity-50">{isUploading ? 'Indexing…' : 'Upload'}</button>
          <input value={input} onChange={(e)=>setInput(e.target.value)} placeholder="Ask a question… (RAG over your docs)" className="flex-1 px-3 py-3 bg-gray-700/50 border border-gray-600 rounded text-white placeholder-gray-400" />
          <label className="flex items-center gap-2 text-gray-300 select-none">
            <input type="checkbox" checked={deepAnalysis} onChange={(e)=>setDeepAnalysis(e.target.checked)} />
            <span>Deeper analysis</span>
          </label>
          <button onClick={sendMessage} disabled={isSending || !input.trim()} className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg disabled:opacity-50">{isSending ? 'Thinking…' : 'Send'}</button>
        </div>
      </div>
    </div>
  );
};

export default ResearchChatPage;


