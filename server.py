#!/usr/bin/env python3
"""Cholan: python3 server.py [port] [--cert cert.pem --key key.pem] [--host 0.0.0.0]"""
import argparse
import json
import ssl
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
AUDIO = {".mp3", ".m4a", ".ogg", ".wav", ".flac"}


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] != "/api.php":
            return super().do_GET()
        songs = [{"file": f.name, "name": f.stem, "url": "music/" + quote(f.name)}
                 for f in sorted((ROOT / "music").iterdir()) if f.suffix.lower() in AUDIO]
        body = json.dumps(songs).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("port", nargs="?", type=int, default=8000)
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--cert")
    p.add_argument("--key")
    a = p.parse_args()
    with ThreadingHTTPServer((a.host, a.port), partial(Handler, directory=str(ROOT))) as server:
        if a.cert:
            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ctx.load_cert_chain(a.cert, a.key)
            server.socket = ctx.wrap_socket(server.socket, server_side=True)
        print(f"Khulun: {'https' if a.cert else 'http'}://localhost:{a.port}")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer bondho.")


if __name__ == "__main__":
    main()
