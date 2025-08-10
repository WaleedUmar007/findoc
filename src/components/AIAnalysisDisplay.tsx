import React from 'react';
import { motion } from 'framer-motion';

interface AIAnalysisDisplayProps {
  analysis: string;
  recommendation: string;
  confidence: number;
  riskAssessment: string;
  keyFactors: string[];
  modelUsed: string;
  symbol: string;
}

const AIAnalysisDisplay: React.FC<AIAnalysisDisplayProps> = ({
  analysis,
  recommendation,
  confidence,
  riskAssessment,
  keyFactors,
  modelUsed,
  symbol
}) => {
  // Parse the analysis text to extract structured sections
  const parseAnalysis = (text: string) => {
    const sections = {
      executiveSummary: '',
      detailedReasoning: '',
      riskAssessment: '',
      catalysts: '',
      scenarios: '',
      positionSizing: ''
    };

    // Split by major sections
    const lines = text.split('\n');
    let currentSection = '';
    let content = '';

    lines.forEach(line => {
      const trimmedLine = line.trim();
      
      if (trimmedLine.includes('EXECUTIVE SUMMARY')) {
        if (currentSection && content) {
          sections[currentSection as keyof typeof sections] = content.trim();
        }
        currentSection = 'executiveSummary';
        content = '';
      } else if (trimmedLine.includes('DETAILED REASONING')) {
        if (currentSection && content) {
          sections[currentSection as keyof typeof sections] = content.trim();
        }
        currentSection = 'detailedReasoning';
        content = '';
      } else if (trimmedLine.includes('RISK ASSESSMENT')) {
        if (currentSection && content) {
          sections[currentSection as keyof typeof sections] = content.trim();
        }
        currentSection = 'riskAssessment';
        content = '';
      } else if (trimmedLine.includes('CATALYSTS')) {
        if (currentSection && content) {
          sections[currentSection as keyof typeof sections] = content.trim();
        }
        currentSection = 'catalysts';
        content = '';
      } else if (trimmedLine.includes('SCENARIOS')) {
        if (currentSection && content) {
          sections[currentSection as keyof typeof sections] = content.trim();
        }
        currentSection = 'scenarios';
        content = '';
      } else if (trimmedLine.includes('POSITION SIZING')) {
        if (currentSection && content) {
          sections[currentSection as keyof typeof sections] = content.trim();
        }
        currentSection = 'positionSizing';
        content = '';
      } else if (trimmedLine && !trimmedLine.startsWith('#')) {
        content += line + '\n';
      }
    });

    // Don't forget the last section
    if (currentSection && content) {
      sections[currentSection as keyof typeof sections] = content.trim();
    }

    return sections;
  };

  const sections = parseAnalysis(analysis);

  const getRecommendationColor = (rec: string) => {
    if (rec.toUpperCase().includes('BUY')) return 'text-green-400 bg-green-500/20 border-green-500/50';
    if (rec.toUpperCase().includes('SELL')) return 'text-red-400 bg-red-500/20 border-red-500/50';
    if (rec.toUpperCase().includes('HOLD')) return 'text-blue-400 bg-blue-500/20 border-blue-500/50';
    return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/50';
  };

  const getConfidenceColor = (conf: number) => {
    if (conf >= 80) return 'text-green-400';
    if (conf >= 60) return 'text-yellow-400';
    return 'text-red-400';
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

  const formatText = (text: string) => {
    if (!text) return null;
    
    // First, let's handle the structured analysis content
    // Split by sentences and then by sections
    let formattedText = text;
    
    // Add line breaks before section headers (words ending with colon and asterisks)
    formattedText = formattedText.replace(/([.!?])\s*([A-Za-z][^:]*\*:?\*?)/g, '$1\n\n$2');
    
    // Add line breaks before numbered points
    formattedText = formattedText.replace(/(\S)\s+(\d+\.\s*\*\*)/g, '$1\n\n$2');
    
    // Split into paragraphs and format
    const paragraphs = formattedText.split(/\n\n+/).filter(p => p.trim());
    
    return paragraphs.map((paragraph, index) => {
      const trimmed = paragraph.trim();
      
      // Check if it's a section header (contains asterisks and colon)
      if (trimmed.match(/^\*\*[^*]+\*\*:?\*?\s/)) {
        return (
          <div key={index} className="mb-6">
            <h5 className="text-lg font-semibold text-cyan-400 mb-3 border-l-4 border-cyan-400 pl-3">
              {parseMarkdown(trimmed.split(/:\*?\s/)[0].replace(/\*\*/g, ''))}
            </h5>
            <div className="pl-3">
              <p className="text-gray-300 leading-relaxed">
                {parseMarkdown(trimmed.split(/:\*?\s/).slice(1).join(': '))}
              </p>
            </div>
          </div>
        );
      }
      
      // Check if it's a numbered list item
      if (/^\d+\.\s*\*\*/.test(trimmed)) {
        const items = trimmed.split(/(?=\d+\.\s*\*\*)/g).filter(item => item.trim());
        return (
          <div key={index} className="mb-4">
            {items.map((item, itemIndex) => {
              const match = item.match(/^(\d+\.\s*)(\*\*[^*]+\*\*:?\s*)(.*)/s);
              if (match) {
                const [, number, header, content] = match;
                return (
                  <div key={itemIndex} className="mb-4 p-4 bg-gray-800/30 rounded-lg border-l-4 border-blue-400">
                    <div className="flex items-start space-x-3">
                      <span className="text-blue-400 font-bold text-lg mt-0.5">{number}</span>
                      <div className="flex-1">
                        <h6 className="font-semibold text-blue-400 mb-2">
                          {parseMarkdown(header.replace(/\*\*/g, '').replace(':', '').trim())}
                        </h6>
                        <p className="text-gray-300 leading-relaxed">
                          {parseMarkdown(content.trim())}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <p key={itemIndex} className="text-gray-300 leading-relaxed mb-2">
                  {parseMarkdown(item.trim())}
                </p>
              );
            })}
          </div>
        );
      }
      
      // Check if it's a bullet point list
      if (trimmed.includes('- ') || trimmed.includes('• ')) {
        const items = trimmed.split(/\n[-•]\s*/).filter(item => item.trim());
        return (
          <ul key={index} className="list-disc list-inside space-y-2 mb-4 pl-4">
            {items.map((item, itemIndex) => (
              <li key={itemIndex} className="text-gray-300 leading-relaxed">
                {parseMarkdown(item.trim())}
              </li>
            ))}
          </ul>
        );
      }
      
      // Check if it's a regular numbered list
      if (/^\d+\./.test(trimmed) && !trimmed.includes('**')) {
        const items = trimmed.split(/\n(?=\d+\.)/g).filter(item => item.trim());
        return (
          <ol key={index} className="list-decimal list-inside space-y-2 mb-4 pl-4">
            {items.map((item, itemIndex) => (
              <li key={itemIndex} className="text-gray-300 leading-relaxed">
                {parseMarkdown(item.replace(/^\d+\.\s*/, '').trim())}
              </li>
            ))}
          </ol>
        );
      }
      
      // Regular paragraph
      return (
        <p key={index} className="text-gray-300 leading-relaxed mb-4">
          {parseMarkdown(trimmed)}
        </p>
      );
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-md rounded-xl p-6 border border-gray-700"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">🤖</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">AI Investment Analysis</h3>
            <p className="text-sm text-gray-400">Powered by {modelUsed}</p>
          </div>
        </div>
        <div className="text-right">
          <div className={`px-4 py-2 rounded-lg border ${getRecommendationColor(recommendation)}`}>
            <span className="font-bold text-sm">{recommendation}</span>
          </div>
          <p className={`text-sm mt-1 ${getConfidenceColor(confidence)}`}>
            {confidence.toFixed(1)}% confidence
          </p>
        </div>
      </div>

      {/* Analysis Sections */}
      <div className="space-y-6">
        {/* Executive Summary */}
        {sections.executiveSummary && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-blue-400 mb-3 flex items-center space-x-2">
              <span>📊</span>
              <span>Executive Summary</span>
            </h4>
            <div className="text-sm">
              {formatText(sections.executiveSummary)}
            </div>
          </div>
        )}

        {/* Detailed Reasoning */}
        {sections.detailedReasoning && (
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-purple-400 mb-3 flex items-center space-x-2">
              <span>🧠</span>
              <span>Detailed Reasoning</span>
            </h4>
            <div className="text-sm">
              {formatText(sections.detailedReasoning)}
            </div>
          </div>
        )}

        {/* Key Factors */}
        {keyFactors && keyFactors.length > 0 && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-green-400 mb-3 flex items-center space-x-2">
              <span>🎯</span>
              <span>Key Factors</span>
            </h4>
            <div className="grid md:grid-cols-2 gap-3">
              {keyFactors.map((factor, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                  <div className="text-sm text-gray-300 leading-relaxed">
                    {parseMarkdown(factor)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Risk Assessment */}
        {sections.riskAssessment && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-red-400 mb-3 flex items-center space-x-2">
              <span>⚠️</span>
              <span>Risk Assessment</span>
            </h4>
            <div className="text-sm">
              {formatText(sections.riskAssessment)}
            </div>
          </div>
        )}

        {/* Catalysts & Watch Points */}
        {sections.catalysts && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-yellow-400 mb-3 flex items-center space-x-2">
              <span>🚀</span>
              <span>Catalysts & Watch Points</span>
            </h4>
            <div className="text-sm">
              {formatText(sections.catalysts)}
            </div>
          </div>
        )}

        {/* Scenarios */}
        {sections.scenarios && (
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-cyan-400 mb-3 flex items-center space-x-2">
              <span>🎭</span>
              <span>Alternative Scenarios</span>
            </h4>
            <div className="text-sm">
              {formatText(sections.scenarios)}
            </div>
          </div>
        )}

        {/* Position Sizing */}
        {sections.positionSizing && (
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-orange-400 mb-3 flex items-center space-x-2">
              <span>💰</span>
              <span>Position Sizing & Timing</span>
            </h4>
            <div className="text-sm">
              {formatText(sections.positionSizing)}
            </div>
          </div>
        )}

        {/* Fallback: Display raw analysis if no sections found */}
        {!sections.executiveSummary && !sections.detailedReasoning && analysis && (
          <div className="bg-gray-700/30 border border-gray-600 rounded-lg p-4">
            <h4 className="text-lg font-semibold text-gray-300 mb-3 flex items-center space-x-2">
              <span>📝</span>
              <span>Full Analysis</span>
            </h4>
            <div className="text-sm">
              {formatText(analysis)}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-gray-600">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Analysis for {symbol}</span>
          <span>Generated by {modelUsed}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default AIAnalysisDisplay; 