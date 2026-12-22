#!/usr/bin/env python3
"""SodatsuTime private LAN relay. Python 3.9+, standard library only."""
import argparse
import ipaddress
import json
import math
import re
import secrets
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PAGE = Path(__file__).with_name("lan.html")
TTL = 3600
MAX_ROOMS = 32
MAX_ITEMS = 40
MAX_BODY = 65536
LOCK = threading.Lock()
ROOMS = {}
TOKEN = re.compile(r"[a-f0-9]{32}\Z")
ROOM_TOKEN = re.compile(r"[a-f0-9]{16}\Z")
PERSONAL = ("活発", "おっとり", "好奇心旺盛", "社交的")
OBJECTS = ("ball", "food", "cushion", "toy", "tunnel", "bed", "flowers", "house", "deck", "garden")

def require(ok, message="対応する訪問・思い出データではありません"):
    if not ok:
        raise ValueError(message)

def number(v, lo, hi, integer=False):
    return type(v) in (int, float) and (not integer or type(v) is int) and lo <= v <= hi

def string(v, size):
    return isinstance(v, str) and 0 < len(v) <= size

def pet_view(v):
    require(isinstance(v, dict) and isinstance(v.get("pet"), dict))
    p = v["pet"]
    require(string(p.get("id"), 128) and string(p.get("name"), 80))
    require(number(p.get("seed"), 0, 4294967295, True) and number(p.get("type"), 0, 3, True))
    require(p.get("species") in ("dog", "cat") and p.get("personality") in PERSONAL)
    require(number(v.get("total"), 0, 43200))
    return {"pet": {k: p[k] for k in ("id", "name", "seed", "species", "type", "personality")}, "total": v["total"]}

def clean_payload(v):
    require(isinstance(v, dict) and type(v.get("version")) is int and v["version"] == 1)
    require(v.get("format") in ("sodatsu-visit", "sodatsu-memory"))
    require(isinstance(v.get("ticket"), str) and TOKEN.fullmatch(v["ticket"]))
    require(number(v.get("date"), 0, 8640000000000000))
    result = {k: v[k] for k in ("format", "version", "ticket", "date")}
    result["visitor"] = pet_view(v.get("visitor"))
    if v["format"] == "sodatsu-memory":
        require(isinstance(v.get("memory"), str) and TOKEN.fullmatch(v["memory"]))
        result["host"] = pet_view(v.get("host"))
        require(result["host"]["pet"]["id"] != result["visitor"]["pet"]["id"])
        require(v.get("action") in ("greet", "play", "nap", "explore"))
        require(isinstance(v.get("placed"), list) and len(v["placed"]) <= len(OBJECTS) and all(x in OBJECTS for x in v["placed"]))
        result.update(memory=v["memory"], action=v["action"], placed=list(dict.fromkeys(v["placed"])))
    return result

def label(v):
    if v["format"] == "sodatsu-visit":
        return "訪問：" + v["visitor"]["pet"]["name"]
    return "思い出：" + v["host"]["pet"]["name"] + " → " + v["visitor"]["pet"]["name"]

def prune():
    now = time.monotonic()
    for code in list(ROOMS):
        if ROOMS[code]["expires"] <= now:
            del ROOMS[code]

def handle_api(path, body):
    require(isinstance(body, dict), "JSON形式が不正です")
    with LOCK:
        prune()
        if path == "/api/create":
            require(len(ROOMS) < MAX_ROOMS, "部屋数の上限です。時間を置いてください")
            code = secrets.token_hex(8)
            ROOMS[code] = {"expires": time.monotonic() + TTL, "items": {}}
            return {"room": code}
        code = body.get("room")
        require(isinstance(code, str) and ROOM_TOKEN.fullmatch(code) and code in ROOMS, "部屋が見つかりません。コードまたは有効期限を確認してください")
        items = ROOMS[code]["items"]
        if path == "/api/list":
            return {"items": [{"id": k, "label": label(v)} for k, v in reversed(list(items.items()))]}
        if path == "/api/send":
            v = clean_payload(body.get("payload"))
            for k, old in items.items():
                if old == v:
                    return {"id": k, "duplicate": True}
            require(len(items) < MAX_ITEMS, "部屋のデータ上限に達しました。新しい部屋を作成してください")
            key = secrets.token_hex(16)
            items[key] = v
            return {"id": key}
        if path == "/api/get":
            key = body.get("id")
            require(isinstance(key, str) and key in items, "データが見つかりません")
            return {"payload": items[key]}
        raise ValueError("未対応の操作です")

