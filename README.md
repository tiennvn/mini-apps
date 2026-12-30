# mini-apps

Các ứng dụng web nhỏ, mỗi ứng dụng một thư mục.

**Mở trang:** https://tiennvn.github.io/mini-apps/

| Ứng dụng | Thư mục | Địa chỉ |
| --- | --- | --- |
| Bé tập gõ 10 ngón | [`go-10-ngon/`](go-10-ngon/) | https://tiennvn.github.io/mini-apps/go-10-ngon/ |
| Luyện gõ chữ Minecraft | [`go-minecraft/`](go-minecraft/) | https://tiennvn.github.io/mini-apps/go-minecraft/ |
| Khám phá Hệ Mặt Trời 3D | [`he-mat-troi/`](he-mat-troi/) | https://tiennvn.github.io/mini-apps/he-mat-troi/ |
| Bé học bảng cửu chương | [`bang-cuu-chuong/`](bang-cuu-chuong/) | https://tiennvn.github.io/mini-apps/bang-cuu-chuong/ |
| Ôn thi lý thuyết lái xe | [`on-thi-lai-xe/`](on-thi-lai-xe/) | https://tiennvn.github.io/mini-apps/on-thi-lai-xe/ |

## Thêm ứng dụng mới
1. Tạo một thư mục mới có file `index.html`. Bên trong dùng đường dẫn tương đối (`icons/a.png`, không phải `/icons/a.png`).
2. Thêm một khối `<li>` vào danh sách trong `index.html` ở thư mục gốc, và một dòng vào bảng trên.
3. Đưa lên nhánh `main`. GitHub Pages tự cập nhật trang, không cần cấu hình build.

Mọi ứng dụng dùng chung bộ nhớ trình duyệt (`localStorage`) của `tiennvn.github.io`, nên mỗi ứng dụng cần tên khóa riêng. Các khóa đang dùng: `betapgo`, `hemattroi`, `mc-typing-settings-v2`, `mc-typing-session-v1`, `bangcuuchuong`, `onthilaixe`. Đừng đổi tên các khóa này, vì người dùng sẽ mất tiến độ đã lưu.
