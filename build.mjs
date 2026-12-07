import fs from 'node:fs';
import { buildPwa } from './scripts/build-pwa.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');

const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(src, 'data', p), 'utf8').replace(/^\uFEFF/, ''));
const site = readJSON('site.json');
const professions = readJSON('professions.json');
const industries = readJSON('industries.json');
const cases = readJSON('cases.json');
const reviews = readJSON('reviews.json');
const faq = readJSON('faq.json');
const vacancies = readJSON('vacancies.json');
const articles = readJSON('articles.json');
const landings = readJSON('landings.json');
const seo = site.seo || {};
const today = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');
const num = (n) => Number(n).toLocaleString('ru-RU').replace(/\u00A0/g, ' ');
const read = (p) => fs.readFileSync(path.join(src, p), 'utf8').replace(/^\uFEFF/, '');

/* ---------- renderers ---------- */

const professionCard = (p) => `
<article class="prof-card" data-item data-cat="${p.cat}" data-search="${esc((p.name + ' ' + p.desc + ' ' + p.tags.join(' ')).toLowerCase())}">
  <div class="prof-card__head">
    <h3 class="prof-card__name">${esc(p.name)}</h3>
  </div>
  <p class="prof-card__desc">${esc(p.desc)}</p>
  <ul class="tags" aria-label="Особенности">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  <div class="prof-card__foot">
    <span class="prof-card__min">${esc(p.min)}</span>
    <button class="link-more" type="button" data-order data-profession="${esc(p.name)}">Заказать</button>
  </div>
</article>`;

const professionsGrid = (list) => list.map(professionCard).join('\n');

const professionOptions = (list) => list
  .map((p) => `<option value="${esc(p.name)}">${esc(p.name)}</option>`)
  .join('\n');

const sendTargets = () => {
  const list = (site.contacts || []);
  const wa = list.map((c) => ({ kind: 'wa', to: c.wa, name: c.name, sub: 'WhatsApp · ' + c.role }));
  const tg = list.map((c) => ({ kind: 'tg', to: c.tg, name: '@' + c.tg, sub: 'Telegram · ' + c.name }));
  return [...wa, ...tg];
};
const sendPanel = (back = false) => `
<div class="form-success" data-success hidden role="status" aria-live="polite">
  <p class="form-success__mark" data-success-mark>Заявка собрана</p>
  <p class="form-success__text" data-success-text>Отправьте заявку менеджерам — текст уже подставлен. Нажмите «Отправить всем» или выберите получателя.</p>
  <div class="send-channels" data-send-channels>
    <div class="send-targets">
      ${sendTargets().map((t) => `<a class="send-target send-target--${t.kind}" data-send-kind="${t.kind}" data-to="${esc(t.to)}" target="_blank" rel="noopener">
        <span class="send-target__ico"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-${t.kind}"/></svg></span>
        <span class="send-target__txt"><b>${esc(t.name)}</b><i>${esc(t.sub)}</i></span>
        <span class="send-target__ok" aria-hidden="true">✓</span>
      </a>`).join('\n      ')}
    </div>
    <button class="btn btn--copper send-all" type="button" data-send-all>Отправить всем</button>
  </div>
  <textarea class="field__input" data-draft-text aria-label="Текст заявки" readonly rows="6"></textarea>
  <div class="form-success__actions">
    <button class="btn btn--ghost" type="button" data-copy-draft>Скопировать текст</button>
    ${back ? '<button class="btn btn--ghost" type="button" data-success-back>Изменить состав</button>' : ''}
  </div>
  <p data-draft-note role="status"></p>
</div>`;

const contactList = site.contacts || [];
const ico = (id) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-${id}"/></svg>`;
const contactCard = (c, cls) => `<article class="${cls}">
  <div class="pcard__head">
    <span class="pcard__ava" aria-hidden="true">${esc(c.initials)}</span>
    <div class="pcard__id"><h3 class="pcard__name">${esc(c.name)}</h3><p class="pcard__role">${esc(c.role)}</p></div>
  </div>
  <ul class="pcard__duties">${c.duties.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  <div class="pcard__actions">
    <a class="pcard__call" href="tel:${c.href}" data-call-direct><span class="pcard__call-ico">${ico('phone')}</span><span class="pcard__call-txt"><span class="pcard__call-label">Позвонить</span><span class="pcard__call-num">${esc(c.phone)}</span></span></a>
    <a class="pcard__ico pcard__ico--tg" href="https://t.me/${c.tg}" target="_blank" rel="noopener" data-call-direct aria-label="Написать ${esc(c.name)} в Telegram">${ico('tg')}</a>
    <a class="pcard__ico pcard__ico--wa" href="https://wa.me/${c.wa}" target="_blank" rel="noopener" data-call-direct aria-label="Написать ${esc(c.name)} в WhatsApp">${ico('wa')}</a>
  </div>
</article>`;
const callModal = () => `
<dialog class="modal call-modal" id="call-modal" aria-labelledby="call-modal-title">
  <div class="modal__box">
    <button class="modal__close" type="button" data-close aria-label="Закрыть">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M1 1l16 16M17 1L1 17" stroke="currentColor" stroke-width="1.5"/></svg>
    </button>
    <p class="modal__kicker">Позвонить</p>
    <h2 class="modal__title" id="call-modal-title">Кому позвонить?</h2>
    <div class="pcard-grid">
      ${contactList.map((c) => contactCard(c, 'pcard')).join('\n')}
    </div>
  </div>
</dialog>`;

const teamCards = () => `<div class="pcard-grid pcard-grid--page">
${contactList.map((c) => contactCard(c, 'pcard pcard--lg')).join('\n')}
</div>`;

const callLinks = () => contactList.map((c) => `<a href="tel:${c.href}" data-call-direct>${esc(c.name)} · ${esc(c.phone)}</a>`).join('\n        ');

const ticker = () => {
  const row = `<div class="ticker__row">${professions.map((p) => `<span class="ticker__item">${esc(p.name)}</span>`).join('')}</div>`;
  return `<div class="ticker" aria-hidden="true"><div class="ticker__track" data-ticker>${row}${row}</div></div>`;
};

