(function () {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hero = document.querySelector('[data-shift-console]');
  const consoleEl = hero && hero.querySelector('[data-console]');

  if (hero && consoleEl) {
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
  }

  const magneticScroll = () => {
    const mobileSnap = window.matchMedia('(max-width: 760px) and (pointer: coarse)');
    if (!document.body.classList.contains('page-home') || !mobileSnap.matches) return;

    const blocks = Array.from(document.querySelectorAll('.main > section'));
    if (blocks.length < 2) return;

    let tracking = false;
    let pending = false;
    let animating = false;
    let scrollToken = 0;
    let snapTimer = 0;
    let startClientY = 0;
    let startScrollY = 0;
    let lastTouchDelta = 0;

    const stopAnimation = () => {
      scrollToken += 1;
      if (animating) window.scrollTo({ top: window.scrollY, behavior: 'auto' });
      animating = false;
    };

    const pointFor = (block, index) => {
      if (index === 0) return 0;
      const head = document.querySelector('.site-head');
      const offset = head ? Math.max(0, head.getBoundingClientRect().height - 8) : 0;
      const top = block.getBoundingClientRect().top + window.scrollY;
      return Math.max(0, Math.round(top - offset));
    };

    const snapPoints = () => blocks
      .map((block, index) => ({ block, top: pointFor(block, index) }))
      .sort((a, b) => a.top - b.top);

    const animateTo = (targetBlock) => {
      stopAnimation();
      const token = ++scrollToken;
      const targetIndex = blocks.indexOf(targetBlock);
      const resolveTarget = () => pointFor(targetBlock, targetIndex);
      if (Math.abs(resolveTarget() - window.scrollY) < 10) return;

      animating = true;
      window.scrollTo({ top: resolveTarget(), behavior: 'smooth' });

      window.setTimeout(() => {
        if (token !== scrollToken || tracking) return;
        if (Math.abs(resolveTarget() - window.scrollY) > 28) {
          window.scrollTo({ top: resolveTarget(), behavior: 'smooth' });
        }
      }, 650);

      window.setTimeout(() => {
        if (token === scrollToken) animating = false;
      }, 950);
    };

    const completeSnap = () => {
      if (!pending || tracking) return;
      pending = false;

      const scrollDelta = window.scrollY - startScrollY;
      const direction = Math.abs(scrollDelta) > 4
        ? Math.sign(scrollDelta)
        : (lastTouchDelta < 0 ? 1 : -1);
      const points = snapPoints();
      const target = direction > 0
        ? points.find((point) => point.top > startScrollY + 24)
        : points.slice().reverse().find((point) => point.top < startScrollY - 24);

      if (!target) return;
      if (direction > 0 && window.scrollY > target.top + 90) return;
      if (direction < 0 && window.scrollY < target.top - 90) return;
      animateTo(target.block);
    };

    const scheduleSnap = () => {
      clearTimeout(snapTimer);
      snapTimer = setTimeout(completeSnap, 125);
    };

    window.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) return;
      if (event.target.closest('dialog, input, textarea, select, [data-track], .nav, .tabbar')) return;
      if (document.body.classList.contains('nav-open')) return;

      stopAnimation();
      clearTimeout(snapTimer);
      tracking = true;
      pending = false;
      startClientY = event.touches[0].clientY;
      startScrollY = window.scrollY;
      lastTouchDelta = 0;
    }, { passive: true });

    window.addEventListener('touchmove', (event) => {
      if (!tracking || event.touches.length !== 1) return;
      lastTouchDelta = event.touches[0].clientY - startClientY;
    }, { passive: true });

    window.addEventListener('touchend', (event) => {
      if (!tracking) return;
      tracking = false;
      if (event.changedTouches.length) {
        lastTouchDelta = event.changedTouches[0].clientY - startClientY;
      }

      const distance = Math.abs(lastTouchDelta);
      const freeScrollDistance = Math.min(260, window.innerHeight * 0.34);
      if (distance < 18 || distance > freeScrollDistance) return;

      pending = true;
      scheduleSnap();
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
      tracking = false;
      pending = false;
      clearTimeout(snapTimer);
    }, { passive: true });

    window.addEventListener('scroll', () => {
      if (!animating && pending && !tracking) scheduleSnap();
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (!mobileSnap.matches) {
        pending = false;
        tracking = false;
        clearTimeout(snapTimer);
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

      if (consoleEl) {
        gsap.from(consoleEl, {
          y: 34,
          opacity: 0,
          scale: 0.975,
          duration: 1.05,
          delay: 0.16,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      if (window.ScrollTrigger) {
        const heroImage = document.querySelector('.shift-hero__media img');
        if (heroImage) {
          gsap.to(heroImage, {
            scale: 1.12,
            yPercent: 5,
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
