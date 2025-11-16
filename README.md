# Hệ Thống Quản Lý Hợp Đồng Blockchain

Dự án này là một hệ thống quản lý hợp đồng toàn diện được xây dựng trên nền tảng Node.js, React và tích hợp công nghệ Blockchain để tăng cường tính minh bạch và bảo mật. Hệ thống cho phép quản lý vòng đời của hợp đồng, thông tin nhà thầu, người dùng và ghi lại các dấu vết kiểm toán quan trọng.

## Công nghệ sử dụng

- **Backend**: Node.js, Express.js, MongoDB (với Mongoose), JSON Web Token (JWT), Ethers.js.
- **Frontend**: React, Material-UI (MUI), Formik, Yup, React Query, i18next.
- **Blockchain**: Solidity, Hardhat, Ethers.js, MetaMask.
- **Bảo mật**: Helmet, CORS, Express Rate Limit, và Middleware chống tấn công SSRF.

---

## Hướng dẫn cài đặt

### Yêu cầu

- Node.js (phiên bản 16.x trở lên)
- npm hoặc yarn
- MongoDB (cài đặt local hoặc sử dụng dịch vụ cloud như MongoDB Atlas)
- MetaMask (extension cho trình duyệt)

### Các bước cài đặt

1.  **Clone repository về máy của bạn:**

```bash
    git clone <your-repository-url>
    cd <project-folder>
    ```

2.  **Cài đặt dependencies cho Backend:**

```bash
cd backend
npm install
```

3.  **Cài đặt dependencies cho Frontend:**

```bash
cd ../frontend
npm install
```

4.  **Cấu hình môi trường cho Backend:**

    -   Trong thư mục `backend`, tạo một tệp mới tên là `config.env` bằng cách sao chép từ `config.env.example`.
    -   Mở tệp `config.env` và điền các thông tin cần thiết, đặc biệt là `MONGODB_URI`.

    ```env
    NODE_ENV=development
    PORT=5000
    MONGODB_URI=mongodb://localhost:27017/contract-management
    JWT_SECRET=your_jwt_secret_key
    JWT_EXPIRES_IN=90d
```
5.**Cấu hình môi trường cho Blockchain:**
---
# Blockchain Environment Configuration
# Copy this file to .env and fill in your values

# Network RPC URLs
# Get free RPC URLs from: https://infura.io or https://alchemy.com
SEPOLIA_RPC_URL=
MAINNET_RPC_URL=

# Private key for deployment (NEVER commit this!)
# Export from MetaMask: Account Details -> Export Private Key
PRIVATE_KEY=

# Etherscan API key for contract verification
# Get from: https://etherscan.io/myapikey
ETHERSCAN_API_KEY=

# Contract addresses (filled after deployment)
CONTRACT_ADDRESS_LOCAL=
CONTRACT_ADDRESS_SEPOLIA=
CONTRACT_ADDRESS_MAINNET=


## Chạy dự án

Bạn cần mở hai cửa sổ terminal riêng biệt để chạy backend và frontend.

1.  **Khởi động Backend Server:**

```bash
cd backend
npm run dev
```

    Máy chủ backend sẽ chạy tại `http://localhost:5000`.

2.  **Khởi động Frontend Application:**

```bash
cd frontend
npm start
```

    Ứng dụng React sẽ mở trong trình duyệt của bạn tại `http://localhost:3000`.

---

## Các tính năng chính

-   **Quản lý Hợp đồng**: Tạo, cập nhật, xóa, và theo dõi trạng thái hợp đồng (soạn thảo, chờ duyệt, đã duyệt, bị từ chối, v.v.).
-   **Quản lý Nhà thầu**: Quản lý thông tin chi tiết về các nhà thầu, bao gồm thông tin liên hệ, mã số thuế, và trạng thái hoạt động.
-   **Tích hợp Blockchain**: Ghi lại các sự kiện quan trọng (tạo, phê duyệt hợp đồng) lên mạng lưới Blockchain (Sepolia testnet) để đảm bảo tính bất biến.
-   **Phân quyền người dùng**: Hệ thống có các vai trò khác nhau như Quản trị viên, Quản lý, và Nhân viên với các quyền hạn riêng biệt.
-   **Audit Trail**: Tự động ghi lại mọi thay đổi quan trọng trong hệ thống.

### Tính năng Bảo mật Chống Tấn công SSRF

Hệ thống đã được tích hợp một cơ chế bảo mật mạnh mẽ để chống lại các cuộc tấn công **Server-Side Request Forgery (SSRF)**. Tính năng này được áp dụng khi người dùng cung cấp URL từ bên ngoài, cụ thể là:

1.  **Website của Nhà thầu** (trong trang tạo/sửa nhà thầu).
2.  **URL tham chiếu của Hợp đồng** (trong trang tạo/sửa hợp đồng).

#### Cách hoạt động:

Khi người dùng nhập một URL vào các trường trên, hệ thống backend sẽ tự động thực hiện các bước kiểm tra an toàn sau trước khi xử lý:

-   **Kiểm tra giao thức**: Chỉ cho phép các URL bắt đầu bằng `http://` hoặc `https://`.
-   **Kiểm tra Whitelist**: URL phải thuộc về một tên miền nằm trong danh sách được cho phép (ví dụ: `google.com`, `github.com`, v.v.). Điều này ngăn chặn việc kết nối đến các tên miền độc hại.
-   **Chặn IP nội bộ**: Hệ thống sẽ phân giải tên miền thành địa chỉ IP và kiểm tra xem IP đó có phải là địa chỉ nội bộ (private IP), loopback (`127.0.0.1`), hay không. Mọi yêu cầu đến các địa chỉ này sẽ bị chặn hoàn toàn.
-   **Vô hiệu hóa chuyển hướng (Redirects)**: Hệ thống sẽ không tự động đi theo các lệnh chuyển hướng, một kỹ thuật phổ biến để bypass các biện pháp bảo vệ.

Nếu URL vượt qua tất cả các bài kiểm tra, hệ thống sẽ tiến hành lấy thông tin bổ sung một cách an toàn:

-   **Với Nhà thầu**: Tự động lấy URL logo của công ty và hiển thị.
-   **Với Hợp đồng**: Tự động lấy tiêu đề của trang web tham chiếu và hiển thị.

Nếu URL không an toàn, hệ thống sẽ ngay lập tức trả về một thông báo lỗi và từ chối xử lý, giúp bảo vệ máy chủ khỏi các yêu cầu trái phép.
