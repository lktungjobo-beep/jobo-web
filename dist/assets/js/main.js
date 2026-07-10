// JOBO — interactions
(function () {
  'use strict';

  // Theme (light/dark) toggle
  var themeBtn = document.querySelector('.theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('jobo-theme', next); } catch (e) {}
    });
  }

  // Mobile nav toggle
  var toggle = document.querySelector('.nav__toggle');
  var links = document.querySelector('.nav__links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('.nav-link')) links.classList.remove('open');
    });
  }

  // Job filter (Việc làm page)
  var filters = document.querySelectorAll('.filter-btn');
  var cards = document.querySelectorAll('[data-region]');
  if (filters.length && cards.length) {
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var region = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        var shown = 0;
        cards.forEach(function (card) {
          var match = region === 'all' || card.getAttribute('data-region') === region;
          card.classList.toggle('hidden', !match);
          if (match) shown++;
        });
        var empty = document.querySelector('.jobs-empty');
        if (empty) empty.classList.toggle('hidden', shown !== 0);
      });
    });
  }

  // Contact / apply form via Web3Forms
  var forms = document.querySelectorAll('form[data-web3form]');
  forms.forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status');
      var submitBtn = form.querySelector('button[type="submit"]');
      var key = form.querySelector('input[name="access_key"]');

      // Guard: chưa cấu hình Web3Forms key
      if (!key || key.value.indexOf('YOUR_WEB3FORMS') === 0) {
        if (status) {
          status.className = 'form-status err';
          status.textContent = 'Form chưa được kích hoạt. Vui lòng gọi hotline 0833 996 888 để được hỗ trợ ngay.';
        }
        return;
      }

      var originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Đang gửi...'; }
      if (status) { status.className = 'form-status'; status.textContent = ''; }

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.success) {
            if (status) {
              status.className = 'form-status ok';
              status.textContent = 'Cảm ơn bạn! JOBO đã nhận thông tin và sẽ liên hệ trong thời gian sớm nhất.';
            }
            form.reset();
          } else {
            throw new Error(data.message || 'error');
          }
        })
        .catch(function () {
          if (status) {
            status.className = 'form-status err';
            status.textContent = 'Gửi chưa thành công. Vui lòng gọi hotline 0833 996 888 để được hỗ trợ trực tiếp.';
          }
        })
        .finally(function () {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
        });
    });
  });

  // Footer year
  var yr = document.querySelector('[data-year]');
  if (yr) yr.textContent = new Date().getFullYear();
})();