const crewBuilder = (titleTag = 'h2') => {
  const cats = [...new Map(professions.map((p) => [p.cat, p.catLabel])).entries()];
  return `
<div class="crew-wrap" id="calc">
<form class="crew" data-form="order" data-crew-form data-stage="1" novalidate>
  <header class="crew__head">
    <${titleTag} class="crew__title">Заявка на смену</${titleTag}>
    <p class="crew__hint">Отметьте, кто нужен, и укажите график — заявка уйдёт менеджеру.</p>
    <ol class="crew__steps" aria-hidden="true"><li>1 · Состав</li><li>2 · График и контакты</li></ol>
  </header>

  <div class="crew__pick">
    <div class="filters crew__filters">
      <button class="chip is-active" type="button" data-crew-filter="all">Все</button>
      ${cats.map(([id, label]) => `<button class="chip" type="button" data-crew-filter="${esc(id)}">${esc(label)}</button>`).join('')}
    </div>
    <ul class="crew__list">
      ${professions.map((p) => `<li class="crew-row" data-cat="${p.cat}" data-crew-item data-name="${esc(p.name)}">
        <div class="crew-row__info">
          <span class="crew-row__name">${esc(p.name)}</span>
          <span class="crew-row__meta">${esc(p.min)}</span>
        </div>
        <div class="stepper">
          <button type="button" data-step="-1" aria-label="Убрать: ${esc(p.name)}">−</button>
          <input type="number" data-qty value="0" min="0" max="300" inputmode="numeric" aria-label="${esc(p.name)}: количество человек">
          <button type="button" data-step="1" aria-label="Добавить: ${esc(p.name)}">+</button>
        </div>
      </li>`).join('\n')}
    </ul>
    <div class="crew__nav">
      <p class="crew__count" data-crew-count role="status">Никого не выбрано</p>
      <button class="btn btn--copper" type="button" data-crew-next>Далее</button>
    </div>
  </div>

  <div class="crew__order">
    <div class="crew__summary">
      <p class="crew__eyebrow">Состав смены <b data-crew-people>0 чел.</b></p>
      <ul class="crew__lines" data-crew-lines aria-live="polite"></ul>
      <p class="crew__empty" data-crew-empty>Добавьте специалистов кнопкой «+» — состав появится здесь.</p>
    </div>
    <div class="crew__params">
      <label class="field">
        <span class="field__label">Часов в смене</span>
        <select class="field__input" name="hours">
          <option value="4">4 часа</option>
          <option value="8" selected>8 часов</option>
          <option value="12">12 часов</option>
        </select>
      </label>
      <label class="field">
        <span class="field__label">Смен</span>
        <input class="field__input" type="number" name="shifts" value="1" min="1" max="62" inputmode="numeric">
      </label>
      <label class="field">
        <span class="field__label">Дата старта</span>
        <input class="field__input" type="date" name="start">
      </label>
      <label class="field">
        <span class="field__label">Формат</span>
        <select class="field__input" name="mode">
          <option value="Аутсорсинг">Аутсорсинг</option>
          <option value="Аутстаффинг">Аутстаффинг</option>
          <option value="Подскажите формат">Подскажите</option>
        </select>
      </label>
    </div>
    <div class="crew__contacts">
      <label class="field">
        <span class="field__label">Ваше имя</span>
        <input class="field__input" type="text" name="name" autocomplete="name" placeholder="Как обращаться" required>
        <span class="field__error">Напишите имя</span>
      </label>
      <label class="field">
        <span class="field__label">Телефон</span>
        <input class="field__input" type="tel" name="phone" autocomplete="tel" placeholder="+7 (___) ___-__-__" required>
        <span class="field__error">Введите телефон полностью</span>
      </label>
      <label class="field field--full crew__extra">
        <span class="field__label">Компания или комментарий</span>
        <input class="field__input" type="text" name="comment" placeholder="Объект, допуски, пожелания">
      </label>
    </div>
    <p class="crew__error" data-crew-error hidden role="alert">Добавьте хотя бы одного специалиста.</p>
    <label class="check">
      <input type="checkbox" name="consent" required>
      <span>Согласен на обработку персональных данных по <a href="privacy.html">политике конфиденциальности</a></span>
    </label>
    <div class="crew__submit">
      <button class="btn btn--outline-light crew__back" type="button" data-crew-back>Назад</button>
      <button class="btn btn--copper" type="submit">Отправить менеджеру</button>
    </div>
  </div>
</form>
${sendPanel(true)}
</div>`;
};

