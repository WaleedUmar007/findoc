#!/usr/bin/env python3
"""
Quick test script - Tests core functionality step by step
"""

def test_core_packages():
    """Test core packages that should never require compilation"""
    print("🧪 Testing core packages...")
    
    try:
        import fastapi
        print("✅ FastAPI")
        
        import uvicorn
        print("✅ Uvicorn")
        
        import requests
        print("✅ Requests")
        
        import bs4
        print("✅ BeautifulSoup4")
        
        import feedparser
        print("✅ FeedParser")
        
        import dotenv
        print("✅ Python-dotenv")
        
        return True
        
    except ImportError as e:
        print(f"❌ Core package error: {e}")
        return False

def test_optional_packages():
    """Test packages that might require compilation"""
    print("\n🧪 Testing optional packages...")
    
    results = {}
    
    # Test yfinance
    try:
        import yfinance
        print("✅ yfinance")
        results['yfinance'] = True
    except ImportError as e:
        print(f"❌ yfinance: {e}")
        results['yfinance'] = False
    
    # Test Google AI
    try:
        import google.generativeai
        print("✅ Google Generative AI")
        results['google_ai'] = True
    except ImportError as e:
        print(f"❌ Google AI: {e}")
        results['google_ai'] = False
    
    # Test httpx
    try:
        import httpx
        print("✅ httpx")
        results['httpx'] = True
    except ImportError as e:
        print(f"❌ httpx: {e}")
        results['httpx'] = False
    
    return results

def test_web_scraping():
    """Test web scraping functionality"""
    print("\n🧪 Testing web scraping...")
    
    try:
        from bs4 import BeautifulSoup
        import requests
        
        # Test basic HTML parsing
        html = "<html><body><h1>Test</h1></body></html>"
        soup = BeautifulSoup(html, 'html.parser')
        
        if soup.find('h1').text == "Test":
            print("✅ HTML parsing works")
            return True
        else:
            print("❌ HTML parsing failed")
            return False
            
    except Exception as e:
        print(f"❌ Web scraping test failed: {e}")
        return False

if __name__ == "__main__":
    print("🚀 Quick Installation Test\n")
    
    # Test core packages (required)
    if not test_core_packages():
        print("\n❌ Core packages failed. Please install:")
        print("pip install fastapi uvicorn requests beautifulsoup4 feedparser python-dotenv")
        exit(1)
    
    # Test optional packages
    optional_results = test_optional_packages()
    
    # Test web scraping
    scraping_works = test_web_scraping()
    
    print("\n📊 RESULTS:")
    print("✅ Core packages: WORKING")
    print(f"{'✅' if optional_results.get('yfinance', False) else '❌'} yfinance: {'WORKING' if optional_results.get('yfinance', False) else 'FAILED'}")
    print(f"{'✅' if optional_results.get('google_ai', False) else '❌'} Google AI: {'WORKING' if optional_results.get('google_ai', False) else 'FAILED'}")
    print(f"{'✅' if optional_results.get('httpx', False) else '❌'} httpx: {'WORKING' if optional_results.get('httpx', False) else 'FAILED'}")
    print(f"{'✅' if scraping_works else '❌'} Web scraping: {'WORKING' if scraping_works else 'FAILED'}")
    
    # Determine if we can run the backend
    core_working = True
    news_agent_working = scraping_works
    stock_agent_working = optional_results.get('yfinance', False)
    ai_working = optional_results.get('google_ai', False)
    
    print("\n🎯 SYSTEM STATUS:")
    if core_working and news_agent_working and stock_agent_working:
        print("✅ Backend can run with basic functionality")
        if ai_working:
            print("✅ Full AI features available")
        else:
            print("⚠️  AI features limited (Google AI not available)")
        
        print("\n🚀 NEXT STEPS:")
        print("1. Copy env_example.txt to .env")
        if ai_working:
            print("2. Add your Google Gemini API key to .env")
        print("3. Run: uvicorn app.main:app --reload")
        
    else:
        print("❌ Backend cannot run - missing critical packages")
        print("\n🔧 INSTALL MISSING PACKAGES:")
        if not stock_agent_working:
            print("pip install yfinance")
        if not ai_working:
            print("pip install google-generativeai")
        if not optional_results.get('httpx', False):
            print("pip install httpx") 