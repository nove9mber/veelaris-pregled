/* ==========================================================================
   VEELARIS – main.js (vanilla JS, bez biblioteka)
   ========================================================================== */

/* ---- KONTAKT BROJ: upisati kad stigne od klijenta ----------------------- */
const PHONE = '';        // npr. '385951234567' – samo znamenke, bez + i razmaka
const PHONE_LABEL = '';  // npr. '+385 95 123 4567'
/* ------------------------------------------------------------------------ */

(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const $ = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => Array.from(c.querySelectorAll(s));
  const lang = (root.lang || 'hr').slice(0, 2).toLowerCase();
  // html.fm = kretanje prisilno uključeno (probna verzija) – vidi bootScript u tools/build.mjs
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !root.classList.contains('fm');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth <= 900;
  const TAU = Math.PI * 2;

  // Unaprijed napisana poruka i obavijest – po jeziku stranice (<html lang>)
  const T = {
    hr: { msg: 'Pozdrav Veelaris, javljam se s web stranice. Želio/la bih razgovarati.', svc: 'Zanima me: ', toast: 'Broj za WhatsApp i Viber bit će dodan uskoro.' },
    de: { msg: 'Hallo Veelaris, ich melde mich über Ihre Website und würde gerne mit Ihnen sprechen.', svc: 'Mich interessiert: ', toast: 'Die Nummer für WhatsApp und Viber wird in Kürze ergänzt.' },
    sr: { msg: 'Pozdrav Veelaris, javljam se sa sajta. Želeo/la bih da razgovaramo.', svc: 'Zanima me: ', toast: 'Broj za WhatsApp i Viber biće dodat uskoro.' },
    bs: { msg: 'Pozdrav Veelaris, javljam se s web stranice. Želio/la bih razgovarati.', svc: 'Zanima me: ', toast: 'Broj za WhatsApp i Viber bit će dodan uskoro.' },
    sl: { msg: 'Pozdravljeni Veelaris, oglašam se s spletne strani. Želel/a bi se pogovoriti.', svc: 'Zanima me: ', toast: 'Številka za WhatsApp in Viber bo kmalu dodana.' },
    mk: { msg: 'Здраво Veelaris, се јавувам од веб-страницата. Би сакал/а да разговараме.', svc: 'Ме интересира: ', toast: 'Бројот за WhatsApp и Viber наскоро ќе биде додаден.' },
    en: { msg: 'Hello Veelaris, I am writing from your website and would like to talk.', svc: 'I am interested in: ', toast: 'The WhatsApp and Viber number will be added soon.' }
  }[lang] || {};

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(text) {
    if (!toastEl) return;
    $('span', toastEl).textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 4500);
  }

  /* ---------- WhatsApp / Viber ---------- */
  function initContact() {
    const hasPhone = /^\d{8,15}$/.test(PHONE);
    window.dataLayer = window.dataLayer || [];

    $$('[data-contact]').forEach((a) => {
      const type = a.dataset.contact;
      if (hasPhone) {
        if (type === 'wa') {
          const service = a.dataset.service;
          const text = T.msg + (service ? ' ' + T.svc + service : '');
          a.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text);
          a.target = '_blank';
          a.rel = 'noopener';
        } else {
          a.href = 'viber://chat?number=%2B' + PHONE;
        }
      }
      a.addEventListener('click', (e) => {
        window.dataLayer.push({ event: type === 'wa' ? 'click_whatsapp' : 'click_viber', service: a.dataset.service || undefined });
        if (!hasPhone) {
          e.preventDefault();
          toast(T.toast);
        }
      });
    });

    if (hasPhone && PHONE_LABEL) {
      $$('[data-phone]').forEach((el) => {
        const a = doc.createElement('a');
        a.href = 'tel:+' + PHONE;
        a.textContent = PHONE_LABEL;
        el.textContent = '';
        el.appendChild(a);
      });
    }
  }

  /* ---------- Kolačići: pristanak (spreman za Google Consent Mode v2) ---------- */
  function initConsent() {
    const KEY = 'veelaris-consent';
    const bar = $('#cookie'), dlg = $('#cookie-dlg');
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    const state = (c) => ({
      analytics_storage: c && c.analytics ? 'granted' : 'denied',
      ad_storage: c && c.marketing ? 'granted' : 'denied',
      ad_user_data: c && c.marketing ? 'granted' : 'denied',
      ad_personalization: c && c.marketing ? 'granted' : 'denied'
    });
    // Sve je zabranjeno dok posjetitelj izričito ne dopusti.
    gtag('consent', 'default', Object.assign({ wait_for_update: 500 }, state(null)));

    function read() {
      try {
        const c = JSON.parse(localStorage.getItem(KEY));
        if (c && c.v === 1 && Date.now() - c.ts < 365 * 864e5) return c; // pitamo ponovno nakon 12 mjeseci
      } catch (e) { /* nema pohrane */ }
      return null;
    }
    function apply(c) {
      gtag('consent', 'update', state(c));
      doc.dispatchEvent(new CustomEvent('veelaris:consent', { detail: c }));
    }
    function show() {
      if (!bar) return;
      bar.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('is-on')));
    }
    function hide() {
      if (!bar) return;
      bar.classList.remove('is-on');
      setTimeout(() => { bar.hidden = true; }, 320);
    }
    function save(analytics, marketing) {
      const c = { v: 1, analytics: !!analytics, marketing: !!marketing, ts: Date.now() };
      try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* privatni način */ }
      apply(c);
      hide();
      if (dlg && dlg.open) dlg.close();
    }
    function openDialog() {
      if (!dlg) return;
      const c = read() || {};
      const a = $('[name="analytics"]', dlg), m = $('[name="marketing"]', dlg);
      if (a) a.checked = !!c.analytics;
      if (m) m.checked = !!c.marketing;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    }

    doc.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cookie]');
      if (!b) return;
      const act = b.dataset.cookie;
      if (act === 'accept') save(true, true);
      else if (act === 'reject') save(false, false);
      else if (act === 'settings') openDialog();
      else if (act === 'close' && dlg) dlg.close();
      else if (act === 'save' && dlg) save($('[name="analytics"]', dlg).checked, $('[name="marketing"]', dlg).checked);
    });
    if (dlg) dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // klik na zatamnjenje

    const cur = read();
    if (cur) apply(cur);
    else {
      // Traka se pojavi tek kad posjetitelj krene skrolati (ne prekriva naslov i gumbe na vrhu), najkasnije nakon 20 s.
      // Dotad se ionako ne sprema ništa osim nužnog.
      let shown = false;
      const go = () => { if (shown) return; shown = true; removeEventListener('scroll', onScroll); show(); };
      const onScroll = () => { if (scrollY > 140) go(); };
      addEventListener('scroll', onScroll, { passive: true });
      setTimeout(go, 20000);
      onScroll();
    }
  }

  /* ---------- Uvodna animacija ---------- */
  function initIntro() {
    const intro = $('#intro');
    if (!intro) return;
    if (!root.classList.contains('intro-on')) { intro.remove(); return; }

    const OPEN_AT = 3050;   // ms – trenutak otvaranja prema stranici
    const OPEN_MS = 950;
    let done = false, cleaned = false;
    const block = (e) => e.preventDefault();

    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      root.classList.remove('intro-on');
      intro.remove();
      const wave = $('.intro__wave');
      if (wave) wave.remove();
      removeEventListener('keydown', onKey, true);
      doc.dispatchEvent(new CustomEvent('veelaris:intro-done'));
    }

    function irisPolygon(w, h, r) {
      // vanjski pravokutnik + kružni "otvor" (evenodd => rupa)
      const cx = w / 2, cy = h / 2, n = 48;
      const pts = ['0px 0px', w + 'px 0px', w + 'px ' + h + 'px', '0px ' + h + 'px', '0px 0px'];
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI / 2 - (i / n) * TAU;
        pts.push((cx + Math.cos(a) * r).toFixed(1) + 'px ' + (cy + Math.sin(a) * r).toFixed(1) + 'px');
      }
      pts.push('0px 0px');
      return 'polygon(evenodd, ' + pts.join(', ') + ')';
    }

    function open(fast) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      root.classList.add('hero-go');
      intro.classList.add('intro--out');
      intro.style.pointerEvents = 'none';

      const w = innerWidth, h = innerHeight;
      const R = Math.hypot(w, h) / 2 + 40;
      const dur = fast ? 420 : OPEN_MS;
      let anim;
      try {
        anim = intro.animate(
          { clipPath: [irisPolygon(w, h, 0.5), irisPolygon(w, h, R)] },
          { duration: dur, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards', delay: fast ? 0 : 140 }
        );
        const wave = $('.intro__wave');
        if (wave && !fast) {
          wave.animate(
            [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, offset: 0.12 }, { opacity: 0, transform: 'scale(' + (R / 100).toFixed(2) + ')' }],
            { duration: dur, easing: 'cubic-bezier(.65,0,.25,1)', delay: 140 }
          );
        }
      } catch (err) { /* stariji preglednik: samo ukloni */ }
      if (anim && anim.finished) anim.finished.then(cleanup, cleanup);
      setTimeout(cleanup, dur + 400);
    }

    function onKey(e) {
      if (e.key === 'Tab') return;
      open(true);
    }

    intro.addEventListener('click', () => open(true));
    intro.addEventListener('wheel', block, { passive: false });
    intro.addEventListener('touchmove', block, { passive: false });
    addEventListener('keydown', onKey, true);
    const timer = setTimeout(() => open(false), OPEN_AT);
  }

  /* ---------- Zaglavlje, izbornik, jezici, A+ ---------- */
  function initHeader() {
    const hdr = $('.hdr');
    const burger = $('.burger');
    const mnav = $('#mnav');
    const stage = $('.stage');
    let ticking = false;

    function onScroll() {
      ticking = false;
      const y = scrollY;
      if (hdr) hdr.classList.toggle('is-solid', y > 24);
      if (stage && !reduced && finePointer && y < innerHeight) {
        const p = y / innerHeight;
        stage.style.transform = 'translate3d(0,' + (y * 0.16).toFixed(1) + 'px,0) scale(' + (1 - p * 0.2).toFixed(3) + ')';
      }
    }
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    if (burger && mnav) {
      const setOpen = (open) => {
        burger.setAttribute('aria-expanded', String(open));
        mnav.classList.toggle('is-open', open);
        if (open) hdr.classList.add('is-solid'); else onScroll();
      };
      burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
      mnav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
      addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setOpen(false); burger.focus(); }
      });
      matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
    }

    // padajući izbornik jezika (<details>): zatvori klikom izvan njega i tipkom Esc
    $$('.langdd').forEach((d) => {
      doc.addEventListener('click', (e) => { if (d.open && !d.contains(e.target)) d.open = false; });
      d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && d.open) { d.open = false; $('summary', d).focus(); } });
    });

    const aplus = $('.aplus');
    if (aplus) {
      aplus.setAttribute('aria-pressed', String(root.classList.contains('big')));
      aplus.addEventListener('click', () => {
        const on = !root.classList.contains('big');
        root.classList.toggle('big', on);
        aplus.setAttribute('aria-pressed', String(on));
        try { localStorage.setItem('veelaris-big', on ? '1' : '0'); } catch (e) { /* privatni način */ }
      });
    }
  }

  /* ==========================================================================
     3D POZADINA
     1) duboko zvjezdano polje u perspektivi na fiksnom canvasu #sky
     2) 3D tijela (sveta geometrija, armilarna sfera, kristali): svako ima svoj
        canvas unutar elementa .bg3d, pa se pomiče zajedno sa stranicom (bez
        podrhtavanja pri skrolanju na mobitelu) – položaj i veličinu određuje CSS
     3) zvijezde padalice i čarobna prašina za kursorom
     ========================================================================== */
  function initSky() {
    const cv = $('#sky');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const GOLD = '246,220,143', AME = '196,160,255';
    const PAD = 1.3; // canvas tijela je 30 % veći od sidra (sjaj i perspektiva izlaze izvan promjera)
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, lite = false, slow = 0;
    let stars = [], shots = [], dust = [], bodies = [];
    let mx = 0, my = 0, tmx = 0, tmy = 0, sy = scrollY, psy = scrollY, vel = 0, nextShot = 2500;

    /* ----- geometrija ----- */
    const PHI = (1 + Math.sqrt(5)) / 2;
    const unit = (vs) => { const m = Math.max.apply(null, vs.map((v) => Math.hypot(v[0], v[1], v[2]))); return vs.map((v) => [v[0] / m, v[1] / m, v[2] / m]); };
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const nearEdges = (vs) => {
      let d = Infinity; const e = [];
      for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) d = Math.min(d, dist(vs[i], vs[j]));
      for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) if (dist(vs[i], vs[j]) < d * 1.02) e.push([i, j]);
      return e;
    };
    const signs = (a, b, c) => {
      const o = [];
      for (const x of a ? [a, -a] : [0]) for (const y of b ? [b, -b] : [0]) for (const z of c ? [c, -c] : [0]) o.push([x, y, z]);
      return o;
    };
    const poly = (vs, color) => { vs = unit(vs); return { v: vs, e: nearEdges(vs), dots: true, color }; };
    const circle = (v, e, cx, cz, r, n) => {
      const s = v.length;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; v.push([cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]); e.push([s + i, s + ((i + 1) % n)]); }
    };
    const ring = (r, tilt, spin, color, planet) => { const v = [], e = []; circle(v, e, 0, 0, r, 64); return { v, e, tilt, spin, color, planet }; };

    // Matrice 3×3: redoslijed rotacija Y → X → Z
    const mat = (ax, ay, az) => {
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), s2 = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
      return [
        cz * cy - sz * sx * s2, -sz * cx, cz * s2 + sz * sx * cy,
        sz * cy + cz * sx * s2, cz * cx, sz * s2 - cz * sx * cy,
        -cx * s2, sx, cx * cy
      ];
    };
    const mul = (a, b) => [
      a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
      a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
      a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]
    ];
    const tf = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];

    // Kristal: šesterokutna prizma sa šiljkom na oba kraja; vraća vrhove i plohe s vanjskim normalama
    function crystal(scale, tilt, off, squash) {
      const m = mat(tilt[0], tilt[1], tilt[2]);
      const raw = [[0, -1, 0]];
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; raw.push([Math.cos(a) * squash, -0.5, Math.sin(a) * squash]); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; raw.push([Math.cos(a) * squash, 0.62, Math.sin(a) * squash]); }
      raw.push([0, 0.86, 0]);
      const v = raw.map((p) => { const q = tf(m, p); return [q[0] * scale + off[0], q[1] * scale + off[1], q[2] * scale + off[2]]; });
      const f = [];
      const face = (idx) => {
        const a = v[idx[0]], b = v[idx[1]], c = v[idx[2]];
        let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
        const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l];
        let ctr = [0, 0, 0]; idx.forEach((i) => { ctr[0] += v[i][0] - off[0]; ctr[1] += v[i][1] - off[1]; ctr[2] += v[i][2] - off[2]; });
        if (n[0] * ctr[0] + n[1] * ctr[1] + n[2] * ctr[2] < 0) n = [-n[0], -n[1], -n[2]];
        f.push({ i: idx, n });
      };
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        face([0, 1 + i, 1 + j]); face([1 + i, 7 + i, 7 + j, 1 + j]); face([13, 7 + j, 7 + i]);
      }
      return { v, f };
    }
    function cluster(list) {
      const v = [], f = [];
      list.forEach((c) => { const k = crystal.apply(null, c), s = v.length; k.v.forEach((p) => v.push(p)); k.f.forEach((x) => f.push({ i: x.i.map((i) => i + s), n: x.n })); });
      return { v, f };
    }

    const SHAPES = {
      ico: () => ({ spin: 0.00016, parts: [poly(signs(0, 1, PHI).concat(signs(1, PHI, 0), signs(PHI, 0, 1)))] }),
      dodeca: () => ({ spin: 0.00013, parts: [poly(signs(1, 1, 1).concat(signs(0, 1 / PHI, PHI), signs(1 / PHI, PHI, 0), signs(PHI, 0, 1 / PHI)))] }),
      octa: () => ({ spin: 0.0002, parts: [poly(signs(1, 0, 0).concat(signs(0, 1, 0), signs(0, 0, 1))), Object.assign(poly(signs(1, 1, 1), AME), { scale: 0.56 })] }),
      merkaba: () => {
        const A = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], all = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
        return { spin: 0.00022, parts: [{ v: unit(A), e: all, dots: true }, { v: unit(A.map((p) => p.map((c) => -c))), e: all, dots: true, color: AME }] };
      },
      armillary: () => ({
        spin: 0.00009, tilt: 0.5,
        parts: [
          ring(1, [0.25, 0, 0.1], [0.00021, 0, 0], GOLD, 0.00042),
          ring(0.86, [1.2, 0, 0.5], [0, 0, 0.00027], GOLD, -0.0006),
          ring(0.72, [0.6, 0, -0.9], [-0.00033, 0, 0], AME, 0.0008),
          ring(0.56, [1.5, 0, 0], [0.00016, 0, 0.00038], GOLD, -0.001),
          { v: [[0, 0, 0]], e: [], core: true }
        ]
      }),
      flower: () => {
        const v = [], e = [];
        circle(v, e, 0, 0, 1, 72); circle(v, e, 0, 0, 0.333, 40);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; circle(v, e, Math.cos(a) * 0.333, Math.sin(a) * 0.333, 0.333, 40); circle(v, e, Math.cos(a + TAU / 12) * 0.577, Math.sin(a + TAU / 12) * 0.577, 0.333, 40); }
        return { spin: 0.00007, tilt: 1.05, flat: true, parts: [{ v, e }] };
      },
      halo: () => {
        const v = [];
        for (let i = 0; i < 260; i++) { const a = Math.random() * TAU, r = 0.78 + Math.random() * 0.22; v.push([Math.cos(a) * r, (Math.random() - 0.5) * 0.07, Math.sin(a) * r]); }
        return { spin: 0.0003, tilt: 1.15, parts: [{ v, e: [], pts: true }] };
      },
      crystals: () => ({
        spin: 0.00024, tilt: 0.12, crystal: true,
        parts: [cluster([
          [0.78, [0.06, 0, -0.1], [0, -0.1, 0], 0.36],
          [0.5, [0.2, 0.6, 0.52], [0.52, 0.28, 0.1], 0.34],
          [0.44, [-0.15, 1.3, -0.6], [-0.5, 0.34, -0.12], 0.34],
          [0.3, [0.5, 2.1, 0.2], [0.12, 0.5, 0.46], 0.36]
        ])]
      })
    };

    /* ----- priprema ----- */
    function buildStars() {
      const n = lite ? 110 : (small() ? 190 : 380);
      stars = [];
      for (let i = 0; i < n; i++) stars.push(newStar(Math.random()));
    }
    function newStar(z) {
      return { x: (Math.random() * 2 - 1) * 1.15, y: (Math.random() * 2 - 1) * 1.15, z: 0.07 + z * 0.93, ph: Math.random() * TAU, sp: 0.5 + Math.random() * 1.8, gold: Math.random() < 0.3, cross: Math.random() < 0.09, px: null, py: null };
    }
    function buildBodies() {
      const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
        entries.forEach((en) => { const b = bodies.find((x) => x.el === en.target); if (b) b.vis = en.isIntersecting; });
      }, { rootMargin: '140px 0px' }) : null;
      bodies = $$('.bg3d').map((el) => {
        const make = SHAPES[el.dataset.shape];
        if (!make) return null;
        const b = make();
        b.cv = doc.createElement('canvas');
        b.ctx = b.cv.getContext('2d');
        el.appendChild(b.cv);
        b.el = el; b.a = parseFloat(el.dataset.a || '0.5'); b.ry = Math.random() * TAU; b.s = 0; b.r = 0; b.size = 0; b.vis = !io;
        b.parts.forEach((p) => { p.buf = new Float32Array(p.v.length * 5); });
        if (io) io.observe(el);
        return b;
      }).filter(Boolean);
      sizeBodies();
    }
    // veličina canvasa svakog tijela prema njegovu sidru (mijenja se samo kad se sidro stvarno promijeni)
    function sizeBodies() {
      const cap = small() ? 1.5 : 2;
      bodies.forEach((b) => {
        const s = b.el.offsetWidth;
        if (!s || s === b.s) return;
        b.s = s; b.r = s / 2; b.size = s * PAD;
        const k = Math.min(devicePixelRatio || 1, cap, 1500 / b.size);
        b.cv.width = b.cv.height = Math.round(b.size * k);
        b.ctx.setTransform(k, 0, 0, k, 0, 0);
      });
    }
    function resize() {
      sizeBodies();
      const cw = cv.clientWidth || innerWidth, ch = cv.clientHeight || innerHeight;
      // Mobitel: sakrivanje adresne trake mijenja visinu prozora, ali ne i canvas (100lvh) – tada se ništa ne dira.
      if (cw !== w || ch !== h) {
        const widthChanged = cw !== w;
        w = cw; h = ch;
        dpr = Math.min(devicePixelRatio || 1, small() ? 1.5 : 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (widthChanged || !stars.length) buildStars();
      }
      if (reduced) frame(0);
    }

    /* ----- crtanje 3D tijela ----- */
    function drawBody(b, cx, cy, R, t) {
      const ctx = b.ctx, F = 3.4;
      const bm = mat((b.tilt || 0.35) + Math.sin(t * 0.00023 + b.ry) * 0.12 + my * 0.25, b.flat ? 0 : b.ry, b.flat ? b.ry * 0.5 : mx * 0.2);
      const faces = [];
      for (let pi = 0; pi < b.parts.length; pi++) {
        const p = b.parts[pi], buf = p.buf, sc = p.scale || 1;
        const m = p.tilt ? mul(bm, mat(p.tilt[0] + (p.spin ? p.spin[0] * t : 0), p.tilt[1] + (p.spin ? p.spin[1] * t : 0), p.tilt[2] + (p.spin ? p.spin[2] * t : 0))) : bm;
        const col = p.color || GOLD;
        for (let i = 0; i < p.v.length; i++) {
          const v = p.v[i], o = i * 5;
          const X = (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]) * sc, Y = (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]) * sc, Z = (m[6] * v[0] + m[7] * v[1] + m[8] * v[2]) * sc;
          const k = F / (F + Z);
          buf[o] = cx + X * R * k; buf[o + 1] = cy + Y * R * k; buf[o + 2] = Z; buf[o + 3] = k;
        }

        if (p.f) { // prozirne plohe kristala
          for (let i = 0; i < p.f.length; i++) {
            const f = p.f[i], n = tf(m, f.n);
            let z = 0; for (let j = 0; j < f.i.length; j++) z += buf[f.i[j] * 5 + 2];
            faces.push({ p, f, z: z / f.i.length, nz: n[2], lit: Math.max(0, -(n[0] * 0.45 + n[1] * 0.6 + n[2] * 0.66)) });
          }
          continue;
        }
        if (p.pts) { // oblak točaka
          ctx.fillStyle = 'rgb(' + col + ')';
          for (let i = 0; i < p.v.length; i++) {
            const o = i * 5, d = 0.5 - buf[o + 2] * 0.5;
            ctx.globalAlpha = b.a * (0.2 + d * 0.8);
            const s = (0.7 + d * 1.5) * buf[o + 3];
            ctx.fillRect(buf[o] - s / 2, buf[o + 1] - s / 2, s, s);
          }
          continue;
        }
        if (p.core) { // sjajna jezgra armilarne sfere
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.2);
          g.addColorStop(0, 'rgba(255,246,216,' + (0.55 * b.a) + ')'); g.addColorStop(0.3, 'rgba(' + GOLD + ',' + (0.2 * b.a) + ')'); g.addColorStop(1, 'rgba(' + GOLD + ',0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.2, 0, TAU); ctx.fill();
          continue;
        }

        // bridovi: stražnji tiše, prednji jače + meki sjaj
        ctx.lineCap = 'round';
        for (let pass = 0; pass < 2; pass++) {
          ctx.beginPath();
          for (let i = 0; i < p.e.length; i++) {
            const a = p.e[i][0] * 5, c = p.e[i][1] * 5;
            if ((buf[a + 2] + buf[c + 2] > 0) !== (pass === 0)) continue;
            ctx.moveTo(buf[a], buf[a + 1]); ctx.lineTo(buf[c], buf[c + 1]);
          }
          ctx.strokeStyle = 'rgb(' + col + ')';
          if (pass === 1 && !lite) { ctx.globalAlpha = b.a * 0.16; ctx.lineWidth = 4; ctx.stroke(); }
          ctx.globalAlpha = b.a * (pass ? 0.95 : 0.3); ctx.lineWidth = pass ? 1.15 : 0.8; ctx.stroke();
        }
        if (p.dots) {
          ctx.fillStyle = '#fff6d8';
          for (let i = 0; i < p.v.length; i++) {
            const o = i * 5, d = 0.5 - buf[o + 2] * 0.5;
            ctx.globalAlpha = b.a * (0.25 + d * 0.75);
            ctx.beginPath(); ctx.arc(buf[o], buf[o + 1], (1 + d * 1.8) * buf[o + 3], 0, TAU); ctx.fill();
          }
        }
        if (p.planet) { // "planet" koji kruži po prstenu
          const n = p.v.length, pos = (((t * p.planet * 0.16) % n) + n) % n, i0 = Math.floor(pos), fr = pos - i0, a = i0 * 5, c = ((i0 + 1) % n) * 5;
          const x = buf[a] + (buf[c] - buf[a]) * fr, y = buf[a + 1] + (buf[c + 1] - buf[a + 1]) * fr, d = 0.5 - buf[a + 2] * 0.5, rr = 2 + d * 3;
          const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 4);
          g.addColorStop(0, 'rgba(255,246,216,' + b.a + ')'); g.addColorStop(0.25, 'rgba(' + col + ',' + (0.5 * b.a) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
          ctx.globalAlpha = 0.5 + d * 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr * 4, 0, TAU); ctx.fill();
        }
      }

      if (faces.length) {
        faces.sort((a, c) => c.z - a.z); // najdalje prvo
        ctx.lineJoin = 'round'; ctx.lineWidth = 1;
        for (let i = 0; i < faces.length; i++) {
          const q = faces[i], buf = q.p.buf, idx = q.f.i, back = q.nz > 0;
          ctx.beginPath();
          ctx.moveTo(buf[idx[0] * 5], buf[idx[0] * 5 + 1]);
          for (let j = 1; j < idx.length; j++) ctx.lineTo(buf[idx[j] * 5], buf[idx[j] * 5 + 1]);
          ctx.closePath();
          ctx.globalAlpha = b.a;
          if (back) { ctx.fillStyle = 'rgba(70,30,150,.22)'; ctx.fill(); ctx.strokeStyle = 'rgba(' + AME + ',.16)'; ctx.stroke(); }
          else {
            const l = q.lit;
            ctx.fillStyle = 'rgba(' + Math.round(96 + l * 150) + ',' + Math.round(52 + l * 150) + ',' + Math.round(200 + l * 55) + ',' + (0.2 + l * 0.42).toFixed(3) + ')';
            ctx.fill();
            ctx.strokeStyle = 'rgba(232,214,255,' + (0.3 + l * 0.5).toFixed(3) + ')'; ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    /* ----- kadar ----- */
    function frame(now) {
      const dt = Math.min(50, now - last || 16); last = now;
      const t = now / 1000;
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
      sy = scrollY;
      const dScroll = sy - psy; psy = sy;
      vel += (dScroll - vel) * 0.18;                    // izglađena brzina skrolanja
      // let kroz zvijezde: s mišem jače, na dodir samo blago (brzo skrolanje prstom inače izgleda kao treperenje)
      const vc = Math.max(-30, Math.min(30, vel));
      const fly = reduced ? 0 : 0.000016 * dt + vc * (finePointer ? 0.00042 : 0.00007);
      ctx.clearRect(0, 0, w, h);

      // 1) zvjezdano polje u perspektivi
      const cx = w / 2 + mx * 34, cy = h / 2 + my * 26, f = Math.max(w, h) * 0.62;
      const warp = finePointer && Math.abs(vel) > 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= fly;
        if (s.z < 0.07 || s.z > 1.03) { stars[i] = newStar(s.z < 0.07 ? 0.96 + Math.random() * 0.04 : Math.random() * 0.08); continue; }
        const x = cx + (s.x / s.z) * f, y = cy + (s.y / s.z) * f;
        if (x < -40 || x > w + 40 || y < -40 || y > h + 40) { s.px = null; if (s.z < 0.35) stars[i] = newStar(0.9 + Math.random() * 0.1); continue; }
        const near = 1 - s.z, tw = reduced ? 0.8 : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
        const r = 0.35 + near * near * 1.9, col = s.gold ? '#f6dc8f' : '#ffffff';
        ctx.globalAlpha = Math.min(1, 0.22 + near * 1.05) * tw;
        if (warp && s.px !== null) {
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.6, r * 1.2);
          ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(x, y); ctx.stroke();
        } else {
          ctx.fillStyle = col;
          if (r < 1) ctx.fillRect(x - r, y - r, r * 2, r * 2); else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
          if (s.cross && near > 0.35) {
            const l = r * 5 * tw; ctx.globalAlpha *= 0.55;
            ctx.fillRect(x - l, y - 0.4, l * 2, 0.8); ctx.fillRect(x - 0.4, y - l, 0.8, l * 2);
          }
        }
        s.px = x; s.py = y;
      }
      ctx.globalAlpha = 1;

      // 2) 3D tijela: svako na svom canvasu, crtaju se samo ona u vidnom polju
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!reduced) b.ry += b.spin * dt + (finePointer ? dScroll * 0.0016 : 0);
        if ((!b.vis && !reduced) || b.r < 8) continue;
        b.ctx.clearRect(0, 0, b.size, b.size);
        drawBody(b, b.size / 2, b.size / 2, b.r, now);
      }
      if (reduced) return;

      // 3) zvijezde padalice
      nextShot -= dt;
      if (nextShot <= 0) {
        nextShot = 4200 + Math.random() * 6500;
        const fromLeft = Math.random() < 0.5;
        shots.push({ x: fromLeft ? Math.random() * w * 0.5 : w * (0.5 + Math.random() * 0.5), y: Math.random() * h * 0.35, vx: (fromLeft ? 1 : -1) * (0.5 + Math.random() * 0.3), vy: 0.22 + Math.random() * 0.14, life: 1 });
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt / 1100;
        if (s.life <= 0) { shots.splice(i, 1); continue; }
        const tx = s.x - s.vx * 170, ty = s.y - s.vy * 170;
        const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
        g.addColorStop(0, 'rgba(255,246,216,' + s.life + ')'); g.addColorStop(1, 'rgba(246,220,143,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
      }

      // 4) čarobna prašina za kursorom
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= 0.00004 * dt; d.life -= dt / d.ttl;
        if (d.life <= 0) { dust.splice(i, 1); continue; }
        ctx.globalAlpha = d.life * 0.9;
        ctx.fillStyle = d.c;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.4 + d.life * 0.6), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // slabiji uređaj: ako kadrovi dulje vrijeme kasne, smanji broj zvijezda i isključi sjaj
      if (!lite) { slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70) { lite = true; buildStars(); } }
      raf = requestAnimationFrame(frame);
    }

    function start() { if (!raf && !reduced && !doc.hidden) { last = performance.now(); psy = scrollY; raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    addEventListener('resize', resize);
    addEventListener('load', sizeBodies);
    doc.addEventListener('visibilitychange', () => (doc.hidden ? stop() : start()));
    if ('ResizeObserver' in window) new ResizeObserver(() => { sizeBodies(); if (reduced) frame(0); }).observe(doc.body);
    if (finePointer && !reduced) {
      addEventListener('pointermove', (e) => {
        tmx = e.clientX / w - 0.5; tmy = e.clientY / h - 0.5;
        if (dust.length < 90) {
          for (let k = 0; k < 2; k++) {
            dust.push({
              x: e.clientX + (Math.random() - 0.5) * 14, y: e.clientY + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 0.05, vy: (Math.random() - 0.2) * 0.05,
              r: 0.8 + Math.random() * 1.8, life: 1, ttl: 600 + Math.random() * 700,
              c: Math.random() < 0.2 ? '#c9adff' : (Math.random() < 0.5 ? '#f6dc8f' : '#fff6d8')
            });
          }
        }
      }, { passive: true });
    }
    buildBodies();
    resize();
    start();
  }

  /* ---------- Hero: 3D sfera čestica ---------- */
  function initSphere() {
    const cv = $('#sphere');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const N = small() ? 260 : 520, RING = small() ? 90 : 170;
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
      pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, s: 0.7 + Math.random() * 0.9, am: Math.random() < 0.12, ring: false });
    }
    for (let i = 0; i < RING; i++) {
      const a = (i / RING) * TAU + Math.random() * 0.05, rr = 1.28 + Math.random() * 0.16;
      pts.push({ x: Math.cos(a) * rr, y: (Math.random() - 0.5) * 0.05, z: Math.sin(a) * rr, s: 0.6 + Math.random() * 0.8, am: Math.random() < 0.2, ring: true });
    }
    let size = 0, dpr = 1, ry = 0, rx = 0.32, trx = 0.32, trz = 0, rz = 0, raf = 0, visible = true;

    function resize() {
      const b = cv.getBoundingClientRect();
      if (!b.width) return;
      const s = cv.offsetWidth || b.width;
      if (s === size) return;
      size = s;
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) draw();
    }

    function draw() {
      ctx.clearRect(0, 0, size, size);
      const c = size / 2, R = size * 0.3, f = 3.2;
      const cy = Math.cos(ry), syn = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? '#b892ff' : '#f6dc8f';
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          if (p.am !== !!pass) continue;
          let x = p.x * cy + p.z * syn, z = -p.x * syn + p.z * cy, y = p.y;
          const y2 = y * cx - z * sx; z = y * sx + z * cx; y = y2;
          const x2 = x * cz - y * sz; y = x * sz + y * cz; x = x2;
          const k = f / (f + z);
          const depth = (1 - z / 1.5) * 0.5; // 0 (daleko) – 1 (blizu)
          ctx.globalAlpha = Math.max(0.08, Math.min(1, 0.15 + depth * 0.85)) * (p.ring ? 0.9 : 0.8);
          const r = p.s * k * (0.5 + depth * 1.1) * (size / 520);
          ctx.beginPath(); ctx.arc(c + x * R * k, c + y * R * k, Math.max(0.35, r), 0, TAU); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function frame() {
      ry += 0.0034; rx += (trx - rx) * 0.04; rz += (trz - rz) * 0.04;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && !reduced && visible && !doc.hidden) raf = requestAnimationFrame(frame); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(cv);
    }
    doc.addEventListener('visibilitychange', () => (doc.hidden ? stop() : start()));
    addEventListener('resize', resize);
    if (finePointer && !reduced) {
      addEventListener('pointermove', (e) => {
        trx = 0.32 + (e.clientY / innerHeight - 0.5) * 0.7;
        trz = (e.clientX / innerWidth - 0.5) * -0.5;
      }, { passive: true });
    }
    resize();
    start();
  }

  /* ---------- 3D tilt kartica ---------- */
  function initTilt() {
    if (!finePointer || reduced) return;
    $$('[data-tilt]').forEach((card) => {
      const glow = $('.card__glow', card);
      let raf = 0, ev = null;
      function apply() {
        raf = 0;
        const b = card.getBoundingClientRect();
        const px = (ev.clientX - b.left) / b.width, py = (ev.clientY - b.top) / b.height;
        card.style.setProperty('--ry', ((px - 0.5) * 8).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
        if (glow) glow.style.transform = 'translate3d(' + (px * b.width).toFixed(0) + 'px,' + (py * b.height).toFixed(0) + 'px,0)';
      }
      card.addEventListener('pointermove', (e) => { ev = e; card.classList.add('is-tilting'); if (!raf) raf = requestAnimationFrame(apply); });
      card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf); raf = 0;
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Scroll-reveal ---------- */
  function initReveal() {
    const els = $$('[data-reveal]');
    $$('[data-stagger]').forEach((g) => $$('[data-reveal]', g).forEach((el, i) => el.style.setProperty('--i', i % 4)));
    if (reduced || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Iskustva: "Pročitajte još" ---------- */
  function initQuotes() {
    const list = $('.quotes'), more = $('.quotes__more');
    if (!list || !more) return;
    more.addEventListener('click', () => {
      list.classList.add('is-open');
      const next = $$('.quote', list)[3];
      if (next) { next.tabIndex = -1; next.focus({ preventScroll: true }); }
      $$('.quote', list).forEach((q) => q.classList.add('is-in'));
    });
  }

  function init() {
    initIntro();
    initConsent();
    initContact();
    initHeader();
    initReveal();
    initQuotes();
    initTilt();
    initSky();
    initSphere();
    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