const cardImage = (image, alt, sizes) => {
  const name = esc(image.replace(/\.jpg$/i, ''));
  return `<img src="assets/img/${name}-560.webp" srcset="assets/img/${name}-560.webp 560w, assets/img/${name}-960.webp 960w" sizes="${sizes}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
};

const industryTile = (it, i) => `
<a class="ind-tile ${i < 2 ? 'ind-tile--wide' : ''}" href="industries.html#${it.id}">
  ${cardImage(it.img, '', i < 2 ? '(max-width: 760px) 90vw, 46vw' : '(max-width: 760px) 90vw, 31vw')}
  <span class="ind-tile__shade"></span>
  <span class="ind-tile__body">
    <span class="ind-tile__kicker">${esc(it.kicker)}</span>
    <span class="ind-tile__title">${esc(it.title)}</span>
    <span class="ind-tile__more">Смотреть задачи</span>
  </span>
</a>`;

const industriesGrid = () => industries.map(industryTile).join('\n');

const caseCard = (c) => `
<article class="case-card">
  <figure class="case-card__media">
    ${cardImage(c.img, '', '(max-width: 760px) 90vw, 31vw')}
    <span class="case-card__period">${esc(c.period)}</span>
  </figure>
  <div class="case-card__body">
    <p class="case-card__metric"><span class="case-card__num">${esc(c.metric)}</span><span class="case-card__label">${esc(c.metricLabel)}</span></p>
    <h3 class="case-card__title">${esc(c.title)}</h3>
    <p class="case-card__text">${esc(c.text)}</p>
    <ul class="tags tags--light">${c.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  </div>
</article>`;

const casesGrid = (n) => cases.slice(0, n).map(caseCard).join('\n');

const reviewCard = (r) => `
<article class="rev-card" role="group" aria-label="Отзыв">
  <blockquote class="rev-card__quote">«${esc(r.quote)}»</blockquote>
  <footer class="rev-card__author">
    <span class="rev-card__name">${esc(r.author)}</span>
    <span class="rev-card__role">${esc(r.role)}</span>
    <span class="rev-card__note">${esc(r.note)}</span>
  </footer>
</article>`;

const reviewsSlider = () => reviews.map(reviewCard).join('\n');

const faqItem = (item) => `
<details class="acc">
  <summary class="acc__btn">
    <span>${esc(item.q)}</span>
    <span class="acc__icon" aria-hidden="true"></span>
  </summary>
  <div class="acc__panel"><p>${esc(item.a)}</p></div>
</details>`;

const faqHome = () => {
  const flat = faq.flatMap((g) => g.items).slice(0, 5);
  return flat.map(faqItem).join('\n');
};

const faqFull = () => faq.map((g, gi) => `
<div class="faq-group" id="faq-${gi + 1}">
  <h3 class="faq-group__title">${esc(g.group)}</h3>
  ${g.items.map((it, i) => faqItem(it, g.group + i)).join('\n')}
</div>`).join('\n');

const faqNav = () => faq.map((g, i) => `<a href="#faq-${i + 1}">${esc(g.group)}</a>`).join('\n');

const vacancyCard = (v) => `
<article class="vac-card" id="${v.id}" data-item data-type="${esc(v.type)}" data-search="${esc((v.title + ' ' + v.city + ' ' + v.category + ' ' + v.type + ' ' + v.requirements).toLowerCase())}">
  <div class="vac-card__head">
    <div>
      <p class="vac-card__cat">${esc(v.category)}</p>
      <h3 class="vac-card__title">${esc(v.title)}</h3>
    </div>
    ${v.hot ? '<span class="badge">Срочно</span>' : ''}
  </div>
  <dl class="vac-card__meta">
    <div><dt>Оплата</dt><dd>${esc(v.salary)} ₽ / ${esc(v.unit)}</dd></div>
    <div><dt>График</dt><dd>${esc(v.schedule)}</dd></div>
    <div><dt>Город</dt><dd>${esc(v.city)}</dd></div>
  </dl>
  <p class="vac-card__req">${esc(v.requirements)}</p>
  <div class="vac-card__foot">
    <span class="vac-card__type">${esc(v.type)}</span>
    <button class="btn btn--sm btn--ghost" type="button" data-vacancy="${esc(v.title)}" data-salary="${esc(v.salary)}">Откликнуться</button>
  </div>
</article>`;

const vacanciesList = () => vacancies.map(vacancyCard).join('\n');

const blogCard = (a, featured = false) => `
<article class="post-card${featured ? ' post-card--featured' : ''}" data-item data-cat="${esc(a.category)}" data-search="${esc((a.title + ' ' + a.excerpt + ' ' + a.category).toLowerCase())}">
  <a class="post-card__link" href="blog-${a.slug}.html">
    <figure class="post-card__media">
      ${cardImage(a.cover, a.coverAlt, '(max-width: 760px) 90vw, 31vw')}
    </figure>
    <div class="post-card__body">
      <p class="post-card__meta"><span>${esc(a.category)}</span><time datetime="${a.date}">${esc(a.dateLabel)}</time><span>${esc(a.read)}</span></p>
      <h3 class="post-card__title">${esc(a.title)}</h3>
      <p class="post-card__excerpt">${esc(a.excerpt)}</p>
      <span class="post-card__more">Читать</span>
    </div>
  </a>
</article>`;

const blogCards = (n, featured = false) => articles.slice(0, n).map((a, i) => blogCard(a, featured && i === 0)).join('\n');

const filters = (items, labelAll = 'Все') => `
<div class="filters" data-filters>
  <button class="chip is-active" type="button" data-filter="all">${labelAll}</button>
  ${items.map((it) => `<button class="chip" type="button" data-filter="${esc(it.id)}">${esc(it.label)}</button>`).join('')}
</div>`;

const professionFilters = () => {
  const cats = [...new Map(professions.map((p) => [p.cat, p.catLabel])).entries()]
    .map(([id, label]) => ({ id, label }));
  return filters(cats);
};

const vacancyFilters = () => filters([
  { id: 'Постоянная', label: 'Постоянная' },
  { id: 'Смены', label: 'Смены' },
  { id: 'Сезон', label: 'Сезон' },
], 'Все вакансии');

const blogFilters = () => {
  const cats = [...new Set(articles.map((a) => a.category))].map((c) => ({ id: c, label: c }));
  return filters(cats, 'Все статьи');
};

const orderModal = () => `
<dialog class="modal" id="order-modal" aria-labelledby="order-modal-title">
  <div class="modal__box">
    <button class="modal__close" type="button" data-close aria-label="Закрыть">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M1 1l16 16M17 1L1 17" stroke="currentColor" stroke-width="1.5"/></svg>
    </button>
    <div class="order-intro">
    <p class="modal__kicker" data-modal-kicker>Заявка на персонал</p>
    <h2 class="modal__title" id="order-modal-title" data-modal-title>Запросить персонал</h2>
    <p class="modal__lead" data-modal-lead>Укажите профессию, численность и график — заявка уйдёт менеджеру.</p>
    </div>
    <form class="form" data-form="order" novalidate>
      <div class="form__row form__row--2">
        <label class="field">
          <span class="field__label">Ваше имя</span>
          <input class="field__input" type="text" name="name" autocomplete="name" placeholder="Как к вам обращаться" required>
          <span class="field__error">Напишите имя</span>
        </label>
        <label class="field">
          <span class="field__label">Телефон</span>
          <input class="field__input" type="tel" name="phone" autocomplete="tel" placeholder="+7 (___) ___-__-__" required>
          <span class="field__error">Введите телефон полностью</span>
        </label>
      </div>
      <div class="form__row form__row--2" data-field="company">
        <label class="field">
          <span class="field__label">Компания</span>
          <input class="field__input" type="text" name="company" autocomplete="organization" placeholder="Название или «частное лицо»">
        </label>
        <label class="field">
          <span class="field__label">Сколько человек</span>
          <input class="field__input" type="number" name="people" min="1" max="500" inputmode="numeric" placeholder="Например, 5">
        </label>
      </div>
      <label class="field" data-field="profession">
        <span class="field__label">Кто нужен</span>
        <select class="field__input" name="profession">
          <option value="">Выберите профессию</option>
          ${professionOptions(professions)}
          <option value="Другое">Другое — опишу в комментарии</option>
        </select>
      </label>
      <label class="field">
        <span class="field__label">Комментарий</span>
        <textarea class="field__input" name="comment" rows="3" placeholder="Объект, график, дата старта — всё, что важно знать"></textarea>
      </label>
      <label class="check">
        <input type="checkbox" name="consent" required>
        <span>Согласен на обработку персональных данных по <a href="privacy.html">политике конфиденциальности</a></span>
      </label>
      <div class="form__actions">
        <button class="btn btn--copper" type="submit">Отправить заявку</button>
      </div>
    </form>
    ${sendPanel()}
  </div>
</dialog>`;

const header = read('layout/header.html')
  .replaceAll('{{PHONE}}', site.phoneDisplay)
  .replaceAll('{{PHONE_HREF}}', site.phoneHref)
  .replaceAll('{{EMAIL}}', site.email)
  .replaceAll('{{ADDRESS_SHORT}}', site.addressShort)
  .replaceAll('{{HOURS}}', site.hours)
  .replaceAll('{{LICENSE_LINE}}', site.licenseLine);

const footer = read('layout/footer.html')
  .replaceAll('{{PHONE}}', site.phoneDisplay)
  .replaceAll('{{PHONE_HREF}}', site.phoneHref)
  .replaceAll('{{EMAIL}}', site.email)
  .replaceAll('{{ADDRESS_FULL}}', site.addressFull)
  .replaceAll('{{HOURS}}', site.hours)
  .replaceAll('{{HOURS_NOTE}}', site.hoursNote)
  .replaceAll('{{WHATSAPP}}', site.whatsapp)
  .replaceAll('{{TELEGRAM}}', site.telegram)
  .replaceAll('{{INN}}', site.inn)
  .replaceAll('{{OGRN}}', site.ogrn)
  .replaceAll('{{LEGAL}}', site.legal)
  .replaceAll('{{LICENSE_LINE}}', site.licenseLine)
  .replaceAll('{{YEAR}}', new Date().getFullYear());

const jsonld = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'EmploymentAgency',
  name: site.legal,
  description: 'Кадровое агентство: аутсорсинг и аутстаффинг рабочего персонала в Калининграде и области.',
  url: site.url,
  telephone: site.phoneDisplay,
  email: site.email,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Калининград',
    streetAddress: 'Московский проспект, 44, БЦ «Балтийский», 7 этаж, офис 702',
    addressRegion: 'Калининградская область',
    addressCountry: 'RU',
  },
  openingHours: 'Mo-Fr 09:00-18:00',
  areaServed: 'Калининградская область',
  founder: { '@type': 'Organization', name: site.legal },
}, null, 2);

/* ---------- SEO: schema.org, head extras, landing pages ---------- */

const orgId = `${site.url}/#org`;
const phoneIntl = (h) => h.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '+7-$1-$2-$3-$4');
const orgNode = {
  '@type': ['EmploymentAgency', 'LocalBusiness'],
  '@id': orgId,
  name: 'РусРесурс',
  alternateName: ['Русресурс', 'Рус Ресурс', 'RusResurs', 'РР'],
  legalName: site.legal,
  url: `${site.url}/`,
  logo: { '@type': 'ImageObject', url: `${site.url}/assets/img/icon-512.png`, width: 512, height: 512 },
  image: [`${site.url}/assets/img/og-rusresurs.jpg`],
  description: 'Кадровое агентство в Калининграде: аутсорсинг и аутстаффинг рабочего персонала, подработка и вакансии на складах, производствах и стройках.',
  email: site.email,
  telephone: (site.contacts || []).map((c) => phoneIntl(c.href)),
  foundingDate: String(site.founded),
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Калининград',
    streetAddress: 'Московский проспект, 44, БЦ «Балтийский», 7 этаж, офис 702',
    addressRegion: 'Калининградская область',
    addressCountry: 'RU',
  },
  areaServed: [
    { '@type': 'City', name: 'Калининград' },
    { '@type': 'AdministrativeArea', name: 'Калининградская область' },
  ],
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '09:00',
    closes: '18:00',
  },
  contactPoint: (site.contacts || []).map((c) => ({
    '@type': 'ContactPoint',
    name: `${c.name}, ${c.role.toLowerCase()}`,
    telephone: phoneIntl(c.href),
    contactType: c.role === 'Директор' ? 'management' : 'customer service',
    areaServed: 'RU',
    availableLanguage: 'ru',
  })),
  sameAs: [site.telegram].filter(Boolean),
};
const websiteNode = {
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  url: `${site.url}/`,
  name: 'РусРесурс',
  alternateName: ['Русресурс', 'Рус Ресурс', 'RusResurs', 'РусРесурс — кадровое агентство в Калининграде'],
  inLanguage: 'ru-RU',
  publisher: { '@id': orgId },
};

