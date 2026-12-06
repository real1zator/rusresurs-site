(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const consoleEl = document.querySelector('[data-console]');

  if (consoleEl) {
    const stations = Array.from(consoleEl.querySelectorAll('.station'));
    const fields = {
      kicker: consoleEl.querySelector('[data-station-kicker]'),
      title: consoleEl.querySelector('[data-station-title]'),
      text: consoleEl.querySelector('[data-station-text]'),
      crew: consoleEl.querySelector('[data-station-crew]'),
      rate: consoleEl.querySelector('[data-station-rate]'),
    };

    const nodeSets = Array.from(consoleEl.querySelectorAll('.shift-console__plan')).map((svg) => Array.from(svg.querySelectorAll('.plan-node')));
    const mark = (index) => {
      nodeSets.forEach((nodes) => nodes.forEach((node, i) => {
        node.classList.toggle('is-on', i === index);
        node.classList.toggle('is-done', i < index);
      }));
      consoleEl.style.setProperty('--step', index);
    };
    mark(Math.max(0, stations.findIndex((item) => item.classList.contains('is-active'))));

    const activate = (button) => {
      if (!button || button.classList.contains('is-active')) return;
      stations.forEach((item) => item.classList.toggle('is-active', item === button));
      mark(stations.indexOf(button));
      if (fields.kicker) fields.kicker.textContent = button.dataset.kicker || '';
      if (fields.title) fields.title.textContent = button.dataset.title || '';
      if (fields.text) fields.text.textContent = button.dataset.text || '';
      if (fields.crew) fields.crew.textContent = button.dataset.crew || '';
      if (fields.rate) fields.rate.textContent = button.dataset.rate || '';
      if (!reduced && window.gsap) {
        window.gsap.fromTo('.shift-console__readout', { opacity: 0.45, y: 8 }, { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out', overwrite: true });
      }
    };

    stations.forEach((button) => {
      button.addEventListener('click', () => activate(button));
      button.addEventListener('focus', () => activate(button));
      if (finePointer) button.addEventListener('mouseenter', () => activate(button));
    });

    // автопоказ этапов, пока пользователь сам не взял управление
    if (!reduced && stations.length > 1 && 'IntersectionObserver' in window) {
      const readout = consoleEl.querySelector('.shift-console__readout');
      let timer = 0;
      let visible = false;
      let hovered = false;
      let stopped = false;
      const next = () => {
        const i = stations.findIndex((item) => item.classList.contains('is-active'));
        activate(stations[(i + 1) % stations.length]);
      };
      const sync = () => {
        clearInterval(timer);
        timer = 0;
        const on = visible && !hovered && !stopped && !document.hidden;
        consoleEl.classList.toggle('is-auto', on);
        if (on) timer = setInterval(next, 3600);
      };
      const stop = () => {
        if (stopped) return;
        stopped = true;
        if (readout) readout.setAttribute('aria-live', 'polite');
        sync();
      };
      if (readout) readout.setAttribute('aria-live', 'off');
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.35 }).observe(consoleEl);
      document.addEventListener('visibilitychange', sync);
      ['pointerdown', 'keydown', 'focusin'].forEach((type) => consoleEl.addEventListener(type, stop));
      consoleEl.addEventListener('mouseenter', () => { hovered = true; sync(); });
      consoleEl.addEventListener('mouseleave', () => { hovered = false; sync(); });
    }
  }

  const magneticScroll = () => {
    const mobileSnap = window.matchMedia('(max-width: 760px) and (pointer: coarse)');
    if (reduced || !document.body.classList.contains('page-home')) return;
    const sync = () => document.documentElement.classList.toggle('snap-home', mobileSnap.matches);
    sync();
    mobileSnap.addEventListener('change', sync);
  };

  magneticScroll();

  if (!reduced && window.gsap) {
    const gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    if (document.body.classList.contains('page-home')) {
      gsap.from('.shift-hero__copy > *', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.075,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (window.ScrollTrigger) {
        const heroImage = document.querySelector('.shift-hero__shot img');
        if (heroImage) {
          gsap.to(heroImage, {
            scale: 1.06,
            yPercent: 2,
            ease: 'none',
            scrollTrigger: {
              trigger: '.shift-hero',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }

        gsap.utils.toArray('.page-home .svc-row__media img, .page-home .ind-tile img').forEach((img) => {
          const row = img.closest('.svc-row, .ind-tile');
          if (!row) return;
          gsap.fromTo(img, { yPercent: -5, scale: 1.08 }, {
            yPercent: 5,
            scale: 1.08,
            ease: 'none',
            scrollTrigger: {
              trigger: row,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          });
        });

        gsap.utils.toArray('.page-home .sec-head__title, .page-home .sub-head .sec-head__title').forEach((title) => {
          gsap.fromTo(title, { y: 22, opacity: 0.42 }, {
            y: 0,
            opacity: 1,
            duration: 0.78,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: title,
              start: 'top 88%',
              once: true,
            },
          });
        });
      }
    }

    const modal = document.getElementById('order-modal');
    if (modal) {
      const animateModal = () => {
        if (!modal.open) return;
        const box = modal.querySelector('.modal__box');
        if (!box) return;
        gsap.fromTo(box, { y: 26, opacity: 0, scale: 0.975 }, { y: 0, opacity: 1, scale: 1, duration: 0.48, ease: 'power3.out' });
      };
      new MutationObserver(animateModal).observe(modal, { attributes: true, attributeFilter: ['open'] });
    }
  }
})();
