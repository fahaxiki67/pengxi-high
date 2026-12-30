// 蓬溪中学 · 多学段多班级「🎞 同学回忆」独立暗号暗房墙
// 支持蓬溪 5 阶段筛选、去技术腔画册人话、中文输入法防误提交、各班独立 AES-256-GCM 加密隔离、URL 直达与 .pxclass.json 本地建包/导入即看
import { MODEL_CONTRIBUTE_FORM_URL, DOUYIN_PROFILE_URL, DOUYIN_HANDLE, copyPlainText } from './contribute.js?v=32';

const ASSET_VER = '28';
const VERIFY_PREFIX = 'PENGXI_ALUMNI_OK';
const DEFAULT_ITERATIONS = 120000;

export const ALUMNI_STAGES = [
  { id: 'all', label: '全部', icon: '🎞' },
  { id: 'junior', label: '初中部', icon: '📘' },
  { id: 'senior', label: '高中部', icon: '🎓' },
  { id: 'old_xijie', label: '西街老校记忆', icon: '🏛' },
  { id: 'club_dorm', label: '社团与宿舍', icon: '🏫' },
];

const STAGE_MAP = new Map(ALUMNI_STAGES.map((s) => [s.id, s]));

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < arr.length; i += chunk) {
    bin += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function slugifyId(raw) {
  const clean = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return clean || ('pxcls_' + Date.now().toString(36));
}

function resolveUrlWithVer(url) {
  if (!url) return '';
  if (/^(data:|blob:|https?:)/i.test(url)) return url;
  return url.includes('?') ? url : `${url}?v=${ASSET_VER}`;
}

async function deriveAesKey(pass, saltBytes, iterations, usages) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: iterations || DEFAULT_ITERATIONS, hash: 'SHA-256' },
    km,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

function loadImageFromBlob(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) { resolve(blob); return; }
      canvas.toBlob((fallback) => resolve(fallback), 'image/jpeg', quality);
    }, mime, quality);
  });
}

// 浏览器端生成清晰压缩图 + 不可逆低像素暖纸水彩柔光封面（在像素层面保护同学肖像隐私）
async function processUploadedPhoto(file) {
  const img = await loadImageFromBlob(file);
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const aspect = Number((srcW / srcH).toFixed(4));

  const maxSide = 1440;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  const cw = Math.max(64, Math.round(srcW * scale));
  const ch = Math.max(64, Math.round(srcH * scale));
  const clearCv = document.createElement('canvas');
  clearCv.width = cw;
  clearCv.height = ch;
  const clearCtx = clearCv.getContext('2d');
  clearCtx.drawImage(img, 0, 0, cw, ch);
  const clearBlob = await canvasToBlob(clearCv, 'image/webp', 0.84);
  const clearMime = clearBlob?.type || 'image/jpeg';
  const clearBuf = new Uint8Array(await clearBlob.arrayBuffer());

  // 不可逆低分辨率水彩柔光封面：先压至 28px 极低宽，再柔光放大并叠加蓬中暖纸胶片氛围
  const tinyW = 28;
  const tinyH = Math.max(16, Math.round(tinyW * srcH / srcW));
  const tinyCv = document.createElement('canvas');
  tinyCv.width = tinyW;
  tinyCv.height = tinyH;
  const tinyCtx = tinyCv.getContext('2d');
  tinyCtx.imageSmoothingEnabled = true;
  tinyCtx.imageSmoothingQuality = 'high';
  tinyCtx.drawImage(clearCv, 0, 0, tinyW, tinyH);

  const covW = 540;
  const covH = Math.max(240, Math.round(covW * srcH / srcW));
  const covCv = document.createElement('canvas');
  covCv.width = covW;
  covCv.height = covH;
  const covCtx = covCv.getContext('2d');
  covCtx.filter = 'blur(8px) saturate(0.84) contrast(0.94) brightness(1.04)';
  covCtx.drawImage(tinyCv, 0, 0, covW, covH);
  covCtx.filter = 'none';
  const grad = covCtx.createRadialGradient(covW * 0.5, covH * 0.5, covW * 0.16, covW * 0.5, covH * 0.5, covW * 0.72);
  grad.addColorStop(0, 'rgba(246, 242, 234, 0.08)');
  grad.addColorStop(1, 'rgba(42, 34, 24, 0.28)');
  covCtx.fillStyle = grad;
  covCtx.fillRect(0, 0, covW, covH);

  const coverBlob = await canvasToBlob(covCv, 'image/webp', 0.72);
  const coverBuf = new Uint8Array(await coverBlob.arrayBuffer());
  const coverDataUrl = `data:${coverBlob.type || 'image/jpeg'};base64,${bytesToB64(coverBuf)}`;

  return { clearBuf, clearMime, coverDataUrl, aspect };
}