const salaryOf = (v) => {
  const nums = (v.salary.match(/\d[\d\s\u00A0]*/g) || []).map((x) => Number(x.replace(/\D/g, '')));
  if (!nums.length) return null;
  const value = { '@type': 'QuantitativeValue', unitText: 'DAY' };
  if (/^\s*от/i.test(v.salary)) value.minValue = nums[0];
  else if (nums.length > 1) { value.minValue = nums[0]; value.maxValue = nums[1]; } else value.value = nums[0];
  return { '@type': 'MonetaryAmount', currency: 'RUB', value };
};
const validThrough = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
const jobNode = (v) => ({
  '@type': 'JobPosting',
  title: v.title,
  description: `<p>${esc(v.title)} в Калининграде. График: ${esc(v.schedule)}. Тип занятости: ${esc(v.type.toLowerCase())}. Требования: ${esc(v.requirements)}. Официальное оформление по ТК РФ, выплаты два раза в месяц.</p>`,
  identifier: { '@type': 'PropertyValue', name: 'РусРесурс', value: v.id },
  datePosted: today,
  validThrough,
  employmentType: v.type === 'Постоянная' ? 'FULL_TIME' : 'TEMPORARY',
  hiringOrganization: { '@type': 'Organization', name: 'РусРесурс', sameAs: `${site.url}/`, logo: `${site.url}/assets/img/icon-512.png` },
  jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Калининград', addressRegion: 'Калининградская область', addressCountry: 'RU' } },
  baseSalary: salaryOf(v) || undefined,
  directApply: false,
  url: `${site.url}/vacancies.html#${v.id}`,
});

