const express = require('express');
const router = express.Router();
const axios = require('axios');
const dns = require('dns').promises;
const { Address4, Address6 } = require('ip-address');
const cheerio = require('cheerio');

// Helper function to extract metadata from HTML
const extractMetadata = (html, url) => {
    const $ = cheerio.load(html);

    const getMetaTag = (name) => {
        return (
            $(`meta[property='og:${name}']`).attr('content') ||
            $(`meta[name='twitter:${name}']`).attr('content') ||
            $(`meta[name='${name}']`).attr('content') ||
            null
        );
    };

    const title = getMetaTag('title') || $('title').text() || 'Không thể lấy tiêu đề';
    const description = getMetaTag('description') || 'Không có mô tả.';
    let image = getMetaTag('image');

    // Ensure image URL is absolute
    if (image && !image.startsWith('http')) {
        try {
            const pageUrl = new URL(url);
            image = new URL(image, pageUrl.origin).href;
        } catch (e) {
            // Ignore if URL is invalid
        }
    }

    return {
        title,
        description,
        image,
        source: new URL(url).hostname.replace('www.', ''), // e.g., youtube.com
    };
};


// ==============================================
// VULNERABLE ENDPOINT
// ==============================================
router.post('/vulnerable', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        const response = await axios.get(url, {
            timeout: 5000, // Set timeout to prevent long-running requests
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        const contentType = response.headers['content-type'] || '';
        if (contentType.includes('text/html')) {
            const metadata = extractMetadata(response.data, url);
            return res.json(metadata);
        }

        // For non-html content, return a simple success message
        res.json({ title: 'Yêu cầu thành công', description: `Nội dung nhận được là ${contentType}` });

    } catch (error) {
        res.status(500).json({ error: error.message, details: 'Không thể fetch URL hoặc URL không hợp lệ.' });
    }
});

// ==============================================
// PATCHED ENDPOINT
// ==============================================
const isPrivateIP = (ip) => {
    try {
        const address = Address4.fromCorrected(ip) || Address6.fromCorrected(ip);
        return address.isPrivate() || address.isLoopback() || address.isLinkLocal();
    } catch (e) {
        return true; // Treat invalid IPs as unsafe
    }
};

// Extended whitelist to include youtube for demo purposes
const whitelistedDomains = ['example.com', 'www.google.com', 'api.github.com', 'youtube.com', 'www.youtube.com'];

router.post('/patched', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(url);
    } catch (error) {
        return res.status(400).json({ error: 'URL không hợp lệ.' });
    }

    // 1. Scheme validation
    const allowedSchemes = ['http:', 'https:'];
    if (!allowedSchemes.includes(parsedUrl.protocol)) {
        return res.status(400).json({ error: `Scheme không được phép. Chỉ hỗ trợ ${allowedSchemes.join(', ')}.` });
    }

    const hostname = parsedUrl.hostname;

    // 2. Whitelist validation
    if (!whitelistedDomains.some(domain => hostname.endsWith(domain))) {
        return res.status(400).json({ error: 'Tên miền không nằm trong danh sách cho phép.' });
    }

    try {
        // 3. DNS resolution and IP validation
        const { address } = await dns.lookup(hostname);

        if (isPrivateIP(address)) {
            return res.status(400).json({ error: 'Nghi ngờ tấn công SSRF: Cấm truy cập vào địa chỉ IP nội bộ.' });
        }

        // 4. Make the request with redirect disabled
        const response = await axios.get(url, {
            timeout: 5000,
            maxRedirects: 0, // Prevent redirects
            validateStatus: (status) => status < 500,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        const contentType = response.headers['content-type'] || '';
        if (contentType.includes('text/html')) {
            const metadata = extractMetadata(response.data, url);
            return res.json(metadata);
        }

        res.json({ title: 'Yêu cầu thành công', description: `Nội dung nhận được là ${contentType}` });

    } catch (error) {
        if (error.code === 'ENOTFOUND') {
            return res.status(404).json({ error: 'Tên miền không tồn tại.' });
        }
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
