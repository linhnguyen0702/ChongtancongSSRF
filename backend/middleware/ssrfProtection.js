const dns = require('dns').promises;
const { Address4, Address6 } = require('ip-address');

// Whitelist của các tên miền được phép. Bạn có thể mở rộng danh sách này trong tệp cấu hình.
const DEFAULT_WHITELISTED_DOMAINS = [
    'example.com',
    'www.google.com',
    'api.github.com',
    'youtube.com',
    'www.youtube.com',
    'api.service.hmg.io',
    'my-json-server.typicode.com'
];

/**
 * Kiểm tra xem một địa chỉ IP có phải là địa chỉ riêng tư, loopback hoặc link-local hay không.
 * @param {string} ip - Địa chỉ IP cần kiểm tra.
 * @returns {boolean} - Trả về true nếu IP là riêng tư, ngược lại trả về false.
 */
const isPrivateIP = (ip) => {
    try {
        const address = Address4.fromCorrected(ip) || Address6.fromCorrected(ip);
        return address.isPrivate() || address.isLoopback() || address.isLinkLocal();
    } catch (e) {
        // Coi các địa chỉ IP không hợp lệ là không an toàn
        return true;
    }
};

/**
 * Middleware của Express để bảo vệ chống lại các cuộc tấn công SSRF.
 * @param {object} [options] - Các tùy chọn để cấu hình middleware.
 * @param {string[]} [options.whitelistedDomains] - Một mảng các tên miền được phép.
 * @param {(req: import('express').Request) => string} [options.getUrl] - Một hàm để trích xuất URL từ request.
 */
const ssrfProtection = (options = {}) => {
    const whitelistedDomains = options.whitelistedDomains || DEFAULT_WHITELISTED_DOMAINS;
    const getUrl = options.getUrl || ((req) => req.body.url);

    return async (req, res, next) => {
        const url = getUrl(req);

        // Nếu không có URL nào được cung cấp, hãy bỏ qua xác thực và tiếp tục.
        if (!url) {
            return next();
        }

        let parsedUrl;
        try {
            parsedUrl = new URL(url);
        } catch (error) {
            return res.status(400).json({ status: 'error', message: 'URL không hợp lệ.' });
        }

        // 1. Xác thực scheme (giao thức)
        const allowedSchemes = ['http:', 'https:'];
        if (!allowedSchemes.includes(parsedUrl.protocol)) {
            return res.status(400).json({ 
                status: 'error', 
                message: `Giao thức không được phép. Chỉ hỗ trợ ${allowedSchemes.join(', ')}.` 
            });
        }

        const hostname = parsedUrl.hostname;

        // 2. Xác thực whitelist
        if (!whitelistedDomains.some(domain => hostname === domain || hostname.endsWith('.' + domain))) {
            return res.status(403).json({ 
                status: 'error', 
                message: 'Tên miền không nằm trong danh sách cho phép.' 
            });
        }

        try {
            // 3. Phân giải DNS và xác thực IP
            const { address } = await dns.lookup(hostname);

            if (isPrivateIP(address)) {
                return res.status(403).json({ 
                    status: 'error', 
                    message: 'Nghi ngờ tấn công SSRF: Cấm truy cập vào địa chỉ IP nội bộ.' 
                });
            }

            // Nếu tất cả các kiểm tra đều qua, gắn URL và IP đã được xác thực vào đối tượng request
            req.validatedUrl = url;
            req.validatedIp = address;

            next();
        } catch (error) {
            if (error.code === 'ENOTFOUND') {
                return res.status(404).json({ status: 'error', message: 'Tên miền không tồn tại.' });
            }
            console.error('Lỗi xác thực SSRF:', error);
            res.status(500).json({ status: 'error', message: 'Lỗi máy chủ khi xác thực URL.' });
        }
    };
};

module.exports = ssrfProtection;

