"""Tiny local server for the Quillboard desktop app.

Serves the built site at http://localhost:5178. The address must never change: the browser stores the
books per address, so a different port would show an empty bookshelf. Only this Mac can reach it.

It also runs the "Check for updates" button: fetch the latest code with git, build it, and switch over.
"""
import json
import os
import posixpath
import re
import subprocess
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

PORT = int(os.environ.get("QUILLBOARD_PORT", "5178"))
DATA = os.environ.get("QUILLBOARD_DATA") or os.path.expanduser("~/Library/Application Support/Quillboard")
CURRENT = os.path.join(DATA, "current")
COPIES = os.path.join(DATA, "before-update")
KEEP_COPIES = 10
updating = threading.Lock()


class Problem(Exception):
    """Something to explain to the person using the app."""


def build_info():
    with open(os.path.join(CURRENT, "build.json"), encoding="utf-8") as f:
        return json.load(f)


def run(args, info, timeout):
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "QUILLBOARD_DATA": DATA}
    env["PATH"] = os.pathsep.join([info["nodeDir"], "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"])
    try:
        r = subprocess.run(args, cwd=info["source"], env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=timeout)
    except FileNotFoundError:
        raise Problem("The folder this app was built from has moved or been deleted: " + info["source"])
    except subprocess.TimeoutExpired:
        raise Problem("That took too long, so it was stopped. Your current version still works.")
    print("$", " ".join(args), "->", r.returncode, "\n", r.stdout[-2000:], r.stderr[-4000:], flush=True)
    return r


def check():
    info = build_info()
    if run(["git", "fetch", "--quiet"], info, 60).returncode:
        raise Problem("Couldn't reach GitHub. Check your internet connection and try again.")
    up = run(["git", "rev-parse", "@{upstream}"], info, 10)
    if up.returncode:
        raise Problem("This copy isn't connected to a GitHub branch, so it can't look for updates.")
    latest = up.stdout.strip()
    behind = latest != info["commit"] and run(["git", "merge-base", "--is-ancestor", info["commit"], latest], info, 10).returncode == 0
    changes = run(["git", "log", "--no-merges", "--format=%s", "-n", "15", info["commit"] + ".." + latest], info, 10).stdout.split("\n") if behind else []
    return {"available": behind, "changes": [c for c in changes if c]}


def update():
    info = build_info()
    if not check()["available"]:
        return {"updated": False}
    if run(["git", "merge", "--ff-only", "@{upstream}"], info, 60).returncode:
        raise Problem("The code on this Mac has changes of its own, so it can't be updated automatically. Nothing was changed.")
    if run(["/bin/bash", "desktop/install-version.sh", "--clean"], info, 900).returncode:
        raise Problem("The new version didn't build, so you're still on the old one. Details are in ~/Library/Logs/quillboard-app.log.")
    return {"updated": True, **public_info()}


def public_info():
    info = build_info()
    return {k: info[k] for k in ("version", "commit", "installed")}


def save_copy(batch, book_id, body):
    if not re.fullmatch(r"\d{8}-\d{6}", batch) or not re.fullmatch(r"[\w-]{1,64}", book_id):
        raise Problem("Bad name for a safety copy.")
    if json.loads(body)["book"]["id"] != book_id:
        raise Problem("The safety copy doesn't match the book.")
    folder = os.path.join(COPIES, batch)
    os.makedirs(folder, mode=0o700, exist_ok=True)
    path = os.path.join(folder, book_id + ".json")
    with open(path + ".part", "wb") as f:
        f.write(body)
        f.flush()
        os.fsync(f.fileno())
    os.replace(path + ".part", path)
    for old in sorted(d for d in os.listdir(COPIES) if re.fullmatch(r"\d{8}-\d{6}", d))[:-KEEP_COPIES]:
        for name in os.listdir(os.path.join(COPIES, old)):
            os.remove(os.path.join(COPIES, old, name))
        os.rmdir(os.path.join(COPIES, old))
    return {"saved": os.path.getsize(path)}


def restart():
    time.sleep(0.5)
    os.execv(sys.executable, [sys.executable, os.path.join(CURRENT, "server.py"), "--foreground"])


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.join(CURRENT, "site"), **kwargs)

    def trusted(self):
        # Other websites can send requests to localhost, so only accept ones made by the app's own page.
        host = "localhost:%d" % PORT
        return self.headers.get("Host") == host and self.headers.get("X-Quillboard") == "1" and self.headers.get("Origin", "http://" + host) == "http://" + host

    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def api(self, method):
        path = urlsplit(self.path).path
        if not self.trusted():
            return self.reply(403, {"error": "Not allowed."})
        try:
            if (method, path) == ("GET", "/api/version"):
                return self.reply(200, public_info())
            if (method, path) == ("POST", "/api/check"):
                return self.reply(200, check())
            copy = re.fullmatch(r"/api/copy/([^/]+)/([^/]+)", path)
            if method == "POST" and copy:
                return self.reply(200, save_copy(copy[1], copy[2], self.rfile.read(int(self.headers["Content-Length"]))))
            if (method, path) == ("POST", "/api/update"):
                if not updating.acquire(blocking=False):
                    raise Problem("An update is already running.")
                try:
                    result = update()
                finally:
                    updating.release()
                self.reply(200, result)
                if result["updated"]:
                    threading.Thread(target=restart).start()
                return None
            return self.reply(404, {"error": "Not found."})
        except Problem as e:
            return self.reply(409, {"error": str(e)})
        except Exception as e:  # noqa: BLE001 - always answer the page
            print("error", repr(e), flush=True)
            return self.reply(500, {"error": "Something went wrong. Nothing was changed."})

    def do_POST(self):
        self.api("POST")

    def do_GET(self):
        if self.path.startswith("/api/"):
            self.api("GET")
        else:
            super().do_GET()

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
