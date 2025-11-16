# Hướng Dẫn Sử Dụng Chức Năng Demo SSRF

Đây là tài liệu hướng dẫn cài đặt, khởi chạy và sử dụng chức năng mô phỏng tấn công và phòng chống Server-Side Request Forgery (SSRF) được tích hợp vào hệ thống.

## 1. Giới Thiệu

Chức năng này được xây dựng để cung cấp một môi trường trực quan cho việc tìm hiểu về lỗ hổng SSRF. Nó bao gồm hai phần chính:

- **Vulnerable Mode**: Mô phỏng một ứng dụng không có biện pháp bảo vệ, cho phép server gửi yêu cầu đến bất kỳ URL nào được cung cấp.
- **Secure Mode**: Một phiên bản đã được vá lỗi, áp dụng các biện pháp phòng chống SSRF phổ biến.

## 2. Yêu Cầu Cài Đặt

- [Node.js](https://nodejs.org/) (phiên bản 16.x trở lên)
- [npm](https://www.npmjs.com/) (thường đi kèm với Node.js)
- [MongoDB](https://www.mongodb.com/try/download/community) hoặc một tài khoản MongoDB Atlas.

## 3. Cài Đặt và Khởi Chạy

Dự án bao gồm hai phần: `backend` và `frontend`. Bạn cần chạy cả hai để hệ thống hoạt động đầy đủ.

### a. Cài đặt Backend

1.  **Di chuyển vào thư mục backend:**
    ```bash
    cd backend
    ```

2.  **Cài đặt các dependencies:**
    ```bash
    npm install
    ```

3.  **Cấu hình môi trường:**
    -   Tạo một bản sao của tệp `config.env.example` và đổi tên thành `config.env`.
    -   Mở tệp `config.env` và điền các thông tin cần thiết, đặc biệt là `MONGODB_URI`.

4.  **Khởi chạy server:**
    ```bash
    npm run dev
    ```
    Server backend sẽ chạy tại `http://localhost:5000`.

### b. Cài đặt Frontend

1.  **Mở một terminal mới và di chuyển vào thư mục frontend:**
    ```bash
    cd frontend
    ```

2.  **Cài đặt các dependencies:**
    ```bash
    npm install
    ```

3.  **Khởi chạy ứng dụng React:**
    ```bash
    npm start
    ```
    Ứng dụng frontend sẽ mở trong trình duyệt tại `http://localhost:3000`.

## 4. Hướng Dẫn Sử Dụng Trang Demo SSRF

Sau khi đăng nhập vào hệ thống, bạn có thể truy cập trang demo bằng cách nhấp vào mục **"SSRF Demo"** trên thanh điều hướng bên trái.

### a. Giao diện chính

Trang demo được thiết kế giống một ứng dụng mạng xã hội và có 3 tab chính:

- **Vulnerable Mode**: Chế độ không an toàn.
- **Secure Mode**: Chế độ an toàn.
- **Thông tin SSRF**: Giải thích về lỗ hổng.

### b. Vulnerable Mode

Chế độ này cho phép bạn thực hiện các cuộc tấn công SSRF.

1.  **Cách sử dụng:**
    -   Nhập một URL vào ô "Paste link để tạo preview...".
    -   Nhấn nút **"Tạo Preview"**.
    -   Server sẽ gửi yêu cầu đến URL đó và hiển thị kết quả.

2.  **Các kịch bản tấn công để thử nghiệm:**
    -   **Truy cập tài nguyên nội bộ:**
        -   URL: `http://localhost:5000/api/health`
        -   Kết quả mong đợi: Server sẽ truy cập vào chính API health-check của nó và trả về thông tin trạng thái.
    -   **Đọc tệp tin hệ thống (tuỳ thuộc vào quyền của server):**
        -   URL: `file:///etc/passwd` (trên Linux) hoặc `file:///c:/windows/win.ini` (trên Windows).
        -   Kết quả mong đợi: Nếu thành công, nội dung của tệp tin sẽ được hiển thị.
    -   **Quét các port nội bộ:**
        -   URL: `http://localhost:27017` (port mặc định của MongoDB).
        -   Kết quả mong đợi: Yêu cầu có thể bị treo (timeout) hoặc trả về một banner lỗi, cho thấy port đang mở hoặc đóng.

### c. Secure Mode

Chế độ này đã được trang bị các biện pháp phòng chống SSRF.

1.  **Các biện pháp bảo vệ:**
    -   **Kiểm tra scheme:** Chỉ cho phép `http:` và `https:`. Các scheme như `file://` sẽ bị chặn.
    -   **Whitelist domain:** Chỉ cho phép truy cập các tên miền trong danh sách trắng (ví dụ: `google.com`, `api.github.com`, `example.com`).
    -   **Chặn IP nội bộ:** Phân giải tên miền ra địa chỉ IP và chặn các IP thuộc dải private (ví dụ: `127.0.0.1`, `10.0.0.0/8`, `192.168.0.0/16`).
    -   **Tắt redirect:** Ngăn chặn kẻ tấn công bypass kiểm tra bằng cách chuyển hướng.

2.  **Các kịch bản để thử nghiệm:**
    -   **URL được phép:**
        -   URL: `https://www.google.com`
        -   Kết quả mong đợi: Yêu cầu thành công.
    -   **URL bị chặn (không có trong whitelist):**
        -   URL: `https://www.bing.com`
        -   Kết quả mong đợi: Lỗi "Domain not allowed".
    -   **URL nội bộ (bị chặn):**
        -   URL: `http://localhost:5000/api/health`
        -   Kết quả mong đợi: Lỗi "Access to internal or private IP addresses is forbidden".
    -   **URL với scheme bị cấm:**
        -   URL: `file:///etc/passwd`
        -   Kết quả mong đợi: Lỗi "Invalid URL format" hoặc "Scheme not allowed".

### d. Tab Thông Tin SSRF

Tab này cung cấp giải thích ngắn gọn về lỗ hổng SSRF là gì và các phương pháp phòng chống đã được áp dụng trong **Secure Mode**.

## 5. Chi Tiết Kỹ Thuật

-   **Backend:** Logic xử lý được đặt tại `backend/routes/ssrf.js`.
    -   Endpoint `POST /api/ssrf/vulnerable`: Sử dụng `axios` để gửi yêu cầu trực tiếp mà không kiểm tra.
    -   Endpoint `POST /api/ssrf/patched`: Thực hiện chuỗi các bước xác thực trước khi gửi yêu cầu.
-   **Frontend:** Giao diện người dùng được xây dựng trong component `frontend/src/pages/SSRFDemo/SSRFDemo.js`.