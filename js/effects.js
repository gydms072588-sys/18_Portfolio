class PortfolioEffects {
  constructor() {
    this.state = { theme: 'dark' };
    this.props = { accent: 'gold', grain: true, progressBar: true };
  }

  setState(nextState) {
    this.state = { ...this.state, ...nextState };
    this.componentDidUpdate();
  }
  componentDidMount() {
    let t = 'dark';
    try { const s = localStorage.getItem('portfolio-theme'); if (s === 'light' || s === 'dark') t = s; } catch (e) {}
    if (t !== this.state.theme) this.setState({ theme: t });
    else this._applyTheme();
    this._waitGsap(0);
    // steps & ds-rows run independently of GSAP; init now and again once the stream settles
    this._initSteps();
    this._initDsRows();
    setTimeout(() => { this._initSteps(); this._initDsRows(); }, 500);
  }
  componentDidUpdate() {
    this._applyTheme();
  }
  _toggleTheme = () => {
    const next = (this.state.theme === 'light') ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-theme', next); } catch (e) {}
    this.setState({ theme: next });
  };
  _applyTheme() {
    const palettes = {
      dark:  { '--bg': '#0b0a08', '--bg-alt': '#100e0b', '--ink': '#ece4d5', '--muted': '#8a8273', '--line': 'rgba(236,228,213,.12)', '--box': '#26231f', '--video': '#8a3a2e' },
      light: { '--bg': '#F7F7F7', '--bg-alt': '#EFEFEF', '--ink': '#1b1b1b', '--muted': '#6d6d6d', '--line': 'rgba(0,0,0,.12)', '--box': '#e3e3e3', '--video': '#c2604c' },
    };
    const accentMap = {
      dark:  { gold: ['#c2a35f', 'rgba(194,163,95,.14)'], champagne: ['#d6b9a3', 'rgba(214,185,163,.14)'], emerald: ['#6fae93', 'rgba(111,174,147,.14)'], platinum: ['#b9c0c4', 'rgba(185,192,196,.14)'] },
      light: { gold: ['#9c7a32', 'rgba(156,122,50,.12)'],  champagne: ['#a9805e', 'rgba(169,128,94,.12)'],  emerald: ['#4d8a6f', 'rgba(77,138,111,.12)'],  platinum: ['#76808a', 'rgba(118,128,138,.12)'] },
    };
    const mode = (this.state.theme === 'light') ? 'light' : 'dark';
    const accentKey = this.props.accent || 'gold';
    const r = document.documentElement;
    const pal = palettes[mode];
    Object.keys(pal).forEach((k) => r.style.setProperty(k, pal[k]));
    const [acc, soft] = (accentMap[mode][accentKey] || accentMap[mode].gold);
    r.style.setProperty('--accent', acc);
    r.style.setProperty('--accent-soft', soft);
    const grain = document.getElementById('grain');
    if (grain) {
      grain.style.display = (this.props.grain === false) ? 'none' : 'block';
      grain.style.mixBlendMode = (mode === 'light') ? 'multiply' : 'overlay';
      grain.style.opacity = (mode === 'light') ? '0.035' : '0.06';
    }
    const prog = document.getElementById('prog');
    if (prog) prog.style.display = (this.props.progressBar === false) ? 'none' : 'block';
    const tb = document.getElementById('theme-toggle');
    if (tb) tb.textContent = (mode === 'light') ? '☾ Dark' : '☀ Light';
  }
  _initSteps() {
    const boxes = [...document.querySelectorAll('[data-step]')];
    if (!boxes.length) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    boxes.forEach((el) => {
      if (el.__stepReady) return;
      el.__stepReady = true;
      // drop any GSAP tween that may control this box (e.g. left over from a prior
      // code version in the same session) so CSS has sole control of its transform
      if (window.gsap) { try { window.gsap.killTweensOf(el); window.gsap.set(el, { clearProps: 'transform,opacity' }); } catch (e) {} }
      const dir = el.dataset.step;
      const off = dir === 'left'  ? 'translate(-46px,30px) rotate(-1.4deg)'
                : dir === 'right' ? 'translate(46px,30px) rotate(1.4deg)'
                :                   'translate(0,56px) scale(.95)';
      el.style.willChange = 'transform, opacity';
      if (!reduce) {
        el.style.transition = 'none';
        el.style.opacity = '0';
        el.style.transform = off;
      }
    });
    if (reduce) return;
    // enable transitions after the initial offset is painted
    requestAnimationFrame(() => requestAnimationFrame(() => {
      boxes.forEach((el) => { el.style.transition = 'transform 1.05s cubic-bezier(.22,.61,.36,1), opacity .8s ease'; });
    }));
    // IntersectionObserver is unreliable in this runtime — drive reveals off the
    // scroll position directly (works with Lenis, pins, and re-renders alike).
    const reveal = () => {
      const vh = window.innerHeight;
      let pending = false;
      boxes.forEach((el) => {
        if (el.__shown) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.86 && r.bottom > vh * 0.06) {
          el.__shown = true;
          el.style.opacity = '1';
          el.style.transform = 'none';
        } else { pending = true; }
      });
      return pending;
    };
    // Drive reveals off a rAF loop — every frame, independent of scroll-event
    // timing, Lenis, pins, or IntersectionObserver (which is unreliable here).
    const myGen = (window.__stepGen = (window.__stepGen || 0) + 1);
    const loop = () => {
      if (window.__stepGen !== myGen) return; // a newer init superseded this loop
      const pending = reveal();
      if (pending) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  _initDsRows() {
    const rows = [...document.querySelectorAll('[data-ds-row]')];
    if (!rows.length) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rows.forEach((el) => {
      if (el.__dsReady) return;
      el.__dsReady = true;
      if (window.gsap) { try { window.gsap.killTweensOf(el); } catch (e) {} }
      const sibs = [...el.parentElement.querySelectorAll('[data-ds-row]')];
      el.__dsDelay = Math.max(0, sibs.indexOf(el)) * 0.09;
      el.style.transformOrigin = 'left center';
      el.style.willChange = 'transform, opacity';
      if (!reduce) {
        el.style.transition = 'none';
        el.style.opacity = '0';
        el.style.transform = 'scale(0.22)';
      }
    });
    if (reduce) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      rows.forEach((el) => {
        el.style.transition = 'transform .8s cubic-bezier(.2,.7,.3,1) ' + el.__dsDelay + 's, opacity .55s ease ' + el.__dsDelay + 's';
      });
    }));
    const reveal = () => {
      const vh = window.innerHeight;
      let pending = false;
      rows.forEach((el) => {
        if (el.__shown) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.85 && r.bottom > vh * 0.05) {
          el.__shown = true;
          el.style.opacity = '1';
          el.style.transform = 'none';
        } else { pending = true; }
      });
      return pending;
    };
    const myGen = (window.__dsGen = (window.__dsGen || 0) + 1);
    const loop = () => {
      if (window.__dsGen !== myGen) return;
      if (reveal()) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  _waitGsap(tries) {
    if (window.gsap && window.ScrollTrigger) { this._initGsap(); return; }
    if (tries > 200) return;
    setTimeout(() => this._waitGsap(tries + 1), 50);
  }
  _initGsap() {
    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);
    // Clean slate so repeated mounts (React StrictMode double-invoke, hot-reloads)
    // don't accumulate, double-pin, or orphan triggers onto stale DOM nodes.
    try { ST.getAll().forEach((t) => t.kill(true)); } catch (e) {}
    this._inited = true;
    const qa = (s) => gsap.utils.toArray(s);
    const q = (s) => document.querySelector(s);
    const isMobile = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;

    // Lenis smooth scroll, synced to GSAP ticker + ScrollTrigger.
    // Clean up any prior instance/ticker callback (survives hot-reload) before re-creating.
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LenisCtor = window.Lenis || (window.lenis && window.lenis.Lenis);
    if (window.__lenis) { try { window.__lenis.destroy(); } catch (e) {} window.__lenis = null; }
    if (window.__lenisTick) { try { gsap.ticker.remove(window.__lenisTick); } catch (e) {} window.__lenisTick = null; }
    if (LenisCtor && !reduceMotion) {
      const lenis = new LenisCtor({
        duration: 0.9,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.4
      });
      this._lenis = lenis;
      window.__lenis = lenis;
      lenis.on('scroll', ST.update);
      const tick = (time) => { lenis.raf(time * 1000); };
      window.__lenisTick = tick;
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      ST.addEventListener('refresh', () => lenis.resize());
      // in-page anchor links route through Lenis
      document.querySelectorAll('a[href^="#"]').forEach((a) => {
        a.addEventListener('click', (e) => {
          const id = a.getAttribute('href');
          if (id && id.length > 1) {
            const target = document.querySelector(id);
            if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: 0, duration: 1.2 }); }
          }
        });
      });
    }

    // progress bar — start:0/end:max tracks the full scroller range incl. pin spacers
    gsap.to('#prog', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.25, invalidateOnRefresh: true }
    });

    // char-split helper -> returns span array
    const split = (el) => {
      if (!el) return [];
      if (el.__spans) { el.__spans.forEach((s) => { s.style.transform = 'translateY(112%)'; }); return el.__spans; }
      el.dataset.split = '1';
      const lines = el.querySelectorAll('[data-line]');
      const targets = lines.length ? [...lines] : [el];
      const all = [];
      targets.forEach((t) => {
        const txt = t.textContent;
        t.textContent = '';
        t.style.display = 'block';
        t.style.overflow = 'hidden';
        [...txt].forEach((c) => {
          const s = document.createElement('span');
          s.textContent = c === ' ' ? '\u00a0' : c;
          s.style.display = 'inline-block';
          s.style.transform = 'translateY(112%)';
          s.style.willChange = 'transform';
          t.appendChild(s);
          all.push(s);
        });
      });
      el.__spans = all;
      return all;
    };

    // hero intro timeline
    const heroSpans = split(q('[data-hero-title]'));
    const tl = gsap.timeline({ delay: 0.12 });
    tl.to(heroSpans, { y: 0, duration: 1.1, ease: 'power4.out', stagger: 0.022 });
    tl.from('#hero [data-fade-hero]', { y: 22, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.14 }, '-=0.75');

    // scroll-triggered section title reveals
    qa('[data-reveal]').forEach((el) => {
      const spans = split(el);
      gsap.to(spans, {
        y: 0, duration: 0.9, ease: 'power4.out', stagger: 0.02,
        scrollTrigger: { trigger: el, start: 'top 84%' }
      });
    });

    // generic fade-up
    qa('[data-fade]').forEach((el) => {
      gsap.from(el, {
        y: 36, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%' }
      });
    });

    // staircase boxes are driven by IntersectionObserver (see _initSteps) — robust
    // against pin-shifted positions and re-renders that ScrollTrigger mishandles here.
    this._initSteps();

    // parallax
    qa('[data-parallax]').forEach((el) => {
      const amt = parseFloat(el.dataset.parallax) || 8;
      const scope = el.closest('[data-parallax-scope]') || el;
      gsap.fromTo(el, { yPercent: -amt }, {
        yPercent: amt, ease: 'none',
        scrollTrigger: { trigger: scope, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    const stLines = qa('#statement [data-st-line]');
    const track = q('#work-track');

    // Pinned behaviors live ONLY at >=769px. gsap.matchMedia auto-creates them on
    // desktop and tears them down (reverting all inline transforms/pins) the moment
    // the viewport crosses to mobile — so resizing or loading on a phone never
    // leaves a stuck horizontal-scroll or pin behind.
    const mm = gsap.matchMedia();

    mm.add('(min-width: 769px)', () => {
      const cleanups = [];
      // pinned statement — phrases swap as you scroll
      if (stLines.length) {
        gsap.set(stLines, { opacity: 0, y: 26 });
        gsap.set(stLines[0], { opacity: 1, y: 0 });
        const stl = gsap.timeline({
          scrollTrigger: { trigger: '#statement', start: 'top top', end: '+=220%', pin: true, pinSpacing: true, scrub: 0.4 }
        });
        for (let i = 1; i < stLines.length; i++) {
          stl.to(stLines[i - 1], { opacity: 0, y: -26, duration: 0.5 });
          stl.to(stLines[i], { opacity: 1, y: 0, duration: 0.5 }, '<0.15');
        }
      }
      // horizontal pinned work section
      if (track) {
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        const tween = gsap.to(track, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: {
            trigger: '#work', start: 'top top', end: () => '+=' + dist(),
            pin: true, pinSpacing: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true
          }
        });
        try {
          // skip the first panel (the "팀작업" intro) so its title shows on pin
          qa('#work .panel-inner').slice(1).forEach((inner) => {
            gsap.from(inner, {
              opacity: 0, y: 44, duration: 0.8, ease: 'power3.out',
              scrollTrigger: { trigger: inner, containerAnimation: tween, start: 'left 80%' }
            });
          });
        } catch (e) { /* containerAnimation optional */ }
      }
      return () => cleanups.forEach((fn) => fn());
    });

    mm.add('(max-width: 768px)', () => {
      // mobile: no pins; statement phrases stacked and fully visible, track flows vertically
      if (stLines.length) { gsap.set(stLines, { clearProps: 'all' }); stLines.forEach((p) => { p.style.opacity = '1'; }); }
      if (track) gsap.set(track, { clearProps: 'transform,x' });
      gsap.set(qa('#work .panel-inner'), { clearProps: 'opacity,transform' });
    });

    const refresh = () => ST.refresh();
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    setTimeout(refresh, 700);
  }
}

const portfolioEffects = new PortfolioEffects();

function startPortfolio() {
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', () => portfolioEffects._toggleTheme());
  portfolioEffects.componentDidMount();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startPortfolio, { once: true });
} else {
  startPortfolio();
}
