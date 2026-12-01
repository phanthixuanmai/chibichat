# Chibi asset kit

Asset mẫu dùng canvas chuẩn **240 × 300 px**, nền trong suốt. Mỗi file là SVG (nên vẽ đúng kích thước viewBox); PNG/JPG cũng được import từ Creator. Dùng các vùng neo chung `{ x: 0, y: 0 }` để các layer khớp nhau.

Để thêm item: thả file vào thư mục theo loại, rồi thêm object vào `manifest.json` với `id`, `type`, `file`, `zIndex`, `anchor` và `tintable`. `hair-back` thấp hơn da, mắt/miệng ở giữa, tóc trước/phụ kiện cao hơn. Asset đẹp hơn chỉ cần thay file và giữ id hoặc cập nhật manifest.
