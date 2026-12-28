# Bản tin ĐMT & BESS

Trang tĩnh, mỗi ngày một file `data/YYYY-MM-DD.json`. `node build.mjs` kiểm tra dữ liệu, ghi `data/index.json` và dựng `dist/`. Trang đọc dữ liệu mới thẳng từ GitHub; Netlify chỉ build khi giao diện thay đổi (xem `netlify.toml`).

Bản tin hằng ngày do một tác vụ cloud của Claude Code chạy lúc 07:00 giờ Việt Nam theo `ROUTINE_PROMPT.md`, đẩy lên `main`.
