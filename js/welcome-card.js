// 蓬溪中学 · 时光影集 v44 首访轻量「我的蓬中时光」欢迎卡 & 双氛围直达分流（0 新增 WebGL 纹理，零隐私上报）
const SEEN_KEY = 'pengxi_welcome_v44_seen';
const ERA_KEY = 'pengxi_visitor_era_v1';

const ERAS = [
  { id: 'pre1990',   label: '1990 以前' },
  { id: '1990_2005', label: '1990–2005 西街老校' },
  { id: '2006_2015', label: '2006–2015' },
  { id: '2016_2023', label: '2016–2023' },
  { id: '2024_now',  label: '2024–至今' },
  { id: 'visitor',   label: '校外访客' },
];

function hasShareOrDeepLinkParams() {
  try {
    const sp = new URLSearchParams(window.location.search || '');
    if (sp.get('welcome') === '1') return false;
    if (window.location.search && window.location.search.length > 1) return true;
    if (window.location.hash && window.location.hash.length > 1) return true;
  } catch (_) {}
  return false;
}

export function installWelcomeCard(ctx = {}) {
  let selectedEra = '2006_2015';
  try {
    const savedEra = localStorage.getItem(ERA_KEY);
    if (savedEra && ERAS.some((e) => e.id === savedEra)) selectedEra = savedEra;
  } catch (_) {}

  const modal = document.createElement('div');
  modal.id = 'welcomeModal';
  modal.className = 'welcome-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', '我的蓬中时光首访欢迎卡');
  modal.setAttribute('aria-hidden', 'true');
  modal.hidden = true;

  modal.innerHTML = `
    <div class="welcome-card" role="document">
      <button id="welcomeCloseBtn" type="button" class="welcome-close" aria-label="直接逛校园">
        <svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
      <div class="welcome-eyebrow">
        <svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18"/><path d="M5 19l4.5-8 3.5 5 3-4 3 7"/><path d="M14.5 6.5a2 2 0 1 1 0 .01"/></svg>
        <span>凤山书院 · 1014 学宫启脉 · 1924 创办中学</span>
      </div>
      <h2 class="welcome-title">好久不见，蓬中人。<br>你是哪一年走进凤凰山下的？</h2>
      <p class="welcome-sub">选一个熟悉的时光坐标（仅存本机浏览器，不收集任何个人隐私），直接开启你的回校路线。</p>
      <div id="welcomeEraGrid" class="welcome-era-grid" role="radiogroup" aria-label="选择入校年份区间">
        ${ERAS.map((e) => `<button type="button" class="welcome-era-btn${e.id === selectedEra ? ' active' : ''}" data-era="${e.id}" role="radio" aria-checked="${e.id === selectedEra ? 'true' : 'false'}">${e.label}</button>`).join('')}
      </div>
      <div class="welcome-routes">
        <button id="welcomeRealisticBtn" type="button" class="welcome-route-card">
          <span class="welcome-route-ico">
            <svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18"/><path d="M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/></svg>
          </span>
          <span class="welcome-route-copy">
            <strong>写实母校漫游</strong>
            <small>安静沉浸逛凤凰山四级台地、大石梯与百年建筑</small>
          </span>
        </button>
        <button id="welcomeAlbumBtn" type="button" class="welcome-route-card">
          <span class="welcome-route-ico">
            <svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 15-5-5-7 7"/></svg>
          </span>
          <span class="welcome-route-copy">
            <strong>翻开蓬中影集与校史</strong>
            <small>直达 219 幅时光影集，或查看西街老校三十年今昔对照</small>
          </span>
        </button>
        <button id="welcomeFunBtn" type="button" class="welcome-route-card accent">
          <span class="welcome-route-ico">
            <svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 4.8L19.5 8.5l-3.9 3.6 1 5.2L12 14.8 7.4 17.3l1-5.2-3.9-3.6 5.3-.7Z"/></svg>
          </span>
          <span class="welcome-route-copy">
            <strong>校园趣味探索</strong>
            <small>开启校园童年伙伴、医院救助治疗、零食有鸣与操场演武</small>
          </span>
        </button>
      </div>
      <div class="welcome-foot">
        <span class="welcome-note">随时可在右上「场景 ▾」或顶栏切换氛围与视图</span>
        <button id="welcomeSkipBtn" type="button" class="welcome-skip-btn">直接逛校园（跳过）</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  function markSeen() {
    try {
      localStorage.setItem(SEEN_KEY, '1');
      localStorage.setItem(ERA_KEY, selectedEra);
    } catch (_) {}
  }

  function syncEraUI() {
    modal.querySelectorAll('.welcome-era-btn').forEach((btn) => {
      const on = btn.dataset.era === selectedEra;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
  }

  function open() {
    syncEraUI();
    modal.hidden = false;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    return true;
  }

  function close(save = true) {
    if (save) markSeen();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.hidden = true;
    return true;
  }

  function reset() {
    try { localStorage.removeItem(SEEN_KEY); } catch (_) {}
    return true;
  }

  modal.querySelectorAll('.welcome-era-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedEra = btn.dataset.era || '2006_2015';
      try { localStorage.setItem(ERA_KEY, selectedEra); } catch (_) {}
      syncEraUI();
    });
  });

  modal.querySelector('#welcomeCloseBtn')?.addEventListener('click', () => {
    close(true);
    if (typeof ctx.onSkip === 'function') ctx.onSkip(selectedEra);
  });
  modal.querySelector('#welcomeSkipBtn')?.addEventListener('click', () => {
    close(true);
    if (typeof ctx.onSkip === 'function') ctx.onSkip(selectedEra);
  });
  modal.querySelector('#welcomeRealisticBtn')?.addEventListener('click', () => {
    close(true);
    if (typeof ctx.onRealisticWalk === 'function') ctx.onRealisticWalk(selectedEra);
  });
  modal.querySelector('#welcomeAlbumBtn')?.addEventListener('click', () => {
    close(true);
    if (typeof ctx.onHistoryOrAlbum === 'function') ctx.onHistoryOrAlbum(selectedEra);
  });
  modal.querySelector('#welcomeFunBtn')?.addEventListener('click', () => {
    close(true);
    if (typeof ctx.onFunExplore === 'function') ctx.onFunExplore(selectedEra);
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      close(true);
      if (typeof ctx.onSkip === 'function') ctx.onSkip(selectedEra);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      close(true);
      if (typeof ctx.onSkip === 'function') ctx.onSkip(selectedEra);
    }
  });

  // 首访判定：首次打开根路径时展示；已访问或带 URL 分享/直链参数时严格免打扰
  let seen = false;
  try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (_) {}
  const forceOpen = (() => {
    try { return new URLSearchParams(window.location.search || '').get('welcome') === '1'; } catch (_) { return false; }
  })();
  const suppressedByParams = hasShareOrDeepLinkParams();

  if (forceOpen || (!seen && !suppressedByParams)) {
    requestAnimationFrame(() => open());
  }

  return {
    open,
    close,
    reset,
    getState: () => {
      let storedSeen = false;
      try { storedSeen = localStorage.getItem(SEEN_KEY) === '1'; } catch (_) {}
      return {
        open: modal.classList.contains('open') && !modal.hidden,
        seen: storedSeen,
        selectedEra,
        suppressedByParams,
      };
    },
  };
}
