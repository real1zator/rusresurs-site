/* РусРесурс — сбор заявки на смену: состав, график, контакты */
(function () {
  'use strict';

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
    const { hours, shifts, start, mode } = crew.elements;
    const linesEl = crew.querySelector('[data-crew-lines]');
    const emptyEl = crew.querySelector('[data-crew-empty]');
    const peopleEl = crew.querySelector('[data-crew-people]');
    const countEl = crew.querySelector('[data-crew-count]');
    const errorEl = crew.querySelector('[data-crew-error]');
    if (!rows.length || !hours || !shifts) return;
    let filter = 'all';
    let shownPeople = null;

    const input = (row) => row.querySelector('[data-qty]');
    const people = (n) => n + ' ' + plural(n, 'человек', 'человека', 'человек');

    const values = () => {
      const picked = rows
        .map((row) => ({ name: row.dataset.name, n: clamp(input(row).value, 0, 0, 300) }))
        .filter((item) => item.n > 0);
      return {
        picked,
        people: picked.reduce((sum, item) => sum + item.n, 0),
        hours: clamp(hours.value, 8, 1, 24),
        shifts: clamp(shifts.value, 1, 1, 62),
        start: start?.value || '',
        mode: mode?.value || '',
      };
    };

    const render = () => {
      const v = values();
      rows.forEach((row) => {
        row.classList.toggle('is-picked', clamp(input(row).value, 0, 0, 300) > 0);
        row.hidden = !(filter === 'all' || filter === row.dataset.cat);
      });
      linesEl.replaceChildren(...v.picked.map((item) => {
        const li = document.createElement('li');
        const name = document.createElement('b');
        name.textContent = item.name;
        const meta = document.createElement('span');
        meta.textContent = item.n + ' чел.';
        li.append(name, meta);
        return li;
      }));
      emptyEl.hidden = v.people > 0;
      peopleEl.textContent = v.people + ' чел.';
      if (shownPeople !== null && shownPeople !== v.people) {
        [peopleEl, countEl].forEach((el) => {
          el.classList.remove('is-pop');
          void el.offsetWidth;
          el.classList.add('is-pop');
        });
      }
      shownPeople = v.people;
      countEl.textContent = v.people ? 'Выбрано: ' + people(v.people) : 'Никого не выбрано';
      if (v.people) {
        errorEl.hidden = true;
        countEl.classList.remove('is-error');
      }
      saveState({
        qty: Object.fromEntries(v.picked.map((item) => [item.name, item.n])),
        hours: v.hours, shifts: v.shifts, start: v.start, mode: v.mode,
      });
    };

    const requireCrew = () => {
      const ok = values().people > 0;
      errorEl.hidden = ok;
      countEl.classList.toggle('is-error', !ok);
      if (!ok) {
        countEl.textContent = 'Добавьте хотя бы одного специалиста';
        crew.dataset.stage = '1';
      }
      return ok;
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
      if (e.target.closest('[data-crew-next]')) {
        if (requireCrew()) crew.dataset.stage = '2';
        return;
      }
      if (e.target.closest('[data-crew-back]')) {
        crew.dataset.stage = '1';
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

    crew.rrValidate = requireCrew;
    crew.parentElement.querySelector('[data-success-back]')?.addEventListener('click', () => { crew.dataset.stage = '1'; });

    crew.rrSummary = () => {
      const v = values();
      const date = v.start ? v.start.split('-').reverse().join('.') : 'уточнить';
      return [
        'Состав смены:',
        ...v.picked.map((item) => '— ' + item.name + ': ' + item.n + ' чел.'),
        'Всего: ' + people(v.people),
        'График: ' + v.hours + ' ч × ' + v.shifts + ' ' + plural(v.shifts, 'смена', 'смены', 'смен') + ', старт: ' + date,
        'Формат: ' + v.mode,
      ].join('\n');
    };

    window.RR.crewAdd = (name) => {
      const row = rows.find((item) => item.dataset.name === name);
      if (!row || crew.hidden) return false;
      const field = input(row);
      field.value = clamp(field.value, 0, 0, 299) + 1;
      crew.dataset.stage = '1';
      render();
      crew.closest('.crew-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };
  });
})();