const faqNode = (items) => ({
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

const schemaFor = (page, extra = []) => {
  const url = `${site.url}/${page.file === 'index.html' ? '' : page.file}`;
  const crumb = page.crumb || page.title.split(/ — | \| /)[0];
  const graph = [orgNode, websiteNode, {
    '@type': page.file === 'contacts.html' ? 'ContactPage' : page.file === 'about.html' ? 'AboutPage' : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: page.title,
    description: page.desc,
    inLanguage: 'ru-RU',
    isPartOf: { '@id': `${site.url}/#website` },
    about: { '@id': orgId },
  }];
  if (page.file !== 'index.html') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Главная', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: crumb, item: url },
      ],
    });
  }
  graph.push(...extra);
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
};

const headExtra = (robots) => {
  const lines = [
    `<meta name="robots" content="${robots}">`,
    '<meta name="geo.region" content="RU-KGD"><meta name="geo.placename" content="Калининград">',
    '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
  ];
  if (seo.yandexVerification) lines.push(`<meta name="yandex-verification" content="${esc(seo.yandexVerification)}">`);
  if (seo.googleVerification) lines.push(`<meta name="google-site-verification" content="${esc(seo.googleVerification)}">`);
  lines.push(`<script>window.RR_M=${JSON.stringify({ ym: seo.metrikaId ? Number(seo.metrikaId) : 0, ga: seo.ga4Id || '' })};</script>`);
  if (seo.metrikaId) {
    lines.push(`<script>(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(seo.metrikaId)},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});</script>`);
  }
  if (seo.ga4Id) {
    lines.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(seo.ga4Id)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(seo.ga4Id)}');</script>`);
  }
  return lines.join('\n');
};
const bodyStart = seo.metrikaId ? `<noscript><div><img src="https://mc.yandex.ru/watch/${Number(seo.metrikaId)}" style="position:absolute;left:-9999px" alt=""></div></noscript>` : '';

const landingLinks = () => landings.map((l) => `<a href="${l.file}">${esc(l.crumb)}</a>`).join('\n        ');

const landingContent = (l) => {
  const num = (i) => String(i + 1).padStart(2, '0');
  const sections = l.sections.map((sec, si) => {
    const head = `<h2 class="split__title">${esc(sec.h2)}</h2>${sec.text ? `<p class="split__note">${esc(sec.text)}</p>` : ''}`;
    let body = '';
    if (sec.list) body = `<div class="value-list" data-reveal>${sec.list.map((t, i) => `<div class="value-item"><span class="value-item__num">${num(i)}</span><div><h3 class="value-item__title">${esc(t)}</h3></div></div>`).join('')}</div>`;
    if (sec.steps) body = `<div class="value-list" data-reveal>${sec.steps.map((t, i) => `<div class="value-item"><span class="value-item__num">${num(i)}</span><div><h3 class="value-item__title">${esc(t)}</h3></div></div>`).join('')}</div>`;
    if (sec.vacancies) body = `<div class="vac-list" data-reveal>${vacancies.filter((v) => v.category === sec.vacancies).map(vacancyCard).join('')}</div>`;
    const wide = sec.vacancies;
    return `<section class="section${si % 2 ? ' section--paper2' : ''}">
  <div class="wrap ${wide ? '' : 'split'}">
    ${wide ? `<div class="sec-head" data-reveal><div class="sec-head__main"><p class="eyebrow"><span class="eyebrow__sep"></span>${esc(l.eyebrow)}</p>${head.replace('split__title', 'sec-head__title').replace(/<p class="split__note">.*?<\/p>/, '')}</div><div class="sec-head__aside">${sec.text ? `<p>${esc(sec.text)}</p>` : ''}</div></div>${body}` : `<div class="split__aside" data-reveal>${head}</div>${body}`}
  </div>
</section>`;
  }).join('\n');
  const others = landings.filter((x) => x.file !== l.file).map((x) => `<a class="btn btn--ghost" href="${x.file}">${esc(x.crumb)}</a>`).join('');
  return `<section class="page-hero page-hero--ruled">
  <div class="wrap">
    <nav aria-label="Хлебные крошки">
      <ol class="breadcrumbs">
        <li><a href="index.html">Главная</a></li>
        <li><span aria-current="page">${esc(l.crumb)}</span></li>
      </ol>
    </nav>
    <div class="page-hero__grid">
      <div>
        <p class="eyebrow"><span class="eyebrow__sep"></span>${esc(l.eyebrow)}</p>
        <h1 class="page-hero__title">${esc(l.h1)}</h1>
        <p class="lead page-hero__lead">${esc(l.lead)}</p>
        <div class="page-hero__actions">
          <a class="btn btn--copper" href="vacancies.html">Смотреть вакансии</a>
          <button class="btn btn--ghost" type="button" data-open-order>Оставить заявку</button>
        </div>
      </div>
      <div class="page-hero__aside">
        <div class="fact-list">
          ${l.facts.map(([n, t]) => `<div class="fact-list__item"><span class="fact-list__num">${esc(n)}</span><span class="fact-list__label">${esc(t)}</span></div>`).join('\n          ')}
        </div>
      </div>
    </div>
  </div>
</section>

${sections}

<section class="section">
  <div class="wrap split">
    <div class="split__aside" data-reveal>
      <h2 class="split__title">Частые вопросы</h2>
      <p class="split__note">Если не нашли ответ — позвоните менеджеру.</p>
    </div>
    <div class="faq-list" data-reveal>
      ${l.faq.map(([q, a]) => faqItem({ q, a })).join('\n')}
    </div>
  </div>
</section>

<section class="cta-band">
  <div class="wrap cta-band__in">
    <div>
      <h2 class="cta-band__title">Готовы выйти на смену?</h2>
      <p class="cta-band__text">Оставьте заявку или позвоните — менеджер подберёт вакансию и график.</p>
    </div>
    <div class="cta-band__actions">
      <a class="cta-band__phone" href="tel:{{PHONE_HREF}}">Позвонить нам</a>
      <button class="btn btn--copper" type="button" data-open-order>Оставить заявку</button>
      <a class="btn btn--outline-light" href="vacancies.html">Все вакансии</a>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <p class="section__note">Читайте также: ${others}</p>
  </div>
</section>
`;
};

