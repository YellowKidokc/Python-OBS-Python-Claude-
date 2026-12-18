"""Local FIS desktop. Run from the extracted folder with Python 3.10+."""
import json
import sys
import webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

base = Path(__file__).resolve().parent
sys.path.insert(0, str(base / 'python_backend'))
from inspect_note import inspect_note

assets = base / 'dashboard/dist/local'
index = b"""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>FIS | Files</title><link rel=stylesheet href=/files.css><body style="background:#0b1018;margin:0"><div id=root></div><script src=/files.js></script>"""


class Desktop(BaseHTTPRequestHandler):
    def send(self, kind, data):
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in ('/', '/files'):
            return self.send('text/html', index)
        if self.path in ('/files.js', '/files.css'):
            kind = 'text/javascript' if self.path.endswith('.js') else 'text/css'
            return self.send(kind, (assets / self.path[1:]).read_bytes())
        self.send_error(404)

    def do_POST(self):
        host = f'127.0.0.1:{self.server.server_port}'
        if (self.path != '/__vault' or self.headers.get('Host') != host
                or self.headers.get('Origin') != 'http://' + host
                or self.headers.get('X-FIS-Vault') != '1'
                or self.headers.get_content_type() != 'application/json'):
            return self.send_error(403)
        try:
            size = int(self.headers['Content-Length'])
            if not 0 < size <= 1600000:
                return self.send_error(413)
            obj = json.loads(self.rfile.read(size))
            if not isinstance(obj, dict) or obj.get('action') != 'inspectNote':
                return self.send_error(400)
            self.send('application/json', json.dumps(inspect_note(obj['text'])).encode())
        except (ValueError, KeyError, TypeError):
            self.send_error(400)


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Desktop) as server:
        url = f'http://127.0.0.1:{server.server_port}/files'
        print(url, flush=True)
        if '--test' not in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
