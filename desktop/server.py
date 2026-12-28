"""Tiny local server for the Quillboard desktop app.

Serves the built site at http://localhost:5178. The address must never change: the browser stores the
books per address, so a different port would show an empty bookshelf. Only this Mac can reach it.
"""
import os
import posixpath
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

PORT = 5178
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site")


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=SITE, **kwargs)

    def send_head(self):
        # Pages such as /book/x/chapter/y are drawn by the app itself, so they all get index.html.
        path = unquote(urlsplit(self.path).path)
        if not os.path.isfile(self.translate_path(self.path)):
            if posixpath.splitext(path)[1]:
                self.send_error(404)
                return None
            self.path = "/index.html"
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def daemonize():
    """Detach, so the server outlives the launcher that started it."""
    if os.fork():
        os._exit(0)
    os.setsid()
    if os.fork():
        os._exit(0)
    log = os.open(os.path.expanduser("~/Library/Logs/quillboard-app.log"), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o644)
    null = os.open(os.devnull, os.O_RDONLY)
    os.dup2(null, 0)
    os.dup2(log, 1)
    os.dup2(log, 2)


if __name__ == "__main__":
    # Bind first, so a busy port fails loudly in the launcher instead of silently in the background.
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    if "--foreground" not in sys.argv:
        daemonize()
    httpd.serve_forever()
