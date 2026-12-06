# Tập ở nhà

Web app hướng dẫn 3 buổi tập không dụng cụ (A – Thứ 2, B – Thứ 5, C – Thứ 7) bằng animation hình người que. Có hẹn giờ nghỉ giữa hiệp, ghi số lần mỗi hiệp và lưu lịch sử để so với lần trước.

Không cần cài thư viện hay build. Chỉ cần Python 3 (có sẵn trên macOS/Ubuntu) để chạy server nhỏ.

## Chạy

```bash
cd tap-o-nha
python3 serve.py
```

Terminal sẽ in ra 2 địa chỉ:

- **Máy tính:** `http://localhost:8080`
- **Điện thoại:** `http://<IP-máy-tính>:8080`. Điện thoại phải dùng **cùng mạng Wi-Fi** với máy tính.

Chỉ dùng trên máy tính thì có thể mở thẳng file `index.html` bằng trình duyệt, không cần chạy server.

### Không mở được trên điện thoại?

- Kiểm tra điện thoại và máy tính cùng một Wi-Fi.
- Mở tường lửa cho cổng 8080:
  - Ubuntu: `sudo ufw allow 8080/tcp`
  - Windows: lần đầu chạy, chọn **Allow access** khi Windows hỏi.
  - macOS: chọn **Allow** khi hệ thống hỏi về Python.
- Đổi cổng nếu 8080 đã bị dùng: `python3 serve.py 9000`

### Chạy thường trực trên máy Ubuntu luôn bật

Nếu có một máy Ubuntu luôn bật, chép thư mục lên đó và tạo service để app tự chạy khi khởi động máy:

```ini
# /etc/systemd/system/tap-o-nha.service
[Unit]
Description=Tap o nha web app
After=network.target

[Service]
WorkingDirectory=/home/<user>/tap-o-nha
ExecStart=/usr/bin/python3 /home/<user>/tap-o-nha/serve.py 8080
Restart=always
User=<user>

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now tap-o-nha
```

Mẹo: trên điện thoại, mở địa chỉ app rồi chọn **Thêm vào màn hình chính** để mở nhanh như một ứng dụng.

## Cách dùng

1. Chọn buổi A, B hoặc C (app tự chọn buổi theo ngày hôm nay).
2. Bấm vào một bài để xem animation, lưu ý kỹ thuật và nút **Xem video hướng dẫn trên YouTube**.
3. Bấm **Bắt đầu**. Mỗi hiệp: xem animation, tập, chỉnh số lần bằng nút − / + rồi bấm **Xong hiệp**.
4. App tự đếm giờ nghỉ, kêu bíp 3 giây cuối và rung (Android).
5. Bài giữ thời gian (plank, hollow body, plank nghiêng): bấm **Bắt đầu giữ**. Plank nghiêng tự đếm 2 bên, có 5 giây đổi bên.
6. Tập dở mà thoát ra thì tiến độ vẫn được giữ, lần sau mở app sẽ có nút **Tiếp tục**.

Trong animation, tay/chân **đậm** là bên gần, **nhạt** là bên xa. Các bài nằm sấp (Y-T-W, Reverse snow angel, Prone lat pulldown) được vẽ **nhìn từ trên xuống**; bóng mờ nghĩa là tay đang nâng khỏi sàn. Nút **0.5×** làm animation chậm lại.

## Dữ liệu

- Lịch sử và cài đặt lưu trong trình duyệt (`localStorage`). Máy tính và điện thoại lưu **riêng**.
- **Cài đặt → Tải bản sao lưu / Nhập bản sao lưu** để chuyển lịch sử giữa các thiết bị.
- Xoá dữ liệu trình duyệt sẽ mất lịch sử, nên thỉnh thoảng hãy tải bản sao lưu.

## Lưu ý

- **Giữ màn hình sáng:** trình duyệt chỉ cho phép trên `localhost` hoặc `https`. Khi mở qua IP mạng LAN trên điện thoại, hãy tạm tăng thời gian tự tắt màn hình trong cài đặt điện thoại.
- **Âm báo trên iPhone:** gạt công tắc im lặng sang bật tiếng thì mới nghe được.

## Sửa bài tập

| File | Nội dung |
|---|---|
| `js/program.js` | Lịch 3 buổi: bài nào, số hiệp, số lần/giây |
| `js/exercises.js` | Animation (các tư thế chính) và lưu ý kỹ thuật của từng bài |
| `js/figure.js` | Bộ vẽ hình người que và nội suy chuyển động |
| `js/app.js` | Giao diện, hẹn giờ, lịch sử |
| `css/style.css` | Giao diện đen/trắng + xanh chanh `#ceff65` (tự đổi sang nền tối theo cài đặt máy). Màu chỉnh ở `:root` đầu file |
| `fonts/` | Font Oswald (tiêu đề) và Be Vietnam Pro (nội dung), lưu sẵn để dùng không cần mạng (SIL OFL) |

Ví dụ đổi Buổi A từ 3 lên 4 hiệp Bulgarian split squat, trong `js/program.js`:

```js
r('bulgarian', 4, 8, 15, 'mỗi chân'),
```
