# CGI Module Replacement for Python 3.13+
# Place this file in your project and import it before other modules

import sys
import urllib.parse
from io import StringIO

class FieldStorage:
    """Simple replacement for cgi.FieldStorage"""
    def __init__(self, *args, **kwargs):
        self.list = []
        self.file = None
        
    def getvalue(self, key, default=None):
        return default
        
    def __getitem__(self, key):
        return ""
        
    def __contains__(self, key):
        return False

def parse_qs(qs, keep_blank_values=False, strict_parsing=False):
    """Simple replacement for cgi.parse_qs"""
    return urllib.parse.parse_qs(qs, keep_blank_values, strict_parsing)

def parse_qsl(qs, keep_blank_values=False, strict_parsing=False):
    """Simple replacement for cgi.parse_qsl"""
    return urllib.parse.parse_qsl(qs, keep_blank_values, strict_parsing)

def parse_header(line):
    """Parse Content-Type header and return main type and parameters"""
    try:
        if not line:
            return '', {}
        
        # Split main type and parameters
        parts = line.split(';', 1)
        main_type = parts[0].strip().lower()
        
        params = {}
        if len(parts) > 1:
            # Parse parameters
            param_str = parts[1]
            for param in param_str.split(';'):
                if '=' in param:
                    key, value = param.split('=', 1)
                    params[key.strip().lower()] = value.strip(' "')
        
        return main_type, params
    except Exception:
        return '', {}

def escape(s, quote=False):
    """Escape HTML characters"""
    s = s.replace("&", "&amp;")
    s = s.replace("<", "&lt;")
    s = s.replace(">", "&gt;")
    if quote:
        s = s.replace('"', "&quot;")
        s = s.replace("'", "&#x27;")
    return s

# Module-level CGI class for backward compatibility
class CGIModule:
    """Module-level CGI compatibility"""
    
    @staticmethod
    def parse_header(line):
        return parse_header(line)
    
    @staticmethod
    def parse_qs(qs, keep_blank_values=False, strict_parsing=False):
        return parse_qs(qs, keep_blank_values, strict_parsing)
    
    @staticmethod
    def parse_qsl(qs, keep_blank_values=False, strict_parsing=False):
        return parse_qsl(qs, keep_blank_values, strict_parsing)
    
    @staticmethod
    def escape(s, quote=False):
        return escape(s, quote)

# Create the module instance  
sys.modules['cgi'] = CGIModule() 