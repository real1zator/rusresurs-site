/* РусРесурс — интерфейс */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header ---------- */
  const head = $('[data-site-head]');
  const persistentOrder = $('.persistent-order');
  let lastStuck = false;
  const onScroll = () => {
    if (head) {
      const stuck = window.scrollY > 12;
      if (stuck !== lastStuck) {
        head.classList.toggle('is-stuck', stuck);
        lastStuck = stuck;
      }
    }
    if (persistentOrder) {
      persistentOrder.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.72);
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile nav (нижняя панель, шторка отключена) ---------- */
  const burger = $('[data-burger]');
  const backdrop = document.createElement('div');
  backdrop.className = 'nav-backdrop';
  backdrop.hidden = true;
  if (burger) {
    document.body.appendChild(backdrop);
    let navOpen = false;
    const nav = $('[data-nav]');
    const setNav = (open) => {
      navOpen = open;
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      backdrop.hidden = !open;
      if (open && nav) {
        const first = nav.querySelector('.nav__link');
        if (first) setTimeout(() => first.focus({ preventScroll: true }), 120);
      }
    };
    burger.addEventListener('click', () => setNav(!navOpen));
    backdrop.addEventListener('click', () => setNav(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navOpen) setNav(false);
    });
  }

  /* ---------- dropdowns ---------- */
  $$('[data-nav-toggle]').forEach((btn) => {
    const group = btn.closest('[data-nav-group]');
    btn.addEventListener('click', () => {
      const open = !group.classList.contains('is-open');
      $$('[data-nav-group]').forEach((g) => {
        g.classList.remove('is-open');
        const b = g.querySelector('[data-nav-toggle]');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      group.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-nav-group]')) {
      $$('[data-nav-group]').forEach((g) => {
        g.classList.remove('is-open');
        const b = g.querySelector('[data-nav-toggle]');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
  });

  /* ---------- active nav ---------- */
  const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const tabOf = {
    'services.html': 'services.html',
    'outsourcing.html': 'services.html',
    'outstaffing.html': 'services.html',
    'personnel.html': 'services.html',
    'industries.html': 'services.html',
    'prices.html': 'prices.html',
    'vacancies.html': 'vacancies.html',
    'contacts.html': 'contacts.html',
    'index.html': 'index.html',
  };
  const activeTab = tabOf[current] || (current.indexOf('blog-') === 0 ? '' : '');
  $$('[data-page]').forEach((a) => {
    if (a.dataset.page.toLowerCase() === current) a.setAttribute('aria-current', 'page');
  });
  if (activeTab) {
    const tab = $('.tabbar [data-page="' + activeTab + '"]');
    if (tab) tab.setAttribute('aria-current', 'page');
  }
  if (current.indexOf('blog-') === 0) {
    const blog = $('[data-page="blog.html"]');
    if (blog) blog.setAttribute('aria-current', 'page');
  }

  /* ---------- reveal ---------- */
  const revealItems = $$('[data-reveal]');
  const waveGrids = $$('.prof-grid, .post-grid, .case-grid, .card-grid');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach((el) => io.observe(el));
    waveGrids.forEach((el) => io.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-in'));
    waveGrids.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- counters ---------- */
  const numberFormat = new Intl.NumberFormat('ru-RU');
  const fmt = (n) => numberFormat.format(n).replace(/\u00A0/g, ' ');
  const counters = $$('[data-count]');
  if (counters.length) {
    const DAY = 864e5;
    // «живой» счётчик растёт в течение рабочего дня (07:00–21:00) и одинаков для всех посетителей
    const targetOf = (el) => {
      const base = Number(el.dataset.count);
      const rate = Number(el.dataset.liveRate);
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(el.dataset.liveFrom || '');
      if (!rate || !m) return base;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const days = Math.max(0, Math.round((today - new Date(+m[1], m[2] - 1, +m[3])) / DAY));
      const part = Math.max(0, Math.min(1, ((now - today) / 36e5 - 7) / 14));
      return base + Math.floor(rate * (days + part));
    };
    const paint = (el, n) => {
      el.textContent = (el.dataset.prefix || '') + fmt(n) + (el.dataset.suffix || '');
      el.rrShown = n;
    };
    const watch = (el) => {
      if (!el.dataset.liveRate) return;
      setInterval(() => {
        const n = targetOf(el);
        if (n === el.rrShown) return;
        paint(el, n);
        if (reduced) return;
        el.classList.remove('is-tick');
        void el.offsetWidth;
        el.classList.add('is-tick');
      }, 5000);
    };
    const run = (el) => {
      const target = targetOf(el);
      if (reduced) { paint(el, target); watch(el); return; }
      const dur = 1600;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.max(0, Math.min(1, (now - start) / dur));
        paint(el, Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) requestAnimationFrame(tick);
        else watch(el);
      };
      paint(el, 0);
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const co = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            run(entry.target);
            co.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      counters.forEach((el) => co.observe(el));
    } else {
      counters.forEach(run);
    }
  }

  /* ---------- slider ---------- */
  $$('[data-slider]').forEach((slider) => {
    const track = $('[data-track]', slider);
    const prev = $('[data-prev]', slider);
    const next = $('[data-next]', slider);
    if (!track || !prev || !next) return;
    const step = () => {
      const card = track.querySelector('.rev-card');
      if (!card) return 320;
      const gap = parseFloat(getComputedStyle(track).columnGap || '16') || 16;
      return card.getBoundingClientRect().width + gap;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduced ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduced ? 'auto' : 'smooth' }));
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        update();
        observer.disconnect();
      });
      observer.observe(slider);
    } else {
      update();
    }
  });

  /* ---------- filters ---------- */
  $$('[data-filter-scope]').forEach((scope) => {
    const chips = $$('[data-filter]', scope);
    const items = $$('[data-item]', scope);
    const input = $('[data-search-input]', scope);
    const empty = $('[data-empty]', scope);
    let active = 'all';
    const apply = () => {
      const q = (input ? input.value : '').trim().toLowerCase();
      let visible = 0;
      items.forEach((item) => {
        const cat = item.dataset.cat || item.dataset.type || '';
        const okCat = active === 'all' || cat === active;
        const okSearch = !q || (item.dataset.search || item.textContent.toLowerCase()).indexOf(q) !== -1;
        const show = okCat && okSearch;
        item.hidden = !show;
        if (show) visible++;
      });
      if (empty) empty.classList.toggle('is-visible', visible === 0);
    };
    chips.forEach((chip) => chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.toggle('is-active', c === chip));
      active = chip.dataset.filter;
      apply();
    }));
    if (input) input.addEventListener('input', apply);
    apply();
  });

  /* ---------- accordions ---------- */
  const accs = $$('.acc');
  accs.forEach((acc) => {
    acc.addEventListener('toggle', () => {
      if (acc.open && !reduced) {
        // закрываем соседние только внутри одной группы вопросов
      }
    });
  });

  /* ---------- modal + forms ---------- */
  const modal = $('#order-modal');
  const form = modal && $('form[data-form="order"]', modal);
  const success = modal && $('[data-success]', modal);
  const titleEl = modal && $('[data-modal-title]', modal);
  const kickerEl = modal && $('[data-modal-kicker]', modal);
  const leadEl = modal && $('[data-modal-lead]', modal);
  const lastFocus = { el: null };

  const fieldWraps = modal ? $$('[data-field]', modal) : [];
  const setFieldVisible = (name, visible) => {
    fieldWraps.forEach((w) => { if (w.dataset.field === name) w.hidden = !visible; });
  };

  function openOrder(opts) {
    if (!modal) return;
    opts = opts || {};
    lastFocus.el = opts.trigger || document.activeElement;
    if (form) {
      form.hidden = false;
      form.reset();
      form.dataset.mode = opts.mode || 'order';
      $$('.field', form).forEach((f) => f.classList.remove('has-error'));
    }
    if (success) {
      success.hidden = true;
      $('[data-draft-text]', success).value = '';
      $('[data-draft-note]', success).textContent = '';
    }
    const banner = $('[data-order-summary]', modal);
    if (banner) banner.remove();

    if (opts.mode === 'vacancy') {
      if (titleEl) titleEl.textContent = 'Отклик на вакансию';
      if (kickerEl) kickerEl.textContent = 'Работа в «РусРесурс»';
      if (leadEl) leadEl.textContent = 'Оставьте контакт и пару слов о себе — отклик уйдёт менеджеру по персоналу.';
      setFieldVisible('company', false);
      setFieldVisible('profession', false);
      setFieldVisible('people', false);
      const summary = document.createElement('p');
      summary.className = 'note';
      summary.dataset.orderSummary = '';
      summary.textContent = 'Вакансия: ' + (opts.vacancy || '') + (opts.salary ? ' · ' + opts.salary + ' ₽ за смену' : '');
      const fields = $('.form', modal);
      if (fields) fields.parentNode.insertBefore(summary, fields);
      if (form) {
        const comment = form.elements.comment;
        if (comment) comment.value = '';
      }
    } else {
      if (titleEl) titleEl.textContent = opts.title || 'Запросить персонал';
      if (kickerEl) kickerEl.textContent = 'Заявка на персонал';
      if (leadEl) leadEl.textContent = 'Укажите профессию, численность и график — заявка уйдёт менеджеру.';
      setFieldVisible('company', true);
      setFieldVisible('profession', true);
      setFieldVisible('people', true);
      if (form) {
        if (opts.profession) {
          const sel = form.elements.profession;
          if (sel) {
            const opt = Array.from(sel.options).find((o) => o.value === opts.profession);
            if (opt) sel.value = opts.profession;
          }
        }
        if (opts.people) form.elements.people.value = opts.people;
        if (opts.comment) form.elements.comment.value = opts.comment;
      }
    }

    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    document.body.classList.add('modal-open');
    $('[data-close]', modal)?.focus({ preventScroll: true });
  }

  function closeOrder() {
    if (!modal) return;
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
    document.body.classList.remove('modal-open');
    if (lastFocus.el && lastFocus.el.focus) lastFocus.el.focus({ preventScroll: true });
  }

  window.RR = { openOrder: openOrder, closeOrder: closeOrder };

  if (modal) {
    $$('[data-close]', modal).forEach((btn) => btn.addEventListener('click', closeOrder));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeOrder();
    });
    modal.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      lastFocus.el?.focus({ preventScroll: true });
    });
    modal.addEventListener('cancel', () => document.body.classList.remove('modal-open'));
  }

  $$('[data-order]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (window.RR.crewAdd && window.RR.crewAdd(btn.dataset.profession || '')) return;
      openOrder({ profession: btn.dataset.profession || '' });
    });
  });
  $$('[data-vacancy]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openOrder({ mode: 'vacancy', vacancy: btn.dataset.vacancy, salary: btn.dataset.salary });
    });
  });
  $$('[data-open-order]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openOrder({ trigger: btn, title: btn.dataset.title || '', comment: btn.dataset.comment || '' });
    });
  });

  /* phone mask */
  const maskPhone = (value) => {
    let d = value.replace(/\D/g, '');
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (!d.startsWith('7')) d = '7' + d;
    if (d.length > 11 && /^7[78]/.test(d)) d = '7' + d.slice(2);
    d = d.slice(0, 11);
    let out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 5) out += ') ' + d.slice(4, 7);
    if (d.length >= 8) out += '-' + d.slice(7, 9);
    if (d.length >= 10) out += '-' + d.slice(9, 11);
    return out;
  };
  $$('input[type="tel"]').forEach((input) => {
    input.addEventListener('input', () => {
      input.value = maskPhone(input.value);
    });
    input.addEventListener('focus', () => {
      if (!input.value) input.value = '+7 (';
    });
  });

  /* validation + submit */
  const setError = (field, on) => {
    const wrap = field.closest('.field');
    if (wrap) wrap.classList.toggle('has-error', on);
  };

  const channels = document.body.dataset;
  const deliver = async (successEl, text, subject) => {
    const mark = successEl.querySelector('[data-success-mark]');
    const info = successEl.querySelector('[data-success-text]');
    const links = successEl.querySelector('[data-send-channels]');
    const body = encodeURIComponent(text);
    const targets = Array.from(successEl.querySelectorAll('[data-send-kind]'));
    const all = successEl.querySelector('[data-send-all]');
    const refreshAll = () => {
      const left = targets.filter((t) => !t.classList.contains('is-sent')).length;
      if (all) {
        all.disabled = !left;
        all.textContent = left === targets.length ? 'Отправить всем' : left ? 'Отправить дальше · осталось ' + left : 'Отправлено всем';
      }
    };
    targets.forEach((t) => {
      t.classList.remove('is-sent');
      t.href = t.dataset.sendKind === 'wa'
        ? 'https://wa.me/' + t.dataset.to + '?text=' + body
        : 'https://t.me/' + t.dataset.to;
      t.onclick = () => {
        t.classList.add('is-sent');
        refreshAll();
        if (t.dataset.sendKind === 'tg' && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
        const hint = successEl.querySelector('[data-draft-note]');
        if (hint && t.dataset.sendKind === 'tg') hint.textContent = 'Текст заявки скопирован — вставьте его в чат Telegram.';
      };
    });
    if (all) all.onclick = () => {
      const next = targets.find((t) => !t.classList.contains('is-sent'));
      if (next) next.click();
    };
    refreshAll();
    window.RR_track?.('order_submit');
    if (mark) mark.textContent = 'Заявка собрана';
    if (info) info.textContent = 'Отправьте заявку менеджерам — текст уже подставлен. Нажмите «Отправить всем» или выберите получателя.';
    if (links) links.hidden = false;
    if (!channels.endpoint) return;
    try {
      const res = await fetch(channels.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ subject: subject, message: text, page: location.href }),
      });
      if (!res.ok) throw new Error(String(res.status));
      if (mark) mark.textContent = 'Заявка отправлена';
      if (info) info.textContent = 'Менеджер получил заявку и свяжется с вами в рабочее время.';
      if (links) links.hidden = true;
    } catch {
      if (info) info.textContent = 'Автоматически отправить не получилось. Отправьте заявку менеджерам в мессенджер — текст уже подставлен.';
    }
  };

  const bindOrderForm = (f) => {
    const scope = f.closest('.modal__box') || f.parentElement;
    const successEl = scope ? scope.querySelector('[data-success]') : null;
    const draft = successEl?.querySelector('[data-draft-text]');
    const note = successEl?.querySelector('[data-draft-note]');
    successEl?.querySelector('[data-success-back]')?.addEventListener('click', () => {
      successEl.hidden = true;
      f.hidden = false;
    });
    successEl?.querySelector('[data-copy-draft]')?.addEventListener('click', async () => {
      if (!draft || !note) return;
      try {
        await navigator.clipboard.writeText(draft.value);
        note.textContent = 'Текст скопирован.';
      } catch {
        draft.focus();
        draft.select();
        note.textContent = 'Текст выделен. Скопируйте его вручную.';
      }
    });

    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      let ok = typeof f.rrValidate !== 'function' || f.rrValidate();
      const name = f.elements.name;
      const phone = f.elements.phone;
      const consent = f.elements.consent;

      if (!name || !name.value.trim() || name.value.trim().length < 2) { if (name) setError(name, true); ok = false; } else setError(name, false);
      const digits = phone ? phone.value.replace(/\D/g, '') : '';
      if (digits.length < 11) { if (phone) setError(phone, true); ok = false; } else setError(phone, false);
      if (consent && !consent.checked) {
        consent.closest('.check').classList.add('has-error');
        ok = false;
      } else if (consent) {
        consent.closest('.check').classList.remove('has-error');
      }

      const firstInvalid = $('.field.has-error .field__input', f);
      if (firstInvalid) firstInvalid.focus({ preventScroll: true });
      if (!ok) return;

      if (!successEl || !draft) return;
      const fields = new FormData(f);
      const subject = f.dataset.mode === 'vacancy' ? 'Отклик на вакансию' : 'Заявка на персонал';
      const lines = [
        subject + ' — РусРесурс',
        scope?.querySelector('[data-order-summary]')?.textContent,
        typeof f.rrSummary === 'function' ? f.rrSummary() : '',
      ];
      for (const [key, label] of Object.entries({
        name: 'Имя', phone: 'Телефон', company: 'Компания',
        profession: 'Профессия', people: 'Человек', comment: 'Комментарий',
      })) {
        const input = f.elements.namedItem(key);
        const value = String(fields.get(key) || '').trim();
        if (value && !input?.closest('[hidden]')) lines.push(label + ': ' + value);
      }
      draft.value = lines.filter(Boolean).join('\n');
      const submit = f.querySelector('[type="submit"]');
      if (submit) submit.disabled = true;
      await deliver(successEl, draft.value, subject);
      if (submit) submit.disabled = false;
      f.hidden = true;
      successEl.hidden = false;
      successEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });

    f.addEventListener('input', (e) => {
      const field = e.target.closest('.field');
      if (field) field.classList.remove('has-error');
      const check = e.target.closest('.check');
      if (check) check.classList.remove('has-error');
    });
  };

  $$('form[data-form="order"]').forEach(bindOrderForm);

  /* ---------- TOC ---------- */
  const articleBody = $('.article-body');
  const tocBox = $('[data-toc]');
  if (articleBody && tocBox) {
    const heads = $$('h2', articleBody);
    const list = $('ol', tocBox);
    if (heads.length && list) {
      heads.forEach((h, i) => {
        if (!h.id) h.id = 'razdel-' + (i + 1);
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent;
        li.appendChild(a);
        list.appendChild(li);
      });
      const links = $$('a', list);
      if ('IntersectionObserver' in window) {
        const map = new Map();
        heads.forEach((h) => map.set(h, links[heads.indexOf(h)]));
        const to = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              links.forEach((l) => l.classList.remove('is-active'));
              const link = map.get(entry.target);
              if (link) link.classList.add('is-active');
            }
          });
        }, { rootMargin: '-20% 0px -70% 0px' });
        heads.forEach((h) => to.observe(h));
      }
    } else {
      tocBox.hidden = true;
    }
  }

  /* ---------- прогресс чтения ---------- */
  const progressBar = $('[data-progress]');
  if (progressBar) {
    let raf = 0;
    const updateProgress = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      progressBar.style.width = (p * 100).toFixed(2) + '%';
    };
    window.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(updateProgress);
    }, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  /* ---------- подсветка под курсором ---------- */
  const spotTargets = $$('.prof-card, .vac-card, .doc-card, .scenario, .mini-card, .rev-card, .case-card, .post-card, .svc-row');
  spotTargets.forEach((el) => {
    el.classList.add('spot');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    }, { passive: true });
  });

  /* ---------- бегущая строка: гарантируем бесшовность ---------- */
  $$('[data-ticker]').forEach((track) => {
    const rows = $$('.ticker__row', track);
    if (rows.length === 2) {
      const width = rows[0].offsetWidth;
      track.style.setProperty('--ticker-w', width + 'px');
    }
  });

  /* ---------- misc ---------- */
  $$('.table-wrap').forEach((el) => {
    el.tabIndex = 0;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Таблица, прокручивается по горизонтали');
  });
  $$('.article-body table').forEach((table) => {
    const wrap = document.createElement('div');
    wrap.className = 'table-scroll';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Таблица, прокручивается по горизонтали');
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  /* ---------- статус офиса: Пн–Пт 9:00–18:00 по Калининграду ---------- */
  $$('[data-office-status]').forEach((el) => {
    const label = el.querySelector('span');
    const update = () => {
      let day, hour;
      try {
        const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kaliningrad', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
        day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.find((x) => x.type === 'weekday').value);
        hour = Number(parts.find((x) => x.type === 'hour').value) % 24;
      } catch (e) { return; }
      const workday = day >= 1 && day <= 5;
      const open = workday && hour >= 9 && hour < 18;
      let text = 'Менеджер на связи · офис открыт до 18:00';
      if (!open) {
        const when = workday && hour < 9 ? 'сегодня в 9:00'
          : (day >= 1 && day <= 4) || day === 0 ? 'завтра в 9:00' : 'в понедельник в 9:00';
        text = 'Заявку примем сейчас · ответим ' + when;
      }
      el.classList.toggle('is-open', open);
      label.textContent = text;
    };
    update();
    setInterval(update, 60000);
  });

  $$('[data-now]').forEach((el) => { el.textContent = new Date().toLocaleDateString('ru-RU'); });
})();
