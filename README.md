# Học mỗi ngày

Trang web tự học, chơi như game: mỗi ngày ba ô, xong cả ba thì được +1 streak.

**Mở trang: https://hanhpm.github.io/study/**

| Ô | Có gì |
|---|---|
| **Statistics** | 14 buổi ôn thi và 8 trang xem video, từng bước nhỏ, có phần toán từ số 0 |
| **IELTS** | Bản đồ 30 màn, mỗi màn đủ nghe, nói, đọc, viết; hơn 8.600 từ A1–C2, ngữ pháp, đề Writing và Speaking tự soạn |
| **Tiếng Pháp** | Bản đồ 66 màn từ A1 đến B1, chia động từ, 6 đề luyện kiểu DELF tự soạn |

Câu sai quay lại ở cuối màn cho đến khi làm đúng. Có ôn tập ngắt quãng, lịch sử học và bản ngắn cho ngày mệt.

## Dùng trên iPad

1. Mở link bằng **Safari**.
2. Bấm **Chia sẻ → Thêm vào MH chính**.
3. Từ đó luôn mở bằng biểu tượng ngọn lửa. Tiến độ nằm trong biểu tượng này, tách riêng với Safari.

Đổi máy: ở tab **Hôm nay**, bấm **Chuyển máy**, lưu tệp ở máy cũ rồi mở tệp đó ở máy mới. Trang cần có mạng.

## Bảo mật

- Trang tĩnh: không máy chủ, không tài khoản, không cookie, không khoá API. Không có mật khẩu hay token nào để lấy.
- Tiến độ, bài viết và bản ghi âm chỉ nằm trên máy người học.
- Mỗi trang có Content Security Policy: chỉ chạy mã của chính trang này, cấm gửi dữ liệu ra ngoài (`connect-src 'none'`), cấm worker và WebAssembly (thứ mà mã đào coin cần).
- Không dùng thư viện ngoài, CDN, quảng cáo hay theo dõi.
- Tệp tiến độ được lọc trước khi nạp. Trang tự ẩn khi bị nhúng vào web khác. Có yêu cầu máy tìm kiếm không lập chỉ mục.
- `.gitignore` chặn mọi thứ, chỉ cho qua `docs/`, `tools/` và README. Sách, đề thi và ghi chú không có trong repo này.

## Cập nhật trang

Bản gốc và tài liệu ở trên máy tính. `docs/` là bản web được tạo ra, đừng sửa tay.

```sh
git config core.hooksPath tools/hooks   # một lần: kiểm tra tự động trước mỗi commit
node tools/build_site.mjs               # tạo lại docs/
node tools/check_site.mjs               # tìm sách, token, đường dẫn riêng tư, mã lạ, link hỏng
git add -A && git commit -m "Update the site" && git push
```

GitHub Pages phát thư mục `docs/` của nhánh `main`.

## Nguồn dữ liệu

- Tiếng Anh: [CEFR-J Vocabulary Profile](https://github.com/openlanguageprofiles/olp-en-cefrj) (Yukio Tono, TUFS), Octanove Vocabulary Profile C1/C2 (CC BY-SA 4.0), WordNet 3.0 (Princeton University), [ipa-dict](https://github.com/open-dict-data/ipa-dict) (MIT).
- Tiếng Pháp: [Lexique 3.83](http://www.lexique.org) (CC BY-SA), ipa-dict (MIT).
- Nghĩa tiếng Việt: Wiktionary tiếng Việt qua [kaikki.org](https://kaikki.org/viwiktionary/) (CC BY-SA). Câu ví dụ: [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR), mỗi câu có link và tên tác giả.
- Âm thanh: giọng máy [Piper](https://github.com/rhasspy/piper) (siwis, upmc, cori, joe).
- Bài tập, đề luyện và lời giải là tự soạn, không phải đề IELTS hay DELF chính thức. Từ vựng trong `docs/` giữ giấy phép CC BY-SA của nguồn.
