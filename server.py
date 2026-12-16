#!/usr/bin/env python3
"""Sur Player-er local server. Cholan: python3 server.py [port]"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    folder = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(folder))
    with ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"Khulun: http://localhost:{port}  (bondho korte Ctrl+C)")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer bondho.")


if __name__ == "__main__":
    main()