/* ---------- page assembly ---------- */

const common = {
  '{{YEAR}}': String(new Date().getFullYear()),
  '{{PHONE}}': site.phoneDisplay,
  '{{PHONE_HREF}}': site.phoneHref,
  '{{EMAIL}}': site.email,
  '{{ADDRESS_FULL}}': site.addressFull,
  '{{ADDRESS_SHORT}}': site.addressShort,
  '{{HOURS}}': site.hours,
  '{{HOURS_NOTE}}': site.hoursNote,
  '{{WHATSAPP}}': site.whatsapp,
  '{{TELEGRAM}}': site.telegram,
  '{{INN}}': site.inn,
  '{{OGRN}}': site.ogrn,
  '{{LEGAL}}': site.legal,
  '{{SITE_URL}}': site.url,
  '{{ORDER_ENDPOINT}}': esc(site.orderEndpoint || ''),
  '{{PROFESSION_OPTIONS}}': professionOptions(professions),
  '{{IND_FOOTER}}': industries.map((i) => `<a href="industries.html#${i.id}">${esc(i.title)}</a>`).join('\n'),
};

const pages = [
  {
    file: 'index.html', layout: 'index.html',
    title: 'РусРесурс — рабочий персонал в Калининграде по договору',
    desc: 'Аутсорсинг и аутстаффинг рабочего персонала в Калининграде: грузчики, разнорабочие, комплектовщики, операторы линий. Сбор заявки на смену, подбор профессий и сравнение форматов работы.',
    nav: 'home', bodyClass: 'page-home', og: 'hero-team-1024.webp', jsonld: true,
  },
  {
    file: 'services.html', layout: 'services.html',
    title: 'Услуги кадрового агентства — аутсорсинг и аутстаффинг | РусРесурс',
    desc: 'Чем отличается аутсорсинг от аутстаффинга, что входит в услугу, как выбрать формат под задачу. Рабочий персонал по договору в Калининграде.',
    nav: 'services', bodyClass: 'page-services', og: 'service-outsourcing.jpg',
  },
  {
    file: 'outsourcing.html', layout: 'outsourcing.html',
    title: 'Аутсорсинг персонала в Калининграде — работы под ключ | РусРесурс',
    desc: 'Аутсорсинг рабочего персонала: мы оформляем людей, ставим задачи и отвечаем за результат. Смены на складе, производстве, стройке.',
    nav: 'services', bodyClass: 'page-outsourcing', og: 'service-outsourcing.jpg',
  },
  {
    file: 'outstaffing.html', layout: 'outstaffing.html',
    title: 'Аутстаффинг персонала в Калининграде — аренда сотрудников | РусРесурс',
    desc: 'Аутстаффинг: выводим оформленных сотрудников на ваш объект, кадровый учёт и налоги берём на себя. Договор, табель, замена в течение смены.',
    nav: 'services', bodyClass: 'page-outstaffing', og: 'service-outstaffing.jpg',
  },
  {
    file: 'industries.html', layout: 'industries.html',
    title: 'Отрасли: заводы, агро, стройка, пищепром, склады | РусРесурс',
    desc: 'Рабочий персонал для автозаводов, агрохолдингов, строительства, пищевых производств, складов и частных заказчиков в Калининградской области.',
    nav: 'services', bodyClass: 'page-industries', og: 'industry-auto.jpg',
  },
  {
    file: 'personnel.html', layout: 'personnel.html',
    title: 'Рабочие специальности — кого выводим на объекты | РусРесурс',
    desc: 'Грузчики, комплектовщики, разнорабочие, операторы линий, уборщики. Минимальный заказ — от 4 часов. Выберите профессию и оставьте заявку.',
    nav: 'services', bodyClass: 'page-personnel', og: 'hero-main.jpg',
  },
  {
    file: 'prices.html', layout: 'prices.html',
    title: 'Заявка на смену — соберите состав персонала онлайн | РусРесурс',
    desc: 'Соберите состав смены по рабочим специальностям, укажите график и контакты — заявка уйдёт менеджеру «РусРесурс».',
    nav: 'prices', bodyClass: 'page-prices', og: 'hero-main.jpg',
  },
  {
    file: 'about.html', layout: 'about.html',
    title: 'О компании «РусРесурс» — кадровое агентство с 2018 года',
    desc: 'Работаем с 2018 года, 647 человек в штате, более 21 000 выходов на объекты. Лицензированное кадровое агентство в Калининграде.',
    nav: 'about', bodyClass: 'page-about', og: 'about-team.jpg',
  },
  {
    file: 'vacancies.html', layout: 'vacancies.html',
    title: 'Вакансии — работа в Калининграде с официальным оформлением | РусРесурс',
    desc: 'Грузчики, комплектовщики, операторы линий, уборщики: работа на складах, производствах и стройках Калининграда. Выплаты два раза в месяц, оформление по ТК.',
    nav: 'vacancies', bodyClass: 'page-vacancies', og: 'forklift.jpg',
  },
  {
    file: 'cases.html', layout: 'cases.html',
    title: 'Кейсы: как РусРесурс закрывал смены на заводе, в агро и на стройке',
    desc: 'Как мы закрывали смены на автозаводе, агрохолдинге, стройке и пищевом производстве: задача, решение и результат.',
    nav: 'cases', bodyClass: 'page-reviews', og: 'case-1.jpg',
  },
  {
    file: 'blog.html', layout: 'blog.html',
    title: 'Блог о персонале, аутсорсинге и аутстаффинге | РусРесурс',
    desc: 'Практические статьи: как выбрать подрядчика, рассчитать смену, укомплектовать сезон и пройти санитарный контроль.',
    nav: 'blog', bodyClass: 'page-blog', og: 'blog-contract.jpg',
  },
  {
    file: 'faq.html', layout: 'faq.html',
    title: 'Вопросы и ответы — договор, сроки, оплата, замены | РусРесурс',
    desc: 'Ответы на частые вопросы о выводе персонала: сроки, минимальный заказ, документы, оплата, замены, трудоустройство.',
    nav: 'faq', bodyClass: 'page-faq', og: 'hero-main.jpg',
  },
  {
    file: 'contacts.html', layout: 'contacts.html',
    title: 'Контакты — Калининград, Московский проспект, 44 | РусРесурс',
    desc: 'Офис в БЦ «Балтийский», Московский проспект, 44, 7 этаж, офис 702. Телефон, email, WhatsApp, Telegram, форма заявки.',
    nav: 'contacts', bodyClass: 'page-contacts', og: 'office.jpg', jsonld: true,
  },
  {
    file: 'privacy.html', layout: 'privacy.html',
    title: 'Политика конфиденциальности — РусРесурс',
    desc: 'Как мы обрабатываем и защищаем персональные данные, которые вы оставляете на сайте.',
    nav: '', bodyClass: 'page-legal', og: 'office.jpg',
  },
  {
    file: '404.html', layout: '404.html',
    title: 'Страница не найдена — РусРесурс',
    desc: 'Такой страницы нет. Вернитесь на главную или позвоните нам — подскажем, где искать.',
    nav: '', bodyClass: 'page-404', og: 'hero-main.jpg',
  },
];

