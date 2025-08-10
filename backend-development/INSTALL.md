# Installation Guide - Avoiding Rust Compilation Issues

## 🚨 Problem
Some packages require Rust compilation on Windows, which can cause installation failures.

## ✅ Solution
Install packages in steps to avoid compilation issues.

## 📋 Step-by-Step Installation

### Step 1: Install Core Packages (No Compilation Required)
```bash
cd backend-development
pip install fastapi uvicorn[standard] requests beautifulsoup4 feedparser python-dotenv
```

### Step 2: Install yfinance (Stock Data)
```bash
pip install yfinance
```

### Step 3: Install Google AI (Try multiple approaches)

**Option A: Latest version (recommended)**
```bash
pip install google-generativeai --upgrade
```

**Option B: If Option A fails, try specific version**
```bash
pip install google-generativeai==0.7.2
```

**Option C: If both fail, install dependencies separately**
```bash
pip install google-auth google-api-core protobuf tqdm
pip install google-generativeai --no-deps
```

### Step 4: Install Remaining Packages
```bash
pip install httpx
```

### Step 5: Test Installation
```bash
python test_install.py
```

## 🔧 Alternative: Use Pre-compiled Wheels

If you still get Rust errors, try installing from pre-compiled wheels:

```bash
pip install --only-binary=all -r requirements-minimal.txt
```

## 🚀 Quick Test

Create a simple test file `quick_test.py`:

```python
# Test basic imports
try:
    import fastapi
    import requests
    import bs4
    import feedparser
    print("✅ Core packages working!")
    
    import yfinance
    print("✅ yfinance working!")
    
    import google.generativeai
    print("✅ Google AI working!")
    
    print("🎉 All packages installed successfully!")
    
except ImportError as e:
    print(f"❌ Import error: {e}")
```

## 🆘 If All Else Fails

Use this minimal working version without Google AI:

```bash
pip install fastapi uvicorn requests beautifulsoup4 feedparser python-dotenv yfinance httpx
```

Then modify the code to skip Google AI features temporarily.

## 📞 Next Steps

Once installation is successful:
1. Copy `env_example.txt` to `.env`
2. Add your Google Gemini API key
3. Run: `uvicorn app.main:app --reload` 