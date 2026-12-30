import collections
import json
import math
import re
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

MODEL = 'qwen3-embedding:0.6b'
MAX_BODY = 8192
TOKEN = re.compile(r'\{[A-Za-z_][\w.]*\}|%(?:\d+\$)?[sdif]')
NUMBER = re.compile(r'(?<!\w)\d+(?:[.,]\d+)?(?!\w)')
BUSY = threading.Lock()

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


# Keep translation text on loopback even when the environment defines a proxy.
LOCAL_HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())


def validate(data):
    if not isinstance(data, dict) or set(data) != {'pairs'}:
        raise ValueError('invalid object')
    pairs = data['pairs']
    if not isinstance(pairs, list) or not 1 <= len(pairs) <= 8:
        raise ValueError('invalid pair count')
    for pair in pairs:
        if not isinstance(pair, dict) or set(pair) != {'source', 'target'}:
            raise ValueError('invalid pair')
        for value in pair.values():
            if not isinstance(value, str) or not 1 <= len(value.strip()) <= 300:
                raise ValueError('invalid text')
            if any(ord(c) < 32 and c not in '\n\t' for c in value):
                raise ValueError('invalid control character')
    return pairs


def cosine(a, b):
    if not a or len(a) != len(b):
        raise ValueError('invalid embedding')
    den = math.sqrt(sum(x*x for x in a) * sum(x*x for x in b))
    if not den:
        raise ValueError('invalid embedding')
    return sum(x*y for x, y in zip(a, b)) / den


def analyze(pairs):
    texts = [p['source'] for p in pairs] + [p['target'] for p in pairs]
    payload = json.dumps({'model': MODEL, 'input': texts, 'keep_alive': 0,
                          'truncate': False, 'options': {'num_thread': 1, 'num_ctx': 2048}}).encode()
    req = urllib.request.Request('http://127.0.0.1:11434/api/embed', data=payload,
                                 headers={'Content-Type': 'application/json'})
    with LOCAL_HTTP.open(req, timeout=110) as response:
        vectors = json.load(response)['embeddings']
    if len(vectors) != len(texts):
        raise ValueError('invalid response')
    n = len(pairs)
    results = []
    for i, pair in enumerate(pairs):
        source, target = pair['source'], pair['target']
        reasons = []
        if collections.Counter(TOKEN.findall(source)) != collections.Counter(TOKEN.findall(target)):
            reasons.append('placeholder_difference')
        if collections.Counter(NUMBER.findall(source)) != collections.Counter(NUMBER.findall(target)):
            reasons.append('number_difference')
        current = cosine(vectors[i], vectors[n+i])
        candidates = [(cosine(vectors[i], vectors[n+j]), j) for j in range(n)
                      if j != i and pairs[j]['target'].strip() != target.strip()]
        peer = None
        if candidates:
            best, j = max(candidates)
            if best - current >= 0.08:
                reasons.append('possible_row_mixup')
                peer = j
        results.append({'reasons': reasons, 'possible_target_row': peer})
    return {'results': results, 'method': 'cross-row-embedding-and-structure-v1'}


class Handler(BaseHTTPRequestHandler):
    server_version = 'SemanticReview'
    sys_version = ''

    def log_message(self, *args):
        pass

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_POST(self):
        if self.path != '/localization-semantic-review/api/analyze':
            return self.reply(404, {'error': 'not_found'})
        if self.headers.get('Origin') != 'https://easyfunny.fun':
            return self.reply(403, {'error': 'origin'})
        if self.headers.get_content_type() != 'application/json':
            return self.reply(415, {'error': 'content_type'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= MAX_BODY:
                raise ValueError()
            self.connection.settimeout(8)
            pairs = validate(json.loads(self.rfile.read(size)))
        except (ValueError, TypeError, UnicodeError, OSError):
            return self.reply(400, {'error': 'invalid_input'})
        if not BUSY.acquire(blocking=False):
            return self.reply(429, {'error': 'busy'})
        try:
            result = analyze(pairs)
        except Exception:
            return self.reply(503, {'error': 'model_unavailable'})
        finally:
            BUSY.release()
        return self.reply(200, result)

    def do_GET(self):
        return self.reply(405, {'error': 'method'})


if __name__ == '__main__':
    HTTPServer(('127.0.0.1', 8792), Handler).serve_forever()