const tokenMap = {
  '{{PROFESSIONS_6}}': professionsGrid(professions.slice(0, 6)),
  '{{PROFESSIONS_FULL}}': professionsGrid(professions),
  '{{PROFESSION_FILTERS}}': professionFilters(),
  '{{CREW_BUILDER}}': crewBuilder(),
  '{{CREW_BUILDER_H1}}': crewBuilder('h1'),
  '{{HOW_SCHEME}}': read('layout/how-scheme.html').trim(),
  '{{INDUSTRIES}}': industriesGrid(),
  '{{CASES_3}}': casesGrid(3),
  '{{CASES_ALL}}': casesGrid(4),
  '{{REVIEWS}}': reviewsSlider(),
  '{{FAQ_HOME}}': faqHome(),
  '{{FAQ_FULL}}': faqFull(),
  '{{FAQ_NAV}}': faqNav(),
  '{{VACANCIES}}': vacanciesList(),
  '{{VACANCY_FILTERS}}': vacancyFilters(),
  '{{BLOG_3}}': blogCards(3),
  '{{BLOG_ALL}}': blogCards(articles.length, true),
  '{{BLOG_FILTERS}}': blogFilters(),
  '{{ORDER_MODAL}}': '',
  '{{SHIFT_HERO}}': read('layout/shift-hero.html').trim(),
  '{{TICKER}}': ticker(),
  '{{SEND_PANEL}}': sendPanel(),
  '{{LANDING_LINKS}}': landingLinks(),
  '{{BODY_START}}': bodyStart,
  '{{CALL_MODAL}}': callModal(),
  '{{ICON_SPRITE}}': `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="i-wa" viewBox="0 0 24 24"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></symbol><symbol id="i-phone" viewBox="0 0 24 24"><path fill="currentColor" d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></symbol><symbol id="i-tg" viewBox="0 0 24 24"><path fill="currentColor" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></symbol></svg>`,
  '{{TEAM_CARDS}}': teamCards(),
  '{{CALL_LINKS}}': callLinks(),
  '{{STAT_STAFF}}': String(site.stats.staff),
  '{{STAT_STAFF_FMT}}': site.stats.staff.toLocaleString('ru-RU'),
  '{{STAT_PROVIDED}}': String(site.stats.provided),
  '{{STAT_PROVIDED_FMT}}': site.stats.provided.toLocaleString('ru-RU'),
  '{{STAT_LIVE}}': `data-live-rate="${site.stats.providedPerDay}" data-live-from="${site.stats.statsDate}"`,
};

const layoutTemplate = read('layout/base.html');

