#!/usr/bin/env python3
"""Chạy web app "Tập ở nhà" trên máy tính để mở từ điện thoại cùng mạng Wi-Fi.

Cách dùng:
    python3 serve.py          # cổng mặc định 8080
    python3 serve.py 9000     # chọn cổng khác
"""
import functools
import http.server
import os
import socket
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
ROOT = os.path.dirname(os.path.abspath(__file__))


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


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # luôn tải bản mới nhất khi bạn sửa file
        self.send_header("Cache-Control", "no-cache")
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
