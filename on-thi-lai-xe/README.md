# Ôn thi lý thuyết lái xe

Trang web giúp người mới bắt đầu ôn phần lý thuyết sát hạch giấy phép lái xe, đủ 15 hạng. Người học chọn hạng một lần, sau đó chỉ thấy câu hỏi và cấu trúc đề của hạng đó.

**Mở trang:** https://tiennvn.github.io/mini-apps/on-thi-lai-xe/

Đây không phải trang chính thức của Cục Cảnh sát giao thông. Khi có khác biệt, văn bản chính thức quyết định.

## Có gì trong trang
- **Học:** hướng dẫn năm bước (bộ đề, cấu trúc đề, cách học, điểm cần lưu ý, thời điểm áp dụng), rồi học từng chủ đề, chấm ngay từng câu. Câu sai cần làm lại được đánh dấu ↻ cho tới khi trả lời lại.
- **Thi thử:** đề ngẫu nhiên với số câu, thời gian và mức đạt áp dụng từ 01/03/2027. Hết giờ thì bài tự nộp. Tải lại trang không mất bài, đồng hồ vẫn chạy.
- **Kết quả:** đạt hay chưa, theo từng chủ đề và từng câu, lọc được câu sai và câu bỏ trống. Giữ 10 bài gần nhất.

Chưa có: phần giải thích từng câu, đề thử theo cấu trúc cũ.

## Dữ liệu
Dữ liệu ngày 30/12/2026, nằm trong ba file riêng để thay từng phần:

| File | Nội dung | Nguồn |
| --- | --- | --- |
| `du-lieu/cau-hoi.js`, `hinh/` | 600 câu hỏi, đáp án, 318 hình | "600 câu hỏi dùng cho sát hạch lái xe cơ giới đường bộ", Cục Cảnh sát giao thông; câu của từng hạng theo Công văn 2262/CSGT-P5 ngày 07/5/2025 |
| `du-lieu/quy-che.js` | Số câu, số phút, mức đạt theo hạng | Thông tư 108/2026/TT-BCA (từ 01/03/2027), Thông tư 12/2025/TT-BCA (đến 28/02/2027) |
| `du-lieu/giai-thich.js` | Phần giải thích (còn trống) và lưu ý ngắn cho từng câu | Viết riêng cho trang này |

- **Cách chia số câu theo chủ đề là ước tính**, tính theo tỉ lệ của cấu trúc cũ, vì chưa tìm thấy cách chia chính thức cho đề từ 01/03/2027. Số câu, số phút và mức đạt là số chính thức.
- Cục Cảnh sát giao thông đã báo trước là câu hỏi có thay đổi từ 01/03/2027. Đến ngày của dữ liệu chưa tìm thấy bộ mới. Nên xem lại trước ngày đó.
- Câu hỏi, các ý và hình giữ nguyên như bản gốc, kể cả lỗi đánh máy. Không đảo thứ tự các ý, vì có ý như "Cả hai ý trên" hay "Ý 1 và ý 2".

### Thay bộ câu hỏi
Thay `du-lieu/cau-hoi.js` và các hình `hinh/qNNN.webp` (NNN là số câu, ba chữ số). Mỗi câu một dòng:

`{"so":36,"chuDe":1,"hoi":"…","y":["ý 1","ý 2"],"dung":2,"bo":["A1_A"],"hinh":[149,225]}`

- `dung` là số của ý đúng, đếm từ 1. `bo` là các bộ có câu này, khớp với `bo` của hạng trong `quy-che.js`. `hinh` là chiều rộng và chiều cao của hình, bỏ đi nếu câu không có hình.
- Phải đổi `phienBan` ở đầu file: tiến độ và kết quả lưu theo bộ cũ sẽ được bỏ, vì số câu không còn chỉ cùng nội dung. Đổi cả `ngayDuLieu`.
- Xem lại các chỗ cũng theo số câu: `giai-thich.js`, và `loaiCau` trong `quy-che.js` (số của câu nói về loại xe của hạng).
- Sửa `newBank()` trong `app.js` và `thayDoi` trong `quy-che.js`, vì trang đang ghi là chưa tìm thấy bộ câu hỏi mới.

### Thay quy chế
Sửa dòng của hạng trong `du-lieu/quy-che.js`: `cau`, `phut`, `dat`, `phanBo`. Tổng `cau` trong `phanBo` phải bằng `cau` của hạng. `"tu":[3,4]` nghĩa là lấy chung từ chủ đề 3 và 4. Khi có cách chia chính thức, sửa `phanBo` và đổi `phanBoChinhThuc` thành `true`; các dòng nói "ước tính" trên trang tự mất.

### Thêm giải thích
Thêm một dòng vào `GIAI_THICH` trong `du-lieu/giai-thich.js`, khóa là số câu:

`36:{dung:"Vì sao ý đúng là đúng.",sai:{1:"Vì sao ý 1 sai."},nho:"Cách nhớ.",canCu:"Điều, khoản của văn bản."},`

Phần nào chưa có thì bỏ đi. Trang hiện giải thích khi học và trong kết quả. `GHI_CHU` trong cùng file là lưu ý ngắn cho từng câu, không ảnh hưởng tới chấm điểm.

## Lưu trữ
Hạng, tiến độ, bài đang làm và kết quả chỉ lưu trong trình duyệt đang dùng (khóa `onthilaixe`), không gửi đi đâu.
