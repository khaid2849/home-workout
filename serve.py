#!/usr/bin/env python3
"""Chạy web app "Tập ở nhà" trên máy tính để mở từ điện thoại cùng mạng Wi-Fi.

Cách dùng:
    python3 serve.py          # cổng mặc định 8080
    python3 serve.py 9000     # chọn cổng khác

Server chỉ trả về các file của app (index.html, css/, js/, fonts/).
Các file khác (serve.py, README.md, .git/…) và danh sách thư mục đều bị chặn,
để an toàn khi mở app ra internet (ví dụ qua Tailscale Funnel).
"""
import functools
import http.server
import os
import posixpath
import socket
import sys
import urllib.parse

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
ROOT = os.path.dirname(os.path.abspath(__file__))

ALLOWED_FILES = {"/index.html"}
ALLOWED_DIRS = ("/css/", "/js/", "/fonts/")


def lan_ip():
    """Lấy IP mạng LAN của máy (không gửi dữ liệu ra ngoài)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def is_allowed(raw_path):
    """Chỉ cho phép file của app; chặn thư mục, file ẩn và đường dẫn lạ."""
    path = urllib.parse.unquote(urllib.parse.urlsplit(raw_path).path)
    if path == "/":
        return True
    norm = posixpath.normpath(path)
    if norm != path or "\\" in path or "\x00" in path:
        return False  # có ../, //, ký tự lạ
    if any(part.startswith(".") for part in path.split("/") if part):
        return False
    if path in ALLOWED_FILES:
        return True
    return path.startswith(ALLOWED_DIRS) and not path.endswith("/")


class Handler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        if not is_allowed(self.path):
            self.send_error(404, "Not Found")
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404, "Not Found")
        return None

    def end_headers(self):
        # luôn tải bản mới nhất khi bạn sửa file
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # tắt log từng request cho gọn


def main():
    handler = functools.partial(Handler, directory=ROOT)
    with http.server.ThreadingHTTPServer(("0.0.0.0", PORT), handler) as httpd:
        print("Tập ở nhà đang chạy:")
        print(f"  Trên máy tính:  http://localhost:{PORT}")
        print(f"  Trên điện thoại (cùng Wi-Fi):  http://{lan_ip()}:{PORT}")
        print("Nhấn Ctrl+C để dừng.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nĐã dừng.")


if __name__ == "__main__":
    main()
