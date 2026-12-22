#!/usr/bin/env python3
"""Local static server for Solus. Usage: python serve.py [port]"""
import http.server
import os
import socketserver
import sys
import webbrowser
from functools import partial
from pathlib import Path

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
ROOT = Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
        ".jsonl": "application/x-ndjson",
        ".woff2": "font/woff2",
        ".svg": "image/svg+xml",
        ".mjs": "text/javascript",
        ".js": "text/javascript",
        ".json": "application/json",
        ".webp": "image/webp",
        ".webm": "video/webm",
        ".wasm": "application/wasm",
        ".onnx": "application/octet-stream",
        ".mp4": "video/mp4",
        ".mov": "video/quicktime",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()


if __name__ == "__main__":
    handler = partial(Handler, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), handler) as httpd:
        url = f"http://127.0.0.1:{PORT}/"
        print(f"Solus running at {url}  (Ctrl+C to stop)")
        if not os.environ.get("SOLUS_NO_BROWSER"):
            try:
                webbrowser.open(url)
            except Exception:
                pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")
