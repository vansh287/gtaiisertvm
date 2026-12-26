# Small local web server for the game. Only this computer can reach it.
import http.server, os, sys, webbrowser
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8421
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
import socket
with socket.socket() as t: busy = t.connect_ex(('127.0.0.1', port)) == 0
if busy:
    print('The game is already running.')
    if '--open' in sys.argv: webbrowser.open(f'http://localhost:{port}')
    sys.exit()
s = http.server.ThreadingHTTPServer(('127.0.0.1', port), H)
print(f'Game running at http://localhost:{port}  (close this window to stop)')
if '--open' in sys.argv: webbrowser.open(f'http://localhost:{port}')
s.serve_forever()
