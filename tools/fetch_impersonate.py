"""Záložné stiahnutie feedu ako prehliadač Chrome (curl_cffi), keď obchod odmietne bežného klienta.

Použitie: python3 tools/fetch_impersonate.py URL SÚBOR
Volá ho feeds/fetch.ts. V GitHub Actions sa curl_cffi inštaluje cez pip.
"""
import sys

from curl_cffi import requests

url, out = sys.argv[1], sys.argv[2]
resp = requests.get(url, impersonate="chrome", timeout=180)
resp.raise_for_status()
with open(out, "wb") as f:
    f.write(resp.content)