function renderLayout({ title, desc, file, bodyClass, og, content, schema = '', robots = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1' }) {
  const canonical = `${site.url}/${file === 'index.html' ? '' : file}`;
  const ogImage = `${site.url}/assets/img/${og || 'og-rusresurs.jpg'}`;
  let html = layoutTemplate
    .replaceAll('{{TITLE}}', esc(title))
    .replaceAll('{{DESCRIPTION}}', esc(desc))
    .replaceAll('{{CANONICAL}}', canonical)
    .replaceAll('{{OG_IMAGE}}', ogImage)
    .replaceAll('{{BODY_CLASS}}', bodyClass || '')
    .replaceAll('{{HEADER}}', header)
    .replaceAll('{{FOOTER}}', footer)
    .replaceAll('{{ORDER_MODAL}}', orderModal())
    .replaceAll('{{CONTENT}}', content)
    .replaceAll('{{EXTRA_SCRIPTS}}', '')
    .replaceAll('{{HEAD_EXTRA}}', headExtra(robots))
    .replaceAll('{{PRELOAD}}', '<link rel="preload" href="assets/fonts/inter-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="assets/fonts/oswald-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>');

  html = html.replace('{{JSONLD}}', schema);

  for (const [k, v] of Object.entries(common)) html = html.split(k).join(v);
  for (const [k, v] of Object.entries(tokenMap)) html = html.split(k).join(v);
  return html;
}

/* ---------- build ---------- */

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const l of landings) {
  pages.push({
    file: l.file, title: l.title, desc: l.desc, crumb: l.crumb, nav: 'vacancies',
    bodyClass: 'page-landing', og: 'og-rusresurs.jpg', content: landingContent(l),
    extra: [faqNode(l.faq)],
  });
}

for (const page of pages) {
  const content = page.content ?? read(`pages/${page.layout}`).replaceAll('{{JSONLD}}', '');
  const extra = page.extra ? [...page.extra] : [];
  if (page.file === 'index.html') extra.push(faqNode(faq.flatMap((g) => g.items).slice(0, 5).map((i) => [i.q, i.a])));
  if (page.file === 'faq.html') extra.push(faqNode(faq.flatMap((g) => g.items).map((i) => [i.q, i.a])));
  if (page.file === 'vacancies.html') extra.push(...vacancies.map(jobNode));
  const noindex = page.file === '404.html';
  const html = renderLayout({
    title: page.title, desc: page.desc, file: page.file,
    bodyClass: page.bodyClass, og: 'og-rusresurs.jpg', content,
    schema: noindex ? '' : schemaFor(page, extra),
    robots: noindex ? 'noindex,follow' : undefined,
  });
  fs.writeFileSync(path.join(dist, page.file), html);
}

const articleTemplate = read('pages/article.html');
for (const a of articles) {
  const body = read(`articles/${a.slug}.html`);
  const content = articleTemplate
    .replaceAll('{{A_TITLE}}', esc(a.title))
    .replaceAll('{{A_EXCERPT}}', esc(a.excerpt))
    .replaceAll('{{A_CATEGORY}}', esc(a.category))
    .replaceAll('{{A_DATE_LABEL}}', esc(a.dateLabel))
    .replaceAll('{{A_DATE_ISO}}', a.date)
    .replaceAll('{{A_READ}}', esc(a.read))
    .replaceAll('{{A_COVER}}', a.cover)
    .replaceAll('{{A_COVER_ALT}}', esc(a.coverAlt))
    .replaceAll('{{A_BODY}}', body);
  const html = renderLayout({
    title: `${a.title} — РусРесурс`,
    desc: a.excerpt,
    file: `blog-${a.slug}.html`,
    bodyClass: 'page-article',
    og: a.cover,
    content,
    schema: schemaFor({ file: `blog-${a.slug}.html`, title: `${a.title} — РусРесурс`, desc: a.excerpt, crumb: a.title }, [{
      '@type': 'BlogPosting',
      headline: a.title,
      description: a.excerpt,
      image: `${site.url}/assets/img/${a.cover}`,
      datePublished: a.date,
      dateModified: a.date,
      inLanguage: 'ru-RU',
      mainEntityOfPage: `${site.url}/blog-${a.slug}.html`,
      author: { '@id': orgId },
      publisher: { '@id': orgId },
    }]),
  });
  fs.writeFileSync(path.join(dist, `blog-${a.slug}.html`), html);
}

/* assets */
const copyDir = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else if (entry.isFile()) fs.copyFileSync(source, target);
  }
};

fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
copyDir(path.join(src, 'assets', 'css'), path.join(dist, 'assets', 'css'));
copyDir(path.join(src, 'assets', 'js'), path.join(dist, 'assets', 'js'));
copyDir(path.join(src, 'fonts'), path.join(dist, 'assets', 'fonts'));
fs.mkdirSync(path.join(dist, 'assets', 'img'), { recursive: true });
for (const f of fs.readdirSync(path.join(src, 'img'))) {
  if (f.endsWith('.jpg') || f.endsWith('.svg') || f.endsWith('.png') || f.endsWith('.webp')) {
    fs.copyFileSync(path.join(src, 'img', f), path.join(dist, 'assets', 'img', f));
  }
}

buildPwa(src, dist, [...pages.map(page => page.file), ...articles.map(article => 'blog-' + article.slug + '.html')]);

/* sitemap + robots */
const prio = (f) => (f === 'index.html' ? '1.0' : /^(vacancies|prices|kadrovoe|podrabotka|rabota)/.test(f) ? '0.9' : '0.7');
const urls = pages.filter((p) => p.file !== '404.html').map((p) => `  <url><loc>${site.url}/${p.file === 'index.html' ? '' : p.file}</loc><lastmod>${today}</lastmod><changefreq>${/^(vacancies|index)/.test(p.file) ? 'weekly' : 'monthly'}</changefreq><priority>${prio(p.file)}</priority></url>`);
for (const a of articles) urls.push(`  <url><loc>${site.url}/blog-${a.slug}.html</loc><lastmod>${a.date}</lastmod><changefreq>yearly</changefreq><priority>0.5</priority></url>`);
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /offline.html\nDisallow: /404.html\n\nSitemap: ${site.url}/sitemap.xml\n`);
if (seo.indexNowKey) fs.writeFileSync(path.join(dist, `${seo.indexNowKey}.txt`), seo.indexNowKey);
fs.writeFileSync(path.join(dist, 'yandex_8484e0442e71bf24.html'), '<html>\n\t<head>\n\t\t<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">\n\t</head>\n\t<body>Verification: 8484e0442e71bf24</body>\n</html>');
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

console.log(`Built ${pages.length} pages + ${articles.length} articles into dist/`);

