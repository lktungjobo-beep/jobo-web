/* Máy chủ xem thử local (không cần cài gì) — chạy: npm run dev  */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, 'dist');
const PORT = process.env.PORT || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

/* --- Đọc cấu hình: ưu tiên Biến môi trường của hosting (Hostinger), --- */
/* --- rồi mới đến file .env cục bộ (khi chạy thử ở máy) --- */
function loadEnv() {
  const out = {};
  const p = path.join(__dirname, '.env');
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const i = t.indexOf('=');
      if (i === -1) continue;
      out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    }
  }
  for (const key of ['GEMINI_API_KEY', 'OPENAI_BASE_URL', 'CHAT_MODEL']) {
    if (process.env[key]) out[key] = process.env[key];
  }
  return out;
}

/* --- Bản Node của api/chat.php, để test chatbot ngay trên localhost --- */
async function handleChat(req, res) {
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  try {
    const env = loadEnv();
    const apiKey = env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return send(503, { error: 'Chưa điền GEMINI_API_KEY trong file .env. Anh/chị vui lòng gọi 0833 996 888 để được tư vấn ngay.' });
    }
    const baseUrl = (env.OPENAI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/+$/, '');
    const model = env.CHAT_MODEL || 'gemini-2.5-flash-lite';

    let raw = '';
    for await (const chunk of req) raw += chunk;
    const payload = JSON.parse(raw || '{}');
    const messages = (Array.isArray(payload.messages) ? payload.messages : [])
      .filter((m) => m && m.content)
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 1000) }))
      .slice(-12);
    if (!messages.length) return send(400, { error: 'Chưa có nội dung câu hỏi.' });

    const knowledge = fs.readFileSync(path.join(__dirname, 'chatbot_data.txt'), 'utf8').trim();
    const template = fs.readFileSync(path.join(__dirname, 'src', 'api', 'system-prompt.txt'), 'utf8');
    const system = template.replace('{{KNOWLEDGE}}', knowledge);

    const upstream = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, ...messages],
        temperature: 0.6,
        max_tokens: 600,
      }),
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      console.error('[chatbot] API lỗi:', data?.error?.message || upstream.status);
      return send(502, { error: 'Trợ lý gặp sự cố kỹ thuật. Anh/chị vui lòng gọi 0833 996 888 nhé.' });
    }
    const reply = (data?.choices?.[0]?.message?.content || '').trim();
    if (!reply) return send(502, { error: 'Trợ lý chưa trả lời được câu này. Anh/chị gọi 0833 996 888 giúp em nhé.' });
    send(200, { reply });
  } catch (err) {
    console.error('[chatbot]', err);
    send(500, { error: 'Kết nối bị gián đoạn. Anh/chị vui lòng gọi 0833 996 888 nhé.' });
  }
}

http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);

  if (urlPath === '/api/chat.php' && req.method === 'POST') {
    return handleChat(req, res);
  }

  if (urlPath === '/') urlPath = '/index.html';
  let filePath = path.join(DIST, urlPath);

  // thử thêm .html nếu không có đuôi
  if (!path.extname(filePath) && fs.existsSync(filePath + '.html')) filePath += '.html';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      const nf = path.join(DIST, '404.html');
      if (fs.existsSync(nf)) {
        res.writeHead(404, { 'Content-Type': TYPES['.html'] });
        return res.end(fs.readFileSync(nf));
      }
      res.writeHead(404); return res.end('404 Not Found');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => {
  console.log(`\n  ▸ JOBO đang chạy tại:  http://localhost:${PORT}\n  ▸ Nhấn Ctrl+C để dừng.\n`);
});
