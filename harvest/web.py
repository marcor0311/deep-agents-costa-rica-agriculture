"""Serve the farm and its Codex connection on the local computer."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import logging
from pathlib import Path
import subprocess
from threading import Lock, Thread
from urllib.parse import urlsplit

from langsmith import tracing_context

from .__main__ import plan
from .sim import SimError
from .sim.demo import demo
from .luna import CHATGPT_ONLY, MODEL, chatgpt_connected, chatgpt_email, codex_environment

MAX_ADVANCE_DAYS = 365
FARM = Path(__file__).resolve().parents[1] / "prototype" / "farm"


class FarmServer(ThreadingHTTPServer):
    def __init__(self, port):
        super().__init__(("127.0.0.1", port), FarmHandler)
        self.host = f"127.0.0.1:{self.server_port}"
        self.operation = Lock()
        self.sim_lock = Lock()
        self.sim = demo()

    def sign_in(self):
        try:
            subprocess.run(
                ["codex", "login", "-c", CHATGPT_ONLY],
                cwd=FARM, env=codex_environment(), stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                timeout=300, check=True,
            )
        except (OSError, subprocess.SubprocessError):
            logging.warning("Codex sign-in did not complete.")
        finally:
            self.operation.release()


class FarmHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(FARM))

    def local_host(self):
        return self.headers.get("Host") in {
            self.server.host, f"localhost:{self.server.server_port}",
        }

    def reply(self, code, **payload):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_head(self):
        if not self.local_host():
            self.send_error(403)
            return None
        self.path = urlsplit(self.path).path
        if self.path == "/":
            self.path = "/index.html"
        if self.path not in {
            "/index.html", "/farm.css", "/raster.js", "/sprites.js", "/terrain.js",
            "/buildings.js", "/scene.js", "/camera.js", "/agent.js", "/sim.js",
        }:
            self.send_error(404)
            return None
        return super().send_head()

    def do_GET(self):
        if self.path == "/api/sim":
            if not self.local_host():
                return self.reply(403, error="Open Harvest on 127.0.0.1.")
            with self.server.sim_lock:
                return self.reply(200, **self.server.sim.snapshot())
        if self.path != "/api/agent":
            return super().do_GET()
        if not self.local_host():
            return self.reply(403, error="Open Harvest on 127.0.0.1.")
        try:
            connected = chatgpt_connected()
            email = chatgpt_email() if connected and self.headers.get("X-Harvest-Panel") == "1" else None
            self.reply(200, connected=connected, email=email, model=MODEL,
                       busy=self.server.operation.locked())
        except (OSError, subprocess.SubprocessError):
            self.reply(503, error="Codex CLI is unavailable. Check that it is installed and on PATH.")

    def do_POST(self):
        if not self.local_host() or self.headers.get("Origin") != f"http://{self.headers['Host']}":
            return self.reply(403, error="Open Harvest on 127.0.0.1.")
        if self.path in ("/api/sim/advance", "/api/sim/reset"):
            return self.simulate()
        if self.path not in ("/api/login", "/api/plan"):
            return self.reply(404, error="Unknown action.")
        if not self.server.operation.acquire(blocking=False):
            return self.reply(409, error="An operation is already in progress.")

        login_started = False
        try:
            connected = chatgpt_connected()
            if self.path == "/api/plan":
                if not connected:
                    return self.reply(401, error="Sign in with ChatGPT first.")
                with tracing_context(enabled=False):
                    _, report, strategy = plan()
            elif not connected:
                Thread(target=self.server.sign_in, daemon=True).start()
                login_started = True
        except (OSError, subprocess.SubprocessError, RuntimeError, ValueError):
            logging.exception("Harvest operation failed")
            return self.reply(502, error="Codex could not complete the request. Check the server terminal.")
        finally:
            # The login thread holds the lock while the browser flow is active.
            if not login_started:
                self.server.operation.release()

        if self.path == "/api/login":
            return self.reply(202 if login_started else 200)
        self.reply(200, report=report, plan=strategy)

    def simulate(self):
        """Advance the local demo or restart it from its fixed seed."""
        try:
            length = int(self.headers.get("Content-Length") or 0)
            if length < 0:
                return self.reply(400, error="Invalid request length.")
            body = json.loads(self.rfile.read(length)) if length else {}
        except ValueError:
            return self.reply(400, error="Send days as a whole number.")
        if not isinstance(body, dict):
            return self.reply(400, error="Send a JSON object with days.")
        days = body.get("days", 1)
        if isinstance(days, bool) or not isinstance(days, int):
            return self.reply(400, error="Send days as a whole number.")
        if not 1 <= days <= MAX_ADVANCE_DAYS:
            return self.reply(400, error=f"Advance between 1 and {MAX_ADVANCE_DAYS} days.")
        with self.server.sim_lock:
            try:
                if self.path == "/api/sim/reset":
                    self.server.sim = demo()
                else:
                    self.server.sim.advance(days)
            except SimError as error:
                return self.reply(409, error=str(error))
            return self.reply(200, **self.server.sim.snapshot())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with FarmServer(args.port) as server:
        print(f"Harvest is ready at http://{server.host}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