// 在浏览器本地用本班专属暗号打包生成完整班级回忆包（.pxclass.json）
export async function encryptClassAlbumPack({
  stage = 'senior',
  grade = '',
  className = '',
  title = '',
  desc = '',
  creator = '',
  passcode = '',
  passHint = '',
  photos = [],
}) {
  const pass = String(passcode || '').trim();
  if (pass.length < 4) throw new Error('本班暗号至少需要 4 个字符。');
  if (!photos.length) throw new Error('请至少添加 1 张老合照。');
  if (!window.crypto || !window.crypto.subtle) throw new Error('当前页面环境不支持本地打包，请通过正式网址打开。');

  const stInfo = STAGE_MAP.get(stage) || STAGE_MAP.get('senior');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const aesKey = await deriveAesKey(pass, salt, DEFAULT_ITERATIONS, ['encrypt', 'decrypt']);

  const verifyIv = crypto.getRandomValues(new Uint8Array(12));
  const verifyPlain = new TextEncoder().encode(`${VERIFY_PREFIX}:${stage}:${Date.now()}`);
  const verifyCt = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: verifyIv }, aesKey, verifyPlain));

  const cleanGrade = String(grade || '').trim() || '往届';
  const cleanClass = String(className || '').trim() || '同学回忆录';
  const finalTitle = String(title || '').trim() || `${stInfo.label} · ${cleanGrade}${cleanClass}`;
  const albumId = `${stage}_${slugifyId(cleanGrade + '_' + cleanClass)}_${Date.now().toString(36).slice(-4)}`;

  const items = [];
  const tilts = [-1.8, 1.5, -1.2, 1.7, -1.4, 1.3];
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const processed = await processUploadedPhoto(p.file);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, processed.clearBuf));
    items.push({
      id: `${albumId}_p${String(i + 1).padStart(2, '0')}`,
      title: String(p.title || '').trim() || `${cleanClass}珍藏合影 #${i + 1}`,
      era: String(p.era || '').trim() || `${stInfo.label} · ${cleanGrade}`,
      stamp: String(p.stamp || '').trim() || cleanGrade.slice(0, 8),
      place: String(p.place || '').trim() || '蓬溪中学校园',
      note: String(p.note || '').trim() || '那些年一起在凤凰山下走过的日子，如今翻看依然闪闪发光。',
      contributor: String(p.contributor || creator || `${cleanClass}校友`).trim(),
      tilt: tilts[i % tilts.length],
      aspect: processed.aspect,
      coverDataUrl: processed.coverDataUrl,
      encB64: bytesToB64(ct),
      iv: bytesToB64(iv),
      mime: processed.clearMime,
    });
  }

  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return {
    format: 'pengxi-class-album-v1',
    id: albumId,
    stage: stInfo.id,
    stageLabel: stInfo.label,
    grade: cleanGrade,
    className: cleanClass,
    title: finalTitle,
    desc: String(desc || '').trim() || `${cleanGrade}${cleanClass}校友共建的独立暗号拍立得回忆墙。`,
    creator: String(creator || `${cleanClass}发起人`).trim(),
    createdAt: dateStr,
    passHint: String(passHint || '').trim() || `${cleanClass}群里约定的专属暗号`,
    coverDataUrl: items[0].coverDataUrl,
    kdf: 'PBKDF2-SHA256',
    iterations: DEFAULT_ITERATIONS,
    salt: bytesToB64(salt),
    verify: { iv: bytesToB64(verifyIv), ct: bytesToB64(verifyCt) },
    items,
  };
}

function normalizeManifest(raw) {
  if (!raw || typeof raw !== 'object') return [];
  if (Array.isArray(raw.albums)) {
    return raw.albums.map((a) => ({ ...a, source: a.source || 'official' }));
  }
  return [];
}

function validateImportedPack(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('文件格式无效，请选择 .pxclass.json 班级回忆包。');
  const album = obj.album && typeof obj.album === 'object' ? obj.album : obj;
  if (!album.id || !album.salt || !album.verify?.iv || !album.verify?.ct || !Array.isArray(album.items) || !album.items.length) {
    throw new Error('回忆包缺少必要的相册校验信息或照片列表。');
  }
  const st = STAGE_MAP.get(album.stage) && album.stage !== 'all' ? album.stage : 'club_dorm';
  return {
    ...album,
    id: String(album.id),
    stage: st,
    stageLabel: STAGE_MAP.get(st).label,
    grade: String(album.grade || '往届'),
    className: String(album.className || '班级相册'),
    title: String(album.title || `${album.grade || ''}${album.className || '班级回忆相册'}`),
    desc: String(album.desc || '由同学本地打包分享的班级回忆相册。'),
    creator: String(album.creator || '班级创建人'),
    passHint: String(album.passHint || '请向本班创建人获取专属暗号'),
    iterations: Math.max(10000, Number(album.iterations) || DEFAULT_ITERATIONS),
    source: 'local',
  };
}

