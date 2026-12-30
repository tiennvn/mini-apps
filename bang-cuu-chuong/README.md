# Bé học bảng cửu chương

Trang web giúp bé khoảng 7–8 tuổi hiểu phép nhân và học bảng nhân 1 đến 9.

**Mở trang:** https://tiennvn.github.io/mini-apps/bang-cuu-chuong/

## Có gì trong trang
- Ba bài học có mô phỏng để bé tự bấm: phép nhân là gì, nhân thế nào, vì sao cần phép nhân.
- Chín bảng nhân (level), mỗi bảng có đủ 10 phép tính, hình "lấy thêm một lần" và bài tập riêng. Không khóa bảng nào, chỉ gợi ý bảng nên học tiếp.
- Thi cuối kì trộn cả 9 bảng, không lặp câu khi còn câu chưa hỏi.
- Trước mỗi bài, chọn một trong hai kiểu:
  - **Không giới hạn**, có giờ dự kiến: quá giờ bé vẫn làm tiếp, cuối bài cho biết sớm hay trễ hơn bao lâu.
  - **Có giới hạn thời gian**: hết giờ thì bài tự dừng, câu chưa làm kịp được ghi riêng.
- Kết quả có số câu đúng, thời gian và từng câu sai kèm đáp án.

## Quy ước
`4 × 3` đọc là "4 được lấy 3 lần", bằng 4 + 4 + 4. Bảng nhân 4 là `4 × 1` đến `4 × 10`. Mọi hình, phép cộng và câu chữ trong trang đều theo quy ước này: số màu cam là số trong mỗi nhóm, số màu xanh là số lần lấy.

## Tùy chỉnh
Sửa `DEFAULTS` ở đầu phần `<script>` trong `index.html` để đổi số câu và số phút mặc định. Chỉ dùng số có trong danh sách `COUNTS` và `MINUTES` ngay bên dưới; muốn số khác thì thêm vào danh sách đó theo thứ tự tăng dần. Khi bố mẹ hoặc bé đổi trên màn hình chuẩn bị, trang nhớ lựa chọn đó. Trình duyệt đã lưu tiến độ hoặc cài đặt thì giữ cài đặt cũ, không theo mặc định mới.

Cài đặt và kết quả chỉ lưu trong trình duyệt đang dùng (khóa `bangcuuchuong`), không gửi đi đâu.
