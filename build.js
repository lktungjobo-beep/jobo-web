/* ============================================================
   JOBO static site builder — Node.js, zero dependencies
   Chạy: npm run build  →  xuất ra thư mục /dist
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const read = (p) => fs.readFileSync(p, 'utf8');
const site = JSON.parse(read(path.join(SRC, 'data', 'site.json')));
const jobs = JSON.parse(read(path.join(SRC, 'data', 'jobs.json')));

const layout = read(path.join(SRC, 'partials', 'layout.html'));
const header = read(path.join(SRC, 'partials', 'header.html'));
const footer = read(path.join(SRC, 'partials', 'footer.html'));
const chatbot = read(path.join(SRC, 'partials', 'chatbot.html'));
const jobTpl = read(path.join(SRC, 'partials', 'job-detail.html'));

/* ---------- helpers ---------- */
function fillSite(str) {
  return str.replace(/\{\{(\w+)\}\}/g, (m, key) =>
    Object.prototype.hasOwnProperty.call(site, key) ? String(site[key]) : m
  );
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => String(s).replace(/"/g, '&quot;');
const initial = (company) => (company.trim()[0] || 'J').toUpperCase();

const iconPin = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';
const iconPay = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>';
const iconCheck = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

/* ---------- components ---------- */
function partnersHtml() {
  return site.partners.map((p) => `<span class="partner-chip">${esc(p)}</span>`).join('\n');
}

function heroJobsHtml() {
  return jobs.filter((j) => j.featured).slice(0, 3).map((j) => `
      <a href="/viec-lam/${j.slug}.html" class="mini-job">
        <span class="mini-job__logo">${initial(j.company)}</span>
        <span class="mini-job__info">
          <b>${esc(j.title)}</b>
          <span>${esc(j.company)} · ${esc(j.region)}</span>
        </span>
        <span class="mini-job__pay">${esc(j.salary)}</span>
      </a>`).join('\n');
}

function jobCard(j) {
  const hot = j.hot ? '<span class="badge-hot">🔥 Tuyển gấp</span>' : '';
  return `
      <a href="/viec-lam/${j.slug}.html" class="job-card" data-region="${attr(j.region)}">
        <div class="job-card__top">
          <span class="job-card__logo">${initial(j.company)}</span>
          <span class="job-card__title">
            <h3>${esc(j.title)}</h3>
            <span class="job-card__company">${esc(j.company)}</span>
          </span>
        </div>
        <ul class="job-card__meta">
          <li>${iconPin}<span>${esc(j.location)}</span></li>
          <li>${iconPay}<span class="job-card__salary">${esc(j.salary)}</span></li>
        </ul>
        <div class="job-card__foot">
          <span class="tag">${esc(j.category)}</span>
          ${hot || '<span class="btn-ghost" style="font-weight:700;font-size:14px">Xem chi tiết →</span>'}
        </div>
      </a>`;
}

function jobsListHtml() {
  return jobs.map(jobCard).join('\n');
}

function featuredJobsHtml() {
  return jobs.filter((j) => j.featured).slice(0, 3).map(jobCard).join('\n');
}

function jobsFiltersHtml() {
  const regions = [...new Set(jobs.map((j) => j.region))];
  const all = '<button class="filter-btn is-active" data-filter="all">Tất cả</button>';
  return all + regions.map((r) => `<button class="filter-btn" data-filter="${attr(r)}">${esc(r)}</button>`).join('');
}

/* ---------- page assembly ---------- */
function renderPage({ title, description, page, path: urlPath, content }) {
  let body = content
    .replace(/\{\{PARTNERS\}\}/g, partnersHtml())
    .replace(/\{\{HERO_JOBS\}\}/g, heroJobsHtml())
    .replace(/\{\{FEATURED_JOBS\}\}/g, featuredJobsHtml())
    .replace(/\{\{JOBS_LIST\}\}/g, jobsListHtml())
    .replace(/\{\{JOBS_FILTERS\}\}/g, jobsFiltersHtml());
  body = fillSite(body);

  const jsonld = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.legalName,
    alternateName: site.name,
    url: site.baseUrl,
    telephone: site.phone,
    address: { '@type': 'PostalAddress', streetAddress: site.address, addressCountry: 'VN' },
    sameAs: [site.facebook],
  });

  let html = layout
    .replace('{{header}}', header)
    .replace('{{footer}}', footer)
    .replace('{{chatbot}}', chatbot)
    .replace('{{content}}', body)
    .replace(/\{\{title\}\}/g, esc(title))
    .replace(/\{\{description\}\}/g, attr(description))
    .replace(/\{\{page\}\}/g, page)
    .replace(/\{\{path\}\}/g, urlPath)
    .replace(/\{\{jsonld\}\}/g, jsonld);
  return fillSite(html);
}