export function createAlumniWallController({ openLightbox, openContribute }) {
  const root = document.getElementById('view-alumni');
  if (!root) return null;

  let albums = [];
  let activeStage = 'all';
  let searchQuery = '';
  let activeAlbumId = null;

  // 各班独立解锁映射：albumId -> { showingClear: boolean, urls: Map<itemId, blobUrl> }
  const unlockedMap = new Map();
  let creatorModal = null;
  let creatorDraftFiles = [];
  let lastCreatedPack = null;

  function getAlbum(id) {
    return albums.find((a) => a.id === id) || null;
  }

  function revokeAlbumUrls(albumId) {
    const st = unlockedMap.get(albumId);
    if (!st) return;
    st.urls.forEach((url) => URL.revokeObjectURL(url));
    st.urls.clear();
    unlockedMap.delete(albumId);
  }

  function setStatus(msg, isErr = false) {
    const el = document.getElementById('alumniStatusMsg');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('err', Boolean(isErr));
  }

  function setLobbyStatus(msg, isErr = false) {
    const el = document.getElementById('alumniLobbyMsg');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('err', Boolean(isErr));
  }

  function syncUrlParam(album) {
    try {
      const u = new URL(location.href);
      u.searchParams.set('view', 'alumni');
      if (album) {
        u.searchParams.set('stage', album.stage);
        u.searchParams.set('album', album.id);
      } else {
        u.searchParams.delete('album');
        if (activeStage !== 'all') u.searchParams.set('stage', activeStage);
        else u.searchParams.delete('stage');
      }
      history.replaceState(null, '', u.pathname + u.search);
    } catch (_) {}
  }

  function getAlbumShareUrl(album) {
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      u.searchParams.set('view', 'alumni');
      u.searchParams.set('stage', album.stage);
      u.searchParams.set('album', album.id);
      return u.toString();
    } catch (_) {
      return `?view=alumni&stage=${encodeURIComponent(album.stage)}&album=${encodeURIComponent(album.id)}`;
    }
  }

  function downloadPackJson(packObj) {
    const exportObj = { ...packObj };
    delete exportObj.source;
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = `蓬中_${packObj.stageLabel || '回忆'}_${packObj.grade || ''}_${packObj.className || '班级相册'}`
      .replace(/[^\u4e00-\u9fa5A-Za-z0-9_()（）-]+/g, '_');
    a.download = `${safeName}.pxclass.json`;
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function renderStageBar() {
    const bar = document.getElementById('alumniStageTabs');
    if (!bar) return;
    bar.innerHTML = ALUMNI_STAGES.map((st) => {
      const count = st.id === 'all'
        ? albums.length
        : albums.filter((a) => a.stage === st.id).length;
      const isAct = activeStage === st.id;
      return `<button type="button" class="alumni-stage-chip${isAct ? ' active' : ''}" data-stage="${esc(st.id)}" aria-pressed="${isAct}">
        <span>${st.icon} ${esc(st.label)}</span>
        <em class="alumni-stage-count">${count}</em>
      </button>`;
    }).join('');
    bar.querySelectorAll('button[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeStage = btn.dataset.stage || 'all';
        renderStageBar();
        renderLobbyCards();
        if (!activeAlbumId) syncUrlParam(null);
      });
    });
  }

  function renderLobbyCards() {
    const grid = document.getElementById('alumniAlbumGrid');
    if (!grid) return;
    const q = searchQuery.trim().toLowerCase();
    const list = albums.filter((a) => {
      if (activeStage !== 'all' && a.stage !== activeStage) return false;
      if (!q) return true;
      const hay = `${a.stageLabel} ${a.grade} ${a.className} ${a.title} ${a.desc} ${a.creator}`.toLowerCase();
      return hay.includes(q);
    });

    if (!list.length) {
      const stInfo = STAGE_MAP.get(activeStage) || ALUMNI_STAGES[0];
      const stageText = activeStage === 'all' ? '蓬中同学回忆暗房大厅' : `「${stInfo.label}」`;
      grid.innerHTML = `
        <div class="alumni-empty-stage">
          <strong>${stageText}正静候第一本班级回忆相册入驻</strong>
          <p>每个班级都可由同学在手机或电脑上自己建册、自定本班专属暗号：封面呈现柔和暖纸水彩氛围，只有对上本班暗号的老同学才能展开清晰原照，彼此独立互不相通。</p>
          <div class="alumni-empty-actions">
            <button type="button" class="alumni-btn-primary" id="alumniEmptyCreateBtn">✨ 创建${activeStage === 'all' ? '我们班的' : stInfo.label + '首个'}回忆相册</button>
            <button type="button" class="alumni-btn-soft" id="alumniEmptyImportBtn">📂 导入本班回忆包（.pxclass.json）</button>
          </div>
        </div>`;
      grid.querySelector('#alumniEmptyCreateBtn')?.addEventListener('click', () => {
        openCreatorModal(activeStage === 'all' ? 'senior' : activeStage);
      });
      grid.querySelector('#alumniEmptyImportBtn')?.addEventListener('click', () => {
        document.getElementById('alumniPackFileInput')?.click();
      });
      return;
    }

    grid.innerHTML = list.map((a) => {
      const stInfo = STAGE_MAP.get(a.stage) || ALUMNI_STAGES[0];
      const unlocked = unlockedMap.has(a.id);
      const coverSrc = a.coverDataUrl || resolveUrlWithVer(a.cover || a.items[0]?.cover || '');
      const localTag = a.source === 'local' ? '<span class="alumni-tag local">本机导入</span>' : '<span class="alumni-tag official">已入驻</span>';
      return `
        <article class="alumni-album-card" data-album-id="${esc(a.id)}">
          <div class="alumni-album-cover">
            <img src="${esc(coverSrc)}" alt="${esc(a.title)}" loading="lazy" draggable="false">
            <span class="alumni-album-stage">${stInfo.icon} ${esc(a.stageLabel || stInfo.label)}</span>
            <span class="alumni-album-lock${unlocked ? ' unlocked' : ''}">${unlocked ? '✨ 已显影' : '🔒 独立暗号'}</span>
          </div>
          <div class="alumni-album-body">
            <div class="alumni-album-head">
              <h3>${esc(a.title)}</h3>
              ${localTag}
            </div>
            <p class="alumni-album-desc">${esc(a.desc)}</p>
            <div class="alumni-album-meta">
              <span>📷 ${a.items.length} 张合照</span>
              <span>📮 ${esc(a.creator || '本班校友')}</span>
            </div>
            <div class="alumni-album-foot">
              <span class="alumni-album-hint">提示：${esc(a.passHint || '本班约定暗号')}</span>
              <button type="button" class="alumni-btn-primary alumni-enter-btn" data-enter="${esc(a.id)}">翻开相册 →</button>
            </div>
          </div>
        </article>`;
    }).join('');

    grid.querySelectorAll('.alumni-album-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        openAlbum(card.dataset.albumId);
      });
    });
    grid.querySelectorAll('button[data-enter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openAlbum(btn.dataset.enter);
      });
    });
  }

  function updateDetailVaultUI(album) {
    const st = unlockedMap.get(album.id);
    const unlocked = Boolean(st);
    const showingClear = Boolean(st && st.showingClear);

    const badge = document.getElementById('alumniLockBadge');
    const titleEl = document.getElementById('alumniDetailTitle');
    const subEl = document.getElementById('alumniDetailSub');
    const descEl = document.getElementById('alumniVaultDesc');
    const inp = document.getElementById('alumniPassInput');
    const unlockBtn = document.getElementById('alumniUnlockBtn');
    const toggleBtn = document.getElementById('alumniToggleBlurBtn');
    const lockBtn = document.getElementById('alumniLockBtn');
    const exportBtn = document.getElementById('alumniExportLocalBtn');
    const removeBtn = document.getElementById('alumniRemoveLocalBtn');

    if (titleEl) titleEl.textContent = album.title;
    if (subEl) subEl.textContent = `${album.stageLabel || ''} · ${album.grade || ''} · 共 ${album.items.length} 张合照 · 创建：${album.creator || '本班校友'}`;
    if (descEl) {
      descEl.textContent = unlocked
        ? `当前已进入「${album.title}」清晰原照模式，仅对本班打开，其他班级相册仍保持各自独立上锁。`
        : `这本相册只属于本班同学（暗号提示：${album.passHint || '请向本班老同学确认约定的暗号'}），和其他届、其他班互不相通。`;
    }
    if (badge) {
      badge.textContent = unlocked
        ? (showingClear ? '✨ 本班已显影 · 清晰原照' : '🌫 本班已解锁 · 柔光画册')
        : '🔒 本班专属暗房锁';
      badge.classList.toggle('unlocked', unlocked);
    }
    if (inp) {
      inp.hidden = unlocked;
      inp.placeholder = `输入「${album.className || '本班'}」约定的暗号…`;
    }
    if (unlockBtn) unlockBtn.hidden = unlocked;
    if (toggleBtn) {
      toggleBtn.hidden = !unlocked;
      toggleBtn.textContent = showingClear ? '🌫 切回水彩柔光' : '✨ 看清晰原照';
    }
    if (lockBtn) lockBtn.hidden = !unlocked;
    if (exportBtn) exportBtn.hidden = album.source !== 'local';
    if (removeBtn) removeBtn.hidden = album.source !== 'local';
  }

  function renderAlbumCards(album, animateDevelop = false) {
    const wall = document.getElementById('alumniWall');
    if (!wall || !album) return;
    const st = unlockedMap.get(album.id);
    const unlocked = Boolean(st);
    const showingClear = Boolean(st && st.showingClear);

    wall.innerHTML = '';
    album.items.forEach((it, idx) => {
      const clearUrl = st ? st.urls.get(it.id) : null;
      const useClear = unlocked && showingClear && clearUrl;
      const coverSrc = it.coverDataUrl || resolveUrlWithVer(it.cover);
      const slot = document.createElement('div');
      slot.className = 'polaroid-slot';
      slot.innerHTML = `
        <div class="polaroid-card" style="--tilt:${Number(it.tilt || 0)}deg" data-aid="${esc(it.id)}">
          <div class="polaroid-tape"></div>
          <div class="polaroid-face polaroid-front">
            <div class="polaroid-photo-wrap${useClear && animateDevelop ? ' developing' : ''}">
              <img src="${esc(useClear ? clearUrl : coverSrc)}" alt="${esc(it.title)}" loading="lazy" draggable="false">
              <span class="polaroid-privacy-tag${useClear ? ' clear' : ''}">${useClear ? '✨ 原照已显影' : '🔒 柔光保护中'}</span>
              <span class="polaroid-stamp">${esc(it.stamp || '')}</span>
            </div>
            <div class="polaroid-meta">
              <div class="polaroid-meta-l">
                <span class="polaroid-era">${esc(it.era || '')}</span>
                <h3 class="polaroid-title">${esc(it.title || '')}</h3>
              </div>
              <div class="polaroid-btns">
                ${useClear ? '<button type="button" class="polaroid-mini-btn" data-act="zoom">🔍 大图</button>' : ''}
                <button type="button" class="polaroid-mini-btn" data-act="flip">🔄 翻面</button>
              </div>
            </div>
          </div>
          <div class="polaroid-face polaroid-back">
            <div class="polaroid-back-head">
              <strong>${esc(it.title || '')}</strong>
              <span>${esc(it.era || '')}</span>
            </div>
            <p class="polaroid-back-note">“${esc(it.note || '')}”</p>
            <div class="polaroid-back-info">
              <span>📍 记忆地点：${esc(it.place || '蓬溪中学校园')}</span>
              <span>📮 珍藏来源：${esc(it.contributor || album.creator || '本班校友')}</span>
            </div>
            <div class="polaroid-back-foot">
              <span style="font-size:11px;color:#8A7E6E">如涉及本人不愿展示可随时联系撤除</span>
              <button type="button" class="polaroid-mini-btn" data-act="flip">↩ 翻回正面</button>
            </div>
          </div>
        </div>`;

      const card = slot.querySelector('.polaroid-card');
      const photoWrap = slot.querySelector('.polaroid-photo-wrap');
      const buildLbList = () => album.items.map((x) => ({
        p: (st && st.urls.get(x.id)) || x.coverDataUrl || resolveUrlWithVer(x.cover),
        t: x.title,
        d: x.era,
        c: `${x.place || album.title}（本班珍藏旧照，请勿随意转发外传）`,
      }));

      if (photoWrap) {
        photoWrap.addEventListener('contextmenu', (e) => e.preventDefault());
        photoWrap.addEventListener('click', () => {
          if (useClear && typeof openLightbox === 'function') openLightbox(buildLbList(), idx);
          else card.classList.toggle('flipped');
        });
      }
      slot.querySelectorAll('button[data-act="flip"]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          card.classList.toggle('flipped');
        });
      });
      const zoomBtn = slot.querySelector('button[data-act="zoom"]');
      if (zoomBtn) {
        zoomBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (typeof openLightbox === 'function') openLightbox(buildLbList(), idx);
        });
      }
      wall.appendChild(slot);
    });
  }

  function openLobby() {
    activeAlbumId = null;
    const lobby = document.getElementById('alumniLobbyView');
    const detail = document.getElementById('alumniDetailView');
    if (lobby) lobby.hidden = false;
    if (detail) detail.hidden = true;
    setStatus('');
    renderStageBar();
    renderLobbyCards();
    syncUrlParam(null);
  }

  function openAlbum(albumId) {
    const album = getAlbum(albumId);
    if (!album) { openLobby(); return false; }
    activeAlbumId = album.id;
    const lobby = document.getElementById('alumniLobbyView');
    const detail = document.getElementById('alumniDetailView');
    if (lobby) lobby.hidden = true;
    if (detail) detail.hidden = false;
    const inp = document.getElementById('alumniPassInput');
    if (inp) inp.value = '';
    setStatus('');
    updateDetailVaultUI(album);
    renderAlbumCards(album, false);
    syncUrlParam(album);
    return true;
  }

  function lockActiveAlbum() {
    const album = getAlbum(activeAlbumId);
    if (!album) return;
    revokeAlbumUrls(album.id);
    const inp = document.getElementById('alumniPassInput');
    if (inp) inp.value = '';
    updateDetailVaultUI(album);
    renderAlbumCards(album, false);
    setStatus(`「${album.title}」已重新合上暗房锁，照片恢复柔光画册封面。`);
  }

  async function unlockAlbumWithPass(rawPass, targetAlbumId = null) {
    const id = targetAlbumId || activeAlbumId || albums[0]?.id;
    const album = getAlbum(id);
    if (!album) { setStatus('请先选择一本班级相册。', true); return false; }
    if (activeAlbumId !== album.id) openAlbum(album.id);

    const pass = String(rawPass || '').trim();
    if (!pass) { setStatus('请先输入本班约定的专属暗号。', true); return false; }
    if (!window.crypto || !window.crypto.subtle) {
      setStatus('当前环境暂不支持展开原照，请通过正式网址打开。', true);
      return false;
    }

    const btn = document.getElementById('alumniUnlockBtn');
    if (btn) { btn.disabled = true; btn.textContent = '正在核对…'; }
    setStatus('正在核对本班暗号，请稍候…');
    try {
      const aesKey = await deriveAesKey(pass, b64ToBytes(album.salt), album.iterations, ['decrypt']);
      const vPlain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(album.verify.iv) },
        aesKey,
        b64ToBytes(album.verify.ct)
      );
      if (!new TextDecoder().decode(vPlain).startsWith(VERIFY_PREFIX)) throw new Error('verify_fail');

      revokeAlbumUrls(album.id);
      const urlMap = new Map();
      await Promise.all(album.items.map(async (it) => {
        let cipherBuf;
        if (it.encB64) {
          cipherBuf = b64ToBytes(it.encB64);
        } else {
          const resp = await fetch(resolveUrlWithVer(it.enc));
          if (!resp.ok) throw new Error(`fetch_${it.id}`);
          cipherBuf = await resp.arrayBuffer();
        }
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(it.iv) }, aesKey, cipherBuf);
        const blob = new Blob([plain], { type: it.mime || 'image/webp' });
        urlMap.set(it.id, URL.createObjectURL(blob));
      }));

      unlockedMap.set(album.id, { showingClear: true, urls: urlMap });
      const inp = document.getElementById('alumniPassInput');
      if (inp) inp.value = '';
      updateDetailVaultUI(album);
      renderAlbumCards(album, true);
      renderStageBar();
      setStatus(`✨ 「${album.title}」暗号对上啦！点照片可看大图，请勿随意截图外传，一起护好同学和老师隐私。`);
      return true;
    } catch (_) {
      setStatus(`暗号不太对哦，请核对「${album.className || album.title}」群里约定的专属暗号（${album.passHint || '各班独立暗号'}）。`, true);
      return false;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🔑 展开原照'; }
    }
  }

  function registerLocalAlbum(packObj, autoOpen = true) {
    const album = validateImportedPack(packObj);
    const exIdx = albums.findIndex((a) => a.id === album.id);
    if (exIdx >= 0) {
      revokeAlbumUrls(album.id);
      albums[exIdx] = album;
    } else {
      albums.unshift(album);
    }
    renderStageBar();
    renderLobbyCards();
    if (autoOpen) openAlbum(album.id);
    return album;
  }

  function createCreatorModalDom() {
    if (creatorModal) return creatorModal;
    const mask = document.createElement('div');
    mask.id = 'alumniCreateModal';
    mask.className = 'card-modal alumni-create-modal';
    mask.setAttribute('aria-hidden', 'true');
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-label', '创建我们班的回忆相册');

    const stageOpts = ALUMNI_STAGES.filter((s) => s.id !== 'all')
      .map((s) => `<option value="${esc(s.id)}">${s.icon} ${esc(s.label)}</option>`)
      .join('');

    mask.innerHTML = `
      <div class="card-dialog alumni-create-dialog">
        <div class="card-dialog-head">
          <div>
            <h3>✨ 创建我们班的回忆相册</h3>
            <p>由发起同学自定本班暗号，所有照片都在你自己的浏览器里直接封装保护，外人与站长都看不到原照与明文暗号</p>
          </div>
          <button id="acCloseBtn" type="button" class="btn-icon" aria-label="关闭">✕</button>
        </div>

        <form id="acForm" class="ac-form">
          <div class="ac-grid">
            <label class="card-field">
              <span>所属学段或圈子（必选）</span>
              <select id="acStage">${stageOpts}</select>
            </label>
            <label class="card-field">
              <span>届别（如 高2019级 / 初98级）</span>
              <input id="acGrade" type="text" maxlength="18" required placeholder="例如：高2019级">
            </label>
            <label class="card-field">
              <span>班级或社团名称</span>
              <input id="acClassName" type="text" maxlength="22" required placeholder="例如：高三(6)班">
            </label>
            <label class="card-field">
              <span>发起人署名（选填）</span>
              <input id="acCreator" type="text" maxlength="20" placeholder="例如：6班班长 / 校友小李">
            </label>
          </div>

          <label class="card-field">
            <span>相册简介（在大厅公开可见，请勿写私人联系方式）</span>
            <input id="acDesc" type="text" maxlength="90" placeholder="例如：那年凤凰山下文昌楼前的青春，输对我们班暗号即可翻看清晰合影。">
          </label>

          <div class="ac-grid ac-pass-box">
            <label class="card-field">
              <span>设定本班专属暗号（4–24字，支持中文）</span>
              <input id="acPass" type="text" inputmode="text" lang="zh-CN" maxlength="24" required autocomplete="off" placeholder="例如：文昌楼六班必胜">
            </label>
            <label class="card-field">
              <span>再输一遍确认暗号</span>
              <input id="acPass2" type="text" inputmode="text" lang="zh-CN" maxlength="24" required autocomplete="off" placeholder="再输入一遍本班暗号">
            </label>
            <label class="card-field ac-span-2">
              <span>给老同学的暗号提示（公开可见，切勿写出暗号本身）</span>
              <input id="acPassHint" type="text" maxlength="44" placeholder="例如：当年班主任姓氏+我们班口号（进班群看公告）">
            </label>
          </div>

          <div class="ac-photo-sec">
            <div class="ac-photo-head">
              <strong>📷 添加本班老合照（1～12 张，自动生成暖纸水彩封面并锁进回忆包）</strong>
              <button id="acAddPhotosBtn" type="button" class="alumni-btn-soft">+ 选择照片</button>
              <input id="acPhotoInput" type="file" accept="image/*" multiple hidden>
            </div>
            <div id="acPhotoList" class="ac-photo-list">
              <div class="ac-photo-empty">还没选照片，点右上角「+ 选择照片」添加班级毕业照、德才广场或怀昔园合影。</div>
            </div>
          </div>

          <div id="acStatus" class="alumni-status-msg" role="status" aria-live="polite"></div>

          <div id="acResultBox" class="ac-result-box" hidden>
            <strong>🎉 本班专属回忆包已生成，并已载入当前网页！</strong>
            <p>你可以现在关掉弹窗直接试输本班暗号体验显影；接下来可以把 <code>.pxclass.json</code> 发到同学群离线导入即看，或联系宁静De太阳族收录进大厅：</p>
            <div class="ac-result-actions">
              <button id="acDownloadAgainBtn" type="button" class="alumni-btn-primary">💾 下载 .pxclass.json 回忆包</button>
              <button id="acSubmitOfficialBtn" type="button" class="alumni-btn-soft">📮 复制建班说明并联系收录 →</button>
            </div>
          </div>

          <div class="contrib-foot">
            <button id="acCancelBtn" type="button" class="alumni-btn-soft">关闭</button>
            <button id="acSubmitBtn" type="submit" class="alumni-btn-primary">🔐 本地封装回忆包并预览</button>
          </div>
        </form>
      </div>`;

    document.body.appendChild(mask);

    const closeSelf = () => {
      mask.classList.remove('open');
      mask.setAttribute('aria-hidden', 'true');
    };
    const setAcStatus = (msg, isErr = false) => {
      const el = mask.querySelector('#acStatus');
      if (!el) return;
      el.textContent = msg || '';
      el.classList.toggle('err', Boolean(isErr));
    };

    const renderDraftPhotos = () => {
      const box = mask.querySelector('#acPhotoList');
      if (!box) return;
      if (!creatorDraftFiles.length) {
        box.innerHTML = '<div class="ac-photo-empty">还没选照片，点右上角「+ 选择照片」添加班级毕业照、德才广场或怀昔园合影。</div>';
        return;
      }
      box.innerHTML = creatorDraftFiles.map((item, idx) => `
        <div class="ac-photo-row" data-idx="${idx}">
          <div class="ac-photo-row-head">
            <span>#${idx + 1} · ${esc(item.file.name)}</span>
            <button type="button" class="walk-panel-x" data-rm="${idx}" aria-label="移除照片">✕</button>
          </div>
          <div class="ac-photo-inputs">
            <input type="text" data-field="title" data-idx="${idx}" value="${esc(item.title)}" maxlength="36" placeholder="照片标题，如：德才广场毕业合影">
            <input type="text" data-field="place" data-idx="${idx}" value="${esc(item.place)}" maxlength="28" placeholder="拍摄地点，如：文昌大楼大石梯">
            <input type="text" data-field="note" data-idx="${idx}" value="${esc(item.note)}" maxlength="90" placeholder="同学录寄语（点照片翻面可见）">
          </div>
        </div>`).join('');

      box.querySelectorAll('button[data-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          creatorDraftFiles.splice(Number(btn.dataset.rm), 1);
          renderDraftPhotos();
        });
      });
      box.querySelectorAll('input[data-field]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const item = creatorDraftFiles[Number(inp.dataset.idx)];
          if (item) item[inp.dataset.field] = inp.value;
        });
      });
    };

    // 防止中文输入法敲回车选字时误触提交
    ['#acPass', '#acPass2', '#acGrade', '#acClassName'].forEach((sel) => {
      const el = mask.querySelector(sel);
      if (el) {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
        });
      }
    });

    mask.querySelector('#acAddPhotosBtn').addEventListener('click', () => mask.querySelector('#acPhotoInput').click());
    mask.querySelector('#acPhotoInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      for (const f of files) {
        if (creatorDraftFiles.length >= 12) break;
        const baseName = f.name.replace(/\.[^.]+$/, '').slice(0, 24);
        creatorDraftFiles.push({
          file: f,
          title: baseName || `班级合影 #${creatorDraftFiles.length + 1}`,
          place: '蓬溪中学校园',
          note: '',
        });
      }
      e.target.value = '';
      renderDraftPhotos();
    });

    mask.querySelector('#acForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const stage = mask.querySelector('#acStage').value;
      const grade = mask.querySelector('#acGrade').value.trim();
      const className = mask.querySelector('#acClassName').value.trim();
      const creator = mask.querySelector('#acCreator').value.trim();
      const desc = mask.querySelector('#acDesc').value.trim();
      const pass = mask.querySelector('#acPass').value.trim();
      const pass2 = mask.querySelector('#acPass2').value.trim();
      const passHint = mask.querySelector('#acPassHint').value.trim();

      if (!grade || !className) { setAcStatus('请填写届别和班级名称。', true); return; }
      if (pass.length < 4) { setAcStatus('本班暗号至少需要 4 个字符。', true); return; }
      if (pass !== pass2) { setAcStatus('两次输入的暗号不一致，请核对后再试。', true); return; }
      if (!creatorDraftFiles.length) { setAcStatus('请至少选择 1 张老合照。', true); return; }

      const submitBtn = mask.querySelector('#acSubmitBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = '正在本地封装…';
      setAcStatus('正在生成暖纸水彩柔光封面并封存照片，请稍候…');

      try {
        const pack = await encryptClassAlbumPack({
          stage,
          grade,
          className,
          desc,
          creator,
          passcode: pass,
          passHint,
          photos: creatorDraftFiles,
        });
        lastCreatedPack = pack;
        registerLocalAlbum(pack, true);
        downloadPackJson(pack);
        mask.querySelector('#acResultBox').hidden = false;
        setAcStatus(`✅ 已生成「${pack.title}」专属回忆包（共 ${pack.items.length} 张），不含任何明文暗号或未受保护原照。`);
      } catch (err) {
        setAcStatus(err?.message || '本地打包失败，请换一张常见格式图片再试。', true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '🔐 本地封装回忆包并预览';
      }
    });

    mask.querySelector('#acDownloadAgainBtn').addEventListener('click', () => {
      if (lastCreatedPack) downloadPackJson(lastCreatedPack);
    });

    mask.querySelector('#acSubmitOfficialBtn').addEventListener('click', async () => {
      if (!lastCreatedPack) return;
      const summary = `【蓬中班级回忆相册入驻｜${lastCreatedPack.stageLabel}｜${lastCreatedPack.grade}｜${lastCreatedPack.className}｜共${lastCreatedPack.items.length}张｜发起人：${lastCreatedPack.creator}｜已本地封装(.pxclass.json)】`;
      await copyPlainText(summary);
      const hasForm = Boolean(MODEL_CONTRIBUTE_FORM_URL && /^https?:\/\//i.test(MODEL_CONTRIBUTE_FORM_URL));
      const targetUrl = hasForm ? MODEL_CONTRIBUTE_FORM_URL : DOUYIN_PROFILE_URL;
      setAcStatus(`已复制建班说明：${summary}，正在打开${hasForm ? '蓬中专属收集表' : `宁静De太阳族抖音主页（抖音号 ${DOUYIN_HANDLE}）`}，发送刚刚下载的 .pxclass.json 文件即可申请入驻。`);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    });

    mask.querySelector('#acCloseBtn').addEventListener('click', closeSelf);
    mask.querySelector('#acCancelBtn').addEventListener('click', closeSelf);
    mask.addEventListener('click', (e) => { if (e.target === mask) closeSelf(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mask.classList.contains('open')) closeSelf(); });

    mask._renderDraftPhotos = renderDraftPhotos;
    mask._setAcStatus = setAcStatus;
    creatorModal = mask;
    return mask;
  }

  function openCreatorModal(presetStage = null) {
    const mask = createCreatorModalDom();
    if (presetStage && STAGE_MAP.has(presetStage) && presetStage !== 'all') {
      mask.querySelector('#acStage').value = presetStage;
    }
    mask.querySelector('#acResultBox').hidden = true;
    mask._setAcStatus('');
    mask._renderDraftPhotos();
    mask.classList.add('open');
    mask.setAttribute('aria-hidden', 'false');
    return true;
  }

  function bindEvents() {
    const searchInp = document.getElementById('alumniSearchInput');
    if (searchInp && !searchInp.dataset.bound) {
      searchInp.dataset.bound = '1';
      searchInp.addEventListener('input', () => {
        searchQuery = searchInp.value || '';
        renderLobbyCards();
      });
    }

    const createBtn = document.getElementById('alumniOpenCreateBtn');
    if (createBtn && !createBtn.dataset.bound) {
      createBtn.dataset.bound = '1';
      createBtn.addEventListener('click', () => openCreatorModal(activeStage === 'all' ? 'senior' : activeStage));
    }
    const bottomCreateBtn = document.getElementById('alumniBottomCreateBtn');
    if (bottomCreateBtn && !bottomCreateBtn.dataset.bound) {
      bottomCreateBtn.dataset.bound = '1';
      bottomCreateBtn.addEventListener('click', () => openCreatorModal(activeStage === 'all' ? 'senior' : activeStage));
    }
    const bottomContribBtn = document.getElementById('alumniContribBtn');
    if (bottomContribBtn && !bottomContribBtn.dataset.bound) {
      bottomContribBtn.dataset.bound = '1';
      bottomContribBtn.addEventListener('click', () => {
        if (typeof openContribute === 'function') openContribute({ tab: 'photo' });
      });
    }

    const importBtn = document.getElementById('alumniImportPackBtn');
    const fileInp = document.getElementById('alumniPackFileInput');
    if (importBtn && fileInp && !importBtn.dataset.bound) {
      importBtn.dataset.bound = '1';
      importBtn.addEventListener('click', () => fileInp.click());
      fileInp.addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        try {
          const text = await f.text();
          const parsed = JSON.parse(text);
          const album = registerLocalAlbum(parsed, true);
          setLobbyStatus('');
          setStatus(`📂 已载入「${album.title}」（${album.items.length} 张合照），输入该班约定的专属暗号即可展开原照。`);
        } catch (err) {
          setLobbyStatus(err?.message || '读取回忆包失败，请确认选择的是 .pxclass.json 文件。', true);
        }
      });
    }

    const backBtn = document.getElementById('alumniBackLobbyBtn');
    if (backBtn && !backBtn.dataset.bound) {
      backBtn.dataset.bound = '1';
      backBtn.addEventListener('click', openLobby);
    }

    const shareBtn = document.getElementById('alumniCopyShareBtn');
    if (shareBtn && !shareBtn.dataset.bound) {
      shareBtn.dataset.bound = '1';
      shareBtn.addEventListener('click', async () => {
        const album = getAlbum(activeAlbumId);
        if (!album) return;
        const url = getAlbumShareUrl(album);
        await copyPlainText(url);
        setStatus(album.source === 'local'
          ? '这本相册目前仅保存在当前设备里，请把 .pxclass.json 回忆包发到同学群离线导入即看，或联系收录大厅后即可链接直达。'
          : `🔗 已复制「${album.title}」直达链接，发班级群后同学点开只需输入本班暗号即可翻看！`);
      });
    }

    const exportBtn = document.getElementById('alumniExportLocalBtn');
    if (exportBtn && !exportBtn.dataset.bound) {
      exportBtn.dataset.bound = '1';
      exportBtn.addEventListener('click', () => {
        const album = getAlbum(activeAlbumId);
        if (album && album.source === 'local') downloadPackJson(album);
      });
    }

    const removeBtn = document.getElementById('alumniRemoveLocalBtn');
    if (removeBtn && !removeBtn.dataset.bound) {
      removeBtn.dataset.bound = '1';
      removeBtn.addEventListener('click', () => {
        const album = getAlbum(activeAlbumId);
        if (!album || album.source !== 'local') return;
        revokeAlbumUrls(album.id);
        albums = albums.filter((a) => a.id !== album.id);
        openLobby();
        setLobbyStatus(`已移除本机导入的「${album.title}」。`);
      });
    }

    const form = document.getElementById('alumniUnlockForm');
    const passInp = document.getElementById('alumniPassInput');
    const toggleBtn = document.getElementById('alumniToggleBlurBtn');
    const lockBtn = document.getElementById('alumniLockBtn');

    if (passInp && !passInp.dataset.imeBound) {
      passInp.dataset.imeBound = '1';
      passInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
      });
    }
    if (form && !form.dataset.bound) {
      form.dataset.bound = '1';
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        unlockAlbumWithPass(passInp?.value || '');
      });
    }
    if (toggleBtn && !toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = '1';
      toggleBtn.addEventListener('click', () => {
        const album = getAlbum(activeAlbumId);
        const st = album ? unlockedMap.get(album.id) : null;
        if (!album || !st) return;
        st.showingClear = !st.showingClear;
        updateDetailVaultUI(album);
        renderAlbumCards(album, st.showingClear);
      });
    }
    if (lockBtn && !lockBtn.dataset.bound) {
      lockBtn.dataset.bound = '1';
      lockBtn.addEventListener('click', lockActiveAlbum);
    }
  }

  async function init() {
    bindEvents();
    try {
      const r = await fetch(`photos/alumni/manifest.json?v=${ASSET_VER}`);
      if (!r.ok) throw new Error('manifest');
      const data = await r.json();
      albums = normalizeManifest(data);

      const q = new URLSearchParams(location.search);
      const qStage = q.get('stage');
      if (qStage && STAGE_MAP.has(qStage)) activeStage = qStage;

      renderStageBar();
      renderLobbyCards();

      const qAlbum = q.get('album');
      if (qAlbum && getAlbum(qAlbum)) {
        openAlbum(qAlbum);
      } else {
        openLobby();
      }
    } catch (_) {
      const grid = document.getElementById('alumniAlbumGrid');
      if (grid) grid.innerHTML = '<div class="empty">同学回忆大厅暂时未能加载，请刷新重试。</div>';
    }
  }

  return {
    init,
    openLobby,
    openAlbum,
    openCreatorModal,
    unlock: unlockAlbumWithPass,
    lock: lockActiveAlbum,
    isUnlocked: (id = null) => unlockedMap.has(id || activeAlbumId),
    getAlbums: () => albums.map((a) => ({
      id: a.id,
      stage: a.stage,
      stageLabel: a.stageLabel,
      title: a.title,
      count: a.items.length,
      source: a.source,
      unlocked: unlockedMap.has(a.id),
    })),
    getActiveAlbumId: () => activeAlbumId,
    setStage: (st) => {
      if (STAGE_MAP.has(st)) {
        activeStage = st;
        renderStageBar();
        renderLobbyCards();
      }
    },
    encryptPack: encryptClassAlbumPack,
    importPack: (packObj, autoOpen = true) => registerLocalAlbum(packObj, autoOpen),
  };
}
