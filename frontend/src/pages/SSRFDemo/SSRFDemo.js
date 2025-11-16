import React, { useState } from 'react';
import axios from 'axios';
import {
    Container,
    TextField,
    Button,
    Typography,
    Paper,
    Box,
    CircularProgress,
    Card,
    CardContent,
    Divider,
    Tabs,
    Tab,
    Chip,
    Alert,
    CardMedia,
    Stack,
    Avatar,
    IconButton,
    Link as MuiLink
} from '@mui/material';
import {
    Link as LinkIcon,
    WarningAmber as WarningIcon,
    VerifiedUser as SecureIcon,
    Info as InfoIcon,
    YouTube as YouTubeIcon,
    GitHub as GitHubIcon,
    VpnKey as VpnKeyIcon,
    Dns as DnsIcon,
    ThumbUp as ThumbUpIcon,
    ChatBubbleOutline as ChatBubbleOutlineIcon,
    Share as ShareIcon
} from '@mui/icons-material';

const quickExamples = {
    vulnerable: [
        { label: 'Internal API', url: 'http://localhost:5000/api/health', icon: <DnsIcon /> },
        { label: 'Internal Config', url: 'file:///etc/passwd', icon: <VpnKeyIcon /> },
        { label: 'YouTube Video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', icon: <YouTubeIcon /> },
        { label: 'GitHub API', url: 'https://api.github.com', icon: <GitHubIcon /> },
    ],
    secure: [
        { label: 'YouTube Video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', icon: <YouTubeIcon /> },
        { label: 'GitHub (Allowed)', url: 'https://api.github.com', icon: <GitHubIcon /> },
        { label: 'Internal API (Blocked)', url: 'http://localhost:5000/api/health', icon: <VpnKeyIcon /> },
        { label: 'Example.com (Allowed)', url: 'http://example.com', icon: <DnsIcon /> },
    ]
};

// Function to extract YouTube video ID from URL
const getYouTubeID = (url) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

