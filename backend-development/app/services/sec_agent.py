from sec_edgar_downloader import Downloader
import os
from datetime import datetime, timedelta
from bs4 import BeautifulSoup
from ..services.gemini_service import gemini_service
import re

class SECAgent:
    def __init__(self):
        self.downloader = Downloader("Stocks Investment Dashboard", "your@email.com")
        self.download_dir = os.path.join(os.getcwd(), "sec-edgar-filings")

    async def fetch_filings(self, symbol: str) -> dict:
        try:
            today = datetime.now()
            one_year_ago = today - timedelta(days=365)
            after_date = one_year_ago.strftime("%Y-%m-%d")
            # Download all major form types
            form_types = ["10-K", "10-Q", "8-K", "11-K", "S-1", "S-3", "S-4", "20-F", "40-F", "6-K"]
            filings_info = []
            filing_summaries = []
            total_filings_count = 0
            filings_count = {}
            for form_type in form_types:
                count = self.downloader.get(form_type, symbol, after=after_date)
                filings_count[form_type] = count
                form_dir = os.path.join(self.download_dir, symbol.upper(), form_type)
                if os.path.exists(form_dir):
                    subdirs = [d for d in os.listdir(form_dir) if os.path.isdir(os.path.join(form_dir, d))]
                    for filing_folder in sorted(subdirs, reverse=True):
                        filing_path = os.path.join(form_dir, filing_folder)
                        files = os.listdir(filing_path)
                        main_doc = next((f for f in files if f.endswith(".htm") or f.endswith(".html")), None)
                        if not main_doc:
                            main_doc = next((f for f in files if f.endswith(".txt")), None)
                        filing_url = None
                        if main_doc:
                            filing_url = f"https://www.sec.gov/Archives/edgar/data/{symbol.lower()}/{filing_folder}/{main_doc}"
                        section_summaries = []
                        if main_doc:
                            try:
                                with open(os.path.join(filing_path, main_doc), encoding="utf-8", errors="ignore") as f:
                                    text = f.read()
                                    if main_doc.endswith(".htm") or main_doc.endswith(".html"):
                                        soup = BeautifulSoup(text, "html.parser")
                                        raw_text = soup.get_text(separator="\n")
                                    else:
                                        raw_text = text
                                    # Try to extract key sections for 10-K/10-Q, else just summarize the whole doc for other forms
                                    if form_type in ["10-K", "10-Q"]:
                                        sections = {
                                            "Business Overview": r"(?i)(item\s*1\.?\s*business)(.*?)(item\s*1a\.?|item\s*2\.?|risk factors)",
                                            "Risk Factors": r"(?i)(item\s*1a\.?\s*risk factors)(.*?)(item\s*1b\.?|item\s*2\.?|unresolved staff comments)",
                                            "MD&A": r"(?i)(item\s*7\.?\s*management[’']?s discussion and analysis)(.*?)(item\s*7a\.?|item\s*8\.?|financial statements)"
                                        }
                                        for section, pattern in sections.items():
                                            match = re.search(pattern, raw_text, re.DOTALL)
                                            if match:
                                                section_text = match.group(2).strip()
                                                if section_text:
                                                    prompt = f"Summarize the following section from a SEC {form_type} filing for {symbol} in plain English for investors. Section: {section}\n\n{section_text[:4000]}"
                                                    try:
                                                        gemini_result = await gemini_service.analyze_investment_opportunity(prompt)
                                                        summary = gemini_result.get("analysis", "Summary unavailable.")
                                                    except Exception:
                                                        summary = "Summary unavailable."
                                                    section_summaries.append({
                                                        "section": section,
                                                        "summary": summary
                                                    })
                                        if not section_summaries:
                                            section_summaries.append({"section": "General", "summary": "No meaningful content found in this filing."})
                                    else:
                                        # For other forms, summarize the whole document
                                        prompt = f"Summarize the following SEC {form_type} filing for {symbol} in plain English for investors.\n\n{raw_text[:4000]}"
                                        try:
                                            gemini_result = await gemini_service.analyze_investment_opportunity(prompt)
                                            summary = gemini_result.get("analysis", "Summary unavailable.")
                                        except Exception:
                                            summary = "Summary unavailable."
                                        section_summaries.append({"section": "General", "summary": summary})
                            except Exception:
                                section_summaries.append({"section": "General", "summary": "Could not parse filing content."})
                        filing_summary_text = "\n".join([f"{s['section']}: {s['summary']}" for s in section_summaries])
                        filings_info.append({
                            "form_type": form_type,
                            "filing_folder": filing_folder,
                            "filing_url": filing_url,
                            "local_path": os.path.join(filing_path, main_doc) if main_doc else None,
                            "downloaded_at": datetime.now().isoformat(),
                            "section_summaries": section_summaries
                        })
                        if filing_summary_text:
                            filing_summaries.append(f"{form_type} ({filing_folder}): {filing_summary_text}")
                        total_filings_count += 1
            overall_summary = "No summary available for filings in the past year."
            if filing_summaries:
                try:
                    summary_prompt = "Here are real, section-based summaries of ALL SEC filings for the past year (not just 10-K/10-Q). Write a concise, plain-English overview for an investor, highlighting major events, trends, or changes. Only use the information provided.\n\n" + "\n".join(filing_summaries)
                    gemini_result = await gemini_service.analyze_investment_opportunity(summary_prompt)
                    overall_summary = gemini_result.get("analysis", overall_summary)
                except Exception:
                    overall_summary = "Summary unavailable."
            return {
                "filings_found": bool(filings_info),
                "filings": filings_info,
                "message": f"{total_filings_count} SEC filings for {symbol} downloaded from the past year.",
                "filings_count": filings_count,
                "summary": overall_summary
            }
        except Exception as e:
            return {"error": str(e), "filings_found": False} 