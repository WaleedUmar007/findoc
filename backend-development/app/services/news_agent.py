"""
News Agent Service - Browses internet for news about companies
Uses multiple sources including Google News, Yahoo Finance, MarketWatch, and RSS feeds
"""

import asyncio
import re
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
import logging
import requests
from bs4 import BeautifulSoup
import feedparser
from urllib.parse import quote_plus, urljoin

logger = logging.getLogger(__name__)

class NewsAgent:
    """
    News Agent - Browses internet for news about companies
    Uses multiple sources to gather comprehensive news data
    """
    
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        })
        
        # News sources (RSS feeds)
        self.news_sources = {
            'reuters_business': 'https://feeds.reuters.com/reuters/businessNews',
            'marketwatch': 'https://feeds.marketwatch.com/marketwatch/marketpulse/',
            'yahoo_finance': 'https://finance.yahoo.com/rss/',
            'seeking_alpha': 'https://seekingalpha.com/feed.xml',
            'bloomberg': 'https://feeds.bloomberg.com/markets/news.rss',
            'financial_times': 'https://www.ft.com/rss/home',
            'wall_street_journal': 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml',
            'cnbc': 'https://www.cnbc.com/id/100003114/device/rss/rss.html'
        }
    
    def _get_max_articles_for_timeframe(self, timeframe: str) -> int:
        """Determine max articles based on timeframe"""
        timeframe_map = {
            '1d': 10,   # 1 day: 10 articles
            '7d': 20,   # 7 days: 20 articles
            '30d': 40,  # 30 days: 40 articles
            '90d': 60,  # 90 days: 60 articles
            '1y': 100   # 1 year: 100 articles
        }
        return timeframe_map.get(timeframe, 20)

    async def search_google_news(self, company_symbol: str, company_name: str) -> List[Dict[str, Any]]:
        """Search Google News for company-related articles"""
        try:
            # Use Google News RSS feed
            search_query = f"{company_name} {company_symbol}"
            url = f"https://news.google.com/rss/search?q={quote_plus(search_query)}&hl=en-US&gl=US&ceid=US:en"
            
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            feed = feedparser.parse(response.content)
            news_items = []
            
            for entry in feed.entries:
                news_item = {
                    'title': entry.title,
                    'url': entry.link,
                    'published': getattr(entry, 'published', None),
                    'summary': getattr(entry, 'summary', ''),
                    'source': 'Google News',
                    'sentiment': None
                }
                news_items.append(news_item)
            
            return news_items[:15]  # Limit to 15 articles
            
        except Exception as e:
            logger.error(f"Error searching Google News: {e}")
            return []

    async def scrape_yahoo_finance_news(self, company_symbol: str) -> List[Dict[str, Any]]:
        """Scrape Yahoo Finance news for a specific stock symbol"""
        try:
            url = f"https://finance.yahoo.com/quote/{company_symbol}/news/"
            
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            # Use html.parser (built-in) instead of lxml to avoid compilation
            soup = BeautifulSoup(response.content, 'html.parser')
            news_items = []
            
            # Find news articles
            articles = soup.find_all('div', {'data-test-locator': 'mega'}) or soup.find_all('div', class_='Ov(h)')
            
            for article in articles[:10]:  # Limit to 10 articles
                try:
                    title_elem = article.find('h3') or article.find('a')
                    if not title_elem:
                        continue
                    
                    title = title_elem.get_text(strip=True)
                    
                    # Try to find URL
                    url_elem = article.find('a')
                    url = url_elem.get('href') if url_elem else None
                    
                    # Make URL absolute if relative
                    if url and url.startswith('/'):
                        url = f"https://finance.yahoo.com{url}"
                    
                    # Try to get summary
                    summary = ""
                    summary_elem = article.find('p')
                    if summary_elem:
                        summary = summary_elem.get_text(strip=True)
                    
                    if title and url:
                        news_item = {
                            'title': title,
                            'url': url,
                            'published': None,
                            'summary': summary,
                            'source': 'Yahoo Finance',
                            'sentiment': None
                        }
                        news_items.append(news_item)
                        
                except Exception as e:
                    logger.warning(f"Error extracting Yahoo Finance article: {e}")
                    continue
            
            return news_items
            
        except Exception as e:
            logger.error(f"Error scraping Yahoo Finance: {e}")
            return []

    async def scrape_marketwatch_news(self, company_symbol: str, company_name: str) -> List[Dict[str, Any]]:
        """Scrape MarketWatch news for company-related articles"""
        try:
            search_query = f"{company_name} {company_symbol}"
            url = f"https://www.marketwatch.com/search?q={quote_plus(search_query)}&m=Keyword&rpp=25&mp=2007&bd=false&rs=true"
            
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            # Use html.parser (built-in) instead of lxml to avoid compilation
            soup = BeautifulSoup(response.content, 'html.parser')
            news_items = []
            
            # Find news articles
            articles = soup.find_all('div', class_='searchresult') or soup.find_all('div', class_='result')
            
            for article in articles[:10]:  # Limit to 10 articles
                try:
                    title_elem = article.find('a', class_='searchresultlink') or article.find('a')
                    if not title_elem:
                        continue
                    
                    title = title_elem.get_text(strip=True)
                    url = title_elem.get('href')
                    
                    # Make URL absolute if relative
                    if url and url.startswith('/'):
                        url = f"https://www.marketwatch.com{url}"
                    
                    # Try to get summary
                    summary = ""
                    summary_elem = article.find('div', class_='searchresultdesc') or article.find('p')
                    if summary_elem:
                        summary = summary_elem.get_text(strip=True)
                    
                    if title and url:
                        news_item = {
                            'title': title,
                            'url': url,
                            'published': None,
                            'summary': summary,
                            'source': 'MarketWatch',
                            'sentiment': None
                        }
                        news_items.append(news_item)
                        
                except Exception as e:
                    logger.warning(f"Error extracting MarketWatch article: {e}")
                    continue
            
            return news_items
            
        except Exception as e:
            logger.error(f"Error scraping MarketWatch: {e}")
            return []
    
    async def extract_article_content(self, url: str) -> Optional[str]:
        """Extract article content using requests + BeautifulSoup"""
        try:
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            # Use html.parser (built-in) instead of lxml to avoid compilation
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Try to find article content using common selectors
            content_selectors = [
                'article',
                '.article-content',
                '.story-content',
                '.post-content',
                '.entry-content',
                'div[data-module="ArticleBody"]',
                '.caas-body'
            ]
            
            content = ""
            for selector in content_selectors:
                content_elem = soup.select_one(selector)
                if content_elem:
                    content = content_elem.get_text(strip=True)
                    break
            
            # If no specific content found, try to get all paragraphs
            if not content:
                paragraphs = soup.find_all('p')
                content = ' '.join([p.get_text(strip=True) for p in paragraphs[:5]])
            
            return content[:1000] if content else None  # Limit to 1000 chars
            
        except Exception as e:
            logger.warning(f"Error extracting article content from {url}: {e}")
            return None
    
    async def search_financial_news_apis(self, company_symbol: str, company_name: str) -> List[Dict[str, Any]]:
        """Search financial news using various APIs and RSS feeds"""
        news_items = []
        
        # Search RSS feeds
        for source_name, rss_url in self.news_sources.items():
            try:
                response = self.session.get(rss_url, timeout=10)
                response.raise_for_status()
                
                feed = feedparser.parse(response.content)
                
                for entry in feed.entries:
                    # Check if entry is related to our company
                    title_lower = entry.title.lower()
                    summary_lower = getattr(entry, 'summary', '').lower()
                    
                    if (company_symbol.lower() in title_lower or 
                        company_name.lower() in title_lower or
                        company_symbol.lower() in summary_lower or
                        company_name.lower() in summary_lower):
                        
                        news_item = {
                            'title': entry.title,
                            'url': entry.link,
                            'published': getattr(entry, 'published', None),
                            'summary': getattr(entry, 'summary', ''),
                            'source': source_name.replace('_', ' ').title(),
                            'sentiment': None
                        }
                        news_items.append(news_item)
                
            except Exception as e:
                logger.warning(f"Error fetching from {source_name}: {e}")
                continue
        
        return news_items
    
    async def browse_internet_for_news(self, company_symbol: str, company_name: str, timeframe: str = '7d') -> Dict[str, Any]:
        """
        Main method - Browse internet for news about the company
        This is the primary interface for the News Agent
        """
        logger.info(f"News Agent: Starting internet browse for {company_name} ({company_symbol}) with {timeframe} timeframe")
        
        # Determine number of articles based on timeframe
        max_articles = self._get_max_articles_for_timeframe(timeframe)
        logger.info(f"News Agent: Targeting {max_articles} articles for {timeframe} timeframe")
        
        all_news = []
        
        # Gather news from multiple sources concurrently
        tasks = [
            self.search_google_news(company_symbol, company_name),
            self.scrape_yahoo_finance_news(company_symbol),
            self.scrape_marketwatch_news(company_symbol, company_name),
            self.search_financial_news_apis(company_symbol, company_name)
        ]
        
        try:
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            for result in results:
                if isinstance(result, Exception):
                    logger.error(f"News gathering error: {result}")
                elif isinstance(result, list):
                    all_news.extend(result)
            
        except Exception as e:
            logger.error(f"Error in concurrent news gathering: {e}")
        
        # Remove duplicates based on URL
        unique_news = []
        seen_urls = set()
        
        for news_item in all_news:
            if news_item['url'] not in seen_urls:
                unique_news.append(news_item)
                seen_urls.add(news_item['url'])
        
        # Sort by published date (most recent first)
        unique_news.sort(key=lambda x: x.get('published', ''), reverse=True)
        
        # Limit to max articles based on timeframe
        top_news = unique_news[:max_articles]
        
        # Categorize news by sentiment keywords (basic categorization)
        positive_keywords = ['growth', 'profit', 'gain', 'rise', 'increase', 'bullish', 'positive', 'strong', 'beat', 'exceed', 'up', 'surge', 'rally', 'boost']
        negative_keywords = ['loss', 'decline', 'fall', 'drop', 'bearish', 'negative', 'weak', 'miss', 'concern', 'risk', 'down', 'crash', 'plunge', 'warning']
        
        positive_news = []
        negative_news = []
        neutral_news = []
        
        for news in top_news:
            title_lower = news['title'].lower()
            summary_lower = news['summary'].lower()
            text = f"{title_lower} {summary_lower}"
            
            positive_score = sum(1 for keyword in positive_keywords if keyword in text)
            negative_score = sum(1 for keyword in negative_keywords if keyword in text)
            
            if positive_score > negative_score:
                news['sentiment'] = 'positive'
                positive_news.append(news)
            elif negative_score > positive_score:
                news['sentiment'] = 'negative'
                negative_news.append(news)
            else:
                news['sentiment'] = 'neutral'
                neutral_news.append(news)
        
        # Create comprehensive result
        result = {
            'company_symbol': company_symbol,
            'company_name': company_name,
            'total_news_found': len(top_news),
            'news_breakdown': {
                'positive': len(positive_news),
                'negative': len(negative_news),
                'neutral': len(neutral_news)
            },
            'all_news': top_news,
            'positive_news': positive_news,
            'negative_news': negative_news,
            'neutral_news': neutral_news,
            'search_timestamp': datetime.now().isoformat(),
            'timeframe': timeframe,
            'agent_status': 'completed'
        }
        
        logger.info(f"News Agent: Completed browse for {company_symbol}. Found {len(top_news)} articles")
        return result

# Singleton instance
news_agent = NewsAgent() 