/* ---------- job detail pages ---------- */
function renderJob(j) {
  const benefits = j.benefits.map((b) => `<li>${iconCheck}<span>${esc(b)}</span></li>`).join('\n');
  const reqs = j.requirements.map((r) => `<li>${iconCheck}<span>${esc(r)}</span></li>`).join('\n');
  let content = jobTpl;
  if (!j.image) content = content.replace(/\s*<div class="job-banner">[\s\S]*?<\/div>/, '');
  content = content
    .replace(/\{\{JOB_IMAGE\}\}/g, j.image || '')
    .replace(/\{\{JOB_TITLE\}\}/g, esc(j.title))
    .replace(/\{\{JOB_COMPANY\}\}/g, esc(j.company))
    .replace(/\{\{JOB_INITIAL\}\}/g, initial(j.company))
    .replace(/\{\{JOB_LOCATION\}\}/g, esc(j.location))
    .replace(/\{\{JOB_SALARY\}\}/g, esc(j.salary))
    .replace(/\{\{JOB_CATEGORY\}\}/g, esc(j.category))
    .replace(/\{\{JOB_SUMMARY\}\}/g, esc(j.summary))
    .replace(/\{\{JOB_BENEFITS\}\}/g, benefits)
    .replace(/\{\{JOB_REQUIREMENTS\}\}/g, reqs);

  return renderPage({
    title: `${j.title} — ${j.company} | JOBO`,
    description: j.summary,
    page: 'jobs',
    path: `/viec-lam/${j.slug}.html`,
    content,
  });
}

/* ---------- pages manifest ---------- */
const pages = [
  { file: 'index.html', out: 'index.html', page: 'home', path: '/',
    title: 'JOBO — Việc Tìm Người | Cung ứng & tuyển dụng lao động phổ thông KCN',
    description: 'JOBO tuyển dụng và cung ứng lao động phổ thông cho các nhà máy tại Khu Công Nghiệp. Việc làm ổn định, minh bạch, hỗ trợ hồ sơ nhanh. Hotline 0833 996 888.' },
  { file: 'gioi-thieu.html', out: 'gioi-thieu.html', page: 'about', path: '/gioi-thieu.html',
    title: 'Giới thiệu JOBO — Cầu nối lao động & nhà máy KCN',
    description: 'JOBO là đơn vị chuyên tuyển dụng, cung ứng lao động phổ thông cho nhà máy KCN với nguyên tắc Minh bạch – Thực tế – Lâu dài.' },
  { file: 'dich-vu.html', out: 'dich-vu.html', page: 'services', path: '/dich-vu.html',
    title: 'Dịch vụ JOBO — Cung ứng nhân lực & tuyển dụng lao động',
    description: 'Cung ứng nhân lực cho nhà máy, tuyển dụng lao động phổ thông và marketing tuyển dụng chuyên nghiệp cùng JOBO.' },
  { file: 'viec-lam.html', out: 'viec-lam.html', page: 'jobs', path: '/viec-lam.html',
    title: 'Việc làm đang tuyển tại KCN | JOBO',
    description: 'Danh sách việc làm phổ thông đang tuyển tại Luxshare ICT, Goertek, FuWing… ở Nghệ An, Bắc Ninh, Bắc Giang. Thu nhập hấp dẫn, hỗ trợ hồ sơ.' },
  { file: 'lien-he.html', out: 'lien-he.html', page: 'contact', path: '/lien-he.html',
    title: 'Liên hệ JOBO — Tư vấn việc làm & tuyển dụng miễn phí',
    description: 'Liên hệ JOBO qua hotline 0833 996 888 hoặc gửi form để được tư vấn việc làm, tuyển dụng lao động miễn phí.' },
];

