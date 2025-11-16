# Hướng dẫn Tính năng Chống Tấn công SSRF

Đây là tài liệu hướng dẫn chi tiết về cơ chế phòng chống tấn công **Server-Side Request Forgery (SSRF)** đã được tích hợp vào dự án. Nó giải thích cách hoạt động, cách sử dụng và cách mở rộng tính năng bảo mật này.

---

## 1. Tấn công SSRF là gì?

SSRF là một lỗ hổng bảo mật cho phép kẻ tấn công lừa máy chủ của ứng dụng thực hiện các yêu cầu đến các tài nguyên không mong muốn. Kẻ tấn công có thể lợi dụng điều này để:

-   Quét các cổng và dịch vụ trong mạng nội bộ của bạn.
-   Truy cập các dịch vụ nội bộ không được bảo vệ (ví dụ: các trang admin, database, metadata service của cloud).
-   Làm lộ lọt các dữ liệu nhạy cảm.

Trong dự án này, bất kỳ chức năng nào yêu cầu máy chủ phải fetch dữ liệu từ một URL do người dùng cung cấp (ví dụ: lấy logo từ website, lấy tiêu đề từ link tham chiếu) đều có nguy cơ bị tấn công SSRF.

---

## 2. Cơ chế Hoạt động của Middleware `ssrfProtection`

Để giải quyết vấn đề này một cách có hệ thống, chúng ta đã xây dựng một middleware có thể tái sử dụng tại `backend/middleware/ssrfProtection.js`. Middleware này sẽ chặn các yêu cầu không an toàn trước khi chúng đến được logic xử lý chính.

Khi được áp dụng cho một route, middleware sẽ tự động thực hiện chuỗi kiểm tra sau:

### Bước 1: Xác thực Giao thức (Scheme Validation)
Chỉ cho phép các URL sử dụng giao thức `http:` và `https:`.

```javascript
const allowedSchemes = ['http:', 'https:'];
if (!allowedSchemes.includes(parsedUrl.protocol)) {
  // Trả về lỗi 400
}
```

### Bước 2: Xác thực Danh sách cho phép (Whitelist Validation)
URL phải thuộc về một tên miền đã được định nghĩa trong danh sách cho phép. Điều này ngăn chặn việc kết nối đến các tên miền lạ hoặc độc hại.

```javascript
const whitelistedDomains = [
    'example.com',
    'www.google.com',
    'api.github.com',
    // ... các tên miền khác
];

if (!whitelistedDomains.some(domain => hostname === domain || hostname.endsWith('.' + domain))) {
  // Trả về lỗi 403
}
```

### Bước 3: Phân giải DNS và Chặn IP Nội bộ
Đây là lớp bảo vệ quan trọng nhất. Middleware sẽ:
1.  Phân giải tên miền của URL thành địa chỉ IP.
2.  Kiểm tra xem địa chỉ IP đó có thuộc các dải IP riêng tư (private), loopback (`127.0.0.1`), hay link-local không.

Nếu IP là địa chỉ nội bộ, yêu cầu sẽ bị chặn ngay lập tức với lỗi "Nghi ngờ tấn công SSRF".

```javascript
const { address } = await dns.lookup(hostname);

if (isPrivateIP(address)) {
  // Trả về lỗi 403
}
```

### Bước 4: Chuyển giao an toàn
Nếu URL vượt qua tất cả các bài kiểm tra, middleware sẽ gắn URL đã được xác thực vào đối tượng `req` (`req.validatedUrl`) và cho phép request đi tiếp đến handler tiếp theo.

---

## 3. Tích hợp Thực tế trong Dự án

Cơ chế bảo vệ này đã được áp dụng cho các chức năng sau:

-   **Quản lý Nhà thầu** (`routes/contractors.js`):
    -   Khi tạo hoặc cập nhật nhà thầu với một `websiteUrl`.
    -   Middleware `ssrfProtection` sẽ xác thực URL trước khi hệ thống cố gắng fetch logo của công ty.
-   **Quản lý Hợp đồng** (`routes/contracts.js`):
    -   Khi tạo hoặc cập nhật hợp đồng với một `referenceUrl`.
    -   Middleware sẽ xác thực URL trước khi hệ thống cố gắng fetch tiêu đề của trang tham chiếu.

---

## 4. Hướng dẫn Tái sử dụng và Mở rộng

Để áp dụng cơ chế bảo vệ này cho một route mới, bạn chỉ cần thêm middleware `ssrfProtection` vào chuỗi xử lý của route đó.

**Ví dụ**: Giả sử bạn có một tính năng mới cần xác thực một URL có tên là `documentUrl` trong request body.

```javascript
// 1. Import middleware
const ssrfProtection = require('../middleware/ssrfProtection');

// 2. Áp dụng vào route
router.post(
  '/new-feature',
  authenticateToken,
  // Áp dụng middleware và chỉ cho nó cách lấy URL từ request
  ssrfProtection({ getUrl: (req) => req.body.documentUrl }),
  async (req, res) => {
    // Nếu request đến được đây, nghĩa là URL đã an toàn
    const safeUrl = req.validatedUrl;

    if (safeUrl) {
      // Thực hiện logic fetch dữ liệu từ safeUrl
      // const response = await axios.get(safeUrl, ...);
    }

    res.json({ message: 'Tính năng mới đã được xử lý an toàn!' });
  }
);
```

---

## 5. Cách Kiểm thử

Để kiểm tra và hiểu rõ hơn về sự khác biệt, bạn có thể sử dụng các endpoint demo có sẵn trong `routes/ssrf.js`.

-   **Endpoint Lỗ hổng (Vulnerable)**: `POST /api/ssrf/vulnerable`
-   **Endpoint Đã vá (Patched)**: `POST /api/ssrf/patched`

**Thử tấn công vào IP nội bộ (sẽ thất bại ở endpoint đã vá):**

```bash
# Yêu cầu này sẽ thành công ở /vulnerable nhưng thất bại ở /patched
curl -X POST http://localhost:5000/api/ssrf/patched \
     -H "Content-Type: application/json" \
     -d '{"url": "http://127.0.0.1:5000/api/health"}'

# Kết quả mong đợi từ /patched:
# {
#   "status": "error",
#   "message": "Nghi ngờ tấn công SSRF: Cấm truy cập vào địa chỉ IP nội bộ."
# }
```

**Thử với một URL hợp lệ (sẽ thành công ở cả hai):**

```bash
# URL này nằm trong whitelist và là IP public
curl -X POST http://localhost:5000/api/ssrf/patched \
     -H "Content-Type: application/json" \
     -d '{"url": "https://www.google.com"}'

# Kết quả mong đợi:
# {
#   "title": "Google",
#   "description": "...",
#   "image": "...",
#   "source": "google.com"
# }
```
