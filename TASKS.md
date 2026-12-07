# Danh sách việc

- [x] 1. Khung giao diện (index.html, style.css) — Claude
- [x] 2. Thuật toán tạo bảng và giải (generator.js) — Claude
- [x] 3. Luật chơi, kiểm tra trùng số, hoàn tác (game.js) — Claude
- [x] 4. Kết nối giao diện với game (ui.js)
- [x] 5. Review lỗi và đề xuất cải tiến — ChatGPT / Copilot
- [x] 6. Chạy thử trên trình duyệt, tìm lỗi giao diện — Antigravity
- [x] 7. Đưa game lên mạng bằng GitHub Pages
- [x] 8. Kiểm tra và cải thiện UI/UX (`index.html`, `css/style.css`, `js/ui.js`)
- [x] 9. Chạy thử trên localhost bằng máy chủ tĩnh Node.js. Chrome tải đủ 81 ô và 9 phím số, dùng được gợi ý, tạm dừng và tiếp tục.
- [x] 10. Báo lỗi ngay khi số nhập sai đáp án dù chưa trùng. Đã kiểm tra nhập số, xóa, hoàn tác và gợi ý trên Chrome ở localhost.
- [x] 11. Tự hoàn thành cuối ván khi bảng đang đúng và suy ra được toàn bộ phần còn lại. Đã kiểm tra trường hợp chỉ còn số 9, còn hai số 2 và 4, còn ô nhập sai và đồng hồ dừng khi thắng.
- [x] 12. Dọn CSS, HTML, JavaScript và quy tắc Git dư. Đã đối chiếu 180 bảng với cùng chuỗi ngẫu nhiên, kiểm tra tính duy nhất của 90 bảng và chạy lại các thao tác chơi trên Chrome.

Đã thêm trang chạy game, sửa đồng hồ khi thắng và kiểm tra dữ liệu đầu vào. Đã kiểm tra 90 bảng bằng bộ giải độc lập và chạy thử trên Chrome desktop và chế độ mô phỏng điện thoại rộng 320 px.

Bản công khai chạy từ thư mục gốc của nhánh `main`. Đã xác nhận trang và các tệp CSS, JavaScript được phục vụ đúng bản đã kiểm thử. [Chơi Sudocu](https://namight.github.io/Sudocu/)

Đã cải thiện giao diện và trải nghiệm người dùng: bổ sung nút chuyển giao diện Sáng/Tối, đếm số ô còn lại và số lượng còn lại trên từng phím số, tạm dừng/tiếp tục đồng hồ (ẩn bảng khi tạm dừng), hộp thoại xác nhận khi tạo ván mới giữa chừng, màn hình chúc mừng khi thắng, vô hiệu hóa nút Xóa/Hoàn tác khi không khả dụng kèm thông báo trạng thái rõ ràng và thuộc tính `aria-label` cho từng ô. Đã kiểm tra cú pháp và mô phỏng DOM bằng Node.js.
