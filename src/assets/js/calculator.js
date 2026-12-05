/* РусРесурс — сбор смены: состав, график, ориентир по стоимости */
(function () {
  'use strict';

  const fmt = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(n)).replace(/\u00A0/g, ' ');
  const plural = (n, one, few, many) => {
    const d = n % 10;
    const h = n % 100;
    if (d === 1 && h !== 11) return one;
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
    return many;
  };
  const clamp = (value, def, min, max) => {
    const v = parseInt(value, 10);
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
  };
  const STORAGE = 'rr-crew-state';
  const readState = () => {
    try { return JSON.parse(sessionStorage.getItem(STORAGE) || 'null'); } catch (e) { return null; }
  };
  const saveState = (state) => {
    try { sessionStorage.setItem(STORAGE, JSON.stringify(state)); } catch (e) { /* noop */ }
  };

  window.RR = window.RR || {};

  document.querySelectorAll('[data-crew-form]').forEach((crew) => {
    const rows = Array.from(crew.querySelectorAll('[data-crew-item]'));
    const chips = Array.from(crew.querySelectorAll('[data-crew-filter]'));
    let filter = 'hot';
    const { hours, shifts, start, mode } = crew.elements;
    const linesEl = crew.querySelector('[data-crew-lines]');
    const emptyEl = crew.querySelector('[data-crew-empty]');
    const peopleEl = crew.querySelector('[data-crew-people]');
    const manHoursEl = crew.querySelector('[data-crew-manhours]');
    const totalEl = crew.querySelector('[data-crew-total]');
    const errorEl = crew.querySelector('[data-crew-error]');
    if (!rows.length || !hours || !shifts) return;

    const input = (row) => row.querySelector('[data-qty]');
    const factor = () => Number(mode?.selectedOptions[0]?.dataset.factor) || 1;

    const values = () => {
      const h = clamp(hours.value, 8, 1, 24);
      const s = clamp(shifts.value, 1, 1, 62);
      const k = factor();
      const picked = rows
        .map((row) => ({ name: row.dataset.name, rate: Number(row.dataset.rate) || 0, n: clamp(input(row).value, 0, 0, 300) }))
        .filter((item) => item.n > 0)
        .map((item) => ({ ...item, perShift: Math.ceil(item.rate * k * item.n * h / 100) * 100 }));
      const people = picked.reduce((sum, item) => sum + item.n, 0);
      const perHour = picked.reduce((sum, item) => sum + item.rate * item.n, 0) * k;
      return {
        picked, people, hours: h, shifts: s,
        manHours: people * h * s,
        total: Math.ceil(perHour * h * s / 100) * 100,
        start: start?.value || '',
        mode: mode?.value || '',
      };
    };

    const render = () => {
      const v = values();
      rows.forEach((row) => {
        const picked = clamp(input(row).value, 0, 0, 300) > 0;
        row.classList.toggle('is-picked', picked);
        row.hidden = !(filter === 'all' || filter === row.dataset.cat || (filter === 'hot' && ('hot' in row.dataset || picked)));
      });
      linesEl.replaceChildren(...v.picked.map((item) => {
        const li = document.createElement('li');
        const name = document.createElement('b');
        name.textContent = item.name;
        const meta = document.createElement('span');
        meta.textContent = item.n + ' чел. · от ' + fmt(item.perShift) + ' ₽/смена';
        li.append(name, meta);
        return li;
      }));
      emptyEl.hidden = v.people > 0;
      peopleEl.textContent = fmt(v.people);
      manHoursEl.textContent = fmt(v.manHours);
      totalEl.textContent = v.people ? 'от ' + fmt(v.total) + ' ₽' : '—';
      if (v.people) errorEl.hidden = true;
      saveState({
        qty: Object.fromEntries(v.picked.map((item) => [item.name, item.n])),
        hours: v.hours, shifts: v.shifts, start: v.start, mode: v.mode,
      });
    };

    const saved = readState();
    if (saved) {
      rows.forEach((row) => { if (saved.qty?.[row.dataset.name]) input(row).value = saved.qty[row.dataset.name]; });
      if (saved.hours) hours.value = String(saved.hours);
      if (saved.shifts) shifts.value = saved.shifts;
      if (start && saved.start) start.value = saved.start;
      if (mode && saved.mode) mode.value = saved.mode;
    }
    if (start) {
      const now = new Date();
      start.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    }

    crew.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-crew-filter]');
      if (chip) {
        filter = chip.dataset.crewFilter;
        chips.forEach((item) => item.classList.toggle('is-active', item === chip));
        render();
        return;
      }
      const btn = e.target.closest('[data-step]');
      if (!btn) return;
      const field = input(btn.closest('[data-crew-item]'));
      field.value = clamp(clamp(field.value, 0, 0, 300) + Number(btn.dataset.step), 0, 0, 300);
      render();
    });
    crew.addEventListener('input', render);
    crew.addEventListener('change', render);
    render();

    crew.rrValidate = () => {
      const ok = values().people > 0;
      errorEl.hidden = ok;
      if (!ok) rows[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      return ok;
    };

    crew.rrSummary = () => {
      const v = values();
      const date = v.start ? v.start.split('-').reverse().join('.') : 'уточнить';
      return [
        'Состав смены:',
        ...v.picked.map((item) => '— ' + item.name + ': ' + item.n + ' чел.'),
        'Всего: ' + v.people + ' чел., ' + fmt(v.manHours) + ' чел.-ч',
        'График: ' + v.hours + ' ч × ' + v.shifts + ' ' + plural(v.shifts, 'смена', 'смены', 'смен') + ', старт: ' + date,
        'Формат: ' + v.mode,
        'Ориентир: от ' + fmt(v.total) + ' ₽',
      ].join('\n');
    };

    window.RR.crewAdd = (name) => {
      const row = rows.find((item) => item.dataset.name === name);
      if (!row || crew.hidden) return false;
      const field = input(row);
      field.value = clamp(field.value, 0, 0, 299) + 1;
      render();
      crew.closest('.crew-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };
  });
})();