PRIVATE = tuple(ipaddress.ip_network(x) for x in ("10.0.0.0/8","172.16.0.0/12","192.168.0.0/16","127.0.0.0/8"))
def private_ipv4(host):
    try:
        addr = ipaddress.IPv4Address(host)
        return any(addr in net for net in PRIVATE)
    except ValueError:
        return False

class Handler(BaseHTTPRequestHandler):
    # Do not log room secrets or payloads.
    def setup(self):
        self.request.settimeout(10)
        super().setup()
    def log_message(self, *args):
        pass
    def valid_host(self):
        host = self.headers.get("Host", "")
        name, sep, port = host.partition(":")
        return private_ipv4(name) and ((not sep and self.server.server_port == 80) or (sep and port == str(self.server.server_port)))
    def respond(self, code, data, kind="application/json; charset=utf-8"):
        if isinstance(data, dict):
            data = json.dumps(data, ensure_ascii=True, allow_nan=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def allowed(self):
        return self.valid_host() and private_ipv4(self.client_address[0])
    def do_GET(self):
        if not self.allowed():
            return self.respond(403, {"error": "ローカルIPv4アドレスからアクセスしてください"})
        if self.path == "/":
            return self.respond(200, PAGE.read_bytes(), "text/html; charset=utf-8")
        return self.respond(404, {"error": "ページがありません"})
    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin") != "http://" + self.headers.get("Host", ""):
            return self.respond(403, {"error":"許可されていない送信元です"})
        try:
            require(self.headers.get_content_type() == "application/json", "JSON形式が必要です")
            require(not self.headers.get("Transfer-Encoding"), "未対応の転送形式です")
            size = int(self.headers.get("Content-Length", "0"))
            require(0 < size <= MAX_BODY, "ファイルが大きすぎるか空です")
            raw = self.rfile.read(size)
            require(len(raw) == size, "受信が中断されました")
            data = json.loads(raw)
            return self.respond(200, handle_api(self.path, data))
        except (ValueError, UnicodeError, RecursionError, OverflowError) as e:
            return self.respond(400, {"error": str(e)[:160] or "不正なデータです"})

def local_addresses():
    found = set()
    try:
        found.update(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        pass
    return sorted(ip for ip in found if private_ipv4(ip) and not ip.startswith("127."))

def main():
    ap = argparse.ArgumentParser(description="SodatsuTime LAN relay (trusted Wi-Fi only)")
    ap.add_argument("--listen", default="127.0.0.1", help="Use 0.0.0.0 to enable LAN access")
    ap.add_argument("--port", type=int, default=8765)
    ns = ap.parse_args()
    if ns.listen != "0.0.0.0" and not private_ipv4(ns.listen):
        ap.error("Use a private IPv4 address or 0.0.0.0")
    if not PAGE.is_file():
        ap.error("Keep lan.html next to lan_server.py")
    with ThreadingHTTPServer((ns.listen, ns.port), Handler) as server:
        print("SodatsuTime LAN relay — trusted network only; Ctrl+C stops it.", flush=True)
        addresses = local_addresses() if ns.listen == "0.0.0.0" else [ns.listen]
        for addr in addresses or ["127.0.0.1"]:
            print("http://%s:%d" % (addr, server.server_port), flush=True)
        if ns.listen == "0.0.0.0":
            print("If your Wi-Fi IP is not listed, check ipconfig (Windows) or network settings.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
