/* Williams · interactie. Werkt ook zonder GSAP; beweging is een laag erbovenop.
   Geen scroll-listeners op window: ScrollTrigger en IntersectionObserver doen het werk. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const hasG = !!(window.gsap && window.ScrollTrigger) && !reduce;
  const body = document.body;
  if (hasG) document.documentElement.classList.add('js');
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (hasG) gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && hasG) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Scrollsnelheid (voor de fotostrook) ---------- */
  let velocity = 0;
  if (hasG) ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => { velocity = self.getVelocity(); } });

  /* Klein woordmerk verschijnt zodra het grote uit beeld is (zoals in de schets) */
  const heroMark = $('.hero-mark');
  if (heroMark) new IntersectionObserver(([e]) => body.classList.toggle('show-mark', !e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(heroMark);

  /* ---------- Menu uit de schets: hamburger klapt de links open, Werk opent het submenu ---------- */
  const burger = $('.burger'), sub = $('#sub'), werkBtn = $('.nav-werk'), lang = $('.lang');
  const closeMenus = () => {
    body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false');
    sub.hidden = true; werkBtn.setAttribute('aria-expanded', 'false');
    lang.classList.remove('open'); lenis && lenis.start();
  };
  burger.addEventListener('click', () => {
    const open = !body.classList.contains('menu-open');
    closeMenus();
    if (open) { body.classList.add('menu-open'); burger.setAttribute('aria-expanded', 'true'); if (innerWidth <= 900) lenis && lenis.stop(); }
  });
  /* Desktop: Werk klapt open als paneel onder de knop, over de pagina heen. Mobiel: volledig scherm binnen het menu. */
  const closeSub = () => { sub.hidden = true; werkBtn.setAttribute('aria-expanded', 'false'); };
  werkBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (e.pointerType === 'mouse' && innerWidth > 900 && !sub.hidden) return;
    const open = sub.hidden; sub.hidden = !open; werkBtn.setAttribute('aria-expanded', open);
    if (innerWidth > 900) { if (open) sub.style.setProperty('--sub-x', Math.max(8, werkBtn.getBoundingClientRect().left - 22) + 'px'); }
    else lenis && (open ? lenis.stop() : lenis.start());
  });
  /* Desktop met muis: openen bij hover, sluiten kort nadat de muis knop en paneel verlaat (klik blijft werken voor toetsenbord en touch) */
  let subT;
  const openSub = () => { clearTimeout(subT); if (!sub.hidden) return; sub.hidden = false; werkBtn.setAttribute('aria-expanded', 'true'); sub.style.setProperty('--sub-x', Math.max(8, werkBtn.getBoundingClientRect().left - 22) + 'px'); };
  const hoverOk = e => e.pointerType === 'mouse' && innerWidth > 900;
  [werkBtn, sub].forEach(el => {
    el.addEventListener('pointerenter', e => { if (hoverOk(e)) openSub(); });
    el.addEventListener('pointerleave', e => { if (hoverOk(e)) { clearTimeout(subT); subT = setTimeout(closeSub, 250); } });
  });
  document.addEventListener('click', e => { if (innerWidth > 900 && !sub.hidden && !sub.contains(e.target)) closeSub(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sub.hidden) { closeSub(); werkBtn.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 900 && !sub.hidden) closeSub(); });
  sub.addEventListener('click', e => { if (e.target.tagName === 'A') closeMenus(); });
  $('.lang-b').addEventListener('click', e => { e.stopPropagation(); const o = lang.classList.toggle('open'); $('.lang-b').setAttribute('aria-expanded', o); });
  $$('.lang li a').forEach(el => el.addEventListener('click', () => { $('.lang-cur').textContent = el.dataset.short; $$('.lang li a').forEach(o => o.toggleAttribute('aria-current', o === el)); lang.classList.toggle('open', false); }));
  document.addEventListener('click', e => { if (!lang.contains(e.target)) lang.classList.toggle('open', false); });

  /* ---------- Intro: het woordmerk bouwt op ---------- */
  const logo = $('.hm-word img');
  if (logo && hasG) {
    const first = !store.get('intro'); store.set('intro', 1);
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .fromTo(logo, { clipPath: 'inset(0 100% 0 0)', x: -24 }, { clipPath: 'inset(0 0% 0 0)', x: 0, duration: first ? 1.6 : 1, delay: first ? .2 : 0, ease: 'expo.inOut' })
      .from('.strip .st-cell', { y: 60, opacity: 0, duration: 1.4, stagger: .05 }, '-=1.1');
  }

  /* ---------- Fotostrook: drijft in eigen tempo, reageert op scrollsnelheid, pauze onder de muis.
     Wie sneller wil: slepen, horizontaal swipen (trackpad/touch) of de pijlen. Daarna zakt het terug naar het rustige tempo. ---------- */
  $$('.strip').forEach(strip => {
    const track = $('.st-track', strip);
    let x = 0, half = 0, hover = false, visible = false, speed = 0, hold = 0;
    let drag = null, moved = 0;
    const measure = () => { half = track.scrollWidth / 2; };
    measure(); new ResizeObserver(measure).observe(track);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(strip);
    strip.addEventListener('mouseenter', () => hover = true);
    strip.addEventListener('mouseleave', () => hover = false);
    const wrap = () => { if (half) { while (x <= -half) x += half; while (x > 0) x -= half; } };
    const paint = () => { wrap(); track.style.transform = `translate3d(${x}px,0,0)`; };

    /* Slepen / swipen */
    strip.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('.st-nav')) return;
      drag = { id: e.pointerId, x: e.clientX, last: e.clientX, t: performance.now(), v: 0, cap: false }; moved = 0;
    });
    strip.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.last, now = performance.now();
      moved += Math.abs(dx);
      if (!drag.cap && moved > 6) { drag.cap = true; strip.setPointerCapture(e.pointerId); strip.classList.add('is-drag'); }
      if (!drag.cap) return;
      x += dx; paint();
      drag.v = dx / Math.max(1, now - drag.t) * 16.7; drag.last = e.clientX; drag.t = now;
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.cap) speed = -drag.v; /* worp: loopt uit en zakt terug naar het tempo */
      drag = null; strip.classList.remove('is-drag');
    };
    strip.addEventListener('pointerup', end); strip.addEventListener('pointercancel', end);
    strip.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);

    /* Horizontaal scrollen op trackpad of shift+wiel */
    strip.addEventListener('wheel', e => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!dx) return;
      e.preventDefault(); x -= dx; speed = 0; paint();
    }, { passive: false });

    /* Pijlen: klik = een duw, ingedrukt houden = doorspoelen */
    $$('.st-b', strip).forEach(btn => {
      const dir = +btn.dataset.dir;
      btn.addEventListener('pointerdown', () => { hold = dir; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, () => { hold = 0; }));
      btn.addEventListener('click', () => { if (reduce) { x -= dir * $('.st-cell', strip).offsetWidth; paint(); } else speed += dir * 16; });
    });

    if (reduce) return; /* geen drift, maar slepen, swipen en pijlen werken wel */
    const tick = () => {
      if (visible && half) {
        const target = hold ? hold * 14 : (hover ? 0 : 0.45) + velocity / 500;
        if (!drag || !drag.cap) {
          speed += (target - speed) * (hold ? 0.12 : 0.05);
          x -= speed; paint();
        }
      }
      velocity *= 0.92;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- Op ware grootte: de maatlat volgt het werk in beeld ---------- */
  const scItems = $$('.sc-item'), fill = $('.sc-ruler .ruler-fill');
  if (scItems.length && fill) {
    const lab = $('span', fill);
    fill.style.setProperty('--h', '0%');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      fill.style.setProperty('--h', (e.target.dataset.h / 10) + '%'); lab.textContent = e.target.dataset.label;
    }), { rootMargin: '-45% 0px -45% 0px' });
    scItems.forEach(it => io.observe(it));
  }

  /* ---------- Proces: de stap in beeld licht op ---------- */
  const prNav = $$('.pr-nav li');
  if (prNav.length) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const i = $$('.pr-step').indexOf(e.target); prNav.forEach((li, k) => li.classList.toggle('is-on', k === i));
    }), { rootMargin: '-45% 0px -45% 0px' });
    $$('.pr-step').forEach(s => io.observe(s));
    prNav[0].classList.add('is-on');
  }

  /* ---------- Reveals en parallax: enkel waar het de volgorde vertelt ---------- */
  if (hasG) {
    $$('.sc-item, .pr-step, .moments li, .pg-sw, .pg-story, .pg-how li, .pg-quote, .pg-ov-txt, .pg-next').forEach(el => {
      el.classList.add('rv');
      ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }) });
    });
    $$('.sct, .gw, .ct-cell, .rf-i, .wh-grid figure, .pg-g, .pg-case-i, .pg-moments figure, .pg-cat-img, .pg-up figure, .pg-year figure').forEach(el => {
      gsap.fromTo(el, { clipPath: 'inset(12% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    $$('.sct').forEach(el => gsap.to(el, { yPercent: -(parseFloat(el.dataset.speed) || .2) * 40, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.sc-img img, .pg-op-img img, .pg-ct-img img').forEach(img => gsap.fromTo(img, { scale: 1.1 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.pg h1').forEach(h => {
      const words = h.textContent.trim().split(/\s+/);
      h.innerHTML = words.map(w => `<span style="display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.25em;margin-bottom:-.25em"><span style="display:inline-block">${w}</span></span>`).join(' ');
      /* Ruimte onder elk woord zodat g, j, p en y niet afgesneden worden; na de animatie valt de afsnijding helemaal weg */
      gsap.from($$('span > span', h), { yPercent: 108, duration: 1.2, ease: 'expo.out', stagger: .07, delay: .05, onComplete: () => $$(':scope > span', h).forEach(s => s.style.overflow = 'visible') });
    });
    const fw = $('.ft-word');
    if (fw) gsap.fromTo(fw, { yPercent: 30 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.ft', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ---------- Werk: filter. Dezelfde spreiding als spreadStyle() in build.mjs ---------- */
  const spreadEl = $('.pg-werk .pg-spread');
  if (spreadEl) {
    const SPREAD = [[1, 0], [8, 1], [3, 2], [9, 0], [1, 3], [6, 1]];
    const items = $$('.pg-sw', spreadEl);
    const relayout = () => items.filter(el => !el.classList.contains('is-out')).forEach((el, k) => {
      const [start, drop] = SPREAD[k % SPREAD.length];
      const span = el.dataset.wide === '1' ? 5 : (k % 2 ? 3 : 4);
      el.style.gridColumn = `${Math.min(start, 13 - span)}/span ${span}`; el.style.setProperty('--drop', drop);
    });
    $$('[data-f]').forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.f;
      $$('[data-f]').forEach(o => o.setAttribute('aria-pressed', o === b));
      items.forEach(el => el.classList.toggle('is-out', f !== 'alle' && !el.dataset.cats.split(' ').includes(f)));
      relayout(); hasG && ScrollTrigger.refresh();
      if (hasG) gsap.fromTo(items.filter(el => !el.classList.contains('is-out')), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9, stagger: .03, ease: 'expo.out' });
    }));
  }

  /* ---------- Werk: filter en weergave (oude wand, niet meer in gebruik) ---------- */
  const wall = $('.wall'), lineup = $('.lineup');
  if (wall) {
    let filter = 'alle';
    const apply = () => { $$('[data-cats]').forEach(el => el.classList.toggle('is-out', filter !== 'alle' && !el.dataset.cats.split(' ').includes(filter))); hasG && ScrollTrigger.refresh(); };
    $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.filter; $$('[data-filter]').forEach(o => o.setAttribute('aria-pressed', o === b)); apply();
      if (hasG) gsap.fromTo('.wa:not(.is-out), .os:not(.is-out)', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, stagger: .02, ease: 'expo.out' });
    }));
    const setView = v => {
      $$('[data-view]').forEach(o => o.setAttribute('aria-pressed', o.dataset.view === v));
      wall.hidden = v !== 'wand'; lineup.hidden = v !== 'schaal'; store.set('view', v);
      if (v === 'schaal' && hasG) gsap.fromTo('.os .os-img', { scaleY: 0, transformOrigin: 'bottom' }, { scaleY: 1, duration: 1.2, stagger: .03, ease: 'expo.out' });
      hasG && ScrollTrigger.refresh();
    };
    $$('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    if (store.get('view') === 'schaal') setView('schaal');
  }
  // Slepen in horizontale rijen
  $$('.lu-track, .mk-row').forEach(r => {
    let down = false, sx = 0, sl = 0, moved = false;
    r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = r.scrollLeft; r.classList.add('drag'); r.style.scrollSnapType = 'none'; });
    r.addEventListener('pointermove', e => { if (!down) return; const d = e.clientX - sx; if (Math.abs(d) > 4) moved = true; r.scrollLeft = sl - d; });
    const up = () => { if (!down) return; down = false; r.classList.remove('drag'); r.style.scrollSnapType = ''; };
    r.addEventListener('pointerup', up); r.addEventListener('pointerleave', up);
    r.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  });

  /* ---------- Tabbladen (opdrachten, agenda) ---------- */
  $$('[role=tablist]').forEach(list => {
    const tabs = $$('[role=tab]', list);
    const select = t => {
      tabs.forEach(o => { const on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; document.getElementById(o.getAttribute('aria-controls')).hidden = !on; });
      const pan = document.getElementById(t.getAttribute('aria-controls'));
      if (hasG) gsap.fromTo(pan.children, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .8, stagger: .06, ease: 'expo.out' });
    };
    tabs.forEach((t, i) => {
      t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1;
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); select(n);
      });
    });
  });

  /* ---------- Lightbox ---------- */
  const lb = $('.lb');
  let set = [], idx = 0, lastFocus = null;
  const show = i => {
    idx = (i + set.length) % set.length;
    const b = set[idx], img = $('img', lb);
    img.src = b.dataset.full; img.alt = b.dataset.cap; $('figcaption', lb).textContent = b.dataset.cap;
    hasG && gsap.fromTo(img, { opacity: 0, scale: .98 }, { opacity: 1, scale: 1, duration: .6, ease: 'expo.out' });
  };
  $$('.zoom').forEach(b => b.addEventListener('click', () => { set = $$('.zoom'); lastFocus = b; lb.hidden = false; lenis && lenis.stop(); show(set.indexOf(b)); $('.lb-x').focus(); }));
  const closeLb = () => { lb.hidden = true; lenis && lenis.start(); lastFocus && lastFocus.focus(); };
  $('.lb-x').addEventListener('click', closeLb);
  $$('[data-open-gal]').forEach(b => b.addEventListener('click', () => $('.pg-gal .zoom').click()));
  $('.lb-p').addEventListener('click', () => show(idx - 1));
  $('.lb-n').addEventListener('click', () => show(idx + 1));
  addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMenus();
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1);
  });

  /* ---------- Video speelt enkel in beeld ---------- */
  $$('video[data-autoplay]').forEach(v => new IntersectionObserver(([e]) => { if (e.isIntersecting && !reduce) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }, { threshold: .3 }).observe(v));

  /* ---------- Formulieren (enkel frontend) ---------- */
  $$('.ask').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    $$('.ask-opt, .fld, .btn', f).forEach(el => el.hidden = true); $('.ask-ok', f).hidden = false;
  }));
  const cf = $('.cf');
  if (cf) {
    const q = new URLSearchParams(location.search).get('onderwerp');
    if (q) { const r = $(`input[name=o][value="${q}"]`, cf); if (r) r.checked = true; }
    const werk = new URLSearchParams(location.search).get('werk');
    if (werk) $('#bericht', cf).value = `Ik heb interesse in ${werk}.\n\n`;
    cf.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('input[required], textarea[required]', cf).forEach(i => {
        const bad = !i.checkValidity(); const err = i.parentElement.querySelector('.err');
        if (err) err.hidden = !bad; i.setAttribute('aria-invalid', bad); if (bad) ok = false;
      });
      if (!ok) { $('[aria-invalid=true]', cf)?.focus(); return; }
      $$(':scope > *:not(.cf-ok)', cf).forEach(el => el.hidden = true); $('.cf-ok', cf).hidden = false;
    });
  }
  const nlDone = form => { form.querySelector('div, input')?.setAttribute('hidden', ''); form.parentElement.querySelector('.nl-ok').hidden = false; store.set('nl', 1); };
  const ftNl = $('.ft-nl');
  ftNl && ftNl.addEventListener('submit', e => { e.preventDefault(); $('div', ftNl).hidden = true; $('.nl-ok', ftNl).hidden = false; store.set('nl', 1); });

  /* ---------- Nieuwsbrief-pop-up (ontwerp): verschijnt na de helft van de homepage ---------- */
  const nl = $('.nl');
  const openNl = () => { if (!nl.hidden || store.get('nl')) return; nl.hidden = false; nl.classList.add('is-in'); };
  $('.nl-x').addEventListener('click', () => { nl.hidden = true; store.set('nl', 1); });
  $('.nl-f').addEventListener('submit', e => { e.preventDefault(); e.target.hidden = true; $('.nl-ok', nl).hidden = false; store.set('nl', 1); setTimeout(() => nl.hidden = true, 2600); });
  const trigger = $('.process');
  if (trigger && !store.get('nl')) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { setTimeout(openNl, 1200); o.disconnect(); } }).observe(trigger);

  if (hasG) addEventListener('load', () => ScrollTrigger.refresh());
})();
