<?php
/**
 * JOBO Chatbot — cầu nối giữa trình duyệt và Gemini API.
 * API key nằm trong file .env trên server, KHÔNG bao giờ gửi xuống trình duyệt.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const MAX_MESSAGES     = 12;    // số lượt hội thoại gửi lên (tiết kiệm chi phí)
const MAX_CHARS        = 1000;  // độ dài tối đa 1 tin nhắn
const RATE_LIMIT_MAX   = 15;    // số tin tối đa
const RATE_LIMIT_WINDOW = 60;   // trong bao nhiêu giây

/** Trả lời lỗi kèm thông báo thân thiện bằng tiếng Việt rồi dừng. */
function fail(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fail(405, 'Phương thức không được hỗ trợ.');
}

$root = dirname(__DIR__);

/** Đọc file .env thành mảng key => value. */
function load_env(string $path): array
{
    $vars = [];
    if (!is_readable($path)) {
        return $vars;
    }
    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }
        $pos = strpos($line, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($line, 0, $pos));
        $value = trim(substr($line, $pos + 1));
        $vars[$key] = trim($value, "\"'");
    }
    return $vars;
}

$env     = load_env($root . '/.env');
$apiKey  = $env['GEMINI_API_KEY'] ?? '';
$baseUrl = rtrim($env['OPENAI_BASE_URL'] ?? 'https://generativelanguage.googleapis.com/v1beta/openai', '/');
$model   = $env['CHAT_MODEL'] ?? 'gemini-2.5-flash-lite';

if ($apiKey === '') {
    fail(503, 'Trợ lý chưa được cấu hình. Vui lòng gọi hotline 0833 996 888 để được tư vấn ngay.');
}

// ---------- Giới hạn tần suất (chống spam đốt quota) ----------
$ip        = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$stampFile = sys_get_temp_dir() . '/jobo_chat_' . md5($ip) . '.json';
$now       = time();
$hits      = [];

if (is_readable($stampFile)) {
    $decoded = json_decode((string) file_get_contents($stampFile), true);
    if (is_array($decoded)) {
        $hits = array_filter($decoded, static fn($t) => is_int($t) && $t > $now - RATE_LIMIT_WINDOW);
    }
}
if (count($hits) >= RATE_LIMIT_MAX) {
    fail(429, 'Bạn đang gửi hơi nhanh. Vui lòng chờ một chút, hoặc gọi ngay 0833 996 888 để được tư vấn trực tiếp.');
}
$hits[] = $now;
@file_put_contents($stampFile, json_encode(array_values($hits)), LOCK_EX);

// ---------- Đọc và kiểm tra dữ liệu gửi lên ----------
$payload = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($payload) || !isset($payload['messages']) || !is_array($payload['messages'])) {
    fail(400, 'Dữ liệu gửi lên không hợp lệ.');
}

$messages = [];
foreach ($payload['messages'] as $item) {
    if (!is_array($item) || !isset($item['role'], $item['content'])) {
        continue;
    }
    $role = $item['role'] === 'assistant' ? 'assistant' : 'user';
    $content = trim((string) $item['content']);
    if ($content === '') {
        continue;
    }
    $messages[] = ['role' => $role, 'content' => mb_substr($content, 0, MAX_CHARS)];
}
if ($messages === []) {
    fail(400, 'Chưa có nội dung câu hỏi.');
}
$messages = array_slice($messages, -MAX_MESSAGES);

// ---------- Xây dựng chỉ dẫn cho trợ lý ----------
$knowledge = is_readable($root . '/chatbot_data.txt')
    ? trim((string) file_get_contents($root . '/chatbot_data.txt'))
    : '';

$promptFile = __DIR__ . '/system-prompt.txt';
$template = is_readable($promptFile)
    ? (string) file_get_contents($promptFile)
    : "Bạn là trợ lý tư vấn của JOBO. Chỉ trả lời bằng tiếng Việt, ngắn gọn, dựa trên thông tin sau:\n{{KNOWLEDGE}}";
$systemPrompt = str_replace('{{KNOWLEDGE}}', $knowledge, $template);

$body = [
    'model' => $model,
    'messages' => array_merge([['role' => 'system', 'content' => $systemPrompt]], $messages),
    'temperature' => 0.6,
    'max_tokens' => 600,
];

// ---------- Gọi API ----------
$ch = curl_init($baseUrl . '/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 45,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_HTTPHEADER     => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey,
    ],
    CURLOPT_POSTFIELDS     => json_encode($body, JSON_UNESCAPED_UNICODE),
]);
$response = curl_exec($ch);
$status   = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr  = curl_error($ch);
curl_close($ch);

if ($response === false || $curlErr !== '') {
    error_log('[JOBO chatbot] curl: ' . $curlErr);
    fail(502, 'Trợ lý đang bận. Anh/chị vui lòng gọi 0833 996 888 để được tư vấn ngay nhé.');
}

$data = json_decode((string) $response, true);

if ($status !== 200) {
    $detail = $data['error']['message'] ?? ('HTTP ' . $status);
    error_log('[JOBO chatbot] API error: ' . $detail);
    if ($status === 429) {
        fail(429, 'Trợ lý đang quá tải. Anh/chị vui lòng gọi 0833 996 888 để được hỗ trợ ngay.');
    }
    fail(502, 'Trợ lý gặp sự cố kỹ thuật. Anh/chị vui lòng gọi 0833 996 888 để được tư vấn trực tiếp.');
}

$reply = trim((string) ($data['choices'][0]['message']['content'] ?? ''));
if ($reply === '') {
    fail(502, 'Trợ lý chưa trả lời được câu này. Anh/chị gọi 0833 996 888 để được tư vấn chi tiết nhé.');
}

echo json_encode(['reply' => $reply], JSON_UNESCAPED_UNICODE);
