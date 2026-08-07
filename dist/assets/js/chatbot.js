/* JOBO Chatbot — giao diện trò chuyện với trợ lý AI */
(function () {
  'use strict';

  var fab = document.querySelector('.chat-fab');
  var panel = document.querySelector('.chat-panel');
  if (!fab || !panel) return;

  var body = panel.querySelector('[data-chat-body]');
  var form = panel.querySelector('[data-chat-form]');
  var input = panel.querySelector('[data-chat-text]');
  var chips = panel.querySelector('[data-chat-chips]');
  var closeBtn = panel.querySelector('[data-chat-close]');

  var STORE_KEY = 'jobo-chat-history';
  var GREETING = 'Dạ em chào anh/chị! Em là trợ lý của JOBO – Việc Tìm Người. Anh/chị đang quan tâm việc làm tại Khu Công Nghiệp phải không ạ? Em hỗ trợ ngay.';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var history = [];   // [{role, content}] gửi lên máy chủ
  var busy = false;

  /* ---------- lưu / đọc lịch sử trong phiên ---------- */
  function save() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(history)); } catch (e) {}
  }
  function load() {
    try {
      var raw = sessionStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) history = parsed;
    } catch (e) { history = []; }
  }

  /* ---------- dựng bong bóng tin nhắn ---------- */
  function bubble(role, text) {
    var row = document.createElement('div');
    row.className = 'chat-msg chat-msg--' + role;

    if (role === 'bot') {
      var avatar = document.createElement('span');
      avatar.className = 'chat-msg__avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
      row.appendChild(avatar);
    }

    var text_ = document.createElement('div');
    text_.className = 'chat-msg__text';
    text_.textContent = text || '';
    row.appendChild(text_);

    body.appendChild(row);
    scrollDown();
    return text_;
  }

  function scrollDown() {
    body.scrollTop = body.scrollHeight;
  }

  /* ---------- hiệu ứng "đang gõ" ---------- */
  function showTyping() {
    var row = document.createElement('div');
    row.className = 'chat-msg chat-msg--bot chat-msg--typing';
    row.innerHTML =
      '<span class="chat-msg__avatar" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>' +
      '<div class="chat-msg__text"><span class="chat-dots"><i></i><i></i><i></i></span></div>';
    body.appendChild(row);
    scrollDown();
    return row;
  }

  /* ---------- hiện chữ dần cho tự nhiên ---------- */
  function reveal(node, text) {
    if (reduceMotion || text.length > 700) {
      node.textContent = text;
      scrollDown();
      return;
    }
    var i = 0;
    var step = Math.max(1, Math.round(text.length / 180));
    (function tick() {
      i += step;
      node.textContent = text.slice(0, i);
      scrollDown();
      if (i < text.length) setTimeout(tick, 16);
    })();
  }

  /* ---------- gửi câu hỏi ---------- */
  function send(question) {
    if (busy) return;
    question = (question || '').trim();
    if (!question) return;

    busy = true;
    if (chips) chips.hidden = true;
    bubble('user', question);
    history.push({ role: 'user', content: question });
    save();

    input.value = '';
    autoGrow();
    var typing = showTyping();

    fetch('/api/chat.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-12) })
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data && data.error ? data.error : 'Lỗi kết nối');
          return data;
        });
      })
      .then(function (data) {
        typing.remove();
        var reply = (data && data.reply) || '';
        var node = bubble('bot', '');
        reveal(node, reply);
        history.push({ role: 'assistant', content: reply });
        save();
      })
      .catch(function (err) {
        typing.remove();
        var node = bubble('bot', '');
        node.classList.add('is-error');
        node.textContent = err.message || 'Kết nối bị gián đoạn. Anh/chị vui lòng gọi 0833 996 888 để được tư vấn ngay nhé.';
      })
      .finally(function () {
        busy = false;
        input.focus();
      });
  }

  /* ---------- mở / đóng ---------- */
  function open() {
    panel.hidden = false;
    // ép trình duyệt vẽ xong rồi mới chạy hiệu ứng
    requestAnimationFrame(function () { panel.classList.add('is-open'); });
    fab.classList.add('is-open');
    fab.setAttribute('aria-expanded', 'true');
    fab.setAttribute('aria-label', 'Đóng trợ lý tư vấn JOBO');

    if (!body.children.length) {
      if (history.length) {
        history.forEach(function (m) {
          bubble(m.role === 'assistant' ? 'bot' : 'user', m.content);
        });
        if (chips) chips.hidden = true;
      } else {
        bubble('bot', GREETING);
      }
    }
    setTimeout(function () { input.focus(); }, 260);
  }

  function close() {
    panel.classList.remove('is-open');
    fab.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-label', 'Mở trợ lý tư vấn JOBO');
    var done = function () { panel.hidden = true; };
    reduceMotion ? done() : setTimeout(done, 220);
    fab.focus();
  }

  /* ---------- ô nhập tự giãn ---------- */
  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 110) + 'px';
  }

  /* ---------- sự kiện ---------- */
  fab.addEventListener('click', function () {
    panel.hidden ? open() : close();
  });
  if (closeBtn) closeBtn.addEventListener('click', close);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) close();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    send(input.value);
  });

  input.addEventListener('input', autoGrow);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input.value);
    }
  });

  if (chips) {
    chips.addEventListener('click', function (e) {
      var chip = e.target.closest('.chat-chip');
      if (chip) send(chip.textContent);
    });
  }

  load();
})();