const PostCard = ({ post, isVulnerable }) => {
    const { postContent, url, response } = post;
    const youtubeID = getYouTubeID(url);

    return (
        <Card sx={{ mt: 3, border: isVulnerable ? '1px solid #ef5350' : '1px solid #4caf50' }}>
            <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>U</Avatar>
                    <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>User</Typography>
                        <Typography variant="caption" color="text.secondary">Vừa xong</Typography>
                    </Box>
                    {isVulnerable && <Chip icon={<WarningIcon />} label="Dễ bị tấn công" color="warning" size="small" sx={{ ml: 'auto' }} />}
                </Box>
                {postContent && <Typography paragraph>{postContent}</Typography>}

                {response.success ? (
                    <Card variant="outlined">
                        {youtubeID ? (
                            <CardMedia
                                component="iframe"
                                src={`https://www.youtube.com/embed/${youtubeID}`}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                sx={{ border: 0, height: 300, width: '100%' }}
                            />
                        ) : response.data.image && (
                            <CardMedia
                                component="img"
                                height="200"
                                image={response.data.image}
                                alt={response.data.title || 'Preview image'}
                                sx={{ objectFit: 'cover' }}
                            />
                        )}
                        <CardContent>
                            <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase' }}>
                                {response.data.source || new URL(url).hostname}
                            </Typography>
                            <Typography variant="h6" component="div" sx={{ mt: 0.5 }}>
                                {response.data.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                {response.data.description}
                            </Typography>
                             <MuiLink href={url} target="_blank" rel="noopener noreferrer" sx={{ display: 'block', mt: 1, wordBreak: 'break-all' }}>
                                {url}
                            </MuiLink>
                        </CardContent>
                    </Card>
                ) : (
                    <Alert severity="error">
                        <Typography><b>Lỗi khi tạo preview cho:</b> {url}</Typography>
                        <Typography sx={{ mt: 1 }}><b>Thông báo:</b> {response.data?.error || 'Không thể thực hiện yêu cầu.'}</Typography>
                        <details style={{ marginTop: '8px' }}>
                            <summary>Xem chi tiết lỗi</summary>
                            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', marginTop: '8px', background: '#fdecea', padding: '8px', borderRadius: '4px' }}>
                                {JSON.stringify(response.data, null, 2)}
                            </pre>
                        </details>
                    </Alert>
                )}
                {isVulnerable && (
                    <Alert severity="warning" sx={{ mt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                        <b>Cảnh báo:</b> Endpoint này dễ bị tấn công SSRF! Có thể truy cập internal services.
                    </Alert>
                )}
            </CardContent>
            <Divider />
            <Stack direction="row" justifyContent="space-around" sx={{ p: 0.5 }}>
                <Button startIcon={<ThumbUpIcon />}>Like</Button>
                <Button startIcon={<ChatBubbleOutlineIcon />}>Comment</Button>
                <Button startIcon={<ShareIcon />}>Share</Button>
            </Stack>
        </Card>
    );
};

const SSRFDemo = () => {
    const [tab, setTab] = useState('vulnerable');
    const [url, setUrl] = useState('');
    const [postContent, setPostContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [posts, setPosts] = useState([]);

    const handleTabChange = (event, newValue) => {
        setTab(newValue);
        setUrl('');
        setPostContent('');
        setPosts([]);
    };

    const handlePreview = async () => {
        setLoading(true);
        const endpoint = tab === 'vulnerable' ? '/api/ssrf/vulnerable' : '/api/ssrf/patched';
        let responseData;
        try {
            const res = await axios.post(endpoint, { url });
            responseData = { success: true, data: res.data };
        } catch (error) {
            responseData = { success: false, data: error.response?.data || { error: error.message } };
        }

        const newPost = {
            id: Date.now(),
            postContent,
            url,
            response: responseData,
        };

        setPosts([newPost, ...posts]);
        setLoading(false);
        setUrl('');
        setPostContent('');
    };

    const renderContent = () => {
        if (tab === 'info') {
            return (
                <Paper sx={{ p: 3, mt: 2 }}>
                    <Typography variant="h5" gutterBottom>Thông tin về SSRF</Typography>
                    <Typography paragraph>
                        <b>Server-Side Request Forgery (SSRF)</b> là một lỗ hổng bảo mật cho phép kẻ tấn công buộc server của một ứng dụng web phải thực hiện các yêu cầu HTTP đến một tên miền bất kỳ do kẻ tấn công lựa chọn.
                    </Typography>
                    <Typography variant="h6" gutterBottom>Cách phòng chống</Typography>
                    <ul>
                        <li><b>Validate URL:</b> Chỉ cho phép các scheme nhất định (ví dụ: <code>http</code>, <code>https</code>).</li>
                        <li><b>Whitelist:</b> Chỉ cho phép truy cập đến các tên miền/địa chỉ IP đã được phê duyệt.</li>
                        <li><b>Chặn IP nội bộ:</b> Phân giải tên miền và đảm bảo địa chỉ IP không thuộc dải IP private hoặc loopback.</li>
                        <li><b>Vô hiệu hóa Redirect:</b> Ngăn chặn kẻ tấn công bypass các biện pháp kiểm tra bằng cách sử dụng redirect.</li>
                    </ul>
                </Paper>
            );
        }

        const isVulnerable = tab === 'vulnerable';

        return (
            <>
                <Card sx={{ mt: 2 }}>
                    <CardContent sx={{ p: 3 }}>
                        <Alert severity={isVulnerable ? 'warning' : 'success'} icon={isVulnerable ? <WarningIcon /> : <SecureIcon />}>
                            <Typography variant="h6">{isVulnerable ? 'Vulnerable Mode' : 'Secure Mode'}</Typography>
                            <Typography variant="body2">{isVulnerable ? 'Dễ bị tấn công SSRF - Không có validation.' : 'Đã áp dụng các biện pháp phòng chống SSRF.'}</Typography>
                        </Alert>

                        <TextField
                            fullWidth
                            multiline
                            rows={2}
                            placeholder="Bạn đang nghĩ gì?"
                            value={postContent}
                            onChange={(e) => setPostContent(e.target.value)}
                            sx={{ mt: 3, mb: 1.5 }}
                        />
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                            <TextField
                                fullWidth
                                variant="outlined"
                                placeholder="Paste link để tạo preview..."
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                            />
                            <Button
                                variant="contained"
                                onClick={handlePreview}
                                disabled={loading || !url}
                                sx={{ whiteSpace: 'nowrap', px: 3 }}
                            >
                                {loading ? <CircularProgress size={24} /> : 'Tạo Preview'}
                            </Button>
                        </Box>

                        <Typography variant="subtitle2" sx={{ mt: 2.5, mb: 1 }}>Ví dụ nhanh:</Typography>
                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                            {(isVulnerable ? quickExamples.vulnerable : quickExamples.secure).map(ex => (
                                <Chip
                                    key={ex.label}
                                    icon={ex.icon}
                                    label={ex.label}
                                    onClick={() => setUrl(ex.url)}
                                    variant="outlined"
                                    clickable
                                />
                            ))}
                        </Stack>
                    </CardContent>
                </Card>

                <Divider sx={{ my: 3 }}>
                    <Chip label="Dòng thời gian" />
                </Divider>

                {posts.length > 0 ? (
                    posts.map(post => <PostCard key={post.id} post={post} isVulnerable={isVulnerable} />)
                ) : (
                    <Typography color="text.secondary" align="center">
                        Chưa có bài đăng nào. Hãy tạo preview đầu tiên của bạn!
                    </Typography>
                )}
            </>
        );
    };

    return (
        <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
            <Paper sx={{ p: 3, backgroundColor: '#3f51b5', color: 'white' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <LinkIcon sx={{ fontSize: 40 }} />
                    <Box>
                        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>Social Media - SSRF Demo</Typography>
                        <Typography>Ứng dụng Social Media với Link Preview - Demo SSRF Attack & Prevention</Typography>
                    </Box>
                </Box>
            </Paper>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mt: 2 }}>
                <Tabs value={tab} onChange={handleTabChange} aria-label="SSRF Demo Tabs">
                    <Tab icon={<WarningIcon />} iconPosition="start" label="Vulnerable Mode" value="vulnerable" sx={{ color: tab === 'vulnerable' ? 'red' : 'inherit' }} />
                    <Tab icon={<SecureIcon />} iconPosition="start" label="Secure Mode" value="secure" />
                    <Tab icon={<InfoIcon />} iconPosition="start" label="Thông tin SSRF" value="info" />
                </Tabs>
            </Box>

            {renderContent()}
        </Container>
    );
};

export default SSRFDemo;
