# Website JOBO — Việc Tìm Người

Website giới thiệu & tuyển dụng cho **JOBO** — cung ứng, tuyển dụng lao động phổ thông cho các nhà máy tại Khu Công Nghiệp.

- **Công nghệ:** Node.js (bộ build tĩnh, **không cần cài thư viện ngoài**)
- **Đầu ra:** HTML tĩnh trong thư mục `dist/` → chạy được trên **Hostinger shared hosting** (chỉ cần upload)
- **Trang:** Trang chủ · Giới thiệu · Dịch vụ · Việc làm (+ trang chi tiết từng tin) · Liên hệ · trang 404

---

## 1. Cấu trúc dự án

```
2026-07-08-website-jobo/
├─ build.js            # Bộ build (Node.js) — lắp ráp site ra /dist
├─ server.js           # Máy chủ xem thử local
├─ package.json
├─ src/
│  ├─ data/
│  │  ├─ site.json     # ⭐ Thông tin công ty (SĐT, email, địa chỉ, đối tác, key form)
│  │  └─ jobs.json     # ⭐ Danh sách việc làm — thêm/sửa tin ở đây
│  ├─ pages/           # Nội dung 5 trang
│  ├─ partials/        # layout, header, footer, mẫu trang việc làm
│  └─ assets/          # css, js, hình ảnh, logo
└─ dist/               # (tự sinh) — thư mục UPLOAD lên Hostinger
```

> Bạn chỉ cần sửa 2 file trong `src/data/` để cập nhật thông tin & việc làm, rồi chạy build lại.

---

## 2. Xem thử trên máy (local)

Cần cài **Node.js 18+** (https://nodejs.org). Mở terminal tại thư mục dự án:

```bash
npm run build     # tạo thư mục dist/
npm run dev       # build lại + mở máy chủ xem thử
```

Sau đó mở trình duyệt: **http://localhost:4173**

---

## 3. Cập nhật nội dung

### Thêm / sửa tin việc làm
Mở `src/data/jobs.json`, thêm một khối như sau:

```json
{
  "slug": "ten-tin-khong-dau",
  "title": "Tên vị trí",
  "company": "Tên nhà máy",
  "region": "Nghệ An",
  "location": "KCN ..., Nghệ An",
  "salary": "10 – 15 triệu/tháng",
  "category": "Lao động phổ thông",
  "featured": true,
  "hot": true,
  "summary": "Mô tả ngắn 1 dòng.",
  "benefits": ["Quyền lợi 1", "Quyền lợi 2"],
  "requirements": ["Yêu cầu 1", "Yêu cầu 2"]
}
```

- `featured: true` → hiện ở trang chủ. `hot: true` → có nhãn "🔥 Tuyển gấp".
- `region` dùng để lọc; nếu thêm khu vực mới, nút lọc tự sinh.

### Sửa thông tin công ty
Mở `src/data/site.json` — SĐT, email, địa chỉ, Facebook, domain, danh sách đối tác.

Sau khi sửa xong: chạy lại `npm run build`.

---

## 4. Kích hoạt form Liên hệ (nhận thông tin qua email)

Site tĩnh không có server nên form dùng dịch vụ miễn phí **Web3Forms**:

1. Vào https://web3forms.com → nhập email **lktung.jobo@gmail.com** → lấy **Access Key** (miễn phí).
2. Mở `src/data/site.json`, thay giá trị `web3formsKey` bằng key vừa nhận:
   ```json
   "web3formsKey": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
   ```
3. Chạy lại `npm run build`. Từ giờ mọi form gửi đi sẽ về thẳng email của bạn.

> Nếu chưa cấu hình key, form sẽ hiện thông báo mời khách gọi hotline — không bị lỗi.

---

## 5. Đưa mã nguồn lên GitHub

Đã khởi tạo sẵn Git. Tạo repo trống trên GitHub (VD tên `jobo-website`), rồi chạy:

```bash
git remote add origin https://github.com/<tên-của-bạn>/jobo-website.git
git branch -M main
git push -u origin main
```

Lần sau mỗi khi sửa nội dung:
```bash
git add .
git commit -m "Cập nhật tin việc làm"
git push
```

---

## 6. Deploy lên Hostinger (shared hosting)

**Cách 1 — Upload thủ công (đơn giản nhất):**
1. Chạy `npm run build` để có thư mục `dist/` mới nhất.
2. Đăng nhập **hPanel Hostinger** → **File Manager** (hoặc dùng FTP).
3. Vào thư mục `public_html/` của domain **jobo.vn**.
4. **Xóa** file mặc định (`default.php`, `index.html` nếu có).
5. **Upload toàn bộ nội dung BÊN TRONG `dist/`** (không upload cả thư mục `dist`, mà upload các file/thư mục nằm trong nó: `index.html`, `assets/`, `viec-lam/`, `.htaccess`, `sitemap.xml`, …) vào `public_html/`.
6. Mở `https://jobo.vn` để kiểm tra.

> ⚠️ Nhớ upload cả file ẩn **`.htaccess`** (bật hiển thị file ẩn trong File Manager).

**Cách 2 — Git tự động (nếu gói Hostinger hỗ trợ):** hPanel → Advanced → **Git** → kết nối repo GitHub, đặt thư mục build là gốc. Vì đây là site tĩnh, bạn vẫn cần commit thư mục `dist/` hoặc build trước khi đẩy.

### Trỏ domain
Trong hPanel → **Domains**, đảm bảo **jobo.vn** trỏ về hosting này. Bật **SSL miễn phí** (Let's Encrypt) để có `https://`.

---

## 7. Cần làm khi có tài nguyên chính thức (verify)

- [ ] **Logo thật:** thay `src/assets/img/logo.svg`, `logo-white.svg`, `favicon.svg` bằng file gốc JOBO. (Hiện đang dùng logo chữ tạm theo mô tả brand.)
- [ ] **Logo đối tác thật:** hiện đang hiển thị bằng tên chữ (Luxshare, Goertek…). Nếu có file logo và được phép dùng, thay vào phần đối tác.
- [ ] **Ảnh chia sẻ mạng xã hội:** `og-image.svg` đang dùng tạm; Facebook hiển thị đẹp nhất với ảnh **PNG/JPG 1200×630**. Xuất 1 ảnh PNG rồi đổi tên `og-image.png` và cập nhật thẻ `og:image` trong `src/partials/layout.html`.
- [ ] **Domain:** đang đặt `jobo.vn` trong `site.json`. Nếu chọn domain khác (joboviectimnguoi.vn…), sửa `baseUrl` và `domain` rồi build lại.
- [ ] **Kích hoạt Web3Forms** (mục 4) để form chạy thật.

---

*Thiết kế theo Brand Guideline JOBO: xanh lá #3EBD8C · xanh dương #29B8D6 · font Arial · tinh thần Minh bạch – Thực tế – Lâu dài.*
