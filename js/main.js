/* Watson's Hill Pentecostal Church of God · site scripts */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav: scrolled state + mobile menu + active link ---------- */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 30);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const toggle = $('.nav__toggle');
  const menu = $('#mobile-menu');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    nav.classList.toggle('is-scrolled', open || scrollY > 30);
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  const links = $$('.nav__links a');
  const sections = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  /* ---------- Reveal on scroll (with sibling stagger) ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      revealIO.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  const groups = new Map();
  $$('.reveal').forEach(el => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    groups.set(p, i + 1);
    el.style.setProperty('--d', Math.min(i * 0.09, 0.5) + 's');
    revealIO.observe(el);
  });

  /* ---------- Count-up stats ---------- */
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1600;
      const tick = now => {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      reduceMotion ? (el.textContent = end) : requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  /* ---------- Next gathering countdown (Jamaica = UTC-5, no DST) ---------- */
  const JA_OFFSET = -5 * 3600e3;
  const EVENTS = [
    { day: 0, hour: 11, name: 'Sunday Worship', label: 'Sunday · 11:00 AM', dur: 2.5 },
    { day: 2, hour: 19, name: 'Bible Study', label: 'Tuesday · 7:00 PM', dur: 1.5 },
    { day: 3, hour: 10, name: 'Fasting & Prayer', label: 'Wednesday · 10:00 AM', dur: 2 },
    { day: 5, hour: 19, name: 'Youth Meeting', label: 'Friday · 7:00 PM', dur: 2 },
  ];
  // Returns the next (or currently running) event with its start time in real UTC ms.
  function nextEvent(nowUTC) {
    const ja = new Date(nowUTC + JA_OFFSET); // read with getUTC* = Jamaica wall clock
    let best = null;
    for (const ev of EVENTS) {
      for (let add = 0; add <= 7; add++) {
        const d = new Date(Date.UTC(ja.getUTCFullYear(), ja.getUTCMonth(), ja.getUTCDate() + add, ev.hour));
        if (d.getUTCDay() !== ev.day) continue;
        const startUTC = d.getTime() - JA_OFFSET;
        const endUTC = startUTC + ev.dur * 3600e3;
        if (endUTC <= nowUTC) continue;
        if (!best || startUTC < best.start) best = { ...ev, start: startUTC, live: startUTC <= nowUTC };
        break;
      }
    }
    return best;
  }
  const cd = $('.countdown');
  const pad = n => String(n).padStart(2, '0');
  let lastKey = '';
  function renderCountdown() {
    const now = Date.now();
    if (window.__liveNow) {                     // YouTube says we're broadcasting right now
      cd.classList.add('is-live');
      $('.countdown__kicker').textContent = '● Live now on YouTube';
      $('#cd-name').textContent = window.__liveNow;
      $('#cd-when').innerHTML = '<a href="#watch" style="color:#f6d58a">Watch the livestream →</a>';
      return;
    }
    const ev = nextEvent(now);
    if (!ev) return;
    $('#cd-name').textContent = ev.name;
    cd.classList.toggle('is-live', ev.live);
    if (ev.live) {
      $('.countdown__kicker').textContent = '● Happening now';
      $('#cd-when').innerHTML = ev.day === 0
        ? '<a href="https://www.youtube.com/channel/UC4GcZKwvDHW3sz9p_P--r7w" target="_blank" rel="noopener" style="color:#f6d58a">Join the livestream →</a>'
        : 'Come on in, we’re gathered now';
    } else {
      $('.countdown__kicker').textContent = 'Next gathering';
      $('#cd-when').textContent = ev.label;
      let s = Math.max(0, Math.floor((ev.start - now) / 1000));
      $('#cd-d').textContent = Math.floor(s / 86400); s %= 86400;
      $('#cd-h').textContent = pad(Math.floor(s / 3600)); s %= 3600;
      $('#cd-m').textContent = pad(Math.floor(s / 60));
      $('#cd-s').textContent = pad(s % 60);
    }
    const key = ev.day + '-' + ev.hour;
    if (key !== lastKey) {
      lastKey = key;
      $$('.gcard').forEach(c => c.classList.toggle('is-next', +c.dataset.day === ev.day && +c.dataset.hour === ev.hour));
    }
  }
  renderCountdown();
  setInterval(renderCountdown, 1000);

  /* ---------- YouTube click-to-load (fast page, privacy-friendly) ---------- */
  $$('.yt-embed').forEach(box => {
    box.addEventListener('click', () => {
      if (box.querySelector('iframe')) return;   // the live player is already here
      const id = box.dataset.id;
      box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="Watson's Hill service" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    });
  });

  /* ---------- Gallery lightbox ---------- */
  const lb = $('#lightbox'), lbImg = $('img', lb);
  let lastFocus = null;
  const closeLB = () => { lb.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); };
  $$('.gitem').forEach(btn => btn.addEventListener('click', () => {
    lastFocus = btn;
    lbImg.src = btn.dataset.full;
    lbImg.alt = $('img', btn).alt;
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lightbox__close').focus();
  }));
  lb.addEventListener('click', e => { if (e.target !== lbImg) closeLB(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLB(); });

  /* ---------- Toast ---------- */
  const toast = $('#toast');
  let toastT;
  const showToast = msg => {
    toast.textContent = msg; toast.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => (toast.hidden = true), 3200);
  };

  /* ---------- Connect form → email ---------- */
  const form = $('#connect-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(inp => {
      const bad = !inp.value.trim() || (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(inp.value));
      inp.closest('.field').classList.toggle('is-invalid', bad);
      if (bad && ok) { inp.focus(); ok = false; }
    });
    if (!ok) { showToast('Please fill in the highlighted fields 🙏'); return; }
    const f = Object.fromEntries(new FormData(form));
    const subject = `${f.topic} from ${f.first} ${f.last}`;
    const body = `${f.message}\n\n—\nName: ${f.first} ${f.last}\nEmail: ${f.email}${f.phone ? `\nPhone: ${f.phone}` : ''}\nSent from the Watson's Hill website`;
    location.href = `mailto:watsonhillpentecostal@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showToast('Opening your email app… God bless you!');
  });
  $$('input, textarea', form).forEach(i => i.addEventListener('input', () => i.closest('.field')?.classList.remove('is-invalid')));

  /* ---------- Share ---------- */
  $('#share-btn').addEventListener('click', async () => {
    const data = {
      title: "Watson's Hill Pentecostal Church of God",
      text: "Come worship with Watson's Hill Pentecostal Church of God in Downs, Manchester. Sundays at 11 AM, or watch live on YouTube!",
      url: location.href.split('#')[0],
    };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); showToast('Link copied! Share it with a friend 🙌'); }
    } catch (_) { /* user cancelled */ }
  });

  /* ---------- Hero golden sparks ---------- */
  const cv = $('.hero__sparks');
  if (cv && !reduceMotion) {
    const ctx = cv.getContext('2d');
    let w, h, dpr, parts = [];
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, w / 18));
      parts = Array.from({ length: n }, () => spawn(true));
    };
    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      r: Math.random() * 1.8 + .4,
      vy: -(Math.random() * .35 + .12),
      vx: (Math.random() - .5) * .15,
      a: Math.random() * .6 + .2,
      tw: Math.random() * Math.PI * 2,
    });
    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv);
    const loop = () => {
      if (visible) {
        ctx.clearRect(0, 0, w, h);
        for (const p of parts) {
          p.x += p.vx; p.y += p.vy; p.tw += .03;
          if (p.y < -10) Object.assign(p, spawn(false));
          const alpha = p.a * (.6 + .4 * Math.sin(p.tw));
          ctx.beginPath();
          ctx.fillStyle = `rgba(246, 213, 138, ${alpha})`;
          ctx.shadowColor = 'rgba(240, 138, 36, .9)';
          ctx.shadowBlur = 8;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(loop);
    };
    resize();
    addEventListener('resize', resize);
    requestAnimationFrame(loop);
  }

  /* ---------- Live stream + latest services, straight from YouTube ---------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // Sunday streams are usually scheduled on YouTube the day before, so a video up to
  // 36 hours old may be today's broadcast. It counts as live when YouTube reports no fixed
  // length (still streaming) and either it was created in the last 4 hours (a special
  // service) or it's around a regular service time. That stops a stream scheduled for
  // tomorrow from showing as "Live now" tonight.
  const CANDIDATE_MS = 36 * 3600e3, FRESH_MS = 4 * 3600e3;
  function inServiceWindow(nowUTC) {
    const ja = new Date(nowUTC + JA_OFFSET);
    const h = ja.getUTCHours() + ja.getUTCMinutes() / 60;
    return EVENTS.some(ev => ev.day === ja.getUTCDay() && h >= ev.hour - 0.75 && h <= ev.hour + ev.dur + 1.5);
  }
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function niceTitle(raw) {
    // "Welcome To Service Sunday-December 13,2026-Thanks For Joining Us!" -> "Sunday Service"
    let name = raw.split(/\s*-\s*/)[0].replace(/^welcome to (our )?/i, '').trim();
    if (/^service( sunday)?$/i.test(name)) name = 'Sunday Service';
    return name || raw;
  }
  function niceDate(iso) {
    const d = new Date(new Date(iso).getTime() + JA_OFFSET);
    return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  }

  const box = $('.yt-embed');
  let ytApi = null, player = null, playerId = null, featured = null;
  const loadYT = () => {
    if (window.YT && window.YT.Player) return Promise.resolve(true);
    if (!ytApi) ytApi = new Promise(res => {
      window.onYouTubeIframeAPIReady = () => res(true);
      const sc = document.createElement('script');
      sc.src = 'https://www.youtube.com/iframe_api';
      sc.onerror = () => { ytApi = null; res(false); };   // blocked (ad blocker, strict browser)
      document.head.appendChild(sc);
    });
    // never wait forever: after 8 s carry on without the player
    return Promise.race([ytApi, new Promise(r => setTimeout(() => r(false), 8000))]);
  };
  // Puts YouTube's real player in the Watch box. Its reported length tells us if it's live:
  // a stream that is broadcasting right now has a length of 0.
  async function mountPlayer(id) {
    if (!(await loadYT())) return null;
    return new Promise(res => {
      setTimeout(() => res(player), 8000);
      box.innerHTML = '<div id="yt-player"></div>';
      playerId = id;
      player = new YT.Player('yt-player', {
        videoId: id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
        playerVars: { rel: 0, playsinline: 1 },
        events: { onReady: () => res(player), onError: () => res(null) },
      });
    });
  }
  function showFeatured(v, live) {
    window.__liveNow = live ? niceTitle(v.title) : null;
    const chip = $('#watch-chip');
    chip.textContent = live ? '● Live now' : 'Latest';
    chip.classList.toggle('chip--live', live);
    $('#watch-title').textContent = live ? niceTitle(v.title) : `${niceTitle(v.title)} · ${niceDate(v.published)}`;
    $('#watch-desc').textContent = live
      ? "We're streaming right now. Press play and worship with us live!"
      : "Thanks for joining us! Worship with the Watson's Hill family wherever you are.";
    renderCountdown();
  }
  async function syncYouTube() {
    let latest;
    try {
      const r = await fetch('/api/youtube', { cache: 'no-store' });
      if (!r.ok) return;
      latest = (await r.json()).latest || [];
    } catch (_) { return; }                       // offline or local preview: keep the built-in list
    if (!latest.length) return;
    featured = latest[0];
    const age = Date.now() - new Date(featured.published).getTime();

    // Right away: newest video in the main box (as "Latest") and the next four in the list.
    if (!player && box.dataset.id !== featured.id) {
      box.dataset.id = featured.id;
      const img = $('img', box);
      if (img) {
        img.onerror = () => { img.onerror = null; img.src = `https://i.ytimg.com/vi/${featured.id}/hqdefault.jpg`; };
        img.src = `https://i.ytimg.com/vi/${featured.id}/maxresdefault.jpg`;
        img.alt = niceTitle(featured.title);
      }
    }
    if (!window.__liveNow || window.__liveNow !== niceTitle(featured.title)) showFeatured(featured, false);
    $('#watch-list').innerHTML = latest.slice(1, 5).map(v => `
      <li class="is-in"><a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">
        <img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy">
        <div><small>${esc(niceDate(v.published))}</small><strong>${esc(niceTitle(v.title))}</strong></div></a></li>`).join('');

    // Then, if it's new enough to be a broadcast in progress, ask YouTube's player.
    if (age < CANDIDATE_MS) {
      if (playerId !== featured.id || !player) await mountPlayer(featured.id);
      const streaming = !!player && typeof player.getDuration === 'function' && player.getDuration() === 0;
      const live = streaming && (age < FRESH_MS || inServiceWindow(Date.now()));
      showFeatured(featured, live);
    }
  }
  syncYouTube();
  setInterval(() => { if (!document.hidden) syncYouTube(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncYouTube(); });

  $('#year').textContent = new Date().getFullYear();
})();
