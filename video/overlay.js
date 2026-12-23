/* Solus video overlay — injected at runtime into live pages and stage pages.
   No dependencies. Defines window.__solusOverlay. */
(() => {
  if (window.__solusOverlay && window.__solusOverlay.__mounted) return;

  const old = ['so-style', 'so-tray', 'so-cur', 'so-spot', 'so-prog', 'so-banner'];
  old.forEach((id) => { const n = document.getElementById(id); if (n) n.remove(); });

  const isStage = location.pathname.includes('/video/stage/');
  if (isStage) document.documentElement.classList.add('so-stage');
  document.documentElement.classList.add('so-overlay');

  const style = document.createElement('style');
  style.id = 'so-style';
  style.textContent = `
    html.so-stage .src, html.so-stage .hintbar { display: none !important; }
    html.so-overlay #toast { bottom: 176px !important; }
    #so-base, #so-spot, #so-tray, #so-cur, #so-prog { pointer-events: none !important; box-sizing: border-box; }
    #so-prog { position: fixed; left: 0; top: 0; height: 3px; width: 100%; z-index: 2147483647; background: rgba(255,255,255,.07); }
    #so-prog i { display: block; height: 100%; width: 0%; background: linear-gradient(90deg, #ffb07f, #ff7943 55%, #ff5a1f); box-shadow: 0 0 14px rgba(255,121,67,.7); transition: width .45s linear; }
    #so-spot { position: fixed; z-index: 2147483644; opacity: 0; border: 2px solid rgba(255,121,67,.92); border-radius: 16px; box-shadow: 0 0 0 9999px rgba(2,4,8,.44), 0 0 0 6px rgba(255,121,67,.13), 0 0 42px rgba(255,121,67,.26); transition: opacity .28s ease, left .38s cubic-bezier(.2,.85,.25,1), top .38s cubic-bezier(.2,.85,.25,1), width .38s cubic-bezier(.2,.85,.25,1), height .38s cubic-bezier(.2,.85,.25,1); }
    #so-tray {
      position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
      width: min(1460px, calc(100vw - 88px));
      z-index: 2147483646;
      padding: 13px 28px 15px 28px;
      border-radius: 18px;
      border: 1px solid rgba(255,255,255,.15);
      background: linear-gradient(180deg, rgba(15,18,25,.915), rgba(7,9,13,.955));
      box-shadow: 0 26px 70px rgba(0,0,0,.58), 0 2px 0 rgba(255,255,255,.05) inset, 0 0 0 1px rgba(0,0,0,.4);
      -webkit-backdrop-filter: blur(18px) saturate(1.2); backdrop-filter: blur(18px) saturate(1.2);
      font-family: "Geist Variable", "Segoe UI", system-ui, sans-serif;
      color: #f7f4ef;
    }
    #so-meta { display: flex; align-items: center; gap: 10px; font-family: "IBM Plex Mono", "Cascadia Mono", Consolas, monospace; font-size: 12.5px; letter-spacing: .13em; text-transform: uppercase; color: #9aa3b5; height: 18px; }
    #so-dot { width: 8px; height: 8px; border-radius: 50%; background: #ff7943; box-shadow: 0 0 12px rgba(255,121,67,.9); flex: none; animation: so-pulse 2.2s ease-in-out infinite; }
    @keyframes so-pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .55; transform: scale(.82); } }
    #so-tag { color: #c9c4bd; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #so-step { margin-left: auto; color: #6e778a; letter-spacing: .16em; white-space: nowrap; }
    #so-cap { margin-top: 5px; font-size: 24px; line-height: 1.36; letter-spacing: -.012em; font-weight: 470; color: #f7f4ef; min-height: 65px; display: flex; align-items: center; transition: opacity .15s ease; text-wrap: pretty; }
    #so-cap.out { opacity: 0; }
    #so-cur { position: fixed; left: 1760px; top: 860px; width: 34px; height: 34px; z-index: 2147483647; margin-left: -4px; margin-top: -2px; transition: left .62s cubic-bezier(.22,.85,.25,1), top .62s cubic-bezier(.22,.85,.25,1); filter: drop-shadow(0 4px 7px rgba(0,0,0,.7)); opacity: 0; }
    #so-cur.on { opacity: 1; }
    #so-cur svg { display: block; width: 34px; height: 34px; }
    #so-cur .pressed { transform: scale(.9); transform-origin: 6px 4px; }
    .so-ripple { position: fixed; z-index: 2147483645; width: 24px; height: 24px; margin-left: -12px; margin-top: -12px; border-radius: 50%; border: 3px solid #ff9a68; box-shadow: 0 0 18px rgba(255,121,67,.65); animation: so-rip .62s cubic-bezier(.2,.7,.3,1) forwards; }
    @keyframes so-rip { 0% { transform: scale(.35); opacity: 1; } 100% { transform: scale(2.7); opacity: 0; } }
    #so-banner { position: fixed; top: 82px; left: 50%; transform: translateX(-50%) translateY(-10px) scale(.98); z-index: 2147483646; opacity: 0; max-width: 1480px; padding: 11px 22px 12px; border-radius: 12px; border: 1px solid rgba(255,192,120,.5); background: linear-gradient(180deg, rgba(28,21,14,.96), rgba(12,10,8,.97)); box-shadow: 0 18px 48px rgba(0,0,0,.55), 0 0 0 1px rgba(0,0,0,.4); color: #f3e7da; font-family: "IBM Plex Mono", "Cascadia Mono", Consolas, monospace; font-size: 15px; line-height: 1.4; letter-spacing: .06em; text-align: center; transition: opacity .32s ease, transform .45s cubic-bezier(.2,.85,.3,1); }
    #so-banner.on { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
    #so-banner b { color: #ffc078; font-weight: 500; }
    #so-banner .live { color: #7fe3b4; font-weight: 500; }
    #so-banner.off { border-color: rgba(127,227,180,.5); background: linear-gradient(180deg, rgba(12,24,20,.96), rgba(8,13,12,.97)); color: #d9efe7; }
  `;
  document.head.appendChild(style);

  const tray = document.createElement('div');
  tray.id = 'so-tray';
  tray.innerHTML = '<div id="so-meta"><span id="so-dot"></span><span id="so-tag">SOLUS · LIVE CAPTURE</span><span id="so-step"></span></div><div id="so-cap"></div>';
  document.documentElement.appendChild(tray);

  const spot = document.createElement('div');
  spot.id = 'so-spot';
  document.documentElement.appendChild(spot);

  const cur = document.createElement('div');
  cur.id = 'so-cur';
  cur.innerHTML = '<svg viewBox="0 0 34 34" xmlns="http://www.w3.org/2000/svg"><path d="M6 3.5 L6 26.2 L12.1 20.6 L16.9 30 L21.2 27.9 L16.5 18.8 L25 18.4 Z" fill="#ffffff" stroke="#0a0b0f" stroke-width="2.4" stroke-linejoin="round"/></svg>';
  document.documentElement.appendChild(cur);

  const prog = document.createElement('div');
  prog.id = 'so-prog';
  prog.innerHTML = '<i></i>';
  document.documentElement.appendChild(prog);

  const banner = document.createElement('div');
  banner.id = 'so-banner';
  document.documentElement.appendChild(banner);

  let bannerOn = false, bannerHtml = '';

  const $ = (id) => document.getElementById(id);
  let curText = '';
  let swapTimer = null;
  let lastXY = { x: 1760, y: 860 };

  const api = {
    __mounted: true,
    cursorShow() { cur.classList.add('on'); },
    cursorHide() { cur.classList.remove('on'); },
    move(x, y, dur = 620) {
      lastXY = { x, y };
      cur.style.transitionDuration = `${dur}ms, ${dur}ms`;
      cur.style.left = `${x}px`;
      cur.style.top = `${y}px`;
      cur.classList.add('on');
    },
    moveTo(sel, dx = 0, dy = 0, dur = 620) {
      const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const x = Math.round(r.left + r.width / 2 + dx);
      const y = Math.round(r.top + r.height / 2 + dy);
      api.move(x, y, dur);
      return { x, y, rect: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } };
    },
    moveToXY(x, y, dur = 620) { api.move(x, y, dur); },
    click(x, y, dur = 620) {
      if (x !== undefined) api.move(x, y, dur);
      const px = x !== undefined ? x : lastXY.x;
      const py = y !== undefined ? y : lastXY.y;
      setTimeout(() => {
        const rip = document.createElement('div');
        rip.className = 'so-ripple';
        rip.style.left = `${px}px`;
        rip.style.top = `${py}px`;
        document.documentElement.appendChild(rip);
        setTimeout(() => rip.remove(), 700);
      }, (dur || 0) + 60);
    },
    clickEl(sel, dx = 0, dy = 0, dur = 620) {
      const pos = api.moveTo(sel, dx, dy, dur);
      if (!pos) return null;
      api.click(pos.x, pos.y, dur);
      return pos;
    },
    caption(text, opts = {}) {
      if (opts.tag !== undefined) $('so-tag').textContent = opts.tag;
      if (opts.step !== undefined) $('so-step').textContent = opts.step;
      if (opts.progress !== undefined) api.progress(opts.progress);
      if (text === curText) return;
      curText = text;
      if (swapTimer) clearTimeout(swapTimer);
      const cap = $('so-cap');
      cap.classList.add('out');
      swapTimer = setTimeout(() => { cap.textContent = text; cap.classList.remove('out'); }, 130);
    },
    progress(frac) {
      const f = Math.max(0, Math.min(1, Number(frac) || 0));
      prog.firstElementChild.style.width = `${(f * 100).toFixed(2)}%`;
    },
    spot(sel, opts = {}) {
      const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const pad = opts.pad === undefined ? 10 : opts.pad;
      spot.style.left = `${Math.round(r.left - pad)}px`;
      spot.style.top = `${Math.round(r.top - pad)}px`;
      spot.style.width = `${Math.round(r.width + pad * 2)}px`;
      spot.style.height = `${Math.round(r.height + pad * 2)}px`;
      spot.style.opacity = '1';
      return true;
    },
    spotRect(rect, pad = 10) {
      spot.style.left = `${Math.round(rect.left - pad)}px`;
      spot.style.top = `${Math.round(rect.top - pad)}px`;
      spot.style.width = `${Math.round(rect.width + pad * 2)}px`;
      spot.style.height = `${Math.round(rect.height + pad * 2)}px`;
      spot.style.opacity = '1';
    },
    unspot() { spot.style.opacity = '0'; },
    banner(html, opts = {}) {
      if (!html) { banner.classList.remove('on', 'off'); bannerOn = false; return; }
      banner.innerHTML = html;
      banner.classList.toggle('off', opts.tone === 'off');
      bannerHtml = html; bannerOn = true;
      banner.classList.add('on');
    },
    bannerIfOff() { if (bannerOn) { banner.innerHTML = bannerHtml; banner.classList.add('on'); } },
    ripple(x, y) {
      const rip = document.createElement('div');
      rip.className = 'so-ripple';
      rip.style.left = `${x}px`;
      rip.style.top = `${y}px`;
      document.documentElement.appendChild(rip);
      setTimeout(() => rip.remove(), 700);
    },
  };
  window.__solusOverlay = api;
})();
