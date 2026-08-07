# Thiết kế: AI Chatbot cho website JOBO

*Ngày: 07/08/2026 — đã được Anh Tùng duyệt trước khi triển khai.*

## Mục tiêu
Tích hợp trợ lý tư vấn AI vào website tĩnh JOBO, chuẩn UI/UX, hoạt động ổn định trên Hostinger shared hosting.

## Ràng buộc quyết định kiến trúc
Website là **static site**. Không được đặt API key trong JavaScript client-side vì bất kỳ ai xem mã nguồn cũng lấy được key → bị lạm dụng quota. Bắt buộc phải có lớp trung gian phía máy chủ.

## Kiến trúc

```
Trình duyệt          Hostinger (PHP)              Google
widget JS  ──POST──► api/chat.php ──HTTPS──► Gemini API
(không key)          (đọc .env)
```

- **Key chỉ tồn tại trong `.env` trên server**, được `.htaccess` chặn truy cập qua URL, và bị `.gitignore` chặn khỏi GitHub.
- `server.js` có endpoint Node tương đương (`/api/chat.php`) để chạy thử ở máy local — hành vi giống bản production.

## Quyết định thiết kế

| Hạng mục | Lựa chọn | Lý do |
|---|---|---|
| Nguồn kiến thức | Chỉ `chatbot_data.txt` | Anh Tùng chọn — đơn giản, sửa nội dung không cần đụng code |
| Chốt đơn | Nút Zalo + Hotline | Lao động phổ thông ưu tiên gọi/Zalo hơn điền form; không phải lưu trữ dữ liệu cá nhân |
| Hiển thị câu trả lời | Gọi API thường + hiện chữ dần ở client | Streaming SSE dễ lỗi do buffer trên shared hosting; hiệu ứng nhìn tương đương với câu trả lời ngắn |
| Tính cách trợ lý | Tách ra `src/api/system-prompt.txt` | Một nguồn duy nhất cho cả PHP và Node; chỉnh giọng điệu không cần sửa code |

## Chống lạm dụng
- Giới hạn 15 tin/phút theo IP (file tạm trên server).
- Giới hạn 1000 ký tự/tin, tối đa 12 lượt hội thoại gửi lên.
- Mọi lỗi (hết quota, mất mạng, sai model) đều trả về thông báo tiếng Việt lịch sự kèm hotline — không để màn hình trắng.

## Ràng buộc nội dung (đưa vào system prompt)
Cấm bịa lương/thưởng/tên nhà máy. Cấm các từ vi phạm brand guideline: "việc nhẹ lương cao", "bao đậu", "lương khủng"… Không xin CCCD/số tài khoản trong khung chat.

## Lỗi đã phát hiện khi kiểm thử
CSS `display:flex` của `.chat-panel` và `.chat-chips` ghi đè thuộc tính HTML `hidden` → khung chat tự bung ra khi khách vừa vào web. Đã sửa bằng `[hidden] { display: none !important; }`.

## Việc còn phụ thuộc Anh Tùng (verify)
1. Điền `GEMINI_API_KEY` vào `.env`.
2. Xác nhận tên model `gemini-3.5-flash-lite` có tồn tại không (đã để cấu hình được trong `.env`).
3. Xác nhận gói Hostinger có bật PHP.
