import React from 'react';

interface FinancialIntelligenceData {
  symbol: string;
  company_name: string;
  timestamp: string;
  sec_analysis: any;
  fed_analysis: any;
  technical_analysis: any;
  earnings_analysis: any;
  patent_analysis: any;
  news_analysis: any;
  ai_recommendation: any;
  confidence_score: number;
}

interface DeepResearchVisualizationProps {
  data: FinancialIntelligenceData;
}

function stripHtml(html: string) {
  if (!html) return '';
  const tmp = document.createElement('DIV');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

const DeepResearchVisualization: React.FC<DeepResearchVisualizationProps> = ({ data }) => {
  if (!data) {
    return <div className="text-center text-gray-500">No analysis data available</div>;
  }

  const formatScore = (score: number) => score?.toFixed(2) || 'N/A';
  const formatPercentage = (value: number) => `${(value * 100).toFixed(1)}%`;

  const getRecommendationColor = (action: string) => {
    switch (action) {
      case 'strong_buy': return 'bg-green-600';
      case 'buy': return 'bg-green-500';
      case 'hold': return 'bg-yellow-500';
      case 'sell': return 'bg-red-500';
      case 'strong_sell': return 'bg-red-600';
      default: return 'bg-gray-500';
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'text-green-500';
      case 'negative': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  return (
    <div className="space-y-8">
      {/* Overview Section */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {data.company_name} ({data.symbol})
            </h2>
            <p className="text-gray-600">
              Comprehensive Financial Intelligence • {new Date(data.timestamp).toLocaleDateString()}
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-blue-600">
              {formatScore(data.confidence_score)}
            </div>
            <div className="text-sm text-gray-500">Confidence Score</div>
          </div>
        </div>

        {/* AI Recommendation */}
        {data.ai_recommendation && (
          <div className={`${getRecommendationColor(data.ai_recommendation.recommendation)} rounded-lg p-4 mb-6`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-bold text-lg uppercase">
                  {data.ai_recommendation.recommendation?.replace('_', ' ') || 'N/A'}
                </div>
                <div className="text-white/80 text-sm">
                  Confidence: {formatPercentage(data.ai_recommendation.confidence_score / 100 || 0)}
                </div>
              </div>
            </div>
            {data.ai_recommendation.key_strengths && (
              <div className="mt-3 text-white/90 text-sm">
                Key Strengths: {data.ai_recommendation.key_strengths.slice(0, 3).join(' • ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SEC & Economic Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* SEC Filings Analysis */}
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-3xl overflow-x-auto">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">📄</span>
            SEC EDGAR Intelligence
          </h3>
          {data.sec_analysis && !data.sec_analysis.error ? (
            <div className="space-y-4">
              {/* SEC Filings Summary */}
              {data.sec_analysis.summary && (
                <div className="mb-2 text-gray-700">
                  <h4 className="font-semibold mb-1">Overview (Past Year):</h4>
                  <p className="whitespace-pre-line break-words max-w-2xl">
                    {stripHtml(data.sec_analysis.summary)}
                  </p>
                </div>
              )}
              {/* List of Filings */}
              {data.sec_analysis.filings && data.sec_analysis.filings.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Filings:</h4>
                  <div className="space-y-4">
                    {data.sec_analysis.filings.map((filing: any, idx: number) => (
                      <div key={idx} className="border rounded p-3 bg-gray-50">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-blue-900">{filing.form_type}</span>
                          <span className="text-xs text-gray-500">{filing.filing_folder}</span>
                          {filing.filing_url && (
                            <a
                              href={filing.filing_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 underline ml-2"
                            >
                              View Filing
                            </a>
                          )}
                        </div>
                        {filing.section_summaries && filing.section_summaries.length > 0 && (
                          <ul className="list-disc pl-5 space-y-1">
                            {filing.section_summaries.map((section: any, sidx: number) => (
                              <li key={sidx}>
                                <span className="font-semibold text-gray-800">{section.section}:</span>{' '}
                                <span className="text-gray-700">
                                  {stripHtml(section.summary)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!data.sec_analysis.filings_found && (
                <div className="text-gray-500">No SEC filings found for the past year.</div>
              )}
            </div>
          ) : (
            <div className="text-gray-500">No SEC data available.</div>
          )}
        </div>

        {/* Federal Reserve Analysis */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">🏛️</span>
            Economic Environment
          </h3>
          {data.fed_analysis && !data.fed_analysis.error ? (
            <div className="space-y-4">
              {/* Key Economic Indicators */}
              {data.fed_analysis.economic_indicators && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Economic Indicators</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {Object.entries(data.fed_analysis.economic_indicators).slice(0, 4).map(([key, value]: [string, any]) => (
                      <div key={key}>
                        <span className="text-gray-600 capitalize">{key.replace('_', ' ')}:</span>
                        <span className={`ml-2 font-medium ${
                          value?.trend === 'increasing' ? 'text-green-500' : 'text-red-500'
                        }`}>
                          {value?.trend || 'N/A'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Sector Analysis */}
              {data.fed_analysis.sector_analysis && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Sector Outlook</h4>
                  <div className="text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sector:</span>
                      <span className="font-medium">{data.fed_analysis.sector_analysis.sector}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Economic Outlook:</span>
                      <span className={`font-medium ${getSentimentColor(data.fed_analysis.sector_analysis.sector_outlook)}`}>
                        {data.fed_analysis.sector_analysis.sector_outlook}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500">Economic analysis in progress or unavailable. <br/> <span className='text-xs text-gray-400'>This feature is coming soon with macroeconomic indicators, sector trends, and FRED data integration.</span></div>
          )}
        </div>
      </div>

      {/* Technical & Earnings Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Technical Analysis */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">📊</span>
            Technical Analysis
          </h3>
          {data.technical_analysis && !data.technical_analysis.error ? (
            <div className="space-y-4">
              {/* Technical Summary */}
              <div className="mb-2 text-gray-700">
                <h4 className="font-semibold text-gray-800 mb-1">Technical Analysis Summary</h4>
                <p className="text-sm break-words max-w-2xl">
                  {/* Prefer trend_analysis if available, else synthesize summary */}
                  {data.technical_analysis.trend_analysis && typeof data.technical_analysis.trend_analysis === 'string' ? (
                    data.technical_analysis.trend_analysis
                  ) : data.technical_analysis.trend_analysis && data.technical_analysis.trend_analysis.trend ? (
                    `Trend: ${data.technical_analysis.trend_analysis.trend} (${data.technical_analysis.trend_analysis.strength || 'N/A'})` +
                    (data.technical_analysis.trend_analysis.comment ? ` - ${data.technical_analysis.trend_analysis.comment}` : '')
                  ) : (
                    // Synthesize summary from available fields
                    (() => {
                      const t = data.technical_analysis;
                      let summary = '';
                      if (t.price_levels) {
                        summary += `Current price is $${t.current_price}, 52-week high: $${t.price_levels["52_week_high"]}, 52-week low: $${t.price_levels["52_week_low"]}. `;
                      }
                      if (t.price_changes) {
                        summary += `Recent price changes: 1d: ${t.price_changes["1_day"]}%, 7d: ${t.price_changes["7_day"]}%, 30d: ${t.price_changes["30_day"]}%. `;
                      }
                      if (t.volume_analysis) {
                        summary += `Volume: ${t.volume_analysis.current_volume} (avg 3m: ${t.volume_analysis.avg_volume_3m}), trend: ${t.volume_analysis.volume_trend}. `;
                      }
                      if (t.technical_indicators && t.technical_indicators.momentum) {
                        summary += `RSI: ${t.technical_indicators.momentum.rsi} (${t.technical_indicators.momentum.rsi_signal}), MACD: ${t.technical_indicators.momentum.macd} (${t.technical_indicators.momentum.macd_trend}). `;
                      }
                      if (t.support_resistance) {
                        summary += `Support: ${t.support_resistance.support}, Resistance: ${t.support_resistance.resistance}. `;
                      }
                      if (t.patterns && Array.isArray(t.patterns) && t.patterns.length > 0) {
                        summary += `Detected patterns: ${t.patterns.join(', ')}.`;
                      }
                      return summary || 'No technical summary available.';
                    })()
                  )}
                </p>
              </div>
              {/* Price Levels */}
              {data.technical_analysis.price_levels && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Price Levels</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Current Price:</span>
                      <span className="ml-2 font-medium">{formatScore(data.technical_analysis.current_price)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">52-Week High:</span>
                      <span className="ml-2 font-medium">{formatScore(data.technical_analysis.price_levels["52_week_high"])}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">52-Week Low:</span>
                      <span className="ml-2 font-medium">{formatScore(data.technical_analysis.price_levels["52_week_low"])}</span>
                    </div>
                  </div>
                </div>
              )}
              {/* Price Changes */}
              {data.technical_analysis.price_changes && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Price Changes</h4>
                  <div className="grid grid-cols-3 gap-4 text-sm text-center">
                    <div>
                      <div className="text-blue-600 font-bold">{formatScore(data.technical_analysis.price_changes["1_day"]) || 0}%</div>
                      <div className="text-gray-600">1 Day</div>
                    </div>
                    <div>
                      <div className="text-blue-600 font-bold">{formatScore(data.technical_analysis.price_changes["7_day"]) || 0}%</div>
                      <div className="text-gray-600">7 Day</div>
                    </div>
                    <div>
                      <div className="text-blue-600 font-bold">{formatScore(data.technical_analysis.price_changes["30_day"]) || 0}%</div>
                      <div className="text-gray-600">30 Day</div>
                    </div>
                  </div>
                </div>
              )}
              {/* Volume Analysis */}
              {data.technical_analysis.volume_analysis && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Volume Analysis</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Current Volume:</span>
                      <span className="ml-2 font-medium">{formatScore(data.technical_analysis.volume_analysis.current_volume)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Avg Volume (3m):</span>
                      <span className="ml-2 font-medium">{formatScore(data.technical_analysis.volume_analysis.avg_volume_3m)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Volume Ratio:</span>
                      <span className="ml-2 font-medium">{formatScore(data.technical_analysis.volume_analysis.volume_ratio)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Volume Trend:</span>
                      <span className="ml-2 font-medium">{data.technical_analysis.volume_analysis.volume_trend}</span>
                    </div>
                  </div>
                </div>
              )}
              {/* Technical Indicators */}
              {data.technical_analysis.technical_indicators && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Technical Indicators</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">RSI:</span>
                      <span className="ml-2 font-medium">{data.technical_analysis.technical_indicators.momentum?.rsi} ({data.technical_analysis.technical_indicators.momentum?.rsi_signal})</span>
                    </div>
                    <div>
                      <span className="text-gray-600">MACD:</span>
                      <span className="ml-2 font-medium">{data.technical_analysis.technical_indicators.momentum?.macd} ({data.technical_analysis.technical_indicators.momentum?.macd_trend})</span>
                    </div>
                    <div>
                      <span className="text-gray-600">MA 20/50/200:</span>
                      <span className="ml-2 font-medium">
                        {data.technical_analysis.technical_indicators.moving_averages?.ma_20}, {data.technical_analysis.technical_indicators.moving_averages?.ma_50}, {data.technical_analysis.technical_indicators.moving_averages?.ma_200}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Bollinger Bands:</span>
                      <span className="ml-2 font-medium">
                        {data.technical_analysis.technical_indicators.volatility?.bollinger_upper} / {data.technical_analysis.technical_indicators.volatility?.bollinger_lower}
                      </span>
                    </div>
                  </div>
                </div>
              )}
              {/* Support & Resistance */}
              {data.technical_analysis.support_resistance && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Support & Resistance</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Support:</span>
                      <span className="ml-2 font-medium">{data.technical_analysis.support_resistance.support}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Resistance:</span>
                      <span className="ml-2 font-medium">{data.technical_analysis.support_resistance.resistance}</span>
                    </div>
                  </div>
                </div>
              )}
              {/* Patterns */}
              {data.technical_analysis.patterns && Array.isArray(data.technical_analysis.patterns) && data.technical_analysis.patterns.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Detected Patterns</h4>
                  <div className="text-sm">
                    {data.technical_analysis.patterns.join(', ')}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500">Technical analysis in progress or unavailable</div>
          )}
        </div>

        {/* Earnings Intelligence */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">📈</span>
            Earnings Intelligence
          </h3>
          
          {data.earnings_analysis && !data.earnings_analysis.error ? (
            <div className="space-y-4">
              {/* Earnings History */}
              {data.earnings_analysis.earnings_history && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Earnings Trends</h4>
                  <div className="text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Avg Growth:</span>
                      <span className={`font-medium ${
                        data.earnings_analysis.earnings_history.avg_growth > 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {formatScore(data.earnings_analysis.earnings_history.avg_growth)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Consistency:</span>
                      <span className="font-medium">{data.earnings_analysis.earnings_history.growth_consistency}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Transcripts Analysis */}
              {data.earnings_analysis.transcripts_analysis && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Management Sentiment</h4>
                  <div className="text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sentiment:</span>
                      <span className={`font-medium ${getSentimentColor(
                        data.earnings_analysis.transcripts_analysis.management_sentiment > 0 ? 'positive' : 'negative'
                      )}`}>
                        {formatScore(data.earnings_analysis.transcripts_analysis.management_sentiment)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Guidance Tone:</span>
                      <span className="font-medium">{data.earnings_analysis.transcripts_analysis.forward_guidance_tone}</span>
                    </div>
                  </div>
                </div>
              )}


            </div>
          ) : (
            <div className="text-gray-500">Earnings analysis in progress or unavailable</div>
          )}
        </div>
      </div>

      {/* Patent & News Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Patent Intelligence */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">💡</span>
            Innovation Intelligence
          </h3>
          
          {data.patent_analysis && !data.patent_analysis.error ? (
            <div className="space-y-4">
              {/* Patent Activity */}
              {data.patent_analysis.patent_activity && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Patent Activity</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Recent Filings:</span>
                      <span className="ml-2 font-medium">{data.patent_analysis.patent_activity.recent_filings || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Filing Trend:</span>
                      <span className={`ml-2 font-medium ${getSentimentColor(
                        data.patent_analysis.patent_activity.filing_trend === 'increasing' ? 'positive' : 'negative'
                      )}`}>
                        {data.patent_analysis.patent_activity.filing_trend}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Innovation Metrics */}
              {data.patent_analysis.innovation_metrics && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Innovation Score</h4>
                  <div className="text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Innovation Index:</span>
                      <span className="font-medium text-blue-600">
                        {data.patent_analysis.innovation_metrics.innovation_index || 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Patent Quality:</span>
                      <span className="font-medium">
                        {data.patent_analysis.innovation_metrics.patent_quality_score || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              )}


            </div>
          ) : (
            <div className="text-gray-500">Patent analysis in progress or unavailable</div>
          )}
        </div>

        {/* News Intelligence */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">🌐</span>
            News Intelligence
          </h3>
          {data.news_analysis && !data.news_analysis.error ? (
            <div className="space-y-4">
              {/* News Sources */}
              {data.news_analysis.news_sources && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">News Coverage</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Total Articles:</span>
                      <span className="ml-2 font-medium">{data.news_analysis.news_sources.total_articles || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Sources:</span>
                      <span className="ml-2 font-medium">{data.news_analysis.news_sources.sources_count || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )}
              {/* Sentiment Analysis */}
              {data.news_analysis.news_breakdown && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Sentiment Breakdown</h4>
                  <div className="grid grid-cols-3 gap-4 text-sm text-center">
                    <div>
                      <div className="text-green-500 font-bold">{data.news_analysis.news_breakdown.positive || 0}</div>
                      <div className="text-gray-600">Positive</div>
                    </div>
                    <div>
                      <div className="text-red-500 font-bold">{data.news_analysis.news_breakdown.negative || 0}</div>
                      <div className="text-gray-600">Negative</div>
                    </div>
                    <div>
                      <div className="text-gray-500 font-bold">{data.news_analysis.news_breakdown.neutral || 0}</div>
                      <div className="text-gray-600">Neutral</div>
                    </div>
                  </div>
                </div>
              )}
              {/* Recent News List */}
              {data.news_analysis.all_news && data.news_analysis.all_news.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Recent News</h4>
                  <ul className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                    {data.news_analysis.all_news.slice(0, 8).map((news: any, idx: number) => (
                      <li key={idx} className="py-2">
                        <div className="flex flex-col md:flex-row md:items-center md:space-x-4 max-w-full">
                          <a href={news.url} target="_blank" rel="noopener noreferrer" className="text-blue-700 font-medium hover:underline break-words max-w-xs truncate" title={stripHtml(news.title)}>{stripHtml(news.title)}</a>
                          <span className="text-xs text-gray-500 break-words max-w-xs truncate">{news.source}</span>
                          {news.published && <span className="text-xs text-gray-400 break-words max-w-xs truncate">{news.published}</span>}
                          {news.sentiment && <span className={`text-xs ml-2 ${news.sentiment === 'positive' ? 'text-green-500' : news.sentiment === 'negative' ? 'text-red-500' : 'text-gray-500'}`}>{news.sentiment}</span>}
                        </div>
                        {news.summary && <div className="text-xs text-gray-600 mt-1 break-words max-w-2xl truncate" title={stripHtml(news.summary)}>{stripHtml(news.summary).slice(0, 200)}{stripHtml(news.summary).length > 200 ? '...' : ''}</div>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500">News analysis in progress or unavailable</div>
          )}
        </div>
      </div>



      {/* Risk Assessment */}
      {data.ai_recommendation?.key_risks && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <span className="text-2xl mr-2">⚠️</span>
            Risk Assessment
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.ai_recommendation.key_risks.map((risk: string, index: number) => (
              <div key={index} className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <div className="text-orange-700 text-sm">{risk}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DeepResearchVisualization; 