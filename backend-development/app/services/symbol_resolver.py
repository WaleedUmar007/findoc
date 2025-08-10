"""
Symbol Resolver Service - Converts company names to stock symbols and crypto symbols
"""

import yfinance as yf
from typing import Dict, List, Optional, Any
from loguru import logger
import re
from .crypto_service import CryptoService

class SymbolResolver:
    """
    Service to resolve company names to stock symbols and crypto symbols
    """
    
    def __init__(self):
        self.crypto_service = CryptoService()
        
        # Common company name to symbol mappings
        self.common_mappings = {
            # Tech companies
            "apple": "AAPL",
            "microsoft": "MSFT",
            "google": "GOOGL",
            "alphabet": "GOOGL",
            "amazon": "AMZN",
            "meta": "META",
            "facebook": "META",
            "tesla": "TSLA",
            "nvidia": "NVDA",
            "netflix": "NFLX",
            "adobe": "ADBE",
            "salesforce": "CRM",
            "oracle": "ORCL",
            "intel": "INTC",
            "amd": "AMD",
            "qualcomm": "QCOM",
            "broadcom": "AVGO",
            "cisco": "CSCO",
            "ibm": "IBM",
            "paypal": "PYPL",
            "uber": "UBER",
            "lyft": "LYFT",
            "airbnb": "ABNB",
            "zoom": "ZM",
            "slack": "WORK",
            "twitter": "TWTR",
            "snapchat": "SNAP",
            "pinterest": "PINS",
            "shopify": "SHOP",
            "square": "SQ",
            "block": "SQ",
            "spotify": "SPOT",
            "discord": "DISCORD",
            "roblox": "RBLX",
            "palantir": "PLTR",
            "snowflake": "SNOW",
            "datadog": "DDOG",
            "crowdstrike": "CRWD",
            "okta": "OKTA",
            "twilio": "TWLO",
            "mongodb": "MDB",
            "elastic": "ESTC",
            "atlassian": "TEAM",
            "servicenow": "NOW",
            "workday": "WDAY",
            "splunk": "SPLK",
            "veeva": "VEEV",
            "zscaler": "ZS",
            "cloudflare": "NET",
            "fastly": "FSLY",
            "unity": "U",
            "docusign": "DOCU",
            "hubspot": "HUBS",
            "zendesk": "ZEN",
            "asana": "ASAN",
            "monday": "MNDY",
            "notion": "NOTION",
            "figma": "FIGMA",
            "canva": "CANVA",
            
            # Financial companies
            "berkshire hathaway": "BRK.A",
            "berkshire": "BRK.A",
            "jpmorgan": "JPM",
            "jp morgan": "JPM",
            "bank of america": "BAC",
            "wells fargo": "WFC",
            "goldman sachs": "GS",
            "morgan stanley": "MS",
            "citigroup": "C",
            "american express": "AXP",
            "visa": "V",
            "mastercard": "MA",
            "paypal": "PYPL",
            "square": "SQ",
            "robinhood": "HOOD",
            "coinbase": "COIN",
            
            # Healthcare & Pharma
            "johnson & johnson": "JNJ",
            "pfizer": "PFE",
            "moderna": "MRNA",
            "abbvie": "ABBV",
            "merck": "MRK",
            "bristol myers": "BMY",
            "eli lilly": "LLY",
            "novartis": "NVS",
            "roche": "RHHBY",
            "astrazeneca": "AZN",
            "glaxosmithkline": "GSK",
            "gilead": "GILD",
            "biogen": "BIIB",
            "regeneron": "REGN",
            "vertex": "VRTX",
            "illumina": "ILMN",
            "teladoc": "TDOC",
            "peloton": "PTON",
            
            # Consumer & Retail
            "walmart": "WMT",
            "target": "TGT",
            "costco": "COST",
            "home depot": "HD",
            "lowes": "LOW",
            "nike": "NKE",
            "adidas": "ADDYY",
            "starbucks": "SBUX",
            "mcdonalds": "MCD",
            "coca cola": "KO",
            "pepsi": "PEP",
            "procter & gamble": "PG",
            "unilever": "UL",
            "disney": "DIS",
            "comcast": "CMCSA",
            "verizon": "VZ",
            "att": "T",
            "t-mobile": "TMUS",
            
            # Energy & Materials
            "exxon": "XOM",
            "chevron": "CVX",
            "conocophillips": "COP",
            "marathon": "MPC",
            "valero": "VLO",
            "kinder morgan": "KMI",
            "enterprise products": "EPD",
            "enbridge": "ENB",
            "tc energy": "TRP",
            
            # Automotive
            "ford": "F",
            "general motors": "GM",
            "ferrari": "RACE",
            "volkswagen": "VWAGY",
            "toyota": "TM",
            "honda": "HMC",
            "bmw": "BMWYY",
            "mercedes": "DDAIF",
            "stellantis": "STLA",
            "rivian": "RIVN",
            "lucid": "LCID",
            "nio": "NIO",
            "xpeng": "XPEV",
            "li auto": "LI",
            
            # Crypto companies (stock symbols)
            "microstrategy": "MSTR",
            "marathon digital": "MARA",
            "riot blockchain": "RIOT",
            "cleanspark": "CLSK",
            "hut 8": "HUT",
            "bitfarms": "BITF",
            "canaan": "CAN",
            "ebang": "EBON",
            "bit digital": "BTBT",
            "grayscale bitcoin trust": "GBTC",
            "proshares bitcoin": "BITO"
        }
        
        # Add crypto mappings (these will be handled by crypto service)
        self.crypto_mappings = {
            "bitcoin": "BTC",
            "ethereum": "ETH",
            "binance coin": "BNB",
            "ripple": "XRP",
            "cardano": "ADA",
            "solana": "SOL",
            "polkadot": "DOT",
            "dogecoin": "DOGE",
            "avalanche": "AVAX",
            "shiba inu": "SHIB",
            "polygon": "MATIC",
            "litecoin": "LTC",
            "uniswap": "UNI",
            "chainlink": "LINK",
            "cosmos": "ATOM",
            "vechain": "VET",
            "filecoin": "FIL",
            "tron": "TRX",
            "ethereum classic": "ETC",
            "stellar": "XLM",
            "algorand": "ALGO",
            "decentraland": "MANA",
            "the sandbox": "SAND",
            "crypto.com coin": "CRO",
            "near protocol": "NEAR",
            "apecoin": "APE",
            "flow": "FLOW",
            "internet computer": "ICP",
            "hedera": "HBAR",
            "elrond": "EGLD"
        }

    def resolve_symbol(self, query: str) -> Dict[str, Any]:
        """
        Resolve a company name or symbol to a valid stock symbol or crypto symbol
        
        Args:
            query: Company name, stock symbol, or crypto symbol/name to resolve
            
        Returns:
            Dictionary with resolved symbol and company info
        """
        try:
            logger.info(f"🔍 Resolving symbol for query: {query}")
            
            # Clean the query
            query_clean = query.strip().lower()
            
            # First, check if it's a crypto symbol or name
            if self.crypto_service.is_crypto_symbol(query) or self.crypto_service.is_crypto_name(query):
                logger.info(f"🪙 Detected crypto query: {query}")
                
                # Check crypto mappings first
                if query_clean in self.crypto_mappings:
                    crypto_symbol = self.crypto_mappings[query_clean]
                    return {
                        "symbol": crypto_symbol,
                        "company_name": query_clean.title(),
                        "method": "crypto_mapping",
                        "confidence": "high",
                        "asset_type": "crypto"
                    }
                
                # Try direct crypto symbol
                if self.crypto_service.is_crypto_symbol(query):
                    return {
                        "symbol": query.upper(),
                        "company_name": query.upper(),
                        "method": "direct_crypto_symbol",
                        "confidence": "high",
                        "asset_type": "crypto"
                    }
                
                # Try crypto name resolution
                try:
                    # This will throw an exception if not found
                    crypto_id = self.crypto_service._resolve_crypto_id(query)
                    return {
                        "symbol": query.upper(),
                        "company_name": query.title(),
                        "method": "crypto_name_resolution",
                        "confidence": "medium",
                        "asset_type": "crypto"
                    }
                except:
                    pass
            
            # If it's already a valid stock symbol format, try it first
            if self._is_likely_symbol(query):
                symbol = query.upper()
                if self._validate_symbol(symbol):
                    return {
                        "symbol": symbol,
                        "company_name": self._get_company_name(symbol),
                        "method": "direct_symbol",
                        "confidence": "high",
                        "asset_type": "stock"
                    }
            
            # Check common stock mappings
            if query_clean in self.common_mappings:
                symbol = self.common_mappings[query_clean]
                return {
                    "symbol": symbol,
                    "company_name": self._get_company_name(symbol),
                    "method": "common_mapping",
                    "confidence": "high",
                    "asset_type": "stock"
                }
            
            # Try partial matches in common stock mappings
            for name, symbol in self.common_mappings.items():
                if query_clean in name or name in query_clean:
                    return {
                        "symbol": symbol,
                        "company_name": self._get_company_name(symbol),
                        "method": "partial_mapping",
                        "confidence": "medium",
                        "asset_type": "stock"
                    }
            
            # If nothing found, try as a stock symbol anyway
            symbol = query.upper()
            if self._validate_symbol(symbol):
                return {
                    "symbol": symbol,
                    "company_name": self._get_company_name(symbol),
                    "method": "fallback_symbol",
                    "confidence": "low",
                    "asset_type": "stock"
                }
            
            # Last resort: return the query as-is with low confidence
            logger.warning(f"⚠️ Could not resolve symbol for: {query}")
            return {
                "symbol": query.upper(),
                "company_name": query.title(),
                "method": "no_resolution",
                "confidence": "low",
                "warning": f"Could not resolve '{query}' to a known stock or crypto symbol",
                "asset_type": "unknown"
            }
            
        except Exception as e:
            logger.error(f"❌ Error resolving symbol for {query}: {e}")
            return {
                "symbol": query.upper(),
                "company_name": query.title(),
                "method": "error",
                "confidence": "low",
                "error": str(e),
                "asset_type": "unknown"
            }
    
    def _is_likely_symbol(self, query: str) -> bool:
        """Check if query looks like a stock symbol"""
        # Stock symbols are typically 1-5 characters, all uppercase, letters only
        return (
            len(query) <= 5 and 
            query.isalpha() and 
            query.isupper()
        )
    
    def _validate_symbol(self, symbol: str) -> bool:
        """Validate if a symbol exists by trying to fetch basic info"""
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info
            # Check if we got valid data
            return 'symbol' in info or 'shortName' in info or 'longName' in info
        except:
            return False
    
    def _get_company_name(self, symbol: str) -> str:
        """Get company name for a symbol"""
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info
            return info.get('longName', info.get('shortName', symbol))
        except:
            return symbol
    
    def search_companies(self, query: str, limit: int = 10) -> List[Dict[str, Any]]:
        """
        Search for companies matching the query
        
        Args:
            query: Search query
            limit: Maximum number of results
            
        Returns:
            List of matching companies with symbols
        """
        try:
            logger.info(f"🔍 Searching companies for: {query}")
            
            results = []
            query_lower = query.lower()
            
            # Search in common mappings
            for name, symbol in self.common_mappings.items():
                if query_lower in name or name in query_lower:
                    company_name = self._get_company_name(symbol)
                    results.append({
                        "symbol": symbol,
                        "company_name": company_name,
                        "match_type": "name_match",
                        "confidence": "high"
                    })
                    
                    if len(results) >= limit:
                        break
            
            return results[:limit]
            
        except Exception as e:
            logger.error(f"Error searching companies: {e}")
            return []

# Singleton instance
symbol_resolver = SymbolResolver() 