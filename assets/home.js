/* EveryBattery landing page: small, dependency-free interactions. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 901px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Launch day: App Store link ---------- */
  const storeUrl = (document.body.dataset.appStoreUrl || '').trim();
  if (storeUrl) {
    $$('[data-store-badge]').forEach(el => {
      const a = document.createElement('a');
      a.href = storeUrl;
      a.className = el.className;
      if (el.style.cssText) a.style.cssText = el.style.cssText;
      if (el.hasAttribute('data-reveal')) a.setAttribute('data-reveal', '');
      a.innerHTML = el.dataset.variant === 'chip'
        ? 'Download'
        : '<span class="store-badge-text"><small>Download on the</small><strong>App Store</strong></span>';
      el.replaceWith(a);
    });
    $$('[data-launch-text]').forEach(el => { el.textContent = el.dataset.launchText; });
  }

  /* ---------- Header ---------- */
  const top = $('[data-top]');
  const onScroll = () => top.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      revealIO.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
  $$('[data-reveal]').forEach(el => revealIO.observe(el));

  /* ---------- Hero: light / night screens ---------- */
  const devices = $('[data-devices]');
  let nightLoaded = false;
  const loadNight = () => {
    if (nightLoaded) return;
    nightLoaded = true;
    $$('img[data-src]', devices).forEach(img => { img.src = img.dataset.src; });
  };
  $$('[data-theme-btn]').forEach(btn => btn.addEventListener('click', () => {
    const theme = btn.dataset.themeBtn;
    if (theme === 'night') loadNight();
    devices.dataset.theme = theme;
    $$('[data-theme-btn]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  }));
  addEventListener('load', () => setTimeout(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(loadNight, { timeout: 3000 });
    else loadNight();
  }, 2000));

  /* ---------- Hero: parallax ---------- */
  if (!reduce) {
    const layers = $$('[data-depth]', devices);
    let tx = 0, ty = 0, cx = 0, cy = 0, heroVisible = true;
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(devices);
    if (matchMedia('(pointer: fine)').matches) {
      addEventListener('pointermove', e => {
        tx = e.clientX / innerWidth - .5;
        ty = e.clientY / innerHeight - .5;
      }, { passive: true });
    }
    const loop = () => {
      if (heroVisible) {
        cx += (tx - cx) * .07;
        cy += (ty - cy) * .07;
        const sy = Math.min(scrollY, 900);
        layers.forEach(l => {
          const d = +l.dataset.depth;
          l.style.translate = `${(-cx * d * 22).toFixed(2)}px ${(-cy * d * 16 - sy * d * .09).toFixed(2)}px`;
        });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ---------- Intro statement: words light up as you scroll ---------- */
  const statement = $('[data-words]');
  if (statement && !reduce) {
    const words = statement.textContent.trim().split(/\s+/);
    statement.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    const spans = $$('.w', statement);
    const update = () => {
      const r = statement.getBoundingClientRect();
      const p = clamp((innerHeight * .82 - r.top) / (r.height + innerHeight * .3), 0, 1);
      const lit = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle('is-lit', i < lit));
    };
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* ---------- How it works diagram ---------- */
  const diagram = $('[data-diagram]');
  const steps = $$('.how-step');
  if (diagram) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const layer = $('.dg-packets', diagram);
    const P = { phone: [25, 21], mac: [75, 21], pad: [50, 82], cloud: [50, 51] };
    const node = n => $(`[data-node="${n}"]`, diagram);
    const countEl = $('[data-dg-count]', diagram);
    const padLevel = $('[data-dg-pad]', diagram);
    const padTime = $('[data-dg-pad-time]', diagram);
    const padChip = $('[data-dg-pad-chip]', diagram);
    let token = 0, current = 0, inView = false;

    const packet = (from, to, color, dur = 1000) => new Promise(resolve => {
      if (reduce) return resolve();
      const c = document.createElementNS(svgNS, 'circle');
      c.setAttribute('r', '1.5');
      c.setAttribute('fill', color);
      layer.appendChild(c);
      const [x1, y1] = P[from], [x2, y2] = P[to];
      const t0 = performance.now();
      const tick = now => {
        const t = clamp((now - t0) / dur, 0, 1), e = ease(t);
        c.setAttribute('cx', x1 + (x2 - x1) * e);
        c.setAttribute('cy', y1 + (y2 - y1) * e);
        if (t < 1) requestAnimationFrame(tick); else { c.remove(); resolve(); }
      };
      requestAnimationFrame(tick);
    });
    const ping = n => { const el = node(n); el.classList.remove('is-pinged'); void el.offsetWidth; el.classList.add('is-pinged'); setTimeout(() => el.classList.remove('is-pinged'), 2000); };
    const resetPad = () => { padLevel.textContent = '18'; padTime.textContent = '12 min ago'; padChip.textContent = '18'; padChip.parentElement.classList.remove('is-new'); };

    const run = async (step, my) => {
      const alive = () => my === token && inView;
      if (step === 1) { countEl.textContent = '0'; resetPad(); return; }
      if (step === 2) {
        resetPad();
        while (alive()) {
          let n = 0; countEl.textContent = '0';
          await Promise.all(['phone', 'mac', 'pad'].map((d, i) => wait(i * 260).then(() => packet(d, 'cloud', '#18140F', 950)).then(() => { if (alive()) countEl.textContent = String(++n); })));
          await wait(1100);
        }
      }
      if (step === 3) {
        countEl.textContent = '3'; resetPad();
        while (alive()) {
          await Promise.all(['phone', 'mac', 'pad'].map((d, i) => wait(i * 220).then(() => packet('cloud', d, '#F7A600', 950))));
          await wait(1300);
        }
      }
      if (step === 4) {
        countEl.textContent = '3';
        while (alive()) {
          resetPad();
          await wait(700); if (!alive()) return;
          ping('mac');
          await packet('mac', 'cloud', '#B0306F', 850); if (!alive()) return;
          await packet('cloud', 'pad', '#B0306F', 850); if (!alive()) return;
          ping('pad');
          await wait(900); if (!alive()) return;
          padLevel.textContent = '17'; padTime.textContent = 'just now';
          await packet('pad', 'cloud', '#18140F', 850); if (!alive()) return;
          await packet('cloud', 'mac', '#F7A600', 850); if (!alive()) return;
          padChip.textContent = '17'; padChip.parentElement.classList.add('is-new');
          ping('mac');
          await wait(2600);
        }
      }
    };
    const setStep = n => {
      if (n === current) return;
      current = n;
      diagram.dataset.step = n;
      steps.forEach(s => s.classList.toggle('is-active', +s.dataset.step === n));
      token++;
      layer.replaceChildren();
      run(n, token);
    };
    new IntersectionObserver(([e]) => {
      const was = inView; inView = e.isIntersecting;
      if (inView && !was) { token++; run(current, token); }
    }, { threshold: .25 }).observe(diagram);

    // Wide screens: the step in the middle of the viewport drives the diagram.
    const stepIO = new IntersectionObserver(entries => {
      if (!wide.matches) return;
      entries.forEach(e => { if (e.isIntersecting) setStep(+e.target.dataset.step); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(s => stepIO.observe(s));

    // Narrow screens: the diagram plays the steps on its own.
    setInterval(() => {
      if (wide.matches || !inView) return;
      setStep(current % 4 + 1);
    }, reduce ? 6000 : 4800);
    setStep(1);
  }

  /* ---------- Alerts demo ---------- */
  const demo = $('[data-alerts-demo]');
  if (demo) {
    const stack = $('[data-notifs]', demo);
    const rows = $$('.dev', demo);
    const icon = 'assets/icon-light.svg';
    const make = (html, key) => {
      const n = document.createElement('div');
      n.className = 'notif is-entering';
      n.dataset.key = key;
      n.innerHTML = html;
      n.addEventListener('animationend', () => n.classList.remove('is-entering'), { once: true });
      return n;
    };
    const lowHTML = (d, first) => `<img src="${icon}" width="36" height="36" alt="">
      <span class="notif-text"><span class="notif-meta"><b>EveryBattery</b><small>now</small></span>
      <b>${d.name} is at ${d.level}%</b><span>Last check-in ${d.age}.</span>
      ${first ? '<span class="notif-actions"><span>Ask for a fresh reading</span><span>Mute for today</span></span>' : ''}</span>`;
    const calmHTML = t => `<span class="flower flower--green"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg></span>
      <span class="notif-text"><b>Nothing needs attention</b><span>Every device is above ${t}%.</span></span>`;

    const render = threshold => {
      const low = rows
        .map(r => ({ el: r, name: r.dataset.name, level: +r.dataset.level, age: r.dataset.age }))
        .filter(d => { const isLow = d.level <= threshold; d.el.classList.toggle('is-low', isLow); return isLow; })
        .sort((a, b) => a.level - b.level);
      const wanted = low.length ? low.map(d => d.name) : ['__calm' + threshold];
      $$('.notif', stack).forEach(n => {
        if (!wanted.includes(n.dataset.key)) {
          n.classList.add('is-leaving');
          setTimeout(() => n.remove(), 380);
        }
      });
      wanted.forEach((key, i) => {
        let n = $$('.notif', stack).find(x => x.dataset.key === key && !x.classList.contains('is-leaving'));
        const html = low.length ? lowHTML(low[i], i === 0) : calmHTML(threshold);
        if (!n) { n = make(html, key); if (!low.length) n.classList.add('notif--calm'); stack.appendChild(n); }
        else n.innerHTML = html;
        n.dataset.pos = String(Math.min(i, 2));
        n.style.zIndex = String(10 - i);
        n.style.display = i > 2 ? 'none' : '';
      });
      let count = $('.notif-count', stack);
      if (low.length > 1) {
        if (!count) { count = document.createElement('span'); count.className = 'notif-count'; stack.appendChild(count); }
        count.textContent = `${low.length} alerts`;
      } else if (count) count.remove();
    };
    $$('[data-threshold]').forEach(btn => btn.addEventListener('click', () => {
      $$('[data-threshold]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      render(+btn.dataset.threshold);
    }));
    render(20);
  }

  /* ---------- Fresh reading demo ---------- */
  const fresh = $('[data-fresh-demo]');
  if (fresh) {
    const btn = $('[data-fresh-button]', fresh);
    const label = $('span', btn);
    const level = $('[data-fresh-level]', fresh);
    const state = $('[data-fresh-state]', fresh);
    const meter = $('[data-fresh-meter]', fresh);
    const status = $('[data-fresh-status]', fresh);
    const segs = $$('i', meter);
    const paint = v => segs.forEach((s, i) => s.style.setProperty('--p', clamp(v * 10 - i, 0, 1)));
    const countTo = (from, to, dur) => new Promise(res => {
      if (reduce) { level.textContent = to; paint(to / 100); return res(); }
      const t0 = performance.now();
      const tick = now => {
        const t = clamp((now - t0) / dur, 0, 1), v = Math.round(from + (to - from) * ease(t));
        level.textContent = v; paint(v / 100);
        t < 1 ? requestAnimationFrame(tick) : res();
      };
      requestAnimationFrame(tick);
    });
    const initial = () => { level.textContent = '21'; paint(.21); state.textContent = 'Not charging · measured 38 min ago'; };
    paint(.21);
    let busy = false, done = false;
    btn.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      if (done) { initial(); await wait(250); }
      btn.setAttribute('aria-busy', 'true');
      label.textContent = 'Asking iPad Pro…';
      status.classList.remove('is-done');
      status.textContent = 'Asked iPad Pro for a fresh reading. Usually takes under a minute.';
      await wait(2300);
      await countTo(21, 18, 900);
      state.textContent = 'Not charging · measured just now';
      status.textContent = 'New reading from iPad Pro: 18%, measured just now.';
      status.classList.add('is-done');
      btn.removeAttribute('aria-busy');
      label.textContent = 'Check Again';
      busy = false; done = true;
    });
  }

  /* ---------- Tour: sideways scroll pinned to vertical scroll ---------- */
  const tour = $('[data-tour]');
  if (tour) {
    const rail = $('[data-tour-rail]', tour);
    const track = $('[data-tour-track]', tour);
    const bar = $('[data-tour-bar]', tour);
    let distance = 0;
    const canPin = () => wide.matches && !reduce && innerHeight >= 640;
    const layout = () => {
      if (canPin()) {
        tour.classList.add('is-pinned');
        distance = Math.max(0, track.scrollWidth - innerWidth);
        tour.style.height = `${innerHeight + distance}px`;
      } else {
        tour.classList.remove('is-pinned');
        tour.style.height = '';
        track.style.transform = '';
      }
      update();
    };
    const update = () => {
      let p;
      if (tour.classList.contains('is-pinned')) {
        const r = tour.getBoundingClientRect();
        p = distance ? clamp(-r.top / distance, 0, 1) : 0;
        track.style.transform = `translate3d(${(-p * distance).toFixed(1)}px,0,0)`;
      } else {
        const max = rail.scrollWidth - rail.clientWidth;
        p = max > 0 ? rail.scrollLeft / max : 0;
      }
      bar.style.setProperty('--p', (.1 + p * .9).toFixed(3));
    };
    addEventListener('scroll', update, { passive: true });
    rail.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', layout);
    wide.addEventListener('change', layout);
    addEventListener('load', layout);
    layout();
  }
})();
