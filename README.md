# Chibi Companion

Ứng dụng Electron/React cho một nhân vật chibi chạy local với Ollama.

## Cài đặt

1. Cài Node.js 20+ và Ollama.
2. Chạy `npm install`.
3. Mở Ollama rồi chạy `ollama pull qwen2.5:7b`.
4. Chạy `npm run dev` để phát triển hoặc `npm run build:win` để tạo bộ cài Windows trong thư mục `dist/`.

Lần đầu mở app sẽ hiện hướng dẫn. Dữ liệu nằm trong thư mục user data của Electron; app tự tạo backup mỗi ngày trong thư mục `backups`. Có thể bật backup mã hóa bằng setting `db.encrypted`.

## Tính cách tiến hóa

Reflection chạy sau mỗi 10 lượt (đổi được ở setting `evolution.interval`). Mỗi delta bị giới hạn ±3 và giá trị luôn nằm trong khoảng ±25 quanh neo gốc. Lịch sử ở nút **Nhật ký tính cách**, có hoàn tác từng dòng và reset về neo. `evolution.enabled` dùng để bật/tắt.

## Asset chibi

Asset mẫu nằm ở [assets/](./assets), kích thước chuẩn 240×300 px, nền trong suốt. Thêm file vào thư mục loại tương ứng rồi khai báo `id`, `type`, `file`, `zIndex`, `anchor`, `tintable` trong [assets/manifest.json](./assets/manifest.json).

## Provider dự phòng

Lớp `LlmClient` hỗ trợ Ollama local, API OpenAI-compatible và `FallbackLlmClient`. Provider remote chỉ nên bật khi key được lưu qua cơ chế bảo mật của hệ điều hành; khi remote lỗi hoặc hết hạn mức, app quay về Ollama local.

## Lỗi thường gặp

- `OLLAMA_UNAVAILABLE`: mở Ollama hoặc chạy `ollama serve`.
- `MODEL_MISSING`: chạy lại `ollama pull qwen2.5:7b`.
- App không phản hồi: kiểm tra model có đủ RAM, giảm model hoặc đóng các tiến trình nặng.
- Không thấy pet: bấm **Desktop Pet** hoặc chọn pet trong system tray.

## Kiểm tra

`npm test` chạy test memory, prompt, OOC, database và chat. `npm run build` kiểm tra typecheck và build production. CPU pet được ghi mỗi 10 giây ở console main dưới dạng `[pet:cpu]` khi pet đang hiển thị.
