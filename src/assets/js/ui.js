/* РусРесурс — микро-взаимодействия: плавная смена страниц, «пилюля» в нижней панели */
(function () {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ползунок активной вкладки ---------- */
  const bar = document.querySelector('.tabbar');
  if (bar && !reduce) {
    const pill = document.createElement('span');
    pill.className = 'tabbar__pill';
    pill.setAttribute('aria-hidden', 'true');
    bar.appendChild(pill);

    const moveTo = (item, animate) => {
      if (!item) return;
      const br = bar.getBoundingClientRect();
      const ir = item.getBoundingClientRect();
      pill.style.transition = animate ? 'transform .42s cubic-bezier(.22,1,.36,1), width .42s cubic-bezier(.22,1,.36,1), opacity .3s' : 'none';
      pill.style.width = ir.width + 'px';
      pill.style.height = ir.height + 'px';
      pill.style.transform = 'translate(' + (ir.left - br.left - 6) + 'px,' + (ir.top - br.top - 6) + 'px)';
      pill.style.opacity = '1';
    };

    const current = bar.querySelector('[aria-current="page"]:not(.tabbar__item--cta)');
    requestAnimationFrame(() => moveTo(current, false));

    bar.querySelectorAll('.tabbar__item').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        if (item.matches('button')) return;
        if (item.getAttribute('aria-current') === 'page') {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        moveTo(item, true);
        e.preventDefault();
        const href = item.getAttribute('href');
        setTimeout(() => { window.location.href = href; }, 190);
      });
      item.addEventListener('pointerdown', () => item.classList.add('is-press'), { passive: true });
      item.addEventListener('pointerup', () => item.classList.remove('is-press'), { passive: true });
      item.addEventListener('pointercancel', () => item.classList.remove('is-press'), { passive: true });
    });
  }

  /* ---------- «проявление» фотографий при появлении ---------- */
  const imgs = Array.from(document.querySelectorAll(
    'body:not(.page-home) .svc-row__media img, body:not(.page-home) .ind-tile img, .post-card__media img, .case-card__media img, .media-split__media img'
  ));
  if (imgs.length && 'IntersectionObserver' in window && !reduce) {
    imgs.forEach((img) => img.classList.add('img-reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-shown');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    imgs.forEach((img) => io.observe(img));
  }

  /* ---------- «Кому позвонить?»: любой tel-линк открывает выбор контакта ---------- */
  const callModal = document.getElementById('call-modal');
  if (callModal) {
    let opener = null;
    const closeCall = () => {
      if (typeof callModal.close === 'function') callModal.close();
      else callModal.removeAttribute('open');
    };
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="tel:"]');
      if (!link || link.hasAttribute('data-call-direct') || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      opener = link;
      if (typeof callModal.showModal === 'function') callModal.showModal();
      else callModal.setAttribute('open', '');
      document.body.classList.add('modal-open');
      callModal.querySelector('[data-close]')?.focus({ preventScroll: true });
    });
    callModal.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeCall));
    callModal.addEventListener('click', (e) => { if (e.target === callModal) closeCall(); });
    callModal.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      opener?.focus({ preventScroll: true });
    });
    callModal.querySelectorAll('a[data-call-direct]').forEach((a) => a.addEventListener('click', () => { if (a.target !== '_blank') closeCall(); }));
  }

  /* ---------- цели Метрики и GA4 (включаются, когда в сборке указаны ID счётчиков) ---------- */
  const M = window.RR_M || {};
  window.RR_track = (goal) => {
    try { if (M.ym && window.ym) window.ym(M.ym, 'reachGoal', goal); } catch (e) { /* noop */ }
    try { if (M.ga && window.gtag) window.gtag('event', goal); } catch (e) { /* noop */ }
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href], button[data-open-order], [data-send-all]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (a.matches('[data-send-all]')) window.RR_track('order_send_all');
    else if (a.dataset.sendKind) window.RR_track('order_send_' + a.dataset.sendKind);
    else if (href.startsWith('tel:')) window.RR_track(a.hasAttribute('data-call-direct') ? 'call_click' : 'call_open');
    else if (/wa\.me|whatsapp/.test(href)) window.RR_track('whatsapp_click');
    else if (/t\.me\//.test(href)) window.RR_track('telegram_click');
    else if (a.matches('button[data-open-order]')) window.RR_track('order_open');
  }, true);
})();
