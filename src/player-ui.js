// Minimal player skin. It wraps the video area and moves the existing menus inside it.
const app = document.querySelector('#app');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  back: 'M19 12H5m7-7-7 7 7 7', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', fit: 'M3 5h18v14H3zM7 12V9h3m7 3v3h-3',
  menu: 'M4 6h12M4 12h12M4 18h7m5-3 5 3-5 3z', full: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5'
};
const time = s => { if (!Number.isFinite(s)) return '00:00'; s = Math.floor(s); const h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

function mount(shell, tools) {
  const np = document.createElement('div'); np.className = 'np show idle';
  shell.before(np); np.append(shell);
  np.insertAdjacentHTML('beforeend', `<div class="np-ui">
    <div class="np-top"><button data-np="back" aria-label="Back">${icon(I.back)}</button><div class="np-title"></div></div>
    <div class="np-mid"><button data-np="rew" aria-label="Back 10 seconds">−10</button><button data-np="play" aria-label="Play or pause">${icon(I.play)}</button><button data-np="fwd" aria-label="Forward 10 seconds">+10</button></div>
    <div class="np-bottom"><div class="np-seek"><span class="np-now">00:00</span><input type="range" min="0" max="1000" value="0" aria-label="Seek"><span class="np-end">00:00</span></div>
    <div class="np-actions"><button data-np="lock">${icon(I.lock)}<span>Lock</span></button><button data-np="fit">${icon(I.fit)}<span>Normal</span></button><button data-np="menu">${icon(I.menu)}<span>Source</span></button><button data-np="full">${icon(I.full)}<span>Full screen</span></button></div></div>
  </div><button class="np-unlock" data-np="lock">${icon(I.lock)} Unlock</button><div class="np-spin"></div>`);
  tools.classList.add('np-sheet'); np.append(tools);

  const q = s => np.querySelector(s), video = () => shell.querySelector('video');
  const range = q('input[type=range]'); let timer, lastTap = 0;
  const show = () => { np.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => { const v = video(); if (v && !v.paused && !np.classList.contains('menu')) np.classList.remove('show'); }, 3000); };
  const seek = n => { const v = video(); if (v?.duration) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + n)); };
  const sync = () => {
    const v = video();
    np.classList.toggle('idle', !v);
    np.classList.toggle('embed', !!shell.querySelector('iframe'));
    if (v) v.controls = false;
    q('[data-np=play]').innerHTML = icon(v && !v.paused ? I.pause : I.play);
    q('.np-now').textContent = time(v?.currentTime); q('.np-end').textContent = time(v?.duration);
    range.value = v?.duration ? v.currentTime / v.duration * 1000 : 0;
    const ep = location.hash.match(/ep=(\d+)/)?.[1] || 1;
    q('.np-title').textContent = `${app.querySelector('h1')?.textContent || ''} · Episode ${ep}`;
  };
  async function fullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!np.requestFullscreen) return video()?.webkitEnterFullscreen?.();
    await np.requestFullscreen();
    screen.orientation?.lock?.('landscape').catch(() => {});
  }
  for (const e of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'emptied']) shell.addEventListener(e, sync, true);
  for (const e of ['waiting', 'seeking']) shell.addEventListener(e, () => np.classList.add('busy'), true);
  for (const e of ['playing', 'canplay', 'seeked', 'error']) shell.addEventListener(e, () => np.classList.remove('busy'), true);
  new MutationObserver(sync).observe(shell, { childList: true, subtree: true });
  range.oninput = () => { const v = video(); if (v?.duration) v.currentTime = range.value / 1000 * v.duration; show(); };

  np.addEventListener('click', e => {
    if (e.target.closest('.np-sheet')) return;
    const act = e.target.closest('[data-np]')?.dataset.np, v = video();
    if (np.classList.contains('locked')) { if (act === 'lock') np.classList.remove('locked'); show(); return; }
    if (act === 'menu') np.classList.toggle('menu');
    else if (np.classList.contains('menu')) np.classList.remove('menu');
    else if (act === 'play' && v) v.paused ? v.play().catch(() => {}) : v.pause();
    else if (act === 'rew') seek(-10);
    else if (act === 'fwd') seek(10);
    else if (act === 'lock') np.classList.add('locked');
    else if (act === 'fit') {
      const modes = ['Normal', 'Stretch', 'Zoom'], next = (Number(np.dataset.fit || 0) + 1) % 3;
      np.dataset.fit = next;
      q('[data-np=fit] span').textContent = modes[next];
      q('.np-title').textContent = modes[next];
    }
    else if (act === 'full') fullscreen().catch(() => {});
    else if (act === 'back') document.fullscreenElement ? document.exitFullscreen() : history.back();
    else if (!act && !e.target.closest('input')) {
      // double tap on either side skips, single tap shows or hides the controls
      const now = Date.now(), box = np.getBoundingClientRect(), x = (e.clientX - box.left) / box.width;
      if (now - lastTap < 300 && (x < .35 || x > .65)) seek(x < .5 ? -10 : 10);
      else if (np.classList.contains('show') && v && !v.paused) { lastTap = now; np.classList.remove('show'); return; }
      lastTap = now;
    }
    show();
  });
  sync(); show();
}

new MutationObserver(() => {
  const shell = app.querySelector('.video-shell'), tools = app.querySelector('.player-tools');
  if (shell && tools && !shell.parentElement.classList.contains('np')) mount(shell, tools);
}).observe(app, { childList: true, subtree: true });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) screen.orientation?.unlock?.(); });
