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

    const activate = (button) => {
      if (!button || button.classList.contains('is-active')) return;
      stations.forEach((item) => item.classList.toggle('is-active', item === button));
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
    if (reduced || !document.body.classList.contains('page-home') || !mobileSnap.matches) return;

    const snapSelector = [
      '.shift-hero__copy',
      '.shift-hero__shot',
      '.shift-console',
      '.shift-hero__metrics',
      '.shift-hero__links',
      '.sec-head',
      '.split__aside',
      '.svc-row',
      '.action-prompt',
      '.ind-tile',
      '.prof-card',
      '.value-item',
      '.step',
      '.case-card',
      '.rev-card',
      '.post-card',
      '.crew-wrap',
      '.cta-band',
      '.footer',
    ].join(',');
    const snapElements = Array.from(document.querySelectorAll(snapSelector))
      .filter((el) => !el.closest('dialog, [hidden], .nav, .tabbar'))
      .filter((el) => el.getClientRects().length);
    if (snapElements.length < 2) return;

    let tracking = false;
    let triggered = false;
    let animating = false;
    let scrollToken = 0;
    let animationFrame = 0;
    let activeCorrection = null;
    let startClientY = 0;
    let startScrollY = 0;

    const stopAnimation = () => {
      scrollToken += 1;
      activeCorrection = null;
      cancelAnimationFrame(animationFrame);
      if (animating) window.scrollTo({ top: window.scrollY, behavior: 'auto' });
      animating = false;
    };

    const pointFor = (el) => {
      if (!el) return 0;
      const head = document.querySelector('.site-head');
      const offset = head ? Math.max(0, head.getBoundingClientRect().height - 10) : 0;
      const top = el.getBoundingClientRect().top + window.scrollY;
      return Math.max(0, Math.round(top - offset));
    };

    const snapPoints = () => {
      const points = [{ el: null, top: 0 }];
      snapElements.forEach((el) => points.push({ el, top: pointFor(el) }));
      points.sort((a, b) => a.top - b.top);
      return points.reduce((unique, point) => {
        const last = unique[unique.length - 1];
        if (!last || point.top - last.top > 72) unique.push(point);
        return unique;
      }, []);
    };

    const animateTo = (targetBlock) => {
      stopAnimation();
      const token = ++scrollToken;
      const resolveTarget = () => pointFor(targetBlock);
      const start = window.scrollY;
      if (Math.abs(resolveTarget() - start) < 10) return;

      animating = true;
      const duration = 520;
      const started = performance.now();
      const easeOut = (p) => 1 - Math.pow(1 - p, 4);

      const finish = () => {
        window.scrollTo({ top: resolveTarget(), behavior: 'auto' });
        animating = false;
        activeCorrection = null;
      };

      const step = (now) => {
        if (token !== scrollToken) return;
        const progress = Math.min(1, (now - started) / duration);
        const target = resolveTarget();
        window.scrollTo({ top: Math.round(start + (target - start) * easeOut(progress)), behavior: 'auto' });
        if (progress < 1) {
          animationFrame = requestAnimationFrame(step);
        } else {
          finish();
        }
      };

      activeCorrection = () => {
        if (token !== scrollToken) return;
        if (!animating && Math.abs(resolveTarget() - window.scrollY) > 4) {
          window.scrollTo({ top: resolveTarget(), behavior: tracking ? 'auto' : 'smooth' });
        }
      };

      animationFrame = requestAnimationFrame(step);
      window.setTimeout(activeCorrection, 700);
      window.setTimeout(() => {
        if (token === scrollToken && animating) finish();
      }, 900);
    };

    const findTarget = (origin, direction) => {
      const points = snapPoints();
      return direction > 0
        ? points.find((point) => point.top > origin + 18)
        : points.slice().reverse().find((point) => point.top < origin - 18);
    };

    const beginSnap = (event, direction) => {
      const target = findTarget(startScrollY, direction);
      if (!target) return;
      triggered = true;
      if (event.cancelable) event.preventDefault();
      animateTo(target.el);
    };

    window.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) return;
      if (event.target.closest('dialog, input, textarea, select, [data-track], .nav, .tabbar, .crew-wrap')) return;
      if (document.body.classList.contains('nav-open')) return;

      stopAnimation();
      tracking = true;
      triggered = false;
      startClientY = event.touches[0].clientY;
      startScrollY = window.scrollY;
    }, { passive: true });

    window.addEventListener('touchmove', (event) => {
      if (!tracking || event.touches.length !== 1) return;
      const movement = startClientY - event.touches[0].clientY;
      if (!triggered && Math.abs(movement) >= 32) {
        beginSnap(event, movement > 0 ? 1 : -1);
      }
      if (triggered && event.cancelable) event.preventDefault();
    }, { passive: false });

    window.addEventListener('touchend', () => {
      tracking = false;
      triggered = false;
      if (activeCorrection) window.setTimeout(activeCorrection, 90);
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      tracking = false;
      triggered = false;
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (!mobileSnap.matches) {
        tracking = false;
        triggered = false;
        stopAnimation();
      }
    });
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