/* ---------- run ---------- */
function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  fs.mkdirSync(path.join(DIST, 'viec-lam'), { recursive: true });

  // assets
  fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });

  // chatbot: cầu nối PHP + dữ liệu kiến thức + cấu hình
  fs.cpSync(path.join(SRC, 'api'), path.join(DIST, 'api'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'chatbot_data.txt'), path.join(DIST, 'chatbot_data.txt'));
  if (fs.existsSync(path.join(ROOT, '.env'))) {
    fs.copyFileSync(path.join(ROOT, '.env'), path.join(DIST, '.env'));
  }

  const urls = [];

  // static pages
  pages.forEach((p) => {
    const content = read(path.join(SRC, 'pages', p.file));
    const html = renderPage({ title: p.title, description: p.description, page: p.page, path: p.path, content });
    fs.writeFileSync(path.join(DIST, p.out), html);
    urls.push(site.baseUrl + p.path);
  });

  // job pages
  jobs.forEach((j) => {
    const html = renderJob(j);
    fs.writeFileSync(path.join(DIST, 'viec-lam', j.slug + '.html'), html);
    urls.push(`${site.baseUrl}/viec-lam/${j.slug}.html`);
  });

  // sitemap + robots
  const today = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>\n`;
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);
  fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.baseUrl}/sitemap.xml\n`);

  // .htaccess (Hostinger / Apache): gzip, cache, custom 404
  const htaccess = `# JOBO — Hostinger/Apache config
Options -Indexes
ErrorDocument 404 /404.html

# ===== BẢO MẬT: chặn truy cập file cấu hình chứa API key =====
<FilesMatch "^\\.env|^\\.env\\.example$">
  Require all denied
</FilesMatch>
<Files ".env">
  Require all denied
</Files>
# Apache 2.2 (dự phòng)
<IfModule !mod_authz_core.c>
  <Files ".env">
    Order allow,deny
    Deny from all
  </Files>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
</IfModule>
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
  ExpiresByType image/svg+xml "access plus 1 month"
  ExpiresByType image/png "access plus 1 month"
  ExpiresByType image/jpeg "access plus 1 month"
  ExpiresByType text/html "access plus 1 hour"
</IfModule>
`;
  fs.writeFileSync(path.join(DIST, '.htaccess'), htaccess);

  // simple 404
  const notFound = renderPage({
    title: 'Không tìm thấy trang | JOBO',
    description: 'Trang bạn tìm không tồn tại.',
    page: '', path: '/404.html',
    content: `<section class="section" style="text-align:center;padding:96px 0">
      <div class="container">
        <div class="eyebrow" style="margin-bottom:16px">Lỗi 404</div>
        <h1 style="font-size:clamp(28px,5vw,44px);margin-bottom:12px">Không tìm thấy trang</h1>
        <p style="color:var(--text-muted);font-size:18px;max-width:480px;margin:0 auto 28px">Trang bạn tìm có thể đã được di chuyển hoặc không còn tồn tại.</p>
        <a href="/index.html" class="btn btn-primary">Về trang chủ</a>
      </div>
    </section>`,
  });
  fs.writeFileSync(path.join(DIST, '404.html'), notFound);

  console.log(`✓ Build xong: ${pages.length} trang + ${jobs.length} tin việc làm → /dist`);
  console.log(`  Sitemap: ${urls.length} URL`);
}

build();
