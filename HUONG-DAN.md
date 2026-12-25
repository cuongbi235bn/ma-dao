# Mã Đáo

## Chạy trên Windows

Máy này đã có Node.js 24. Nhấp đúp **Choi-Online.cmd** để chạy máy chủ và mở game tại [127.0.0.1:3030](http://127.0.0.1:3030/). Giữ cửa sổ máy chủ mở trong lúc chơi. Nhấn Ctrl+C trong cửa sổ đó để dừng. Nếu thử hai người trên cùng máy, hãy mở thêm một cửa sổ ẩn danh. Các thẻ chung hồ sơ trình duyệt dùng chung tài khoản.

Địa chỉ 127.0.0.1 chỉ dùng được trên máy đang chạy game. Muốn mời bạn ở xa, hãy chạy máy chủ trên một địa chỉ HTTPS mà cả hai cùng mở được. Mã phòng chỉ có hiệu lực trên máy chủ đã tạo ra nó.

Mở riêng **Ma-Dao.html** để chơi offline. Kho khách offline nằm trong bộ nhớ trình duyệt, tách biệt với kho trên máy chủ.

## Chơi và mua trang bị

- Chơi ngay bằng tài khoản khách. Nhấn **Đăng nhập → Đăng ký** để giữ số xu và đồ của khách hiện tại. Đăng nhập tài khoản đã có sẽ chuyển sang kho của tài khoản đó. Tên tài khoản dùng để hiển thị trong phòng. Không có khôi phục mật khẩu qua email.
- Mỗi hồ sơ mới có 600 xu. Trong phòng online, tự thực hiện ít nhất một thao tác trong trận và ở lại đến cuối để nhận 120 xu nếu thắng hoặc 60 xu nếu thua. Có thể thêm máy vào phòng. Chế độ chơi chung một máy không cộng xu vào tài khoản online.
- Trong **Cửa hàng**, chọn món để thử, kéo xoay ngựa và chọn màu đội để xem trước. Mua một lần cho cả đội. Đổi về món miễn phí trong từng nhóm để tháo phụ kiện. Mọi món đều chỉ thay đổi hình ảnh.
- Trong **Tủ đồ** (phím **C** ở sảnh), chọn một trong 8 trang phục miễn phí hoặc đổi phụ kiện đã mua. Bấm **Trang bị** để mặc cho cả đội. Đóng tủ khi đang thử sẽ giữ bộ cũ. Trang phục đi theo bạn vào cả phòng online.
- Vào **Chơi online** để tạo hoặc tìm phòng. Bật **Phòng riêng** để ẩn phòng khỏi danh sách. Gửi mã 4 ký tự hoặc liên kết từ **Mời bạn**. Phòng hỗ trợ 2–4 đội. Chủ phòng chọn bản đồ và luật. Mỗi lần cần quyết định có 25 giây, hết giờ máy đi thay. Hết giờ hai lần liền thì máy chơi thay tới khi bạn bấm **Chơi tiếp**.
- Mỗi bản đồ có cảnh quan và vị trí ô cầu vồng, ô nấm riêng trong chế độ Vui nhộn. Bấm mũi tên dưới bàn ở sảnh để xem trước.
- Ván chơi trên một máy được lưu sau mỗi nước. Rời bàn hoặc tải lại thì bấm **Chơi tiếp** ở sảnh. Máy chỉ giữ một ván, bắt đầu ván mới sẽ thay ván cũ.
- Trong phòng online, sau 45 giây mất kết nối, máy chơi thay và quyền chủ phòng chuyển cho người còn ở lại. Mở lại tab thì tự vào lại chỗ cũ. Nếu mọi người cùng vắng, ván đứng chờ tối đa 5 phút rồi phòng tự đóng.

## Triển khai cho nhiều máy

Chạy một tiến trình Node.js 24 duy nhất, phía sau reverse proxy HTTPS giữ nguyên Host. Máy chủ chỉ phục vụ bản HTML đã đóng gói và API cùng nguồn. Không mở thư mục dự án bằng máy chủ tệp tĩnh. Không chia sẻ tệp SQLite.

- Chạy trực tiếp bằng `node server.js`. Cấu hình biến môi trường `HOST`, `PORT`, `DB_PATH` và `COOKIE_SECURE=1` khi dùng HTTPS. Mặc định máy chủ thử nghiệm nghe trên 127.0.0.1 cổng 3030.
- Hoặc dùng Dockerfile đi kèm với bản HTML đã dựng sẵn. Ví dụ trên máy có Docker và reverse proxy HTTPS ở cùng máy

```sh
docker build -t ma-dao .
docker run -d --name ma-dao --restart unless-stopped -p 127.0.0.1:3030:3030 -v madao-data:/data ma-dao
```

- Gắn ổ lưu trữ bền vững cho thư mục dữ liệu. Dừng máy chủ trước khi sao lưu cả thư mục có tệp SQLite. Tài khoản, kho, trang bị và phiên được lưu qua lần khởi động lại. Phòng đang chơi và bộ đếm giới hạn yêu cầu nằm trong RAM.
- Cookie phiên hết hạn sau 30 ngày kể từ lúc cấp. Hồ sơ khách trên máy chủ sẽ bị xóa khi không còn phiên. Hãy đăng ký trước khi đổi máy, xóa cookie hoặc đổi tài khoản.
- Nếu đặt sau proxy, hãy áp dụng giới hạn theo IP tại proxy và cấu hình lại ngưỡng trên máy chủ theo tải thực tế. Bộ giới hạn hiện dùng địa chỉ kết nối trực tiếp. Mọi người qua cùng proxy sẽ chia sẻ hạn mức.

## Bản online trên Vercel

Trang game là tệp tĩnh, còn phòng chơi chạy trong `api/index.js` và lưu ở database Turso, nên không cần máy nào mở sẵn. Bản này chỉ có tài khoản khách: xu và đồ gắn với trình duyệt đang chơi, xóa dữ liệu trình duyệt là mất.

Deploy bản mới bằng hai lệnh

```sh
npm run build
npx vercel deploy --prod
```

`build-vercel.js` tự tạo bảng khi database còn trống. Vercel tự đặt `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN` khi nối database với project. Gói miễn phí của Vercel cho 1 triệu lượt gọi mỗi tháng, tương đương khoảng 200 giờ chơi tính theo đầu người. Vượt mức thì Vercel có thể tạm dừng cả tài khoản, kể cả các trang khác.

## Phát triển

Tại thư mục mã nguồn, dùng `npm ci`, `npm run build` và `npm test`. Lệnh `npm start` dựng lại game và mở máy chủ. Sau khi thay đổi mã, khởi động lại máy chủ để nhận bản HTML mới. Bản đóng gói để chơi không cần cài các phụ thuộc phát triển.
