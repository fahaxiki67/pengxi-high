import { installDuel } from './js/duel/index.js?v=45';
import {
  buildRealismLeafTexture,
  buildRealismCanopyGeo,
  installCampusRealismV41,
} from './js/realism-v41.js?v=45';
import {
  computeLightingV42,
  updateWalkShadowSnapped,
  createWalkCameraSpringArm,
  installLightingAndAtmosphereV42,
} from './js/lighting-v42.js?v=45';
import { buildingLOD } from './js/building-lod.js?v=45';
import { batchCampus } from './js/campus-batches.js?v=45';
import {
  makePerson as makeSculptPerson,
  makeFootShadow,
  poseWalk,
  poseGuide,
  guideProxy,
  makeCrowdSmoothGeos,
} from './js/people.js?v=45';
import { PARKOUR_CATEGORIES, PARKOUR_ITEMS, PARKOUR_ITEM_MAP } from './js/parkour-data.js?v=45';
import { createAlumniWallController } from './js/alumni-wall.js?v=45';
import { openContributeModal, closeContributeModal, copyPlainText, DOUYIN_HANDLE } from './js/contribute.js?v=45';
import { PengxiMultiplayerSystem, MULTIPLAYER_CONFIG, QUICK_EMOTES } from './js/multiplayer.js?v=45';
import { PengxiMultiplayerUI } from './js/multiplayer-ui.js?v=45';
import { PengxiSnackShopSystem } from './js/snack-shop.js?v=45';
import { SNACK_SHOP_BOUNDS, SNACK_ZONES, SNACK_ZONE_MAP, SNACK_ITEMS, SNACK_ITEM_MAP, WELCOME_BONUS_COINS } from './js/snack-shop-data.js?v=45';
import { PengxiHospitalSystem, HOSPITAL_BOUNDS, STUDENT_TREATMENTS } from './js/pokemon-hospital.js?v=45';
import { HospitalRescueSystem, RESCUE_SPECIES } from './js/hospital-rescue-v43.js?v=45';
import { PlaygroundPokeballsSystem, PLAYGROUND_POKEBALL_SPOTS } from './js/legendary-balls.js?v=45';
import { installPengxiReturnBook } from './js/return-book.js?v=45';
import { PengxiAnimeCameos } from './js/anime-cameos.js?v=45';
import { installWelcomeCard } from './js/welcome-card.js?v=45';
import { installStreetAndCampusLifeV45 } from './js/street-context-v45.js?v=45';
import { createOneDayRouteController } from './js/oneday-route-v45.js?v=45';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let hospitalSys = null;
let rescueSys = null;
let legendaryBalls = null;
let realismV41 = null;
let lightingV42 = null;
let walkCamSpringArm = null;
let welcomeCard = null;
let streetLifeV45 = null;
let oneDayRoute = null;
let interiorCtrl = null;
let interiorModuleLoaded = false;
let interiorInitPromise = null;
let interiorExitCooldownUntil = 0;
let interiorPromptKind = '';
let lastLightingState = null;
let lastShadowBounds = { frustumHalf: 310, span: 620, texelStep: 0 };
let lastWalkStepHalf = 0;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ============================================================================
   1. 数据、主题、时光影集（Bento拼贴）、逛地方、建筑抽屉与灯箱
   ============================================================================ */
let PHOTOS = [];
let timelineAsc = false;

const LANDMARKS = [
  { key: 'gate',     name: '校门 · 校前广场',       desc: '学苑路 289 号正门、德才广场、晚霞俯瞰与月假专车' },
  { key: 'admin',    name: '勤政楼 · 报告厅 · 天象馆', desc: '五层红砖弧楼、学术报告厅、校史馆与球顶天象馆' },
  { key: 'teaching', name: '文昌大楼 A–E 栋',       desc: '五栋连廊教学楼、石梯花海、黑板课堂与教学走廊' },
  { key: 'lab',      name: '明谦 · 文杰 · 逸夫楼',   desc: '实验楼、信息楼、逸夫楼艺术中心与书香实验室' },
  { key: 'garden',   name: '怀昔园 · 四季校园',     desc: '仿老校红砖门、状元桥、孔子像与满园月季四季景致' },
  { key: 'life',     name: '食堂 · 公寓 · 新综合楼', desc: '沁馨苑食堂、文凤/文凰/栖梧居与 2025 新综合楼' },
  { key: 'sports',   name: '田径场 · 体育馆 · 运动军训', desc: '400 米跑道、波浪体育馆内外景、夜景与历届运动军训' },
  { key: 'youth',    name: '青春盛会 · 誓师晚会',   desc: '成人礼、百日誓师、高考出征、元旦五四晚会与科技节' },
  { key: 'history',  name: '百年校史 · 老校与总图', desc: '西街老校门与文昌宫旧照、校史馆、百年校庆与平面总图' },
];

const favs = new Set(JSON.parse(localStorage.getItem('pengxi-favs-v2') || '[]'));
const saveFavs = () => localStorage.setItem('pengxi-favs-v2', JSON.stringify([...favs]));

let lastView = 'campus';
let timelineBuilt = false, placesBuilt = false, historyBuilt = false, alumniBuilt = false;
let alumniCtrl = null;
function openPengxiContribute(opts = {}) {
  return openContributeModal({
    ...(typeof opts === 'string' ? { preset: opts } : (opts || {})),
    onOpenAlumniCreator: () => {
      showView('alumni');
      if (alumniCtrl) alumniCtrl.openCreatorModal();
    },
  });
}
function ensureAlumniCtrl() {
  if (!alumniCtrl) {
    alumniCtrl = createAlumniWallController({
      openLightbox,
      openContribute: openPengxiContribute,
    });
  }
  return alumniCtrl;
}
function ensureViewRendered(name) {
  if (name === 'alumni' && !alumniBuilt) {
    alumniBuilt = true;
    const ctrl = ensureAlumniCtrl();
    if (ctrl) ctrl.init();
    return;
  }
  if (!PHOTOS.length) return;
  if (name === 'timeline' && !timelineBuilt) { timelineBuilt = true; buildTimeline(); }
  else if (name === 'places' && !placesBuilt) { placesBuilt = true; buildPlaces(); }
  else if (name === 'history' && !historyBuilt) { historyBuilt = true; buildHistoryGallery(); }
}
function showView(name) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('#mainNav button[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  $('#favNavBtn').classList.toggle('active', name === 'gallery' && $('#galleryTitle').textContent === '我的收藏');
  if (name !== 'gallery') lastView = name;
  ensureViewRendered(name);
  if (name === 'campus') requestAnimationFrame(resize);
  if (name === 'history' && window.__pengxiSyncCompare) requestAnimationFrame(window.__pengxiSyncCompare);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('#mainNav button[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
$('#favNavBtn').addEventListener('click', () => openGallery('我的收藏', PHOTOS.filter((p) => favs.has(p.p)), '收藏保存在当前设备浏览器中'));
$('#galleryBack').addEventListener('click', () => showView(lastView));

const themeBtn = $('#themeBtn');
function setTheme(t) {
  document.body.dataset.theme = t;
  const lbl = $('#themeBtnLbl');
  if (lbl) lbl.textContent = t === 'light' ? '暗房' : '宣纸';
  else if (themeBtn) themeBtn.textContent = t === 'light' ? '暗房' : '宣纸';
  localStorage.setItem('pengxi-theme', t);
}
setTheme(localStorage.getItem('pengxi-theme') || 'light');
themeBtn.addEventListener('click', () => setTheme(document.body.dataset.theme === 'light' ? 'dark' : 'light'));

function photoCard(p, list, idx) {
  const b = document.createElement('button');
  b.className = 'photo-card';
  b.innerHTML = `<img loading="lazy" src="${esc(p.p)}" alt="${esc(p.t)}">
    ${favs.has(p.p) ? '<span class="fav-dot">♥</span>' : ''}
    <div class="photo-cap"><div class="t">${esc(p.t)}</div><div class="d">${esc(p.d)}${p.c ? ' · ' + esc(p.c) : ''}</div></div>`;
  b.addEventListener('click', () => openLightbox(list, idx));
  return b;
}

let galleryState = { list: [], shown: 0 };
function openGallery(title, list, meta) {
  $('#galleryTitle').textContent = title;
  $('#galleryMeta').textContent = meta || `共 ${list.length} 幅实拍`;
  galleryState = { list, shown: 0 };
  $('#galleryGrid').innerHTML = list.length ? '' : '<div class="empty">暂未搜到匹配照片，欢迎补充蓬中校友实拍。</div>';
  renderGalleryMore(); showView('gallery');
}
function renderGalleryMore() {
  const { list } = galleryState, grid = $('#galleryGrid');
  const end = Math.min(list.length, galleryState.shown + 60);
  for (let i = galleryState.shown; i < end; i++) grid.appendChild(photoCard(list[i], list, i));
  galleryState.shown = end;
  $('#galleryMore').style.display = end < list.length ? '' : 'none';
}
$('#galleryMore').addEventListener('click', renderGalleryMore);

let lb = { list: [], idx: 0 };
function openLightbox(list, idx) { lb = { list, idx }; updateLightbox(); $('#lightbox').classList.add('open'); $('#lightbox').setAttribute('aria-hidden', 'false'); }
function updateLightbox() {
  const p = lb.list[lb.idx]; if (!p) return;
  $('#lbImg').src = p.p; $('#lbImg').alt = p.t; $('#lbTitle').textContent = p.t;
  $('#lbMeta').textContent = `${p.d}${p.c ? ' · ' + p.c : ''} · ${lb.idx + 1}/${lb.list.length}`;
  $('#lbFav').textContent = favs.has(p.p) ? '♥ 已收藏' : '♡ 收藏';
}
function closeLightbox() { $('#lightbox').classList.remove('open'); $('#lightbox').setAttribute('aria-hidden', 'true'); }
$('#lbClose').addEventListener('click', closeLightbox);
$('#lbPrev').addEventListener('click', () => { if (!lb.list.length) return; lb.idx = (lb.idx - 1 + lb.list.length) % lb.list.length; updateLightbox(); });
$('#lbNext').addEventListener('click', () => { if (!lb.list.length) return; lb.idx = (lb.idx + 1) % lb.list.length; updateLightbox(); });
$('#lbFav').addEventListener('click', () => { const p = lb.list[lb.idx]; if (!p) return; favs.has(p.p) ? favs.delete(p.p) : favs.add(p.p); saveFavs(); updateLightbox(); });
$('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });
document.addEventListener('keydown', (e) => {
  if (!$('#lightbox').classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') $('#lbPrev').click();
  if (e.key === 'ArrowRight') $('#lbNext').click();
});

let drawerState = { list: [], shown: 0 };
function openDrawer(title, list, meta, note = '') {
  $('#drawerTitle').textContent = title;
  $('#drawerMeta').textContent = meta || `共 ${list.length} 幅实拍，点击放大`;
  const noteEl = $('#drawerNote');
  if (note) { noteEl.textContent = note; noteEl.style.display = 'block'; } else noteEl.style.display = 'none';
  drawerState = { list, shown: 0 };
  $('#drawerGrid').innerHTML = list.length ? '' : '<div class="empty">暂缺此处公开实拍，欢迎校友后续补充。</div>';
  renderDrawerMore(); $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false');
}
function renderDrawerMore() {
  const { list } = drawerState, grid = $('#drawerGrid');
  const end = Math.min(list.length, drawerState.shown + 40);
  for (let i = drawerState.shown; i < end; i++) grid.appendChild(photoCard(list[i], list, i));
  drawerState.shown = end; $('#drawerMore').style.display = end < list.length ? '' : 'none';
}
$('#drawerMore').addEventListener('click', renderDrawerMore);
$('#drawerClose').addEventListener('click', () => { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); });

function buildTimeline() {
  const years = [...new Set(PHOTOS.map((p) => p.y).filter(Boolean))].sort((a, b) => (timelineAsc ? a - b : b - a));
  if (!years.length) return;
  const minY = Math.min(...years), maxY = Math.max(...years);
  $('#timelineMeta').textContent = `${minY}–${maxY} · 已收录 ${PHOTOS.length} 幅实拍与官方总图，点开卡片浏览高清大图。`;
  $('#orderToggle').textContent = timelineAsc ? `正序 ${minY}→${maxY}` : `倒序 ${maxY}→${minY}`;
  const chips = $('#yearChips'); chips.innerHTML = '';
  years.forEach((y) => { const b = document.createElement('button'); b.textContent = y; b.addEventListener('click', () => document.getElementById('year-' + y)?.scrollIntoView({ behavior: 'smooth' })); chips.appendChild(b); });
  const body = $('#timelineBody'); body.innerHTML = '';
  for (const y of years) {
    const inYear = PHOTOS.filter((p) => p.y === y);
    const sec = document.createElement('div'); sec.className = 'year-block'; sec.id = 'year-' + y;
    sec.innerHTML = `<h3>${y} 年</h3><p class="ymeta">${inYear.length} 幅实拍与档案</p>`;
    const grid = document.createElement('div'); grid.className = 'bento';
    const groups = new Map();
    for (const p of inYear) { if (!groups.has(p.c)) groups.set(p.c, []); groups.get(p.c).push(p); }
    for (const [cat, arr] of groups.entries()) {
      const thumbs = arr.slice(0, 3);
      const card = document.createElement('button'); card.className = 'bento-card';
      card.innerHTML = `<div class="bento-collage cols-${thumbs.length}">${thumbs.map((p) => `<img loading="lazy" src="${esc(p.p)}" alt="">`).join('')}</div>
        <div class="bento-info"><div class="bt">${esc(cat)}</div><div class="bs">${esc(arr[0].t)}</div><div class="bm">${y} 年 · 共 ${arr.length} 幅</div></div>`;
      card.addEventListener('click', () => openGallery(`${y} 年 · ${cat}`, arr, `${y} 年实拍，共 ${arr.length} 幅`));
      grid.appendChild(card);
    }
    sec.appendChild(grid); body.appendChild(sec);
  }
}
$('#orderToggle').addEventListener('click', () => { timelineAsc = !timelineAsc; buildTimeline(); });

function buildPlaces() {
  const grid = $('#placeGrid'); grid.innerHTML = '';
  for (const info of LANDMARKS) {
    const list = PHOTOS.filter((p) => p.l === info.key);
    const card = document.createElement('button'); card.className = 'place-card';
    card.innerHTML = `${list[0] ? `<img loading="lazy" src="${esc(list[0].p)}" alt="${esc(info.name)}">` : '<div class="place-empty-cover">待补实拍</div>'}
      <div class="place-info"><div class="pn2">${esc(info.name)}</div><div class="pm">${esc(info.desc)}<br><strong>${list.length} 幅实拍</strong></div></div>`;
    card.addEventListener('click', () => openGallery(info.name, list, `${info.desc} · 共 ${list.length} 幅`));
    grid.appendChild(card);
  }
}
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const raw = $('#searchInput').value.trim(); if (!raw) return;
  const terms = raw.toLowerCase().split(/\s+/).filter(Boolean);
  const list = PHOTOS.filter((p) => {
    const hay = `${p.t} ${p.c || ''} ${p.d || ''} ${p.y || ''}`.toLowerCase();
    return terms.every((w) => hay.includes(w));
  });
  openGallery(`搜索「${raw}」`, list, `共找到 ${list.length} 幅相关照片`);
});

function buildHistoryGallery() {
  const grid = $('#historyGallery');
  if (!grid) return;
  const pick = new Set([
    'photos/landmarks/wx_history_1990_189.webp',
    'photos/landmarks/px_hist_wenchang_1995.webp',
    'photos/landmarks/wx_history_1995_190.webp',
    'photos/landmarks/wx_history_1995_194.webp',
    'photos/landmarks/px_hist_old_map.webp',
    'photos/landmarks/px_huaixi_gate.webp',
    'photos/landmarks/wx_history_2026_207.webp',
    'photos/landmarks/wx_history_2024_150.webp',
    'photos/landmarks/wx_history_2024_152.webp',
    'photos/landmarks/px_hist_centennial_2024.webp',
  ]);
  const order = [...pick];
  const list = order.map((path) => PHOTOS.find((p) => p.p === path)).filter(Boolean);
  grid.innerHTML = '';
  list.forEach((p, i) => grid.appendChild(photoCard(p, list, i)));
}

fetch('data.json?v=45').then((r) => r.json()).then((data) => {
  PHOTOS = data.photos.map((a) => ({ p: a[0], d: a[1], t: a[2], y: a[3], c: a[4], l: a[5], a: a[6], f: a[7] }));
  const badge = $('.btn-badge');
  if (badge) { badge.textContent = `${PHOTOS.length} 幅实拍`; badge.title = `收录 ${PHOTOS.length} 幅校园实拍、历史老照与平面图`; }
  if (lastView !== 'campus') ensureViewRendered(lastView);
}).catch((err) => { $('#timelineMeta').textContent = '索引加载失败：' + err.message; });

/* ============================================================================
   2. 电影级四季光影 · 四川省蓬溪中学 3D 四级立体台地校园（v15 全链路防闪退升级）
      真实还原「东低西高、南低北高」川中浅丘多层阶梯台地、白砖挡土墙毛石堡坎、
      8 条实心斜坡环道、绵延凤凰山与西麓浅丘，配实时水面倒影、四季冬雪与顺坡自由漫步
   ============================================================================ */
const IS_MOBILE = /iPhone|iPad|iPod|Android|Mobile|MicroMessenger/i.test(navigator.userAgent) || (window.innerWidth <= 760);
const canvas = $('#gl');
const pinsLayer = $('#pinsLayer');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !IS_MOBILE || (window.devicePixelRatio || 1) < 2,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = IS_MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
let shadowFrameTick = 0;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xDCEAF6);
scene.fog = new THREE.Fog(0xDCEAF6, 420, 1080);

// 桌面端轻量 IBL 环境反射贴图（手机端跳过 HDR CubeMap 省显存防 OOM）
if (!IS_MOBILE) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSc = new THREE.Scene();
  const envDome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 16, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          float h = clamp(vP.y, -1.0, 1.0);
          vec3 sky = mix(vec3(0.88, 0.92, 0.97), vec3(0.38, 0.62, 0.88), pow(max(h, 0.0), 0.65));
          vec3 gnd = mix(vec3(0.78, 0.74, 0.67), vec3(0.48, 0.45, 0.40), clamp(-h * 1.6, 0.0, 1.0));
          vec3 col = h >= 0.0 ? sky : gnd;
          float sun = pow(max(dot(vP, normalize(vec3(0.55, 0.62, 0.42))), 0.0), 18.0);
          col += vec3(1.12, 0.96, 0.78) * sun * 0.90;
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  envSc.add(envDome);
  const envRT = pmrem.fromScene(envSc, 0.04);
  scene.environment = envRT.texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;
  envDome.geometry.dispose();
  envDome.material.dispose();
  pmrem.dispose();
}

// 电影级着色器动态天空穹顶（天顶→地平线渐变 + 太阳米氏光晕 + FBM 飘移柔云，联动昼夜与五态四季）
const skyUniforms = {
  uZenith: { value: new THREE.Color(0x4E8ED4) },
  uHorizon: { value: new THREE.Color(0xDAEAF6) },
  uGround: { value: new THREE.Color(0xDCD6CA) },
  uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.42).normalize() },
  uSunCol: { value: new THREE.Color(0xFFF3D4) },
  uSunPower: { value: 1.0 },
  uCloudAlpha: { value: 0.42 },
  uCloudTint: { value: new THREE.Color(0xFFFFFF) },
  uTime: { value: 0 },
};
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(1280, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunCol, uCloudTint;
      uniform float uSunPower, uCloudAlpha, uTime;
      varying vec3 vDir;
      float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5; mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for(int i = 0; i < 4; i++){ v += a * vnoise(p); p = rot * p * 2.05 + vec2(1.7, 9.2); a *= 0.5; }
        return v;
      }
      void main(){
        vec3 d = normalize(vDir); float h = d.y; vec3 col;
        if (h >= 0.0) {
          col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58));
          float sDot = max(dot(d, normalize(uSunDir)), 0.0);
          float halo = pow(sDot, 8.0) * 0.28 + pow(sDot, 48.0) * 0.42;
          float disc = smoothstep(0.9982, 0.9994, sDot) * 1.15;
          col += uSunCol * (halo + disc) * uSunPower;
          if (uCloudAlpha > 0.01 && h > 0.025) {
            vec2 uv = d.xz / (h + 0.20) * 0.82 + vec2(uTime * 0.012, uTime * 0.005);
            float n = fbm(uv);
            float cMask = smoothstep(0.46, 0.78, n) * smoothstep(0.025, 0.22, h) * uCloudAlpha;
            col = mix(col, uCloudTint * (0.84 + 0.28 * pow(sDot, 3.0) * uSunPower), clamp(cMask, 0.0, 0.82));
          }
        } else {
          col = mix(uHorizon, uGround, clamp(-h * 3.8, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
);
scene.add(skyDome);

const camera = new THREE.PerspectiveCamera(34, 1.6, 0.4, 2200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.panSpeed = 1.05;
controls.maxPolarAngle = Math.PI * 0.478;
controls.minDistance = 18;
controls.maxDistance = 560;

// 立体感日光（明朗暖阳 + 清润冷色天光半球 + 柔青背补光）
const hemiLight = new THREE.HemisphereLight(0xDDEEFF, 0xBEB49E, IS_MOBILE ? 0.84 : 0.74);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xFFF3DB, 1.56);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
sunLight.shadow.camera.left = -310; sunLight.shadow.camera.right = 310;
sunLight.shadow.camera.top = 310; sunLight.shadow.camera.bottom = -310;
sunLight.shadow.camera.near = 20; sunLight.shadow.camera.far = 780;
sunLight.shadow.bias = -0.00035; sunLight.shadow.normalBias = 0.04;
sunLight.shadow.radius = 2.2;
scene.add(sunLight);
scene.add(sunLight.target);
const fillLight = new THREE.DirectionalLight(0xC5DCF4, 0.26);
fillLight.position.set(-165, 92, -135);
scene.add(fillLight);

let _seed = 10141924;
const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const MAT = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, ...o });

const teachingWinMats = [];
const teachingWinBatches = [[], [], []];
const dormWinMats = [];
const canopyObstructions = [];
const signWashTargets = [];
const lampMats = [];
const lampHalos = [];
const lampLights = [];
const carHeadMats = [];
const carTailMats = [];
const clickableMeshes = [];
// 无状态的素色构件复用材质，调色、发光与季节材质仍独立维护。
const solidPalette = new Map();
function solidMaterial(color, opts) {
  if (opts) return MAT(color,opts);
  if (!solidPalette.has(color)) solidPalette.set(color,MAT(color));
  return solidPalette.get(color);
}
const pinRegistry = [];
const edgeMat = new THREE.LineBasicMaterial({ color: 0x7A7266, transparent: true, opacity: 0.14 });

// 建筑底部接触阴影（Contact AO）与夜晚路灯柔光晕
const contactAoTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  g.addColorStop(0, 'rgba(22, 20, 16, 0.38)');
  g.addColorStop(0.62, 'rgba(22, 20, 16, 0.20)');
  g.addColorStop(1, 'rgba(22, 20, 16, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();
const contactAoMat = new THREE.MeshBasicMaterial({ map: contactAoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
function addContactShadow(parent, x, z, w, d, y = 0.04) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 3.4, d + 3.4), contactAoMat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1;
  parent.add(m); return m;
}
const lampHaloTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 240, 192, 0.88)');
  g.addColorStop(0.24, 'rgba(255, 200, 110, 0.30)');
  g.addColorStop(0.55, 'rgba(255, 180, 82, 0.06)');
  g.addColorStop(1, 'rgba(255, 176, 76, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();

// v41 写实 512 镂空分叉枝叶簇真树冠（原地复用 +0 新增纹理，面数比原 320 面球壳直降 82%，真叶缝透光！）
const surfLeaf = buildRealismLeafTexture(IS_MOBILE);
const leafClusterGeo = buildRealismCanopyGeo(IS_MOBILE);
const tagMat = (m, kind) => { if (m) { m.userData = { ...(m.userData || {}), v41Kind: kind }; } return m; };

// 实时平面镜面水面倒影系统（怀昔园跪象池 + 西侧标准泳池与双圆池共享离屏镜像缓冲；v41 新增三层波纹、动态水下阳光焦散、岸线水深微沫、雷雨雨滴同心涟漪与双层碎金波光，+0 新增纹理！）
const waterReflectRT = new THREE.WebGLRenderTarget(IS_MOBILE ? 256 : 512, IS_MOBILE ? 256 : 512, {
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
});
const reflectCam = new THREE.PerspectiveCamera();
const waterTexMatrix = new THREE.Matrix4();
const _biasMat = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const _reflLook = new THREE.Vector3(), _reflFwd = new THREE.Vector3(), _waterWorldPos = new THREE.Vector3();
const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
const waterReflectMeshes = [];
const waterReflectMats = [];
const waterSharedTime = { value: 0 };
let waterFrameTick = 0;

function makeReflectWaterMat({ baseMap = null, tint = 0x4E8E88, reflectMin = 0.24, reflectMax = 0.78, waveAmp = 0.011, waveFreq = 0.65 } = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uReflectTex: { value: waterReflectRT.texture },
      uTexMatrix: { value: waterTexMatrix },
      uBaseMap: { value: baseMap },
      uHasBaseMap: { value: baseMap ? 1.0 : 0.0 },
      uTint: { value: new THREE.Color(tint) },
      uTime: waterSharedTime,
      uReflMin: { value: reflectMin },
      uReflMax: { value: reflectMax },
      uWaveAmp: { value: waveAmp },
      uWaveFreq: { value: waveFreq },
      uSunDir: skyUniforms.uSunDir,
      uSunCol: skyUniforms.uSunCol,
      uSunPow: skyUniforms.uSunPower,
      uRain: { value: 0.0 },
      uNight: { value: 0.0 },
      uFogCol: { value: new THREE.Color(0xD8E9F7) },
      uFogNear: { value: 380.0 },
      uFogFar: { value: 1080.0 },
    },
    vertexShader: `
      uniform mat4 uTexMatrix;
      varying vec4 vReflUv; varying vec2 vUv; varying vec3 vWorldPos;
      void main() {
        vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz; vReflUv = uTexMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform sampler2D uReflectTex; uniform sampler2D uBaseMap;
      uniform float uHasBaseMap, uTime, uReflMin, uReflMax, uWaveAmp, uWaveFreq, uSunPow, uRain, uNight, uFogNear, uFogFar;
      uniform vec3 uTint, uSunDir, uSunCol, uFogCol;
      varying vec4 vReflUv; varying vec2 vUv; varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz * uWaveFreq;
        // 1) 三层交叉微风波纹
        float w1 = sin(p.x * 1.9 + uTime * 1.55 + cos(p.y * 1.4 - uTime * 0.90));
        float w2 = cos(p.y * 2.4 - uTime * 1.25 + sin(p.x * 1.7 + uTime * 1.15));
        float w3 = sin((p.x + p.y) * 3.8 - uTime * 2.10) * 0.45;
        // 2) 雷雨动态雨滴扩散同心涟漪
        float rainRing = 0.0;
        if (uRain > 0.05) {
          vec2 g = vWorldPos.xz * 1.35;
          float rnd = fract(52.982 * fract(dot(floor(g), vec2(0.06711, 0.00583))));
          float age = fract(uTime * 1.65 + rnd);
          vec2 offs = fract(g) - 0.5 + 0.18 * vec2(sin(rnd * 47.0), cos(rnd * 31.0));
          float d = length(offs) - age * 0.34;
          rainRing = (1.0 - age) * exp(-620.0 * d * d) * cos(88.0 * d) * uRain;
        }
        vec2 ripple = (vec2(w1 + w3 * 0.6, w2 - w3 * 0.5) + vec2(rainRing * 1.6)) * uWaveAmp;
        vec2 projUv = vReflUv.xy / max(0.0001, vReflUv.w);
        vec3 refl = texture2D(uReflectTex, clamp(projUv + ripple, vec2(0.004), vec2(0.996))).rgb;
        // 3) 岸边水深渐变（边缘清浅、池心深翠）+ 池岸柔白波沫细线
        float edgeDist = uHasBaseMap > 0.5
          ? min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)) * 2.0
          : clamp(1.0 - length(vUv - vec2(0.5)) * 2.0, 0.0, 1.0);
        float depthK = smoothstep(0.0, 0.48, edgeDist);
        vec3 baseCol = uTint;
        if (uHasBaseMap > 0.5) {
          vec3 texC = texture2D(uBaseMap, clamp(vUv + ripple * 0.48, vec2(0.002), vec2(0.998))).rgb;
          baseCol = mix(texC, uTint, 0.15);
        } else {
          vec3 shallowTint = uTint * vec3(1.24, 1.22, 1.12);
          vec3 deepTint = uTint * vec3(0.68, 0.80, 0.84);
          baseCol = mix(shallowTint, deepTint, depthK);
          baseCol *= (0.92 + 0.08 * sin(p.x * 0.9 + p.y * 0.7));
        }
        // 4) 动态水下阳光焦散网（Caustics，白天晴朗清晰、雷雨/夜晚自然收柔）
        vec2 cp = vWorldPos.xz * 0.95;
        float ca1 = sin(cp.x * 2.1 + uTime * 1.35 + sin(cp.y * 1.8 - uTime * 1.10));
        float ca2 = sin(cp.y * 2.4 - uTime * 1.50 + cos(cp.x * 2.0 + uTime * 1.20));
        float caustic = pow(clamp(1.0 - abs(ca1 + ca2) * 0.52, 0.0, 1.0), 4.5);
        float causticMask = (1.0 - uRain * 0.78) * (1.0 - uNight * 0.88) * (uHasBaseMap > 0.5 ? 0.34 : mix(0.28, 0.11, depthK));
        baseCol += vec3(0.56, 0.86, 0.92) * caustic * causticMask * uSunPow;
        // 5) 池岸柔和动态水波泡沫细线
        float shoreFoam = (1.0 - smoothstep(0.0, 0.09, edgeDist + 0.018 * sin(p.x * 2.6 + p.y * 2.3 + uTime * 2.0))) * (1.0 - uNight * 0.55);
        baseCol = mix(baseCol, vec3(0.84, 0.93, 0.94), shoreFoam * (uHasBaseMap > 0.5 ? 0.24 : 0.32));
        baseCol += vec3(0.24, 0.28, 0.32) * max(0.0, rainRing) * 0.42;

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 nrm = normalize(vec3(ripple.x * 5.8, 1.0, ripple.y * 5.8));
        float fresnel = mix(uReflMin, uReflMax, pow(1.0 - clamp(dot(nrm, viewDir), 0.0, 1.0), 2.3));
        vec3 col = mix(baseCol, refl, fresnel);
        // 6) 宽窄双层太阳/月光碎金高光闪烁
        vec3 halfV = normalize(normalize(uSunDir) + viewDir);
        float ndh = max(dot(nrm, halfV), 0.0);
        float specWide = pow(ndh, 54.0) * 0.32;
        float specGlint = pow(ndh, 240.0) * 1.15;
        col += uSunCol * (specWide + specGlint) * uSunPow * (1.0 - uRain * 0.72);
        float fogF = smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorldPos));
        gl_FragColor = vec4(mix(col, uFogCol, fogF), 1.0);
      }`,
  });
  waterReflectMats.push(mat);
  return mat;
}
let walkOn = false;
function updateWaterReflection() {
  if (!waterReflectMeshes.length) return;
  let best = null, bestDist = Infinity, bestY = 6.4;
  for (let i = 0; i < waterReflectMeshes.length; i++) {
    const m = waterReflectMeshes[i];
    if (!m.visible) continue;
    m.getWorldPosition(_waterWorldPos);
    const d = _waterWorldPos.distanceTo(camera.position);
    if (d < bestDist) { bestDist = d; best = m; bestY = _waterWorldPos.y; }
  }
  if (!best || bestDist > (IS_MOBILE ? 120 : 380)) return;
  waterFrameTick = (waterFrameTick + 1) % (IS_MOBILE ? 4 : 2);
  if ((!walkOn || IS_MOBILE) && waterFrameTick !== 0 && bestDist > 65) return;

  reflectCam.fov = camera.fov; reflectCam.aspect = camera.aspect;
  reflectCam.near = camera.near; reflectCam.far = camera.far;
  reflectCam.updateProjectionMatrix();
  reflectCam.position.set(camera.position.x, 2 * bestY - camera.position.y, camera.position.z);
  camera.getWorldDirection(_reflFwd);
  _reflLook.copy(camera.position).addScaledVector(_reflFwd, 30);
  _reflLook.y = 2 * bestY - _reflLook.y;
  reflectCam.up.set(0, 1, 0); reflectCam.lookAt(_reflLook); reflectCam.updateMatrixWorld(true);
  waterTexMatrix.copy(_biasMat).multiply(reflectCam.projectionMatrix).multiply(reflectCam.matrixWorldInverse);
  waterClipPlane.constant = -bestY + 0.05;
  const prevVis = waterReflectMeshes.map((m) => m.visible);
  waterReflectMeshes.forEach((m) => { m.visible = false; });
  const prevAutoShadow = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.clippingPlanes = [waterClipPlane];
  const prevRT = renderer.getRenderTarget();
  renderer.setRenderTarget(waterReflectRT);
  renderer.clear();
  renderer.render(scene, reflectCam);
  renderer.setRenderTarget(prevRT);
  renderer.clippingPlanes = [];
  renderer.shadowMap.autoUpdate = prevAutoShadow;
  waterReflectMeshes.forEach((m, i) => { m.visible = prevVis[i]; });
}

// 共享单位几何体池（大幅降低手机 WebGL 几何缓冲与显存压力！）
const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const UNIT_SPHERE_GEO = new THREE.SphereGeometry(1, IS_MOBILE ? 9 : 12, IS_MOBILE ? 7 : 9);
const UNIT_CYL_POOL = new Map();
function getUnitCylGeo(seg) {
  let g = UNIT_CYL_POOL.get(seg);
  if (!g) { g = new THREE.CylinderGeometry(1, 1, 1, seg); UNIT_CYL_POOL.set(seg, g); }
  return g;
}

// 全校四季生态与冬雪覆盖统一注册系统
const snowMeshes = [], snowSupports = new Map();
const foliageItems = [];
const blossomNodes = [];
const blossomInstancedMeshes = [];
const grassItems = [];
const winterTwigGroups = [];
const swayTrees = [];
const waterFloaters = [];
const openWindows = [];
const buildingDoors = [];
const seasonalPeople = [];
const walkingPeople = [];
let applyPeopleSeason = () => {};
let applyWaterSeason = () => {};
let treeIdxCounter = 0, foliageSeed = 0;

const leafMatOpts = { map: surfLeaf, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.84 };
const springLeafMats = [0x78BA62, 0x89C76E, 0x6AA959].map((c) => tagMat(MAT(c, leafMatOpts), 'foliage'));
const summerLeafMats = [0x5B7F5C, 0x6A8D66, 0x76996E, 0x4E7353, 0x809E72].map((c) => tagMat(MAT(c, leafMatOpts), 'foliage'));
const autumnLeafMats = [0xE3B43C, 0xD68632, 0xEAC552, 0xC46834, 0xB64B34].map((c) => tagMat(MAT(c, leafMatOpts), 'foliage'));
const winterLeafMats = [0x586C60, 0x64726A, 0x726D65].map((c) => tagMat(MAT(c, { ...leafMatOpts, roughness: 0.90 }), 'foliage'));
const grassSeasonMats = {
  spring: tagMat(MAT(0x9BC784, { roughness: 0.94 }), 'grass'),
  autumn: tagMat(MAT(0xC8B77C, { roughness: 0.94 }), 'grass'),
  winter: tagMat(MAT(0xE8EFF5, { roughness: 0.92 }), 'grass'),
};
const hillSeasonMats = {
  spring: [0x8BB576, 0x79A666, 0x6A9658, 0x5B864D].map((c) => tagMat(MAT(c, { roughness: 0.96 }), 'hill')),
  autumn: [0xBCAA70, 0xAC965D, 0x9C814C, 0x8C6E42].map((c) => tagMat(MAT(c, { roughness: 0.96 }), 'hill')),
  winter: [0xE4ECF4, 0xDCE6F0, 0xD2DFEC, 0xC8D7E6].map((c) => tagMat(MAT(c, { roughness: 0.92 }), 'hill')),
};
const hillMeshes = [];
const snowMat = MAT(0xF2F6FA, { roughness: 0.93, metalness: 0.02 });
const snowSoftMat = MAT(0xEAF2FA, { roughness: 0.96, metalness: 0.01, transparent: true, opacity: 0.64 });
// v42 柔化树顶落雪：有机起伏边缘与柔和薄覆顶面（彻底消除生硬白奶油盖帽感，同时保持 snow-audit 100% 兼容）
const snowCapGeo = (() => {
  const g = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.42);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const rXZ = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    // 多频柔和波浪轮廓：外沿自然散落参差，顶面轻起伏贴合真枝叶冠层
    const lobe = 0.84 + 0.15 * Math.sin(ang * 5.0 + 0.6) + 0.09 * Math.cos(ang * 8.0 - 0.5) + 0.05 * Math.sin(ang * 3.0);
    const edgeDrop = Math.pow(rXZ, 1.45) * 0.22;
    pos.setXYZ(i, x * lobe * 0.93, y * (0.58 + 0.08 * Math.cos(ang * 4.0)) - edgeDrop, z * lobe * 0.93);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
})();
const coneSnowGeo = new THREE.ConeGeometry(1.18, 1.45, 7);

function addSnowMesh(parent, geo, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, mat = snowMat } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
  m.castShadow = false; m.receiveShadow = true; m.visible = false;
  parent.add(m);
  snowMeshes.push(m);
  snowSupports.set(m,parent.children.slice(-9,-1).filter(n=>n.isMesh&&!snowSupports.has(n)));
  return m;
}
function addSnowBox(parent, x, y, z, w, h, d, opts = {}) {
  return addSnowMesh(parent, UNIT_BOX_GEO, x, y, z, { ...opts, sx: w, sy: h, sz: d, mat: opts.mat || snowMat });
}
function addSnowPitch(parent, x, y, z, w, d, h, axis = 'x') {
  const span = axis === 'x' ? d + 0.9 : w + 0.9;
  const depth = axis === 'x' ? w + 0.9 : d + 0.9;
  const sh = h + 0.22, thick = 0.38;
  const s = new THREE.Shape();
  s.moveTo(-span / 2, 0.05); s.lineTo(0, sh); s.lineTo(span / 2, 0.05);
  s.lineTo(span / 2 - 0.18, -0.09); s.lineTo(0, sh - thick); s.lineTo(-span / 2 + 0.14, -0.02);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  if (axis === 'x') geo.rotateY(Math.PI / 2);
  return addSnowMesh(parent, geo, x, y + 0.06, z);
}
function registerFoliage(mesh, keepInWinter = false) {
  const idx = foliageSeed++;
  foliageItems.push({
    mesh, keepInWinter,
    summerMat: mesh.material,
    springMat: springLeafMats[idx % springLeafMats.length],
    autumnMat: autumnLeafMats[idx % autumnLeafMats.length],
    winterMat: keepInWinter ? mesh.material : winterLeafMats[idx % winterLeafMats.length],
  });
  return mesh;
}
function registerGrass(mesh) {
  grassItems.push({ mesh, summerMat: mesh.material });
  return mesh;
}
const terraceTopItems = [];
function applySeasonTheme(mode) {
  const season = mode === 'blossom' ? 'spring' : (mode === 'autumn' ? 'autumn' : (mode === 'snow' ? 'winter' : 'summer'));
  const isWin = season === 'winter';
  for (const f of foliageItems) {
    if (isWin && !f.keepInWinter) {
      f.mesh.visible = false;
    } else {
      f.mesh.visible = true;
      f.mesh.material = season === 'spring' ? f.springMat : (season === 'autumn' ? f.autumnMat : (isWin ? f.winterMat : f.summerMat));
    }
  }
  for (const tw of winterTwigGroups) tw.visible = isWin;
  for (const b of blossomNodes) {
    const show = season === 'spring' || season === 'summer';
    b.mesh.visible = show;
    if (show) {
      const k = season === 'spring' ? 1.18 : 1.0;
      b.mesh.scale.set(b.baseScale.x * k, b.baseScale.y * k, b.baseScale.z * k);
    }
  }
  for (const bm of blossomInstancedMeshes) {
    bm.visible = season === 'spring' || season === 'summer';
  }
  for (const g of grassItems) {
    g.mesh.material = season === 'summer' ? g.summerMat : grassSeasonMats[season];
  }
  for (const t of terraceTopItems) {
    t.mat.color.setHex(season === 'spring' ? 0xB8D4A0 : (season === 'autumn' ? 0xCFC18D : (isWin ? 0xE6EDF4 : t.summerHex)));
  }
  for (const hm of hillMeshes) {
    hm.mesh.material = season === 'summer' ? hm.summerMat : hillSeasonMats[season][hm.tier % 4];
  }
  applyPeopleSeason(season);
  applyWaterSeason(season);
  if (realismV41) realismV41.setSeason(season);
}

// 真实川中浅丘四级阶梯台地高程基准（东低西高、南低北高）
const GROUND_Y = 0.55;  // Tier 0：学苑路、文星路、400米田径场
const Y_PLAZA  = 2.35;  // Tier 1：大正门、校前广场、勤政楼（高出操场 +1.8m）
const Y_MID    = 5.40;  // Tier 2：文昌大楼 A–E 栋、多功能体育馆高台、西南环岛（+4.85m）
const Y_POOL   = 6.20;  // Tier 2.5：游泳池过渡台地
const Y_AUX    = 9.00;  // Tier 3：书案路、明谦/文杰/逸夫楼、怀昔园、篮球场、2025新综合楼（+8.45m）
const Y_LIFE   = 14.20; // Tier 4：沁馨苑高台食堂、文凰/栖梧/文凤居高坡宿舍、超市（+13.65m）

// 由实体铺装登记高程，水平坐标均为校园局部米制。
const WALK_RAMPS = [], GRASS_SLOPES = [], stairFlights = [], hillPathPts = [];
const plantRoots = [], flatRoads = [], railSpans = [], terrainFaces = [];
function localPoint(parent,x,y,z) {
  const v = new THREE.Vector3(x,y,z);
  for(let p=parent;p && p!==campus;p=p.parent) { p.updateMatrix(); v.applyMatrix4(p.matrix); }
  return v;
}
function registerGrade(x0,z0,y0,x1,z1,y1,hw,kind) {
  const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);
  const r={x0,z0,y0,x1,z1,y1,hw,kind,len,ux:dx/len,uz:dz/len};
  WALK_RAMPS.push(r);
  if(kind==='stairs') stairFlights.push(r);
  return r;
}
function inGrade(r,x,z,pad=0,end=0) {
  const a=x-r.x0,b=z-r.z0,along=a*r.ux+b*r.uz;
  return along>=-end-1e-6 && along<=r.len+end+1e-6 && Math.abs(a*r.uz-b*r.ux)<=r.hw+pad+1e-6;
}
function _isOnStairCorridor(x,z,pad=0) {
  if (stairFlights.some(r=>inGrade(r,x,z,pad,2.2+pad))) return true;
  return hillPathPts.some(([px,pz])=>Math.abs(z-pz)<=2.2+pad && Math.abs(x-px)<=1.45+pad);
}
function canopyNearRail(x,z,radius=4.2) {
  return WALK_RAMPS.some(r=>r.kind!=='gate' && inGrade(r,x,z,radius,radius*0.65));
}
function plantAllowed(x,z,pad) {
  if (Math.abs(z-40)<1.1 && x>=-81 && x<=17) return false;
  if (_isOnStairCorridor(x,z,pad) || WALK_RAMPS.some(r=>r.kind!=='stairs' && inGrade(r,x,z,pad,0.4))) return false;
  plantRoots.push([x,z,pad]);
  return true;
}
function beamBetween(parent,a,b,height,width,color) {
  const d=b.clone().sub(a), c=a.clone().lerp(b,0.5);
  const m=box(parent,c.x,c.y,c.z,d.length(),height,width,color,{cast:false});
  m.rotation.order='YXZ';
  m.rotation.y=-Math.atan2(d.z,d.x);
  m.rotation.z=Math.atan2(d.y,Math.hypot(d.x,d.z));
  return m;
}
function addRoadRails(r) {
  const segments=Math.ceil((r.len-1.2)/2.8);
  for(const s of [-1,1]) {
    let prev;
    for(let i=0;i<=segments;i++) {
      const u=0.6+(r.len-1.2)*i/segments, v=s*(r.hw-0.19);
      const x=r.x0+r.ux*u-r.uz*v,z=r.z0+r.uz*u+r.ux*v;
      const y=getWalkGroundY(x,z);
      box(campus,x,y+0.53,z,0.13,1.01,0.13,0x777D79,{cast:false});
      box(campus,x,y+0.15,z,0.26,0.19,0.26,0xB9B6A9,{cast:false});
      const top=new THREE.Vector3(x,y+1.04,z);
      if(prev) {
        const cap=beamBetween(campus,prev,top,0.105,0.15,0x697471);
        railSpans.push({cap,a:prev,b:top});
        beamBetween(campus,prev.clone().setY(prev.y-0.44),top.clone().setY(top.y-0.44),0.06,0.08,0x979F9B);
      }
      prev=top;
    }
  }
}

function getTerrainY(lx, lz) {
  if ((lx <= -118 && lx >= -270 && lz <= -114 && lz >= -162) ||
      (lx <= -204 && lx >= -270 && lz <= 94 && lz >= -148) ||
      (lx <= -176 && lx >= -258 && lz <= 94 && lz >= 54)) {
    return Y_LIFE;
  }
  // Tier 3 精确 L 形台地：西侧辅楼区 [-204..-88, -114..136] + 南侧篮球场完整承托区 [-88..-50, 63..136] + 文凤居南坡托台 [-234..-204, 94..136]
  if ((lx <= -88 && lx >= -118 && lz >= -123 && lz <= -114) ||
      (lx <= -88 && lx >= -204 && lz <= 136 && lz >= -114) ||
      (lx <= -50 && lx >= -88 && lz <= 136 && lz >= 63) ||
      (lx <= -204 && lx >= -234 && lz <= 136 && lz >= 94)) {
    return Y_AUX;
  }
  if (lx <= -50 && lx >= -130.5 && lz > 136 && lz <= 186) {
    return Y_POOL;
  }
  if (lx <= 22 && lx > -88 && lz <= 64 && lz >= -116) {
    return Y_MID;
  }
  if (lx <= 35 && lx >= -50 && lz >= 62 && lz <= 182) {
    return Y_MID;
  }
  if (lx > 22 && lx <= 158 && lz <= -18 && lz >= -116) {
    return Y_PLAZA;
  }
  return GROUND_Y;
}

function getWalkGroundY(lx, lz, refY) {
  if (hospitalSys && hospitalSys.isInsideBuilding(lx, lz)) {
    const baseRef = typeof refY === 'number' ? refY : (typeof walkCurY === 'number' ? walkCurY : GROUND_Y);
    const hy = hospitalSys.getGroundY(lx, lz, baseRef);
    if (hy !== null) return hy;
  }
  for (const r of WALK_RAMPS) {
    if (!inGrade(r,lx,lz)) continue;
    const t=clamp01(((lx-r.x0)*r.ux+(lz-r.z0)*r.uz)/r.len);
    return r.y0+(r.y1-r.y0)*t;
  }
  // 与梯顶齐平的门厅及主席台。台地长梯直接接入地形。
  if (lx>=-35 && lx<=27 && lz>=79 && lz<=165) return Y_MID+3.2;
  if (lx>=36.5 && lx<=45.1 && lz>=77 && lz<=99) return GROUND_Y+2.5;
  if (lx>=0.5 && lx<=12.5 && Math.abs(lz+38)<=18) return Y_MID+2.9;
  if (Math.hypot(lx-37,lz+87.5)<=9.6) return Y_PLAZA+1.4;
  if (lx>=-112 && lx<=-110.2 && (Math.abs(lz+26)<=2.6 || Math.abs(lz-20)<=2.6)) return Y_AUX+0.72;
  if (hillPathPts.length===23 && lz<=-104 && lz>=-148 && Math.abs(lx-54)<6) {
    const t=(-104-lz)/2, i=Math.min(21,Math.floor(t));
    const [x,,y]=hillPathPts[i], [nx,,ny]=hillPathPts[i+1];
    if (Math.abs(lx-x-(nx-x)*(t-i))<=1.35) return y+(ny-y)*(t-i);
  }
  if (hillPathPts.length===23 && Math.hypot(lx-54,lz+152)<=4.1) return peakY+0.44;

  if(lx>=-204 && lx<=-197.8) {
    const u=(lx+204)/6.2;
    if(lz>=49.2 && lz<=54) return Y_LIFE-5.2*Math.min(u,(54-lz)/4.8);
    if(lz>=-114 && lz<=-105.2 && lx<=-201.6) return Y_LIFE-5.2*Math.min((lx+204)/2.4,(lz+114)/8.8);
  }
  if(lx>=-176 && lz<=54) {
    const u=(lx+176)/5.2+(54-lz)/4.8;
    if(u<=1) return Y_LIFE-5.2*u;
  }
  // 匹配全校绿草斜坡表面高程（漫步模式走到任意绿草坡皆可顺坡自然上下，不再遇空气墙！）
  for (let i = 0; i < GRASS_SLOPES.length; i++) {
    const g = GRASS_SLOPES[i];
    const vx = lx - g.x0, vz = lz - g.z0;
    const along = (vx * g.dx + vz * g.dz) / g.len;
    if (along >= -0.00001 && along <= g.len + 0.00001) {
      const out = vx * g.nx + vz * g.nz;
      if (out >= -0.00001 && out <= g.run + 0.00001) {
        return g.yHigh + (g.yLow - g.yHigh) * clamp01(out / g.run);
      }
    }
  }
  return getTerrainY(lx, lz);
}

const walkColliders = [];
function addWalkCollider(minX, maxX, minZ, maxZ) {
  walkColliders.push({ minX, maxX, minZ, maxZ });
}

const world = new THREE.Group();
scene.add(world);

// 无限自然延伸川中浅丘大地（与远雾及连绵山麓温润融合，随四季联动变色，彻底告别惨白平板！）
const outerGroundMat = tagMat(MAT(0xCFD9C4, { roughness: 0.96 }), 'grass');
const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), outerGroundMat);
outerGround.rotation.x = -Math.PI / 2; outerGround.position.y = -0.15; outerGround.receiveShadow = true;
world.add(outerGround);
terraceTopItems.push({ mat: outerGroundMat, summerHex: 0xCFD9C4 });

const campus = new THREE.Group();
campus.rotation.y = 0.42;
const _lodHideNodes = new Map();
function replaceAtCloseRange(id,...nodes) {
  if (!_lodHideNodes.has(id)) _lodHideNodes.set(id,[]);
  _lodHideNodes.get(id).push(...nodes);
}
world.add(campus);
campus.updateMatrixWorld(true);

const toWorld = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), campus.rotation.y);
const DEFAULT_CAM = toWorld(285, 165, 158);
const DEFAULT_TGT = toWorld(-18, 12, -12);
camera.position.copy(DEFAULT_CAM);
controls.target.copy(DEFAULT_TGT);
controls.update();

/* ---------- 精雕几何工厂（全面接入共享单位几何体池省显存） ---------- */
function box(p, x, y, z, w, h, d, c, o = {}) {
  const geo = o.edge ? new THREE.BoxGeometry(w, h, d) : UNIT_BOX_GEO;
  const m = new THREE.Mesh(geo, o.mat || solidMaterial(c, o.matOpts));
  m.position.set(x, y, z);
  if (!o.edge) m.scale.set(w, h, d);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat));
  p.add(m); return m;
}
function cyl(p, x, y, z, rt, rb, h, c, o = {}) {
  const seg = o.seg || (IS_MOBILE ? 10 : 14);
  const sameR = Math.abs(rt - rb) < 0.0001;
  const geo = sameR ? getUnitCylGeo(seg) : new THREE.CylinderGeometry(rt, rb, h, seg);
  const m = new THREE.Mesh(geo, o.mat || solidMaterial(c, o.matOpts));
  m.position.set(x, y, z);
  if (sameR) m.scale.set(rt, h, rt);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  p.add(m); return m;
}
function sphere(p, x, y, z, r, c, o = {}) {
  const m = new THREE.Mesh(UNIT_SPHERE_GEO, o.mat || solidMaterial(c, o.matOpts));
  m.position.set(x, y, z);
  m.scale.set(r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1));
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  p.add(m); return m;
}
function pitchedRoof(p, x, y, z, w, d, h, c, axis = 'x') {
  const span = axis === 'x' ? d + 0.6 : w + 0.6;
  const depth = axis === 'x' ? w + 0.6 : d + 0.6;
  const s = new THREE.Shape();
  s.moveTo(-span / 2, 0); s.lineTo(0, h); s.lineTo(span / 2, 0); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  if (axis === 'x') geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, MAT(c, { roughness: 0.86 }));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  p.add(m);
  addSnowPitch(p, x, y, z, w, d, h, axis);
  return m;
}
function bench(p, x, z, ry = 0, baseY = GROUND_Y + 0.05) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = ry; p.add(g);
  box(g, 0, 0.46, 0, 2.2, 0.09, 0.56, 0x9C7554);
  box(g, 0, 0.88, -0.25, 2.2, 0.44, 0.08, 0x9C7554, { rx: -0.16 });
  for (const sx of [-0.85, 0.85]) box(g, sx, 0.23, 0, 0.1, 0.46, 0.52, 0x4A4C50);
  return g;
}
function addSolidStairs(parent, { x, z, baseY = GROUND_Y, width, steps, totalH, depth, dirX = 0, dirZ = 0, color = 0xE2DBD0, flare = 0, rails = true }) {
  const head=localPoint(parent,x,baseY+totalH,z);
  const foot=localPoint(parent,x+dirX*depth,baseY,z+dirZ*depth);
  const widening=(steps-1)*flare;
  const flight=registerGrade(foot.x,foot.z,foot.y,head.x,head.z,head.y,(width+widening)/2,'stairs');
  flight.treads=[];
  steps=Math.max(steps,Math.ceil(totalH/0.18));
  flare=widening/(steps-1);
  const stepH = totalH / steps, stepD = depth / steps;
  for (let i = 0; i < steps; i++) {
    const h = totalH - i * stepH, dist = (i + 0.5) * stepD, w = width + i * flare;
    const bw = dirX !== 0 ? stepD + 0.05 : w, bd = dirZ !== 0 ? stepD + 0.05 : w;
    // 向下扎入地面 0.22m 彻底杜绝任何阶底黑缝与悬空观感
    flight.treads.push(box(parent, x + dirX * dist, baseY + (h - 0.22) / 2, z + dirZ * dist, bw, h + 0.22, bd, color));
  }
  // 顺坡两侧实心落地石砌梯形侧护墙与贴顶压条（从地面实砌到顶，杜绝旧版斜条两头悬空与穿出路面！）
  flight.rails=rails && totalH>=1.1 && depth>=2.6;
  flight.topHalf=width/2;
  if (flight.rails) {
    const railH = 0.84, railThick = 0.34;
    const topHW = width * 0.5 + railThick * 0.5;
    const botHW = (width + Math.max(0, steps - 1) * flare) * 0.5 + railThick * 0.5;
    const flareDelta = botHW - topHW;
    const horizLen = Math.hypot(depth, flareDelta);
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.20);
    shape.lineTo(horizLen, -0.20);
    shape.lineTo(horizLen, railH);
    shape.lineTo(0, totalH + railH);
    shape.closePath();
    const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: railThick, bevelEnabled: false });
    wallGeo.translate(0, 0, -railThick * 0.5);
    const wallMat = MAT(0xCCC5B8, { roughness: 0.90 });

    for (const side of [-1, 1]) {
      const rg = new THREE.Group();
      const wm = new THREE.Mesh(wallGeo, wallMat);
      wm.receiveShadow = true; wm.castShadow = false;
      rg.add(wm);
      const sideX=dirX ? 0 : side, sideZ=dirZ ? 0 : side;
      const ht=getWalkGroundY(head.x,head.z), ft=getWalkGroundY(foot.x,foot.z);
      const a=new THREE.Vector3(x+sideX*topHW,baseY+ht-foot.y+railH+0.045,z+sideZ*topHW);
      const b=new THREE.Vector3(x+dirX*depth+sideX*botHW,baseY+ft-foot.y+railH+0.045,z+dirZ*depth+sideZ*botHW);
      const cap=beamBetween(parent,a,b,0.11,railThick+0.08,0x9C978E);
      railSpans.push({cap,a,b});
      if (dirX !== 0) {
        const baseYaw = dirX > 0 ? 0 : Math.PI;
        const flareYaw = flareDelta > 0.01 ? -dirX * side * Math.atan2(flareDelta, depth) : 0;
        rg.position.set(x, baseY, z + side * topHW);
        rg.rotation.y = baseYaw + flareYaw;
      } else {
        const baseYaw = dirZ > 0 ? -Math.PI / 2 : Math.PI / 2;
        const flareYaw = flareDelta > 0.01 ? dirZ * side * Math.atan2(flareDelta, depth) : 0;
        rg.position.set(x + side * topHW, baseY, z);
        rg.rotation.y = baseYaw + flareYaw;
      }
      parent.add(rg);
    }
  }
}

// 写实建筑立面纹理（按签名去重缓存 + 分通道分级分辨率 + 22:00 分批熄灯共享贴图零增纹理！）
const facadeMatCache = new Map();
const facadeBatchCache = new Map();
function makeFacadeMat({ floors = 5, cols = 12, wall = '#F2EDE4', win = '#738FA1', stripe = '#B66A58', stripeH = 0.28, kind = 'teaching', ac = true, nightBatch = 1 }) {
  const cacheKey = `${floors}|${cols}|${wall}|${win}|${stripe || ''}|${stripeH}|${kind}|${ac ? 1 : 0}`;
  const batchIdx = Math.max(0, Math.min(2, Number(nightBatch) || 0));
  const batchKey = kind === 'teaching' ? `${cacheKey}|b${batchIdx}` : cacheKey;
  if (facadeBatchCache.has(batchKey)) return facadeBatchCache.get(batchKey);
  if (facadeMatCache.has(cacheKey)) {
    const base = facadeMatCache.get(cacheKey);
    if (kind === 'teaching') {
      // 克隆材质共享同一套 WebGL Texture 引用（严格 +0 新增纹理），实现 22:00 逐栋分批熄灯
      const cloned = base.clone();
      facadeBatchCache.set(batchKey, cloned);
      teachingWinMats.push(cloned);
      teachingWinBatches[batchIdx].push(cloned);
      return cloned;
    }
    facadeBatchCache.set(batchKey, base);
    return base;
  }
  const draw = (mode) => {
    const isEmissive = mode === 'emissive', isRough = mode === 'rough', isBump = mode === 'bump';
    const W = 512, H = 256;
    const realW = mode === 'color' ? (IS_MOBILE ? 384 : 512) : 256;
    const realH = mode === 'color' ? (IS_MOBILE ? 192 : 256) : 128;
    const c = document.createElement('canvas'); c.width = realW; c.height = realH;
    const ctx = c.getContext('2d');
    ctx.scale(realW / W, realH / H);
    ctx.fillStyle = isEmissive ? '#000000' : (isRough ? '#DCDCDC' : (isBump ? '#B4B4B4' : wall));
    ctx.fillRect(0, 0, W, H);
    const fh = H / floors, cw = W / cols;
    if (mode === 'color') {
      // 川中潮湿气候微妙灰泥纹理 + 檐口向下轻雨痕 + 底层墙根柔和返潮暗带（0 新增纹理）
      ctx.fillStyle = 'rgba(116,108,96,0.06)';
      for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1);
      // 檐口顶沿微阴影与竖向细淡雨痕
      const eaveGrad = ctx.createLinearGradient(0, 0, 0, Math.min(28, fh * 0.48));
      eaveGrad.addColorStop(0, 'rgba(64,58,50,0.22)');
      eaveGrad.addColorStop(1, 'rgba(64,58,50,0.0)');
      ctx.fillStyle = eaveGrad; ctx.fillRect(0, 0, W, Math.min(28, fh * 0.48));
      for (let rx = 7; rx < W; rx += 19) {
        const len = 16 + ((rx * 37) % 34);
        const rg = ctx.createLinearGradient(rx, 0, rx, len);
        rg.addColorStop(0, 'rgba(72,66,58,0.13)');
        rg.addColorStop(1, 'rgba(72,66,58,0.0)');
        ctx.fillStyle = rg; ctx.fillRect(rx, 0, 2.2, len);
      }
      // 底层墙根潮湿泛暗渐变（高度约底部 14% 柔和过渡）
      const dampH = Math.max(18, H * 0.14);
      const dampGrad = ctx.createLinearGradient(0, H - dampH, 0, H);
      dampGrad.addColorStop(0, 'rgba(54,56,48,0.0)');
      dampGrad.addColorStop(0.55, 'rgba(54,56,48,0.09)');
      dampGrad.addColorStop(1, 'rgba(42,45,38,0.24)');
      ctx.fillStyle = dampGrad; ctx.fillRect(0, H - dampH, W, dampH);
    }
    for (let f = 0; f < floors; f++) {
      if (mode === 'color') {
        if (stripe) {
          ctx.fillStyle = stripe;
          ctx.fillRect(0, f * fh + fh * (1 - stripeH), W, fh * stripeH);
          ctx.fillStyle = 'rgba(255,250,242,0.14)';
          for (let by = f * fh + fh * (1 - stripeH) + 3; by < (f + 1) * fh; by += 4) ctx.fillRect(0, by, W, 1);
        }
        ctx.fillStyle = 'rgba(98,90,80,0.24)';
        ctx.fillRect(0, f * fh, W, 2.5);
      }
      for (let i = 0; i < cols; i++) {
        const px = Math.min(4.2, Math.max(1.2, cw * 0.12));
        const pyTop = 5.5, pyBot = stripe ? fh * stripeH + 2.5 : 6.5;
        const wx = i * cw + px, wy = f * fh + pyTop;
        const ww = Math.max(3, cw - px * 2), wh = Math.max(8, fh - pyTop - pyBot);
        if (isEmissive) {
          // 多色温错落夜景灯火（教室日光白/暖白晚自习、宿舍温馨暖黄/淡蓝护眼灯 + 室内明暗纵深渐变）
          const hKey = (f * 13 + i * 17 + floors * 5) % 11;
          const litRatio = kind === 'dorm' ? 7 : 8;
          if (hKey < litRatio) {
            const lg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
            if (kind === 'teaching') {
              const warm = hKey % 3 === 0;
              lg.addColorStop(0, warm ? '#FFF3D0' : '#F4F7FF');
              lg.addColorStop(0.45, warm ? '#FFE09A' : '#DCE9FF');
              lg.addColorStop(1, warm ? '#D4A45C' : '#A6BCD8');
            } else {
              const cool = hKey === 5;
              lg.addColorStop(0, cool ? '#E2F0FF' : '#FFE8B0');
              lg.addColorStop(0.55, cool ? '#B4D0EC' : '#FFC86A');
              lg.addColorStop(1, cool ? '#7A98B6' : '#C98A3A');
            }
            ctx.fillStyle = lg;
            ctx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
            // 夜间窗帘半遮阴影与窗棂细剪影，让亮灯更有室内层次
            if ((f + i) % 3 === 0 && ww > 8) {
              ctx.fillStyle = 'rgba(20,16,12,0.34)';
              ctx.fillRect(wx + 1, wy + 1, ww * 0.24, wh - 2);
            }
            ctx.fillStyle = 'rgba(18,16,14,0.42)';
            ctx.fillRect(wx + ww * 0.33, wy + 1, 1.0, wh - 2);
            ctx.fillRect(wx + ww * 0.66, wy + 1, 1.0, wh - 2);
            ctx.fillRect(wx + 1, wy + wh * 0.65, ww - 2, 1.1);
          }
        } else if (isRough) {
          ctx.fillStyle = '#181818'; ctx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
        } else if (isBump) {
          ctx.fillStyle = '#282828'; ctx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
          ctx.fillStyle = '#E4E4E4'; ctx.fillRect(wx - 2, wy + wh - 1, ww + 4, 3);
        } else {
          // 窗洞深邃内阴影 + 室内纵深层次（天花顶灯带、深色内室、左右窗帘褶皱与斜向天空玻璃高光）
          const gg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
          gg.addColorStop(0, '#22384A'); gg.addColorStop(0.28, win); gg.addColorStop(0.76, '#395568'); gg.addColorStop(1, '#263A48');
          ctx.fillStyle = gg; ctx.fillRect(wx, wy, ww, wh);
          // 顶沿深框阴影与隐约室内天棚灯带
          ctx.fillStyle = 'rgba(12,20,28,0.42)'; ctx.fillRect(wx, wy, ww, wh * 0.14);
          if ((f * 5 + i * 7) % 4 !== 0) {
            ctx.fillStyle = 'rgba(232,238,242,0.16)';
            ctx.fillRect(wx + ww * 0.16, wy + wh * 0.16, ww * 0.68, Math.max(1.2, wh * 0.08));
          }
          // 室内窗帘与底部家具暗部纵深
          if ((f * 3 + i * 5) % 3 !== 0) {
            ctx.fillStyle = 'rgba(238,232,218,0.26)';
            ctx.fillRect(wx + 1.2, wy + wh * 0.18, ww * 0.22, wh * 0.78);
            ctx.fillRect(wx + ww * 0.76, wy + wh * 0.18, ww * 0.20, wh * 0.78);
          }
          // 斜向天空反光玻璃高光带
          ctx.fillStyle = 'rgba(255,253,248,0.22)';
          ctx.beginPath();
          ctx.moveTo(wx + ww * 0.08, wy + 1);
          ctx.lineTo(wx + ww * 0.56, wy + 1);
          ctx.lineTo(wx + ww * 0.28, wy + wh * 0.64);
          ctx.lineTo(wx + 1, wy + wh * 0.42);
          ctx.closePath();
          ctx.fill();
          // 窗棂细框
          ctx.fillStyle = 'rgba(244,240,234,0.78)';
          ctx.fillRect(wx + ww * 0.33, wy, Math.max(0.8, Math.min(1.3, ww * 0.04)), wh);
          ctx.fillRect(wx + ww * 0.66, wy, Math.max(0.8, Math.min(1.3, ww * 0.04)), wh);
          ctx.fillRect(wx, wy + wh * 0.65, ww, 1.4);
          // 窗台下方轻微雨水渗流淡痕
          ctx.fillStyle = 'rgba(70,64,56,0.14)';
          ctx.fillRect(wx + 1, wy + wh + 0.5, ww - 2, 2.4);
          const colGap = Math.min(4.0, Math.max(1.4, cw * 0.11));
          ctx.fillStyle = wall; ctx.fillRect(i * cw - colGap * 0.5, f * fh, colGap, fh);
          if (ac && (i % 4 === 1) && f < floors - 1 && ww >= 12) {
            ctx.fillStyle = '#DED9CF'; ctx.fillRect(wx + ww - 7, wy + wh + 2, 6, 5);
          }
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    if (mode === 'color' || isEmissive) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),IS_MOBILE ? 2 : 8);
    return tex;
  };
  const matOpts = {
    map: draw('color'), roughness: IS_MOBILE ? 0.76 : 0.96, metalness: 0.06, envMapIntensity: 1.08,
    emissive: new THREE.Color(0xFFCB70), emissiveMap: draw('emissive'), emissiveIntensity: 0,
  };
  if (!IS_MOBILE) {
    matOpts.roughnessMap = draw('rough');
    matOpts.bumpMap = draw('bump');
    matOpts.bumpScale = 0.12;
  }
  const mat = new THREE.MeshStandardMaterial(matOpts);
  facadeMatCache.set(cacheKey, mat);
  facadeBatchCache.set(batchKey, mat);
  if (kind === 'teaching') {
    teachingWinMats.push(mat);
    teachingWinBatches[batchIdx].push(mat);
  } else if (kind === 'dorm') {
    dormWinMats.push(mat);
  }
  return mat;
}

function makeSignTex(lines, { bg = '#F4F0E6', fg = '#3A342E', border = null, cw = 1024, ch = 256, font = 'bold 64px "Songti SC", "STSong", serif', vertical = false, transparent = false, dots = false, badge = false } = {}) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const ctx = c.getContext('2d');
  if (!transparent) { ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch); }
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cw - 8, ch - 8); }
  if (dots) {
    ctx.fillStyle = 'rgba(176,112,96,0.58)';
    for (let r = 0; r < 5; r++) for (let col = 0; col < 4; col++) {
      ctx.fillRect(cw * 0.58 + col * 32, ch * 0.11 + r * 36, 8, 8);
    }
  }
  if (badge) {
    ctx.beginPath(); ctx.arc(cw * 0.19, ch * 0.19, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#4B4C84'; ctx.fill();
    ctx.strokeStyle = '#C9A85B'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#F7F1E3'; ctx.font = 'bold 22px "Songti SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('蓬中', cw * 0.19, ch * 0.19);
  }
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  if (vertical) {
    lines.forEach((col, ci) => {
      const lx = cw * ((lines.length - ci - 0.5) / lines.length);
      for (let i = 0; i < col.length; i++) ctx.fillText(col[i], lx, ch * ((i + 0.72) / (col.length + 0.45)));
    });
  } else {
    const startY = badge ? 0.42 : 0;
    const spanY = badge ? 0.54 : 1.0;
    lines.forEach((l, i) => ctx.fillText(l, badge ? cw * 0.46 : cw / 2, ch * (startY + ((i + 0.5) / lines.length) * spanY)));
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// 1:1 对照校方9K正门实拍的雅致校前广场花岗岩大板块（浅暖灰石板 + 双道米黄中轴引导线！）
function makePlazaTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EAE6DE'; ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? '#E2DFD8' : '#EEEBE4';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.strokeStyle = 'rgba(165,160,152,0.28)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.7, y + 0.7, step - 1.4, step - 1.4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 4); tex.anisotropy = 6;
  return tex;
}

// 校门外学苑路侧前坪：深暖灰沥青 + 淡黄斜菱形网格线（1:1 对照 9K 正门实拍！）
function makeGateDiamondTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#797C80'; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(222,202,152,0.58)'; ctx.lineWidth = 4;
  for (let i = -512; i <= 1024; i += 96) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 512, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 512); ctx.lineTo(i + 512, 0); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.2, 3.2); tex.anisotropy = 4;
  return tex;
}

// 天象馆银白测地线网格纹理
function makeGeodesicTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ECEEEB'; ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(130,138,146,0.34)'; ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
  for (let y = 0; y <= 256; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  for (let x = -256; x <= 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 256, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 256, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// 体育馆银灰铝板精致竖缝纹理
function makeMetalPanelTex(base = '#D8DCDF') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#E4E7EA'); g.addColorStop(0.5, base); g.addColorStop(1, '#C5CACF');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(95,104,112,0.16)';
  for (let x = 0; x < 512; x += 16) ctx.fillRect(x, 0, 1.2, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 0, 512, 3);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(6, 1);
  return tex;
}

function makeTrack400Tex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 896;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#C4D3B6'; ctx.fillRect(0, 0, 512, 896);
  const cx = 256, cy = 448, rx = 234, ry = 198;
  const stadium = (r) => {
    ctx.beginPath();
    ctx.arc(cx, cy - ry, r, Math.PI, 0, false);
    ctx.lineTo(cx + r, cy + ry);
    ctx.arc(cx, cy + ry, r, 0, Math.PI, false);
    ctx.closePath();
  };
  stadium(rx + 8); ctx.fillStyle = '#DDD6C8'; ctx.fill();
  stadium(rx); ctx.fillStyle = '#B5604F'; ctx.fill(); // 温润陶土塑胶红跑道
  ctx.strokeStyle = 'rgba(255,252,246,0.78)'; ctx.lineWidth = 2;
  for (let i = 1; i <= 8; i++) { stadium(rx - i * 9); ctx.stroke(); }
  const ir = rx - 76;
  stadium(ir); ctx.fillStyle = '#628B5B'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - ry, ir - 2, Math.PI, 0, false); ctx.closePath(); ctx.fillStyle = '#B5604F'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy + ry, ir - 2, 0, Math.PI, false); ctx.closePath(); ctx.fillStyle = '#B5604F'; ctx.fill();
  const fw = ir * 1.84, fh = ry * 1.94, fx = cx - fw / 2, fy = cy - fh / 2;
  for (let s = 0; s < 14; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#5D8757' : '#6A9462';
    ctx.fillRect(fx, fy + (fh / 14) * s, fw, fh / 14 + 1);
  }
  ctx.strokeStyle = 'rgba(255,253,248,0.88)'; ctx.lineWidth = 2.8;
  ctx.strokeRect(fx, fy, fw, fh);
  ctx.beginPath(); ctx.moveTo(fx, cy); ctx.lineTo(fx + fw, cy); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(cx - 64, fy, 128, 52); ctx.strokeRect(cx - 32, fy, 64, 22);
  ctx.strokeRect(cx - 64, fy + fh - 52, 128, 52); ctx.strokeRect(cx - 32, fy + fh - 22, 64, 22);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function makeBasketballTex(cols = 2, rows = 2, outer = '#689688', inner = '#BD6D5A') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = outer; ctx.fillRect(0, 0, 512, 384);
  const pad = 16, cw = (512 - pad * (cols + 1)) / cols, ch = (384 - pad * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    const x = pad + col * (cw + pad), y = pad + r * (ch + pad);
    ctx.fillStyle = inner; ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = 'rgba(255,253,248,0.84)'; ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
    ctx.beginPath(); ctx.moveTo(x + cw / 2, y + 4); ctx.lineTo(x + cw / 2, y + ch - 4); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2, 14, 0, Math.PI * 2); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makePoolTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, '#62AFC4'); g.addColorStop(0.5, '#76C0D4'); g.addColorStop(1, '#58A2B8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.setLineDash([10, 6]); ctx.lineWidth = 2.5;
  for (let l = 1; l <= 5; l++) { const lx = (256 / 6) * l; ctx.beginPath(); ctx.moveTo(lx, 18); ctx.lineTo(lx, 494); ctx.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 共享 Y 形三分叉立体树干（支持原木色与底部 1.1m 石灰涂白，严格 +0 新增 WebGL 纹理）
const branchedTrunkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.01 });
function makeBranchedTrunkGeo(whitewash = false) {
  const pos = [], col = [], idx = [];
  const addCyl = (x0, y0, z0, x1, y1, z1, r0, r1, cBot, cTop, seg = 7) => {
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
    const dir = b.clone().sub(a).normalize();
    const ref = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(dir, ref).normalize();
    const v = new THREE.Vector3().crossVectors(dir, u).normalize();
    const cb = new THREE.Color(cBot), ct = new THREE.Color(cTop);
    const base = pos.length / 3;
    for (let i = 0; i < seg; i++) {
      const ang = (i / seg) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const sx = u.x * ca + v.x * sa, sy = u.y * ca + v.y * sa, sz = u.z * ca + v.z * sa;
      pos.push(a.x + sx * r0, a.y + sy * r0, a.z + sz * r0);
      col.push(cb.r, cb.g, cb.b);
      pos.push(b.x + sx * r1, b.y + sy * r1, b.z + sz * r1);
      col.push(ct.r, ct.g, ct.b);
      const l = base + i * 2, m = base + ((i + 1) % seg) * 2;
      idx.push(l, m, m + 1, l, m + 1, l + 1);
    }
  };
  const barkLo = 0x5C4636, barkHi = 0x6F5744, whiteLo = 0xECE8DE, whiteHi = 0xF5F1E8;
  if (whitewash) {
    addCyl(0, 0, 0, 0, 0.36, 0, 0.25, 0.21, whiteLo, whiteHi, 7);
    addCyl(0, 0.35, 0, 0, 0.72, 0, 0.20, 0.16, barkLo, barkHi, 7);
  } else {
    addCyl(0, 0, 0, 0, 0.72, 0, 0.24, 0.16, barkLo, barkHi, 7);
  }
  // 3 根自然外展 Y 形分叉主枝（末端自然没入叶云中心零戳穿）
  const forks = [
    [0.34, 1.12, 0.18],
    [-0.30, 1.10, 0.24],
    [-0.04, 1.14, -0.34],
  ];
  for (const [fx, fy, fz] of forks) {
    addCyl(0, 0.66, 0, fx, fy, fz, 0.105, 0.052, barkLo, barkHi, 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const branchedTrunkGeo = makeBranchedTrunkGeo(false);
const branchedWhiteTrunkGeo = makeBranchedTrunkGeo(true);

// 多层次自然树木（Y形三分叉涂白树干 + 有机碎叶云团 + 四季皮肤 + 冬雪褪叶雪枝/常绿雪帽 + 雷雨摇曳！）
function tree(p, x, z, o = {}) {
  const root=localPoint(p,x,0,z);
  if(canopyNearRail(root.x,root.z,3.7) || !plantAllowed(root.x,root.z,0.65)) return;
  const g = new THREE.Group(); g.position.set(x, o.baseY ?? GROUND_Y, z); p.add(g);
  const tid = treeIdxCounter++;
  if (o.palm) {
    const th = o.h || 3.4;
    cyl(g, 0, th / 2, 0, 0.20, 0.28, th, 0x765C47, { seg: 7 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      box(g, Math.cos(a) * 1.15, th + 0.32, Math.sin(a) * 1.15, 2.2, 0.12, 0.52, 0x567E56, { ry: -a, rz: -0.26, cast: false });
    }
    addSnowMesh(g, snowCapGeo, 0, th + 0.17, 0, { sx: 1.35, sy: 0.42, sz: 1.35 });
    swayTrees.push({ g, phase: tid * 1.1, amp: 0.55 });
    return g;
  }
  const th = o.h || (2.3 + rnd() * 0.9);
  if (o.pine) {
    cyl(g, 0, th / 2, 0, 0.16, 0.25, th, 0x6F5744, { seg: 7 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 3.8, 7), tagMat(MAT(0x4A6E50, { roughness: 0.88 }), 'foliage'));
    c1.position.y = th + 1.1; c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.9, 7), tagMat(MAT(0x5A7E5E, { roughness: 0.88 }), 'foliage'));
    c2.position.y = th + 2.9; c2.castShadow = true; g.add(c2);
    addSnowMesh(g, coneSnowGeo, 0, th + 3.65, 0);
    swayTrees.push({ g, phase: tid * 1.1, amp: 0.60 });
    return g;
  }
  const trunkMesh = new THREE.Mesh(o.whitewash ? branchedWhiteTrunkGeo : branchedTrunkGeo, branchedTrunkMat);
  trunkMesh.scale.set(1, th, 1);
  trunkMesh.rotation.y = (tid * 1.618) % (Math.PI * 2);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  g.add(trunkMesh);
  const r = o.r || (2.1 + rnd() * 0.85);
  const sy = o.willow ? 1.18 : 0.84;
  const keepInWinter = !o.blossom && !o.willow && (tid % 5 === 0);
  const baseLeafMat = o.leaf !== undefined ? tagMat(MAT(o.leaf, leafMatOpts), 'foliage') : summerLeafMats[Math.floor(rnd() * summerLeafMats.length)];
  const addCluster = (cx, cy, cz, cr, csy = sy, cast = true) => {
    const m = new THREE.Mesh(leafClusterGeo, baseLeafMat);
    m.position.set(cx, cy, cz); m.scale.set(cr, cr * csy, cr);
    m.rotation.set(rnd() * 1.2, rnd() * Math.PI * 2, rnd() * 0.6);
    m.castShadow = cast; m.receiveShadow = true; g.add(m);
    registerFoliage(m, keepInWinter);
    return m;
  };
  addCluster(0, th + r * 0.72, 0, r, sy, true);
  addCluster(r * 0.46, th + r * 0.50, r * 0.28, r * 0.64, 0.82, false);
  addCluster(-r * 0.38, th + r * 0.56, -r * 0.26, r * 0.56, 0.84, false);
  canopyObstructions.push({ x: root.x, y: (o.baseY ?? GROUND_Y) + th + r * 0.65, z: root.z, r: r * 1.18 });
  if (keepInWinter) {
    addSnowMesh(g, snowCapGeo, 0, th + r * 0.92, 0, { sx: r * 1.02, sy: r * 0.55, sz: r * 1.02 });
  } else {
    // 冬雪落叶树枯枝雪帽
    const tw = new THREE.Group(); tw.visible = false;
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + (tid % 3) * 0.4;
      cyl(tw, Math.cos(ba) * r * 0.28, th + r * 0.42, Math.sin(ba) * r * 0.28, 0.05, 0.11, r * 0.95, 0x624E3E, { seg: 5, rx: Math.sin(ba) * 0.52, rz: -Math.cos(ba) * 0.52, cast: false });
    }
    addSnowMesh(tw, snowCapGeo, 0, th + r * 0.55, 0, { sx: r * 0.72, sy: r * 0.32, sz: r * 0.72, mat: snowSoftMat });
    g.add(tw); winterTwigGroups.push(tw);
  }
  if (o.willow) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const wTwig = cyl(g, Math.cos(a) * r * 0.72, th + 0.45, Math.sin(a) * r * 0.72, 0.04, 0.11, 2.2, 0x86A873, { seg: 5, cast: false });
      registerFoliage(wTwig, false);
    }
  } else if (o.blossom) {
    for (let i = 0; i < 4; i++) {
      const bm = sphere(g, (rnd() - 0.5) * r, th + r * 0.8, (rnd() - 0.5) * r, r * 0.40, o.blossom, { cast: false });
      blossomNodes.push({ mesh: bm, baseScale: bm.scale.clone() });
    }
  }
  swayTrees.push({ g, phase: tid * 0.9, amp: o.willow ? 1.15 : 0.78 });
  return g;
}

function flowerPot(p, x, z, baseY = GROUND_Y + 0.10) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); p.add(g);
  cyl(g, 0, 0.32, 0, 0.36, 0.50, 0.65, 0xD8D2C7, { seg: 10 });
  cyl(g, 0, 0.82, 0, 0.88, 0.52, 0.42, 0xE6E0D6, { seg: 12 });
  sphere(g, 0, 1.14, 0, 0.62, 0x5E855A, { sy: 0.52, cast: false });
  sphere(g, 0.24, 1.28, 0.1, 0.24, 0xCA6C7D, { cast: false });
  sphere(g, -0.22, 1.26, -0.12, 0.22, 0xDA92A0, { cast: false });
}
function stoneBall(p, x, z, baseY = GROUND_Y + 0.10) {
  cyl(p, x, baseY + 0.09, z, 0.32, 0.36, 0.18, 0xCFC9BE, { seg: 8, cast: false });
  sphere(p, x, baseY + 0.42, z, 0.32, 0xE2DDD4, { cast: false });
}
function highMastLamp(p, x, z, h = 16.5, baseY = GROUND_Y) {
  cyl(p, x, baseY + h / 2, z, 0.13, 0.22, h, 0xE2E0DA, { seg: 8 });
  cyl(p, x, baseY + h + 0.38, z, 1.25, 0.80, 0.72, 0x5A5E63, { seg: 10 });
  const lm = new THREE.MeshStandardMaterial({ color: 0xFFF4D4, emissive: 0xFFD980, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), lm);
  bulb.position.set(x, baseY + h + 0.32, z); p.add(bulb); lampMats.push(lm);
}

function registerClickable(obj, { title, filter, note = '', pinName, pinPos, pinColor = '#244F45', priority = 6, tier = 1 }) {
  obj.traverse((ch) => {
    if (ch.isMesh) { ch.userData.drawerTitle = title; ch.userData.drawerFilter = filter; ch.userData.drawerNote = note; clickableMeshes.push(ch); }
  });
  if (pinName && pinPos) {
    const anchor = new THREE.Object3D(); anchor.position.set(...pinPos); campus.add(anchor);
    const el = document.createElement('button'); el.className = 'pin';
    el.innerHTML = `<span class="dot" style="background:${pinColor}"></span><span>${esc(pinName)}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const list = filter();
      openDrawer(title, list, `共 ${list.length} 幅实拍与档案，点开大图`, note);
    });
    pinsLayer.appendChild(el);
    pinRegistry.push({ el, anchor, priority, tier, title, filter, note, pinPos });
  }
}

function makeBlock(parent, { x, z, w, h, d, baseY = GROUND_Y, floors = 5, cols = 12, wall = '#F2EDE4', win = '#738FA1', stripe = '#B66A58', stripeH = 0.26, kind = 'teaching', lod, ry = 0, roofColor = 0xDDD6C8, endSolidColor = null, nightBatch = 1 }) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = ry;
  // 按楼体真实长短轴自动匹配立面窗列数（彻底修复南北长楼如文昌前廊 126m 正面错算成 248 列导致无窗光秃墙！）
  const isLongZ = d > w * 1.15;
  const nsCols = isLongZ ? Math.max(2, Math.min(12, Math.round(cols * (w / d)))) : cols;
  const ewCols = isLongZ ? cols : Math.max(2, Math.min(12, Math.round(cols * (d / w))));
  const sideMat = makeFacadeMat({ floors, cols: nsCols, wall, win, stripe, stripeH, kind, nightBatch });
  const endMat = endSolidColor && !isLongZ
    ? MAT(endSolidColor, { roughness: 0.88 })
    : makeFacadeMat({ floors, cols: ewCols, wall, win, stripe, stripeH, kind, nightBatch });
  const roofMat = MAT(roofColor, { roughness: 0.88 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [endMat, endMat, roofMat, roofMat, sideMat, sideMat]);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), edgeMat));
  g.add(body);
  if (lod) replaceAtCloseRange(lod,body);
  box(g, 0, 0.38, 0, w + 0.5, 0.76, d + 0.5, 0xD2CABB);
  box(g, 0, h + 0.34, 0, w + 0.35, 0.68, d + 0.35, 0xEAE4D8);
  const mw = Math.min(4.6, w * 0.15), md = Math.min(3.8, d * 0.36);
  box(g, w * 0.24, h + 1.25, 0, mw, 1.5, md, 0xE2DBD0);
  // 自动挂顶面冬雪层 + 底部软接触阴影
  addSnowBox(g, 0, h + 0.82, 0, w + 0.32, 0.30, d + 0.32);
  addSnowBox(g, w * 0.24, h + 2.12, 0, mw + 0.18, 0.24, md + 0.18);
  addContactShadow(g, 0, 0, w, d, 0.05);
  parent.add(g); return g;
}

const F = {
  gate: () => PHOTOS.filter((p) => p.l === 'gate'),
  admin: () => PHOTOS.filter((p) => p.l === 'admin'),
  teaching: () => PHOTOS.filter((p) => p.l === 'teaching'),
  lab: () => PHOTOS.filter((p) => p.l === 'lab'),
  garden: () => PHOTOS.filter((p) => p.l === 'garden'),
  life: () => PHOTOS.filter((p) => p.l === 'life'),
  sports: () => PHOTOS.filter((p) => p.l === 'sports'),
  youth: () => PHOTOS.filter((p) => p.l === 'youth'),
  history: () => PHOTOS.filter((p) => p.l === 'history'),
};

/* ============================================================================
   3. 四级依山阶梯台地沙盘底盘 + 挡土墙堡坎 + 绿草坡坎 + 斜坡路网 + 凤凰山与西麓浅丘
   ============================================================================ */
function addTerracePlateau(pts, topY, { topColor = 0xC5D4B7, sideColor = 0xB8B1A4, rimColor = 0xDBD5C9 } = {}) {
  const s = new THREE.Shape();
  pts.forEach(([px, pz], i) => (i === 0 ? s.moveTo(px, pz) : s.lineTo(px, pz)));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: topY, bevelEnabled: false });
  const topMat = tagMat(MAT(topColor, { roughness: 0.94 }), 'grass');
  terraceTopItems.push({ mat: topMat, summerHex: topColor });
  const sideMat = MAT(sideColor, { roughness: 0.90 });
  const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = topY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  campus.add(mesh);
  // 建筑模型台地精致石质收边檐线
  const rimGeo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false });
  const rim = new THREE.Mesh(rimGeo, MAT(rimColor, { roughness: 0.86 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = topY + 0.02;
  rim.receiveShadow = true;
  campus.add(rim);
  terrainFaces.push(rim);
  return mesh;
}

// 绿草斜坡护坎（衔接高低两级台地，接入四季变色并自动注册至漫步可爬坡面！）
function addGrassSlope(x0, z0, x1, z1, yLow, yHigh, run = 6.5, col = 0x8BA878) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
  if (len < 0.1) return;
  const nx = dz / len, nz = -dx / len; // 朝低处台地的外向法向
  const pos = new Float32Array([
    x0, yHigh, z0,
    x1, yHigh, z1,
    x1 + nx * run, yLow, z1 + nz * run,
    x0 + nx * run, yLow, z0 + nz * run,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, tagMat(MAT(col, { roughness: 0.95, side: THREE.DoubleSide }), 'grass'));
  m.receiveShadow = true;
  registerGrass(m);
  campus.add(m);
  GRASS_SLOPES.push({ mesh:m, x0, z0, dx, dz, len, nx, nz, run, yLow, yHigh });
}
function addGrassCorner(cx, cz, yLow, yHigh, dx1, dz1, dx2, dz2, col = 0x7E9C6D) {
  const pos = new Float32Array([cx, yHigh, cz, cx + dx1, yLow, cz + dz1, cx + dx2, yLow, cz + dz2]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex([0, 1, 2]);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, tagMat(MAT(col, { roughness: 0.95, side: THREE.DoubleSide }), 'grass'));
  m.receiveShadow = true; registerGrass(m); campus.add(m);
}

// 实心斜坡车行道（整体楔形实心底座 + 平滑路面，绝不悬空、无底缝亦无横纹穿模！）
const slopedRoadSurfaceMat = tagMat(MAT(0xE2DBD0, { roughness: 0.90 }), 'road');
function addSlopedRoad(x0,z0,y0,x1,z1,y1,w=10,col=0xE2DBD0,kind='road') {
  const r=registerGrade(x0,z0,y0,x1,z1,y1,w/2,kind);
  // 垂直切口让顶面与接驳平台共边，避免倾斜盒体伸入台地。
  const section=(low,high,base,color)=>{
    const s=new THREE.Shape();
    s.moveTo(0,low); s.lineTo(r.len,high);
    s.lineTo(r.len,base ? -0.25 : high-0.18);
    s.lineTo(0,base ? -0.25 : low-0.18); s.closePath();
    const geo=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});
    geo.translate(0,0,-w/2);
    const mat = (!base && color === 0xE2DBD0) ? slopedRoadSurfaceMat : (base ? MAT(color,{roughness:0.9}) : tagMat(MAT(color,{roughness:0.9}), 'road'));
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x0,0,z0); mesh.rotation.y=-Math.atan2(r.uz,r.ux);
    mesh.receiveShadow=true; campus.add(mesh); return mesh;
  };
  r.base=section(y0-0.09,y1-0.09,true,0xBEB7AA);
  r.surface=section(y0+0.07,y1+0.07,false,col);
  addRoadRails(r);
}

// Tier 0（最低基底，Y = 0.55）：全校实景有机多边形底盘（含田径场与周边边界）
addTerracePlateau([
  [158, -116], [158, 202], [-142, 202], [-222, 152], [-266, 98],
  [-268, -86], [-234, -138], [-136, -158], [-68, -142], [18, -184], [122, -162],
], GROUND_Y, { topColor: 0xC4D3B6, sideColor: 0xB8B1A3, rimColor: 0xDDD6C8 });

// Tier 1（Y = 2.35，+1.8m）：大正门、校前广场与勤政楼台地
addTerracePlateau([
  [158, -116], [158, -18], [22, -18], [22, -116],
], Y_PLAZA, { topColor: 0xC6D5B8, sideColor: 0xB5AFA2, rimColor: 0xDED8CC });

// Tier 2A（Y = 5.40，+4.85m）：文昌大楼 A–E 栋教学台地与西南环岛（南沿至 z=64 与体育馆高台无缝衔接，消除断层沟！）
addTerracePlateau([
  [22, -116], [22, 64], [-88, 64], [-88, -116],
], Y_MID, { topColor: 0xC2D2B4, sideColor: 0xACA69A, rimColor: 0xDDD7CB });

// Tier 2B（Y = 5.40，+4.85m）：多功能体育馆高台（紧贴看台背后 4.85m 白瓷砖高挡土墙＋毛石堡坎！）
addTerracePlateau([
  [35, 62], [35, 182], [-50, 182], [-50, 62],
], Y_MID, { topColor: 0xC0D0B2, sideColor: 0xC4C0B8, rimColor: 0xE2DDD3 });
// 2026 贡嘎杯实拍标志：看台背后白瓷砖高挡墙 + 墙根深灰毛石堡坎（严格对齐 Tier 2B 东沿 z=63..180，零悬空！）
box(campus, 35.15, GROUND_Y + 0.87, 121.5, 0.45, 2.34, 117, 0x7A7E82);
box(campus, 35.18, GROUND_Y + 3.4, 121.5, 0.36, 2.94, 117, 0xEAE8E2);
registerGrass(box(campus, 34.3, Y_MID + 0.55, 121.5, 1.4, 1.0, 115, 0x5A7E56));

// Tier 2.5（Y = 6.20）：游泳池过渡台地（西沿收至 x=-130.5，彻底让开英才路南门坡道零啃食！）
addTerracePlateau([
  [-50, 136], [-50, 186], [-130.5, 186], [-130.5, 136],
], Y_POOL, { topColor: 0xBED0B1, sideColor: 0xA8A397, rimColor: 0xDAD4C7 });

// Tier 3（Y = 9.00，+8.45m）：西侧辅楼 + 4片室外篮球场完整承托 L 形台地 + 文凤居南坡托台（彻底根治篮球场与南坡悬空断层！）
addTerracePlateau([
  [-118, -123], [-88, -123], [-88, 63], [-50, 63], [-50, 136], [-234, 136], [-234, 94], [-204, 94], [-204, -114],
], Y_AUX, { topColor: 0xBCCEAF, sideColor: 0xA49E92, rimColor: 0xD8D2C5 });

// Tier 4（Y = 14.20，+13.65m）：依山最高生活台地（沁馨苑食堂、文凰/栖梧/文凤居、超市；轮廓严格承托全部 4 栋高台建筑四角零悬空！）
addTerracePlateau([
  [-118, -162], [-118, -114], [-204, -114], [-204, 54], [-176, 54], [-176, 94],
  [-258, 94], [-270, 56], [-270, -104], [-256, -128], [-234, -148],
], Y_LIFE, { topColor: 0xB6CAA9, sideColor: 0x8F8A80, rimColor: 0xD4CEC1 });

// 各级台地之间真实绿草斜坡护坎（遇全部石梯与斜坡车行道精准分段留口，严禁草皮穿模掩埋石阶或悬空！）
// 1) 书案路东侧（避开北坡道、三座石阶 z=-58/-22/+22 与南坡道）
addGrassSlope(-88, -106, -88, -63.5, Y_MID, Y_AUX, 5.8, 0x8AA678);
addGrassSlope(-88, -52.5, -88, -27.5, Y_MID, Y_AUX, 5.8, 0x8AA678);
addGrassSlope(-88, -16.5, -88, 16.5, Y_MID, Y_AUX, 5.8, 0x8AA678);
addGrassSlope(-88, 27.5, -88, 52.0, Y_MID, Y_AUX, 5.8, 0x8AA678);
// 2) 篮球场东侧下望体育馆文体路（紧贴新扩展 Tier 3 东缘 x=-50，落脚文体路西肩不压路！）
addGrassSlope(-50, 64.5, -50, 135.5, Y_MID, Y_AUX, 3.6, 0x87A375);
// 3) 沁馨苑南侧依山切坡草坡（run=8.8m 严密贴紧沁馨苑 14m 宽红砖长梯两侧实心护墙 x=-163.3..-148.7，零缝隙！）
addGrassSlope(-120, -114, -148.7, -114, Y_AUX, Y_LIFE, 8.8, 0x7E9C6D);
addGrassCorner(-201.6,-105.2,Y_LIFE,Y_AUX,-2.4,0,-2.4,-8.8);
addGrassCorner(-201.6,-105.2,Y_LIFE,Y_AUX,-2.4,-8.8,0,-8.8);
addGrassSlope(-163.3, -114, -201.6, -114, Y_AUX, Y_LIFE, 8.8, 0x7E9C6D);
// 4) 栖梧居与文凰居东侧依山草坡（精准避开三苑公寓新上坡道 z=37.2..46.8）+ 文凤居高台北沿/东沿补齐草坡消除光秃断崖！
addGrassSlope(-204, -105.2, -204, 34, Y_AUX, Y_LIFE, 2.4, 0x7E9C6D);
addGrassSlope(-204, 46.8, -204, 49.2, Y_AUX, Y_LIFE, 6.2, 0x7E9C6D);
addGrassCorner(-197.8,49.2,Y_LIFE,Y_AUX,-6.2,0,-6.2,4.8);
addGrassCorner(-197.8,49.2,Y_LIFE,Y_AUX,-6.2,4.8,0,4.8);
addGrassSlope(-197.8, 54, -176, 54, Y_AUX, Y_LIFE, 4.8, 0x7E9C6D);
addGrassSlope(-176, 54, -176, 94, Y_AUX, Y_LIFE, 5.2, 0x7E9C6D);
addGrassCorner(-176, 54, Y_AUX, Y_LIFE, 0, -4.8, 5.2, 0, 0x7E9C6D);
// 5) 文凤居南侧朝向新综合楼草坡（精准避开文凤居石梯 x=-210.6..-201.4，西段稳落扩展后的 Tier 3 托台零悬空！）
addGrassSlope(-176, 94, -201.4, 94, Y_AUX, Y_LIFE, 2.35, 0x829F71);
addGrassSlope(-210.6, 94, -234, 94, Y_AUX, Y_LIFE, 7.6, 0x829F71);
// 6) 新综合楼南侧 Tier 3 跌落护坡 + 游泳池南侧坡坎（彻底消灭西南角 8.45m 光秃秃垂直断崖！）
addGrassSlope(-142, 136, -232, 136, GROUND_Y, Y_AUX, 10.5, 0x8AA678);
addGrassSlope(-52, 186, -130.5, 186, GROUND_Y, Y_POOL, 7.5, 0x8FA97D);

// 温润米白石材校内立体主干道网（严守各台地边界，0 悬空 0 活埋！）
const roadMat = tagMat(MAT(0xE2DBD0, { roughness: 0.91 }), 'road');
const addRoad = (x, z, w, d, y = GROUND_Y) => {
  const mesh=box(campus,x,y-0.04,z,w,0.22,d,0,{mat:roadMat,cast:false});
  flatRoads.push({x,z,w,d,y,mesh});
};
addRoad(17.5,-81.5,9,51,Y_MID);
addRoad(21,-38,2,36,Y_MID);
addRoad(17.5,12.5,9,65,Y_MID);       // 跪象路东段（文昌前）
addRoad(-95,-25.7,10,177.4,Y_AUX);
addRoad(-94,-114.5,8,1,Y_AUX);
addRoad(-94,-119,8,8,Y_AUX);      // 书案路（Tier 3）
addRoad(-127, 58, 78, 10, Y_AUX);       // 跪象路南西段（Tier 3：x=-166..-88，绝不撞进文凤居高台！）
addRoad(-162,48,8,21,Y_AUX);      // 跪象路转三苑上坡道平顺引道（Tier 3）
addRoad(-166, -118.5, 96, 8.2, Y_LIFE); // 环溪路北高段（食堂门前：x=-214..-118, z=-122.6..-114.4，100% 稳落 Tier 4 零悬空零压梯！）
addRoad(-210, -13, 7.6, 144, Y_LIFE);
addRoad(-205.9,-100,3.7,30,Y_LIFE);
addRoad(-208,-85,7,3.6,Y_LIFE);   // 环溪路西高段（三苑宿舍区门前）
addRoad(-208.5, 42, 9.0, 9.5, Y_LIFE);    // 三苑上坡道顶部高台汇入段（x=-213..-204 零悬空无缝接环溪路西高段！）
addRoad(-23, -111.2, 90, 8.6, Y_MID);
addRoad(-89,-111.2,2,9,Y_AUX);   // 跪象路北环（Tier 2：x=-68..22, z=-115.5..-106.9，零悬空！）
addRoad(-41.5, 117, 9.5, 122, Y_MID);   // 文体路（体育馆西侧平台，紧贴篮球场护坡东脚不重叠）
addRoad(-136, 98, 9.5, 76, Y_AUX);       // 英才路（新综合楼与篮球场之间）

// 关键上坡斜坡道路（串联四级台地，全校 8 条 100% 露天顺坡、0 悬空 0 被台地活埋！）
addSlopedRoad(46, -111.2, Y_PLAZA, 22, -111.2, Y_MID, 9.0);     // 跪象路东北坡道（广场→文昌北）
addSlopedRoad(-68, -111.2, Y_MID, -88, -111.2, Y_AUX, 9.0);     // 跪象路转书案路北坡道（Tier 2→Tier 3 边界，零活埋！）
addSlopedRoad(-98, -118.5, Y_AUX, -118, -118.5, Y_LIFE, 8.2);   // 环溪路北段上坡进食堂（Tier 3→Tier 4 边界，零活埋！）
addSlopedRoad(-46, 58, Y_MID, -88, 58, Y_AUX, 9.5);         // 跪象路南段爬坡（体育馆北→书案路）
addSlopedRoad(-166, 42, Y_AUX, -204, 42, Y_LIFE, 9.0);      // 环溪路西南段上坡进三苑宿舍区（38m 舒缓露天长坡，彻底告别穿墙活埋！）
addSlopedRoad(54, 16, GROUND_Y, 22, 16, Y_MID, 9.2);        // 体育馆/文昌南侧上坡通道（位于看台北端 z=28 之外，绝不劈穿看台！）
addSlopedRoad(16, 202, GROUND_Y, 16, 182, Y_MID, 10.0);     // 体育馆南侧引道（文星路爬坡直抵体育馆南沿，零活埋！）
addSlopedRoad(-136, 198, GROUND_Y, -136, 136, Y_AUX, 9.5);  // 英才路南门坡道（避开泳池高台，零啃食！）

// 校内凤凰山（海拔 391.89m）+ 北麓/西麓连续起伏川中浅丘山脉网格（紧贴勤政楼/天象馆/沁馨苑/宿舍无缝起坡，零白缝零蛋糕山！）
const phoenixHill = new THREE.Group(); campus.add(phoenixHill);
function smoothStep01(t) { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); }
function getHillHeight(lx, lz) {
  // 紧贴校内北缘与西缘建筑的起坡边界（东北角后校门与学苑路东缘保持平整，绝不活埋路树与后校门！）
  const northEdge = lx >= 134 ? -120 : (lx >= 51 ? -102 : (lx >= -80 ? -119 : -150));
  const westEdge  = lz <= 94 ? -266 : (-266 + Math.min(54, (lz - 94) * 0.85));
  const dN = northEdge - lz; // >0 表示位于校北山坡区
  const dW = westEdge - lx;  // >0 表示位于校西山坡区
  // 东侧学苑路（x >= 152）与南侧文星路保持平整落回大地
  const eastFade = 1 - smoothStep01((lx - 126) / 26);
  const southFade = 1 - smoothStep01((lz - 165) / 55);
  const mN = smoothStep01(dN / 22) * eastFade;
  const mW = smoothStep01(dW / 24) * southFade;
  const hillMask = Math.max(mN, mW);
  if (hillMask <= 0.001) return -1.8;

  // 贴合对应台地起坡基准高度，彻底消除山体与台地间断层缝隙
  const baseRise = lx >= 22 ? Y_PLAZA : (lx >= -108 ? Y_MID : Y_LIFE);
  const gauss = (cx, cz, rx, rz, amp) => {
    const ux = (lx - cx) / rx, uz = (lz - cz) / rz;
    return amp * Math.exp(-(ux * ux + uz * uz) * 0.95);
  };
  let h = 0;
  // 凤凰山主峰（紧贴勤政楼正北后方，海拔相对高差 ~31m）与西肩岭（天象馆/文昌A北后方）
  h += gauss(56,  -154, 62, 40, 28.5);
  h += gauss(98,  -152, 46, 34, 17.5);
  h += gauss(-16, -158, 56, 38, 19.5);
  // 北麓绵延山脉（沁馨苑食堂与文凰居背后青翠山岭）
  h += gauss(-148, -206, 76, 46, 22.0);
  h += gauss(-242, -196, 68, 48, 24.5);
  // 西麓绵延丘陵（栖梧居、超市与文凤居西侧环抱青峦）
  h += gauss(-318, -76,  54, 78, 22.5);
  h += gauss(-320, 48,   56, 72, 21.0);
  h += gauss(-272, 134,  52, 44, 15.5);
  // 远景连绵川中浅丘重峦（柔和融进远雾天际线）
  h += gauss(10,   -285, 135, 68, 32.0);
  h += gauss(-210, -295, 145, 72, 34.0);
  h += gauss(-395, -140, 88, 125, 30.0);
  h += gauss(-385, 80,   88, 115, 26.0);
  // 川中丘陵自然起伏褶皱（避免机械几何感）
  const ridge = (Math.sin(lx * 0.032 + lz * 0.024) * 1.8 + Math.cos(lx * 0.055 - lz * 0.042) * 1.15) * hillMask;
  const skirt = baseRise * Math.pow(hillMask, 0.72);
  return Math.max(-1.6, skirt + (h + ridge) * hillMask);
}
{
  const hillGeo = new THREE.PlaneGeometry(880, 720, IS_MOBILE ? 96 : 128, IS_MOBILE ? 78 : 104);
  hillGeo.rotateX(-Math.PI / 2);
  hillGeo.translate(-95, 0, -68);
  const pos = hillGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cFoot = new THREE.Color(0x95B082), cMid = new THREE.Color(0x739362), cPeak = new THREE.Color(0x55784B), tmpC = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = getHillHeight(x, z);
    pos.setY(i, y);
    const k = clamp01((y - 2) / 28);
    if (k < 0.5) tmpC.lerpColors(cFoot, cMid, k * 2);
    else tmpC.lerpColors(cMid, cPeak, (k - 0.5) * 2);
    const n = (Math.sin(x * 0.09) * Math.cos(z * 0.09)) * 0.04;
    cols[i * 3] = clamp01(tmpC.r + n); cols[i * 3 + 1] = clamp01(tmpC.g + n); cols[i * 3 + 2] = clamp01(tmpC.b + n);
  }
  hillGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  hillGeo.computeVertexNormals();
  const hillSumMat = tagMat(MAT(0xFFFFFF, { vertexColors: true, roughness: 0.96 }), 'hill');
  const hillMesh = new THREE.Mesh(hillGeo, hillSumMat);
  hillMesh.receiveShadow = true; hillMesh.castShadow = false;
  phoenixHill.add(hillMesh);
  hillMeshes.push({ mesh: hillMesh, summerMat: hillSumMat, tier: 1 });
}

// 凤凰山主峰 + 西肩岭 + 北麓/西麓绵延山脉 1,050+ 棵苍翠林海与山脚林下灌木（0 新增纹理，自动避开八角亭、登山石阶与后校门，零穿模！）
const peakY = getHillHeight(54,-152);
// 按实际网格三角面求山坡高度，两端分别咬合勤政楼后坪与山顶亭台。
function hillSurface(x,z) {
  const g=hillMeshes[0].mesh.geometry, p=g.attributes.position;
  const {widthSegments:w,heightSegments:h}=g.parameters;
  const u=(x+535)*w/880,v=(z+428)*h/720;
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*(w+1)+i;
  return a+b<=1 ? p.getY(k)*(1-a-b)+p.getY(k+1)*a+p.getY(k+w+1)*b
    : p.getY(k+w+2)*(a+b-1)+p.getY(k+1)*(1-b)+p.getY(k+w+1)*(1-a);
}
for (let i=0;i<=22;i++) {
  const x=54+Math.sin(i*Math.PI/11)*2.5,z=-104-i*2;
  const y=Math.max(Y_PLAZA, ...[-1.5,0,1.5].map(dx=>hillSurface(x+dx,z)+0.16));
  hillPathPts.push([x,z,i===22 ? peakY+0.44 : Math.min(peakY+0.44,y)]);
}
let hillTreeCount = 0;
let hillShrubCount = 0;
{
  const hillTrees = [];
  const hillShrubs = [];
  const zones = [
    // [xMin, xMax, zMin, zMax, count]
    [-66, 134, -228, -104, 460],  // 凤凰山主峰与西肩岭（勤政楼/天象馆/文昌A正后方连绵密林）
    [-276, -62, -245, -150, 290], // 北麓山脉（沁馨苑与文凰居背后苍翠山岭）
    [-368, -264, -172, 148, 300], // 西麓连绵丘陵（栖梧/文凤居与新综合楼西侧青峦）
  ];
  zones.forEach(([x0, x1, z0, z1, cnt]) => {
    for (let i = 0; i < cnt; i++) {
      const tx = x0 + rnd() * (x1 - x0), tz = z0 + rnd() * (z1 - z0);
      if (tx > 124 && tz > -126) continue; // 避开东北角后校门通道与学苑路东缘
      if (tx > 26 && tx < 134 && tz > -106) continue; // 避开勤政楼与天象馆北墙贴近区
      if (Math.hypot(tx - 54, tz - (-152)) < 7.6) continue; // 给山顶八角亭留出平台
      if (hillPathPts.some(([px, pz]) => Math.hypot(tx - px, tz - pz) < 3.6)) continue; // 避开林间登山石阶小径
      const ty = getHillHeight(tx, tz);
      if (ty < 2.8) continue;
      if(!plantAllowed(tx,tz,0.65)) continue;
      hillTrees.push({ tx, tz, ty, sc: 0.94 + rnd() * 0.94, ever: (i % 5 !== 0), pine: (i % 3 === 0), rot: rnd() * Math.PI * 2 });
    }
  });
  // 山脚林下灌木层（填补凤凰山坡脚与北/西麓过渡空白，让建筑背后绿意饱满！）
  const footZones = [
    [-62, 124, -142, -104, 90],
    [-264, -64, -176, -150, 45],
    [-294, -264, -148, 128, 45],
  ];
  footZones.forEach(([x0, x1, z0, z1, cnt]) => {
    for (let i = 0; i < cnt; i++) {
      const sx = x0 + rnd() * (x1 - x0), sz = z0 + rnd() * (z1 - z0);
      if (sx > 122 && sz > -124) continue;
      if (sx > 28 && sx < 132 && sz > -104) continue;
      if (hillPathPts.some(([px, pz]) => Math.hypot(sx - px, sz - pz) < 3.4)) continue;
      const sy = getHillHeight(sx, sz);
      if (sy < 2.4 || sy > 17.5) continue;
      if(!plantAllowed(sx,sz,0.65)) continue;
      hillShrubs.push({ sx, sz, sy, sc: 1.25 + rnd() * 0.95, rot: rnd() * Math.PI * 2 });
    }
  });
  // 路口净空移走的树木回植北坡林带，株距至少四米。
  for(let tx=-54;tx<120 && hillTrees.length<981;tx+=5) {
    for(let tz=-199;tz<-160 && hillTrees.length<981;tz+=5) {
      if(hillTrees.some(t=>Math.hypot(t.tx-tx,t.tz-tz)<4) || !plantAllowed(tx,tz,0.65)) continue;
      hillTrees.push({tx,tz,ty:getHillHeight(tx,tz),sc:1.18,ever:true,pine:false,rot:tx});
    }
  }
  for(let sx=-66;sx<=0 && hillShrubs.length<59;sx+=3.5) {
    const sz=-134, sy=getHillHeight(sx,sz);
    if(sy>2.5 && sy<18 && plantAllowed(sx,sz,0.65)) hillShrubs.push({sx,sz,sy,sc:1.4,rot:sx});
  }
  hillTreeCount = hillTrees.length;
  hillShrubCount = hillShrubs.length;

  const dm = new THREE.Object3D();
  const trunkIM = new THREE.InstancedMesh(getUnitCylGeo(6), MAT(0x69513E, { roughness: 0.92 }), Math.max(1, hillTrees.length));
  const everCount = hillTrees.filter((t) => t.ever).length;
  const decCount = hillTrees.length - everCount;
  // 明润层次树冠材质 + 柔亮微调 instanceColor（四季切换清透鲜亮、告别深色相乘发黑！）
  const everIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x5E8558, leafMatOpts), 'foliage'), Math.max(1, everCount));
  const everSubIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x6D9464, leafMatOpts), 'foliage'), Math.max(1, everCount));
  const decIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x7AA06B, leafMatOpts), 'foliage'), Math.max(1, decCount));
  const snowIM = new THREE.InstancedMesh(snowCapGeo, snowSoftMat, Math.max(1, everCount));
  const hillBushIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x668E5E, leafMatOpts), 'foliage'), Math.max(1, hillShrubs.length));
  const hillBushSnowIM = new THREE.InstancedMesh(snowCapGeo, snowSoftMat, Math.max(1, hillShrubs.length));
  const cPal = [
    new THREE.Color(0xFFFFFF), new THREE.Color(0xEDF5E8), new THREE.Color(0xE1ECE0),
    new THREE.Color(0xD5E5D2), new THREE.Color(0xF5F8EC),
  ];
  let ei = 0, di = 0;
  hillTrees.forEach((t, idx) => {
    const th = (2.1 + (idx % 3) * 0.48) * t.sc, cr = (2.75 + (idx % 4) * 0.38) * t.sc;
    dm.position.set(t.tx, t.ty + th * 0.40 - 0.55, t.tz); dm.rotation.set(0, t.rot, 0); dm.scale.set(0.24 * t.sc, th + 0.4, 0.24 * t.sc); dm.updateMatrix();
    trunkIM.setMatrixAt(idx, dm.matrix);
    dm.position.set(t.tx, t.ty + th * 0.78 + cr * 0.42 - 0.45, t.tz);
    dm.rotation.set((idx % 5) * 0.12, t.rot, ((idx * 3) % 5) * 0.08);
    dm.scale.set(cr, cr * (t.pine ? 1.15 : 0.84), cr); dm.updateMatrix();
    if (t.ever) {
      everIM.setMatrixAt(ei, dm.matrix); everIM.setColorAt(ei, cPal[idx % cPal.length]);
      // 侧偏副冠簇让山林彼此搭接成郁郁葱葱林海
      const ang = t.rot + 1.2;
      dm.position.set(t.tx + Math.cos(ang) * cr * 0.44, t.ty + th * 0.68 + cr * 0.28 - 0.45, t.tz + Math.sin(ang) * cr * 0.44);
      dm.rotation.set(0.15, t.rot + 0.9, 0.1);
      dm.scale.set(cr * 0.72, cr * 0.62, cr * 0.72); dm.updateMatrix();
      everSubIM.setMatrixAt(ei, dm.matrix); everSubIM.setColorAt(ei, cPal[(idx + 1) % cPal.length]);
      dm.position.set(t.tx, t.ty + th * 0.78 + cr * 0.78 - 0.45, t.tz); dm.rotation.set(0, t.rot, 0);
      dm.scale.set(cr * 0.96, cr * 0.46, cr * 0.96); dm.updateMatrix();
      snowIM.setMatrixAt(ei, dm.matrix);
      ei++;
    } else {
      decIM.setMatrixAt(di, dm.matrix); decIM.setColorAt(di, cPal[(idx + 2) % cPal.length]);
      di++;
    }
  });
  hillShrubs.forEach((b, idx) => {
    dm.position.set(b.sx, b.sy + b.sc * 0.22 - 0.25, b.sz); dm.rotation.set(0, b.rot, 0);
    dm.scale.set(b.sc * 1.35, b.sc * 0.68, b.sc * 1.35); dm.updateMatrix();
    hillBushIM.setMatrixAt(idx, dm.matrix); hillBushIM.setColorAt(idx, cPal[idx % cPal.length]);
    dm.position.set(b.sx, b.sy + b.sc * 0.56 - 0.25, b.sz); dm.rotation.set(0, b.rot, 0);
    dm.scale.set(b.sc * 1.15, b.sc * 0.34, b.sc * 1.15); dm.updateMatrix();
    hillBushSnowIM.setMatrixAt(idx, dm.matrix);
  });
  [trunkIM, everIM, everSubIM, decIM, snowIM, hillBushIM, hillBushSnowIM].forEach((im) => {
    im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.castShadow = false; phoenixHill.add(im);
  });
  [everIM, everSubIM, decIM, hillBushIM].forEach((im) => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  registerFoliage(everIM, true);
  registerFoliage(everSubIM, true);
  registerFoliage(decIM, false);
  registerFoliage(hillBushIM, true);
  snowIM.visible = false; snowMeshes.push(snowIM);
  snowSupports.set(snowIM,everIM);
  hillBushSnowIM.visible = false; snowMeshes.push(hillBushSnowIM);
  snowSupports.set(hillBushSnowIM,hillBushIM);
}
// 凤凰山顶优雅八角亭（精准稳坐连续凤凰山主峰峰顶 + 林间登山石阶！）

const hilltop = new THREE.Group(); hilltop.position.set(54, peakY - 0.3, -152); phoenixHill.add(hilltop);
cyl(hilltop, 0, -0.45, 0, 4.4, 5.2, 1.5, 0xC6BFB2, { seg: 8 });
cyl(hilltop, 0, 0.38, 0, 3.6, 4.0, 0.72, 0xDBD5C9, { seg: 8 });
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  cyl(hilltop, Math.cos(a) * 2.6, 2.0, Math.sin(a) * 2.6, 0.12, 0.13, 3.2, 0x8C4339, { seg: 6 });
}
const topRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.1, 8), MAT(0x5E6268, { roughness: 0.82 }));
topRoof.position.y = 4.6; topRoof.castShadow = true; hilltop.add(topRoof);
addSnowMesh(hilltop, new THREE.ConeGeometry(4.32, 2.15, 8), 0, 4.78, 0);
// 勤政楼后坡通往凤凰山顶的实心砌筑林间石阶小径（深扎山坡底座，严禁薄板悬空挂树梢！）
const hillTreads=[];
for(let i=1;i<hillPathPts.length;i++) {
  const [x,z,y]=hillPathPts[i-1], [ex,ez,ey]=hillPathPts[i];
  const n=Math.max(4,Math.ceil(Math.abs(ey-y)/0.18));
  for(let j=0;j<n;j++) {
    const t=(j+0.5)/n,py=y+(ey-y)*(j+1)/n+0.065;
    const low=Math.min(y,ey)-2.3;
    const m=box(phoenixHill,x+(ex-x)*t,(py+low)/2,z+(ez-z)*t,2.85,py-low,2/n+0.012,0xCBC5B8,{cast:false});
    hillTreads.push(m);
  }
}

// 学苑路东侧路外平地低矮街区剪影（移除旧版穿模进连绵凤凰山坡的半透明方块，保持凤凰山葱翠纯净）
const ghostWall = MAT(0xE2DCD0, { transparent: true, opacity: 0.44, roughness: 0.94 });
const ghostRoof = MAT(0xB89382, { transparent: true, opacity: 0.42, roughness: 0.92 });
for (let vz = -120; vz <= 140; vz += 36) {
  if (vz === -48 || vz === -12) continue; // 让出学苑路正门对面给「零食有鸣」旗舰店与大型双层「蓬溪综合医院」
  box(campus, 218, GROUND_Y + 8, vz, 24, 16, 13, 0, { mat: ghostWall, cast: false });
  box(campus, 218, GROUND_Y + 16.4, vz, 24.4, 0.8, 13.4, 0, { mat: ghostRoof, cast: false });
}

// 东侧学苑路 + 南侧文星路（西侧人行道在正门斜坡引道 z=-82..-14 处精准断开，绝不横切斜坡！）
const asphaltMat = tagMat(MAT(0x74777C, { roughness: 0.92 }), 'asphalt');
box(campus, 178, 0.30, 15, 24, 0.60, 620, 0, { mat: asphaltMat, cast: false });
box(campus, 164, 0.36, 155, 5, 0.6, 340, 0xDFD9CE, { cast: false });   // 西人行道南段（z=-15..325）
box(campus, 164, 0.36, -188, 5, 0.6, 214, 0xDFD9CE, { cast: false });  // 西人行道北段（z=-295..-81）
box(campus, 192, 0.36, 15, 5, 0.6, 620, 0xDFD9CE, { cast: false });
for (let z = -250; z <= 270; z += 18) box(campus, 178, 0.62, z, 0.35, 0.04, 7.5, 0xF2EFE6, { cast: false });
box(campus, -20, 0.30, 214, 620, 0.60, 24, 0, { mat: asphaltMat, cast: false });
for (let x = -270; x <= 250; x += 20) box(campus, x, 0.62, 214, 8, 0.04, 0.35, 0xF2EFE6, { cast: false });
for (let z = -172; z <= 188; z += 11.5) {
  if (z > -84 && z < -14) continue; // 避开正门前坪菱形斜坡与门房入口
  if (z > -120 && z < -102) continue; // 避开东北角后校门通道
  tree(campus, 161.2, z, { whitewash: true, h: 2.55, r: 2.35 });
  if (!(z > -72 && z < 18)) tree(campus, 193.5, z, { whitewash: true, h: 2.55, r: 2.45 });
}

/* ============================================================================
   4. 正门（学苑路289号）、温润红石碑、弧形百叶门房 & 校前广场（Tier 1: Y_PLAZA = 2.35）
   ============================================================================ */
const gateGroup = new THREE.Group(); campus.add(gateGroup);

const plazaFloor = new THREE.Mesh(
  new THREE.BoxGeometry(132, 0.14, 58),
  tagMat(new THREE.MeshStandardMaterial({ map: makePlazaTex(), roughness: 0.88 }), 'plaza')
);
plazaFloor.position.set(90, Y_PLAZA + 0.05, -49); plazaFloor.receiveShadow = true; gateGroup.add(plazaFloor);
box(gateGroup, 90, Y_PLAZA + 0.125, -38.5, 130, 0.03, 1.35, 0xDAC9A8, { cast: false });
box(gateGroup, 90, Y_PLAZA + 0.125, -44.2, 130, 0.03, 1.35, 0xDAC9A8, { cast: false });

// 校门外学苑路前坪斜坡引道（从学苑路 0.55 平顺爬升至校门广场 2.35，配精确贴坡楔形底座，零穿模横条！）
const gateForecourt = new THREE.Mesh(
  new THREE.BoxGeometry(Math.hypot(11,1.8), 0.18, 62),
  new THREE.MeshStandardMaterial({ map: makeGateDiamondTex(), roughness: 0.92 })
);
const entry=registerGrade(169,-49,GROUND_Y,158,-49,Y_PLAZA,31,'gate');
entry.surface=gateForecourt;
gateForecourt.position.set(163.5, (GROUND_Y + Y_PLAZA) / 2 - 0.02, -49);
gateForecourt.rotation.z = -Math.atan2(Y_PLAZA - GROUND_Y, 11);
gateForecourt.receiveShadow = true; gateGroup.add(gateForecourt);
{
  const ws = new THREE.Shape();
  ws.moveTo(157.96,-0.25); ws.lineTo(169,-0.25); ws.lineTo(169,GROUND_Y-0.06); ws.lineTo(157.96,Y_PLAZA-0.06); ws.closePath();
  const wg = new THREE.ExtrudeGeometry(ws, { depth: 62, bevelEnabled: false });
  wg.translate(0, 0, -31);
  const wm = new THREE.Mesh(wg, MAT(0x9C9890, { roughness: 0.92 }));
  entry.base=wm; wm.position.set(0, 0, -49); wm.receiveShadow = true; gateGroup.add(wm);
}
for (let pz = -76; pz <= -20; pz += 4.2) {
  if (pz > -59 && pz < -43) continue;
  stoneBall(gateGroup, 167.2, pz, getWalkGroundY(167.2,pz)+0.07);
}
// 斑马线、停止线、双向红绿灯与电子眼摄像头由 js/snack-shop.js 全宽精建

function buildGoldFence(x0, z0, x1, z1, segs = 12, baseY = GROUND_Y) {
  const dx = (x1 - x0) / segs, dz = (z1 - z0) / segs;
  const len = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
  box(gateGroup, (x0 + x1) / 2, baseY + 0.42, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.84, 0.5, 0xD8D2C6, { ry });
  for (let i = 0; i <= segs; i++) {
    const px = x0 + dx * i, pz = z0 + dz * i;
    box(gateGroup, px, baseY + 1.38, pz, 0.84, 2.75, 0.84, 0xB4AFA6);
    box(gateGroup, px, baseY + 2.8, pz, 1.04, 0.2, 1.04, 0xCCC6BC);
    sphere(gateGroup, px, baseY + 3.1, pz, 0.24, 0xC9A75A, { matOpts: { metalness: 0.55, roughness: 0.34 } });
    if (i < segs) {
      box(gateGroup, px + dx * 0.5, baseY + 2.35, pz + dz * 0.5, len - 0.8, 0.1, 0.1, 0x42454A, { ry });
      box(gateGroup, px + dx * 0.5, baseY + 1.18, pz + dz * 0.5, len - 0.8, 0.1, 0.1, 0x42454A, { ry });
      for (let b = 1; b <= 5; b++) box(gateGroup, px + dx * (b / 6), baseY + 1.75, pz + dz * (b / 6), 0.07, 1.85, 0.07, 0x42454A);
    }
  }
}
// 正门南侧台地过渡短墙（Tier 1 边缘 z=-20.7..-18.0）无缝顺接东侧操场围墙（GROUND_Y z=-17.6..174），消除高度跌落插地！
buildGoldFence(156, -20.6, 156, -18.0, 1, Y_PLAZA);
box(gateGroup, 156, (GROUND_Y + Y_PLAZA) * 0.5 + 1.2, -17.8, 0.96, Y_PLAZA - GROUND_Y + 2.6, 0.96, 0xB4AFA6);
buildGoldFence(156, -17.6, 156, 174, 16, GROUND_Y);
buildGoldFence(156, -104.5, 156, -74.5, 3, Y_PLAZA);
buildGoldFence(156, 174, 44, 174, 10, GROUND_Y);
buildGoldFence(44, -20.5, 79, -20.5, 4, Y_PLAZA);
buildGoldFence(113, -20.5, 154, -20.5, 4, Y_PLAZA);

// 校前广场（2.35）与下方田径场（0.55）之间的左右阶梯绿篱、校训牌与畅通 32m 宽石阶（严密咬合 z=-18.0 边缘 + 下方平坦步道直通操场！）
registerGrass(box(gateGroup, 61.5, Y_PLAZA + 0.48, -18.4, 35, 0.82, 2.2, 0x5E8258));
registerGrass(box(gateGroup, 133.5, Y_PLAZA + 0.48, -18.4, 41, 0.82, 2.2, 0x5E8258));
addSolidStairs(gateGroup, { x: 96, z: -18.0, baseY: GROUND_Y, width: 32, steps: 6, totalH: Y_PLAZA - GROUND_Y, depth: 4.8, dirX: 0, dirZ: 1, color: 0xDDD6C8 });
box(gateGroup, 96, GROUND_Y + 0.04, -5.2, 34, 0.08, 17.6, 0xE2DBD0, { cast: false }); // 石阶底至田径场北入口宽阔通道
for (const bx of [62, 128]) {
  box(gateGroup, bx - 2.4, Y_PLAZA + 1.9, -18.0, 0.14, 2.9, 0.14, 0xA8ACA8);
  box(gateGroup, bx + 2.4, Y_PLAZA + 1.9, -18.0, 0.14, 2.9, 0.14, 0xA8ACA8);
  const bd = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 2.4, 0.2),
    MAT(0xFFFFFF, { map: makeSignTex(['读活书 · 立大志', '成人才 · 会运用'], { bg: '#F7F3EA', fg: '#2C4F46', border: '#B8B2A6', font: 'bold 46px "Songti SC", serif', cw: 512, ch: 200 }) })
  );
  bd.position.set(bx, Y_PLAZA + 2.8, -18.0); bd.castShadow = true; gateGroup.add(bd);
}
for (const px of [52, 72, 120, 142]) tree(gateGroup, px, -14.8, { baseY: GROUND_Y, palm: true, h: 3.2 });
for (const bx of [48, 72, 120, 138]) bench(gateGroup, bx, -22.8, 0, Y_PLAZA + 0.05);

// 温润古砖红斜坡校名石碑「四川省蓬溪中学」（紧接正门北侧石柱至北段围墙，零重叠严丝合缝闭环！）
const monument = new THREE.Group(); monument.position.set(155.8, Y_PLAZA, -66.5); gateGroup.add(monument);
box(monument, 0, 0.34, 0, 3.5, 0.68, 16.0, 0xACA69C);
box(monument, 0, 0.72, 0, 3.0, 0.16, 15.2, 0x62855C);
const monoBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.6, 14.6), MAT(0xAE5545, { roughness: 0.72 }));
monoBody.position.set(0, 1.82, 0); monoBody.rotation.z = -0.20; monoBody.castShadow = true; monument.add(monoBody);
const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.82, 0); faceGroup.rotation.z = -0.20;
const np = new THREE.Mesh(
  new THREE.PlaneGeometry(13.6, 2.1),
  MAT(0xFFFFFF, { map: makeSignTex(['四川省蓬溪中学'], { bg: '#AE5545', fg: '#F0D58A', font: 'bold 114px "Songti SC", "STSong", serif', cw: 1400, ch: 230 }), roughness: 0.65 })
);
np.position.set(0.70, 0, 0); np.rotation.y = Math.PI / 2; faceGroup.add(np); monument.add(faceGroup);
signWashTargets.push({ mesh: np, mode: 'emissive', emissiveHex: 0xFFE2A8 });
box(monument, -1.55, 2.2, 0, 0.14, 3.6, 14.2, 0xA8C8D4, { matOpts: { transparent: true, opacity: 0.44, roughness: 0.16, metalness: 0.25 } });
for (const gz of [-5.8, -2.9, 0, 2.9, 5.8]) box(monument, -1.62, 2.2, gz, 0.28, 3.65, 0.12, 0xCFD5D8);
for (const tz of [-61, -66.5, -72]) tree(gateGroup, 151.6, tz, { baseY: Y_PLAZA, h: 2.2, r: 1.85, leaf: 0x9C474E });
tree(gateGroup, 151.0, -76.5, { baseY: Y_PLAZA, h: 2.9, r: 2.7, leaf: 0x527853 });

// 门房 + 琥珀黄「接待室」门框 + 三道递减弧形百叶风帆拱肋 + 严密人车分流门禁通道（紧扣南墙 z=-20.5 与北碑 z=-58.5！）
const guardHouse = new THREE.Group(); guardHouse.position.set(151.4, Y_PLAZA, -27.5); gateGroup.add(guardHouse);
replaceAtCloseRange('gate',box(guardHouse, 0, 1.85, 0, 9.2, 3.7, 13.6, 0xEFECE6, { edge: true }));
box(guardHouse, 0, 3.85, 0, 9.7, 0.34, 14.2, 0x7A7F84);
addSnowBox(guardHouse,0,4.073,0,9.64,.12,14.14);
// 朝学苑路（东侧）四组方格铝框大窗 + 琥珀黄「接待室」高框门楣
for (const wz of [-4.6, -1.8, 2.2, 5.0]) {
  box(guardHouse, 4.64, 2.1, wz, 0.08, 1.7, 2.0, 0x5E7786);
  box(guardHouse, -4.64, 2.1, wz, 0.08, 1.7, 2.0, 0x5E7786);
}
box(guardHouse, 4.66, 2.35, 0.25, 0.38, 4.7, 2.6, 0xB8873D);
box(guardHouse, 4.68, 1.45, 0.25, 0.42, 2.6, 1.5, 0xEFECE6);
box(guardHouse, 4.66, 4.95, 0.25, 0.44, 0.55, 2.9, 0xB8873D);
const num289 = new THREE.Mesh(
  new THREE.PlaneGeometry(0.95, 1.25),
  MAT(0xFFFFFF, { map: makeSignTex(['学苑路', '289'], { bg: '#456D96', fg: '#FAF8F4', font: 'bold 64px sans-serif', cw: 180, ch: 220 }) })
);
num289.position.set(4.68, 3.15, -6.1); num289.rotation.y = Math.PI / 2; guardHouse.add(num289);

// 三道由南向北（左到右）高度递减、优雅弧挑的银灰百叶风帆拱肋（1:1 实拍特征！）
{
  const start = guardHouse.children.length;
  [
    { z: 0.6, topY: 7.7, topZ: 4.0, w: 1.5 },
    { z: -2.0, topY: 6.7, topZ: 1.2, w: 1.4 },
    { z: -4.4, topY: 5.5, topZ: -1.6, w: 1.2 },
  ].forEach((rib) => {
    for (const dx of [-0.55, 0.55]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(3.2 + dx, 0.4, rib.z),
        new THREE.Vector3(2.9 + dx, rib.topY * 0.68, rib.z + (rib.topZ - rib.z) * 0.42),
        new THREE.Vector3(2.6 + dx, rib.topY, rib.topZ)
      );
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.14, 6, false), MAT(0xC2C6C8, { roughness: 0.48, metalness: 0.34 }));
      tube.castShadow = true; guardHouse.add(tube);
    }
    for (let s = 1; s <= 7; s++) {
      const t = s / 7.5;
      const py = (1 - t) * (1 - t) * 0.4 + 2 * (1 - t) * t * (rib.topY * 0.68) + t * t * rib.topY;
      const pz = (1 - t) * (1 - t) * rib.z + 2 * (1 - t) * t * (rib.z + (rib.topZ - rib.z) * 0.42) + t * t * rib.topZ;
      box(guardHouse, 2.9, py, pz, 1.15, 0.08, 0.24, 0x9CA2A6);
    }
  });

  replaceAtCloseRange('gate', ...guardHouse.children.slice(start));
}
// 门房北侧紧接轻盈平顶门岗雨棚（z = -34.3 ~ -41.5 行人刷脸通道，设 3 条不锈钢翼闸！）
box(guardHouse, 1.4, 3.45, -10.4, 6.0, 0.32, 7.2, 0xE6E1D6);
addSnowBox(guardHouse,1.4,3.66,-10.4,5.95,.12,7.14);
for (const px of [-1.2, 4.0]) cyl(guardHouse, px, 1.72, -13.8, 0.18, 0.20, 3.4, 0x7A7E82, { seg: 8 });
for (const gz of [-8.0, -9.8, -11.6, -13.2]) {
  box(guardHouse, 2.6, 0.56, gz, 1.35, 1.02, 0.24, 0xD2D6DA, { matOpts: { metalness: 0.55, roughness: 0.32 } });
  box(guardHouse, 3.15, 1.16, gz, 0.18, 0.26, 0.20, 0x2F3B46);
}

// 2025–2026 改造的南校门（Tier 3 英才路口，左右闭环铁艺围墙 + 敞开伸缩门通行，绝不再孤立横在路中！）
const southGate = new THREE.Group(); southGate.position.set(-136, Y_AUX, 132); gateGroup.add(southGate);
box(southGate, -6.2, 1.55, 0, 3.4, 3.1, 4.4, 0xEFECE6, { edge: true });
box(southGate, -6.2, 2.0, 2.24, 1.8, 1.1, 0.08, 0x5E7786);
box(southGate, 0, 3.28, 0, 16.0, 0.44, 4.8, 0xDDD6C8);
box(southGate, 6.8, 1.55, 0, 0.92, 3.1, 0.92, 0xC8BFA8);
// 伸缩门半收在西侧门房旁，留足 7.5m 宽人车畅通入口
box(southGate, -3.2, 0.82, 0, 2.6, 1.55, 0.36, 0xCFD2D6, { matOpts: { metalness: 0.45, roughness: 0.4 } });
box(southGate, 0.8, 0.04, 0, 10.6, 0.05, 0.18, 0x8F949A, { cast: false });
// 南校门东西两侧实景铁艺围墙自然收合
buildGoldFence(-198, 132, -143.8, 132, 6, Y_AUX);
buildGoldFence(-128.8, 132, -54, 132, 8, Y_AUX);

// 东北角后校门（稳落 Tier 1 东北缘 z=-110.5 平地，紧接北段围墙并外接学苑路小坡道，彻底告别被凤凰山活埋！）
const backGate = new THREE.Group(); backGate.position.set(155.4, Y_PLAZA, -110.5); gateGroup.add(backGate);
box(backGate, -1.6, 1.55, 4.8, 3.4, 3.1, 3.4, 0xEFECE6, { edge: true });
box(backGate, 0.14, 2.0, 4.8, 0.08, 1.2, 1.8, 0x5E7786);
box(backGate, 0, 1.55, -4.6, 1.1, 3.1, 1.1, 0xD2CCC0, { edge: true });
box(backGate, -0.4, 3.25, 0.2, 4.4, 0.36, 12.2, 0xDDD6C8);
box(backGate, 0, 0.82, 1.6, 0.36, 1.55, 3.2, 0xCFD2D6, { matOpts: { metalness: 0.45, roughness: 0.4 } });
addSlopedRoad(166, -110.5, GROUND_Y, 158, -110.5, Y_PLAZA, 8.2, 0xE2DBD0, 'back');

// 主车行出入口严密门禁（z = -41.5 至 -58.5：南北石门柱 + 门禁中岛车牌识别 + 严丝合缝双道闸 + 伸缩门轨道！）
for (const pz of [-41.6, -58.4]) {
  box(gateGroup, 155.4, Y_PLAZA + 1.55, pz, 1.35, 3.1, 1.35, 0xD2CCC0, { edge: true });
  box(gateGroup, 155.4, Y_PLAZA + 3.22, pz, 1.60, 0.24, 1.60, 0xE6E0D4);
  addSnowBox(gateGroup,155.4,Y_PLAZA+3.39,pz,1.56,.12,1.56);
}
// 中央安全岛 + 车牌识别立柱 + 伸缩门导轨
box(gateGroup, 154.6, Y_PLAZA + 0.14, -50.0, 5.2, 0.28, 1.35, 0xC8C2B6);
box(gateGroup, 155.6, Y_PLAZA + 0.88, -50.0, 0.44, 1.56, 0.50, 0x3A4552);
box(gateGroup, 155.85, Y_PLAZA + 1.24, -50.0, 0.08, 0.48, 0.38, 0x263B4D);
box(gateGroup, 154.8, Y_PLAZA + 0.04, -50.0, 0.18, 0.05, 16.6, 0x8F949A, { cast: false });
// 伸缩门收合端（紧扣北门柱内侧，结构清晰合理）
box(gateGroup, 154.8, Y_PLAZA + 0.85, -56.6, 0.42, 1.65, 2.8, 0xCFD3D8, { matOpts: { metalness: 0.58, roughness: 0.34 } });
const barrierArms = [];
// 进校/出校双道闸：机箱紧座中岛两侧，7.2m 警示直杆精准横跨整个双车道至南北门柱，绝不悬空留缺口！
[
  { bz: -49.3, dir: +1, len: 7.2 },
  { bz: -50.7, dir: -1, len: 7.2 },
].forEach(({ bz, dir, len }) => {
  box(gateGroup, 153.2, Y_PLAZA + 0.62, bz, 0.56, 1.24, 0.52, 0xCFA04E);
  const arm = new THREE.Group(); arm.position.set(153.2, Y_PLAZA + 1.02, bz);
  box(arm, 0, 0, dir * (len * 0.5), 0.11, 0.13, len, 0xF0EEE8);
  for (let s = 0.8; s < len - 0.3; s += 1.4) {
    box(arm, 0, 0, dir * s, 0.13, 0.15, 0.62, 0xC64238);
  }
  gateGroup.add(arm); barrierArms.push({ arm, dir });
});
for (let pz = -68; pz <= -26; pz += 4.2) stoneBall(gateGroup, 33.5, pz, Y_PLAZA + 0.10);
for (const [fx, fz] of [[36, -62], [36, -52], [36, -32], [36, -25], [142, -52], [142, -64]]) flowerPot(gateGroup, fx, fz, Y_PLAZA + 0.10);

// 广场东北角圆形造型绿篱花坛 + 高杆灯塔
cyl(gateGroup, 118, Y_PLAZA + 0.42, -63, 6.2, 6.6, 0.72, 0xDFD9CE, { seg: 28 });
cyl(gateGroup, 118, Y_PLAZA + 0.78, -63, 5.6, 5.6, 0.30, 0x62875C, { seg: 28 });
sphere(gateGroup, 118, Y_PLAZA + 1.48, -63, 2.5, 0x52784F, { sy: 0.52 });
sphere(gateGroup, 114.8, Y_PLAZA + 1.2, -61.5, 1.7, 0x668C5F, { sy: 0.48 });
sphere(gateGroup, 121.0, Y_PLAZA + 1.2, -64.2, 1.7, 0x668C5F, { sy: 0.48 });
highMastLamp(gateGroup, 125, -58, 17.0, Y_PLAZA);
highMastLamp(gateGroup, 44, -22, 17.0, Y_PLAZA);

// 高清动态飘扬五星红旗 & 蓬中校旗纹理生成器（全校广场与足球场主席台两处旗杆共用，仅 2 张轻量纹理！）
function makeFlagTex(kind = 'china') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 170;
  const ctx = c.getContext('2d');
  if (kind === 'china') {
    ctx.fillStyle = '#D22822'; ctx.fillRect(0, 0, 256, 170);
    const drawStar = (cx, cy, r, rot = -Math.PI / 2) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = rot + (i * Math.PI) / 5, rr = i % 2 === 0 ? r : r * 0.39;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fillStyle = '#FAD238'; ctx.fill();
    };
    drawStar(44, 44, 22);
    [[84, 20, -0.35], [100, 38, 0.15], [100, 62, 0.55], [84, 80, 1.0]].forEach(([sx, sy, rt]) => drawStar(sx, sy, 7.2, rt));
  } else {
    ctx.fillStyle = kind === 'blue' ? '#2F5C8F' : '#F4F1E8'; ctx.fillRect(0, 0, 256, 170);
    ctx.strokeStyle = kind === 'blue' ? '#E6CA7A' : '#244F45'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 236, 150);
    ctx.beginPath(); ctx.arc(128, 85, 34, 0, Math.PI * 2);
    ctx.fillStyle = kind === 'blue' ? '#244F45' : '#2F5C8F'; ctx.fill();
    ctx.fillStyle = '#F7F1E2'; ctx.font = 'bold 26px "Songti SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('蓬中', 128, 85);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const chinaFlagMat = MAT(0xFFFFFF, { map: makeFlagTex('china'), side: THREE.DoubleSide, roughness: 0.68 });
const blueFlagMat  = MAT(0xFFFFFF, { map: makeFlagTex('blue'),  side: THREE.DoubleSide, roughness: 0.72 });
const whiteFlagMat = MAT(0xFFFFFF, { map: makeFlagTex('white'), side: THREE.DoubleSide, roughness: 0.72 });
const flags = [];
function addAnimatedFlag(parent, x, y, z, w, h, mat, { dirX = -1, dirZ = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, 8, 2);
  // 将旗杆锚点移至 x = 0，使旗面沿局部 +X 展开，方便做真实行波飘动！
  geo.translate(w * 0.5, 0, 0);
  const fl = new THREE.Mesh(geo, mat);
  fl.position.set(x, y, z);
  fl.rotation.y = Math.atan2(-dirZ, dirX);
  parent.add(fl);
  const basePos = new Float32Array(geo.attributes.position.array);
  flags.push({ mesh: fl, geo, basePos, w, phase: flags.length * 1.3 });
  return fl;
}

// 校前广场三根日常旗杆（广场西端中轴，日常迎风飘扬五星红旗与校旗）
const flagGroup = new THREE.Group(); flagGroup.position.set(35.5, Y_PLAZA + 0.12, -41); gateGroup.add(flagGroup);
box(flagGroup, 0, 0.24, 0, 3.2, 0.48, 9.6, 0xDBD5C9, { edge: true });
box(flagGroup, 0, 0.52, 0, 2.4, 0.22, 8.6, 0xEAE4D8);
[[-2.8, 12.0, blueFlagMat], [0, 14.4, chinaFlagMat], [2.8, 12.0, whiteFlagMat]].forEach(([fz, fh, fm]) => {
  cyl(flagGroup, 0, fh / 2 + 0.52, fz, 0.06, 0.11, fh, 0xE6E8EA, { seg: 8, matOpts: { metalness: 0.62, roughness: 0.28 } });
  sphere(flagGroup, 0, fh + 0.62, fz, 0.16, 0xE2BA4E, { matOpts: { metalness: 0.65, roughness: 0.25 } });
  addAnimatedFlag(flagGroup, 0, fh - 0.30, fz, 2.5, 1.65, fm, { dirX: -1, dirZ: 0 });
});

// 精细轿车 / SUV（带前风挡、侧窗、前后车灯与轮毂）+ 规范白色地面泊车位线
function makeParkedCar(p, x, z, ry, col, baseY = Y_PLAZA + 0.12, isSuv = false) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = ry; p.add(g);
  const bh = isSuv ? 0.84 : 0.72, ch = isSuv ? 0.68 : 0.56, cl = isSuv ? 2.75 : 2.30;
  box(g, 0, 0.28 + bh * 0.5, 0, 4.35, bh, 1.84, col);
  box(g, isSuv ? -0.15 : -0.22, 0.28 + bh + ch * 0.46, 0, cl, ch, 1.62, col);
  box(g, isSuv ? -0.15 : -0.22, 0.28 + bh + ch * 0.46, 0, cl + 0.04, ch * 0.72, 1.56, 0x455868);
  box(g, 2.18, 0.58, 0.60, 0.06, 0.18, 0.34, 0xFFF2CC, { cast: false });
  box(g, 2.18, 0.58, -0.60, 0.06, 0.18, 0.34, 0xFFF2CC, { cast: false });
  box(g, -2.18, 0.60, 0.62, 0.06, 0.18, 0.34, 0xC83E36, { cast: false });
  box(g, -2.18, 0.60, -0.62, 0.06, 0.18, 0.34, 0xC83E36, { cast: false });
  for (const [wx, wz] of [[-1.32, 0.88], [1.32, 0.88], [-1.32, -0.88], [1.32, -0.88]]) {
    cyl(g, wx, 0.34, wz, 0.34, 0.34, 0.22, 0x2F3238, { rx: Math.PI / 2, seg: 10 });
    cyl(g, wx, 0.34, wz * 1.04, 0.17, 0.17, 0.16, 0xD2D6DA, { rx: Math.PI / 2, seg: 8, cast: false });
  }
  // 地面白色停车位框线
  box(g, 0, 0.02, 1.24, 4.9, 0.03, 0.10, 0xF5F3EC, { cast: false });
  box(g, 0, 0.02, -1.24, 4.9, 0.03, 0.10, 0xF5F3EC, { cast: false });
  box(g, -2.42, 0.02, 0, 0.10, 0.03, 2.58, 0xF5F3EC, { cast: false });
}
const carCols = [0xF0EEE8, 0x3A4048, 0x8F98A2, 0x2F3338, 0xDFD8CE, 0x4E647A, 0x9C443C, 0xC8CDD2];
// 校前广场规范泊车区 + 勤政楼前左右对称泊车位（留清正门主入口通道！）+ 勤政楼东翼教职工专属停车区！
[48, 56, 64, 72, 80, 88].forEach((px, i) => makeParkedCar(gateGroup, px, -26.2, Math.PI / 2, carCols[i % carCols.length], Y_PLAZA + 0.12, i % 3 === 1));
[50, 56, 62, 92, 98, 104].forEach((px, i) => makeParkedCar(gateGroup, px, -78.4, Math.PI / 2, carCols[(i + 2) % carCols.length], Y_PLAZA + 0.12, i % 2 === 0));
[-84, -89.5, -95, -100.5].forEach((pz, i) => makeParkedCar(gateGroup, 136.5, pz, Math.PI, carCols[(i + 4) % carCols.length], Y_PLAZA + 0.12, i % 2 === 1));

// 精致校园自行车 & 电瓶车 + 钢构弧顶非机动车棚（勤政楼西侧/天象馆旁、正门北内坪、文昌旁与高台宿舍区共 44 辆！）
{
  const wheelGeo = new THREE.TorusGeometry(0.32, 0.042, 6, 12);
  const eWheelGeo = new THREE.TorusGeometry(0.24, 0.075, 6, 12);
  const tireMat = MAT(0x2A2D32, { roughness: 0.85 });
  const metalMat = MAT(0xC6CCD2, { roughness: 0.35, metalness: 0.55 });
  const seatMat = MAT(0x303338, { roughness: 0.8 });
  const bikeCols = [0x2E628E, 0xC6483C, 0x3D8A66, 0xE6E4DC, 0xD89B3C, 0x4B525A];
  const ebikeCols = [0xF2EFE6, 0x76A8C8, 0x3C424A, 0xC8544E, 0x7AB098, 0xE6C66A];
  const makeBike = (parent, x, y, z, ry, col) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const w1 = new THREE.Mesh(wheelGeo, tireMat); w1.position.set(0, 0.34, 0.56); w1.rotation.y = Math.PI / 2; g.add(w1);
    const w2 = new THREE.Mesh(wheelGeo, tireMat); w2.position.set(0, 0.34, -0.56); w2.rotation.y = Math.PI / 2; g.add(w2);
    box(g, 0, 0.64, 0, 0.06, 0.06, 1.05, col, { cast: false });
    box(g, 0, 0.56, 0.44, 0.06, 0.66, 0.06, col, { rx: -0.22, cast: false });
    box(g, 0, 0.54, -0.28, 0.06, 0.58, 0.06, col, { rx: 0.30, cast: false });
    box(g, 0, 0.96, 0.48, 0.54, 0.045, 0.05, 0, { mat: metalMat, cast: false });
    box(g, 0, 0.86, -0.20, 0.16, 0.07, 0.26, 0, { mat: seatMat, cast: false });
    box(g, 0, 0.78, 0.64, 0.28, 0.20, 0.22, 0x4E5258, { cast: false });
  };
  const makeEbike = (parent, x, y, z, ry, col) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const w1 = new THREE.Mesh(eWheelGeo, tireMat); w1.position.set(0, 0.28, 0.56); w1.rotation.y = Math.PI / 2; g.add(w1);
    const w2 = new THREE.Mesh(eWheelGeo, tireMat); w2.position.set(0, 0.28, -0.56); w2.rotation.y = Math.PI / 2; g.add(w2);
    box(g, 0, 0.36, 0.02, 0.36, 0.14, 0.86, 0x3A3E44, { cast: false });
    box(g, 0, 0.68, 0.50, 0.38, 0.68, 0.26, col, { rx: -0.18, cast: false });
    box(g, 0, 0.68, -0.26, 0.36, 0.34, 0.68, col, { cast: false });
    box(g, 0, 0.90, -0.20, 0.34, 0.11, 0.58, 0, { mat: seatMat, cast: false });
    box(g, 0, 1.06, 0.50, 0.62, 0.06, 0.08, 0x383C42, { cast: false });
    box(g, 0, 0.96, 0.64, 0.16, 0.12, 0.06, 0xFFF2CC, { cast: false });
    box(g, 0, 0.96, -0.68, 0.36, 0.30, 0.34, col, { cast: false }); // 后尾箱
  };
  const addBikeShed = (cx, y, cz, w, d, rotY = 0) => {
    const sg = new THREE.Group(); sg.position.set(cx, y, cz); sg.rotation.y = rotY; campus.add(sg);
    box(sg, 0, 0.02, 0, w, 0.04, d, 0xDDD8CE, { cast: false });
    box(sg, 0, 0.045, d * 0.48, w, 0.03, 0.12, 0xF5F3EC, { cast: false });
    box(sg, 0, 0.045, -d * 0.48, w, 0.03, 0.12, 0xF5F3EC, { cast: false });
    const postMat = MAT(0x4E5864, { roughness: 0.45, metalness: 0.4 });
    const roofMat = MAT(0x527EA2, { transparent: true, opacity: 0.66, roughness: 0.25, metalness: 0.18 });
    for (const px of [-w * 0.46, 0, w * 0.46]) cyl(sg, px, 1.35, -d * 0.38, 0.06, 0.07, 2.7, 0, { mat: postMat, seg: 6 });
    box(sg, 0, 2.75, 0, w + 0.6, 0.10, d + 0.8, 0, { mat: roofMat, rx: 0.14, cast: false });
  };
  // 1) 勤政楼西侧 / 天象馆东侧非机动车棚（10 辆电瓶车 + 6 辆自行车）
  addBikeShed(49.5, Y_PLAZA + 0.08, -94.0, 14.5, 4.2, Math.PI / 2);
  for (let i = 0; i < 10; i++) makeEbike(campus, 49.5, Y_PLAZA + 0.10, -87.5 - i * 1.15, Math.PI / 2, ebikeCols[i % ebikeCols.length]);
  for (let i = 0; i < 6; i++)  makeBike(campus, 45.8, Y_PLAZA + 0.10, -88.2 - i * 1.10, Math.PI / 2, bikeCols[i % bikeCols.length]);
  // 2) 正门门房北侧内坪教职工非机动车棚（8 辆电瓶车 + 6 辆自行车）
  addBikeShed(135.5, Y_PLAZA + 0.08, -68.0, 15.0, 4.0, 0);
  for (let i = 0; i < 8; i++) makeEbike(campus, 129.0 + i * 1.10, Y_PLAZA + 0.10, -68.0, 0, ebikeCols[(i + 2) % ebikeCols.length]);
  for (let i = 0; i < 6; i++) makeBike(campus, 138.2 + i * 0.95, Y_PLAZA + 0.10, -68.0, 0, bikeCols[(i + 1) % bikeCols.length]);
  // 3) 文昌大楼北侧 & 书案路边自行车停放区（8 辆自行车）
  for (let i = 0; i < 4; i++) makeBike(campus, 11.5, Y_MID + 0.06, -98.5 - i * 1.1, Math.PI / 2, bikeCols[(i + 3) % bikeCols.length]);
  for (let i = 0; i < 4; i++) makeBike(campus, -99.8, Y_AUX + 0.06, -32.0 - i * 1.1, Math.PI / 2, bikeCols[i % bikeCols.length]);
  // 4) 沁馨苑/宿舍区高台路边电瓶车停放棚（6 辆电瓶车）
  addBikeShed(-196.0, Y_LIFE + 0.06, -124.5, 8.6, 3.8, 0);
  for (let i = 0; i < 6; i++) makeEbike(campus, -199.2 + i * 1.25, Y_LIFE + 0.08, -124.5, 0, ebikeCols[(i + 1) % ebikeCols.length]);
}

registerClickable(gateGroup, {
  title: '正门 · 校前广场（德才广场）',
  filter: F.gate,
  note: '学苑路 289 号正门与校前广场（德才广场），月假回家专车在此停靠。',
  pinName: '正门 · 校前广场', pinPos: [108, Y_PLAZA + 12, -46], pinColor: '#A85243', priority: 10, tier: 1,
});

/* ============================================================================
   5. 勤政楼（行政办公楼/校史馆）+ 校外活动中心 + 凤凰苑灰石景墙 + 坡脚测地线天象馆
   ============================================================================ */
const adminGroup = new THREE.Group(); campus.add(adminGroup);
const adminMat = makeFacadeMat({ floors: 5, cols: 16, wall: '#F0EDE7', win: '#6D8898', stripe: '#A85848', stripeH: 0.30, kind: 'teaching', ac: false });
const adminArcMat = makeFacadeMat({ floors: 5, cols: 8, wall: '#F0EDE7', win: '#6D8898', stripe: '#A85848', stripeH: 0.30, kind: 'teaching', ac: false });
const adminEndMat = makeFacadeMat({ floors: 5, cols: 3, wall: '#ECEAE4', win: '#6D8898', stripe: '#A85848', stripeH: 0.24, kind: 'teaching', ac: false });

const adminMain = new THREE.Mesh(new THREE.BoxGeometry(66, 17.2, 13.5), [adminEndMat, adminEndMat, MAT(0xDDD6C8), MAT(0xDDD6C8), adminMat, adminMat]);
adminMain.position.set(78, Y_PLAZA + 8.6, -88); adminMain.castShadow = true; adminMain.receiveShadow = true;
adminGroup.add(adminMain);
replaceAtCloseRange('admin',adminMain);
box(adminGroup, 78, Y_PLAZA + 17.55, -88, 66.5, 0.72, 13.9, 0xEAE4D8);
addSnowBox(adminGroup, 78, Y_PLAZA + 18.06, -88, 66.2, 0.30, 13.6);
addContactShadow(adminGroup, 78, -88, 66, 13.5, Y_PLAZA + 0.06);
box(adminGroup, 83, Y_PLAZA + 8.8, -81.1, 4.4, 17.6, 1.4, 0x546E7D, { matOpts: { roughness: 0.25, metalness: 0.28 } });
for (let my = 3.2; my <= 16.0; my += 3.2) box(adminGroup, 83, Y_PLAZA + my, -80.35, 4.5, 0.24, 0.14, 0xEAE6DE);

// 勤政楼正门花岗岩入口门廊雨棚与双柱（与主入口玻璃大门严密咬合，大气庄重！）
box(adminGroup, 76, Y_PLAZA + 3.85, -79.4, 8.8, 0.42, 3.8, 0xEAE4D8, { edge: true });
addSnowBox(adminGroup,76,Y_PLAZA+4.11,-79.4,8.77,.12,3.76);
for (const px of [72.2, 79.8]) cyl(adminGroup, px, Y_PLAZA + 1.92, -77.9, 0.24, 0.26, 3.7, 0xEFECE6, { seg: 10 });
box(adminGroup, 76, Y_PLAZA + 0.10, -79.4, 8.2, 0.20, 3.6, 0xDDD6C8, { cast: false });

const roofBanner = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 2.7),
  new THREE.MeshBasicMaterial({
    map: makeSignTex(['建中华名校  育民族英才'], { fg: '#B84A3A', transparent: true, font: 'bold 78px "Songti SC", "STSong", serif', cw: 1280, ch: 120 }),
    transparent: true, side: THREE.DoubleSide,
  })
);
roofBanner.position.set(76, Y_PLAZA + 19.2, -80.8); adminGroup.add(roofBanner);
signWashTargets.push({ mesh: roofBanner, mode: 'wash', w: 35, h: 3.6, backOffset: [0, 0, -0.18], nightBoost: 0.55 });

// 勤政楼东翼与主楼东端无缝咬合（消除拼缝错位！）
const eastWing = new THREE.Group(); eastWing.position.set(119.5, Y_PLAZA, -86.6); eastWing.rotation.y = -0.22; adminGroup.add(eastWing);
box(eastWing, -3, 8.8, 0, 14, 17.6, 14.5, 0xEEECE6, { edge: true });
cyl(eastWing, 4.0, 8.8, 0, 7.25, 7.25, 17.6, 0xEEECE6, { seg: 20 });
addSnowBox(eastWing, -3, 17.73, 0, 14.2, 0.28, 14.7);
for (let fl = 0; fl < 5; fl++) {
  for (let wi = 0; wi < 4; wi++) {
    const wa = -0.5 + wi * 0.34;
    box(eastWing, 4.0 + Math.cos(wa) * 7.28, 2.2 + fl * 3.35, Math.sin(wa) * 7.28, 0.16, 1.85, 1.9, 0x6A8494, { ry: -wa });
  }
}
const mPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(13.6, 16.4),
  MAT(0xFFFFFF, { map: makeSignTex(['仁 爱', '自 主', '创 新'], { bg: '#EEECE6', fg: '#BA9648', font: 'bold 82px "Songti SC", "STSong", serif', cw: 512, ch: 640, dots: true, badge: true }) })
);
mPlane.position.set(-2.5, 8.8, 7.34);
eastWing.add(mPlane);

const wallGroup = new THREE.Group(); adminGroup.add(wallGroup);
[
  { x: 96, z: -74.5, w: 9.2, h: 3.1, title: '凤 凰 苑' },
  { x: 82, z: -74.5, w: 8.6, h: 2.7, title: null },
  { x: 68, z: -74.5, w: 8.4, h: 2.4, title: null },
  { x: 54, z: -74.5, w: 8.0, h: 2.1, title: null },
].forEach((cw) => {
  box(wallGroup, cw.x, Y_PLAZA + cw.h / 2, cw.z, cw.w, cw.h, 0.72, 0xCCC9C2, { edge: true });
  addSnowBox(wallGroup,cw.x,Y_PLAZA+cw.h+.09,cw.z,cw.w,.20,.72);
  box(wallGroup, cw.x, Y_PLAZA + 0.32, cw.z + 1.4, cw.w + 1.2, 0.64, 2.2, 0xB8B4AC);
  box(wallGroup, cw.x, Y_PLAZA + 0.72, cw.z + 1.4, cw.w + 0.4, 0.34, 1.5, 0x5A7E56);
  if (cw.title) {
    const wt = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.3),
      new THREE.MeshBasicMaterial({ map: makeSignTex([cw.title], { fg: '#BA9448', transparent: true, font: 'bold 84px "Songti SC", serif', cw: 512, ch: 120 }), transparent: true })
    );
    wt.position.set(cw.x, Y_PLAZA + cw.h * 0.56, cw.z + 0.40); wallGroup.add(wt);
  }
});

registerClickable(adminGroup, {
  title: '勤政楼（行政办公楼 · 校史馆）· 凤凰苑景墙',
  filter: F.admin,
  note: '五层红砖弧形行政楼，一楼设校史陈列馆主馆，背靠凤凰山，楼前设「凤凰苑」文化景墙。',
  pinName: '勤政楼 · 校史馆', pinPos: [92, Y_PLAZA + 23, -86], pinColor: '#A85243', priority: 9, tier: 1,
});

// 坡脚圆形台座「天象馆」（双层实心花岗岩踏坡基座稳扎 Tier 1，彻底消除悬空感！）
const planetGroup = new THREE.Group(); planetGroup.position.set(37, Y_PLAZA + 1.4, -87.5); campus.add(planetGroup);
cyl(planetGroup, 0, -1.1, 0, 11.2, 12.6, 2.2, 0xC6C0B4, { seg: 26 });
cyl(planetGroup, 0, -0.35, 0, 9.6, 10.4, 0.9, 0xDAD4C8, { seg: 26 });
addSolidStairs(planetGroup, { x: 0, z: 9.6, baseY: -1.4, width: 5.4, steps: 5, totalH: 1.4, depth: 2.8, dirX: 0, dirZ: 1, color: 0xDDD6C8 });
// 底层两层玻璃幕墙门厅
replaceAtCloseRange('planet',box(planetGroup, 0, 4.4, 0, 12.2, 8.8, 12.2, 0x5A7682, { matOpts: { roughness: 0.24, metalness: 0.28 } }));
for (const mx of [-4.2, -1.4, 1.4, 4.2]) box(planetGroup, mx, 4.4, 6.14, 0.16, 8.8, 0.12, 0xE6E2DA);
box(planetGroup, 0, 8.9, 0, 12.8, 0.62, 12.8, 0xEAE4D8);
const txSign = new THREE.Mesh(
  new THREE.PlaneGeometry(5.2, 1.1),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['天 象 馆'], { fg: '#E6CC80', transparent: true, font: 'bold 72px "Songti SC", serif', cw: 420, ch: 100 }), transparent: true })
);
txSign.position.set(0, 7.6, 6.22); planetGroup.add(txSign);
// 精致比例测地线银白半球穹顶（半径 5.8m，不再夸张成巨球！）
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(5.8, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
  MAT(0xEEF0EE, { map: makeGeodesicTex(), roughness: 0.36, metalness: 0.20 })
);
dome.position.y = 9.0; dome.castShadow = true; dome.receiveShadow = true; planetGroup.add(dome);
addSnowMesh(planetGroup, new THREE.SphereGeometry(5.67, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), 0, 9.0, 0, { sy: 1.093 });
addSnowBox(planetGroup, 0, 9.32, 0, 12.6, 0.24, 12.6);
const finial = new THREE.Group(); finial.position.set(0, 15.2, 0); planetGroup.add(finial);
const ringMat = MAT(0xCCA856, { metalness: 0.65, roughness: 0.28 });
finial.add(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 8, 18), ringMat));
const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 8, 18), ringMat); r2.rotation.y = Math.PI / 2; finial.add(r2);

registerClickable(planetGroup, {
  title: '天象馆',
  filter: F.admin,
  note: '紧邻勤政楼西侧，顶覆银白球形穹顶。',
  pinName: '天象馆', pinPos: [37, Y_PLAZA + 20.5, -87.5], pinColor: '#4E728A', priority: 8, tier: 2,
});

/* ============================================================================
   6. 文昌大楼（A–E 五栋连廊巨舰，Tier 2: Y_MID = 5.40 + 广场大石梯步爬升）
   ============================================================================ */
const wenchangGroup = new THREE.Group(); campus.add(wenchangGroup);

function addSailTower(parent, x, z, h = 23.2, { sideSign = null, winSide = -1 } = {}) {
  const tg = new THREE.Group(); tg.position.set(x, Y_MID, z); parent.add(tg);
  // 冷白修长塔身（宽阔正面，一半窗格一半白墙刻字！）
  box(tg, -0.6, h * 0.46, 0, 6.8, h * 0.92, 9.2, 0xEEF0F2, { edge: true });
  const wz = winSide * 2.1;
  // 东侧面向广场的 5 层深灰大格子玻璃幕窗
  for (let fl = 0; fl < 5; fl++) {
    box(tg, 2.86, 2.4 + fl * 3.85, wz, 0.22, 3.1, 3.8, 0x3D5260, { matOpts: { roughness: 0.24, metalness: 0.28 } });
    box(tg, 2.94, 0.72 + fl * 3.85, wz, 0.36, 0.36, 4.1, 0xEAECEF);
    box(tg, 2.96, 2.4 + fl * 3.85, wz, 0.08, 3.1, 0.14, 0xE2E6EA);
  }
  // 顶端斜切浅天蓝风帆头（实拍标志性现代剪影！）
  const sailShape = new THREE.Shape();
  sailShape.moveTo(-2.4, 0); sailShape.lineTo(2.4, 0); sailShape.lineTo(1.8, 4.2); sailShape.lineTo(-2.2, 2.6); sailShape.closePath();
  const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: 4.0, bevelEnabled: false });
  sailGeo.translate(0, 0, -2.0);
  const sailMesh = new THREE.Mesh(sailGeo, MAT(0x7FA6C4, { roughness: 0.45, metalness: 0.22 }));
  sailMesh.position.set(0.4, h * 0.92, wz); sailMesh.castShadow = true; tg.add(sailMesh);
  box(tg, 2.65, h * 0.92 + 1.5, wz, 0.16, 1.8, 3.2, 0x45637A);

  // 面对校前广场的东侧白墙（窗格旁）清晰呈现竖排八字金字（1:1 吻合 9K 实拍！）
  if (sideSign) {
    const sfEast = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 12.6), MAT(0xFFFFFF, { map: sideSign }));
    sfEast.position.set(2.85, 11.4, -winSide * 2.2); sfEast.rotation.y = Math.PI / 2; tg.add(sfEast);
  }
  return tg;
}

const wcStyle = { wall: '#EFECE6', win: '#637F91', stripe: '#C68876', stripeH: 0.24 };
const wcBlocks = [
  { x: -34, z: -92, w: 66, h: 17.6, d: 12.4, ry: 0.12 },
  { x: -34, z: -64, w: 66, h: 17.8, d: 12.6, ry: 0 },
  { x: -34, z: -38, w: 64, h: 17.8, d: 12.4, ry: 0 },
  { x: -34, z: -12, w: 66, h: 17.8, d: 12.6, ry: 0 },
  { x: -34, z: +20, w: 68, h: 17.8, d: 12.8, ry: 0 },
];
wcBlocks.forEach((b, idx) => {
  const blk = makeBlock(wenchangGroup, { lod: 'wenchang', ...b, baseY: Y_MID, floors: 5, cols: 14, ...wcStyle, nightBatch: idx < 3 ? 1 : 2 });
  pitchedRoof(blk, -b.w * 0.18, b.h + 0.65, 0, b.w * 0.52, b.d * 0.86, 2.2, 0x5C636B, 'x');
});

makeBlock(wenchangGroup, { lod: 'wenchang', x: 1.0, z: -36, w: 11.2, h: 13.4, d: 126, baseY: Y_MID, floors: 4, cols: 22, wall: '#EEECE6', win: '#637F91', stripe: '#C68876', stripeH: 0.18, nightBatch: 2 });

// 实拍逐栋放大核实确认的三组八字标语（A/C 栋属客观盲区，保持素雅留白不臆造）
const bWallSign = makeSignTex(['B栋', '治学严谨', '为人师表'], { bg: '#EEF0F2', fg: '#B49149', vertical: true, font: 'bold 54px "Songti SC", serif', cw: 360, ch: 680 });
const dWallSign = makeSignTex(['D栋', '奉献为乐', '成才为荣'], { bg: '#EEF0F2', fg: '#B49149', vertical: true, font: 'bold 54px "Songti SC", serif', cw: 360, ch: 680 });
const eWallSign = makeSignTex(['E栋', '团结求是', '追求卓越'], { bg: '#EEF0F2', fg: '#B49149', vertical: true, font: 'bold 54px "Songti SC", serif', cw: 360, ch: 680 });

addSailTower(wenchangGroup, 7.6, -90, 22.0, { winSide: 1 });
addSailTower(wenchangGroup, 7.6, -61, 24.0, { sideSign: bWallSign, winSide: 1 });
addSailTower(wenchangGroup, 7.6, -15, 24.0, { sideSign: dWallSign, winSide: -1 });
addSailTower(wenchangGroup, 7.6, +20, 23.2, { sideSign: eWallSign, winSide: -1 });

// 文昌大楼正东门廊（Tier 2 = 5.40，外接下沉至校前广场 2.35 的两段式宏伟宽大石梯步，补齐门廊采光大窗与柱廊雨棚！）
const portal = new THREE.Group(); portal.position.set(8.5, Y_MID, -38); wenchangGroup.add(portal);
box(portal, -2, 1.45, 0, 12.0, 2.9, 36, 0xE2DBD0);
const portalWinMat = makeFacadeMat({ floors: 3, cols: 5, wall: '#EEEBE4', win: '#5E7C8E', stripe: '#C68876', stripeH: 0.16, kind: 'teaching', ac: false, nightBatch: 2 });
const portalBody = new THREE.Mesh(
  new THREE.BoxGeometry(8.2, 11.0, 19.0),
  [portalWinMat, portalWinMat, MAT(0xDDD6C8), MAT(0xDDD6C8), MAT(0xEEEBE4), MAT(0xEEEBE4)]
);
portalBody.position.set(-2, 8.4, 0); portalBody.castShadow = true; portalBody.receiveShadow = true;
portal.add(portalBody);
// 门厅入口雨棚与 4 根迎宾立柱（精准衔接 14.2m 宽上段石梯与敞亮玻璃门厅！）
box(portal, 3.0, 6.45, 0, 3.2, 0.36, 11.4, 0xE6E1D6);
addSnowBox(portal,3,6.68,0,3.16,.12,11.36);
for (const pz of [-4.8, -1.8, 1.8, 4.8]) cyl(portal, 4.1, 4.65, pz, 0.18, 0.20, 3.4, 0xEFECE6, { seg: 8 });
const led = new THREE.Mesh(
  new THREE.PlaneGeometry(16.8, 1.15),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['读活书 · 立大志 · 成人才 · 会运用'], { bg: '#382220', fg: '#F0B67A', font: 'bold 48px "Songti SC", serif', cw: 1024, ch: 92 }) })
);
led.position.set(2.18, 10.6, 0); led.rotation.y = Math.PI / 2; portal.add(led);

// 上段门厅石阶（5.4 → 8.3）+ 下段跨越台地大石梯步（校前广场 2.35 → 文昌台地 5.40！）
addSolidStairs(portal, { x: 4.0, z: 0, baseY: 0, width: 14.2, steps: 10, totalH: 2.9, depth: 7.4, dirX: 1, dirZ: 0, color: 0xDDD8CE });
addSolidStairs(wenchangGroup, { x: 22.0, z: -38, baseY: Y_PLAZA, width: 18.0, steps: 12, totalH: Y_MID - Y_PLAZA, depth: 9.2, dirX: 1, dirZ: 0, color: 0xE2DCD1, flare: 0.25 });
for (const cz of [-8.2, 8.2]) {
  box(portal, 7.4, 1.15, cz, 7.6, 2.3, 1.8, 0xB8B2A8);
  box(portal, 7.4, 2.36, cz, 7.0, 0.3, 1.2, 0x587F54);
}

const archCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(3.0, 14.2, -22.5), new THREE.Vector3(3.0, 22.8, 0), new THREE.Vector3(3.0, 14.2, 22.5));
const archMain = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 32, 0.28, 8, false), MAT(0xD8D4CC, { metalness: 0.28, roughness: 0.50 }));
archMain.castShadow = true; portal.add(archMain);
const archInner = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.2, 14.2, -22.5), new THREE.Vector3(1.2, 22.2, 0), new THREE.Vector3(1.2, 14.2, 22.5)), 32, 0.24, 8, false), MAT(0xD8D4CC, { metalness: 0.28, roughness: 0.50 }));
portal.add(archInner);
for (let z = -19; z <= 19; z += 4.75) {
  const t = (z + 22.5) / 45;
  const ay = (1 - t) * (1 - t) * 14.2 + 2 * (1 - t) * t * 22.8 + t * t * 14.2;
  const botY = Math.abs(z) < 10.0 ? 15.0 : 0;
  cyl(portal, 3.0, botY + (ay - botY) / 2, z, 0.11, 0.13, Math.max(0.4, ay - botY), 0xD8D4CC, { seg: 6 });
  box(portal, 2.1, ay - 0.1, z, 1.9, 0.14, 0.14, 0xCFCAC0);
}
const redTitle = new THREE.Mesh(
  new THREE.PlaneGeometry(23, 2.4),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['四 川 省 示 范 高 中'], { fg: '#9A3830', transparent: true, font: 'bold 76px "Songti SC", "STSong", serif', cw: 1200, ch: 130 }), transparent: true, side: THREE.DoubleSide })
);
redTitle.position.set(3.55, 18.8, 0); redTitle.rotation.y = Math.PI / 2; portal.add(redTitle);
signWashTargets.push({ mesh: redTitle, mode: 'wash', w: 24.5, h: 3.4, backOffset: [-0.22, 0, 0], nightBoost: 0.68 });
const goldTitle = new THREE.Mesh(
  new THREE.PlaneGeometry(14.5, 2.4),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['文 昌 大 楼'], { fg: '#BA9648', transparent: true, font: 'bold 86px "Songti SC", "STSong", serif', cw: 720, ch: 130 }), transparent: true, side: THREE.DoubleSide })
);
goldTitle.position.set(2.8, 24.4, 0); goldTitle.rotation.y = Math.PI / 2; portal.add(goldTitle);
signWashTargets.push({ mesh: goldTitle, mode: 'wash', w: 16.0, h: 3.2, backOffset: [-0.22, 0, 0], nightBoost: 0.50 });

// 两道白色斜拉钢桁架天桥（A–B 栋间 & D–E 栋间）
for (const [sz, dir] of [[-75.5, -1], [2.5, 1]]) {
  const brG = new THREE.Group(); brG.position.set(7.6, Y_MID + 6.4, sz); wenchangGroup.add(brG);
  box(brG, 0, 0, 0, 3.2, 0.42, 22, 0xEAECEF, { rx: dir * 0.25 });
  box(brG, 0, 2.2, 0, 3.4, 0.24, 22, 0xD8DDE2, { rx: dir * 0.25 });
  for (let bz = -9; bz <= 9; bz += 2.25) {
    const by = bz * Math.sin(-dir * 0.25);
    for (const bx of [-1.45, 1.45]) cyl(brG, bx, by + 1.1, bz, 0.06, 0.06, 2.2, 0xDDE2E6, { seg: 6 });
  }
}
for (const [lz, lry] of [[-84, 0.26], [-56, -0.22], [-26, 0.24], [4, -0.20], [28, 0.22]]) {
  // 教室西侧留出贴近石阶脚的南北通廊。
  addWalkCollider(-78,-67,lz-5.6,lz+5.6);
  makeBlock(wenchangGroup, { x: -72.5, z: lz, w: 10, h: 11.2, d: 10, baseY: Y_MID, floors: 3, cols: 4, wall: '#EEE9DF', win: '#637F91', stripe: '#C68876', stripeH: 0.22, ry: lry });
}
// 文昌台地西侧爬升至书案路（Tier 3 = 9.00）的三处宽阔石阶步道
for (const sz of [-58, -22, 22]) {
  addSolidStairs(wenchangGroup, { x: -88, z: sz, baseY: Y_MID, width: 7.5, steps: 12, totalH: Y_AUX - Y_MID, depth: 6.4, dirX: 1, dirZ: 0, color: 0xDDD6C8 });
}

// 西南角圆形造型绿篱转盘环岛（坐落 Tier 2 坡脚，背倚 Tier 3 翠绿草坡！）
const loopG = new THREE.Group(); loopG.position.set(-74, Y_MID + 0.05, 46); wenchangGroup.add(loopG);
cyl(loopG, 0, 0.04, 0, 12.5, 12.5, 0.08, 0xDCD6CA, { seg: 28, cast: false });
cyl(loopG, 0, 0.14, 0, 6.2, 6.5, 0.28, 0xD5CFC3, { seg: 24 });
cyl(loopG, 0, 0.34, 0, 5.6, 5.6, 0.22, 0x628A5B, { seg: 24 });
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2;
  sphere(loopG, Math.cos(a) * 3.4, 0.85, Math.sin(a) * 3.4, 1.35, 0x6D9465, { sy: 0.44, cast: false });
}
tree(loopG, 0, 0, { baseY: 0.3, h: 2.2, r: 2.3, leaf: 0x527B52 });

registerClickable(wenchangGroup, {
  title: '文昌大楼（A–E 五栋连廊教学群）',
  filter: F.teaching,
  note: 'A–E 五栋连廊教学楼，门前宽阔石梯步直通校前广场，西端配阶梯教室与西南环岛。',
  pinName: '文昌大楼 A–E 栋', pinPos: [-8, Y_MID + 29, -38], pinColor: '#244F45', priority: 10, tier: 1,
});

/* ============================================================================
   7. 教学辅助区（Tier 3: Y_AUX = 9.00）：明谦楼 + 文杰楼 + 外凸弧面黄墙高塔 + 逸夫楼
   ============================================================================ */
const labGroup = new THREE.Group(); campus.add(labGroup);
const labMatStyle = { wall: '#F2EEE7', win: '#6D899B', stripe: '#CF9384', stripeH: 0.25, endSolidColor: 0xECE8E0 };

makeBlock(labGroup, { lod: 'lab', x: -158, z: +20, w: 86, h: 18.2, d: 14, baseY: Y_AUX, floors: 5, cols: 16, ...labMatStyle, nightBatch: 0 });
makeBlock(labGroup, { lod: 'lab', x: -158, z: -26, w: 86, h: 18.2, d: 14, baseY: Y_AUX, floors: 5, cols: 16, ...labMatStyle, nightBatch: 0 });
makeBlock(labGroup, { x: -162, z: -3, w: 12, h: 15.2, d: 34, baseY: Y_AUX, floors: 4, cols: 6, wall: '#EFEBE2', win: '#6D899B', stripe: '#B87466', stripeH: 0.32, nightBatch: 0 });

// 灰白方盒楼梯塔（顶部「口」字方框）+ 正面外凸微弧暖黄高墙板（底层留出门厅开口，东接带扶手入口石阶直通书案路！）
for (const tz of [-26, 20]) {
  const yTower = new THREE.Group(); yTower.position.set(-113.5, Y_AUX, tz); labGroup.add(yTower);
  replaceAtCloseRange('lab',box(yTower, -0.4, 9.2, 0, 4.2, 18.4, 6.2, 0xEAE6DD, { edge: true }));
  box(yTower, -0.4, 20.6, 0, 4.4, 0.55, 6.4, 0xEFECE4);
  addSnowBox(yTower,-.4,20.93,0,4.37,.12,6.37);
  for (const [cx, cz] of [[-2.1, -2.7], [-2.1, 2.7], [1.4, -2.7], [1.4, 2.7]]) {
    box(yTower, cx, 19.4, cz, 0.55, 2.2, 0.55, 0xE6E2D9);
  }
  {
    const start = yTower.children.length;
    const segs = 12, panelH = 18.6;
    for (let s = 2; s < segs; s++) {
      const t = (s + 0.5) / segs;
      const bulge = Math.sin(t * Math.PI) * 1.35;
      const py = t * panelH;
      const sh = panelH / segs + 0.06;
      const isWindowBand = (s >= 2 && s <= 9) && (s % 3 !== 1);
      if (isWindowBand) {
        box(yTower, 1.95 + bulge, py, -1.75, 0.42, sh, 1.45, 0xD2AA3B);
        box(yTower, 1.95 + bulge, py, +1.75, 0.42, sh, 1.45, 0xD2AA3B);
        box(yTower, 1.72 + bulge, py, 0, 0.16, sh, 2.05, 0x5B7180);
      } else {
        box(yTower, 1.95 + bulge, py, 0, 0.44, sh, 4.95, 0xD2AA3B);
      }
      box(yTower, 2.20 + bulge, py - sh / 2, 0, 0.08, 0.08, 4.98, 0x9C7C28);
    }
    // 底层实心入口门台（严密衔接东侧 4 级石阶至楼体，杜绝大门悬空！）+ 抬高黄色雨棚与双柱
    replaceAtCloseRange('lab', ...yTower.children.slice(start));
  }
  box(yTower, 0.5, 0.36, 0, 5.6, 0.72, 6.4, 0xDFD9CE);
  box(yTower, 2.5, 3.74, 0, 2.6, 0.32, 5.6, 0xD2AA3B);
  addSnowBox(yTower,2.5,3.95,0,2.56,.12,5.57);
  for (const pz of [-2.4, 2.4]) box(yTower, 3.15, 2.15, pz, 0.36, 3.0, 0.36, 0xC8A035);
  addSolidStairs(labGroup, { x: -110.2, z: tz, baseY: Y_AUX, width: 5.2, steps: 4, totalH: 0.72, depth: 2.2, dirX: 1, dirZ: 0, color: 0xE2DBD0, rails: true });
}

// 庭院上空双波浪雾蓝钢构连廊
const waveBridge = new THREE.Group(); waveBridge.position.set(-124, Y_AUX, -3); labGroup.add(waveBridge);
for (const [pz, px] of [[-13, -2], [-13, 2], [0, -2], [0, 2], [13, -2], [13, 2]]) box(waveBridge, px, 5.4, pz, 0.65, 10.8, 0.65, 0xDFDAD0);
box(waveBridge, 0, 7.6, 0, 4.5, 0.48, 32, 0xE4DFD5);
const wavePts = [];
for (let i = 0; i <= 24; i++) {
  const z = -15 + (i / 24) * 30;
  wavePts.push(new THREE.Vector3(0, 10.6 + Math.sin((i / 24) * Math.PI * 3 - Math.PI / 2) * 1.55, z));
}
const waveMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavePts), 36, 0.30, 8, false), MAT(0x7B91A0, { metalness: 0.32, roughness: 0.48 }));
waveMesh.castShadow = true; waveBridge.add(waveMesh);

registerClickable(labGroup, {
  title: '明谦楼（实验楼）· 文杰楼（信息楼）',
  filter: F.lab,
  note: '南排明谦楼（实验楼）、北排文杰楼（信息楼），配明黄弧面楼梯塔与波浪天桥。',
  pinName: '明谦楼 · 文杰楼', pinPos: [-156, Y_AUX + 23, -3], pinColor: '#B58F3D', priority: 8, tier: 1,
});

// 逸夫楼（Tier 3 = 9.00：烟熏赭红主塔 + 暖白翼 + 艺术教学中心玻璃门厅）
const yifuGroup = new THREE.Group(); yifuGroup.position.set(-158, Y_AUX, -90); campus.add(yifuGroup);
makeBlock(yifuGroup, { lod: 'yifu', x: -8, z: 0, w: 50, h: 17.5, d: 14, baseY: 0, floors: 5, cols: 10, wall: '#F2EFE8', win: '#6C8798', stripe: '#E4DFD6', stripeH: 0.22, nightBatch: 0 });
box(yifuGroup, 19, 9.8, 1.0, 10.5, 19.6, 15.2, 0x98746C, { edge: true });
const yfSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.8, 12.5),
  MAT(0xFFFFFF, { map: makeSignTex(['逸夫楼'], { bg: '#98746C', fg: '#E6CA7A', vertical: true, font: 'bold 84px "Songti SC", "STSong", serif', cw: 200, ch: 640 }) })
);
yfSign.position.set(19, 10.5, 8.65); yifuGroup.add(yfSign);
box(yifuGroup, 30.5, 4.4, 2.2, 13.5, 8.8, 12.2, 0xF2EEE6, { edge: true });
addSnowBox(yifuGroup,30.5,8.86,2.2,13.46,.14,12.16);
box(yifuGroup, 30.5, 3.8, 8.34, 11.4, 6.8, 0.16, 0x3D5261, { matOpts: { roughness: 0.20, metalness: 0.36 } });
for (const gx of [26.8, 30.5, 34.2]) box(yifuGroup, gx, 3.8, 8.44, 0.14, 6.8, 0.08, 0xD8D4CC);
box(yifuGroup, 30.5, 4.8, 8.44, 11.4, 0.14, 0.08, 0xD8D4CC);
const artSign = new THREE.Mesh(
  new THREE.PlaneGeometry(9.6, 1.25),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['艺术教学中心'], { fg: '#C49E4A', transparent: true, font: 'bold 68px "Songti SC", serif', cw: 640, ch: 96 }), transparent: true })
);
artSign.position.set(30.5, 8.0, 8.44); yifuGroup.add(artSign);
// 逸夫楼艺术教学中心南侧玻璃门厅现代挑檐雨棚与入口踏步（与大门严密咬合！）
box(yifuGroup, 30.5, 3.55, 9.65, 6.8, 0.28, 2.8, 0xDCE0E4);
addSnowBox(yifuGroup,30.5,3.76,9.65,6.76,.16,2.76);
for (const px of [27.4, 33.6]) cyl(yifuGroup, px, 1.80, 10.75, 0.14, 0.16, 3.4, 0x8A9096, { seg: 8 });
box(yifuGroup, 30.5, 0.08, 9.6, 6.4, 0.16, 2.6, 0xDDD6C8, { cast: false });

registerClickable(yifuGroup, {
  title: '逸夫楼（艺术教学中心）',
  filter: F.lab,
  note: '位于怀昔园北侧，2014 年邵逸夫先生捐资援建的艺术教学中心。',
  pinName: '逸夫楼 · 艺术中心', pinPos: [-144, Y_AUX + 23, -90], pinColor: '#8C675F', priority: 7, tier: 2,
});

/* ============================================================================
   8. 怀昔园 & 跪象池（1:1 呼应实拍：青石驳岸、天然叠石假山瀑布、池中锦鲤、镂空状元拱桥、芭蕉月季与青石汀步！）
   ============================================================================ */
const gardenGroup = new THREE.Group(); gardenGroup.position.set(-134, Y_AUX, -58); campus.add(gardenGroup);
const gardenLawn = box(gardenGroup, 0, 0.06, 0, 48, 0.12, 30, 0, { mat: tagMat(MAT(0x6F9360, { roughness: 0.94 }), 'grass'), cast: false });
registerGrass(gardenLawn);
// 怀昔园跪象池：立体深青灰石砌驳岸 + 实时镜面倒影 + 池中 14 条游动红白锦鲤 + 叠水瀑布涟漪！
const pondWaterMat = makeReflectWaterMat({ tint: 0x3A6F66, reflectMin: 0.30, reflectMax: 0.84, waveAmp: 0.0085, waveFreq: 0.74 });
const pondGeo = new THREE.CircleGeometry(11.6, 36);
pondGeo.rotateX(-Math.PI / 2);
const pond = new THREE.Mesh(pondGeo, pondWaterMat);
pond.scale.set(1.36, 1, 0.74); pond.position.set(-2.5, 0.28, 2.0); gardenGroup.add(pond);
waterReflectMeshes.push(pond);
// 立体青石砌筑驳岸护壁（带深青石挡水壁 + 浅灰石压顶，还原实拍 px_guixiang_pond.webp 弧形石砌池岸！）
{
  const rimPts = 36;
  const wallMat = MAT(0x5B6064, { roughness: 0.90 });
  const capMat = MAT(0xCBC7BF, { roughness: 0.84 });
  for (let i = 0; i < rimPts; i++) {
    const a0 = (i / rimPts) * Math.PI * 2, a1 = ((i + 1) / rimPts) * Math.PI * 2;
    const x0 = -2.5 + Math.cos(a0) * 11.7 * 1.36, z0 = 2.0 + Math.sin(a0) * 11.7 * 0.74;
    const x1 = -2.5 + Math.cos(a1) * 11.7 * 1.36, z1 = 2.0 + Math.sin(a1) * 11.7 * 0.74;
    const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.18, ry = -Math.atan2(z1 - z0, x1 - x0);
    box(gardenGroup, (x0 + x1) * 0.5, 0.32, (z0 + z1) * 0.5, segLen, 0.56, 0.42, 0, { ry, mat: wallMat, cast: false });
    box(gardenGroup, (x0 + x1) * 0.5, 0.62, (z0 + z1) * 0.5, segLen + 0.04, 0.10, 0.56, 0, { ry, mat: capMat, cast: false });
  }
}
const pondIceGeo = new THREE.CircleGeometry(11.5, 28); pondIceGeo.rotateX(-Math.PI / 2);
const pondIce = new THREE.Mesh(pondIceGeo, MAT(0xDDECF6, { roughness: 0.24, metalness: 0.12, transparent: true, opacity: 0.86 }));
pondIce.scale.set(1.36, 1, 0.74); pondIce.position.set(-2.5, 0.32, 2.0); pondIce.visible = false; gardenGroup.add(pondIce);
const pondPads = [];
for (let i = 0; i < 36; i++) {
  const a = rnd() * Math.PI * 2, rad = 1.6 + rnd() * 6.8;
  const px = -4.5 + Math.cos(a) * rad * 1.15, pz = 2.2 + Math.sin(a) * rad * 0.64;
  const pad = cyl(gardenGroup, px, 0.31, pz, 0.72 + rnd() * 0.32, 0.72, 0.05, i % 2 === 0 ? 0x52884A : 0x629656, { seg: 9, cast: false });
  pondPads.push(pad);
  if (i % 5 === 0) {
    const fl = sphere(gardenGroup, px, 0.48, pz, 0.25, i % 10 === 0 ? 0xE67E96 : 0xF8D2DC, { sy: 0.78, cast: false });
    pondPads.push(fl);
  }
}
// 跪象池 14 条灵动红/橙/白锦鲤（紧贴水面下悠然游弋，呼应实拍 px_guixiang_pond.webp！）
const pondKoi = [];
{
  const koiCols = [0xE6482E, 0xF27D32, 0xF8F2E6, 0xDC3C28, 0xF5A438];
  for (let i = 0; i < 14; i++) {
    const kg = new THREE.Group();
    const col = koiCols[i % koiCols.length];
    sphere(kg, 0, 0, 0.12, 0.14, col, { sx: 0.72, sy: 0.55, sz: 2.35, cast: false });
    box(kg, 0, 0, -0.28, 0.05, 0.14, 0.24, col, { cast: false });
    kg.position.set(-4, 0.30, 2);
    gardenGroup.add(kg);
    pondKoi.push({ g: kg, cx: -4.2 + (i % 3) * 2.2, cz: 2.0 + ((i % 2) ? 1.0 : -0.8), rx: 2.2 + (i % 4) * 1.4, rz: 1.5 + (i % 3) * 0.9, ang: i * 0.95, spd: (i % 2 ? 1 : -1) * (0.28 + (i % 3) * 0.09) });
  }
}
// 跪象池春秋水面飘花/落叶微荡浮片
const pondFloaterItems = [];
const fLeafGeo = new THREE.PlaneGeometry(0.55, 0.38);
for (let i = 0; i < 22; i++) {
  const a = rnd() * Math.PI * 2, rad = 1.6 + rnd() * 7.8;
  const fx = -2.5 + Math.cos(a) * rad * 1.25, fz = 2 + Math.sin(a) * rad * 0.66;
  const fm = new THREE.Mesh(fLeafGeo, MAT(0xF5A4BA, { side: THREE.DoubleSide, roughness: 0.85 }));
  fm.rotation.set(-Math.PI / 2, rnd() * Math.PI * 2, 0);
  fm.position.set(fx, 0.32, fz); fm.visible = false;
  gardenGroup.add(fm);
  pondFloaterItems.push(fm);
  waterFloaters.push({ mesh: fm, bx: fx, bz: fz, phase: i * 1.3 });
}

// 复古砖红仿老校二道门「蓬溪县立初级中學 / 求是·团结」（三段巴洛克波浪山花 + 十字镂空红砖窗！）
const oldGate = new THREE.Group(); oldGate.position.set(16.5, 0, -4); oldGate.rotation.y = Math.PI / 2; gardenGroup.add(oldGate);
replaceAtCloseRange('huaixi',box(oldGate, -4.6, 2.5, 0, 4.6, 5.0, 0.88, 0xA4493D));
replaceAtCloseRange('huaixi',box(oldGate, 4.6, 2.5, 0, 4.6, 5.0, 0.88, 0xA4493D));
box(oldGate, 0, 4.4, 0, 4.8, 2.5, 0.96, 0xA4493D);
cyl(oldGate, 0, 5.65, 0, 2.35, 2.35, 0.94, 0xA4493D, { rx: Math.PI / 2, seg: 16 });
cyl(oldGate, 0, 5.82, 0, 2.48, 2.48, 0.90, 0xF2EDE4, { rx: Math.PI / 2, seg: 16 });
for (const ax of [-4.6, 4.6]) {
  replaceAtCloseRange('huaixi',cyl(oldGate, ax, 5.05, 0, 1.55, 1.55, 0.92, 0xA4493D, { rx: Math.PI / 2, seg: 14 }));
  replaceAtCloseRange('huaixi',cyl(oldGate, ax, 5.20, 0, 1.66, 1.66, 0.88, 0xF2EDE4, { rx: Math.PI / 2, seg: 14 }));
  for (const hx of [ax - 1.55, ax + 1.55]) {
    replaceAtCloseRange('huaixi',box(oldGate, hx, 3.65, 0.45, 0.42, 0.14, 0.1, 0x2E2420));
    replaceAtCloseRange('huaixi',box(oldGate, hx, 3.65, 0.45, 0.14, 0.42, 0.1, 0x2E2420));
  }
}
const ogTop = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 0.95), MAT(0xFFFFFF, { map: makeSignTex(['蓬溪县立初级中學'], { bg: '#F4EFE5', fg: '#332E29', font: 'bold 42px "Songti SC", serif', cw: 440, ch: 96 }) }));
ogTop.position.set(0, 4.55, 0.50); oldGate.add(ogTop);
for (const [qx, qt] of [[-4.6, '求是'], [4.6, '团结']]) {
  const qp = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.65), MAT(0xFFFFFF, { map: makeSignTex([qt], { bg: '#F4EFE5', fg: '#332E29', border: '#D8D2C6', vertical: true, font: 'bold 104px "Songti SC", serif', cw: 220, ch: 280 }) }));
  qp.position.set(qx, 2.05, 0.46); oldGate.add(qp);
}

// 真·镂空半圆单孔「状元石拱桥」（南北跨跪象池东颈，两端稳稳搭上两岸青石驳岸与草坪，绝不泡水！）
const bridge = new THREE.Group(); bridge.position.set(7.2, 0.18, 2.0); bridge.rotation.y = Math.PI / 2; gardenGroup.add(bridge);
{
  const archStoneMat = MAT(0xD8D4CC, { roughness: 0.88 });
  const railStoneMat = MAT(0xE8E4DC, { roughness: 0.84 });
  const spanHalf = 7.7, archR = 3.4;
  // 用 Shape 挖出真实半圆镂空桥洞（桥下清晰透见跪象池水面与倒影，两端稳坐陆地！）
  const bShape = new THREE.Shape();
  bShape.moveTo(-spanHalf, 0);
  bShape.lineTo(-archR, 0);
  bShape.bezierCurveTo(-archR*.72,2.27,archR*.72,2.27,archR,0);
  bShape.lineTo(spanHalf, 0);
  bShape.lineTo(spanHalf, 0.42);
  bShape.quadraticCurveTo(0, 4.10, -spanHalf, 0.42);
  bShape.closePath();
  const bGeo = new THREE.ExtrudeGeometry(bShape, { depth: 2.6, bevelEnabled: false });
  bGeo.translate(0, 0, -1.3);
  const bMesh = new THREE.Mesh(bGeo, archStoneMat);
  bMesh.castShadow = true; bMesh.receiveShadow = true; bridge.add(bMesh);
  // 桥面弧形踏步与两侧石望柱、镂空栏板
  const nSteps = 7;
  for (let i = -nSteps; i <= nSteps; i++) {
    const u = i / nSteps, x = u * (spanHalf - 0.35);
    const deckY = 0.42 + (1 - u * u) * 1.84;
    const stepW = ((spanHalf - 0.35) / nSteps) * 1.04;
    box(bridge, x, deckY + 0.08, 0, stepW, 0.16, 2.72, 0xDFDBD2, { cast: false });
    for (const sz of [-1.26, 1.26]) {
      box(bridge, x, deckY + 0.62, sz, 0.22, 1.05, 0.22, 0, { mat: railStoneMat, cast: false });
      sphere(bridge, x, deckY + 1.20, sz, 0.14, 0xEFECE4, { cast: false });
      if (i < nSteps) {
        const u2 = (i + 1) / nSteps, y2 = 0.42 + (1 - u2 * u2) * 1.84;
        const tilt = Math.atan2(y2 - deckY, (spanHalf - 0.35) / nSteps);
        box(bridge, x + (spanHalf - 0.35) / (nSteps * 2), (deckY + y2) * 0.5 + 0.56, sz, stepW, 0.52, 0.12, 0, { mat: railStoneMat, rz: tilt, cast: false });
      }
    }
  }
}

// 「书案留印」青砖灰瓦微缩老教学楼（v42 精修：青石台基、分层挑檐线脚、檐柱廊、深嵌老校门与窗格窗棂、层次匾额，0 新增纹理）
const miniOld = new THREE.Group(); miniOld.position.set(-4.5, 0.15, -7.2); gardenGroup.add(miniOld);
box(miniOld, 0, 0.22, 0.15, 11.2, 0.44, 6.2, 0xA8A298, { cast: false }); // 青石台基
box(miniOld, 0, 2.52, 0, 10.4, 4.35, 5.0, 0x737880, { edge: true }); // 青砖主体墙身
box(miniOld, 0, 0.62, 0, 10.56, 0.38, 5.16, 0x5D6268, { cast: false }); // 勒脚暗砖带
box(miniOld, 0, 2.56, 0, 10.58, 0.18, 5.18, 0x5B6067, { cast: false }); // 中腰线脚
box(miniOld, 0, 4.54, 0, 10.82, 0.24, 5.42, 0x555A61, { cast: false }); // 檐口挑檐线脚
box(miniOld, 0, 4.72, 0, 11.06, 0.14, 5.66, 0x4A4F56, { cast: false }); // 二级叠涩檐线
// 复古朱红檐柱廊（4 根贴檐方柱 + 额枋）
for (const px of [-4.6, -1.65, 1.65, 4.6]) {
  cyl(miniOld, px, 2.38, 2.66, 0.12, 0.14, 4.05, 0x7E322B, { seg: 8 });
  box(miniOld, px, 0.46, 2.66, 0.36, 0.16, 0.36, 0xCFC9BE, { cast: false });
}
box(miniOld, 0, 4.32, 2.66, 9.5, 0.22, 0.24, 0x7E322B, { cast: false });
// 深嵌拱顶老校门洞与朱木双开门
box(miniOld, 0, 1.62, 2.48, 2.45, 2.42, 0.28, 0x545960, { cast: false });
box(miniOld, 0, 1.54, 2.52, 2.04, 2.22, 0.18, 0x3D2922, { cast: false });
box(miniOld, 0, 1.54, 2.60, 0.08, 2.18, 0.08, 0xC6A254, { cast: false }); // 门缝铜环竖条
box(miniOld, 0, 2.86, 2.56, 2.68, 0.22, 0.30, 0xC8C2B6, { cast: false }); // 石门楣
// 正面 6 扇带白格窗棂民国老窗（上下两层对称）
for (const wx of [-3.25, 3.25]) {
  for (const wy of [1.65, 3.45]) {
    box(miniOld, wx, wy, 2.52, 1.65, 1.18, 0.12, 0x4C5258, { cast: false });
    box(miniOld, wx, wy, 2.56, 1.44, 0.98, 0.08, 0x2F4452, { matOpts: { roughness: 0.22, metalness: 0.28 }, cast: false });
    box(miniOld, wx, wy, 2.61, 1.46, 0.06, 0.05, 0xE6E0D4, { cast: false });
    box(miniOld, wx, wy, 2.61, 0.06, 1.00, 0.05, 0xE6E0D4, { cast: false });
  }
}
// 层次红金「书案留印」匾额（双层外框 + 朱红匾心 + 金色装饰条）
box(miniOld, 0, 3.56, 2.68, 3.60, 0.88, 0.16, 0xC8A458, { cast: false });
box(miniOld, 0, 3.56, 2.74, 3.36, 0.70, 0.12, 0x8C2F28, { cast: false });
for (const bx of [-0.95, -0.32, 0.32, 0.95]) {
  box(miniOld, bx, 3.56, 2.81, 0.34, 0.38, 0.04, 0xF0D284, { cast: false });
}
pitchedRoof(miniOld, 0, 4.78, 0, 11.4, 5.9, 2.1, 0x52575E, 'x');
box(miniOld, 0, 6.86, 0, 11.5, 0.22, 0.24, 0x3E434A, { cast: false }); // 正脊瓦当

// 池中抛光黑灰双层水台基座 + 亮红舒展弧形展翼飘带雕塑（「凤凰磐涅」v42 精雕弧线展翼，0 新增纹理）
cyl(gardenGroup, -0.8, 0.45, 4.8, 1.65, 1.95, 0.62, 0x2B2F34, { seg: 8, ry: Math.PI / 8 });
cyl(gardenGroup, -0.8, 1.02, 4.8, 1.08, 1.38, 0.86, 0x383D43, { seg: 4, ry: Math.PI / 4 });
cyl(gardenGroup, -0.8, 1.48, 4.8, 1.12, 1.12, 0.07, 0xC9A55A, { seg: 4, ry: Math.PI / 4, cast: false });
{
  const wingMat1 = MAT(0xCC3028, { roughness: 0.28, metalness: 0.32 });
  const wingMat2 = MAT(0xE24638, { roughness: 0.26, metalness: 0.30 });
  const wingGoldMat = MAT(0xE6B85C, { roughness: 0.30, metalness: 0.48 });
  const addRibbon = (pts, rad, mat, segs = 26) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const geo = new THREE.TubeGeometry(curve, segs, rad, 8, false);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    gardenGroup.add(m);
  };
  // 主左翼舒展弧线（自台心盘旋向上外展）
  addRibbon([[-0.82, 1.50, 4.80], [-1.32, 2.35, 5.15], [-1.92, 3.45, 5.38], [-1.52, 4.65, 4.95], [-0.95, 5.28, 4.68]], 0.20, wingMat1, 28);
  addRibbon([[-0.82, 1.52, 4.80], [-1.18, 2.25, 5.05], [-1.62, 3.25, 5.22], [-1.30, 4.25, 4.88]], 0.14, wingMat2, 22);
  // 主右翼对称交错升腾飘带
  addRibbon([[-0.78, 1.50, 4.80], [-0.24, 2.25, 4.45], [0.35, 3.25, 4.22], [-0.08, 4.35, 4.60], [-0.55, 4.95, 4.82]], 0.18, wingMat2, 28);
  addRibbon([[-0.78, 1.52, 4.80], [-0.38, 2.15, 4.55], [0.08, 3.05, 4.36], [-0.26, 3.98, 4.66]], 0.13, wingMat1, 22);
  // 中心凤凰昂首与金色流云尾羽点睛
  addRibbon([[-0.80, 1.50, 4.80], [-0.88, 2.65, 4.82], [-0.72, 3.95, 4.78], [-0.82, 5.38, 4.76]], 0.15, wingMat1, 22);
  addRibbon([[-0.80, 1.75, 4.80], [-1.42, 2.85, 5.18], [-0.52, 3.75, 4.52], [-0.92, 4.98, 4.74]], 0.075, wingGoldMat, 24);
}

// 「环溪听涛」红木双层重檐八角攒尖亭 + 亭后大片实拍同款翠绿芭蕉丛！
const pav = new THREE.Group(); pav.position.set(-16.2, 0.15, -3.5); gardenGroup.add(pav);
cyl(pav, 0, 0.28, 0, 3.2, 3.5, 0.56, 0xD8D2C7, { seg: 8 });
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  cyl(pav, Math.cos(a) * 2.4, 1.85, Math.sin(a) * 2.4, 0.11, 0.13, 3.1, 0x8A342B, { seg: 6 });
}
const pavEave1 = new THREE.Mesh(new THREE.ConeGeometry(4.1, 1.25, 8), MAT(0x565C63, { roughness: 0.78 }));
pavEave1.position.y = 3.75; pavEave1.castShadow = true; pav.add(pavEave1);
addSnowMesh(pav, new THREE.ConeGeometry(4.2, 1.28, 8), 0, 3.88, 0);
cyl(pav, 0, 4.35, 0, 1.8, 1.9, 0.85, 0x8A342B, { seg: 8 });
const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(2.95, 1.55, 8), MAT(0x50565D, { roughness: 0.78 }));
pavRoof.position.y = 5.25; pavRoof.castShadow = true; pav.add(pavRoof);
addSnowMesh(pav, new THREE.ConeGeometry(3.05, 1.58, 8), 0, 5.40, 0);
sphere(pav, 0, 6.1, 0, 0.24, 0xC6A254);

// 亭后大片高大翠绿芭蕉林（呼应实拍 px_pavilion_banana.webp！）
{
  const bananaMat = MAT(0x4E8A42, { roughness: 0.72, side: THREE.DoubleSide });
  [[-19.8, -6.5, 1.15], [-21.0, -3.2, 1.25], [-19.4, 0.2, 1.08], [-17.5, -8.2, 1.0], [-21.4, 1.8, 1.1]].forEach(([bx, bz, sc], bi) => {
    const bg = new THREE.Group(); bg.position.set(bx, 0.14, bz); gardenGroup.add(bg);
    cyl(bg, 0, 1.1 * sc, 0, 0.16 * sc, 0.22 * sc, 2.2 * sc, 0x628A48, { seg: 6, cast: false });
    for (let li = 0; li < 7; li++) {
      const a = (li / 7) * Math.PI * 2 + bi * 0.4;
      const lf = new THREE.Mesh(UNIT_BOX_GEO, bananaMat);
      lf.scale.set(2.3 * sc, 0.06, 0.72 * sc);
      lf.position.set(Math.cos(a) * 1.1 * sc, (2.25 + (li % 2) * 0.45) * sc, Math.sin(a) * 1.1 * sc);
      lf.rotation.set(0, -a, 0.42 - (li % 3) * 0.14);
      bg.add(lf); registerFoliage(lf, true);
    }
  });
}

// 真·天然太湖叠石假山群 + 三叠飞瀑水帘 + 动态落水白浪涟漪（彻底取代 3 个圆球，呼应实拍 px_guixiang_pond.webp！）
const waterfallRings = [];
{
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMats = [
    MAT(0x8D8B84, { roughness: 0.94, flatShading: true }),
    MAT(0x747674, { roughness: 0.95, flatShading: true }),
    MAT(0xA49E92, { roughness: 0.93, flatShading: true }),
    MAT(0x656B66, { roughness: 0.95, flatShading: true }),
  ];
  const rockSpecs = [
    // 主峰叠石群（池西畔拔水而起 4.2m，棱角分明、层峦叠嶂！）
    [-13.2, 1.1, 5.2, 2.4, 1.9, 1.8, 0.2, 0.5, 0],
    [-15.4, 1.6, 5.8, 2.6, 2.6, 2.1, 0.4, 1.1, 1],
    [-14.6, 3.1, 6.2, 1.8, 2.1, 1.5, 0.1, 2.0, 2],
    [-16.8, 1.4, 4.2, 2.1, 2.0, 1.9, -0.3, 0.8, 3],
    [-12.0, 0.8, 6.8, 1.8, 1.3, 1.5, 0.5, 1.7, 0],
    [-13.8, 2.4, 4.4, 1.5, 1.8, 1.4, -0.2, 2.6, 1],
    [-11.2, 0.6, 4.4, 1.3, 0.9, 1.1, 0.3, 0.9, 2],
    [-15.6, 0.9, 7.6, 2.2, 1.5, 1.6, -0.4, 1.4, 3],
    [-17.6, 1.0, 6.6, 1.9, 1.6, 1.8, 0.2, 2.2, 0],
    [-12.8, 1.9, 6.0, 1.4, 1.5, 1.3, 0.6, 0.3, 2],
    // 池边散置景石（水中卧石与草坡石块，自然收边！）
    [-9.4,  0.45, 7.2, 1.1, 0.68, 0.9, 0.2, 0.6, 1],
    [-10.6, 0.42, 3.2, 0.95, 0.6, 0.85, -0.3, 1.2, 0],
    [-15.0, 0.50, 2.5, 1.25, 0.72, 1.0, 0.1, 2.1, 3],
    [8.6,   0.52, -5.8, 1.4, 0.85, 1.1, 0.3, 0.9, 2],
    [-18.8, 0.65, 8.8, 1.6, 1.1, 1.4, -0.2, 1.8, 1],
  ];
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz, rotX, rotY, mi], idx) => {
    const rm = new THREE.Mesh(rockGeo, rockMats[mi]);
    rm.position.set(rx, ry, rz); rm.scale.set(sx, sy, sz); rm.rotation.set(rotX, rotY, (idx % 3) * 0.22);
    rm.castShadow = true; rm.receiveShadow = true; gardenGroup.add(rm);
    if (idx < 7) addSnowMesh(gardenGroup, rockGeo, rx, ry + sy * 0.48, rz, { sx: sx * 0.72, sy: sy * 0.24, sz: sz * 0.72, mat: snowSoftMat });
  });
  // 假山缝隙翠绿蕨草丛与青苔点缀
  [[-13.5, 2.6, 5.2], [-15.2, 2.9, 6.4], [-12.2, 1.5, 5.8], [-16.2, 2.2, 4.6], [-14.0, 1.3, 7.1]].forEach(([fx, fy, fz]) => {
    const fern = sphere(gardenGroup, fx, fy, fz, 0.56, 0x4E8248, { sy: 0.52, cast: false });
    registerFoliage(fern, true);
  });
  // 三叠飞瀑流水柱（从假山高岩倾泻入跪象池 + 池面动态白色水花涟漪！）
  const fallMat = MAT(0xDDF4FA, { transparent: true, opacity: 0.78, roughness: 0.15, emissive: new THREE.Color(0x9ED8E8), emissiveIntensity: 0.25 });
  box(gardenGroup, -12.4, 1.55, 4.55, 0.68, 2.35, 0.18, 0, { mat: fallMat, ry: 0.52, rz: -0.22, cast: false });
  box(gardenGroup, -11.9, 0.92, 4.25, 0.92, 1.25, 0.16, 0, { mat: fallMat, ry: 0.52, rz: -0.32, cast: false });
  for (let wi = 0; wi < 2; wi++) {
    const wr = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.62, 18),
      new THREE.MeshBasicMaterial({ color: 0xF4FCFF, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    wr.rotation.x = -Math.PI / 2; wr.position.set(-11.4, 0.33, 3.9);
    gardenGroup.add(wr); waterfallRings.push({ mesh: wr, phase: wi * 0.5 });
  }
}
// 草坪弯曲青石汀步小径（呼应实拍 px_huaixi_pano.webp！）+ 艳丽红粉月季花丛 + 池畔垂柳香樟
for (let si = 0; si < 16; si++) {
  const t = si / 15;
  const sx = -16 + t * 28, sz = -10.8 + Math.sin(t * Math.PI * 1.4) * 2.4;
  box(gardenGroup, sx, 0.14, sz, 0.95, 0.06, 0.62, 0xD4CEC2, { ry: Math.cos(t * Math.PI * 1.4) * 0.3, cast: false });
}
for (const [rx, rz] of [[10.5, 6.2], [7.8, 9.4], [-3.2, 11.2], [-8.5, 11.0], [11.2, -9.8], [3.5, -11.0]]) {
  sphere(gardenGroup, rx, 0.58, rz, 1.15, 0x4E7D4B, { sy: 0.62, cast: false });
  sphere(gardenGroup, rx + 0.3, 0.92, rz + 0.15, 0.24, 0xDC4862, { cast: false });
  sphere(gardenGroup, rx - 0.28, 0.88, rz - 0.18, 0.22, 0xEE7A94, { cast: false });
}
tree(gardenGroup, 15.2, 13.2, { baseY: 0.12, willow: true, h: 2.3, r: 1.9, leaf: 0x6A9660 });
tree(gardenGroup, -7.8, 10.4, { baseY: 0.12, willow: true, h: 2.2, r: 2.0, leaf: 0x729E68 });
tree(gardenGroup, 13.8, -11.6, { baseY: 0.12, h: 2.4, r: 2.1, leaf: 0x527B50 });
tree(gardenGroup, -14.2, -11.5, { baseY: 0.12, h: 2.7, r: 2.5, leaf: 0x4C764C });
tree(gardenGroup, 1.2, -12.0, { baseY: 0.12, h: 2.2, r: 2.0, leaf: 0x5E8858 });

// 孔子拱礼立像 + 米黄论语基座 + 树状月季花园（精确贴合广场北花坛 Tier 1 = Y_PLAZA，绝不悬空！）
const confuciusG = new THREE.Group(); confuciusG.position.set(164, Y_PLAZA - Y_AUX, -14); gardenGroup.add(confuciusG);
box(confuciusG, 0, 0.06, 0, 10.5, 0.12, 9.5, 0x6F9462, { cast: false });
box(confuciusG, 0, 0.75, 0, 1.35, 1.5, 1.35, 0xDFD5C0, { edge: true });
box(confuciusG, 0, 1.55, 0, 1.52, 0.16, 1.52, 0xEAE2D0);
cyl(confuciusG, 0, 2.75, 0, 0.42, 0.56, 2.2, 0xF3F1EC, { seg: 12 });
box(confuciusG, 0.18, 3.05, 0, 0.48, 0.42, 0.62, 0xF3F1EC);
sphere(confuciusG, 0, 4.08, 0, 0.28, 0xF3F1EC);
cyl(confuciusG, 0, 4.38, 0, 0.11, 0.14, 0.22, 0xEAE7E0, { seg: 8 });
for (const [rx, rz] of [[-3.4, -2.6], [-3.2, 2.6], [3.2, -2.4], [3.4, 2.4]]) {
  cyl(confuciusG, rx, 0.72, rz, 0.07, 0.09, 1.4, 0x5C4838, { seg: 6 });
  sphere(confuciusG, rx, 1.52, rz, 0.72, 0x4E7D4B, { cast: false });
  sphere(confuciusG, rx + 0.2, 1.72, rz + 0.15, 0.22, 0xD24A58, { cast: false });
  sphere(confuciusG, rx - 0.22, 1.62, rz - 0.18, 0.20, 0xE26A7E, { cast: false });
}

// 红砂岩历代先贤名人高浮雕长墙 + 「未来在自己手中」舵轮青铜雕塑（稳落书案路西侧绿化带 x=-104.5，彻底清出书案路车行道！）
const sagesWall = new THREE.Group(); sagesWall.position.set(29.5, 0, 20); gardenGroup.add(sagesWall);
box(sagesWall, 0, 0.22, 0, 1.6, 0.44, 13.0, 0xCFC9BE);
box(sagesWall, 0, 1.92, 0, 0.85, 3.05, 11.8, 0xB86A52, { edge: true });
for (let si = -4.2; si <= 4.2; si += 2.1) {
  box(sagesWall, 0.46, 1.85, si, 0.16, 2.25, 0.95, 0xC67B62);
  sphere(sagesWall, 0.50, 2.85, si, 0.24, 0xCC8268);
}
const futureG = new THREE.Group(); futureG.position.set(29.5, 0, -6); gardenGroup.add(futureG);
box(futureG, 0, 0.42, 0, 2.0, 0.84, 1.5, 0x9C443B);
cyl(futureG, 0, 1.75, 0, 0.34, 0.44, 1.85, 0x54504B, { seg: 10 });
sphere(futureG, 0, 2.85, 0, 0.24, 0x54504B);
const helm = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 16), MAT(0x635E58, { metalness: 0.45, roughness: 0.45 }));
helm.position.set(0.36, 1.95, 0); helm.rotation.y = Math.PI / 2; futureG.add(helm);
tree(futureG, -2.4, -2.2, { baseY: 0, h: 2.3, r: 2.2, leaf: 0xF3F1EC });

registerClickable(gardenGroup, {
  title: '怀昔园 · 文化园区（百年老校记忆园）',
  filter: F.garden,
  note: '仿老校红砖门「求是·团结」、镂空状元石拱桥、叠石假山飞瀑、池中锦鲤、凤凰雕塑与重檐八角亭，连同孔子像与先贤浮雕墙，浓缩百年蓬中记忆。',
  pinName: '怀昔园 · 文化园区', pinPos: [-134, Y_AUX + 11, -58], pinColor: '#A4493D', priority: 9, tier: 1,
});

/* ============================================================================
   9. 依山高台生活区（Tier 4: Y_LIFE = 14.20）：沁馨苑食堂 + 文凰/栖梧/文凤居 + 2025综合楼（Tier 3）
   ============================================================================ */
const lifeGroup = new THREE.Group(); campus.add(lifeGroup);

const canteen = new THREE.Group(); canteen.position.set(-158, Y_LIFE, -134); lifeGroup.add(canteen);
replaceAtCloseRange('canteen',box(canteen, 0, 5.8, 0, 52, 11.6, 22, 0xF2EFE7, { edge: true }));
replaceAtCloseRange('canteen',box(canteen, 0, 6.2, 11.1, 38, 8.6, 0.18, 0x72A699, { matOpts: { roughness: 0.28, metalness: 0.18 } }));
for (let mx = -18; mx <= 18; mx += 4.5) box(canteen, mx, 6.2, 11.22, 0.14, 8.6, 0.1, 0xECEAE4);
box(canteen, 0, 11.56, 0, 52.22, .12, 22.22, 0xEAE4D8);
box(canteen, 0, 12.6, 4.5, 48, 0.72, 12, 0xF3F0E9);
addSnowBox(canteen, 0, 11.73, 0, 52.2, 0.28, 22.2);
addSnowBox(canteen, 0, 13.08, 4.5, 48.2, 0.24, 12.2);
addContactShadow(canteen, 0, 0, 52, 22, 0.06);
for (let cx = -20; cx <= 20; cx += 8) box(canteen, cx, 11.8, 10.0, 0.52, 1.8, 0.52, 0xEAE4D9);
box(canteen, 2, 4.4, 12.2, 23, 1.4, 2.4, 0xC4654B);
box(canteen, -9.0, 2.3, 12.2, 1.3, 4.6, 2.4, 0xC4654B);
box(canteen, 13.0, 2.3, 12.2, 1.3, 4.6, 2.4, 0xC4654B);
// 食堂主入口实心封顶与左右连接门斗墙（将外凸门头与主楼南墙 z=11.0 严丝合缝封成实心门廊，零透空！）
box(canteen, 2, 3.65, 11.6, 8.2, 0.35, 1.6, 0xEAE4D8);
box(canteen, -2.2, 1.85, 11.6, 1.1, 3.7, 1.6, 0xF0ECE4);
box(canteen, 6.2, 1.85, 11.6, 1.1, 3.7, 1.6, 0xF0ECE4);
const qxSign = new THREE.Mesh(
  new THREE.PlaneGeometry(13, 1.15),
  MAT(0xFFFFFF, { map: makeSignTex(['沁  馨  苑'], { bg: '#C4654B', fg: '#F4DCA0', font: 'bold 84px "Songti SC", "STSong", serif', cw: 640, ch: 100 }) })
);
qxSign.position.set(2, 4.4, 13.44); canteen.add(qxSign);
box(canteen, -29, 5.5, 0, 7.5, 11.0, 18, 0xEFEBE2, { edge: true });
for (const ly of [3.6, 7.4]) box(canteen, -29, ly, 9.1, 7.2, 0.75, 0.14, 0xAEB2B6);
// 沁馨苑门前依山长台阶：从下方环溪路/逸夫楼台地（9.00）攀升 +5.2m 直上食堂高台（14.20），顶底配平整石板平台严密衔接零悬空！
addSolidStairs(lifeGroup, { x: -156, z: -114, baseY: Y_AUX, width: 14, steps: 18, totalH: Y_LIFE - Y_AUX, depth: 9.2, dirX: 0, dirZ: 1, color: 0xBC7766 });
box(lifeGroup, -156, Y_LIFE + 0.04, -114.6, 15.2, 0.08, 1.4, 0xDDD6C8, { cast: false }); // 石梯顶部直连环溪路北高段过渡石台
box(lifeGroup, -156, Y_AUX + 0.04, -103.5, 15.0, 0.08, 3.6, 0xDDD6C8, { cast: false });  // 石梯底部平坦落脚铺装
// 食堂门前棕榈树紧贴大门左右花池位（退至 z=12.2 与红框立柱平齐，绝不占马路！）
for (const px of [-16, -11.5, 16, 20.5]) tree(canteen, px, 12.2, { baseY: 0, palm: true, h: 3.3 });
sphere(canteen, -28, 1.25, 11.5, 1.3, 0xD8D2C6, { sx: 1.1, sy: 1.35, sz: 0.7 });

function makeDormBuilding(parent, x, z, w, d, ry = 0, nameText = null) {
  const dg = new THREE.Group(); dg.position.set(x, Y_LIFE, z); dg.rotation.y = ry; parent.add(dg);
  const h = 20.2;
  const body = makeBlock(dg, { lod: 'dorms', x: 0, z: 0, w, h, d, baseY: 0, floors: 6, cols: Math.max(8, Math.round(w / 5)), wall: '#D18E7E', win: '#6C8695', stripe: '#F1EDE6', stripeH: 0.14, kind: 'dorm', endSolidColor: 0xCC8A7B });
  body.position.y = 0;
  replaceAtCloseRange('dorms',box(dg, 0, h - 1.5, 0, w + 0.16, 3.1, d + 0.16, 0xEFECE6));
  // 一楼正中实心单元入户门斗（从主体墙内 d/2-0.4 整体挑出至 d/2+1.45，顶部现浇雨棚无缝承托二楼，彻底告别大门被阳台隔板切穿！）
  box(dg, 0, 1.75, d / 2 + 0.52, 5.6, 3.5, 1.90, 0xECE8E0, { edge: true });
  box(dg, 0, 3.60, d / 2 + 0.86, 6.4, 0.32, 2.55, 0xDDD6C8);
  addSnowBox(dg,0,3.81,d/2+.86,6.37,.12,2.51);
  box(dg, 0, 0.06, d / 2 + 1.85, 5.8, 0.12, 1.25, 0xE2DBD0, { cast: false });
  {
    const start = dg.children.length;
    const bays = Math.max(4, Math.floor((w - 6) / 7.5));
    const clothCols = [0x5B7FA8, 0xECEAE4, 0xC97A82, 0x6A967A, 0xD8BE7A];
    for (let b = 0; b < bays; b++) {
      const bx = -w / 2 + 5 + b * ((w - 10) / Math.max(1, bays - 1));
      const wallX = bx - 2.6;
      // 避开一楼中央入户门厅（|wallX| < 3.4 时隔墙从二楼起建，绝不插穿大门！）
      if (Math.abs(wallX) < 3.4) {
        box(dg, wallX, (h + 3.5) / 2, d / 2 + 1.05, 0.4, h - 3.5, 2.1, 0xEFECE4);
      } else {
        box(dg, wallX, h / 2, d / 2 + 1.05, 0.4, h, 2.1, 0xEFECE4);
      }
      for (let fl = 1; fl < 6; fl++) {
        const fy = fl * 3.18 + 0.7;
        box(dg, bx, fy, d / 2 + 0.98, 4.3, 1.12, 1.85, 0xDBD6CE);
        if ((b + fl) % 2 === 0) box(dg, bx + ((fl % 3) - 1) * 0.85, fy + 0.96, d / 2 + 1.4, 0.62, 0.82, 0.1, clothCols[(b + fl) % clothCols.length], { cast: false });
      }
    }
    replaceAtCloseRange('dorms', ...dg.children.slice(start));
  }
  if (nameText) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 11.5),
      MAT(0xFFFFFF, { map: makeSignTex([nameText], { bg: '#CC8A7B', fg: '#784636', vertical: true, font: 'bold 88px "Songti SC", serif', cw: 180, ch: 560 }) })
    );
    sign.position.set(w / 2 + 0.14, 9.5, 0); sign.rotation.y = Math.PI / 2; dg.add(sign);
  }
  return dg;
}

// 文凰居整体稳落 Tier 4 高台内侧（四角距草坡边缘留足 4m+ 坚实平台，彻底杜绝悬空！）
makeDormBuilding(lifeGroup, -232, -102, 44, 15.5, 0.20, '文凰居');
makeDormBuilding(lifeGroup, -244, -12, 82, 16.5, Math.PI / 2, '栖梧居');
// 栖梧居门前整洁连续林荫绿带 + 贯通直连单元大门的石板步道（告别断开拼块与长在路中的棕榈树！）
box(lifeGroup, -226, Y_LIFE - 0.02, -12, 13.5, 0.12, 62, 0x8EA87C, { cast: false });
addRoad(-223.5,-12,21.5,5.2,Y_LIFE); // 正门横通环溪路步道
addRoad(-231.5,-12,3.2,62,Y_LIFE); // 沿楼纵向连续人行步道

// 西北角高台「超市」
makeBlock(lifeGroup, { x: -246, z: 44, w: 20, h: 7.4, d: 15, baseY: Y_LIFE, floors: 2, cols: 5, wall: '#F0EBE2', win: '#637F91', stripe: '#C6886C', stripeH: 0.20 });

// 文凤居（坐落 Tier 4 南缘高台，下望 2025 新综合楼，石梯顶底设清晰石板步道直通宿舍单元门与英才路！）
makeDormBuilding(lifeGroup, -216, 73, 66, 16.5, 0.22, '文凤居');
addSolidStairs(lifeGroup, { x: -206, z: 94, baseY: Y_AUX, width: 8.5, steps: 16, totalH: Y_LIFE - Y_AUX, depth: 8.0, dirX: 0, dirZ: 1, color: 0xDDD6C8 });
addRoad(-210,87.5,19,12.6,Y_LIFE); // 贯通文凤居大门与石梯顶部
addRoad(-206,106.5,8.6,9,Y_AUX);

// 2025 建成投用「新建综合楼（9407.55㎡）」——坐落 Tier 3（9.00）原「怡园」地块，背倚文凤居高台！
const zhl = new THREE.Group(); zhl.position.set(-168, Y_AUX, 108); lifeGroup.add(zhl);
box(zhl, 0, 0.08, 15, 58, 0.16, 20, 0xE2DBD0, { cast: false });
makeBlock(zhl, { lod: 'zhl', x: 0, z: 0, w: 54, h: 18.2, d: 18, baseY: 0, floors: 5, cols: 12, wall: '#EDE6D8', win: '#4C6274', stripe: '#C4775E', stripeH: 0.18 });
for (let vx = -22; vx <= 22; vx += 8.8) replaceAtCloseRange('zhl',box(zhl, vx, 9.1, 9.14, 2.1, 18.2, 0.34, 0xC67B62));
box(zhl, 0, 4.1, 12.0, 22, 0.85, 5.6, 0x52575E);
addSnowBox(zhl,0,4.59,12,21.96,.16,5.57);
for (const px of [-8.5, -2.8, 2.8, 8.5]) cyl(zhl, px, 2.0, 14.2, 0.36, 0.36, 4.0, 0xE6E0D4, { seg: 10 });

registerClickable(lifeGroup, {
  title: '高台生活区：沁馨苑食堂 · 学生公寓 · 2025 新综合楼',
  filter: F.life,
  note: '依山高台上的沁馨苑食堂与文凰居、栖梧居、文凤居学生公寓，沿环溪路上坡可达。',
  pinName: '沁馨苑 · 学生公寓', pinPos: [-156, Y_LIFE + 22, -130], pinColor: '#568A7C', priority: 9, tier: 1,
});
registerClickable(zhl, {
  title: '2025 新建综合楼（原怡园地块）· 文凤居',
  filter: F.life,
  note: '2025 年投用的五层新建综合楼，位于原怡园地块，紧邻文凤居与篮球场。',
  pinName: '2025 新综合楼', pinPos: [-168, Y_AUX + 24, 108], pinColor: '#B56652', priority: 8, tier: 1,
});

/* ============================================================================
   10. 体育运动区：400米标准跑道 + 雾蓝麦黄 2026 看台 + 优雅流线型香槟银白波浪体育馆！
   ============================================================================ */
const sportsGroup = new THREE.Group(); campus.add(sportsGroup);

const trackMesh = new THREE.Mesh(
  new THREE.BoxGeometry(108, 0.2, 168),
  new THREE.MeshStandardMaterial({ map: makeTrack400Tex(), roughness: 0.90 })
);
trackMesh.position.set(100, GROUND_Y + 0.08, 88); trackMesh.receiveShadow = true; sportsGroup.add(trackMesh);
// 冬雪天 400 米足球场内场草坪银装覆雪层
addSnowBox(sportsGroup, 100, GROUND_Y + 0.22, 88, 62, 0.08, 108, { mat: snowSoftMat });
for (const gz of [43, 133]) {
  box(sportsGroup, 95, GROUND_Y + 1.5, gz, 0.22, 2.8, 0.22, 0xF5F4F0);
  box(sportsGroup, 105, GROUND_Y + 1.5, gz, 0.22, 2.8, 0.22, 0xF5F4F0);
  box(sportsGroup, 100, GROUND_Y + 2.85, gz, 10.2, 0.22, 0.22, 0xF5F4F0);
}

// 2026 雾霾湖蓝 + 麦穗暖黄分段露天看台 + 端庄花岗岩五环主席台（柔和莫兰迪质感！）
const stand = new THREE.Group(); stand.position.set(40, GROUND_Y, 88); sportsGroup.add(stand);
replaceAtCloseRange('stand',box(stand, 0.8, 1.25, 0, 8.6, 2.5, 22, 0xDDD8CE, { edge: true }));
// 2026 贡嘎杯 4K 实拍确认：主席台正面白瓷砖矮墙镶嵌五色奥运五环装饰！
[
  [-2.6, 1.56, 0x2F70B3], [0, 1.56, 0x2A2D32], [2.6, 1.56, 0xC83E37],
  [-1.3, 1.02, 0xD8A73A], [1.3, 1.02, 0x3A8A57],
].forEach(([rz, ry, rc]) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 20), MAT(rc, { roughness: 0.45, metalness: 0.25 }));
  ring.position.set(5.18, ry, rz); ring.rotation.y = Math.PI / 2; stand.add(ring);
});
addSolidStairs(stand, { x: 1.2, z: -11.0, baseY: 0, width: 3.4, steps: 6, totalH: 2.5, depth: 3.8, dirX: 0, dirZ: -1, color: 0xA46256, rails: false });
addSolidStairs(stand, { x: 1.2, z: 11.0, baseY: 0, width: 3.4, steps: 6, totalH: 2.5, depth: 3.8, dirX: 0, dirZ: 1, color: 0xA46256, rails: false });
const stageWall = new THREE.Mesh(
  new THREE.PlaneGeometry(17.6, 4.0),
  MAT(0xFFFFFF, { map: makeSignTex(['四川省蓬溪中学 · 主运动场', '更快 · 更高 · 更强 · 更团结'], { bg: '#3E5E82', fg: '#F5EFE2', border: '#D4B46A', font: 'bold 48px "Songti SC", serif', cw: 900, ch: 200 }) })
);
stageWall.position.set(-2.6, 4.5, 0); stageWall.rotation.y = Math.PI / 2; stand.add(stageWall);
// 足球场主席台三根大旗杆（实拍 px_track_2026 实锤：全校周一升旗仪式、集会与出征在此举行！）
const trackChinaFlagTopY = 2.5 + 13.6 - 0.82;
const trackChinaFlagBotY = 2.5 + 4.4;
let trackChinaFlag = null;
[[-2.8, 11.6, blueFlagMat], [0, 13.6, chinaFlagMat], [2.8, 11.6, whiteFlagMat]].forEach(([fz, fh, fm], fi) => {
  cyl(stand, -2.0, 2.5 + fh / 2, fz, 0.06, 0.10, fh, 0xE6E8EA, { seg: 8, matOpts: { metalness: 0.62, roughness: 0.28 } });
  sphere(stand, -2.0, 2.5 + fh + 0.14, fz, 0.16, 0xE2BA4E, { matOpts: { metalness: 0.65, roughness: 0.25 } });
  const fl = addAnimatedFlag(stand, -2.0, 2.5 + fh - 0.82, fz, 2.6, 1.72, fm, { dirX: 0, dirZ: 1 });
  if (fi === 1) trackChinaFlag = fl;
});
const standSegs = [
  [-52, 16, 0xD4B364], [-34, 16, 0x5A83A8], [-20.5, 7, 0xD4B364],
  [20.5, 7, 0x5A83A8], [34, 16, 0xD4B364], [52, 16, 0x5A83A8],
];
standSegs.forEach(([sz, slen, col]) => {
  box(stand, -3.02, 1.75, sz, 4.14, 3.5, slen, 0xE2DDD3);
  for (let st=0;st<5;st++) {
    const x=-0.4+st*1.05, top=3.19-st*.60;
    box(stand,x,top/2,sz,1.055,top,slen-.35,col);
    addSnowBox(stand,x,top+.036,sz,.99,.084,slen-.42);
  }
});

// 1:1 复刻实拍「马鞍双翼四飘带波浪」多功能体育馆（高踞看台上方 Tier 2 = 5.40 独立台地！）
const gym = new THREE.Group(); gym.position.set(-4, Y_MID, 122); sportsGroup.add(gym);
// 洁净白灰花岗岩大基座平台 + 白色围栏
box(gym, 0, 1.6, 0, 62, 3.2, 86, 0xE6E2DA, { edge: true });
box(gym, 30.8, 3.7, 0, 0.22, 1.0, 85.6, 0xD8D6D0);
box(gym, -30.8, 3.7, 0, 0.22, 1.0, 85.6, 0xD8D6D0);

function roundedRectLoop(hx, hz, rad, segPerCorner = 12) {
  const pts = [];
  const r = Math.min(rad, hx * 0.45, hz * 0.45);
  const corners = [
    [hx - r, hz - r, 0, Math.PI * 0.5],
    [-(hx - r), hz - r, Math.PI * 0.5, Math.PI],
    [-(hx - r), -(hz - r), Math.PI, Math.PI * 1.5],
    [hx - r, -(hz - r), Math.PI * 1.5, Math.PI * 2],
  ];
  for (const [cx, cz, a0, a1] of corners) {
    for (let i = 0; i < segPerCorner; i++) {
      const a = a0 + (i / segPerCorner) * (a1 - a0);
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  // 长边也要逐段采样，避免只在两个圆角之间按同一高度直连。
  if(segPerCorner!==14)return pts;
  return pts.flatMap(([x,z],i)=>{
    const [ex,ez]=pts[(i+1)%pts.length];
    const n=Math.abs(ez-z)>20?36:1;
    return Array.from({length:n},(_,k)=>[x+(ex-x)*k/n,z+(ez-z)*k/n]);
  });
}

// 9K 实拍核心马鞍波浪曲线：正中（z=0）柔美下凹，南北双翼（|z|→hz）优雅高高飞翘！
const gymWaveOffset = (z, hz, amp = 1.0) => {
  const u = Math.min(1, Math.abs(z) / hz);
  return (4.5 * Math.pow(u, 1.85) - 2.65 * Math.cos(u * Math.PI * 0.5)) * amp;
};

function makeWaveRibbonMesh(hx, hz, rad, yBase, bandH, amp, mat) {
  const outer = roundedRectLoop(hx, hz, rad, 14);
  const inner = roundedRectLoop(hx - 1.5, hz - 1.5, Math.max(2, rad - 1.2), 14);
  const n = outer.length;
  const pos = [], uvs = [], idx = [];
  const addQuad = (a, b, c, d, u0, u1) => {
    const base = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [ox0, oz0] = outer[i], [ox1, oz1] = outer[j];
    const [ix0, iz0] = inner[i], [ix1, iz1] = inner[j];
    const dy0 = gymWaveOffset(oz0, hz, amp), dy1 = gymWaveOffset(oz1, hz, amp);
    const yb0 = yBase + dy0, yt0 = yb0 + bandH;
    const yb1 = yBase + dy1, yt1 = yb1 + bandH;
    const u0 = (i / n) * 8, u1 = ((i + 1) / n) * 8;
    // 外立面铝板飘带
    addQuad([ox0, yb0, oz0], [ox1, yb1, oz1], [ox1, yt1, oz1], [ox0, yt0, oz0], u0, u1);
    // 顶部收边厚沿
    addQuad([ox0, yt0, oz0], [ox1, yt1, oz1], [ix1, yt1, iz1], [ix0, yt0, iz0], u0, u1);
    // 底部悬挑暗影底沿
    addQuad([ix0, yb0, iz0], [ix1, yb1, iz1], [ox1, yb1, oz1], [ox0, yb0, oz0], u0, u1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// 底层深邃蓝灰玻璃幕墙核心筒（无缝托起波浪飘带，竖肋严格贴合核心筒外缘绝不脱节悬空！）
const metalTex = makeMetalPanelTex('#D8DCDE');
const glassCoreMat = MAT(0x2F4352, { roughness: 0.22, metalness: 0.34, side: THREE.DoubleSide });
gym.add(makeWaveRibbonMesh(24.8, 35.8, 6.5, 3.2, 12.2, 0.42, glassCoreMat));
const glassPts = roundedRectLoop(24.82, 35.82, 6.5, 6);
glassPts.forEach(([gx, gz]) => replaceAtCloseRange('gym',box(gym, gx, 6.6, gz, 0.18, 6.8, 0.18, 0xC8CED2, { cast: false })));

// 四道逐层向外优雅展开、随马鞍波浪飞扬的银白铝板飘带 + 层间深邃阴影凹槽！
const darkSlotMat = MAT(0x404952, { roughness: 0.72, side: THREE.DoubleSide });
const ribbonSpecs = [
  { hx: 26.2, hz: 37.2, rad: 7.2, y: 8.6,  h: 2.35, amp: 0.88, col: 0xCDD2D6 },
  { hx: 27.6, hz: 38.8, rad: 7.8, y: 11.4, h: 2.45, amp: 0.94, col: 0xD8DCE0 },
  { hx: 29.1, hz: 40.4, rad: 8.4, y: 14.3, h: 2.55, amp: 1.00, col: 0xE2E5E8 },
  { hx: 30.6, hz: 42.0, rad: 9.0, y: 17.3, h: 2.75, amp: 1.06, col: 0xECEEEF },
];
ribbonSpecs.forEach((rb, i) => {
  if (i > 0) gym.add(makeWaveRibbonMesh(rb.hx - 0.8, rb.hz - 0.8, rb.rad - 0.4, rb.y - 0.55, 0.65, rb.amp * 0.96, darkSlotMat));
  gym.add(makeWaveRibbonMesh(rb.hx, rb.hz, rb.rad, rb.y, rb.h, rb.amp, MAT(rb.col, { map: metalTex, roughness: 0.38, metalness: 0.26, side: THREE.DoubleSide })));
});

// 贴合最上层马鞍波浪曲线的双曲银白屋面（两端飞翘、中央微拱，无缝封顶！）
{
  const topLoop = roundedRectLoop(30.4, 41.8, 8.8, 14);
  const rings = 5, n = topLoop.length;
  const pos = [], idx = [];
  for (let r = 0; r <= rings; r++) {
    const s = r / rings; // 0 = center, 1 = outer rim
    for (let i = 0; i < n; i++) {
      const x = topLoop[i][0] * s;
      const z = topLoop[i][1] * s;
      const rimY = 17.3 + 2.75 + gymWaveOffset(z, 42.0, 1.06);
      const archLift = (1 - s * s) * 1.9;
      pos.push(x, rimY + archLift, z);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = r * n + i, b = r * n + j, c = (r + 1) * n + j, d = (r + 1) * n + i;
      idx.push(a, c, b, a, d, c);
    }
  }
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  roofGeo.setIndex(idx);
  roofGeo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(roofGeo, MAT(0xE8EAEB, { roughness: 0.46, metalness: 0.16, side: THREE.DoubleSide }));
  roofMesh.castShadow = true; roofMesh.receiveShadow = true;
  gym.add(roofMesh);
  // 在双曲面边缘向内收边，消除冬雪与檐口间的透光缝。
  const cap=roofGeo.clone(), a=cap.attributes.position;
  for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)+(i>=rings*n?0.018:0.21));
  // 沿屋面一周落到原壳内，封闭雪层断面。
  const skirt=Array.from(a.array), faces=Array.from(cap.index.array);
  for(let i=0;i<n;i++){
    const j=rings*n+i,k=rings*n+(i+1)%n;
    skirt.push(a.getX(j),a.getY(j)-.09,a.getZ(j));
    faces.push(j,k,j+n,j+n,k,k+n);
  }
  cap.setAttribute('position',new THREE.Float32BufferAttribute(skirt,3));
  cap.setIndex(faces);
  cap.computeVertexNormals();
  addSnowMesh(gym,cap,0,0,0);
}

// 2021–2026 现状实拍确认的东立面金色「体育馆」三字（置于最上层飘带正中波谷上沿！）
const gymSign = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 2.7),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['体  育  馆'], { fg: '#C4A252', transparent: true, font: 'bold 96px "Songti SC", "STSong", serif', cw: 880, ch: 150 }), transparent: true })
);
gymSign.position.set(30.9, 16.05, 0); gymSign.rotation.y = Math.PI / 2; gym.add(gymSign);

// 体育馆南侧三座大楼梯（顶高精确齐平基座 3.20m，不凸起绊脚）+ 三座实体玻璃门厅大厅无缝直连体育馆核心筒 z=35.8！
addSolidStairs(gym, { x: -16, z: 43, baseY: 0, width: 10.2, steps: 9, totalH: 3.2, depth: 7.4, dirX: 0, dirZ: 1, color: 0xC6C2BA });
addSolidStairs(gym, { x: 0,   z: 43, baseY: 0, width: 11.4, steps: 9, totalH: 3.2, depth: 7.4, dirX: 0, dirZ: 1, color: 0xC6C2BA });
addSolidStairs(gym, { x: 16,  z: 43, baseY: 0, width: 10.2, steps: 9, totalH: 3.2, depth: 7.4, dirX: 0, dirZ: 1, color: 0xC6C2BA });
// 东/中/西三处入口各建 5.0m 深实体突前门厅大厅（从核心筒内 z=35.2 直通门面 z=40.2，两侧深蓝玻璃幕墙 + 银灰铝框 + 挑檐雨棚，360° 无悬空脱节！）
const lobbyGlassMat = MAT(0x3B5466, { roughness: 0.22, metalness: 0.32 });
[
  { gx: -16, w: 8.6 },
  { gx: 0,   w: 9.4 },
  { gx: 16,  w: 8.6 },
].forEach(({ gx, w }) => {
  // 门厅实体箱体与两侧玻璃幕墙（深嵌体育馆主体 0.6m 至 z=35.2，前抵 z=40.2）
  box(gym, gx, 5.05, 37.7, w, 3.7, 5.0, 0xDDE1E5, { edge: true });
  box(gym, gx - w * 0.5 - 0.03, 5.05, 37.8, 0.08, 3.0, 4.2, 0, { mat: lobbyGlassMat, cast: false });
  box(gym, gx + w * 0.5 + 0.03, 5.05, 37.8, 0.08, 3.0, 4.2, 0, { mat: lobbyGlassMat, cast: false });
  // 顶部现代大挑檐雨棚（延伸至 z=41.8）与落地钢柱
  box(gym, gx, 7.05, 38.6, w + 1.2, 0.36, 6.4, 0xE6E9EC);
  for (const px of [gx - w * 0.5 - 0.15, gx + w * 0.5 + 0.15]) {
    cyl(gym, px, 5.08, 41.3, 0.16, 0.18, 3.76, 0x8A9096, { seg: 8 });
  }
});
box(gym, 0, -0.04, 55, 42, 0.24, 9.2, 0xE6E0D6);
for (let sx = -18; sx <= 18; sx += 4.5) stoneBall(gym, sx, 58, 0.08);
box(gym, 22, 0.25, 53, 11, 0.50, 4.2, 0xC89652);
tree(gym, 26, 53, { baseY: 0.50, palm: true, h: 1.8 });

// 室外 4 片篮球场（Tier 3 = 9.00）+ 标准泳池与双圆戏水池（过渡台地 Tier 2.5 = 6.20）
const bballFloor = new THREE.Mesh(
  new THREE.BoxGeometry(72, 0.14, 52),
  new THREE.MeshStandardMaterial({ map: makeBasketballTex(2, 2, '#689688', '#BD6D5A'), roughness: 0.88 })
);
bballFloor.position.set(-92, Y_AUX + 0.08, 100); bballFloor.receiveShadow = true; sportsGroup.add(bballFloor);
// 8 座专业篮球架（斜探挑臂 + 白板红边框与红瞄准方框 + 橙红金属篮圈 + 白色锥形编织篮网！）
{
  const hoopPoleMat = MAT(0x4A5058, { roughness: 0.45, metalness: 0.35 });
  const boardTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF8F4'; ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#C83A32'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 120, 88);
    ctx.lineWidth = 4; ctx.strokeRect(42, 42, 44, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const boardMat = MAT(0xFFFFFF, { map: boardTex, roughness: 0.35 });
  const rimMat = MAT(0xE05A2B, { roughness: 0.32, metalness: 0.55 });
  const netMat = MAT(0xFAF8F3, { roughness: 0.85, wireframe: true });
  const netGeo = new THREE.CylinderGeometry(0.26, 0.16, 0.48, 8, 2, true);
  const rimGeo = new THREE.TorusGeometry(0.28, 0.032, 6, 14);
  const buildHoop = (x, z, dirX) => {
    const hg = new THREE.Group(); hg.position.set(x, Y_AUX + 0.14, z); sportsGroup.add(hg);
    box(hg, 0, 0.32, 0, 0.72, 0.64, 0.72, 0x3D434A); // 底座配重箱
    cyl(hg, 0, 1.85, 0, 0.10, 0.12, 3.1, 0, { mat: hoopPoleMat, seg: 6 }); // 主立柱
    box(hg, dirX * 0.65, 3.22, 0, 1.35, 0.14, 0.14, 0, { mat: hoopPoleMat, rz: dirX * 0.16 }); // 斜探挑臂
    box(hg, dirX * 1.25, 3.35, 0, 0.10, 1.18, 1.80, 0, { mat: boardMat }); // 专业红框篮板
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(dirX * 1.54, 3.04, 0); hg.add(rim);
    const net = new THREE.Mesh(netGeo, netMat);
    net.position.set(dirX * 1.54, 2.78, 0); hg.add(net);
  };
  [[-122, 1], [-94, -1], [-89, 1], [-62, -1]].forEach(([bx, dir]) => {
    buildHoop(bx, 88, dir);
    buildHoop(bx, 112, dir);
  });
}
box(sportsGroup, -94, Y_POOL + 0.12, 160, 68, 0.24, 42, 0xE4DDD2, { cast: false });
// 露天标准泳池 + 双圆戏水池：盛夏满池镜面倒影 / 春秋浅水飘花落叶 / 冬雪抽干露褪色浅蓝瓷砖雪底！
const poolDryMat = MAT(0xB8CDD6, { roughness: 0.88 });
const poolDryFloor = box(sportsGroup, -108, Y_POOL + 0.21, 160, 27.6, 0.06, 33.6, 0, { mat: poolDryMat, cast: false });
poolDryFloor.visible = false;
addSnowBox(sportsGroup, -108, Y_POOL + 0.28, 160, 26.8, 0.08, 32.8, { mat: snowSoftMat });
const poolWaterMat = makeReflectWaterMat({ baseMap: makePoolTex(), tint: 0x4EA4BE, reflectMin: 0.26, reflectMax: 0.78, waveAmp: 0.010, waveFreq: 0.62 });
const poolPlaneGeo = new THREE.PlaneGeometry(28, 34); poolPlaneGeo.rotateX(-Math.PI / 2);
const mainPool = new THREE.Mesh(poolPlaneGeo, poolWaterMat);
mainPool.position.set(-108, Y_POOL + 0.29, 160); sportsGroup.add(mainPool);
waterReflectMeshes.push(mainPool);

const roundPoolMat = makeReflectWaterMat({ tint: 0x5AB2C8, reflectMin: 0.26, reflectMax: 0.78, waveAmp: 0.010, waveFreq: 0.70 });
const rpGeo1 = new THREE.CircleGeometry(7.6, 26); rpGeo1.rotateX(-Math.PI / 2);
const rp1 = new THREE.Mesh(rpGeo1, roundPoolMat); rp1.position.set(-78, Y_POOL + 0.29, 154); sportsGroup.add(rp1);
const rpGeo2 = new THREE.CircleGeometry(5.4, 24); rpGeo2.rotateX(-Math.PI / 2);
const rp2 = new THREE.Mesh(rpGeo2, roundPoolMat); rp2.position.set(-67, Y_POOL + 0.29, 166); sportsGroup.add(rp2);
waterReflectMeshes.push(rp1, rp2);
const rpDry1 = cyl(sportsGroup, -78, Y_POOL + 0.21, 154, 7.5, 7.5, 0.06, 0, { mat: poolDryMat, seg: 24, cast: false }); rpDry1.visible = false;
const rpDry2 = cyl(sportsGroup, -67, Y_POOL + 0.21, 166, 5.3, 5.3, 0.06, 0, { mat: poolDryMat, seg: 20, cast: false }); rpDry2.visible = false;
addSnowMesh(sportsGroup, new THREE.CylinderGeometry(7.2,7.2,0.06,22), -78, Y_POOL + 0.265, 154, { mat: snowSoftMat });
addSnowMesh(sportsGroup, new THREE.CylinderGeometry(5,5,0.06,20), -67, Y_POOL + 0.265, 166, { mat: snowSoftMat });

// 注入蓬溪两处水体（怀昔园跪象池 + 露天泳池）四季联动！
applyWaterSeason = (season) => {
  const isWin = season === 'winter';
  const isSpring = season === 'spring';
  const isAutumn = season === 'autumn';
  // 怀昔园跪象池：冬结冰、夏荷叶满塘、春秋飘花/金叶
  pond.visible = !isWin;
  pondIce.visible = isWin;
  pondPads.forEach((m) => { m.visible = !isWin; });
  pondWaterMat.uniforms.uTint.value.setHex(isAutumn ? 0x4A7266 : (isSpring ? 0x46887D : 0x3D7A72));
  pondFloaterItems.forEach((fm, idx) => {
    fm.visible = isSpring || isAutumn;
    if (isSpring) fm.material.color.setHex(idx % 2 === 0 ? 0xF59AB2 : 0xFFE6EE);
    else if (isAutumn) fm.material.color.setHex(idx % 2 === 0 ? 0xE8B43C : 0xD66B36);
  });
  // 露天泳池与双圆戏水池：冬抽干露瓷砖雪底，其余三季满池镜面倒影
  mainPool.visible = !isWin; rp1.visible = !isWin; rp2.visible = !isWin;
  poolDryFloor.visible = isWin; rpDry1.visible = isWin; rpDry2.visible = isWin;
};

// 全校主楼防穿模碰撞盒（保留全部斜坡与石梯步通道！）
[
  [44, 113, -96, -80],   // 勤政楼主楼
  [112, 132, -92, -72],  // 勤政楼东翼
  [30, 44, -95, -80],    // 天象馆
  [-68, 7, -99, -85],    // 文昌 A 栋
  [-68, 7, -71, -57],    // 文昌 B 栋
  [-68, 7, -45, -31],    // 文昌 C 栋
  [-68, 7, -19, -5],     // 文昌 D 栋
  [-68, 7, 13, 27],      // 文昌 E 栋
  [-201, -112, 13, 27],  // 明谦楼
  [-201, -112, -33, -19],// 文杰楼
  [-192, -118, -98, -81],// 逸夫楼
  [-190, -130, -146, -122], // 沁馨苑食堂
  [-256, -208, -115, -89],  // 文凰居（已整体稳落 Tier 4 高台）
  [-254, -234, -55, 31],    // 栖梧居
  [-250, -182, 63, 83],     // 文凤居
  [-196, -140, 98, 118],    // 2025 新综合楼
  [-4.6,6.6,-99,27], [0.5,10.6,-47.5,-28.5],
  [-36, 28, 78, 162.4],       // 多功能体育馆
  [34, 46, 28, 71], [34,46,105,148], [34,38,71,105],        // 看台与主席台
  [-123, -93, 142, 178],    // 露天泳池池区
  [-152, -122, -65, -47],   // 跪象池水域
].forEach((b) => addWalkCollider(...b));

// 全校 24 处 48 扇 1:1 像素级对齐双扇外推活动窗（与立面贴图色调完全融合、精准对齐长短轴列数、彻底清除错位怪窗！）
{
  const wFrameMat = MAT(0xECE8DF, { roughness: 0.56 });
  const wHoleMat = MAT(0x233442, { roughness: 0.88 });
  const wTopGlassMat = MAT(0x527285, { roughness: 0.18, metalness: 0.20 });
  const wPaneMat = MAT(0x5E7E91, { roughness: 0.16, metalness: 0.22, transparent: true, opacity: 0.80, side: THREE.DoubleSide });
  const addAlignedSwingWin = ({ x, z, baseY, w, h, d, floors, cols, stripeH = 0.26 }, face, floorFromBottom, colIdx, primarySide = 'left', phase = 0, keepWinterCrack = false) => {
    const isEnd = face === 'east' || face === 'west';
    const isLongZ = d > w * 1.15;
    const faceCols = isEnd
      ? (isLongZ ? cols : Math.max(2, Math.min(12, Math.round(cols * (d / w)))))
      : (isLongZ ? Math.max(2, Math.min(12, Math.round(cols * (w / d)))) : cols);
    const faceSpan = isEnd ? d : w;
    const W = 512, H = 256, fh = H / floors, cw = W / faceCols;
    const px = Math.min(4.2, Math.max(1.2, cw * 0.12));
    const pyTop = 5.5, pyBot = stripeH ? fh * stripeH + 2.5 : 6.5;
    const fTop = floors - 1 - floorFromBottom;
    const wx = colIdx * cw + px, ww = Math.max(3, cw - px * 2);
    const wy = fTop * fh + pyTop, wh = Math.max(8, fh - pyTop - pyBot);
    const uC = (wx + ww * 0.5) / W, vC = 1 - (wy + wh * 0.5) / H;
    const winW = faceSpan * (ww / W), winH = h * (wh / H), cy = baseY + h * vC;
    let cx = x, cz = z, rotY = 0;
    const offU = uC - 0.5;
    if (face === 'south')      { cx = x + w * offU; cz = z + d * 0.5; rotY = 0; }
    else if (face === 'north') { cx = x - w * offU; cz = z - d * 0.5; rotY = Math.PI; }
    else if (face === 'east')  { cx = x + w * 0.5;  cz = z - d * offU; rotY = Math.PI / 2; }
    else                       { cx = x - w * 0.5;  cz = z + d * offU; rotY = -Math.PI / 2; }

    const base = new THREE.Group(); base.position.set(cx, cy, cz); base.rotation.y = rotY;
    const fT = 0.065, topBandH = winH * 0.24, mainH = winH - topBandH;
    const mainCY = -topBandH * 0.5, topCY = winH * 0.5 - topBandH * 0.5, barY = winH * 0.5 - topBandH;
    box(base, 0, mainCY, 0.028, winW - fT, mainH - fT * 0.6, 0.02, 0, { mat: wHoleMat, cast: false });
    box(base, 0, topCY, 0.030, winW - fT, Math.max(0.10, topBandH - fT), 0.02, 0, { mat: wTopGlassMat, cast: false });
    box(base, 0, winH * 0.5 - fT * 0.5, 0.048, winW, fT, 0.07, 0, { mat: wFrameMat, cast: false });
    box(base, 0, -winH * 0.5 + fT * 0.5, 0.048, winW, fT, 0.07, 0, { mat: wFrameMat, cast: false });
    box(base, -winW * 0.5 + fT * 0.5, 0, 0.048, fT, winH, 0.07, 0, { mat: wFrameMat, cast: false });
    box(base,  winW * 0.5 - fT * 0.5, 0, 0.048, fT, winH, 0.07, 0, { mat: wFrameMat, cast: false });
    box(base, 0, barY, 0.052, winW, fT * 0.85, 0.07, 0, { mat: wFrameMat, cast: false });

    const sashW = (winW - fT * 1.4) * 0.5, sashH = mainH - fT * 0.8, bT = 0.052;
    const buildLeaf = (isLeft) => {
      const piv = new THREE.Group();
      const hingeX = isLeft ? -(winW * 0.5 - fT * 0.7) : (winW * 0.5 - fT * 0.7), dirX = isLeft ? 1 : -1;
      piv.position.set(hingeX, mainCY, 0.062);
      const scx = dirX * (sashW * 0.5);
      box(piv, scx,  sashH * 0.5 - bT * 0.5, 0, sashW, bT, 0.05, 0, { mat: wFrameMat, cast: false });
      box(piv, scx, -sashH * 0.5 + bT * 0.5, 0, sashW, bT, 0.05, 0, { mat: wFrameMat, cast: false });
      box(piv, dirX * (bT * 0.5), 0, 0, bT, sashH, 0.05, 0, { mat: wFrameMat, cast: false });
      box(piv, dirX * (sashW - bT * 0.5), 0, 0, bT, sashH, 0.05, 0, { mat: wFrameMat, cast: false });
      box(piv, scx, 0, 0, Math.max(0.20, sashW - bT * 1.7), Math.max(0.36, sashH - bT * 1.7), 0.024, 0, { mat: wPaneMat, cast: false });
      base.add(piv); return piv;
    };
    const pivL = buildLeaf(true), pivR = buildLeaf(false);
    campus.add(base);
    const isPrimL = primarySide === 'left';
    openWindows.push(
      { piv: pivL, openDir: -1, phase, restAngle: isPrimL ? 0.65 : 0.24, gustSpeed: 5.0 + (phase % 4) * 1.25, keepWinterCrack: keepWinterCrack && isPrimL },
      { piv: pivR, openDir:  1, phase: phase + 0.8, restAngle: !isPrimL ? 0.65 : 0.22, gustSpeed: 5.4 + ((phase + 1) % 4) * 1.2, keepWinterCrack: keepWinterCrack && !isPrimL }
    );
  };
  const spAdmin = { x: 78, z: -88, baseY: Y_PLAZA, w: 66, h: 17.2, d: 13.5, floors: 5, cols: 16, stripeH: 0.30 };
  // 避开 x=83 的竖向玻璃幕墙柱（col 9），严丝合缝贴齐两侧教室窗格！
  [[1, 3], [2, 6], [3, 12], [2, 14], [4, 4]].forEach(([fl, c], i) => addAlignedSwingWin(spAdmin, 'south', fl, c, i % 2 ? 'right' : 'left', i * 0.7, i === 0));
  const spWcE = { x: 1.0, z: -36, baseY: Y_MID, w: 11.2, h: 13.4, d: 126, floors: 4, cols: 22, stripeH: 0.18 };
  // 避开正中门廊、帆船塔和两座天桥的斜撑，精准对齐文昌前廊东面真实教室窗格！
  [[0, 5], [0, 18], [1, 13], [2, 13], [3, 13]].forEach(([fl, c], i) => addAlignedSwingWin(spWcE, 'east', fl, c, i % 2 ? 'left' : 'right', i * 0.9, i === 1));
  const spWcB = { x: -34, z: -64, baseY: Y_MID, w: 66, h: 17.8, d: 12.6, floors: 5, cols: 14, stripeH: 0.24 };
  const spWcD = { x: -34, z: -12, baseY: Y_MID, w: 66, h: 17.8, d: 12.6, floors: 5, cols: 14, stripeH: 0.24 };
  const spWc5 = { x: -34, z: 20,  baseY: Y_MID, w: 68, h: 17.8, d: 12.8, floors: 5, cols: 14, stripeH: 0.24 };
  [[spWcB, 2, 4], [spWcB, 3, 9], [spWcD, 1, 5], [spWcD, 3, 10], [spWc5, 2, 3], [spWc5, 2, 10]].forEach(([sp, fl, c], i) => addAlignedSwingWin(sp, 'south', fl, c, i % 2 ? 'right' : 'left', i * 1.1));
  const spMq = { x: -158, z: 20,  baseY: Y_AUX, w: 86, h: 18.2, d: 14, floors: 5, cols: 16, stripeH: 0.25 };
  const spWj = { x: -158, z: -26, baseY: Y_AUX, w: 86, h: 18.2, d: 14, floors: 5, cols: 16, stripeH: 0.25 };
  const spYf = { x: -166, z: -90, baseY: Y_AUX, w: 50, h: 17.5, d: 14, floors: 5, cols: 10, stripeH: 0.22 };
  const spZhl = { x: -168, z: 108, baseY: Y_AUX, w: 54, h: 18.2, d: 18, floors: 5, cols: 12, stripeH: 0.18 };
  [[spMq, 1, 4], [spMq, 3, 11], [spWj, 2, 6], [spWj, 3, 12], [spYf, 2, 3], [spYf, 3, 7], [spZhl, 1, 2], [spZhl, 2, 9]].forEach(([sp, fl, c], i) => addAlignedSwingWin(sp, 'south', fl, c, i % 2 ? 'left' : 'right', i * 0.85, i === 2));
}

// 全校 13 处主楼入口真 3D 实心深嵌门斗 + 银框微敞双开玻璃大门（背面/侧面 360° 实心封闭咬合楼体，杜绝单面纸片悬空门框！）
{
  const makeInteriorTex = (isCanteen = false) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, isCanteen ? '#F6E7C8' : '#E9DEC8');
    bg.addColorStop(0.55, isCanteen ? '#EBD5B0' : '#D2C6B2');
    bg.addColorStop(1, isCanteen ? '#C5B8A4' : '#9E9689');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 256);
    if (isCanteen) {
      ctx.fillStyle = '#FFF9E2'; ctx.fillRect(46, 18, 164, 16);
      ctx.fillStyle = '#C4654B'; ctx.fillRect(34, 60, 188, 24);
      ctx.fillStyle = '#FFF3D4'; ctx.fillRect(42, 86, 172, 48);
      for (let wx = 54; wx <= 184; wx += 44) { ctx.fillStyle = '#E0C69E'; ctx.fillRect(wx, 92, 32, 36); }
      ctx.fillStyle = '#D8CFC2'; ctx.fillRect(32, 152, 192, 84);
      ctx.fillStyle = '#7A8C99';
      ctx.fillRect(52, 166, 60, 22); ctx.fillRect(142, 166, 60, 22);
      ctx.fillRect(42, 198, 72, 24); ctx.fillRect(140, 198, 72, 24);
    } else {
      ctx.fillStyle = '#6A655E'; ctx.fillRect(76, 50, 104, 148);
      ctx.fillStyle = '#9E988E'; ctx.fillRect(88, 62, 80, 126);
      ctx.fillStyle = '#FFF7DC'; ctx.fillRect(98, 20, 60, 14);
      ctx.fillStyle = '#EAE3D6';
      ctx.fillRect(96, 118, 64, 10); ctx.fillRect(96, 134, 64, 10); ctx.fillRect(96, 150, 64, 10);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const hallBackMat = new THREE.MeshStandardMaterial({ map: makeInteriorTex(false), emissive: new THREE.Color(0xFFE5B4), emissiveIntensity: 0.34, roughness: 0.82 });
  const cantBackMat = new THREE.MeshStandardMaterial({ map: makeInteriorTex(true), emissive: new THREE.Color(0xFFEDC2), emissiveIntensity: 0.45, roughness: 0.78 });
  const jambWallMat = MAT(0xDFDAD0, { roughness: 0.84 });
  const frameAlumMat = MAT(0xE2E7EC, { roughness: 0.28, metalness: 0.62 });
  const doorGlassMat = MAT(0x98C6E0, { transparent: true, opacity: 0.44, roughness: 0.10, metalness: 0.22, side: THREE.DoubleSide });
  const addRealisticDoor = ({ x, y, z, rotY = 0, w = 4.2, h = 2.85, depth = 1.25, name, msg, style = 'hall' }) => {
    const dg = new THREE.Group(); dg.position.set(x, y, z); dg.rotation.y = rotY;
    // 真 3D 实心门套外壳（深嵌楼体内部 depth 米：背墙 + 左右实心门垛 + 顶封板 + 落地石材门槛，360° 绝不露空！）
    box(dg, 0, h / 2, -depth + 0.12, w + 0.48, h + 0.24, 0.24, 0, { mat: jambWallMat, cast: false });
    box(dg, -w / 2 - 0.16, h / 2, -depth * 0.5 + 0.08, 0.32, h + 0.24, depth + 0.16, 0, { mat: jambWallMat, cast: false });
    box(dg,  w / 2 + 0.16, h / 2, -depth * 0.5 + 0.08, 0.32, h + 0.24, depth + 0.16, 0, { mat: jambWallMat, cast: false });
    box(dg, 0, h + 0.16, -depth * 0.5 + 0.08, w + 0.64, 0.24, depth + 0.16, 0, { mat: jambWallMat, cast: false });
    box(dg, 0, 0.04, 0.04, w + 0.56, 0.08, 0.42, 0xD2CCC0, { cast: false });
    // 门框铝型材包边
    box(dg, 0, h + 0.06, 0.10, w + 0.34, 0.18, 0.28, 0, { mat: frameAlumMat, cast: false });
    for (const sx of [-w / 2 - 0.09, w / 2 + 0.09]) box(dg, sx, h / 2, 0.10, 0.18, h, 0.28, 0, { mat: frameAlumMat, cast: false });
    // 门洞内景（置于门框内缩 -0.06 处，有实心门套衬底不再穿帮！）
    const backP = new THREE.Mesh(new THREE.PlaneGeometry(w, h), style === 'canteen' ? cantBackMat : hallBackMat);
    backP.position.set(0, h / 2, -0.04); dg.add(backP);
    const leafW = w * 0.48;
    for (const [side, openAng] of [[-1, -0.56], [1, 0.82]]) {
      const piv = new THREE.Group(); piv.position.set(side * (w / 2), 0, 0.18); piv.rotation.y = openAng;
      const cx = -side * (leafW / 2);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.14, h - 0.18), doorGlassMat);
      pane.position.set(cx, h / 2, 0); piv.add(pane);
      box(piv, cx, h - 0.06, 0, leafW, 0.11, 0.06, 0, { mat: frameAlumMat, cast: false });
      box(piv, cx, 0.08, 0, leafW, 0.15, 0.06, 0, { mat: frameAlumMat, cast: false });
      box(piv, cx, h * 0.42, 0, leafW - 0.08, 0.09, 0.06, 0, { mat: frameAlumMat, cast: false });
      box(piv, -side * (leafW - 0.05), h / 2, 0, 0.10, h, 0.06, 0, { mat: frameAlumMat, cast: false });
      cyl(piv, -side * (leafW - 0.20), h * 0.46, 0.08, 0.025, 0.025, 0.56, 0, { mat: frameAlumMat, seg: 6, cast: false });
      dg.add(piv);
    }
    campus.add(dg);
    buildingDoors.push({ x, z, name, msg });
  };
  // 全部 13 处大门坐标与各自建筑实心墙面/实体门斗 0.00m 精准咬合！
  addRealisticDoor({ x: 76.0,   y: Y_PLAZA + 0.12, z: -81.20, rotY: 0,           w: 5.2, h: 3.1, depth: 1.4, name: '勤政楼 · 校史馆', msg: '🚪 已到勤政楼一楼校史陈列馆大门！室内展厅暂未开放，点下方可看校史馆实拍照片～' });
  addRealisticDoor({ x: 10.62,  y: Y_MID + 2.90,   z: -38.00, rotY: Math.PI / 2, w: 6.2, h: 3.2, depth: 1.4, name: '文昌大楼门厅',   msg: '🚪 已到文昌大楼正门大厅！室内教室暂未开放漫步，点下方可翻看文昌课堂实拍～' });
  addRealisticDoor({ x: -111.75,y: Y_AUX + 0.72,   z: 20.00,  rotY: Math.PI / 2, w: 4.0, h: 2.75,depth: 1.4, name: '明谦楼实验楼',   msg: '🚪 已到明谦楼（实验楼）大门口！室内实验室暂未开放，点下方可看实验楼实拍～' });
  addRealisticDoor({ x: -111.75,y: Y_AUX + 0.72,   z: -26.00, rotY: Math.PI / 2, w: 4.0, h: 2.75,depth: 1.4, name: '文杰楼信息楼',   msg: '🚪 已到文杰楼（信息楼）大门口！室内暂未开放，点下方可看信息楼实拍～' });
  addRealisticDoor({ x: -127.50,y: Y_AUX + 0.12,   z: -81.66, rotY: 0,           w: 4.6, h: 3.0, depth: 1.4, name: '逸夫楼艺术中心', msg: '🚪 已到逸夫楼艺术教学中心玻璃门厅！室内暂未开放，点下方可看实拍～' });
  addRealisticDoor({ x: -156.00,y: Y_LIFE + 0.12,  z: -122.10,rotY: 0,           w: 6.0, h: 3.2, depth: 1.6, name: '沁馨苑食堂',     msg: '🚪 已到高台沁馨苑食堂大门！里面打菜窗口热气腾腾，目前暂不支持进室内干饭～', style: 'canteen' });
  addRealisticDoor({ x: -230.18,y: Y_LIFE + 0.10,  z: -93.02, rotY: 0.20,        w: 4.2, h: 2.85,depth: 1.5, name: '文凰居公寓',     msg: '🚪 已到文凰居学生公寓门厅！宿管阿姨值班中，暂不支持进宿舍室内～' });
  addRealisticDoor({ x: -234.34,y: Y_LIFE + 0.10,  z: -12.00, rotY: Math.PI / 2, w: 4.4, h: 2.85,depth: 1.5, name: '栖梧居公寓',     msg: '🚪 已到栖梧居学生公寓大门！暂不支持进寝室室内，点下方可看生活区实拍～' });
  addRealisticDoor({ x: -213.88,y: Y_LIFE + 0.10,  z: 82.42,  rotY: 0.22,        w: 4.2, h: 2.85,depth: 1.5, name: '文凤居公寓',     msg: '🚪 已到文凤居学生公寓大门！暂不支持进宿舍室内～' });
  addRealisticDoor({ x: -168.00,y: Y_AUX + 0.08,   z: 117.04, rotY: 0,           w: 5.2, h: 3.1, depth: 1.4, name: '2025 新综合楼',  msg: '🚪 已到 2025 新建综合楼正门雨棚下！目前仅开放室外校园漫步～' });
  addRealisticDoor({ x: -20.00, y: Y_MID + 3.20,   z: 162.22, rotY: 0,           w: 5.4, h: 3.15,depth: 1.6, name: '体育馆西侧主入口', msg: '🚪 已到多功能体育馆西侧主入口玻璃大厅！室内球馆暂未开放～' });
  addRealisticDoor({ x: -4.00,  y: Y_MID + 3.20,   z: 162.22, rotY: 0,           w: 5.8, h: 3.20,depth: 1.6, name: '多功能体育馆',   msg: '🚪 已到马鞍波浪体育馆正大门！室内实木篮球场暂未开放，点下方可看体育馆内景实拍～' });
  addRealisticDoor({ x: 12.00,  y: Y_MID + 3.20,   z: 162.22, rotY: 0,           w: 5.4, h: 3.15,depth: 1.6, name: '体育馆东侧主入口', msg: '🚪 已到多功能体育馆东侧主入口玻璃大厅！室内球馆暂未开放～' });
}

registerClickable(sportsGroup, {
  title: '体育运动区：400米田径场 · 蓝黄看台 · 体育馆 · 泳池篮球场',
  filter: F.sports,
  note: '400 米标准田径场与蓝黄露天看台，背后高台坐落多功能体育馆，西侧为篮球场与泳池。',
  pinName: '400米田径场 · 体育馆', pinPos: [58, Y_MID + 14, 102], pinColor: '#A85243', priority: 9, tier: 1,
});

/* ============================================================================
   11. 全校 300+ 棵生态园林乔木 + 多层绿篱灌木丛（对照校方航拍/全景实拍 2.5 倍加密！）、长凳与夜间路灯
   ============================================================================ */
const treeSpots = [
  // 校前广场与田径场之间的浓密林荫花带（避开 32m 宽石阶口与两块校训牌，既浓荫又通透！）
  [44, -15.5], [50, -15.5], [73, -15.5], [118, -15.5], [138, -15.5], [148, -15.5],
  [42, -21.5], [136, -21.5], [146, -21.5],
  // 勤政楼东翼旁、凤凰苑景墙前后与天象馆坡脚茂密香樟棕榈（避开车棚与教职工停车位！）
  [146, -68], [145, -76], [146, -86], [145, -98], [134, -106], [122, -104], [104, -70.5], [58, -70.5],
  [45, -75], [27, -78], [26, -96], [42, -101], [68, -100], [94, -100],
  // 文昌大楼大石梯左右迎宾大香樟（严格避开 18m 宽大石梯 z=-47..-29！）+ 跪象路东段林荫
  [26, -54], [30, -57], [26, -22], [32, -23],
  [25, -14], [25, 2], [25, 30], [25, 46],
  // 看台左右两翼与体育馆四周茂密高大乔木林（避开北侧上坡道与文体路车行道！）
  [44, 6], [31, 34], [46, 6], [56, 6], [31.5, 72], [31.5, 114], [31.5, 140],
  [38, 154], [44, 166], [30, 170], [22, 169], [-31, 174], [-36, 170], [-36, 74],
  // 书案路双排浓密林荫道（稳落东西两侧路肩 x=-89.2 与 x=-103.5，零占道、不挡明谦楼大门！）
  [-89.2, -102], [-89.2, -88], [-89.2, -72], [-89.2, -48], [-89.2, -32], [-89.2, -10], [-89.2, 8], [-89.2, 34], [-89.2, 48],
  [-103.5, -98], [-103.5, -82], [-103.5, -62], [-103.5, -48], [-103.5, -12], [-103.5, 6], [-103.5, 36],
  // 文昌大楼 A–E 四大庭院浓绿树冠（Tier 2）
  [-58, -78], [-44, -78], [-30, -78], [-16, -78],
  [-58, -51], [-44, -51], [-30, -51], [-16, -51],
  [-58, -25], [-44, -25], [-30, -25], [-16, -25],
  [-58, 4], [-44, 4], [-30, 4], [-16, 4], [-58, 36], [-36, 36], [-14, 38],
  // 明谦/文杰庭院与逸夫楼周边苍翠大树（Tier 3）
  [-192, -3], [-182, -10], [-182, 5], [-168, -10], [-168, 5], [-146, -11], [-146, 6], [-134, -3],
  [-194, -44], [-194, -68], [-194, -90], [-174, -104], [-141, -103], [-118, -96],
  // 篮球场（稳落扩展后的 Tier 3 绿带！）、2025 新综合楼与露天泳池四周林荫带
  [-129.8, 76], [-129.8, 98], [-129.8, 120], [-52.5, 76], [-52.5, 100], [-52.5, 124],
  [-126.5, 152], [-126.5, 174], [-112, 184], [-84, 184], [-56, 180], [-56, 150],
  [-198, 92], [-198, 122], [-174, 128], [-148, 128],
  // 环溪路与生活区棕榈香樟林荫（严守路肩与草坡外侧，零占道、不撞电瓶车棚、不挡三苑大门！）
  [-202, -96], [-204.9, -74], [-205,-52], [-205,-28], [-205,0], [-205,24],
  [-223.5, -74], [-223.5, -46], [-223.5, -24], [-223.5, 4], [-223.5, 28], [-223.5, 50],
  [-203, -127], [-189.5, -124.5], [-126, -124.5], [-122, -130], [-122, -142], [-198, -138], [-106, -106],
  [-158, 51.2], [-144, 51.2], [-124, 51.2], [-104, 51.2], [-65, 48], [-44, 48], [-18, 51.2],
  // 校园西界高台林带与切坡绿化（Tier 4 / Tier 3 托台零悬空）
  [-262, -96], [-262, -68], [-262, -32], [-262, 4], [-262, 40], [-256, 86], [-226, 118],
  [-242, 88], [-192, 88], [-178, 72],
  // 操场东缘围墙内侧 + 文星路沿线双排行道树（Tier 0；原 [151,10] 移至 [151,22] 让开操场北角施工修缮区）
  [151, 22], [151, 46], [151, 74], [151, 106], [151, 138], [151, 166],
  [-126, 196], [-106, 196], [-82, 196], [-58, 196], [-34, 196], [-10, 196], [4, 196], [38, 196], [62, 196], [86, 196], [110, 196], [134, 196], [154, 196],
];
// 用 InstancedMesh 批量绘制园内新增绿化灌木球（精准避开全部石梯与斜坡道，严贴真实台地高程，0 悬空 0 穿模！）
{
  const bushSpots = [];
  // 广场与田径场之间阶梯双层绿篱灌木球
  for (let x = 44; x <= 148; x += 6.5) { if (x > 79 && x < 113) continue; bushSpots.push([x, -16.8, GROUND_Y + 0.45, 1.35]); bushSpots.push([x, -19.2, Y_PLAZA + 0.45, 1.15]); }
  // 沁馨苑南坡、栖梧居东坡、书案路坡坎修剪绿篱（统一按 getWalkGroundY 严贴斜坡真实高程，零悬空零半埋！）
  for (let x = -196; x <= -126; x += 9.5) { if (x > -165.5 && x < -146.5) continue; bushSpots.push([x, -109.6, getWalkGroundY(x, -109.6) + 0.36, 1.3]); }
  for (let z = -104; z <= 32; z += 12.0) bushSpots.push([-203, z, getWalkGroundY(-203, z) + 0.36, 1.3]);
  for (let z = -100; z <= 46; z += 13.0) {
    if (Math.abs(z + 58) < 7 || Math.abs(z + 22) < 7 || Math.abs(z - 22) < 7) continue;
    bushSpots.push([-85.0, z, getWalkGroundY(-85.0, z) + 0.34, 1.25]);
  }
  // 勤政楼凤凰苑景墙两侧、文昌石梯两侧、体育馆基座脚、篮球场/泳池周边灌木球
  for (let x = 48; x <= 112; x += 8) { if (x > 68 && x < 84) continue; bushSpots.push([x, -72.8, Y_PLAZA + 0.4, 1.1]); }
  for (const [bx, bz] of [[24, -52], [24, -24], [32, 36], [32, 144], [-52, 82], [-52, 118], [-128, 146], [-128, 174], [-72, 180], [-192, 108], [-144, 108]]) {
    bushSpots.push([bx, bz, getTerrainY(bx, bz) + 0.42, 1.3]);
  }
  for (let i=bushSpots.length-1;i>=0;i--) if(!plantAllowed(bushSpots[i][0],bushSpots[i][1],0.65)) bushSpots.splice(i,1);
  const bushIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x5F8957, leafMatOpts), 'foliage'), bushSpots.length);
  const bSnowIM = new THREE.InstancedMesh(snowCapGeo, snowSoftMat, bushSpots.length);
  const bdm = new THREE.Object3D();
  const bPal = [new THREE.Color(0xFFFFFF), new THREE.Color(0xECF4E6), new THREE.Color(0xDDEBD9)];
  bushSpots.forEach(([bx, bz, by, sc], idx) => {
    bdm.position.set(bx, by, bz); bdm.rotation.set(0, idx * 0.8, 0); bdm.scale.set(sc * 1.18, sc * 0.62, sc * 1.18); bdm.updateMatrix();
    bushIM.setMatrixAt(idx, bdm.matrix); bushIM.setColorAt(idx, bPal[idx % bPal.length]);
    bdm.position.set(bx, by + sc * 0.23, bz); bdm.scale.set(sc * .98, sc * .47, sc * .98); bdm.updateMatrix();
    bSnowIM.setMatrixAt(idx, bdm.matrix);
    canopyObstructions.push({ x: bx, y: by + sc * 0.15, z: bz, r: sc * 1.15 });
  });
  bushIM.instanceMatrix.needsUpdate = true; if (bushIM.instanceColor) bushIM.instanceColor.needsUpdate = true;
  bSnowIM.instanceMatrix.needsUpdate = true; bSnowIM.visible = false;
  campus.add(bushIM, bSnowIM);
  registerFoliage(bushIM, true);
  snowMeshes.push(bSnowIM);
  snowSupports.set(bSnowIM,bushIM);
}
treeSpots.forEach(([tx, tz], i) => tree(campus, tx, tz, {
  baseY: getWalkGroundY(tx, tz),
  whitewash: tx === 25 || Math.abs(tx + 89.2) < 0.2,
  h: 2.3 + (i % 3) * 0.48, r: 2.05 + (i % 4) * 0.32,
  pine: i % 8 === 0, palm: i % 11 === 5,
  blossom: i % 14 === 3 ? 0xD996A6 : null,
}));

// 全校 5 大区域精准加密绿化系统（InstancedMesh 0 新增纹理 + 程序化全区安全避让：0 穿楼 / 0 占道 / 0 遮标语 / 0 悬空！）
const campusGreenAudit = { extraTrees: [], extraBushes: [], blossomClusters: 0, hillTrees: hillTreeCount, hillShrubs: hillShrubCount };
{
  // 全校严格禁植区（校内道路、广场中轴、球场、泳池、施工区、标志标语视锥、步行步道）
  const extraNoGreenBoxes = [
    // 主干道（外扩半宽精准清出路面）
    [12, 22, -101, 45],       // 跪象路东段
    [-100, -90, -111, 63],    // 书案路
    [-166, -90, 53, 63],      // 跪象路南西段
    [-171, -161, 41, 59],     // 跪象路转三苑引道
    [-214, -118, -122.8, -114.2], // 环溪路北高段（食堂门前）
    [-217, -204, -119, 59],   // 环溪路西高段（三苑门前）
    [-213.5, -203.5, 37, 47], // 三苑坡道顶部汇入段
    [-68, 22, -115.6, -106.8],// 跪象路北环
    [-46.5, -36.5, 66, 178],  // 文体路
    [-141, -131, 61, 135],    // 英才路
    // 超市、正门前坪、校前广场主区、停车位与标语视锥
    [-257, -235, 35.5, 52.5], // 西北角超市
    [143, 175, -80, -18],     // 正门、拱肋门房、翼闸、校名碑与前坪
    [34, 152, -71, -21],      // 校前广场硬质主铺装与停车区
    [130, 152, -92, -68],     // 勤政楼东弧墙「仁爱/自主/创新」标语正面与东停车区
    [46, 114, -81, -72],      // 凤凰苑文化景墙与勤政楼主门前
    [3, 14, -96, 26],         // 文昌大楼东排帆船塔标语正前
    [18, 34, -50, -26],       // 文昌中轴大石梯与迎宾广场
    [55, 69, -22, -13],       // 西校训牌正前
    [121, 135, -22, -13],     // 东校训牌正前
    [78, 114, -22, 8],        // 32m 下操场大石阶与北入口通道
    // 操场、球场、泳池、体育馆门厅广场、新综合楼前坪、怀昔园核心、宿舍步道与后/南校门
    [44, 149.2, 2, 172],      // 400m 田径场全区（保留东围墙内侧 x=150..154.5 绿带）
    [-127.5, -55.5, 73.5, 126.5], // 室外 4 片篮球场
    [-128.5, -59.5, 138.5, 181.5],// 露天泳池与双圆戏水池铺装平台
    [-32, 24, 164, 187],      // 体育馆南入口三座大楼梯与入口广场
    [-197, -139, 113, 133],   // 2025 新综合楼前广场
    [-158, -118, -74, -34],   // 怀昔园内部园林与状元桥水域核心
    [31, 47, -69, -51],       // 孔子像月季花坛核心
    [-108, -100, -45, -19],   // 先贤高浮雕墙与舵轮雕塑
    [-79, -69, 41, 51],       // 西南小环岛
    [-235, -216, -16, -8],    // 栖梧居正门横通步道
    [-234, -228.5, -44, 20],  // 栖梧居沿楼纵向人行步道
    [-222, -198, 80, 96],     // 文凤居大门前石板通道
    [130, 166, -122, -102],   // 东北角后校门通道
    [-145, -127, 175, 205],   // 南校门通道
    [119.5, 150.0, -11.0, 8.2], // 操场北角施工修缮车队全区（额外安全余量）
    // 沁馨苑门前石梯与广场
    [-166, -146, -122, -101], // 沁馨苑红砖长梯顶底落脚区
    [-170, -154, -20, 14],    // 明谦/文杰中庭连廊
  ];

  const isSafeGreen = (x, z, pad = 2.0, minTreeGap = 3.2) => {
    if (x < -267 || x > 155 || z < -158 || z > 199) return false;
    if(flatRoads.some(r=>Math.abs(x-r.x)<r.w/2+0.6 && Math.abs(z-r.z)<r.d/2+0.6)) return false;
    // 1) 全校建筑/设施 walkColliders（向外留足安全净距）
    for (let i = 0; i < walkColliders.length; i++) {
      const c = walkColliders[i];
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) return false;
    }
    // 2) 全校平道路、球场、广场、施工区、标语正前与步道禁植盒
    for (let i = 0; i < extraNoGreenBoxes.length; i++) {
      const b = extraNoGreenBoxes[i];
      if (x >= b[0] - pad * 0.65 && x <= b[1] + pad * 0.65 && z >= b[2] - pad * 0.65 && z <= b[3] + pad * 0.65) return false;
    }
    // 3) 全部斜坡道与大石梯（按半宽 + 安全余量避让）
    for (let i = 0; i < WALK_RAMPS.length; i++) {
      const r = WALK_RAMPS[i];
      const dx = r.x1 - r.x0, dz = r.z1 - r.z0;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.01) continue;
      const t = ((x - r.x0) * dx + (z - r.z0) * dz) / lenSq;
      if (t >= -0.08 && t <= 1.08) {
        const px = r.x0 + dx * clamp01(t), pz = r.z0 + dz * clamp01(t);
        if (Math.hypot(x - px, z - pz) <= r.hw + pad * 0.75) return false;
      }
    }
    // 4) 避免与原有 treeSpots 树干重叠扎堆
    if (minTreeGap > 0) {
      for (let i = 0; i < treeSpots.length; i++) {
        if (Math.hypot(x - treeSpots[i][0], z - treeSpots[i][1]) < minTreeGap) return false;
      }
    }
    return true;
  };

  const extraTrees = [];
  const extraBushes = [];
  const extraBlossoms = [];
  const tryAddTree = (x, z, opts = {}) => {
    const pad = opts.pad ?? 2.1;
    const gap = opts.gap ?? 3.4;
    if (!isSafeGreen(x, z, pad, gap)) return false;
    for (let i = 0; i < extraTrees.length; i++) {
      if (Math.hypot(x - extraTrees[i].x, z - extraTrees[i].z) < gap) return false;
    }
    const y = getWalkGroundY(x, z);
    if(canopyNearRail(x,z) || !plantAllowed(x,z,0.65)) return false;
    extraTrees.push({
      x, z, y,
      sc: opts.sc ?? (0.90 + rnd() * 0.42),
      ever: opts.ever !== undefined ? opts.ever : (extraTrees.length % 4 !== 0),
      blossom: Boolean(opts.blossom),
      rot: rnd() * Math.PI * 2,
      zone: opts.zone || 'campus',
    });
    return true;
  };
  const tryAddBush = (x, z, opts = {}) => {
    const pad = opts.pad ?? 1.05;
    const gap = opts.gap ?? 1.9;
    if (!isSafeGreen(x, z, pad, 0)) return false;
    for (let i = 0; i < extraBushes.length; i++) {
      if (Math.hypot(x - extraBushes[i].x, z - extraBushes[i].z) < gap) return false;
    }
    const y = getWalkGroundY(x, z);
    if(canopyNearRail(x,z,1.9) || !plantAllowed(x,z,0.65)) return false;
    extraBushes.push({
      x, z, y,
      sc: opts.sc ?? (0.95 + rnd() * 0.55),
      flower: Boolean(opts.flower),
      rot: rnd() * Math.PI * 2,
      zone: opts.zone || 'campus',
    });
    return true;
  };

  // --- 区域 2：沁馨苑南坡、三苑宿舍前后、环溪路林带与明谦/文杰/逸夫周边（卫星图最茂密森林区） ---
  // 2A) 沁馨苑南大草坡与两侧平台（严避中间 14m 红砖长梯）
  for (let x = -201; x <= -122; x += 6.2) {
    tryAddTree(x + (rnd() - 0.5) * 1.4, -107.6 + (rnd() - 0.5) * 1.4, { sc: 0.78 + rnd() * 0.28, pad: 1.6, gap: 4.5, blossom: x % 3 === 0, zone: 'canteen_slope' });
    tryAddBush(x, -111.5, { sc: 1.15 + rnd() * 0.4, flower: true, zone: 'canteen_slope' });
    tryAddBush(x + 2.8, -108.4, { sc: 1.05 + rnd() * 0.35, zone: 'canteen_slope' });
  }
  // 沁馨苑东西翼与北后绿带
  for (const [x, z] of [[-196, -130], [-198, -142], [-192, -149], [-174, -152], [-152, -152], [-134, -151], [-124, -138], [-124, -127]]) {
    tryAddTree(x, z, { sc: 1.05 + rnd() * 0.32, zone: 'canteen' });
  }
  // 2B) 三苑宿舍（文凰/栖梧/文凤居）西/北/间浓荫林带 + 栖梧居门前绿带 + 东/南大草坡
  for (let z = -124; z <= 88; z += 7.5) {
    tryAddTree(-263 + (rnd() - 0.5) * 3.0, z, { sc: 1.05 + rnd() * 0.45, pad: 1.6, gap: 4.6, zone: 'dorm_west' });
    tryAddBush(-260 + (rnd() - 0.5) * 2.5, z + 3.2, { sc: 1.2 + rnd() * 0.45, zone: 'dorm_west' });
  }
  // 文凰居南侧/北侧与文凰-栖梧楼间林带
  for (let x = -254; x <= -206; x += 7.0) {
    tryAddTree(x, -120 + (rnd() - 0.5) * 2.5, { sc: 1.0 + rnd() * 0.36, pad: 1.6, zone: 'dorm_north' });
    tryAddTree(x, -76 + (rnd() - 0.5) * 6.0, { sc: 0.96 + rnd() * 0.38, pad: 1.6, zone: 'dorm_between' });
    tryAddTree(x, -64 + (rnd() - 0.5) * 4.5, { sc: 0.92 + rnd() * 0.34, pad: 1.6, blossom: true, zone: 'dorm_between' });
    tryAddBush(x + 2, -70 + (rnd() - 0.5) * 5.0, { sc: 1.1 + rnd() * 0.4, flower: true, zone: 'dorm_between' });
  }
  // 栖梧居门前长条绿带（自动避开中间横纵步道）与东侧大草坡
  for (let z = -44; z <= 22; z += 5.8) {
    tryAddTree(-224.2 + (rnd() - 0.5) * 2.2, z, { sc: 0.88 + rnd() * 0.32, pad: 1.4, gap: 4.0, blossom: Math.abs(z) < 26, zone: 'qiwu_front' });
    tryAddBush(-221.0, z + 2.4, { sc: 1.0 + rnd() * 0.35, flower: true, zone: 'qiwu_front' });
  }
  for (let z = -102; z <= 34; z += 6.2) {
    tryAddTree(-201.4 + (rnd() - 0.5) * 1.8, z, { sc: 0.82 + rnd() * 0.30, pad: 1.4, gap: 4.6, zone: 'dorm_east_slope' });
    tryAddBush(-199.8, z + 2.8, { sc: 1.05 + rnd() * 0.4, zone: 'dorm_east_slope' });
  }
  // 文凤居北侧/东侧/南侧三面大草坡与楼周绿带（避文凤石梯与三苑坡道）
  for (let x = -232; x <= -178; x += 6.5) {
    tryAddTree(x, 56.8 + (rnd() - 0.5) * 1.8, { sc: 0.84 + rnd() * 0.30, pad: 1.5, gap: 4.4, zone: 'wenfeng_slope' });
    tryAddBush(x + 2.5, 52.4, { sc: 1.05 + rnd() * 0.35, flower: true, zone: 'wenfeng_slope' });
    tryAddTree(x, 96.8 + (rnd() - 0.5) * 1.6, { sc: 0.82 + rnd() * 0.28, pad: 1.5, gap: 4.5, zone: 'wenfeng_south' });
    tryAddBush(x + 2.2, 99.6, { sc: 1.1 + rnd() * 0.35, flower: true, zone: 'wenfeng_south' });
  }
  for (let z = 58; z <= 92; z += 6.4) {
    tryAddTree(-173.4, z, { sc: 0.82 + rnd() * 0.28, pad: 1.4, gap: 4.2, zone: 'wenfeng_east' });
    tryAddBush(-172.0, z + 2.6, { sc: 1.0 + rnd() * 0.35, zone: 'wenfeng_east' });
  }
  // 2C) 明谦/文杰中庭、文杰/逸夫间（怀昔园西侧大绿地）与书案路西侧林带
  for (let x = -196; x <= -116; x += 8.2) {
    tryAddTree(x, -11.5 + (rnd() - 0.5) * 2.4, { sc: 0.88 + rnd() * 0.30, pad: 1.6, gap: 4.5, blossom: x < -170, zone: 'lab_court' });
    tryAddTree(x, 5.5 + (rnd() - 0.5) * 2.4, { sc: 0.88 + rnd() * 0.30, pad: 1.6, gap: 4.5, zone: 'lab_court' });
    tryAddBush(x + 3.2, -3.0 + (rnd() - 0.5) * 4.0, { sc: 0.95 + rnd() * 0.35, flower: true, zone: 'lab_court' });
  }
  for (let x = -197; x <= -162; x += 7.5) {
    for (let z = -76; z <= -40; z += 8.5) {
      tryAddTree(x + (rnd() - 0.5) * 2.2, z + (rnd() - 0.5) * 2.2, { sc: 0.96 + rnd() * 0.38, pad: 1.7, gap: 4.8, blossom: (x + z) % 3 === 0, zone: 'west_woods' });
      tryAddBush(x + 3.0, z + 3.0, { sc: 1.05 + rnd() * 0.4, zone: 'west_woods' });
    }
  }
  for (let x = -196; x <= -112; x += 8.0) {
    tryAddTree(x, -104.5 + (rnd() - 0.5) * 2.0, { sc: 0.94 + rnd() * 0.34, pad: 1.6, zone: 'yifu_north' });
    tryAddTree(x, 38.5 + (rnd() - 0.5) * 5.0, { sc: 0.94 + rnd() * 0.35, pad: 1.6, zone: 'mingqian_south' });
    tryAddBush(x + 3.0, 44.5, { sc: 1.05 + rnd() * 0.35, flower: true, zone: 'mingqian_south' });
  }

  // --- 区域 3：文昌大楼 A–E 栋庭院、文昌东前浓荫带与书案路东侧坡坎 ---
  for (const cz of [-78, -51, -25, 2, 7, 36, 44]) {
    for (let x = -64; x <= -10; x += 6.8) {
      tryAddTree(x + (rnd() - 0.5) * 1.4, cz + (rnd() - 0.5) * 2.2, { sc: 0.80 + rnd() * 0.28, pad: 1.5, gap: 4.2, blossom: cz === -51 || cz === 36, zone: 'wenchang_court' });
      tryAddBush(x + 2.8, cz + (rnd() - 0.5) * 2.6, { sc: 0.85 + rnd() * 0.32, flower: true, zone: 'wenchang_court' });
    }
  }
  // 文昌东前坡脚迎宾林荫（严避大石梯与帆船塔正面）
  for (let z = -102; z <= 48; z += 6.2) {
    tryAddTree(26.5 + (rnd() - 0.5) * 2.4, z, { sc: 0.98 + rnd() * 0.34, pad: 1.6, gap: 4.2, zone: 'wenchang_front' });
    tryAddBush(24.5, z + 2.6, { sc: 0.98 + rnd() * 0.32, zone: 'wenchang_front' });
  }
  // 书案路东侧草坡护坎（避开 3 座石阶与南北坡道）
  for (let z = -102; z <= 48; z += 6.0) {
    tryAddTree(-84.5 + (rnd() - 0.5) * 1.4, z, { sc: 0.80 + rnd() * 0.28, pad: 1.5, gap: 4.5, zone: 'shuan_slope' });
    tryAddBush(-85.6, z + 2.5, { sc: 1.0 + rnd() * 0.35, zone: 'shuan_slope' });
  }

  // --- 区域 4：正门内外、勤政楼东/北坡脚与操场北/东/南绿带（严避施工车队与标语！） ---
  // 操场北侧西翼缓冲绿带（看台北侧与广场南侧交界）+ 东围墙内侧浓荫
  for (let x = 34; x <= 75; x += 6.5) {
    tryAddTree(x, -9.5 + (rnd() - 0.5) * 3.5, { sc: 0.94 + rnd() * 0.34, pad: 1.6, gap: 4.2, zone: 'track_north_west' });
    tryAddBush(x + 2.5, -13.5, { sc: 1.0 + rnd() * 0.35, flower: true, zone: 'track_north_west' });
  }
  for (let z = 16; z <= 170; z += 10.5) {
    tryAddTree(151.8 + (rnd() - 0.5) * 1.0, z, { sc: 0.98 + rnd() * 0.34, pad: 1.4, gap: 4.2, zone: 'track_east' });
    tryAddBush(153.2, z + 4.5, { sc: 1.0 + rnd() * 0.35, zone: 'track_east' });
  }
  // 勤政楼北坡脚、天象馆西/南绿地与正门北内侧花木带
  for (let x = 32; x <= 122; x += 7.5) {
    tryAddTree(x, -100.5 + (rnd() - 0.5) * 2.2, { sc: 1.02 + rnd() * 0.35, pad: 1.6, zone: 'admin_north' });
    tryAddBush(x + 3.0, -98.5, { sc: 1.05 + rnd() * 0.35, zone: 'admin_north' });
  }
  for (let z = -100; z <= -74; z += 6.5) {
    tryAddTree(146.5 + (rnd() - 0.5) * 2.0, z, { sc: 0.95 + rnd() * 0.32, pad: 1.6, blossom: true, zone: 'gate_north' });
  }
  // 文星路南围墙双排浓荫林带
  for (let x = -126; x <= 152; x += 10.5) {
    tryAddTree(x, 195.8 + (rnd() - 0.5) * 1.0, { sc: 0.98 + rnd() * 0.35, pad: 1.6, gap: 4.4, zone: 'wenxing_south' });
    tryAddTree(x + 4.5, 179.5 + (rnd() - 0.5) * 1.5, { sc: 0.92 + rnd() * 0.32, pad: 1.6, gap: 4.6, zone: 'wenxing_inner' });
    tryAddBush(x + 2.5, 192.5, { sc: 1.0 + rnd() * 0.35, zone: 'wenxing_south' });
  }

  // --- 区域 5：体育馆、室外篮球场、露天泳池与 2025 新综合楼四周绿带 ---
  // 体育馆北侧、东西翼与南广场两翼
  for (let x = -36; x <= 30; x += 7.2) {
    tryAddTree(x, 68.5 + (rnd() - 0.5) * 2.4, { sc: 0.96 + rnd() * 0.36, pad: 1.6, gap: 4.4, zone: 'gym_north' });
    tryAddBush(x + 3.0, 72.8, { sc: 1.05 + rnd() * 0.35, zone: 'gym_north' });
  }
  for (let z = 74; z <= 176; z += 8.5) {
    tryAddTree(31.2, z, { sc: 0.92 + rnd() * 0.32, pad: 1.4, gap: 4.4, zone: 'gym_east' });
    tryAddTree(-47.5, z, { sc: 0.88 + rnd() * 0.30, pad: 1.4, gap: 4.4, zone: 'gym_west' });
  }
  for (const [x, z] of [[-42, 174], [-35, 178], [28, 172], [32, 178], [-28, 180], [26, 166]]) {
    tryAddTree(x, z, { sc: 0.96 + rnd() * 0.32, pad: 1.5, zone: 'gym_south' });
  }
  // 4 片室外篮球场四周浓荫包边（北沿/东沿/西沿/南沿）
  for (let x = -128; x <= -54; x += 7.2) {
    tryAddTree(x, 67.2 + (rnd() - 0.5) * 1.4, { sc: 0.90 + rnd() * 0.30, pad: 1.4, gap: 4.2, zone: 'bball_north' });
    tryAddTree(x, 132.2 + (rnd() - 0.5) * 1.4, { sc: 0.88 + rnd() * 0.28, pad: 1.4, gap: 4.2, zone: 'bball_south' });
    tryAddBush(x + 3.0, 69.8, { sc: 0.95 + rnd() * 0.32, zone: 'bball_north' });
    tryAddBush(x + 3.0, 130.0, { sc: 0.95 + rnd() * 0.32, zone: 'bball_south' });
  }
  for (let z = 74; z <= 126; z += 7.5) {
    tryAddTree(-52.4, z, { sc: 0.88 + rnd() * 0.28, pad: 1.3, gap: 4.0, zone: 'bball_east' });
    tryAddTree(-129.6, z, { sc: 0.88 + rnd() * 0.28, pad: 1.3, gap: 4.0, zone: 'bball_west' });
  }
  // 露天泳池四周 + 南侧跌落草坡
  for (let x = -128; x <= -54; x += 7.5) {
    tryAddTree(x, 188.5 + (rnd() - 0.5) * 2.2, { sc: 0.88 + rnd() * 0.32, pad: 1.4, gap: 4.2, zone: 'pool_south' });
    tryAddBush(x + 3.2, 184.5, { sc: 1.05 + rnd() * 0.35, flower: true, zone: 'pool_south' });
  }
  for (let z = 142; z <= 182; z += 8.0) {
    tryAddTree(-54.8, z, { sc: 0.90 + rnd() * 0.30, pad: 1.3, gap: 4.2, zone: 'pool_east' });
    tryAddTree(-129.2, z, { sc: 0.86 + rnd() * 0.28, pad: 1.3, gap: 4.2, zone: 'pool_west' });
  }
  // 2025 新综合楼西翼托台 + 南侧 10.5m 跌落大草坡（消灭西南角光秃大片！）
  for (let x = -228; x <= -144; x += 6.4) {
    tryAddTree(x + (rnd() - 0.5) * 1.5, 141.5 + (rnd() - 0.5) * 2.2, { sc: 0.88 + rnd() * 0.36, pad: 1.5, gap: 4.3, blossom: x % 3 === 0, zone: 'zhl_south_slope' });
    tryAddBush(x + 2.5, 138.6, { sc: 1.15 + rnd() * 0.4, flower: true, zone: 'zhl_south_slope' });
    tryAddBush(x + 1.5, 144.2, { sc: 1.1 + rnd() * 0.4, zone: 'zhl_south_slope' });
  }
  for (let z = 104; z <= 134; z += 7.2) {
    tryAddTree(-214 + (rnd() - 0.5) * 8.0, z, { sc: 0.96 + rnd() * 0.34, pad: 1.5, gap: 4.4, zone: 'zhl_west' });
    tryAddTree(-226 + (rnd() - 0.5) * 4.0, z, { sc: 1.02 + rnd() * 0.36, pad: 1.5, gap: 4.4, zone: 'zhl_west' });
    tryAddBush(-218 + (rnd() - 0.5) * 6.0, z + 3.0, { sc: 1.1 + rnd() * 0.35, zone: 'zhl_west' });
  }

  // 将让出通廊的乔木补植西侧林带，沿用全校净距检查。
  for(let x=-196;x<=-162 && extraTrees.length<359;x+=4) {
    for(let z=-77;z<=-40 && extraTrees.length<359;z+=4)
      tryAddTree(x,z,{sc:0.92,pad:1.6,gap:4.2,zone:'west_woods'});
  }
  for(const [x0,x1,z0,z1] of [[-257,-216,-82,-59],[-235,-210,110,128],[-193,-176,-15,8],[-68,-12,32,49]]) {
    for(let x=x0;x<x1;x+=4.4) for(let z=z0;z<z1;z+=4.4) {
      if(extraTrees.length<359) tryAddTree(x,z,{sc:0.9,pad:1.7,gap:4.1,zone:'grove'});
      if(extraBushes.length<365) tryAddBush(x+1.8,z+1.8,{sc:1.1,flower:true,zone:'grove'});
    }
  }
  // 批量渲染并保留四季联动与冬雪覆冠。
  const dm = new THREE.Object3D();
  const cPal = [
    new THREE.Color(0xFFFFFF), new THREE.Color(0xF0F7EA),
    new THREE.Color(0xE4EFE0), new THREE.Color(0xDAE8D5), new THREE.Color(0xF5F8EC),
  ];
  const everList = extraTrees.filter((t) => t.ever);
  const decList = extraTrees.filter((t) => !t.ever);
  extraTrees.forEach((t) => { if (t.blossom) extraBlossoms.push({ x: t.x, y: t.y, z: t.z, sc: t.sc, isTree: true, rot: t.rot }); });
  extraBushes.forEach((b) => { if (b.flower) extraBlossoms.push({ x: b.x, y: b.y, z: b.z, sc: b.sc, isTree: false, rot: b.rot }); });

  if (extraTrees.length > 0) {
    const tTrunkIM = new THREE.InstancedMesh(getUnitCylGeo(6), MAT(0x6D5542, { roughness: 0.92 }), extraTrees.length);
    const tEverIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x5E8558, leafMatOpts), 'foliage'), Math.max(1, everList.length));
    const tEverSubIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x6F9566, leafMatOpts), 'foliage'), Math.max(1, everList.length));
    const tDecIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x7BA16C, leafMatOpts), 'foliage'), Math.max(1, decList.length));
    const tSnowIM = new THREE.InstancedMesh(snowCapGeo, snowSoftMat, Math.max(1, everList.length));
    let ei = 0, di = 0;
    extraTrees.forEach((t, idx) => {
      const th = (2.15 + (idx % 3) * 0.42) * t.sc;
      const cr = (2.10 + (idx % 4) * 0.26) * t.sc;
      dm.position.set(t.x, t.y + th * 0.44 - 0.35, t.z); dm.rotation.set(0, t.rot, 0);
      dm.scale.set(0.19 * t.sc, th + 0.55, 0.19 * t.sc); dm.updateMatrix();
      tTrunkIM.setMatrixAt(idx, dm.matrix);

      dm.position.set(t.x, t.y + th * 0.88 + cr * 0.56 - 0.25, t.z);
      dm.rotation.set((idx % 5) * 0.1, t.rot, ((idx * 3) % 5) * 0.08);
      dm.scale.set(cr, cr * 0.84, cr); dm.updateMatrix();
      canopyObstructions.push({ x: t.x, y: t.y + th * 0.88 + cr * 0.56 - 0.25, z: t.z, r: cr * 1.14 });
      if (t.ever) {
        tEverIM.setMatrixAt(ei, dm.matrix); tEverIM.setColorAt(ei, cPal[idx % cPal.length]);
        const ang = t.rot + 1.4;
        dm.position.set(t.x + Math.cos(ang) * cr * 0.42, t.y + th * 0.82 + cr * 0.38 - 0.25, t.z + Math.sin(ang) * cr * 0.42);
        dm.rotation.set(0.12, t.rot + 0.7, 0.1);
        dm.scale.set(cr * 0.68, cr * 0.60, cr * 0.68); dm.updateMatrix();
        tEverSubIM.setMatrixAt(ei, dm.matrix); tEverSubIM.setColorAt(ei, cPal[(idx + 1) % cPal.length]);
        dm.position.set(t.x, t.y + th * 0.88 + cr * 0.88 - 0.25, t.z); dm.rotation.set(0, t.rot, 0);
        dm.scale.set(cr * 0.96, cr * 0.46, cr * 0.96); dm.updateMatrix();
        tSnowIM.setMatrixAt(ei, dm.matrix);
        ei++;
      } else {
        tDecIM.setMatrixAt(di, dm.matrix); tDecIM.setColorAt(di, cPal[(idx + 2) % cPal.length]);
        di++;
      }
    });
    [tTrunkIM, tEverIM, tEverSubIM, tDecIM, tSnowIM].forEach((im) => {
      im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.castShadow = false; campus.add(im);
    });
    [tEverIM, tEverSubIM, tDecIM].forEach((im) => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    registerFoliage(tEverIM, true);
    registerFoliage(tEverSubIM, true);
    registerFoliage(tDecIM, false);
    tSnowIM.visible = false; snowMeshes.push(tSnowIM);
  snowSupports.set(tSnowIM,tEverIM);
  }

  if (extraBushes.length > 0) {
    const ebIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0x638D59, leafMatOpts), 'foliage'), extraBushes.length);
    const ebSnowIM = new THREE.InstancedMesh(snowCapGeo, snowSoftMat, extraBushes.length);
    extraBushes.forEach((b, idx) => {
      dm.position.set(b.x, b.y + b.sc * 0.24 - 0.18, b.z); dm.rotation.set(0, b.rot, 0);
      dm.scale.set(b.sc * 1.24, b.sc * 0.60, b.sc * 1.24); dm.updateMatrix();
      canopyObstructions.push({ x: b.x, y: b.y + b.sc * 0.24 - 0.18, z: b.z, r: b.sc * 1.18 });
      ebIM.setMatrixAt(idx, dm.matrix); ebIM.setColorAt(idx, cPal[idx % cPal.length]);
      dm.position.set(b.x, b.y + b.sc * 0.52 - 0.18, b.z); dm.rotation.set(0, b.rot, 0);
      dm.scale.set(b.sc * 1.08, b.sc * 0.30, b.sc * 1.08); dm.updateMatrix();
      ebSnowIM.setMatrixAt(idx, dm.matrix);
    });
    ebIM.instanceMatrix.needsUpdate = true; if (ebIM.instanceColor) ebIM.instanceColor.needsUpdate = true;
    ebSnowIM.instanceMatrix.needsUpdate = true; ebSnowIM.visible = false;
    ebIM.receiveShadow = true; ebSnowIM.receiveShadow = true;
    campus.add(ebIM, ebSnowIM);
    registerFoliage(ebIM, true);
    snowMeshes.push(ebSnowIM);
  snowSupports.set(ebSnowIM,ebIM);
  }

  if (extraBlossoms.length > 0) {
    const fIM = new THREE.InstancedMesh(leafClusterGeo, tagMat(MAT(0xF0A8BC, { ...leafMatOpts, roughness: 0.82 }), 'foliage'), extraBlossoms.length);
    const fPal = [new THREE.Color(0xFFFFFF), new THREE.Color(0xF8E4EC), new THREE.Color(0xFFEFF3)];
    extraBlossoms.forEach((fl, idx) => {
      const py = fl.isTree ? (fl.y + (2.2 * fl.sc) + 1.55 * fl.sc) : (fl.y + fl.sc * 0.52);
      const fs = fl.isTree ? (0.92 * fl.sc) : (0.48 * fl.sc);
      dm.position.set(fl.x + Math.cos(fl.rot) * fs * 0.45, py, fl.z + Math.sin(fl.rot) * fs * 0.45);
      dm.rotation.set(0.2, fl.rot, 0.1);
      dm.scale.set(fs, fs * 0.72, fs); dm.updateMatrix();
      fIM.setMatrixAt(idx, dm.matrix); fIM.setColorAt(idx, fPal[idx % fPal.length]);
    });
    fIM.instanceMatrix.needsUpdate = true; if (fIM.instanceColor) fIM.instanceColor.needsUpdate = true;
    fIM.castShadow = false; fIM.receiveShadow = true;
    campus.add(fIM);
    blossomInstancedMeshes.push(fIM);
  }

  campusGreenAudit.extraTrees = extraTrees.map((t) => [Number(t.x.toFixed(1)), Number(t.y.toFixed(2)), Number(t.z.toFixed(1)), t.zone]);
  campusGreenAudit.extraBushes = extraBushes.map((b) => [Number(b.x.toFixed(1)), Number(b.y.toFixed(2)), Number(b.z.toFixed(1)), b.zone]);
  campusGreenAudit.blossomClusters = extraBlossoms.length;
}
// 书案路西侧绿带长凳（移出车行道至 x=-101.6，避开先贤墙与雕塑！）
for (const bz of [-74, -52, -16, 8]) bench(campus, -101.6, bz, Math.PI / 2, Y_AUX + 0.05);

// 校园路灯全部规范立于道路路肩外侧，严禁立于车行道中央！
const lampSpots = [
  [36, -68], [64, -68], [92, -68], [36, -25], [64, -25], [92, -25], [124, -25],
  [11.6, -8], [11.6, 28], [33, 76], [33, 120],
  [-89.4, -64], [-89.4, -16], [-89.4, 28], [-134, 52.2], [-76, 52.2],
];
lampSpots.forEach(([lx, lz]) => {
  const ly = getWalkGroundY(lx, lz);
  cyl(campus, lx, ly + 2.7, lz, 0.07, 0.11, 5.4, 0x4E5156, { seg: 6 });
  const lm = new THREE.MeshStandardMaterial({ color: 0xFFF3CF, emissive: 0xFFD27A, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.30, 8, 6), lm);
  bulb.position.set(lx, ly + 5.55, lz); campus.add(bulb); lampMats.push(lm);
  const hm = new THREE.SpriteMaterial({ map: lampHaloTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const hs = new THREE.Sprite(hm); hs.position.set(lx, ly + 5.55, lz); hs.scale.set(4.6, 4.6, 1); campus.add(hs); lampHalos.push(hm);
  if (lampLights.length < 6) {
    const pt = new THREE.PointLight(0xFFD58A, 0, 44, 1.5);
    pt.position.set(lx, ly + 5.5, lz); campus.add(pt); lampLights.push(pt);
  }
});

/* ============================================================================
   12. 动态校园、9 站导览、统一字号弹幕与真实校史
   ============================================================================ */
function makeHomeBus() {
  const g = new THREE.Group();
  box(g, 0, 1.62, 0, 10.2, 2.5, 2.7, 0xF3F1EC, { edge: true });
  box(g, 0, 0.86, 0, 10.3, 0.42, 2.74, 0x3D8A66);
  box(g, 0, 1.24, 0, 10.3, 0.26, 2.74, 0xDE7A3C);
  box(g, 0, 1.56, 0, 10.3, 0.14, 2.74, 0x2D4B6E);
  box(g, 0, 2.12, 1.37, 9.0, 0.9, 0.04, 0x3D5A73);
  box(g, 0, 2.12, -1.37, 9.0, 0.9, 0.04, 0x3D5A73);
  box(g, 5.12, 1.98, 0, 0.06, 1.12, 2.3, 0x3D5A73);
  const hl = MAT(0xFFF6D6, { emissive: 0xFFE8A8, emissiveIntensity: 0 }); carHeadMats.push(hl);
  const tl = MAT(0xC84A3E, { emissive: 0xD64A3E, emissiveIntensity: 0 }); carTailMats.push(tl);
  box(g, 5.13, 0.88, 0.82, 0.08, 0.24, 0.48, 0xFFF6D6, { mat: hl });
  box(g, 5.13, 0.88, -0.82, 0.08, 0.24, 0.48, 0xFFF6D6, { mat: hl });
  box(g, -5.13, 0.88, 0.82, 0.08, 0.24, 0.48, 0xC84A3E, { mat: tl });
  box(g, -5.13, 0.88, -0.82, 0.08, 0.24, 0.48, 0xC84A3E, { mat: tl });
  for (const [wx, wz] of [[-3.1, 1.28], [3.1, 1.28], [-3.1, -1.28], [3.1, -1.28]]) cyl(g, wx, 0.48, wz, 0.48, 0.48, 0.34, 0x35383C, { rx: Math.PI / 2, seg: 10 });
  return g;
}
const fridayBuses = [];
[[56, -49], [76, -49], [96, -49]].forEach(([bx, bz]) => {
  const b = makeHomeBus(); b.position.set(bx, Y_PLAZA + 0.12, bz); b.visible = false;
  campus.add(b); fridayBuses.push(b);
});

const roadCars = [];
const rCarCols = [0xEFECE6, 0x4E565E, 0xAE5D50, 0x6A8496, 0xE2D8C8, 0x3F444A];
for (let i = 0; i < 8; i++) {
  const lane = i % 2 === 0 ? 172.5 : 183.5, dir = i % 2 === 0 ? 1 : -1;
  const g = new THREE.Group();
  box(g, 0, 0.7, 0, 1.86, 0.8, 4.3, rCarCols[i % rCarCols.length]);
  box(g, 0, 1.28, dir * -0.2, 1.62, 0.6, 2.25, 0xD6E0E8);
  for (const [wx, wz] of [[-0.84, 1.28], [0.84, 1.28], [-0.84, -1.28], [0.84, -1.28]]) cyl(g, wx, 0.34, wz, 0.34, 0.34, 0.22, 0x34373B, { rz: Math.PI / 2, seg: 8 });
  campus.add(g); roadCars.push({ mesh: g, lane, dir, z: -240 + i * 68, speed: 14 + (i % 3) * 4 });
}

const umbrellas = [];
// 男女分型立体有腿+清秀五官+四季自动换装师生工厂（全校人物共享几何体池零显存浪费！）
const skinToneMat = MAT(0xF2CCA6, { roughness: 0.78 });
const shoeWhiteMat = MAT(0xF6F5F0, { roughness: 0.68 });
const shoeDarkMat = MAT(0x23262C, { roughness: 0.62 });
const pantNavyMat = MAT(0x25344A, { roughness: 0.82 });
const tightWinterMat = MAT(0x2B303A, { roughness: 0.85 });
const hairBlackMat = MAT(0x211A16, { roughness: 0.78 });
const hairBrownMat = MAT(0x463022, { roughness: 0.78 });
const winterCoatPalette = [0x263B59, 0x8A3336, 0x2F5246, 0xA68966, 0x3D4552, 0xC9C2B6, 0x5A3F5E];
const scarfPalette = [0xC93832, 0xE8BA4A, 0x3B6E94, 0xE6DFD2, 0xC66B3A, 0x4A7C64];
const CROWD_SMOOTH_GEOS = makeCrowdSmoothGeos();
const P_LEG_GEO = CROWD_SMOOTH_GEOS.leg;
const P_SOCK_GEO = new THREE.CylinderGeometry(0.072, 0.068, 0.14, 7);
const P_SHOE_GEO = CROWD_SMOOTH_GEOS.shoe;
const P_TORSO_GEO = CROWD_SMOOTH_GEOS.torso;
const P_SKIRT_GEO = CROWD_SMOOTH_GEOS.skirt;
const P_HIP_GEO = new THREE.CylinderGeometry(0.23, 0.22, 0.22, 8);
const P_ARM_UP_GEO = CROWD_SMOOTH_GEOS.armUp;
const P_ARM_DN_GEO = CROWD_SMOOTH_GEOS.armDn;
const P_PONY_GEO = new THREE.ConeGeometry(0.11, 0.44, 6);
const P_TWIN_GEO = new THREE.ConeGeometry(0.085, 0.36, 5);
const P_SCARF_RING_GEO = new THREE.CylinderGeometry(0.22, 0.24, 0.13, 8);
const P_BOB_HAIR_GEO = new THREE.CylinderGeometry(0.24, 0.26, 0.26, 8);
const P_EYE_GEO = new THREE.SphereGeometry(0.029, 6, 5);
const P_EYE_HI_GEO = new THREE.SphereGeometry(0.011, 5, 4);
const P_BLUSH_GEO = new THREE.SphereGeometry(0.036, 6, 4);
const P_MOUTH_GEO = new THREE.BoxGeometry(0.068, 0.016, 0.014);
const faceEyeMat = MAT(0x231A16, { roughness: 0.22 });
const faceEyeHiMat = MAT(0xFFFFFF, { roughness: 0.15 });
const faceMouthMat = MAT(0xC86B64, { roughness: 0.65 });
const faceBlushMat = MAT(0xF0A2A0, { roughness: 0.85, transparent: true, opacity: 0.55 });
function addFaceFeatures(g, headY, headR = 0.24, isSoft = false) {
  const ez = headR * 0.92;
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(P_EYE_GEO, faceEyeMat);
    eye.position.set(sx * headR * 0.34, headY + headR * 0.06, ez); eye.scale.set(0.95, 1.08, 0.65); g.add(eye);
    const hi = new THREE.Mesh(P_EYE_HI_GEO, faceEyeHiMat);
    hi.position.set(sx * headR * 0.31 + 0.008, headY + headR * 0.10, ez + 0.018); g.add(hi);
    if (isSoft) {
      const bl = new THREE.Mesh(P_BLUSH_GEO, faceBlushMat);
      bl.position.set(sx * headR * 0.54, headY - headR * 0.12, ez - 0.02); bl.scale.set(1.1, 0.65, 0.45); g.add(bl);
    }
  }
  const mouth = new THREE.Mesh(P_MOUTH_GEO, faceMouthMat);
  mouth.position.set(0, headY - headR * 0.30, ez + 0.005); g.add(mouth);
}
function makeUmbrella(color) {
  const umb = new THREE.Group(); umb.position.set(0.14, 0, 0.04); umb.rotation.z = -0.10;
  cyl(umb, 0, 1.56, 0, 0.025, 0.025, 0.96, 0x26292E, { seg: 5, cast: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.46), MAT(color, { roughness: 0.55, side: THREE.DoubleSide }));
  dome.position.y = 1.98; dome.scale.set(1, 0.52, 1); umb.add(dome);
  umb.visible = false; umbrellas.push(umb); return umb;
}
function makeStudent(shirtCol, umbCol = 0xC46556, withSkirt = null, scale = 0.96) {
  const g = new THREE.Group();
  const pidx = seasonalPeople.length;
  const isGirl = withSkirt === null ? (pidx % 2 === 1) : Boolean(withSkirt);
  const bodyMat = MAT(shirtCol), sleeveMat = MAT(shirtCol);
  const skirtCol = (pidx % 3 === 0) ? 0x7A2E3A : 0x263854;
  const legMat = isGirl ? skinToneMat : pantNavyMat;

  const legL = new THREE.Group(); legL.position.set(-0.125, 0.56, 0);
  const legR = new THREE.Group(); legR.position.set( 0.125, 0.56, 0);
  const makeLeg = (lg) => {
    const lm = new THREE.Mesh(P_LEG_GEO, legMat); lm.position.y = -0.24; lm.castShadow = !IS_MOBILE; lg.add(lm);
    if (isGirl) { const sk = new THREE.Mesh(P_SOCK_GEO, shoeWhiteMat); sk.position.y = -0.40; lg.add(sk); }
    const sh = new THREE.Mesh(P_SHOE_GEO, isGirl && pidx % 2 ? shoeDarkMat : shoeWhiteMat); sh.position.set(0, -0.51, 0.045); lg.add(sh);
    return lm;
  };
  const legMeshL = makeLeg(legL), legMeshR = makeLeg(legR);
  g.add(legL, legR);

  const body = new THREE.Mesh(P_TORSO_GEO, bodyMat); body.position.y = 0.94; body.castShadow = true; g.add(body);
  box(g, 0, 1.18, 0.21, 0.20, 0.12, 0.08, 0xFAF8F3, { cast: false });
  box(g, 0, 1.12, 0.24, isGirl ? 0.14 : 0.07, isGirl ? 0.08 : 0.22, 0.05, isGirl ? 0xB83A3A : 0x243B5C, { cast: false });
  if (isGirl) {
    const skirt = new THREE.Mesh(P_SKIRT_GEO, MAT(skirtCol, { roughness: 0.84 })); skirt.position.y = 0.62; g.add(skirt);
  } else {
    const hip = new THREE.Mesh(P_HIP_GEO, pantNavyMat); hip.position.y = 0.64; g.add(hip);
  }

  const armL = new THREE.Group(); armL.position.set(-0.30, 1.12, 0);
  const armR = new THREE.Group(); armR.position.set( 0.30, 1.12, 0);
  const upL = new THREE.Mesh(P_ARM_UP_GEO, sleeveMat); upL.position.y = -0.10; armL.add(upL);
  const upR = new THREE.Mesh(P_ARM_UP_GEO, sleeveMat); upR.position.y = -0.10; armR.add(upR);
  const foreL = new THREE.Mesh(P_ARM_DN_GEO, skinToneMat); foreL.position.y = -0.31; armL.add(foreL);
  const foreR = new THREE.Mesh(P_ARM_DN_GEO, skinToneMat); foreR.position.y = -0.31; armR.add(foreR);
  g.add(armL, armR);

  const scarf = new THREE.Group();
  const scCol = scarfPalette[pidx % scarfPalette.length];
  const scRing = new THREE.Mesh(P_SCARF_RING_GEO, MAT(scCol)); scRing.position.y = 1.27; scarf.add(scRing);
  box(scarf, 0.09, 1.09, 0.20, 0.12, 0.30, 0.07, scCol, { rz: -0.12, cast: false });
  scarf.visible = false; g.add(scarf);

  sphere(g, 0, 1.49, 0, 0.24, 0xF2CCA6, { cast: false });
  addFaceFeatures(g, 1.49, 0.24, isGirl);
  const hMat = (pidx % 5 === 0) ? hairBrownMat : hairBlackMat;
  if (isGirl) {
    const hStyle = pidx % 4;
    sphere(g, 0, 1.56, -0.05, 0.255, 0, { mat: hMat, cast: false });
    if (hStyle === 0) { const p = new THREE.Mesh(P_PONY_GEO, hMat); p.position.set(0, 1.46, -0.28); p.rotation.x = 0.38; g.add(p); }
    else if (hStyle === 1) box(g, 0, 1.24, -0.14, 0.42, 0.56, 0.18, 0, { mat: hMat, cast: false });
    else if (hStyle === 2) for (const sx of [-0.24, 0.24]) { const tp = new THREE.Mesh(P_TWIN_GEO, hMat); tp.position.set(sx, 1.42, -0.10); tp.rotation.z = sx > 0 ? -0.32 : 0.32; g.add(tp); }
    else { const bob = new THREE.Mesh(P_BOB_HAIR_GEO, hMat); bob.position.set(0, 1.44, -0.06); g.add(bob); }
  } else {
    sphere(g, 0, 1.58, -0.05, 0.252, 0, { mat: hMat, sy: 0.88, cast: false });
    sphere(g, 0, 1.65,  0.04, 0.215, 0, { mat: hMat, sx: 1.05, sy: 0.52, sz: 0.85, cast: false });
  }
  const umb = makeUmbrella(umbCol); g.add(umb); g.userData.umbrella = umb;
  g.userData.legL = legL; g.userData.legR = legR; g.userData.armL = armL; g.userData.armR = armR;
  seasonalPeople.push({
    body, sleeveMat, forearms: [foreL, foreR], scarf,
    girlLegs: isGirl ? [legMeshL, legMeshR] : null,
    summerCol: shirtCol, autumnCol: shirtCol === 0xEFECE6 ? 0xE2DACE : shirtCol,
    winterCol: winterCoatPalette[pidx % winterCoatPalette.length],
  });
  walkingPeople.push({ g, legL, legR, armL, armR, phase: pidx * 1.15, lastX: 0, lastZ: 0 });
  g.scale.setScalar(scale);
  return g;
}
function makeTeacherPerson(suitCol, gender = 'male') {
  const g = new THREE.Group();
  const pidx = seasonalPeople.length;
  const isFemale = gender === 'female';
  const legL = new THREE.Group(); legL.position.set(-0.125, 0.66, 0);
  const legR = new THREE.Group(); legR.position.set( 0.125, 0.66, 0);
  let legMeshL = null, legMeshR = null, skirtMat = null;
  for (const [idx, lg] of [legL, legR].entries()) {
    const lm = new THREE.Mesh(P_LEG_GEO, isFemale ? skinToneMat : pantNavyMat); lm.position.y = -0.29; lm.scale.set(0.95, 1.18, 0.95); lg.add(lm);
    if (idx === 0) legMeshL = lm; else legMeshR = lm;
    const sh = new THREE.Mesh(P_SHOE_GEO, shoeDarkMat); sh.position.set(0, -0.60, 0.05); lg.add(sh);
  }
  g.add(legL, legR);
  if (isFemale) {
    skirtMat = MAT(suitCol, { roughness: 0.84 });
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.62, 12), skirtMat); sk.position.y = 0.66; g.add(sk);
  }
  const coatMat = MAT(suitCol, { roughness: 0.82 }), sleeveMat = MAT(suitCol, { roughness: 0.82 });
  const coat = new THREE.Mesh(P_TORSO_GEO, coatMat); coat.position.y = 1.12; coat.scale.set(1.06, 1.15, 1.06); coat.castShadow = true; g.add(coat);
  box(g, 0, 1.32, 0.21, 0.20, 0.24, 0.09, 0xFAF8F3, { cast: false });
  if (!isFemale) box(g, 0, 1.24, 0.26, 0.055, 0.24, 0.03, 0x7A2A2A, { cast: false });
  const armL = new THREE.Group(); armL.position.set(-0.32, 1.28, 0);
  const armR = new THREE.Group(); armR.position.set( 0.32, 1.28, 0);
  const foreMeshes = [];
  for (const ag of [armL, armR]) {
    const up = new THREE.Mesh(P_ARM_UP_GEO, sleeveMat); up.position.y = -0.12; ag.add(up);
    const fm = new THREE.Mesh(P_ARM_DN_GEO, sleeveMat); fm.position.y = -0.35; ag.add(fm); foreMeshes.push(fm);
  }
  if (!isFemale) {
    const brief = new THREE.Group(); brief.position.set(0.08, -0.46, 0.05);
    box(brief, 0, 0, 0, 0.14, 0.34, 0.48, 0x4D3020);
    box(brief, 0.078, 0.02, -0.11, 0.02, 0.05, 0.04, 0xD8B45C, { cast: false });
    box(brief, 0.078, 0.02,  0.11, 0.02, 0.05, 0.04, 0xD8B45C, { cast: false });
    armR.add(brief);
  }
  g.add(armL, armR);
  const scarf = new THREE.Group();
  const scCol = scarfPalette[pidx % scarfPalette.length];
  const scRing = new THREE.Mesh(P_SCARF_RING_GEO, MAT(scCol)); scRing.position.y = 1.44; scarf.add(scRing);
  scarf.visible = false; g.add(scarf);
  sphere(g, 0, 1.66, 0, 0.25, 0xF2CCA6, { cast: false });
  addFaceFeatures(g, 1.66, 0.25, isFemale);
  if (isFemale) {
    sphere(g, 0, 1.72, -0.05, 0.26, 0, { mat: hairBlackMat, cast: false });
    box(g, 0, 1.32, -0.15, 0.44, 0.72, 0.18, 0, { mat: hairBlackMat, cast: false });
  } else {
    sphere(g, 0, 1.75, -0.04, 0.255, 0, { mat: hairBlackMat, sy: 0.88, cast: false });
  }
  const umb = makeUmbrella(0x2D4B6E); umb.position.y = 0.18; g.add(umb); g.userData.umbrella = umb;
  seasonalPeople.push({
    body: coat, sleeveMat, forearms: foreMeshes, scarf,
    girlLegs: isFemale ? [legMeshL, legMeshR] : null, skirtMat, summerSkirtCol: suitCol, winterSkirtCol: 0x3A2E35,
    summerCol: suitCol, autumnCol: suitCol, winterCol: winterCoatPalette[pidx % winterCoatPalette.length],
  });
  walkingPeople.push({ g, legL, legR, armL, armR, phase: pidx * 1.1, lastX: 0, lastZ: 0 });
  g.scale.setScalar(isFemale ? 1.10 : 1.16);
  return g;
}
let applySculptPeopleSeason = () => {};
applyPeopleSeason = (season) => {
  for (let i = 0; i < seasonalPeople.length; i++) applySinglePersonSeason(seasonalPeople[i], season);
  applySculptPeopleSeason(season);
};

// 400米标准田径场 16 人真实迷你 7v7 足球赛 + 128×64 经典黑白五边形足球（冬雪改留 3 位棉服赏雪同学！）
const soccerTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F7F7F5'; ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#1D2025';
  [[16, 16], [48, 22], [80, 16], [112, 22], [32, 46], [64, 42], [96, 48]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2); ctx.fill();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const soccerBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), MAT(0xFFFFFF, { map: soccerTex, roughness: 0.45 }));
soccerBall.position.set(100, GROUND_Y + 0.42, 88); soccerBall.castShadow = true; campus.add(soccerBall);
const SOCCER_CX = 100, SOCCER_CZ = 88, SOCCER_HX = 24, SOCCER_HZ = 40;
const soccerPlayers = [];
const soccerForm = [
  { team: 0, role: 'gk',  hx: 0,   hz: -37 }, { team: 0, role: 'def', hx: -11, hz: -22 }, { team: 0, role: 'def', hx: 11, hz: -22 },
  { team: 0, role: 'mid', hx: -15, hz: -6  }, { team: 0, role: 'mid', hx: 0,   hz: -8  }, { team: 0, role: 'mid', hx: 15, hz: -6  },
  { team: 0, role: 'fwd', hx: -7,  hz: 10  }, { team: 0, role: 'fwd', hx: 7,   hz: 10  },
  { team: 1, role: 'gk',  hx: 0,   hz: 37  }, { team: 1, role: 'def', hx: -11, hz: 22  }, { team: 1, role: 'def', hx: 11, hz: 22  },
  { team: 1, role: 'mid', hx: -15, hz: 6   }, { team: 1, role: 'mid', hx: 0,   hz: 8   }, { team: 1, role: 'mid', hx: 15, hz: 6   },
  { team: 1, role: 'fwd', hx: -7,  hz: -10 }, { team: 1, role: 'fwd', hx: 7,   hz: -10 },
];
soccerForm.forEach((f, i) => {
  const jersey = f.role === 'gk' ? (f.team === 0 ? 0xE6B84C : 0x3C8A6E) : (f.team === 0 ? 0xC44D36 : 0x2F669E);
  const g = makeStudent(jersey, 0xC44D36, false, 0.94);
  const px = SOCCER_CX + f.hx, pz = SOCCER_CZ + f.hz;
  g.position.set(px, GROUND_Y + 0.18, pz); campus.add(g);
  soccerPlayers.push({
    g, team: f.team, role: f.role, hx: px, hz: pz, sX: px, sZ: pz, sTx: px, sTz: pz,
    sYaw: f.team === 0 ? 0 : Math.PI, sRethink: 0.5 + rnd() * 2.0, sKickT: 0,
  });
});
const soccerMatch = { bx: SOCCER_CX, bz: SOCCER_CZ, by: GROUND_Y + 0.42, vx: 0, vz: 0, vy: 0, mode: 'dribble', carrier: 4, dribbleT: 1.8, dribbleAng: 0, kickCool: 0 };

// 周一足球场庄严升旗仪式群组（实拍实锤在 400 米足球场三根旗杆下举行！周一 07:00–09:05 自动列队，其余时段解散踢球）
const mondayCeremonyGroup = new THREE.Group(); campus.add(mondayCeremonyGroup);
let flagRaiseElapsed = 0;
{
  // 主席台上 2 位值周发言老师 + 旗台前 3 位英姿挺拔国旗护卫队礼兵
  const speaker1 = makeTeacherPerson(0x2F465E, 'male');
  speaker1.position.set(41.8, GROUND_Y + 2.54, 88.0); speaker1.rotation.y = Math.PI / 2; speaker1.userData.staticPose = true;
  const speaker2 = makeTeacherPerson(0x8C4A52, 'female');
  speaker2.position.set(41.2, GROUND_Y + 2.54, 84.8); speaker2.rotation.y = Math.PI / 2; speaker2.userData.staticPose = true;
  mondayCeremonyGroup.add(speaker1, speaker2);
  [-1.8, 0, 1.8].forEach((gz) => {
    const guard = makeStudent(0x2B4C74, 0xC44D36, false, 1.0);
    guard.position.set(48.8, GROUND_Y + 0.22, 88 + gz); guard.rotation.y = -Math.PI / 2; guard.userData.staticPose = true;
    mondayCeremonyGroup.add(guard);
  });
  // 足球场草坪 4 个蓬中蓝白校服学生方阵（共 64 名肃立面向主席台三旗杆，InstancedMesh 极省性能不卡手机！）
  const formationPts = [];
  const blocks = [
    { x0: 76, z0: 66 }, { x0: 96, z0: 66 },
    { x0: 76, z0: 94 }, { x0: 96, z0: 94 },
  ];
  blocks.forEach(({ x0, z0 }) => {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      formationPts.push([x0 + c * 3.1, z0 + r * 3.2]);
    }
  });
  const nS = formationPts.length;
  const bodyIM = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0x3D6D9E, { roughness: 0.85 }), nS);
  const chestIM = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0xF2F0EA, { roughness: 0.85 }), nS);
  const legIM  = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0x2D3A4A, { roughness: 0.88 }), nS);
  const headIM = new THREE.InstancedMesh(UNIT_SPHERE_GEO, skinToneMat, nS);
  const hairIM = new THREE.InstancedMesh(UNIT_SPHERE_GEO, MAT(0x242220, { roughness: 0.88 }), nS);
  const fdm = new THREE.Object3D();
  formationPts.forEach(([px, pz], idx) => {
    const by = GROUND_Y + 0.20;
    fdm.rotation.set(0, -Math.PI / 2, 0);
    fdm.position.set(px, by + 0.36, pz); fdm.scale.set(0.32, 0.72, 0.24); fdm.updateMatrix(); legIM.setMatrixAt(idx, fdm.matrix);
    fdm.position.set(px, by + 1.02, pz); fdm.scale.set(0.42, 0.62, 0.26); fdm.updateMatrix(); bodyIM.setMatrixAt(idx, fdm.matrix);
    fdm.position.set(px - 0.14, by + 1.12, pz); fdm.scale.set(0.18, 0.26, 0.24); fdm.updateMatrix(); chestIM.setMatrixAt(idx, fdm.matrix);
    fdm.position.set(px, by + 1.54, pz); fdm.scale.set(0.19, 0.21, 0.19); fdm.updateMatrix(); headIM.setMatrixAt(idx, fdm.matrix);
    fdm.position.set(px + 0.03, by + 1.62, pz); fdm.scale.set(0.20, 0.15, 0.20); fdm.updateMatrix(); hairIM.setMatrixAt(idx, fdm.matrix);
  });
  [bodyIM, chestIM, legIM, headIM, hairIM].forEach((im) => { im.instanceMatrix.needsUpdate = true; im.castShadow = false; mondayCeremonyGroup.add(im); });
  // 4 位方阵前站立带队班主任
  [[71.5, 71], [91.5, 71], [71.5, 99], [91.5, 99]].forEach(([tx, tz], i) => {
    const tc = makeTeacherPerson(i % 2 ? 0x4E6478 : 0x7A4E48, i % 2 ? 'female' : 'male');
    tc.position.set(tx, GROUND_Y + 0.20, tz); tc.rotation.y = -Math.PI / 2; tc.userData.staticPose = true;
    mondayCeremonyGroup.add(tc);
  });
}

// 盛夏露天标准泳池热火朝天畅游（6 条泳道 + 5 条红白浮标泳道线 + 6 座出发跳台 + 10 名划水踢浪泳者 + 5 名戏水泳圈 + 遮阳伞热身同学与救生老师！）
const swimGroup = new THREE.Group(); campus.add(swimGroup);
const swimmers = [];
const swimCapCols = [0xE65A4F, 0xF2C249, 0x4592C4, 0x56B07A, 0xD96B96, 0x8C6CC4];
// 5 条红白相间立体泳道浮标线 + 北岸 6 座专业白蓝出发跳台
for (let l = 1; l <= 5; l++) {
  const lx = -108 - 14 + (28 / 6) * l;
  for (let z = 144.2; z <= 175.8; z += 1.6) {
    box(swimGroup, lx, Y_POOL + 0.34, z, 0.14, 0.12, 1.15, ((Math.round(z) + l) % 2 === 0) ? 0xE24E42 : 0xFAF8F3, { cast: false });
  }
}
for (let lane = 0; lane < 6; lane++) {
  const lx = -108 - 14 + (lane + 0.5) * (28 / 6);
  box(swimGroup, lx, Y_POOL + 0.54, 142.3, 0.88, 0.62, 0.88, 0xEFECE6);
  box(swimGroup, lx, Y_POOL + 0.86, 142.3, 0.92, 0.08, 0.92, 0x3D7DA6, { rx: 0.14, cast: false });
}
// 10 名标准泳池游泳者（含真实交替划水双臂 + 踢水双腿 + 动态白色椭圆浪花！）
for (let si = 0; si < 10; si++) {
  const lane = si % 6;
  const sg = new THREE.Group();
  const lx = -108 - 14 + (lane + 0.5) * (28 / 6) + (si >= 6 ? 0.55 : -0.35);
  const suitCol = swimCapCols[(si + 2) % 6];
  sphere(sg, 0, 0.18, 0.44, 0.19, 0xF2CCA6, { cast: false });
  sphere(sg, 0, 0.26, 0.42, 0.195, swimCapCols[si % 6], { sy: 0.72, cast: false });
  box(sg, 0, 0.10, -0.06, 0.38, 0.18, 0.84, suitCol, { cast: false });
  // 左右划水手臂（绕肩部前伸轮转划水！）
  const armL = new THREE.Group(); armL.position.set(-0.26, 0.16, 0.24);
  box(armL, 0, 0, 0.26, 0.11, 0.11, 0.56, 0xF2CCA6, { cast: false }); sg.add(armL);
  const armR = new THREE.Group(); armR.position.set(0.26, 0.16, 0.24);
  box(armR, 0, 0, 0.26, 0.11, 0.11, 0.56, 0xF2CCA6, { cast: false }); sg.add(armR);
  // 左右踢水小腿
  const legL = box(sg, -0.11, 0.08, -0.66, 0.11, 0.10, 0.46, 0xF2CCA6, { cast: false });
  const legR = box(sg,  0.11, 0.08, -0.66, 0.11, 0.10, 0.46, 0xF2CCA6, { cast: false });
  const splash = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.82, 16), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.66, side: THREE.DoubleSide }));
  splash.rotation.x = -Math.PI / 2; splash.position.set(0, 0.06, -0.58); sg.add(splash);
  const startZ = 146 + ((si * 3.1) % 24);
  sg.position.set(lx, Y_POOL + 0.32, startZ);
  swimGroup.add(sg);
  swimmers.push({ g: sg, armL, armR, legL, legR, splash, lx, z: startZ, dir: si % 2 === 0 ? 1 : -1, spd: 2.3 + (si % 3) * 0.48, phase: si * 0.95 });
}
const ringSwimmers = [];
[[-78, 154, 3.6, 0xF2728C], [-78, 154, -3.0, 0x4EAED6], [-78, 154, 1.4, 0x72C27A], [-67, 166, 2.5, 0xF4C246], [-67, 166, -2.0, 0xE87A52]].forEach(([cx, cz, off, col], i) => {
  const rg = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.16, 8, 16), MAT(col, { roughness: 0.36 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.10; rg.add(ring);
  sphere(rg, 0, 0.30, 0, 0.19, 0xF2CCA6, { cast: false });
  sphere(rg, 0, 0.38, 0, 0.195, swimCapCols[(i + 3) % 6], { sy: 0.72, cast: false });
  rg.position.set(cx + off, Y_POOL + 0.33, cz);
  swimGroup.add(rg); ringSwimmers.push({ g: rg, cx, cz, rad: Math.abs(off), ang: i * 1.4 });
});
// 泳池东岸红衣救生老师 + 2 把遮阳伞 + 2 位岸边热身同学
const lifeguard = makeTeacherPerson(0xC83E37, 'male');
lifeguard.position.set(-91.5, Y_POOL + 0.24, 160); lifeguard.rotation.y = -Math.PI / 2; lifeguard.userData.staticPose = true;
swimGroup.add(lifeguard);
[[-90.5, 148, 0x3D82B2], [-90.5, 171, 0xD85E48]].forEach(([ux, uz, uc]) => {
  cyl(swimGroup, ux, Y_POOL + 1.55, uz, 0.05, 0.06, 2.7, 0xE6E4DC, { seg: 6 });
  const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.72, 10), MAT(uc, { roughness: 0.72, side: THREE.DoubleSide }));
  top.position.set(ux, Y_POOL + 2.95, uz); top.castShadow = true; swimGroup.add(top);
});
[[-92.2, 152], [-92.2, 167]].forEach(([px, pz], i) => {
  const st = makeStudent(i === 0 ? 0x4592C4 : 0xE65A4F, 0xF2C249, i === 1, 0.94);
  st.position.set(px, Y_POOL + 0.24, pz); st.rotation.y = -Math.PI / 2; st.userData.staticPose = true;
  swimGroup.add(st);
});

// 室外 4 片篮球场错峰打球学子 + 抛物线投篮篮球 + 书案路长凳看书学子
const bballPlayers = [];
[[-108, 88, 0xC44D36], [-104, 86, 0x2F669E], [-75, 112, 0x45806E], [-71, 114, 0xD4924A]].forEach(([bx, bz, col], i) => {
  const p = makeStudent(col, 0x5A85A8, false, 0.94);
  p.position.set(bx, Y_AUX + 0.16, bz); campus.add(p);
  bballPlayers.push({ g: p, cx: i < 2 ? -108 : -75, cz: i < 2 ? 88 : 112, ang: i * 1.6, rad: 3.4 + (i % 2) * 1.4 });
});
const bballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), MAT(0xD8682B, { roughness: 0.65 }));
bballMesh.position.set(-108, Y_AUX + 1.5, 88); campus.add(bballMesh);
// 长凳读书学子（书案路西侧路肩长凳，绝不占车行道！）
[-74, -16].forEach((bz, i) => {
  const sp = makeStudent(i === 0 ? 0x52887A : 0x4B7FA8, 0xCFA856, i === 0, 0.92);
  sp.position.set(-101.2, Y_AUX + 0.18, bz); sp.rotation.y = Math.PI / 2;
  sp.userData.staticPose = true;
  box(sp, 0, 0.96, 0.34, 0.32, 0.04, 0.24, 0xFAF6EC, { rx: 0.45, cast: false }); // 手持摊开课本
  campus.add(sp);
});
// 立体校园步行路线：[x, z, y] 沿平段与坡道平顺上下行（避开看台与挡墙！）
const ROUTES = [
  [[146, -41, Y_PLAZA], [34, -41, Y_PLAZA], [22, -38, Y_MID]],
  [[21,-40,Y_MID],[21,-19,Y_MID], [17, 46, Y_MID], [-46, 58, Y_MID], [-88,58,Y_AUX]],
  [[-95, -80, Y_AUX], [-95, 48, Y_AUX], [-152, 56, Y_AUX]],
  [[-210,-82,Y_LIFE],[-205.7,-86,Y_LIFE],[-205.7,-118.5,Y_LIFE],[-118,-118.5,Y_LIFE],[-98,-118.5,Y_AUX]],
  [[-212, -40, Y_LIFE], [-212, 42, Y_LIFE], [-204, 42, Y_LIFE], [-162,42,Y_AUX], [-162,58,Y_AUX], [-95, 58, Y_AUX]],
  [[54, 16, GROUND_Y], [21, 16, Y_MID], [17, 58, Y_MID], [-41.5, 68, Y_MID], [-41.5, 146, Y_MID]],
];
const shirtCols = [0x4B7FA8, 0x5A8BB5, 0xEFECE6, 0x4B7FA8, 0xC47464, 0x52887A];
const umbCols = [0xC46556, 0x5A85A8, 0xCFA856, 0x826E9C, 0x5C947C];
const walkers = [];
for (let i = 0; i < 36; i++) {
  const mesh = makeStudent(shirtCols[i % shirtCols.length], umbCols[i % umbCols.length]);
  mesh.position.y = GROUND_Y + 0.08; campus.add(mesh);
  walkers.push({ mesh, route: ROUTES[i % ROUTES.length], u: (i * 0.17) % 1, dir: i % 2 === 0 ? 1 : -1, speed: 0.024 + (i % 5) * 0.007, offX: ((i % 3) - 1) * 1.3, offZ: (((i * 7) % 3) - 1) * 1.1 });
}
function sampleRoute(pts, u) {
  let total = 0; const segs = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); total += l; }
  let target = clamp01(u) * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const t = segs[i] ? target / segs[i] : 0;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      const y = pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t;
      return [x, z, Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), y];
    }
    target -= segs[i];
  }
  return [pts[0][0], pts[0][1], 0, pts[0][2]];
}

const RAIN_COUNT = IS_MOBILE ? 900 : 1400;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_COUNT * 6);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (rnd() - 0.5) * 560, ry = rnd() * 140, rz = (rnd() - 0.5) * 560;
  rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
  rainPos[i * 6 + 3] = rx - 1.2; rainPos[i * 6 + 4] = ry - 6.5; rainPos[i * 6 + 5] = rz + 1.2;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xC8D8E6, transparent: true, opacity: 0.44 }));
rainLines.visible = false; scene.add(rainLines);
const lightningBolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 120, 0), new THREE.Vector3(0, 20, 0)]), new THREE.LineBasicMaterial({ color: 0xEEF6FF, transparent: true, opacity: 0.95, fog: false }));
lightningBolt.visible = false; scene.add(lightningBolt);
let lightningFlash = 0, nextLightningAt = 0, thunderAudioCtx = null;
function playSoftThunder() {
  if (typeof window.__pengxiBgmMuted === 'function' && window.__pengxiBgmMuted()) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!thunderAudioCtx) thunderAudioCtx = new AC();
    if (thunderAudioCtx.state === 'suspended') return;
    const ctx = thunderAudioCtx, dur = 2.4, sr = ctx.sampleRate;
    const buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.9));
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(115, ctx.currentTime); lp.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.001, ctx.currentTime); g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.16); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(lp); lp.connect(g); g.connect(ctx.destination); src.start();
  } catch (_) {}
}

/* 春日花瓣飘落粒子（清雅 180 片，全景与近景兼顾清晰且不糊屏） */
const PETAL_COUNT = 180;
const petalGeo = new THREE.PlaneGeometry(1.75, 1.12);
const petalMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
const petalData = [];
const petalDummy = new THREE.Object3D();
const petalPalette = [new THREE.Color(0xE85A7A), new THREE.Color(0xF48CA4), new THREE.Color(0xFFBBC9), new THREE.Color(0xFFF0F4)];
for (let i = 0; i < PETAL_COUNT; i++) {
  const p = {
    x: -185 + rnd() * 370, y: 6 + rnd() * 94, z: -140 + rnd() * 305,
    vx: 4.2 + rnd() * 4.4, vy: 4.6 + rnd() * 4.2, vz: (rnd() - 0.5) * 2.8,
    rx: rnd() * Math.PI * 2, ry: rnd() * Math.PI * 2, rz: rnd() * Math.PI * 2,
    spin: 1.4 + rnd() * 2.2, phase: rnd() * Math.PI * 2, scale: 0.80 + rnd() * 0.72,
  };
  petalData.push(p);
  petalMesh.setColorAt(i, petalPalette[i % petalPalette.length]);
  petalDummy.position.set(p.x, p.y, p.z); petalDummy.rotation.set(p.rx, p.ry, p.rz); petalDummy.scale.setScalar(p.scale);
  petalDummy.updateMatrix(); petalMesh.setMatrixAt(i, petalDummy.matrix);
}
petalMesh.instanceMatrix.needsUpdate = true;
if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
petalMesh.visible = false; campus.add(petalMesh);

/* 金秋落叶粒子（190 片飘落 + 360 片铺落于广场、跪象路、书案路与怀昔园地面） */
const LEAF_COUNT = 190;
const leafGeo = new THREE.PlaneGeometry(1.80, 1.12);
const leafMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
const leafData = [];
const leafPalette = [new THREE.Color(0xF0C23E), new THREE.Color(0xE38E2D), new THREE.Color(0xD15D32), new THREE.Color(0xF5D969)];
for (let i = 0; i < LEAF_COUNT; i++) {
  const p = {
    x: -185 + rnd() * 370, y: 6 + rnd() * 94, z: -140 + rnd() * 305,
    vx: 3.4 + rnd() * 3.8, vy: 4.0 + rnd() * 3.8, vz: (rnd() - 0.5) * 2.6,
    rx: rnd() * Math.PI * 2, ry: rnd() * Math.PI * 2, rz: rnd() * Math.PI * 2,
    spin: 1.6 + rnd() * 2.4, phase: rnd() * Math.PI * 2, scale: 0.80 + rnd() * 0.75,
  };
  leafData.push(p);
  leafMesh.setColorAt(i, leafPalette[i % leafPalette.length]);
  petalDummy.position.set(p.x, p.y, p.z); petalDummy.rotation.set(p.rx, p.ry, p.rz); petalDummy.scale.setScalar(p.scale);
  petalDummy.updateMatrix(); leafMesh.setMatrixAt(i, petalDummy.matrix);
}
leafMesh.instanceMatrix.needsUpdate = true;
if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
leafMesh.visible = false; campus.add(leafMesh);

const GROUND_LEAF_COUNT = 360;
const gLeafMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 0.90), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.92, side: THREE.DoubleSide }), GROUND_LEAF_COUNT);
const gLeafZones = [
  [36, 146, -66, -24, Y_PLAZA],     // 校前广场
  [12, 22, -96, 42, Y_MID],         // 跪象路东段
  [-100, -90, -98, 54, Y_AUX],      // 书案路
  [-154, -116, -68, -46, Y_AUX],    // 怀昔园
  [-190, -124, -121.5, -115.0, Y_LIFE], // 环溪路食堂门前（稳落高台马路内零悬空）
];
for (let i = 0; i < GROUND_LEAF_COUNT; i++) {
  const zb = gLeafZones[i % gLeafZones.length];
  const lx = zb[0] + rnd() * (zb[1] - zb[0]), lz = zb[2] + rnd() * (zb[3] - zb[2]);
  petalDummy.position.set(lx, zb[4] + 0.14, lz);
  petalDummy.rotation.set(-Math.PI / 2, rnd() * Math.PI * 2, 0);
  petalDummy.scale.setScalar(0.65 + rnd() * 0.85);
  petalDummy.updateMatrix(); gLeafMesh.setMatrixAt(i, petalDummy.matrix);
  gLeafMesh.setColorAt(i, leafPalette[i % leafPalette.length]);
}
gLeafMesh.instanceMatrix.needsUpdate = true;
if (gLeafMesh.instanceColor) gLeafMesh.instanceColor.needsUpdate = true;
gLeafMesh.visible = false; campus.add(gLeafMesh);

/* 冬日漫天飞雪粒子（620 片柔白雪花覆盖凤凰山与四级台地） */
const SNOW_COUNT = IS_MOBILE ? 420 : 620;
const snowFlakeMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.82, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }), SNOW_COUNT);
const snowData = [];
const snowPalette = [new THREE.Color(0xFFFFFF), new THREE.Color(0xF0F7FD), new THREE.Color(0xDFEEF9)];
for (let i = 0; i < SNOW_COUNT; i++) {
  const p = {
    x: -220 + rnd() * 420, y: 4 + rnd() * 105, z: -170 + rnd() * 365,
    vx: 1.8 + rnd() * 2.4, vy: 4.8 + rnd() * 4.4, vz: (rnd() - 0.5) * 2.0,
    rx: rnd() * Math.PI * 2, ry: rnd() * Math.PI * 2, rz: rnd() * Math.PI * 2,
    spin: 0.8 + rnd() * 1.4, phase: rnd() * Math.PI * 2, scale: 0.68 + rnd() * 0.88,
  };
  snowData.push(p);
  snowFlakeMesh.setColorAt(i, snowPalette[i % snowPalette.length]);
  petalDummy.position.set(p.x, p.y, p.z); petalDummy.rotation.set(p.rx, p.ry, p.rz); petalDummy.scale.setScalar(p.scale);
  petalDummy.updateMatrix(); snowFlakeMesh.setMatrixAt(i, petalDummy.matrix);
}
snowFlakeMesh.instanceMatrix.needsUpdate = true;
if (snowFlakeMesh.instanceColor) snowFlakeMesh.instanceColor.needsUpdate = true;
snowFlakeMesh.visible = false; campus.add(snowFlakeMesh);

/* 夜晚静谧星空（420 颗分级闪烁星点）+ 凤凰山方向高悬皎洁明月（同步映入跪象池与泳池水中月！） */
const nightSkyGroup = new THREE.Group();
scene.add(nightSkyGroup);
const starGlowTex = (() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(244,248,255,0.72)'); g.addColorStop(1, 'rgba(220,234,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function makeStarLayer(count, size, minElev, palette) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), tmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const th = rnd() * Math.PI * 2, ph = minElev + rnd() * (Math.PI * 0.46 - minElev), r = 1040 + rnd() * 80;
    pos[i * 3] = Math.cos(th) * Math.cos(ph) * r; pos[i * 3 + 1] = Math.sin(ph) * r; pos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
    tmp.setHex(palette[i % palette.length]); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ map: starGlowTex, size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  nightSkyGroup.add(new THREE.Points(geo, mat));
  return mat;
}
const starMat = makeStarLayer(340, 2.8, 0.08, [0xFFFFFF, 0xDCEBFF, 0xFFF4DC, 0xE8F1FF]);
const starBrightMat = makeStarLayer(80, 5.0, 0.12, [0xFFF8E6, 0xCFE4FF, 0xFFFFFF, 0xFFE8C2]);

const moonTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(58, 56, 8, 64, 64, 58);
  g.addColorStop(0, '#FFFDF5'); g.addColorStop(0.76, '#F4EEDB'); g.addColorStop(0.93, '#DFD8C4'); g.addColorStop(1, 'rgba(223,216,196,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.clip();
  for (const [mx, my, mr, a] of [[46, 48, 17, 0.12], [68, 42, 13, 0.10], [78, 66, 16, 0.11], [54, 76, 12, 0.08]]) {
    const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
    mg.addColorStop(0, `rgba(148,144,132,${a})`); mg.addColorStop(1, 'rgba(148,144,132,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const moonHaloTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,250,232,0.55)'); g.addColorStop(0.36, 'rgba(216,232,255,0.22)'); g.addColorStop(1, 'rgba(180,210,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const moonDiscMat = new THREE.SpriteMaterial({ map: moonTex, transparent: true, opacity: 0, depthWrite: false, fog: false });
const moonHaloMat = new THREE.SpriteMaterial({ map: moonHaloTex, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
const moonDisc = new THREE.Sprite(moonDiscMat), moonHalo = new THREE.Sprite(moonHaloMat);
const MOON_DIR = new THREE.Vector3(-0.36, 0.24, -0.90).normalize();
moonDisc.position.copy(MOON_DIR).multiplyScalar(1050); moonDisc.scale.set(58, 58, 1);
moonHalo.position.copy(MOON_DIR).multiplyScalar(1062); moonHalo.scale.set(205, 205, 1);
nightSkyGroup.add(moonHalo, moonDisc);

/* 凤凰山与川中浅丘上空盘旋飞鸟群（14 只白鹭与山雀，振翅滑翔交替，雷雨与深夜自动归巢！） */
const skyBirds = [];
{
  const birdWhiteMat = MAT(0xFAF8F2, { roughness: 0.65, side: THREE.DoubleSide });
  const birdDarkMat = MAT(0x3A414A, { roughness: 0.72, side: THREE.DoubleSide });
  const wingShapeL = new THREE.Shape();
  wingShapeL.moveTo(0, 0); wingShapeL.quadraticCurveTo(-0.55, 0.18, -1.35, -0.28);
  wingShapeL.lineTo(-1.02, -0.44); wingShapeL.quadraticCurveTo(-0.42, -0.14, 0, -0.34); wingShapeL.closePath();
  const wingGeoL = new THREE.ShapeGeometry(wingShapeL); wingGeoL.rotateX(-Math.PI / 2);
  const wingGeoR = wingGeoL.clone(); wingGeoR.scale(-1, 1, 1);
  const bodyGeo = new THREE.ConeGeometry(0.14, 0.92, 5); bodyGeo.rotateX(Math.PI / 2);
  [
    { cx: 48,   cz: -120, rx: 68, rz: 48, y: 54, speed:  0.18, count: 5, white: true },  // 凤凰山主峰与勤政楼上空盘旋白鹭
    { cx: -60,  cz: -28,  rx: 82, rz: 66, y: 46, speed: -0.15, count: 5, white: false }, // 文昌大楼与怀昔园上空山雀
    { cx: 40,   cz: 92,   rx: 64, rz: 52, y: 42, speed:  0.17, count: 4, white: true },  // 体育馆与田径场上空白鹭
  ].forEach((fl, fi) => {
    for (let i = 0; i < fl.count; i++) {
      const g = new THREE.Group(), mat = fl.white ? birdWhiteMat : birdDarkMat;
      g.add(new THREE.Mesh(bodyGeo, mat));
      const lw = new THREE.Group(); lw.add(new THREE.Mesh(wingGeoL, mat));
      const rw = new THREE.Group(); rw.add(new THREE.Mesh(wingGeoR, mat));
      g.add(lw, rw); g.scale.setScalar(fl.white ? (1.05 + (i % 3) * 0.14) : (0.82 + (i % 3) * 0.12));
      campus.add(g);
      skyBirds.push({
        g, lw, rw, cx: fl.cx + (i - 2) * 5, cz: fl.cz + ((i % 2) ? 4 : -4),
        rx: fl.rx + (i - 2) * 4, rz: fl.rz + (i - 2) * 3, baseY: fl.y + (i - 2) * 2.8,
        speed: fl.speed * (0.92 + (i % 3) * 0.06), angle: fi * 2.1 + i * 0.36,
        flapPhase: i * 1.45 + fi * 2.3, flapSpeed: fl.white ? 5.6 : 8.2, winterKeep: fi === 0,
      });
    }
  });
}

const DAY_NAMES = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
let simDay = 1, simMin = 445, speedMult = 1, paused = false, pinsVisible = true;
let weatherMode = 'sunny', weatherManual = false;
let tourOn = true, tourPaused = false, tourIdx = 0, tourElapsed = 0, tourWasUserPaused = false;
// 开屏 13 秒电影感四季流转过场（边导览边依次演完 春樱 → 盛夏 → 秋叶 → 冬雪 → 雷雨）
const SHOWCASE_SEQ = ['blossom', 'sunny', 'autumn', 'snow', 'rain'];
const SHOWCASE_TITLES = { blossom: '春日飘花', sunny: '盛夏晴朗', autumn: '金秋落叶', snow: '冬日雪景', rain: '刮风雷雨' };
const SHOWCASE_STEP_SEC = 2.6;
let seasonShowcaseOn = false, seasonShowcaseElapsed = 0, seasonShowcaseStep = -1;
function startSeasonShowcase() { seasonShowcaseOn = true; seasonShowcaseElapsed = 0; seasonShowcaseStep = -1; }
function stopSeasonShowcase() { if (!seasonShowcaseOn) return; seasonShowcaseOn = false; seasonShowcaseStep = -1; updateTourBar(); }

/* ============================================================================
   12.5 蓬溪四级立体台地顺坡自由漫步 + 左下角全局通用虚拟小摇杆
   ============================================================================ */
const WALK_SPOTS = {
  gate:     { x: 112,  z: -41,    yaw: -Math.PI / 2,    pitch: -0.16, name: '正门德才广场' },
  wenchang: { x: 40,   z: -38,    yaw: -Math.PI / 2,    pitch: -0.14, name: '文昌大楼石梯' },
  huaixi:   { x: -96,  z: -56,    yaw: -Math.PI * 0.52, pitch: -0.16, name: '怀昔园与书案路' },
  garden:   { x: -110.2, z: -43.0, yaw: -Math.PI * 0.5, pitch: -0.14, name: '怀昔园班级小菜园' },
  canteen:  { x: -146, z: -118.2, yaw: -Math.PI * 0.72, pitch: -0.15, name: '高台沁馨苑食堂' },
  gym:      { x: -44,  z: 122,    yaw: Math.PI * 0.5,   pitch: -0.15, name: '波浪体育馆高台' },
  track:    { x: 64,   z: 88,     yaw: Math.PI * 0.45,  pitch: -0.16, name: '400米标准田径场' },
  snackshop:{ x: 193.4,z: -48,    yaw: Math.PI * 0.5,   pitch: -0.10, name: '大型零食有鸣超市' },
  hospital: { x: 193.0,z: -5.0,   yaw: Math.PI * 0.5,   pitch: -0.06, name: '蓬溪综合医院 · 宝可梦治疗中心' },
  pokeballs:{ x: 100.0,z: 38.2,   yaw: Math.PI,         pitch: -0.10, name: '操场三大传说精灵球' },
};
const walkPos = new THREE.Vector3(112, Y_PLAZA, -41);
let walkCurY = Y_PLAZA;
let walkYaw = -Math.PI / 2, walkPitch = -0.16, walkYawTarget = -Math.PI / 2, walkPitchTarget = -0.16;
let walkAvatarYaw = -Math.PI / 2;
let walkLookManualUntil = 0;
let walkOrbit = null; // 漫步「↻ 绕一圈」状态机：{ time, angle, focus, paused, returnAngle?, returnFocus? }
const walkJump = { y: 0, vy: 0, count: 0, flip: 0, landSquash: 0 };
const walkAnim = { phase: 0, clock: 0, move: 0, run: 0, air: 0 };
let walkTarget = null, walkBob = 0, walkThirdPerson = true, walkActiveSpot = 'gate', walkNearbyRef = null, walkNearbyTick = 0;
let walkDragged = false;
const walkKeys = Object.create(null);

function syncWalkOrbitUI() {
  const btn = $('#walkOrbitBtn');
  if (!btn) return;
  btn.hidden = !walkThirdPerson;
  btn.dataset.state = !walkOrbit ? 'idle' : (walkOrbit.paused ? 'paused' : 'playing');
  btn.textContent = !walkOrbit ? '↻ 绕一圈' : (walkOrbit.paused ? '↩ 归位' : 'Ⅱ 停在这');
}
function resetWalkOrbit() {
  walkOrbit = null;
  document.body.classList.remove('walk-orbit');
  syncWalkOrbitUI();
}
function toggleWalkOrbit() {
  if (!walkOn || !walkThirdPerson) return;
  if (!walkOrbit) {
    walkOrbit = { time: 0, angle: 0, focus: 0, paused: false };
    document.body.classList.add('walk-orbit');
  } else if (!walkOrbit.paused) {
    walkOrbit.paused = true;
  } else {
    const a = walkOrbit.angle;
    walkOrbit.paused = false;
    walkOrbit.returnAngle = Math.atan2(Math.sin(a), Math.cos(a));
    walkOrbit.returnFocus = walkOrbit.focus;
    walkOrbit.time = 0;
  }
  syncWalkOrbitUI();
}
function updateWalkOrbit(dt) {
  if (!walkOrbit) return;
  const o = walkOrbit;
  const ease = (t) => THREE.MathUtils.smoothstep(t, 0, 1);
  o.time += dt;
  if (o.returnAngle !== undefined) {
    const k = 1 - ease(o.time / 0.55);
    o.angle = o.returnAngle * k;
    o.focus = o.returnFocus * k;
    if (k <= 0.0001) resetWalkOrbit();
  } else if (o.paused) {
    o.focus += (1 - o.focus) * (1 - Math.exp(-dt * 6));
  } else {
    // 前 3 秒绕至正对面、正对面停 1 秒、后 3 秒回到原位，起止平滑拉近拉远
    o.angle = Math.PI * (ease(o.time / 3) + ease((o.time - 4) / 3));
    o.focus = ease(o.time / 0.85) * ease((7 - o.time) / 0.85);
    if (o.time >= 7) resetWalkOrbit();
  }
}
function updateJumpDotsUI() {
  const dots = document.querySelectorAll('#walkJumpDots i');
  dots.forEach((d, i) => d.classList.toggle('on', i < walkJump.count));
  const btn = $('#walkJumpBtn');
  if (btn) btn.classList.toggle('combo3', walkJump.count >= 3);
}
function triggerWalkJump() {
  if (!walkOn) return false;
  if (walkJump.count >= 3) return false;
  walkJump.count += 1;
  const impulses = [0, 8.4, 9.6, 11.0];
  walkJump.vy = impulses[walkJump.count];
  if (walkJump.count === 3) walkJump.flip = 0.001;
  walkJump.landSquash = 0;
  updateJumpDotsUI();
  const btn = $('#walkJumpBtn');
  if (btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 120);
  }
  return true;
}

// 轻点路面暖玉脉冲导航圈
const walkMarker = new THREE.Group(); walkMarker.visible = false;
const walkRingIn = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.72, 24), new THREE.MeshBasicMaterial({ color: 0xF5BE42, side: THREE.DoubleSide, transparent: true, opacity: 0.90, depthWrite: false }));
walkRingIn.rotation.x = -Math.PI / 2;
const walkRingPulse = new THREE.Mesh(new THREE.RingGeometry(0.74, 1.04, 24), new THREE.MeshBasicMaterial({ color: 0xFFE38A, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false }));
walkRingPulse.rotation.x = -Math.PI / 2;
walkMarker.add(walkRingIn, walkRingPulse); campus.add(walkMarker);

// 8 位蓬溪中学漫步主角（全面接入 js/people.js 雕塑级放样人物 + 四季换装 + 脚底软阴影 + 雨天撑伞 + 老师 0.58× 慢步）
const WALK_AVATARS = [
  {
    id: 'boy_blue', group: '男学生', speedLabel: '步速正常 · 短发', label: '男学生 · 蓝白校服', short: '蓝白校服', tag: '短发 · 校服长裤',
    isTeacher: false, gender: 'male', speedMult: 1.0, eyeOffset: 0.0, umb: 0xC44D36,
    profile: { cut: 'tousled', style: 'backpack', collar: true, tieColor: 0x243B5C, shirt: 0x3E6E96, pants: 0x25344A, winterColor: 0x263B59, scarfColor: 0xE8BA4A, bagColor: 0x244F45, hair: 0x211A16, skin: 0xF1C7A3, height: 0.96, whiteShoes: true },
  },
  {
    id: 'boy_white', group: '男学生', speedLabel: '步速正常 · 短发', label: '男学生 · 白衬衣', short: '白衬衣', tag: '微棕短发 · 领带',
    isTeacher: false, gender: 'male', speedMult: 1.0, eyeOffset: 0.0, umb: 0x3D6E96,
    profile: { cut: 'crop', glasses: true, style: 'backpack', collar: true, tieColor: 0x243B5C, shirt: 0xF2EFE8, autumnColor: 0xE5DDD0, pants: 0x233247, winterColor: 0x3A4756, scarfColor: 0xD98A3A, bagColor: 0x2E3F57, hair: 0x463022, skin: 0xF1C7A3, height: 0.96, whiteShoes: true },
  },
  {
    id: 'boy_sport', group: '男学生', speedLabel: '步速正常 · 短发', label: '男学生 · 运动卫衣', short: '运动卫衣', tag: '短发 · 砖红卫衣',
    isTeacher: false, gender: 'male', speedMult: 1.02, eyeOffset: 0.0, umb: 0x2C6E58,
    profile: { cut: 'side', style: 'backpack', collar: false, shirt: 0xB84A3A, pants: 0x29323E, winterColor: 0x7A2F2D, scarfColor: 0xE8BA4A, bagColor: 0x4A545E, hair: 0x211A16, skin: 0xEFC29C, height: 0.97, whiteShoes: true },
  },
  {
    id: 'girl_long', group: '女学生', speedLabel: '步速正常 · 长发裙装', label: '女学生 · 披肩长发', short: '披肩长发', tag: '及腰长发 · 侧挎包',
    isTeacher: false, gender: 'female', speedMult: 1.0, eyeOffset: -0.05, umb: 0xD96C7E,
    profile: { cut: 'long', slim: true, style: 'skirt', collar: true, bowTie: true, tieColor: 0xC43B3B, bagType: 'sidebag', bagColor: 0xB68A5A, shirt: 0xEEF2F7, autumnColor: 0xE5DDD0, skirtColor: 0x243B5C, skirtTrim: 0xF5F2EA, winterColor: 0x8A3336, scarfColor: 0xE6DFD2, hair: 0x1F1916, skin: 0xF4CFB0, height: 0.94, ribbonColor: 0xA6343C },
  },
  {
    id: 'girl_pony', group: '女学生', speedLabel: '步速正常 · 长发裙装', label: '女学生 · 高马尾红裙', short: '高马尾红裙', tag: '长马尾 · 红百褶裙',
    isTeacher: false, gender: 'female', speedMult: 1.0, eyeOffset: -0.05, umb: 0xE6A545,
    profile: { cut: 'pony', slim: true, style: 'skirt', collar: true, bowTie: true, tieColor: 0x243B5C, bagType: 'backpack', bagColor: 0x346355, accent: 0xD4403A, shirt: 0x527EA8, autumnColor: 0x486E94, skirtColor: 0x8A2E3B, skirtTrim: 0xF5F2EA, winterColor: 0x2F5246, scarfColor: 0xE8BA4A, hair: 0x463022, skin: 0xF4CFB0, height: 0.95 },
  },
  {
    id: 'girl_twin', group: '女学生', speedLabel: '步速正常 · 长发裙装', label: '女学生 · 双马尾开衫', short: '双马尾', tag: '动态双马尾 · 百褶裙',
    isTeacher: false, gender: 'female', speedMult: 1.0, eyeOffset: -0.05, umb: 0x6B8EB8,
    profile: { cut: 'twin', slim: true, style: 'skirt', collar: true, bowTie: true, tieColor: 0xB83A3A, bagType: 'backpack', bagColor: 0x8C583A, accent: 0xD4403A, shirt: 0xE6C6A8, skirtColor: 0x2B4263, skirtTrim: 0xF5F2EA, winterColor: 0x8A3336, scarfColor: 0xC93832, hair: 0x1F1916, skin: 0xF4CFB0, height: 0.93 },
  },
  {
    id: 'teacher_male', group: '老师', speedLabel: '从容慢步 · 0.58×', label: '男老师 · 儒雅西装', short: '男老师', tag: '短发 · 慢步公文包',
    isTeacher: true, gender: 'male', speedMult: 0.58, eyeOffset: 0.20, umb: 0x243C58,
    profile: { adult: true, cut: 'side', glasses: true, style: 'briefcase', shirt: 0x293D54, pants: 0x232A34, winterColor: 0x232933, scarfColor: 0x3B6E94, innerColor: 0xFAF8F3, tieColor: 0x7A2A2A, bagColor: 0x4D3020, hair: 0x1F1B18, skin: 0xEDC29D, height: 1.10, widthScale: 0.92 },
  },
  {
    id: 'teacher_female', group: '老师', speedLabel: '从容慢步 · 0.58×', label: '女老师 · 温婉套装裙', short: '女老师', tag: '长发 · 慢步过膝裙',
    isTeacher: true, gender: 'female', speedMult: 0.58, eyeOffset: 0.14, umb: 0x6E3D4B,
    profile: { adult: true, cut: 'long', slim: true, style: 'longcoat', handTote: true, shirt: 0x8C424B, skirtColor: 0x8C424B, winterColor: 0x5C2C34, winterSkirtColor: 0x3A2E35, scarfColor: 0xE6DFD2, innerColor: 0xFAF6EE, bagColor: 0x5C3328, hair: 0x1F1815, skin: 0xF4CFB0, height: 1.05, widthScale: 0.88, noHairRibbon: true },
  },
];

const walkAvatar = new THREE.Group();
walkAvatar.visible = false;
const walkFootShadow = makeFootShadow(0.42);
walkAvatar.add(walkFootShadow);
campus.add(walkAvatar);
const walkAvatarCache = new Map(); // `${roleId}:${season}` -> { parts, umb, holder }
function normalizeWalkRoleId(id) {
  if (id === 'teacher_fem') return 'teacher_female';
  return WALK_AVATARS.some((r) => r.id === id) ? id : 'boy_blue';
}
let walkRoleId = (() => {
  try {
    const saved = localStorage.getItem('px_walk_role');
    if (saved) return normalizeWalkRoleId(saved);
  } catch (_) {}
  return 'boy_blue';
})();
let walkAvatarActiveEntry = null;
let walkAvatarPhase = 0;

function getCurrentSeasonKey() {
  return weatherMode === 'snow' ? 'winter' : (weatherMode === 'autumn' ? 'autumn' : (weatherMode === 'blossom' ? 'spring' : 'summer'));
}
function getActiveWalkRole() {
  return WALK_AVATARS.find((r) => r.id === walkRoleId) || WALK_AVATARS[0];
}
function applySinglePersonSeason(p, season) {
  const isWin = season === 'winter', isSum = season === 'summer';
  if (p.body && p.summerCol !== undefined) {
    p.body.material.color.setHex(isWin ? p.winterCol : (season === 'autumn' ? p.autumnCol : p.summerCol));
    p.body.scale.set(isWin ? 1.14 : (p.baseSX || 1.0), p.body.scale.y, isWin ? 1.14 : (p.baseSZ || 1.0));
  }
  if (p.sleeveMat) p.sleeveMat.color.setHex(isWin ? p.winterCol : (season === 'autumn' ? p.autumnCol : p.summerCol));
  if (p.forearms) p.forearms.forEach((fm) => { fm.material = isSum ? skinToneMat : p.sleeveMat; });
  if (p.girlLegs) p.girlLegs.forEach((lm) => { lm.material = isWin ? tightWinterMat : skinToneMat; });
  if (p.skirtMat && p.summerSkirtCol !== undefined) p.skirtMat.color.setHex(isWin ? p.winterSkirtCol : p.summerSkirtCol);
  if (p.scarf) p.scarf.visible = isWin;
}
function ensureWalkAvatarEntry(cfg, season) {
  const sKey = (season === 'spring' || season === 'autumn' || season === 'winter') ? season : 'summer';
  const cacheKey = `${cfg.id}:${sKey}`;
  let entry = walkAvatarCache.get(cacheKey);
  if (!entry) {
    const holder = new THREE.Group();
    const parts = makeSculptPerson(cfg.profile, sKey);
    holder.add(parts.model);
    const umb = makeUmbrella(cfg.umb || 0xC44D36);
    umb.position.y = cfg.isTeacher ? 0.16 : 0.04;
    holder.add(umb);
    holder.visible = false;
    walkAvatar.add(holder);
    entry = { parts, umb, holder, season: sKey, roleId: cfg.id };
    walkAvatarCache.set(cacheKey, entry);
  }
  return entry;
}

const lastRoleByGender = { male: 'boy_blue', female: 'girl_long' };
{
  const initRole = getActiveWalkRole();
  lastRoleByGender[initRole.gender] = initRole.id;
}
function renderWalkRoleUI() {
  const active = getActiveWalkRole();
  lastRoleByGender[active.gender] = active.id;
  document.querySelectorAll('#walkRoleStrip .walk-role-chip').forEach((btn) => {
    const on = btn.dataset.gender === active.gender;
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('active', on);
  });
  const sel = $('#walkRoleSelect');
  if (!sel) return;
  const items = WALK_AVATARS.filter((r) => r.gender === active.gender);
  sel.innerHTML = '';
  items.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.isTeacher ? `${r.short} · 慢步0.58×` : `${r.short} · ${r.tag}`;
    if (r.id === walkRoleId) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.value = active.id;
}
function cycleWalkRole() {
  const idx = WALK_AVATARS.findIndex((r) => r.id === walkRoleId);
  setWalkRole(WALK_AVATARS[(idx + 1) % WALK_AVATARS.length].id, true);
}
document.querySelectorAll('#walkRoleStrip .walk-role-chip').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const g = btn.dataset.gender === 'female' ? 'female' : 'male';
    const cur = getActiveWalkRole();
    if (cur.gender === g) return;
    const targetId = lastRoleByGender[g] || (g === 'female' ? 'girl_long' : 'boy_blue');
    setWalkRole(targetId, true);
  });
});
if ($('#walkRoleSelect')) {
  $('#walkRoleSelect').addEventListener('change', (e) => {
    setWalkRole(e.target.value, true);
  });
}

function setWalkRole(roleId, fromUser = false) {
  const normId = normalizeWalkRoleId(roleId);
  const cfg = WALK_AVATARS.find((r) => r.id === normId) || WALK_AVATARS[0];
  walkRoleId = cfg.id;
  try { localStorage.setItem('px_walk_role', walkRoleId); } catch (_) {}
  const curSeason = getCurrentSeasonKey();
  const entry = ensureWalkAvatarEntry(cfg, curSeason);
  entry.umb.visible = (weatherMode === 'rain');
  walkAvatarCache.forEach((e) => { e.holder.visible = (e === entry); });
  walkAvatarActiveEntry = entry;
  renderWalkRoleUI();
  if (fromUser && walkOn) {
    if (!walkThirdPerson) setWalkViewMode(true);
    const spTip = cfg.isTeacher ? '（老师从容慢步模式）' : '';
    showWalkToast(`🧑 已切换为「${cfg.label}」${spTip}`, 2800);
  }
}
setWalkRole(walkRoleId, false);

/* ---------- 操场北角校园修缮成套施工车队（全关节动态挖掘机 + 自卸工程车 + 往返振动压路机 + 沙堆围挡） ---------- */
const constructionSite = {
  group: new THREE.Group(),
  cab: null, boom: null, stick: null, bucket: null, sandLoad: null,
  truckSand: null, fallingGrains: [], beacons: [], roller: null, rollerDrum: null,
  sandPos: { x: 130.6, z: 0.2 }, truckPos: { x: 136.8, z: -6.0 },
  cycleSec: 11.0, phase: 0, rollerPhase: 0,
};
{
  const cg = constructionSite.group;
  campus.add(cg);
  const Y0 = GROUND_Y;
  const engYellow = MAT(0xE8A820, { roughness: 0.42, metalness: 0.22 });
  const engYellowDark = MAT(0xC98814, { roughness: 0.48, metalness: 0.20 });
  const engIron = MAT(0x34383F, { roughness: 0.56, metalness: 0.42 });
  const engChrome = MAT(0xDCE2E8, { roughness: 0.20, metalness: 0.85 });
  const engCabGlass = MAT(0x2F485E, { roughness: 0.16, metalness: 0.35, transparent: true, opacity: 0.78 });
  const engSandMat = MAT(0xD4B06A, { roughness: 0.96 });
  const engSandDarkMat = MAT(0xB28B4E, { roughness: 0.96 });
  const engOrange = MAT(0xE05528, { roughness: 0.55 });
  const engWhite = MAT(0xF5F3EE, { roughness: 0.72 });
  const engBlue = MAT(0x2E5D8C, { roughness: 0.62 });

  // 1) 施工粗砂地坪（x: 122..148, z: -9.0..6.2，100% 避开红跑道北弯道与树丛！）
  box(cg, 135.0, Y0 + 0.04, -1.4, 26.0, 0.08, 15.2, 0xC8B796, { cast: false });
  addWalkCollider(122.0, 148.0, -9.0, 6.2);

  // 2) 立体主黄沙土堆（位于挖掘机西侧，供铲斗反复挖掘）
  const sandPile = new THREE.Group(); sandPile.position.set(130.6, Y0 + 0.08, 0.2);
  const s1 = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.55, 9), engSandMat); s1.position.set(0, 0.76, 0); s1.scale.set(1.15, 1.0, 0.92); s1.castShadow = true; sandPile.add(s1);
  const s2 = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.12, 8), engSandDarkMat); s2.position.set(-1.3, 0.54, 0.85); sandPile.add(s2);
  const s3 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.96, 8), engSandMat); s3.position.set(1.05, 0.46, 0.95); sandPile.add(s3);
  cg.add(sandPile);

  // 3) 全关节动态履带挖掘机（中心位于 136.5, Y0, -0.6）
  const exc = new THREE.Group(); exc.position.set(136.5, Y0 + 0.08, -0.6); cg.add(exc);
  // 左右履带 + 支重轮 + 中心回转座
  for (const sx of [-1.12, 1.12]) {
    box(exc, sx, 0.36, 0, 0.58, 0.66, 3.85, 0, { mat: engIron });
    cyl(exc, sx, 0.36,  1.88, 0.35, 0.35, 0.56, 0, { rz: Math.PI / 2, seg: 10, mat: engIron });
    cyl(exc, sx, 0.36, -1.88, 0.35, 0.35, 0.56, 0, { rz: Math.PI / 2, seg: 10, mat: engIron });
    box(exc, sx, 0.72, 0, 0.50, 0.10, 3.30, 0, { mat: engYellowDark, cast: false });
  }
  box(exc, 0, 0.46, 0, 1.75, 0.34, 2.25, 0, { mat: engIron });
  cyl(exc, 0, 0.76, 0, 0.82, 0.88, 0.28, 0, { seg: 12, mat: engIron });

  // 360° 可回转上车体
  const cab = new THREE.Group(); cab.position.set(0, 0.88, 0); exc.add(cab);
  constructionSite.cab = cab;
  // 主车身机舱 + 后配重 + 警示反光条 + 烟囱
  box(cab, 0.22, 0.62, -0.25, 2.15, 1.12, 3.05, 0, { mat: engYellow });
  box(cab, 0.22, 0.58, -1.82, 2.18, 0.96, 0.48, 0, { mat: engIron });
  box(cab, 0.22, 0.56, -2.07, 1.80, 0.24, 0.04, 0xF5C238, { cast: false });
  cyl(cab, 0.76, 1.48, -1.25, 0.08, 0.09, 0.78, 0, { seg: 8, mat: engIron });
  // 左侧透明驾驶室 + 戴黄安全帽司机剪影
  box(cab, -0.58, 1.16, 0.32, 1.06, 1.56, 1.62, 0, { mat: engCabGlass });
  box(cab, -0.58, 1.98, 0.32, 1.12, 0.14, 1.72, 0, { mat: engYellow });
  for (const [px, pz] of [[-1.08, -0.44], [-1.08, 1.08], [-0.08, -0.44], [-0.08, 1.08]]) {
    box(cab, px, 1.16, pz, 0.08, 1.56, 0.08, 0, { mat: engIron, cast: false });
  }
  sphere(cab, -0.56, 1.38, 0.28, 0.18, 0xF2CCA6, { cast: false });
  sphere(cab, -0.56, 1.48, 0.28, 0.20, 0xF5C228, { sy: 0.68, cast: false });
  box(cab, -0.56, 1.02, 0.22, 0.38, 0.48, 0.28, 0xE06024, { cast: false });
  // 顶部闪烁琥珀警示灯
  const excBeaconMat = MAT(0xFFAA1D, { emissive: 0xFF9900, emissiveIntensity: 0.9, roughness: 0.25 });
  const excBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 8), excBeaconMat);
  excBeacon.position.set(-0.58, 2.15, 0.05); cab.add(excBeacon);
  constructionSite.beacons.push(excBeaconMat);

  // 一级动臂（鹅颈大臂）
  const boom = new THREE.Group(); boom.position.set(0.38, 0.52, 0.95); cab.add(boom);
  constructionSite.boom = boom;
  // 鹅颈两段箱梁 + 液压油缸
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 2.35), engYellow);
  b1.position.set(0, 0.86, 0.78); b1.rotation.x = -0.83; b1.castShadow = true; boom.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.40, 1.98), engYellow);
  b2.position.set(0, 2.12, 2.30); b2.rotation.x = -0.50; b2.castShadow = true; boom.add(b2);
  // 动臂液压缸视觉件
  const cyl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.25, 8), engIron);
  cyl1.position.set(0, 0.48, 0.85); cyl1.rotation.x = 0.75; boom.add(cyl1);
  const rod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.05, 8), engChrome);
  rod1.position.set(0, 0.88, 1.22); rod1.rotation.x = 0.75; boom.add(rod1);
  cyl(boom, 0, 2.55, 3.10, 0.14, 0.14, 0.52, 0, { rz: Math.PI / 2, seg: 8, mat: engIron });

  // 二级斗杆（小臂）
  const stick = new THREE.Group(); stick.position.set(0, 2.55, 3.10); boom.add(stick);
  constructionSite.stick = stick;
  const stBar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 2.48, 0.34), engYellowDark);
  stBar.position.set(0, -1.16, 0.22); stBar.rotation.x = -0.19; stBar.castShadow = true; stick.add(stBar);
  const stCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.28, 8), engIron);
  stCyl.position.set(0, -0.58, 0.44); stCyl.rotation.x = -0.20; stick.add(stCyl);
  const stRod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.96, 8), engChrome);
  stRod.position.set(0, -1.42, 0.60); stRod.rotation.x = -0.20; stick.add(stRod);
  cyl(stick, 0, -2.35, 0.45, 0.11, 0.11, 0.46, 0, { rz: Math.PI / 2, seg: 8, mat: engIron });

  // 三级挖斗（铲斗 + 4 颗斗齿 + 动态黄沙块）
  const bucket = new THREE.Group(); bucket.position.set(0, -2.35, 0.45); stick.add(bucket);
  constructionSite.bucket = bucket;
  box(bucket, 0, -0.44, -0.28, 0.96, 0.12, 0.78, 0, { mat: engIron }); // 斗底
  box(bucket, 0, -0.10, -0.64, 0.96, 0.74, 0.12, 0, { mat: engIron }); // 斗背
  box(bucket, -0.46, -0.16, -0.28, 0.10, 0.62, 0.76, 0, { mat: engIron }); // 左侧板
  box(bucket,  0.46, -0.16, -0.28, 0.10, 0.62, 0.76, 0, { mat: engIron }); // 右侧板
  for (const tx of [-0.34, -0.11, 0.11, 0.34]) {
    box(bucket, tx, -0.44, 0.24, 0.09, 0.08, 0.30, 0, { mat: engChrome, cast: false });
  }
  const sandLoad = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 6), engSandMat);
  sandLoad.position.set(0, -0.14, -0.18); sandLoad.scale.set(0.95, 0.72, 0.88);
  sandLoad.visible = false; bucket.add(sandLoad);
  constructionSite.sandLoad = sandLoad;

  // 倾倒时的 5 颗下落黄沙碎块
  const grainGeo = new THREE.DodecahedronGeometry(0.18, 0);
  for (let i = 0; i < 5; i++) {
    const gm = new THREE.Mesh(grainGeo, i % 2 ? engSandDarkMat : engSandMat);
    gm.visible = false; cg.add(gm);
    constructionSite.fallingGrains.push({ m: gm, offX: (i - 2) * 0.22, offZ: ((i % 3) - 1) * 0.20, lag: i * 0.12 });
  }

  // 4) 配套自卸渣土工程大卡车（停在挖掘机北侧，货箱中心 136.8, -6.0，车头朝东）
  const truck = new THREE.Group(); truck.position.set(138.2, Y0 + 0.08, -6.0); cg.add(truck);
  // 车架大梁 + 6 只重型越野大轮胎（双后桥）
  box(truck, 0, 0.78, 0, 7.6, 0.30, 2.25, 0, { mat: engIron });
  for (const [wx, wz] of [[2.65, 1.18], [2.65, -1.18], [-0.95, 1.18], [-0.95, -1.18], [-2.55, 1.18], [-2.55, -1.18]]) {
    cyl(truck, wx, 0.56, wz, 0.56, 0.56, 0.38, 0, { rx: Math.PI / 2, seg: 10, mat: engIron });
    cyl(truck, wx, 0.56, wz > 0 ? wz + 0.06 : wz - 0.06, 0.28, 0.28, 0.32, 0xB8BEC4, { rx: Math.PI / 2, seg: 8, cast: false });
  }
  // 橘黄/工程橙驾驶室
  box(truck, 2.55, 1.85, 0, 2.25, 1.88, 2.38, 0, { mat: engOrange });
  box(truck, 3.69, 2.08, 0, 0.06, 0.88, 2.06, 0, { mat: engCabGlass, cast: false });
  box(truck, 2.65, 2.08,  1.20, 1.32, 0.78, 0.05, 0, { mat: engCabGlass, cast: false });
  box(truck, 2.65, 2.08, -1.20, 1.32, 0.78, 0.05, 0, { mat: engCabGlass, cast: false });
  box(truck, 3.74, 1.05, 0, 0.14, 0.38, 2.42, 0, { mat: engIron });
  // 蓝灰钢制自卸大货箱（西段，中心在世界 x=136.8, z=-6.0）
  box(truck, -1.40, 1.08, 0, 5.05, 0.18, 2.48, 0, { mat: engBlue }); // 底板
  box(truck, -1.40, 1.72,  1.18, 5.05, 1.24, 0.14, 0, { mat: engBlue }); // 南侧板
  box(truck, -1.40, 1.72, -1.18, 5.05, 1.24, 0.14, 0, { mat: engBlue }); // 北侧板
  box(truck,  1.06, 1.84, 0, 0.14, 1.46, 2.48, 0, { mat: engBlue }); // 前护板
  box(truck, -3.86, 1.66, 0, 0.14, 1.12, 2.48, 0, { mat: engBlue }); // 后尾门
  const truckSand = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.05, 10), engSandMat);
  truckSand.position.set(-1.40, 1.62, 0); truckSand.scale.set(1.25, 0.85, 0.62);
  truck.add(truckSand);
  constructionSite.truckSand = truckSand;

  // 5) 配套小型单钢轮振动压路机（工地西北侧缓慢往返压实路面！）
  const roller = new THREE.Group(); roller.position.set(126.4, Y0 + 0.08, -5.2); cg.add(roller);
  constructionSite.roller = roller;
  const rollerDrum = new THREE.Group(); rollerDrum.position.set(1.38, 0.62, 0); roller.add(rollerDrum);
  cyl(rollerDrum, 0, 0, 0, 0.62, 0.62, 1.72, 0x9CA3AA, { rx: Math.PI / 2, seg: 16 });
  box(rollerDrum, 0, 0.61, 0, 0.12, 0.05, 1.70, 0x5B616A, { cast: false });
  box(rollerDrum, 0, -0.61, 0, 0.12, 0.05, 1.70, 0x5B616A, { cast: false });
  constructionSite.rollerDrum = rollerDrum;
  box(roller, 0.05, 0.92, 0, 2.25, 0.86, 1.48, 0, { mat: engYellow });
  box(roller, 1.18, 0.86,  0.90, 0.82, 0.34, 0.12, 0, { mat: engIron });
  box(roller, 1.18, 0.86, -0.90, 0.82, 0.34, 0.12, 0, { mat: engIron });
  for (const wz of [-0.78, 0.78]) cyl(roller, -0.92, 0.56, wz, 0.56, 0.56, 0.36, 0, { rx: Math.PI / 2, seg: 10, mat: engIron });
  // 防滚顶棚 + 司机
  for (const [px, pz] of [[-0.58, -0.58], [-0.58, 0.58], [0.58, -0.58], [0.58, 0.58]]) box(roller, px, 1.88, pz, 0.08, 1.10, 0.08, 0, { mat: engIron });
  box(roller, 0, 2.46, 0, 1.38, 0.10, 1.32, 0, { mat: engYellow });
  sphere(roller, 0.04, 1.82, 0, 0.17, 0xF2CCA6, { cast: false });
  sphere(roller, 0.04, 1.92, 0, 0.19, 0xF5C228, { sy: 0.66, cast: false });
  const rBeaconMat = MAT(0xFFAA1D, { emissive: 0xFF9900, emissiveIntensity: 0.8, roughness: 0.25 });
  const rBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 8), rBeaconMat);
  rBeacon.position.set(0, 2.60, 0); roller.add(rBeacon);
  constructionSite.beacons.push(rBeaconMat);

  // 6) 水泥排水管材堆放 + 橙白施工路锥 + 蓝白围挡护栏 + 施工安全指示牌 + 2 位安全帽施工员
  const pipeMat = MAT(0xB8B5AE, { roughness: 0.90 });
  [[144.8, 0.44, 1.8], [144.8, 0.44, 2.75], [144.8, 0.44, 3.7], [144.8, 1.24, 2.28], [144.8, 1.24, 3.22]].forEach(([px, py, pz]) => {
    cyl(cg, px, Y0 + 0.08 + py, pz, 0.42, 0.42, 3.2, 0, { rz: Math.PI / 2, seg: 12, mat: pipeMat });
  });
  const coneGeo = new THREE.ConeGeometry(0.24, 0.68, 8);
  const coneBandGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.14, 8);
  const conePts = [
    [122.6, 5.6], [126.4, 5.6], [130.2, 5.6], [134.0, 5.6], [137.8, 5.6], [141.6, 5.6], [145.4, 5.6],
    [122.6, 2.2], [122.6, -1.2], [122.6, -4.6], [122.6, -8.2],
  ];
  conePts.forEach(([cx, cz]) => {
    box(cg, cx, Y0 + 0.11, cz, 0.44, 0.06, 0.44, 0, { mat: engIron, cast: false });
    const cm = new THREE.Mesh(coneGeo, engOrange); cm.position.set(cx, Y0 + 0.46, cz); cg.add(cm);
    const cb = new THREE.Mesh(coneBandGeo, engWhite); cb.position.set(cx, Y0 + 0.50, cz); cg.add(cb);
  });
  // 南侧与西侧黄黑警示栏杆
  for (let x = 124.5; x <= 144.5; x += 4.0) {
    box(cg, x, Y0 + 0.72, 5.6, 3.4, 0.14, 0.08, x % 8 === 0 ? 0xF2B824 : 0x2B2E33, { cast: false });
    box(cg, x, Y0 + 0.42, 5.6, 3.4, 0.10, 0.08, 0xF5F3EE, { cast: false });
  }
  for (let z = -6.4; z <= 3.6; z += 3.4) {
    box(cg, 122.6, Y0 + 0.72, z, 0.08, 0.14, 3.0, 0xF2B824, { cast: false });
    box(cg, 122.6, Y0 + 0.42, z, 0.08, 0.10, 3.0, 0xF5F3EE, { cast: false });
  }
  // 蓝白施工告示牌
  box(cg, 124.2, Y0 + 1.05, 5.1, 0.10, 1.95, 0.10, 0, { mat: engIron });
  box(cg, 126.8, Y0 + 1.05, 5.1, 0.10, 1.95, 0.10, 0, { mat: engIron });
  const siteSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.35, 0.10),
    MAT(0xFFFFFF, { map: makeSignTex(['操场排水与跑道修缮', '机械作业 · 注意安全'], { bg: '#22558C', fg: '#FAF8F4', border: '#F5C238', font: 'bold 42px sans-serif', cw: 512, ch: 220 }) })
  );
  siteSign.position.set(125.5, Y0 + 1.68, 5.1); siteSign.castShadow = true; cg.add(siteSign);
  // 2 位戴黄色安全帽、穿荧光橙反光背心的现场施工员
  [[128.4, 3.6, 0.4], [141.6, 1.8, -1.9]].forEach(([wx, wz, wry]) => {
    const wk = new THREE.Group(); wk.position.set(wx, Y0 + 0.08, wz); wk.rotation.y = wry;
    for (const lx of [-0.12, 0.12]) {
      const lm = new THREE.Mesh(P_LEG_GEO, pantNavyMat); lm.position.set(lx, 0.30, 0); wk.add(lm);
      const sh = new THREE.Mesh(P_SHOE_GEO, shoeDarkMat); sh.position.set(lx, 0.05, 0.04); wk.add(sh);
    }
    const bd = new THREE.Mesh(P_TORSO_GEO, engOrange); bd.position.y = 0.96; bd.castShadow = true; wk.add(bd);
    box(wk, 0, 0.92, 0, 0.49, 0.12, 0.38, 0xECEE54, { cast: false }); // 反光条
    sphere(wk, 0, 1.50, 0, 0.22, 0xF2CCA6, { cast: false });
    sphere(wk, 0, 1.60, 0, 0.24, 0xF5C228, { sy: 0.65, cast: false }); // 黄色安全帽
    box(wk, 0, 1.54, 0.18, 0.26, 0.04, 0.16, 0xF5C228, { cast: false }); // 帽檐
    cg.add(wk);
  });
}

let walkToastTimer = null;
function showWalkToast(msg, ms = 3200) {
  const el = $('#walkToast'); if (!el) return;
  el.textContent = msg; el.hidden = false;
  clearTimeout(walkToastTimer); walkToastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// 三档漫步步速（1=慢逛不误触冲刺，2=轻快，3=火影3×）+ 跑酷彩蛋独立开关（默认安静慢逛，原有金币与18件图鉴永久保留）
let walkSpeedTier = (() => {
  try {
    const v = Number(localStorage.getItem('pengxi_walk_speed_tier') || '1');
    return v === 2 || v === 3 ? v : 1;
  } catch (_) { return 1; }
})();
let parkourModeOn = (() => {
  try { return localStorage.getItem('pengxi_walk_parkour_on') === '1'; } catch (_) { return false; }
})();
let gradDuskOn = false;
let tourPausedByDrawer = false;

function setWalkSpeedTier(tier) {
  walkSpeedTier = tier === 3 ? 3 : (tier === 2 ? 2 : 1);
  try { localStorage.setItem('pengxi_walk_speed_tier', String(walkSpeedTier)); } catch (_) {}
  walkJoy.sprintEnabled = walkSpeedTier >= 3;
  if (window.__syncSprintChip) window.__syncSprintChip();
}

function syncParkourBtnVisibility() {
  const pkBtn = $('#walkParkourBtn');
  if (pkBtn) pkBtn.hidden = !parkourModeOn;
}
syncParkourBtnVisibility();

function setParkourModeEnabled(on) {
  parkourModeOn = Boolean(on);
  try { localStorage.setItem('pengxi_walk_parkour_on', parkourModeOn ? '1' : '0'); } catch (_) {}
  syncParkourBtnVisibility();
  if (parkourModeOn) {
    if (walkOn) {
      ensureParkourReady().then((sys) => {
        if (walkOn && parkourModeOn && sys) sys.setVisible(true, walkPos, walkYaw);
      }).catch(() => {});
    }
  } else {
    if (parkourSys) parkourSys.setVisible(false);
    if ($('#parkourCombo')) $('#parkourCombo').hidden = true;
    if ($('#parkourCollectNotice')) $('#parkourCollectNotice').hidden = true;
    if ($('#snackCoinTipPill')) $('#snackCoinTipPill').hidden = true;
    if ($('#walkParkourPanel')) $('#walkParkourPanel').hidden = true;
  }
  if (returnBook) returnBook.syncMenuButtons();
}

// 左下角全局通用虚拟小摇杆（全景模式水平平移镜头；漫步模式三档步速切换：慢逛 1× / 轻快 2× / 火影 3×）
const walkJoy = { active: false, pointerId: null, x: 0, y: 0, elevBlend: 0, holdSec: 0, holdStartAt: 0, releaseSec: 0, fromKey: false, sprintReady: false, sprintEnabled: walkSpeedTier >= 3 };
const _joyFwd = new THREE.Vector3(), _joyRight = new THREE.Vector3();
{
  const joyEl = $('#walkJoystick'), knobEl = $('#walkJoyKnob');
  const sprintChip = $('#walkSprintChip'), jumpBtn = $('#walkJumpBtn');
  if (sprintChip) {
    const syncSprintChip = () => {
      sprintChip.classList.toggle('active', walkSpeedTier >= 2);
      sprintChip.textContent = walkSpeedTier === 3 ? '⚡ 疾跑 3×' : (walkSpeedTier === 2 ? '🏃 轻快 2×' : '🚶 慢逛 1×');
      sprintChip.hidden = !walkOn;
    };
    sprintChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    sprintChip.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = walkSpeedTier === 1 ? 2 : (walkSpeedTier === 2 ? 3 : 1);
      setWalkSpeedTier(next);
      showWalkToast(next === 1 ? '🚶 已切为慢逛 1×（不误触冲刺，按 Shift 可临时加速）' : (next === 2 ? '🏃 已切为轻快 2× 漫步' : '⚡ 已切为疾跑 3× 极速漫步'), 2200);
    });
    window.__syncSprintChip = syncSprintChip;
  }
  if (jumpBtn) {
    jumpBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      triggerWalkJump();
    });
  }
  if (joyEl && knobEl) {
    const MAX_R = 28;
    const setJoyVec = (cx0, cy0) => {
      const r = joyEl.getBoundingClientRect();
      let dx = cx0 - (r.left + r.width * 0.5), dy = cy0 - (r.top + r.height * 0.5);
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_R) { dx = (dx / dist) * MAX_R; dy = (dy / dist) * MAX_R; }
      knobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      walkJoy.x = dx / MAX_R; walkJoy.y = -dy / MAX_R;
    };
    const resetJoy = () => {
      walkJoy.active = false; walkJoy.pointerId = null; walkJoy.x = 0; walkJoy.y = 0;
      walkJoy.holdSec = 0; walkJoy.holdStartAt = 0; walkJoy.releaseSec = 0; walkJoy.fromKey = false; walkJoy.sprintReady = false;
      joyEl.classList.remove('active', 'sprinting');
      if (sprintChip) sprintChip.hidden = !walkOn;
      knobEl.style.transform = 'translate(0px, 0px)';
    };
    joyEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#walkSprintChip')) return;
      e.stopPropagation(); e.preventDefault();
      walkJoy.active = true; walkJoy.pointerId = e.pointerId; joyEl.classList.add('active');
      if (walkOn) { walkTarget = null; walkMarker.visible = false; }
      else { if (tourOn) setTour(false, true); }
      try { joyEl.setPointerCapture(e.pointerId); } catch (_) {}
      setJoyVec(e.clientX, e.clientY);
    });
    joyEl.addEventListener('pointermove', (e) => {
      if (!walkJoy.active || e.pointerId !== walkJoy.pointerId) return;
      e.stopPropagation(); e.preventDefault(); setJoyVec(e.clientX, e.clientY);
    });
    const endJoy = (e) => {
      if (!walkJoy.active || e.pointerId !== walkJoy.pointerId) return;
      e.stopPropagation(); try { joyEl.releasePointerCapture(e.pointerId); } catch (_) {}
      resetJoy();
    };
    joyEl.addEventListener('pointerup', endJoy);
    joyEl.addEventListener('pointercancel', endJoy);
    window.__resetWalkJoy = resetJoy;
  }
}

/* ============================================================================
   12.6 蓬溪四级台地 2D 小地图 + 3D 贴坡金色流光导航 + 3 条故事路线 + 6 枚摄影红章 + 10 位楼前向导 RPG 寻访
   ============================================================================ */
const _camLocalP = new THREE.Vector3(), _camLocalFwd = new THREE.Vector3();
let walkDoorCooldown = 0, walkLastDoorName = '';

// 3D 地面贴坡流光金色引导线（自动随四级台地高程 getWalkGroundY 上下起伏！）
const navLineGroup = new THREE.Group(); navLineGroup.visible = false;
navLineGroup.userData.noBatch = true;
const navPathPts = new Float32Array(28 * 3);
const navPathGeo = new THREE.BufferGeometry();
navPathGeo.setAttribute('position', new THREE.BufferAttribute(navPathPts, 3));
navLineGroup.add(new THREE.Line(navPathGeo, new THREE.LineBasicMaterial({ color: 0xF5BE42, transparent: true, opacity: 0.94 })));
const navDots = [];
for (let i = 0; i < 6; i++) {
  const sp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFE68A, transparent: true, opacity: 0.92 }));
  navLineGroup.add(sp); navDots.push(sp);
}
const navBeacon = new THREE.Group();
const navBeaconRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.25, 24), new THREE.MeshBasicMaterial({ color: 0xF5BE42, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false }));
navBeaconRing.rotation.x = -Math.PI / 2;
const navBeaconCol = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.56, 6.8, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFD966, side: THREE.DoubleSide, transparent: true, opacity: 0.30, depthWrite: false }));
navBeaconCol.position.y = 3.4;
navBeacon.add(navBeaconRing, navBeaconCol); navLineGroup.add(navBeacon);
campus.add(navLineGroup);

// 10 位蓬溪中学全校楼前向导 NPC（近景雕塑精模 <34m 屈肘挥手迎宾 / 远景 40 面代理 >36m + 头顶 0 纹理轻标 + 集满 10/10 解锁「蓬中全校通」金章）
const WALK_NPCS = [
  {
    id: 'guard', badge: '校门迎新', place: '学苑路正门 · 德才广场', name: '学苑路正门老保安', x: 138, z: -42, ry: -Math.PI * 0.6, suit: 0x243B55, isTeacher: true,
    text: '“学苑路 289 号大门一开，月假回家专车直接开进德才广场接娃！当年 2006 年从西街老校搬过来时，门前凤凰山还是光坡，如今满山青翠。”',
    hint: '💡 寻访接力：往北走几步就是背靠凤凰山的勤政楼，去一楼校史馆找老师聊聊百年蓬中吧！',
    nextId: 'history', filter: F.gate,
    profile: { adult: true, style: 'security', cut: 'crop', shirt: 0x243B55, pants: 0x1D2A38, accent: 0x1E3349, winterColor: 0x1A2A3B, scarfColor: 0x3B6E94, hair: 0x231E1C, skin: 0xEBC09A, height: 1.08, widthScale: 0.92, umb: 0x243B55 },
  },
  {
    id: 'history', badge: '校史向导', place: '勤政楼 · 校史陈列馆', name: '勤政楼校史馆老师', x: 76, z: -76, ry: 0.1, suit: 0x8C4A52, isTeacher: true,
    text: '“勤政楼一楼就是校史陈列馆主馆：从 1014 年北宋跪象山学宫、1924 年西街创办县立初中，到 1930 年李青芝校长作《蓬溪中学校歌》，百年文脉全在这里。”',
    hint: '💡 寻访接力：勤政楼西侧紧挨着球顶天象馆，天文社同学正在门前等你呢！',
    nextId: 'planet', filter: F.admin,
    profile: { adult: true, style: 'longcoat', cut: 'bob', slim: true, glasses: true, handTote: true, shirt: 0x8C4A52, skirtColor: 0x8C4A52, winterColor: 0x5E3138, winterSkirtColor: 0x45262B, scarfColor: 0xE6DFD2, bagColor: 0x5C3328, hair: 0x221A16, skin: 0xF3CCB0, height: 1.03, umb: 0x8C4A52 },
  },
  {
    id: 'planet', badge: '星空社团', place: '勤政楼西 · 天象馆', name: '天象馆天文社同学', x: 46, z: -78, ry: 0.3, suit: 0x3C6B8A, isTeacher: false,
    text: '“这座银白测地线穹顶就是咱们的天象馆！每次社团夜观星象，从凤凰山麓望向赤城夜空，头顶银河与校园灯光交相辉映，特别让人着迷。”',
    hint: '💡 寻访接力：往南下到文昌大楼中轴大石梯前，老同桌正抱着英语课本向你挥手！',
    nextId: 'wenchang', filter: F.admin,
    profile: { style: 'book', cut: 'crop', glasses: true, collar: true, shirt: 0x3C6B8A, pants: 0x25344A, accent: 0xE8BA4A, winterColor: 0x294A61, scarfColor: 0xE8BA4A, hair: 0x231B17, skin: 0xF1C7A3, height: 0.96, whiteShoes: true, umb: 0x3C6B8A },
  },
  {
    id: 'wenchang', badge: '早读记忆', place: '文昌大楼 A–E 栋石梯', name: '文昌大石梯老同桌', x: 26, z: -34, ry: 1.4, suit: 0x4B7FA8, isTeacher: false,
    text: '“每天早读踩着铃声冲上文昌大楼这两段大石梯步，抬头看见「四川省示范高中」和「读活书、立大志、成人才、会运用」，跑喘了气也要抢在前排背英语！”',
    hint: '💡 寻访接力：穿过文昌连廊往西登上三级台地，去怀昔园状元桥听学姐讲西街老校故事！',
    nextId: 'huaixi', filter: F.teaching,
    profile: { style: 'skirt', cut: 'pony', slim: true, collar: true, bowTie: true, tieColor: 0xB83A3A, bagType: 'backpack', bagColor: 0x346355, accent: 0xD4403A, shirt: 0x4B7FA8, skirtColor: 0x243B5C, skirtTrim: 0xF5F2EA, winterColor: 0x2E4E69, scarfColor: 0xC93832, hair: 0x3E2A1E, skin: 0xF4CFB0, height: 0.94, umb: 0x4B7FA8 },
  },
  {
    id: 'huaixi', badge: '老校乡愁', place: '怀昔园 · 状元桥', name: '怀昔园状元桥学姐', x: -112, z: -56, ry: 1.5, suit: 0x52887A, isTeacher: false,
    text: '“新校专门修了一座怀昔园，把西街 20 号老校区的红砖二道门「求是·团结」和青砖老楼微缩留了下来，傍晚站在状元桥看跪象池水面倒影最安逸。”',
    hint: '💡 寻访接力：沿着书案路往南走几步，明谦楼与文杰楼门前有物理老师等着呢！',
    nextId: 'lab', filter: F.garden,
    profile: { style: 'book', cut: 'long', slim: true, collar: true, shirt: 0x52887A, pants: 0x28384A, accent: 0xE6DFD2, winterColor: 0x375E54, scarfColor: 0xF2E4CF, hair: 0x211916, skin: 0xF4CFB0, height: 0.95, ribbonColor: 0xA6343C, umb: 0x52887A },
  },
  {
    id: 'lab', badge: '实验课堂', place: '书案路 · 明谦/文杰楼', name: '明谦文杰楼物理老师', x: -98, z: -4, ry: 1.55, suit: 0xDCE4EC, isTeacher: true,
    text: '“明谦楼和文杰楼中间那座标志性的外凸明黄弧面楼梯塔，全校一眼就能认出来！力学、电学、光学分组实验课全在这两栋楼里敲敲打打做出来的。”',
    hint: '💡 寻访接力：沿着书案路一路向北攀上全校海拔最高的四级台地，去沁馨苑食堂找干饭搭子！',
    nextId: 'canteen', filter: F.lab,
    profile: { adult: true, style: 'labcoat', cut: 'side', glasses: true, shirt: 0xEAEFF4, pants: 0x2A3544, winterColor: 0xCBD6E2, scarfColor: 0x3B6E94, hair: 0x231E1A, skin: 0xEDC29D, height: 1.08, widthScale: 0.92, umb: 0x4A6378 },
  },
  {
    id: 'canteen', badge: '干饭先锋', place: '四级高台 · 沁馨苑食堂', name: '沁馨苑干饭搭子', x: -144, z: -118.2, ry: 0.6, suit: 0xC47464, isTeacher: false,
    text: '“全校海拔最高的地方就是高台沁馨苑！每次下课铃还没落音，大部队就顺着书案路和依山长梯步一路向上狂奔干饭，爬完这坡胃口直接翻倍！”',
    hint: '💡 寻访接力：往南顺着生活区大道去三苑公寓与 2025 新综合楼前看看新变化吧！',
    nextId: 'dorm', filter: F.life,
    profile: { style: 'backpack', cut: 'tousled', shirt: 0xC47464, pants: 0x2B303A, bagColor: 0x2D4A44, winterColor: 0x8F493C, scarfColor: 0xE8BA4A, hair: 0x211B18, skin: 0xEFC29C, height: 0.97, whiteShoes: true, umb: 0xC47464 },
  },
  {
    id: 'dorm', badge: '生活管家', place: '三苑宿舍 · 2025 新综合楼', name: '三苑宿管阿姨', x: -134, z: 118, ry: 0.9, suit: 0x9B6252, isTeacher: true,
    text: '“西边高台上就是文凰居、栖梧居、文凤居三苑学生公寓，对面原怡园地块 2025 年刚投用了这栋五层橙红新综合楼！晚自习回来熄灯前，高台晚风最凉快。”',
    hint: '💡 寻访接力：往东穿过四片室外篮球场到波浪体育馆南门厅，篮球队长正在等你！',
    nextId: 'gym', filter: F.life,
    profile: { adult: true, style: 'longcoat', cut: 'bun', slim: true, shirt: 0x9B6252, skirtColor: 0x5E3E37, winterColor: 0x734538, winterSkirtColor: 0x452D28, scarfColor: 0xF0E4CF, accent: 0xE8BA4A, hair: 0x2B1E18, skin: 0xF3CCB0, height: 1.01, umb: 0x9B6252 },
  },
  {
    id: 'gym', badge: '球场热浪', place: '波浪体育馆 · 篮球场', name: '波浪体育馆篮球队长', x: -44, z: 114, ry: -1.4, suit: 0x2E5C8A, isTeacher: false,
    text: '“咱们这座马鞍双曲银白波浪屋顶体育馆，是 2013 年建成的蓬中颜值担当！下午大课间室外四片篮球场场场爆满，下雨天大家就钻进馆里接着打全场！”',
    hint: '💡 最后一站：顺着看台北端通道下到 400 米标准田径场，体育老师在跑道边等着压轴打卡！',
    nextId: 'coach', filter: F.sports,
    profile: { style: 'sport', cut: 'crop', shirt: 0x2E5C8A, pants: 0x232B36, winterColor: 0x1F3E5E, scarfColor: 0xE8BA4A, hair: 0x201B18, skin: 0xE9BB94, height: 0.99, whiteShoes: true, umb: 0x2E5C8A },
  },
  {
    id: 'coach', badge: '田径教练', place: '400 米标准田径场', name: '400米场体育老师', x: 64, z: 80, ry: 1.2, suit: 0xC44D36, isTeacher: true,
    text: '“2024 年刚完成大修的 400 米标准田径场，2026 年还承办了四川省「贡嘎杯」田径赛！周一清晨全校方阵升国旗，下午绿草坪上永远热火朝天。”',
    hint: '💡 寻访圆满彩蛋：聊齐全部 10 位蓬中楼前向导，即可解锁专属「蓬中全校通」金边朱砂明信片印章！',
    nextId: 'guard', filter: F.sports,
    profile: { adult: true, style: 'sport', cut: 'crop', shirt: 0xC44D36, pants: 0x252C36, winterColor: 0x8F3426, scarfColor: 0xE6DFD2, hair: 0x201B18, skin: 0xE9BB94, height: 1.08, widthScale: 0.92, whiteShoes: true, umb: 0xC44D36 },
  },
];

const metNpcs = new Set(JSON.parse(localStorage.getItem('pengxi-npcs-v1') || '[]'));
const saveMetNpcs = () => { try { localStorage.setItem('pengxi-npcs-v1', JSON.stringify([...metNpcs])); } catch (_) {} };
let npcAutoPopup = localStorage.getItem('px_npc_auto') === '1';
let npcQuestTargetId = null;
const npcAutoCooldown = new Map();

const npcRoot = new THREE.Group();
npcRoot.userData.noBatch = true;
campus.add(npcRoot);
const npcRings = [];
const npcClickTargets = [];
const npcBadgesLayerEl = $('#npcBadgesLayer');

function registerNpcClickable(root, npc) {
  root.traverse((ch) => {
    if (ch.isMesh) {
      ch.userData.npcObj = npc;
      npcClickTargets.push(ch);
    }
  });
}
function ensureNpcNear(npc, season) {
  const key = (season === 'spring' || season === 'autumn' || season === 'winter') ? season : 'summer';
  let rec = npc.nearCache.get(key);
  if (!rec) {
    rec = makeSculptPerson(npc.profile, key);
    rec.model.visible = false;
    npc.nearHolder.add(rec.model);
    registerNpcClickable(rec.model, npc);
    npc.nearCache.set(key, rec);
  }
  return rec;
}
function setNpcLodState(npc, showNear, season) {
  npc.isNear = showNear;
  npc.proxy.group.visible = !showNear;
  const wantKey = (season === 'spring' || season === 'autumn' || season === 'winter') ? season : 'summer';
  npc.proxy.topMat.color.setHex(wantKey === 'winter' ? (npc.profile.winterColor || npc.suit) : npc.suit);
  if (showNear) {
    const rec = ensureNpcNear(npc, wantKey);
    npc.nearCache.forEach((r, k) => { r.model.visible = (k === wantKey); });
    npc.activeNear = rec;
  } else {
    npc.nearCache.forEach((r) => { r.model.visible = false; });
    npc.activeNear = null;
  }
}

WALK_NPCS.forEach((npc, idx) => {
  const ny = getWalkGroundY(npc.x, npc.z);
  const g = new THREE.Group();
  g.position.set(npc.x, ny + 0.02, npc.z);
  g.rotation.y = npc.ry;
  g.userData.staticPose = true;

  const footShadow = makeFootShadow(0.40);
  g.add(footShadow);

  const proxy = guideProxy(npc.suit, npc.profile.height || 1.0);
  g.add(proxy.group);
  registerNpcClickable(proxy.group, npc);

  const nearHolder = new THREE.Group();
  g.add(nearHolder);

  const umb = makeUmbrella(npc.profile.umb || 0x4A5A6E);
  umb.position.y = npc.isTeacher ? 0.16 : 0.04;
  g.add(umb);
  g.userData.umbrella = umb;

  npc.mesh = g;
  npc.groundY = ny;
  npc.proxy = proxy;
  npc.nearHolder = nearHolder;
  npc.nearCache = new Map();
  npc.activeNear = null;
  npc.isNear = false;
  npc.curYaw = npc.ry;
  npc.waveAmt = 0;
  npc.badgeHeight = npc.isTeacher ? 2.42 : 2.16;
  npcRoot.add(g);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.70, 1.04, 22),
    new THREE.MeshBasicMaterial({ color: 0xF5BE42, side: THREE.DoubleSide, transparent: true, opacity: 0.74, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(npc.x, ny + 0.06, npc.z);
  npcRoot.add(ring);
  npcRings.push({ ring, phase: idx * 1.1, npc });

  if (npcBadgesLayerEl) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'npc-badge-chip';
    chip.title = `${npc.name}（${npc.place}）`;
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      openNpcDialog(npc, false);
    });
    npcBadgesLayerEl.appendChild(chip);
    npc.badgeEl = chip;
  }
});

// 操场专属 NPC「体育场决斗裁判」（位于 400 米标准田径场西侧中线跑道边，对话即可选择进入跨次元巅峰决斗模式，不挤占 10 位校园向导寻访计数）
const duelRefNpc = {
  id: 'duel_referee',
  isDuelHost: true,
  badge: '跨次元决斗',
  place: '400 米标准田径场 · 西侧中线',
  name: '体育场决斗裁判',
  x: 74,
  z: 88,
  ry: -1.45,
  suit: 0x1D4E89,
  isTeacher: true,
  profile: {
    adult: true,
    style: 'sport',
    cut: 'crop',
    glasses: false,
    shirt: 0x1D4E89,
    pants: 0x162234,
    accent: 0xF5BE42,
    winterColor: 0x153B6B,
    scarfColor: 0xF5BE42,
    hair: 0x1F1A16,
    skin: 0xECC098,
    height: 1.12,
    widthScale: 0.96,
    whiteShoes: true,
    umb: 0x1D4E89,
  },
};
{
  const ny = getWalkGroundY(duelRefNpc.x, duelRefNpc.z);
  const g = new THREE.Group();
  g.position.set(duelRefNpc.x, ny + 0.02, duelRefNpc.z);
  g.rotation.y = duelRefNpc.ry;
  g.userData.staticPose = true;

  g.add(makeFootShadow(0.46));
  const proxy = guideProxy(duelRefNpc.suit, duelRefNpc.profile.height);
  g.add(proxy.group);
  registerNpcClickable(proxy.group, duelRefNpc);

  const nearHolder = new THREE.Group();
  g.add(nearHolder);

  const umb = makeUmbrella(duelRefNpc.profile.umb);
  umb.position.y = 0.16;
  g.add(umb);
  g.userData.umbrella = umb;

  duelRefNpc.mesh = g;
  duelRefNpc.groundY = ny;
  duelRefNpc.proxy = proxy;
  duelRefNpc.nearHolder = nearHolder;
  duelRefNpc.nearCache = new Map();
  duelRefNpc.activeNear = null;
  duelRefNpc.isNear = false;
  duelRefNpc.curYaw = duelRefNpc.ry;
  duelRefNpc.waveAmt = 0;
  duelRefNpc.badgeHeight = 2.68;
  npcRoot.add(g);

  // 专属蓝金双环脚底光阵，方便在操场一眼辨认
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 1.18, 28),
    new THREE.MeshBasicMaterial({ color: 0x45D8FF, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(duelRefNpc.x, ny + 0.07, duelRefNpc.z);
  npcRoot.add(innerRing);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.32, 1.56, 32),
    new THREE.MeshBasicMaterial({ color: 0xFFD866, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(duelRefNpc.x, ny + 0.065, duelRefNpc.z);
  npcRoot.add(outerRing);

  duelRefNpc.ring = innerRing;
  duelRefNpc.outerRing = outerRing;
  npcRings.push({ ring: innerRing, outerRing, phase: 0.4, npc: duelRefNpc });

  if (npcBadgesLayerEl) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'npc-badge-chip duel-ref';
    chip.textContent = '⚔️ 决斗裁判';
    chip.title = '与体育场决斗裁判对话，开启跨次元巅峰对决观战模式';
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      openDuelNpcDialog();
    });
    npcBadgesLayerEl.appendChild(chip);
    duelRefNpc.badgeEl = chip;
  }
}

const duelNpcDialogEl = $('#duelNpcDialog');
function openDuelNpcDialog() {
  if (!duelNpcDialogEl) return;
  if (npcModal) npcModal.hidden = true;
  if (typeof closeAllWalkSidePanels === 'function') closeAllWalkSidePanels(null);
  if (npcQuestTargetId === duelRefNpc.id) {
    npcQuestTargetId = null;
    setActiveNav(null);
    refreshNpcBadges();
    renderQuestUI();
  }
  activeDialogNpc = duelRefNpc;
  duelNpcDialogEl.hidden = false;
  if (npcPillEl) npcPillEl.hidden = true;
}
function closeDuelNpcDialog() {
  if (duelNpcDialogEl) duelNpcDialogEl.hidden = true;
  if (activeDialogNpc && activeDialogNpc.isDuelHost) activeDialogNpc = null;
}
if ($('#duelNpcClose')) $('#duelNpcClose').addEventListener('click', (e) => { e.stopPropagation(); closeDuelNpcDialog(); });
if ($('#duelNpcCancelBtn')) $('#duelNpcCancelBtn').addEventListener('click', (e) => { e.stopPropagation(); closeDuelNpcDialog(); });
if ($('#duelNpcEnterBtn')) $('#duelNpcEnterBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  closeDuelNpcDialog();
  if (typeof duel !== 'undefined' && duel && typeof duel.open === 'function') {
    duel.open(false);
  }
});

applySculptPeopleSeason = (season) => {
  const cfg = getActiveWalkRole();
  const entry = ensureWalkAvatarEntry(cfg, season);
  walkAvatarCache.forEach((e) => { e.holder.visible = (e === entry); });
  walkAvatarActiveEntry = entry;
  entry.umb.visible = (weatherMode === 'rain');
  [...WALK_NPCS, duelRefNpc].forEach((npc) => {
    setNpcLodState(npc, npc.isNear, season);
    if (npc.mesh?.userData?.umbrella) npc.mesh.userData.umbrella.visible = (weatherMode === 'rain');
  });
};

function refreshNpcBadges() {
  WALK_NPCS.forEach((npc) => {
    if (!npc.badgeEl) return;
    const isTgt = npcQuestTargetId === npc.id;
    const isDone = metNpcs.has(npc.id);
    npc.badgeEl.classList.toggle('target', isTgt);
    npc.badgeEl.classList.toggle('done', !isTgt && isDone);
    npc.badgeEl.textContent = isTgt ? '★' : (isDone ? '✓' : '!');
  });
}

let nearbyNpc = null;
let activeDialogNpc = null;
const npcPillEl = $('#walkNpcPill'), npcPillName = $('#walkNpcPillName'), npcModal = $('#walkNpcModal');

function renderQuestUI() {
  const cnt = metNpcs.size;
  if ($('#walkQuestBtn')) $('#walkQuestBtn').textContent = `🎒 寻访 ${cnt}/${WALK_NPCS.length}`;
  if ($('#walkQuestCount')) $('#walkQuestCount').textContent = String(cnt);
  const autoBtn = $('#walkQuestAutoBtn');
  if (autoBtn) {
    autoBtn.classList.toggle('active', npcAutoPopup);
    autoBtn.textContent = npcAutoPopup ? '自动招呼：开' : '自动招呼：关';
  }
  const cardBtn = $('#walkQuestCardBtn');
  if (cardBtn) cardBtn.hidden = cnt < WALK_NPCS.length;
  const descEl = $('#walkQuestDesc');
  if (descEl) {
    descEl.textContent = cnt >= WALK_NPCS.length
      ? '🏆 已结识全校 10 位楼前向导！专属「蓬中全校通」金边朱砂章已解锁，可一键盖上 3:4 纪念明信片！'
      : (cnt >= 5
        ? `🎓 已结识 ${cnt}/10 位向导，继续寻访剩余 ${WALK_NPCS.length - cnt} 位解锁限定「蓬中全校通」明信片金章！`
        : '走到全校 10 位楼前向导身旁听听蓬中故事，聊齐全部 10 位即可解锁限定「蓬中全校通」明信片金章！');
  }
  const listEl = $('#walkQuestList');
  if (!listEl) return;
  listEl.innerHTML = '';
  WALK_NPCS.forEach((npc) => {
    const met = metNpcs.has(npc.id);
    const isTgt = npcQuestTargetId === npc.id;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'walk-quest-item' + (met ? ' met' : '') + (isTgt ? ' target' : '');
    item.innerHTML = `
      <div class="walk-quest-item-l">
        <strong>${esc(npc.name)}</strong>
        <span>${esc(npc.place)} · ${esc(npc.badge)}</span>
      </div>
      <span class="walk-quest-status">${isTgt ? '★ 引导中' : (met ? '✓ 已拜访' : '🧭 前往')}</span>`;
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      npcQuestTargetId = npc.id;
      if (!walkOn) setWalk(true, 'gate');
      setActiveNav({ name: `${npc.name}（${npc.place}）`, x: npc.x, z: npc.z });
      refreshNpcBadges();
      renderQuestUI();
      if ($('#walkQuestPanel')) $('#walkQuestPanel').hidden = true;
      showWalkToast(`🧭 金线已指向「${npc.name}」，走近门前就会挥手相迎～`, 3200);
    });
    listEl.appendChild(item);
  });
  // 附：操场专属 NPC 决斗裁判导航入口（不计入 10 位校园向导打卡计数）
  const duelItem = document.createElement('button');
  duelItem.type = 'button';
  const duelTargeted = npcQuestTargetId === duelRefNpc.id;
  duelItem.className = 'walk-quest-item' + (duelTargeted ? ' target' : '');
  duelItem.innerHTML = `
    <div class="walk-quest-item-l">
      <strong>⚔️ ${esc(duelRefNpc.name)}</strong>
      <span>${esc(duelRefNpc.place)} · 对话开启跨次元决斗</span>
    </div>
    <span class="walk-quest-status">${duelTargeted ? '★ 引导中' : '🧭 去对话'}</span>`;
  duelItem.addEventListener('click', (e) => {
    e.stopPropagation();
    npcQuestTargetId = duelRefNpc.id;
    if (!walkOn) setWalk(true, 'track');
    setActiveNav({ name: `${duelRefNpc.name}（${duelRefNpc.place}）`, x: duelRefNpc.x, z: duelRefNpc.z });
    refreshNpcBadges();
    renderQuestUI();
    if ($('#walkQuestPanel')) $('#walkQuestPanel').hidden = true;
    showWalkToast('🧭 金线已指向操场「体育场决斗裁判」，走近对话即可选择观看决斗！', 3400);
  });
  listEl.appendChild(duelItem);
}

function guideToNextNpc(preferredId = null) {
  let next = preferredId ? WALK_NPCS.find((n) => n.id === preferredId && !metNpcs.has(n.id)) : null;
  if (!next) next = WALK_NPCS.find((n) => !metNpcs.has(n.id));
  if (!next && preferredId) next = WALK_NPCS.find((n) => n.id === preferredId);
  if (!next) next = WALK_NPCS[0];
  npcQuestTargetId = next.id;
  if (!walkOn) setWalk(true, 'gate');
  setActiveNav({ name: `${next.name}（${next.place}）`, x: next.x, z: next.z });
  refreshNpcBadges();
  renderQuestUI();
  showWalkToast(`👉 下一站指引：沿金线去找「${next.name}」（${next.place}）`, 3200);
}

function openNpcDialog(npc, isAuto = false) {
  if (!npc) return;
  if (npc.isDuelHost) {
    openDuelNpcDialog();
    return;
  }
  if (!npcModal) return;
  closeDuelNpcDialog();
  activeDialogNpc = npc;
  const wasMet = metNpcs.has(npc.id);
  if (!wasMet) {
    metNpcs.add(npc.id);
    saveMetNpcs();
    if (npcQuestTargetId === npc.id) { npcQuestTargetId = null; setActiveNav(null); }
    refreshNpcBadges();
    renderQuestUI();
    if (metNpcs.size === 5) {
      showWalkToast('🎓 已寻访 5/10 位蓬中向导！继续寻找其余 5 位解锁全校通金章～', 4000);
    } else if (metNpcs.size >= WALK_NPCS.length) {
      latestPostcardSeal = { title: '蓬中全校通', sub: '十楼寻访圆满', gold: true };
      showWalkToast('🏆 寻访圆满！解锁限定称号「蓬中全校通」+ 专属金边朱砂明信片印章！', 5200);
    }
  } else if (npcQuestTargetId === npc.id) {
    npcQuestTargetId = null; setActiveNav(null); refreshNpcBadges(); renderQuestUI();
  }
  if ($('#walkNpcBadge')) $('#walkNpcBadge').textContent = npc.badge || '校园向导';
  $('#walkNpcTitle').textContent = npc.name;
  $('#walkNpcText').textContent = npc.text;
  const hintEl = $('#walkNpcHint');
  if (hintEl) {
    if (npc.hint) { hintEl.textContent = npc.hint; hintEl.hidden = false; }
    else hintEl.hidden = true;
  }
  const nextBtn = $('#walkNpcNextBtn');
  if (nextBtn) {
    const nextTarget = WALK_NPCS.find((n) => n.id === npc.nextId && !metNpcs.has(n.id))
      || WALK_NPCS.find((n) => !metNpcs.has(n.id))
      || WALK_NPCS.find((n) => n.id === npc.nextId);
    nextBtn.textContent = metNpcs.size >= WALK_NPCS.length
      ? '🪪 领全校通明信片'
      : `👉 下一站：${nextTarget.name}`;
  }
  if (typeof closeAllWalkSidePanels === 'function') closeAllWalkSidePanels(npcModal);
  npcModal.hidden = false;
  if (npcPillEl) npcPillEl.hidden = true;
}

function setNearbyNpc(npc, dist = 99, nowMs = performance.now()) {
  nearbyNpc = npc;
  if (!npcPillEl || !npcPillName) return;
  const anyNpcDialogOpen = Boolean((npcModal && !npcModal.hidden) || (duelNpcDialogEl && !duelNpcDialogEl.hidden));
  const triggerDist = npc && npc.isDuelHost ? 14.5 : 12.0;
  if (npc && dist < triggerDist) {
    npcPillName.textContent = npc.isDuelHost ? `⚔️ ${npc.name} · 对话观战` : npc.name;
    npcPillEl.hidden = anyNpcDialogOpen;
    if (npcAutoPopup && !walkOrbit && dist < 5.6 && !anyNpcDialogOpen) {
      const lastAt = npcAutoCooldown.has(npc.id) ? npcAutoCooldown.get(npc.id) : -999999;
      if (nowMs - lastAt > 60000) {
        npcAutoCooldown.set(npc.id, nowMs);
        openNpcDialog(npc, true);
      }
    }
  } else {
    npcPillEl.hidden = true;
    if (npcModal && !npcModal.hidden && activeDialogNpc && (!npc || dist > 14.5 || npc.id !== activeDialogNpc.id)) {
      npcModal.hidden = true;
    }
    if (duelNpcDialogEl && !duelNpcDialogEl.hidden && walkOn && activeDialogNpc && activeDialogNpc.isDuelHost && (!npc || dist > 18.0 || !npc.isDuelHost)) {
      closeDuelNpcDialog();
    }
  }
}
if (npcPillEl) npcPillEl.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!nearbyNpc) return;
  openNpcDialog(nearbyNpc, false);
});
if ($('#walkNpcClose')) $('#walkNpcClose').addEventListener('click', (e) => { e.stopPropagation(); if (npcModal) npcModal.hidden = true; });
if ($('#walkNpcPhotoBtn')) $('#walkNpcPhotoBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const targetNpc = activeDialogNpc || nearbyNpc;
  if (!targetNpc || !targetNpc.filter) return;
  const list = targetNpc.filter();
  if (npcModal) npcModal.hidden = true;
  openDrawer(targetNpc.name + ' · 相关实拍', list, `共 ${list.length} 幅实拍与档案，点击放大`);
});
if ($('#walkNpcNextBtn')) $('#walkNpcNextBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  if (npcModal) npcModal.hidden = true;
  if (metNpcs.size >= WALK_NPCS.length) {
    latestPostcardSeal = { title: '蓬中全校通', sub: '十楼寻访圆满', gold: true };
    if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true);
  } else {
    guideToNextNpc((activeDialogNpc || nearbyNpc)?.nextId || null);
  }
});
if ($('#walkQuestAutoBtn')) $('#walkQuestAutoBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  npcAutoPopup = !npcAutoPopup;
  try { localStorage.setItem('px_npc_auto', npcAutoPopup ? '1' : '0'); } catch (_) {}
  renderQuestUI();
  showWalkToast(npcAutoPopup ? '💬 已开启：走近向导自动展开对话卡' : '❗ 已改为手动点击感叹号或向导展开', 2600);
});
if ($('#walkQuestStartBtn')) $('#walkQuestStartBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  guideToNextNpc();
  if ($('#walkQuestPanel')) $('#walkQuestPanel').hidden = true;
});
if ($('#walkQuestCardBtn')) $('#walkQuestCardBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  latestPostcardSeal = { title: '蓬中全校通', sub: '十楼寻访圆满', gold: true };
  if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true);
});
refreshNpcBadges();
renderQuestUI();

// 蓬溪四级台地 2D 小地图 14 处地标（x: -268..164, z: -175..198）
const MAP_POIS = [
  { id: 'phoenix',  name: '凤凰山',   x: 54,   z: -146, w: 72, d: 34, col: '#699466', tx: 76,   tz: -74,  yaw: Math.PI },
  { id: 'gate',     name: '正门广场', x: 112,  z: -48,  w: 66, d: 40, col: '#D2C8B8', tx: 112,  tz: -41,  yaw: -Math.PI / 2 },
  { id: 'admin',    name: '勤政楼',   x: 92,   z: -88,  w: 62, d: 18, col: '#C46858', tx: 78,   tz: -74,  yaw: Math.PI },
  { id: 'planet',   name: '天象馆',   x: 34,   z: -94,  w: 16, d: 16, col: '#5E849C', tx: 46,   tz: -74,  yaw: -Math.PI * 0.72, dy: -8 },
  { id: 'wenchang', name: '文昌大楼', x: -32,  z: -36,  w: 76, d: 120,col: '#C98A76', tx: 40,   tz: -38,  yaw: -Math.PI / 2 },
  { id: 'yifu',     name: '逸夫楼',   x: -158, z: -90,  w: 62, d: 18, col: '#98746C', tx: -120, tz: -76,  yaw: -Math.PI * 0.72 },
  { id: 'huaixi',   name: '怀昔园',   x: -134, z: -58,  w: 44, d: 26, col: '#5E9886', tx: -96,  tz: -56,  yaw: -Math.PI * 0.52 },
  { id: 'lab',      name: '明谦文杰', x: -158, z: -3,   w: 84, d: 60, col: '#C49A4B', tx: -96,  tz: -3,   yaw: -Math.PI / 2 },
  { id: 'canteen',  name: '沁馨苑',   x: -158, z: -134, w: 56, d: 24, col: '#C4654B', tx: -136, tz: -118.2, yaw: -Math.PI * 0.72 },
  { id: 'dorms',    name: '三苑公寓', x: -236, z: -12,  w: 32, d: 165,col: '#CC8A7B', tx: -212, tz: -12,  yaw: -Math.PI / 2 },
  { id: 'zhl',      name: '新综合楼', x: -168, z: 108,  w: 54, d: 22, col: '#C67B62', tx: -136, tz: 118,  yaw: -Math.PI * 0.65 },
  { id: 'bball',    name: '篮球场',   x: -92,  z: 100,  w: 70, d: 50, col: '#689688', tx: -96,  tz: 62,   yaw: 0.1 },
  { id: 'pool',     name: '游泳池',   x: -94,  z: 160,  w: 64, d: 38, col: '#5AAEC6', tx: -58,  tz: 150,  yaw: -Math.PI * 0.6 },
  { id: 'gym',      name: '体育馆',   x: -4,   z: 122,  w: 62, d: 86, col: '#8E99A2', tx: -44,  tz: 122,  yaw: Math.PI * 0.5 },
  { id: 'track',    name: '田径场',   x: 100,  z: 88,   w: 96, d: 148,col: '#699B62', tx: 64,   tz: 88,   yaw: Math.PI * 0.45 },
  { id: 'snackshop',name: '零食有鸣', x: 204,  z: -48,  w: 22, d: 34, col: '#FFD200', tx: 193.4,tz: -48,  yaw: Math.PI * 0.5 },
  { id: 'hospital', name: '综合医院', x: 207,  z: -5,   w: 24, d: 38, col: '#E64646', tx: 193.0,tz: -5,   yaw: Math.PI * 0.5 },
];
let mapOpen = false, mapAutoOpenedByWalk = false, mapSelectedPoi = null, mapDrawTick = 0, activeNavGoal = null;

// 3 条蓬溪专属故事路线
const WALK_ROUTES = [
  {
    id: 'wenmai', title: '千年文脉寻踪',
    desc: '从学苑路正门出发，探访勤政楼校史馆、攀登文昌大楼大石梯步，最终走进怀昔园回望西街老校。',
    stops: [
      { name: '学苑路正门广场', x: 112, z: -41, note: '学苑路 289 号德才广场，月假专车停靠处。' },
      { name: '勤政楼 · 校史馆', x: 76,  z: -74, note: '背靠凤凰山，一楼校史馆串联 1014 至 2026 千年文脉。' },
      { name: '文昌大楼大石梯', x: 20,  z: -38, note: '沿两段式宽石梯步爬上 Tier 2 教学主台地！' },
      { name: '怀昔园红砖老门', x: -112,z: -56, note: '打卡仿西街老校红砖门「求是·团结」与状元桥！' },
    ],
  },
  {
    id: 'rush', title: '干饭与球场青春线',
    desc: '下课铃响，从文昌大楼出发，经书案路爬坡直冲全校最高台沁馨苑干饭，再到 400 米大操场看球！',
    stops: [
      { name: '文昌大楼前',     x: 17,   z: -12,  note: '下课铃响起，收好习题集准备开跑！' },
      { name: '书案路林荫道',   x: -95,  z: -24,  note: '顺石梯爬上 Tier 3 书案路，穿过明谦楼与文杰楼。' },
      { name: '高台沁馨苑食堂', x: -144, z: -118.2, note: '登上海拔最高 Tier 4 沁馨苑，成功抢到第一波热菜！' },
      { name: '400米标准田径场',x: 64,   z: 88,   note: '傍晚来到大操场看 16 人足球赛，仰望波浪体育馆！' },
    ],
  },
  {
    id: 'panorama', title: '凤凰山全景打卡线',
    desc: '串起蓬溪新校四大立体景观地标：正门风帆门房、怀昔园池塘、马鞍波浪体育馆与 2025 新综合楼。',
    stops: [
      { name: '学苑路 289 号',  x: 132,  z: -44,  note: '看红砂岩校名石碑与三道银灰风帆拱肋。' },
      { name: '怀昔园跪象池',   x: -112, z: -56,  note: '欣赏跪象池实时倒影与红木重檐八角亭。' },
      { name: '马鞍波浪体育馆', x: -44,  z: 122,  note: '高踞看台之上 Tier 2 台地的标志性波浪大馆。' },
      { name: '2025 新综合楼',  x: -136, z: 118,  note: '打卡原怡园地块 2025 年刚投用的五层新综合楼！' },
    ],
  },
];
let activeRouteId = null, routeStopIdx = 0;
const completedRoutes = new Set(JSON.parse(localStorage.getItem('pengxi-routes-v1') || '[]'));

// 6 枚蓬溪地标摄影红章（按 P 或点「📷 拍照」解锁持久化并盖进 3:4 纪念明信片！）
const WALK_STAMPS = [
  { id: 'gate',     title: '校门印', sub: '学苑路289号', x: 112,  z: -46,  r: 58 },
  { id: 'wenchang', title: '文昌印', sub: '示范高中梯步', x: -10,  z: -36,  r: 68 },
  { id: 'huaixi',   title: '怀昔印', sub: '求是团结老门', x: -134, z: -58,  r: 52 },
  { id: 'canteen',  title: '沁馨印', sub: '高台干饭长梯', x: -156, z: -124, r: 58 },
  { id: 'gym',      title: '波浪印', sub: '凤凰山体育馆', x: 24,   z: 108,  r: 86 },
  { id: 'sky',      title: '云天印', sub: '凤凰山飞鸟月', x: 0,    z: 0,    r: 999, isSky: true },
];
const unlockedStamps = new Set(JSON.parse(localStorage.getItem('pengxi-stamps-v1') || '[]'));
let latestPostcardSeal = null;
const saveStamps = () => { try { localStorage.setItem('pengxi-stamps-v1', JSON.stringify([...unlockedStamps])); } catch (_) {} };
const saveRoutes = () => { try { localStorage.setItem('pengxi-routes-v1', JSON.stringify([...completedRoutes])); } catch (_) {} };

function setActiveNav(goal) {
  activeNavGoal = goal;
  const bn = $('#walkNavBanner'), nt = $('#walkNavTarget');
  if (goal) {
    navLineGroup.visible = true;
    const gy = getWalkGroundY(goal.x, goal.z);
    navBeacon.position.set(goal.x, gy + 0.16, goal.z);
    if (bn && nt) { nt.textContent = goal.name; bn.hidden = false; }
  } else {
    navLineGroup.visible = false;
    if (bn) bn.hidden = true;
  }
}
if ($('#walkNavBanner')) $('#walkNavBanner').addEventListener('click', (e) => { e.stopPropagation(); setActiveNav(null); showWalkToast('已取消金线导航'); });

function updateNavLineGeometry(now) {
  if (!activeNavGoal || !navLineGroup.visible) return;
  const sx = walkPos.x, sz = walkPos.z, gx = activeNavGoal.x, gz = activeNavGoal.z;
  const pts = [[sx, sz], [gx, gz]];
  const arr = navPathGeo.attributes.position.array;
  for (let i = 0; i < 28; i++) {
    const u = i / 27;
    const px = pts[0][0] + (pts[1][0] - pts[0][0]) * u;
    const pz = pts[0][1] + (pts[1][1] - pts[0][1]) * u;
    const py = getWalkGroundY(px, pz) + 0.42;
    arr[i * 3] = px; arr[i * 3 + 1] = py; arr[i * 3 + 2] = pz;
  }
  navPathGeo.attributes.position.needsUpdate = true;
  const flow = (now * 0.00028) % 1;
  navDots.forEach((d, i) => {
    const u = (flow + i / navDots.length) % 1;
    const px = pts[0][0] + (pts[1][0] - pts[0][0]) * u;
    const pz = pts[0][1] + (pts[1][1] - pts[0][1]) * u;
    d.position.set(px, getWalkGroundY(px, pz) + 0.65 + Math.sin(now * 0.006 + i) * 0.14, pz);
  });
  navBeaconRing.scale.setScalar(0.9 + Math.sin(now * 0.005) * 0.18);
  navBeaconCol.rotation.y = now * 0.0012;
}

function renderStampUI() {
  const cnt = unlockedStamps.size;
  const sb = $('#walkStampBtn'), sc = $('#walkStampCount'), sg = $('#walkStampGrid');
  if (sb) sb.textContent = `🏅 ${cnt}/${WALK_STAMPS.length}`;
  if (sc) sc.textContent = String(cnt);
  if (!sg) return;
  sg.innerHTML = WALK_STAMPS.map((st) => {
    const got = unlockedStamps.has(st.id);
    return `<button type="button" class="walk-stamp-card${got ? ' got' : ''}" data-stamp="${st.id}">
      <span class="walk-stamp-seal">${got ? '印' : '未'}</span>
      <strong>${st.title}</strong>
      <small>${got ? '已集章 · ' + st.sub : '点此金线导航'}</small>
    </button>`;
  }).join('');
  sg.querySelectorAll('button[data-stamp]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const st = WALK_STAMPS.find((s) => s.id === b.dataset.stamp); if (!st) return;
    if (st.isSky) { showWalkToast('📷 抬头仰望凤凰山天空或按 P 键拍照，即可解锁「云天印」！', 3400); return; }
    if (!walkOn) setWalk(true, 'gate');
    setActiveNav({ name: `${st.title}（${st.sub}）`, x: st.x, z: st.z });
    $('#walkStampPanel').hidden = true;
    showWalkToast(`🧭 已开启贴坡金线导航前往「${st.sub}」，走近按 P 拍照盖章！`);
  }));
}

function checkPhotoStampUnlock() {
  let picked = null;
  if (walkOn) {
    if (walkPitch > 0.24) picked = WALK_STAMPS.find((s) => s.id === 'sky');
    if (!picked) {
      let bestD = Infinity;
      WALK_STAMPS.forEach((s) => { if (s.isSky) return; const d = Math.hypot(s.x - walkPos.x, s.z - walkPos.z); if (d < s.r && d < bestD) { bestD = d; picked = s; } });
    }
  } else {
    campus.updateMatrixWorld(true);
    _invCampus.copy(campus.matrixWorld).invert();
    _camLocalP.copy(controls.target).applyMatrix4(_invCampus);
    let bestD = Infinity;
    WALK_STAMPS.forEach((s) => { if (s.isSky) return; const d = Math.hypot(s.x - _camLocalP.x, s.z - _camLocalP.z); if (d < s.r + 30 && d < bestD) { bestD = d; picked = s; } });
    if (!picked) picked = WALK_STAMPS.find((s) => s.id === 'sky');
  }
  if (!picked) picked = WALK_STAMPS[0];
  const isNew = !unlockedStamps.has(picked.id);
  unlockedStamps.add(picked.id); saveStamps();
  latestPostcardSeal = { title: picked.title, sub: picked.sub };
  renderStampUI();
  showWalkToast(isNew ? `🏅 解锁新红章「${picked.title} · ${picked.sub}」（${unlockedStamps.size}/6），已盖上明信片！` : `📷 明信片已盖「${picked.title}」朱砂章～`, 3400);
  return picked;
}

function renderRouteUI() {
  const tabs = $('#walkRouteTabs'), body = $('#walkRouteBody');
  if (!tabs || !body) return;
  const curId = activeRouteId || WALK_ROUTES[0].id;
  tabs.innerHTML = `<div class="oneday-route-banner"><strong>重返蓬中一天 · 7 站旗舰剧情路线</strong><p>07:15 晨光正门 → 文昌早读 → 操场课间 → 沁馨苑干饭 → 怀昔余晖 → 晚自习 → 22:15 熄灯回三苑</p><button type="button" id="startOneDayRouteBtn">立即开启「重返蓬中一天」</button></div>` +
    WALK_ROUTES.map((r) => `<button type="button" class="${r.id === curId ? 'active' : ''}" data-rid="${r.id}">${completedRoutes.has(r.id) ? '✓ ' : ''}${r.title}</button>`).join('');
  tabs.querySelector('#startOneDayRouteBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    $('#walkRoutePanel').hidden = true;
    if (oneDayRoute) oneDayRoute.start(0);
  });
  tabs.querySelectorAll('button[data-rid]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const rid = b.dataset.rid;
    if (activeRouteId !== rid) { activeRouteId = rid; routeStopIdx = 0; }
    const rt = WALK_ROUTES.find((r) => r.id === rid);
    if (rt) { const st = rt.stops[Math.min(routeStopIdx, rt.stops.length - 1)]; setActiveNav({ name: `${rt.title} · ${st.name}`, x: st.x, z: st.z, isRoute: true }); }
    renderRouteUI();
  }));
  const rt = WALK_ROUTES.find((r) => r.id === curId) || WALK_ROUTES[0];
  const isRun = activeRouteId === rt.id, isAllDone = completedRoutes.has(rt.id);
  body.innerHTML = `<p class="walk-route-desc">${rt.desc}</p><ol class="walk-route-steps">${rt.stops.map((st, idx) => {
    const passed = isAllDone || (isRun && idx < routeStopIdx), cur = isRun && idx === routeStopIdx && !isAllDone;
    return `<li class="${passed ? 'done' : (cur ? 'cur' : '')}"><div><strong>${idx + 1}. ${st.name}</strong><small>${st.note}</small></div><button type="button" class="walk-step-go" data-sidx="${idx}">${passed ? '重访' : '前往'}</button></li>`;
  }).join('')}</ol><div class="walk-route-actions"><button type="button" id="walkRouteStartBtn" class="walk-act-btn">${isRun ? '🧭 继续金线导航' : '🧭 开启此路线'}</button>${isAllDone ? '<button type="button" id="walkRouteCardBtn" class="walk-act-btn alt">🪪 领全线红章明信片</button>' : ''}</div>`;
  const sb = $('#walkRouteStartBtn');
  if (sb) sb.addEventListener('click', (e) => {
    e.stopPropagation(); activeRouteId = rt.id; if (routeStopIdx >= rt.stops.length) routeStopIdx = 0;
    const st = rt.stops[routeStopIdx];
    if (!walkOn) setWalk(true, 'gate');
    setActiveNav({ name: `${rt.title} · ${st.name}`, x: st.x, z: st.z, isRoute: true });
    $('#walkRoutePanel').hidden = true;
    showWalkToast(`🧭 已开启《${rt.title}》，请沿地面金线前往第 ${routeStopIdx + 1} 站「${st.name}」`);
    renderRouteUI();
  });
  const cb = $('#walkRouteCardBtn');
  if (cb) cb.addEventListener('click', (e) => {
    e.stopPropagation(); latestPostcardSeal = { title: '全线打卡', sub: rt.title };
    if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true);
  });
  body.querySelectorAll('.walk-step-go').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation(); const idx = Number(b.dataset.sidx), st = rt.stops[idx]; if (!st) return;
    activeRouteId = rt.id; routeStopIdx = idx;
    if (!walkOn) setWalk(true, 'gate');
    walkCurY = getWalkGroundY(st.x, st.z); walkPos.set(st.x, walkCurY, st.z); walkTarget = null; walkMarker.visible = false;
    setActiveNav({ name: `${rt.title} · ${st.name}`, x: st.x, z: st.z, isRoute: true });
    $('#walkRoutePanel').hidden = true; renderRouteUI();
  }));
}

// 蓬溪四级台地 2.5D 高清手绘校园导览小地图（逻辑 240×220，2× DPR，x: -276..230 含街对面零食有鸣，z: -182..204，0 新增 WebGL 纹理）
const MM_W = 240, MM_H = 220;
function mapToCanvas(x, z) {
  return [10 + ((x + 276) / 506) * (MM_W - 20), 12 + ((z + 182) / 386) * (MM_H - 24)];
}
function drawMinimap() {
  if (!mapOpen) return;
  const cv = $('#walkMinimap'); if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(MM_W * dpr), ph = Math.round(MM_H * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const isDark = document.body.dataset.theme === 'dark';
  const isSnow = weatherMode === 'snow';
  const isAutumn = weatherMode === 'autumn';
  const isBlossom = weatherMode === 'blossom';
  const isRain = weatherMode === 'rain';

  // 三套手绘底色：暖宣纸 / 冬雪银装 / 暗房深墨蓝
  const pal = isDark ? {
    bg: '#162028', frame: 'rgba(218, 198, 152, 0.28)',
    tiers: ['#1C2932', '#20303B', '#253744', '#2A3F4D', '#304757'],
    tierEdge: 'rgba(240, 224, 185, 0.14)',
    road: '#364652', roadLine: 'rgba(235, 220, 186, 0.34)',
    hill: isSnow ? '#4A5F72' : '#25423A', hillContour: 'rgba(182, 214, 198, 0.22)',
    tree: isSnow ? '#B4C8D8' : (isAutumn ? '#B87C38' : (isBlossom ? '#B86E84' : '#3E6E58')),
    water: isSnow ? '#567892' : '#286C7E',
    track: '#8F4A40', field: isSnow ? '#5B7487' : '#345E48',
    shadow: 'rgba(5, 10, 16, 0.44)', label: '#EFE7D6', labelHalo: 'rgba(18, 26, 34, 0.85)',
    compass: '#EED291',
  } : (isSnow ? {
    bg: '#EEF4F9', frame: 'rgba(62, 92, 118, 0.24)',
    tiers: ['#E6EFF6', '#DDE8F2', '#D3E1EE', '#C8D9E9', '#BCD0E3'],
    tierEdge: 'rgba(72, 104, 134, 0.22)',
    road: '#CFD8E1', roadLine: 'rgba(255, 255, 255, 0.72)',
    hill: '#CADAE8', hillContour: 'rgba(92, 128, 158, 0.26)',
    tree: '#A7C0D4', water: '#82B4CE',
    track: '#B7685B', field: '#DCE8F2',
    shadow: 'rgba(42, 66, 90, 0.18)', label: '#22313F', labelHalo: 'rgba(244, 249, 253, 0.90)',
    compass: '#2C587A',
  } : {
    bg: '#F6F0E3', frame: 'rgba(36, 79, 69, 0.22)',
    tiers: ['#ECE9D7', '#E4E4CE', '#DAE0C4', '#CFD9B7', '#C3D0A9'],
    tierEdge: 'rgba(56, 78, 54, 0.20)',
    road: '#DDD4C3', roadLine: 'rgba(255, 252, 244, 0.75)',
    hill: isAutumn ? '#C4B68A' : (isRain ? '#9EB3A3' : '#AFC59C'),
    hillContour: 'rgba(46, 84, 62, 0.20)',
    tree: isAutumn ? '#C98A3A' : (isBlossom ? '#D88EA3' : (isRain ? '#5D806E' : '#6A9468')),
    water: '#5DA6B3',
    track: '#C45D49', field: '#6FA168',
    shadow: 'rgba(42, 36, 26, 0.18)', label: '#24211C', labelHalo: 'rgba(248, 243, 232, 0.88)',
    compass: '#244F45',
  });

  ctx.clearRect(0, 0, MM_W, MM_H);
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, MM_W, MM_H);

  // 内嵌雅致双线装帧框
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = 1;
  ctx.strokeRect(3.5, 3.5, MM_W - 7, MM_H - 7);

  // 四级台地阶梯轮廓 + 2.5D 东向落差柔和投影
  const drawTierBox = (x1, z1, x2, z2, fill, elev) => {
    const [a, b] = mapToCanvas(x1, z1), [c, d] = mapToCanvas(x2, z2);
    if (elev > 0) {
      ctx.fillStyle = pal.shadow;
      ctx.fillRect(a + elev, b + elev, c - a, d - b);
    }
    ctx.fillStyle = fill;
    ctx.fillRect(a, b, c - a, d - b);
    ctx.strokeStyle = pal.tierEdge;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(a, b, c - a, d - b);
  };
  drawTierBox(-270, -162, 162, 198, pal.tiers[0], 0);     // Tier 0 操场基准
  drawTierBox(22, -118, 162, -16,   pal.tiers[1], 1.1);   // Tier 1 正门德才广场与勤政楼
  drawTierBox(-88, -118, 22, 64,    pal.tiers[2], 1.6);   // Tier 2A 文昌教学台地
  drawTierBox(-50, 62, 36, 184,     pal.tiers[2], 1.6);   // Tier 2B 波浪体育馆高台
  drawTierBox(-206, -116, -88, 138, pal.tiers[3], 2.0);   // Tier 3 西区辅楼/怀昔园/综合楼
  drawTierBox(-88, 63, -50, 138,    pal.tiers[3], 2.0);   // Tier 3 篮球场托台
  drawTierBox(-270, -162, -206, 96, pal.tiers[4], 2.5);   // Tier 4 沁馨苑与三苑最高台

  // 凤凰山北部山体手绘等高线与树冠林海
  const [hx, hy] = mapToCanvas(18, -148);
  ctx.save();
  for (let k = 3; k >= 1; k--) {
    ctx.beginPath();
    ctx.ellipse(hx, hy - 2, 56 * (k / 3) + 12, 18 * (k / 3) + 4, -0.05, 0, Math.PI * 2);
    ctx.fillStyle = pal.hill;
    ctx.globalAlpha = k === 3 ? 0.34 : (k === 2 ? 0.44 : 0.52);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.hillContour;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  const treeSeeds = [
    [-65, -152], [-30, -158], [5, -154], [42, -156], [80, -148], [116, -138],
    [-108, -148], [-192, -152], [-238, -140], [-252, -70], [-250, 48],
    [136, -102], [140, 12], [-102, -40], [-142, 42], [-122, 148], [46, 174],
  ];
  ctx.fillStyle = pal.tree;
  ctx.globalAlpha = isDark ? 0.65 : 0.55;
  for (const [tx0, tz0] of treeSeeds) {
    const [cx0, cy0] = mapToCanvas(tx0, tz0);
    ctx.beginPath();
    ctx.arc(cx0, cy0, 3.6, 0, Math.PI * 2);
    ctx.arc(cx0 + 3.1, cy0 + 0.8, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 校内外主干道与学苑路过街斑马线
  const drawRoad = (pts, w) => {
    ctx.save();
    ctx.strokeStyle = pal.road; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, z], idx) => { const [px, py] = mapToCanvas(x, z); if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.stroke();
    ctx.strokeStyle = pal.roadLine; ctx.lineWidth = 0.7; ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.restore();
  };
  drawRoad([[174, -152], [174, 192]], 7.5);         // 学苑路主干道
  drawRoad([[174, -48], [194, -48]], 4.5);          // 正门过街去零食有鸣
  drawRoad([[174, -5], [194, -5]], 4.0);            // 学苑路去蓬溪综合医院
  drawRoad([[162, -48], [26, -48]], 4.2);           // 德才广场中轴
  drawRoad([[-94, -114], [-94, 122]], 3.2);         // 书案路与英才路
  drawRoad([[-206, -116], [-102, -116]], 3.0);      // 环溪路高台
  drawRoad([[-206, 42], [-206, -116]], 2.8);        // 三苑高台干道
  // 正门斑马线与红绿灯微标
  const [zx, zy] = mapToCanvas(174, -48);
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.92)';
  for (let i = -2; i <= 2; i++) ctx.fillRect(zx - 3.2, zy + i * 2.1 - 0.5, 6.4, 1.1);
  ctx.fillStyle = '#3CC96A';
  ctx.beginPath(); ctx.arc(zx - 5, zy - 6, 1.8, 0, Math.PI * 2); ctx.fill();

  // 怀昔园跪象池 + 状元桥弧线 & 露天泳池
  const [hx1, hy1] = mapToCanvas(-134, -58);
  ctx.fillStyle = pal.water;
  ctx.beginPath(); ctx.ellipse(hx1, hy1, 11, 6.5, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = isDark ? '#E8D2A4' : '#B89B74'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(hx1 + 3, hy1 - 5.5); ctx.quadraticCurveTo(hx1 + 5.5, hy1, hx1 + 3, hy1 + 5.5); ctx.stroke();

  const [plx, ply] = mapToCanvas(-94, 160);
  ctx.fillStyle = pal.water;
  ctx.fillRect(plx - 13, ply - 7.5, 26, 15);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.6;
  for (let l = -4; l <= 4; l += 4) { ctx.beginPath(); ctx.moveTo(plx - 11, ply + l); ctx.lineTo(plx + 11, ply + l); ctx.stroke(); }

  // 4 片室外篮球场
  const [bbx, bby] = mapToCanvas(-92, 100);
  ctx.fillStyle = isDark ? '#355A52' : '#5F8F81';
  ctx.fillRect(bbx - 13, bby - 10, 26, 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.6;
  ctx.strokeRect(bbx - 13, bby - 10, 26, 20);
  ctx.beginPath(); ctx.moveTo(bbx, bby - 10); ctx.lineTo(bbx, bby + 10); ctx.moveTo(bbx - 13, bby); ctx.lineTo(bbx + 13, bby); ctx.stroke();

  // 400米标准红跑道与绿茵场
  const [tx, ty] = mapToCanvas(100, 88);
  ctx.fillStyle = pal.shadow;
  ctx.beginPath(); ctx.ellipse(tx + 1.5, ty + 1.5, 19.5, 32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.field; ctx.strokeStyle = pal.track; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.ellipse(tx, ty, 17.5, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.48)'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(tx - 11, ty); ctx.lineTo(tx + 11, ty); ctx.stroke();
  ctx.beginPath(); ctx.arc(tx, ty, 4, 0, Math.PI * 2); ctx.stroke();

  // 16 处地标 2.5D 立体建筑挤出块（先阴影与挤出体，后清晰带描边中文短名）
  const sxScale = (MM_W - 20) / 506, szScale = (MM_H - 24) / 386;
  MAP_POIS.forEach((p) => {
    const [px, py] = mapToCanvas(p.x, p.z);
    const bw = Math.max(7.5, p.w * sxScale), bh = Math.max(6, p.d * szScale);
    const isSel = mapSelectedPoi && mapSelectedPoi.id === p.id;
    if (!['track', 'phoenix', 'bball', 'pool', 'huaixi'].includes(p.id)) {
      const ext = p.id === 'gym' || p.id === 'wenchang' || p.id === 'dorms' ? 2.6 : 2.0;
      ctx.fillStyle = pal.shadow;
      if (p.id === 'planet') {
        ctx.beginPath(); ctx.arc(px + ext, py + ext, 4.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(px - bw / 2 + ext, py - bh / 2 + ext, bw, bh);
      }
      ctx.fillStyle = isSel ? '#D64C34' : p.col;
      ctx.globalAlpha = isSel ? 0.98 : (isDark ? 0.86 : 0.88);
      if (p.id === 'planet') {
        ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 0.8; ctx.stroke();
      } else if (p.id === 'gym') {
        // 马鞍波浪体育馆圆角与银白屋脊线
        ctx.beginPath();
        ctx.roundRect(px - bw / 2, py - bh / 2, bw, bh, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px - bw * 0.34, py - bh * 0.25); ctx.quadraticCurveTo(px, py, px + bw * 0.34, py - bh * 0.25); ctx.stroke();
      } else if (p.id === 'wenchang') {
        // 文昌大楼 A–E 梳状连廊轮廓
        ctx.fillRect(px + bw * 0.26, py - bh / 2, bw * 0.24, bh);
        for (let r = 0; r < 5; r++) {
          const ry = py - bh / 2 + (r + 0.14) * (bh / 5);
          ctx.fillRect(px - bw / 2, ry, bw * 0.82, bh * 0.11);
        }
      } else {
        ctx.fillRect(px - bw / 2, py - bh / 2, bw, bh);
        ctx.strokeStyle = p.id === 'snackshop' ? '#D62820' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = p.id === 'snackshop' ? 1.2 : 0.7;
        ctx.strokeRect(px - bw / 2, py - bh / 2, bw, bh);
      }
      ctx.globalAlpha = 1;
    }
    if (isSel) {
      ctx.strokeStyle = '#F5BE42'; ctx.lineWidth = 1.8;
      ctx.strokeRect(px - bw / 2 - 2.5, py - bh / 2 - 2.5, bw + 5, bh + 5);
    }
  });

  // 10 位楼前向导金点（已拜访墨绿 / 目标朱红 / 未拜访暖金）
  WALK_NPCS.forEach((npc) => {
    const [nx, ny] = mapToCanvas(npc.x, npc.z);
    ctx.fillStyle = npcQuestTargetId === npc.id ? '#D94E3B' : (metNpcs.has(npc.id) ? '#244F45' : '#F5BE42');
    ctx.strokeStyle = isDark ? '#162028' : '#FFFDF8'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(nx, ny, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  // 脉冲金色导航虚线
  if (activeNavGoal) {
    const [sx, sy] = mapToCanvas(walkPos.x, walkPos.z), [gx, gy] = mapToCanvas(activeNavGoal.x, activeNavGoal.z);
    ctx.save();
    ctx.strokeStyle = '#E6A01A'; ctx.lineWidth = 2.1; ctx.setLineDash([4.5, 3]);
    ctx.lineDashOffset = -(performance.now() * 0.018);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#E6A01A'; ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(gx, gy, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 带柔和外描边的清晰手绘地标中文短名
  ctx.font = '600 8.5px "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  MAP_POIS.forEach((p) => {
    const [px, py] = mapToCanvas(p.x, p.z);
    const ly = py + (p.dy || 0) + (p.id === 'snackshop' ? 14 : 0);
    ctx.lineWidth = 2.4; ctx.strokeStyle = pal.labelHalo; ctx.strokeText(p.name, px, ly);
    ctx.fillStyle = (mapSelectedPoi && mapSelectedPoi.id === p.id) ? '#C44D36' : pal.label;
    ctx.fillText(p.name, px, ly);
  });

  // 当前位置红点与实时视角朝向扇形（全模式通用）
  let curX = walkPos.x, curZ = walkPos.z, viewAng = walkYaw;
  if (!walkOn) {
    campus.updateMatrixWorld(true);
    _invCampus.copy(campus.matrixWorld).invert();
    _camLocalP.copy(camera.position).applyMatrix4(_invCampus);
    _camLocalFwd.copy(controls.target).applyMatrix4(_invCampus);
    curX = Math.max(-270, Math.min(222, _camLocalP.x));
    curZ = Math.max(-176, Math.min(196, _camLocalP.z));
    viewAng = Math.atan2(_camLocalFwd.x - _camLocalP.x, _camLocalFwd.z - _camLocalP.z);
  }
  const [mx, my] = mapToCanvas(curX, curZ);
  const canvasAng = Math.atan2(Math.cos(viewAng), Math.sin(viewAng));
  ctx.save();
  ctx.fillStyle = isDark ? 'rgba(240, 202, 130, 0.28)' : 'rgba(36, 79, 69, 0.26)';
  ctx.beginPath(); ctx.moveTo(mx, my); ctx.arc(mx, my, 21, canvasAng - 0.52, canvasAng + 0.52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#C44D36'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(mx, my, 4.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // 左上指北罗盘 + 左下比例尺（100m）
  ctx.save();
  ctx.fillStyle = pal.compass;
  ctx.font = '700 9px "PingFang SC", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('N↑ 凤凰山', 8, 7);
  const barPx = Math.round(100 * sxScale);
  ctx.strokeStyle = pal.compass; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(9, MM_H - 12); ctx.lineTo(9, MM_H - 9); ctx.lineTo(9 + barPx, MM_H - 9); ctx.lineTo(9 + barPx, MM_H - 12);
  ctx.stroke();
  ctx.font = '600 8px sans-serif'; ctx.textBaseline = 'bottom';
  ctx.fillText('100m', 9 + barPx + 4, MM_H - 6.5);
  ctx.restore();
}

function setMapOpen(on) {
  mapOpen = Boolean(on);
  const boxEl = $('#walkMinimapBox'), btn = $('#globalMapBtn'), menuBtn = $('#walkMapMenuBtn');
  if (mapOpen && typeof closeAllWalkSidePanels === 'function') closeAllWalkSidePanels(boxEl);
  if (boxEl) boxEl.hidden = !mapOpen;
  if (btn) btn.classList.toggle('active', mapOpen);
  if (menuBtn) menuBtn.classList.toggle('active', mapOpen);
  if (mapOpen) drawMinimap();
}
if ($('#globalMapBtn')) $('#globalMapBtn').addEventListener('click', (e) => { e.stopPropagation(); mapAutoOpenedByWalk = false; setMapOpen(!mapOpen); });
if ($('#walkMapClose')) $('#walkMapClose').addEventListener('click', (e) => { e.stopPropagation(); mapAutoOpenedByWalk = false; setMapOpen(false); });
if ($('#walkMinimap')) $('#walkMinimap').addEventListener('click', (e) => {
  e.stopPropagation();
  const rect = e.currentTarget.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * (MM_W / rect.width), cy = (e.clientY - rect.top) * (MM_H / rect.height);
  let best = null, bestD = 26;
  MAP_POIS.forEach((p) => { const [px, py] = mapToCanvas(p.x, p.z), d = Math.hypot(cx - px, cy - py); if (d < bestD) { bestD = d; best = p; } });
  mapSelectedPoi = best;
  const bar = $('#walkMapSelBar'), nm = $('#walkMapSelName');
  if (best && bar && nm) { nm.textContent = best.name; bar.hidden = false; }
  else if (bar) bar.hidden = true;
  drawMinimap();
});
if ($('#walkMapNavBtn')) $('#walkMapNavBtn').addEventListener('click', (e) => {
  e.stopPropagation(); if (!mapSelectedPoi) return;
  if (!walkOn) setWalk(true, 'gate');
  setActiveNav({ name: mapSelectedPoi.name, x: mapSelectedPoi.tx, z: mapSelectedPoi.tz });
  showWalkToast(`🧭 已拉出贴坡金线导航前往「${mapSelectedPoi.name}」`);
  drawMinimap();
});
if ($('#walkMapTpBtn')) $('#walkMapTpBtn').addEventListener('click', (e) => {
  e.stopPropagation(); if (!mapSelectedPoi) return;
  if (!walkOn) setWalk(true, 'gate');
  walkCurY = getWalkGroundY(mapSelectedPoi.tx, mapSelectedPoi.tz);
  walkPos.set(mapSelectedPoi.tx, walkCurY, mapSelectedPoi.tz);
  walkYaw = walkYawTarget = walkAvatarYaw = mapSelectedPoi.yaw; walkPitch = walkPitchTarget = -0.15;
  walkTarget = null; walkMarker.visible = false;
  showWalkToast(`⚡ 已前往「${mapSelectedPoi.name}」`);
  drawMinimap();
});

let modeNoticeTimer = null;
function setModeNoticeExpanded(expanded) {
  const card = $('#modeNoticeCard'), pill = $('#modeNoticePill');
  if (expanded) closeAllWalkSidePanels(card);
  if (card) card.hidden = !expanded;
  if (pill) pill.setAttribute('aria-expanded', String(Boolean(expanded)));
}
function dismissModeNotice() {
  clearTimeout(modeNoticeTimer);
  modeNoticeTimer = null;
  const card = $('#modeNoticeCard'), pill = $('#modeNoticePill'), el = $('#modeNotice');
  if (card) card.hidden = true;
  if (pill) pill.setAttribute('aria-expanded', 'false');
  if (el) el.hidden = true;
}
function setWalkMoreOpen(open) {
  const menu = $('#walkMoreMenu'), btn = $('#walkMoreBtn');
  if (!menu || !btn) return;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(Boolean(open)));
  btn.classList.toggle('active', Boolean(open));
}
function setWalkHelpOpen(open) {
  const card = $('#walkHelpCard'), btn = $('#walkHelpBtn');
  if (!card || !btn) return;
  card.hidden = !open;
  btn.setAttribute('aria-expanded', String(Boolean(open)));
}
function setWalkClean(on) {
  const active = Boolean(on);
  const stg = $('#stage'), cBtn = $('#walkCleanBtn'), rBtn = $('#walkCleanRestoreBtn');
  if (stg) stg.classList.toggle('hud-clean', active);
  if (cBtn) { cBtn.setAttribute('aria-pressed', String(active)); cBtn.classList.toggle('active', active); }
  if (rBtn) rBtn.hidden = !active;
  if (active) closeAllWalkSidePanels();
}
function closeAllWalkSidePanels(exceptEl = null) {
  ['#walkQuestPanel', '#walkRoutePanel', '#walkStampPanel', '#walkNpcModal', '#walkParkourPanel', '#walkSnackPanel', '#walkHospitalPanel'].forEach((sel) => {
    const el = $(sel);
    if (el && el !== exceptEl) el.hidden = true;
  });
  if (exceptEl !== $('#walkHelpCard')) setWalkHelpOpen(false);
  if (exceptEl !== $('#walkMoreMenu')) setWalkMoreOpen(false);
  if (multiplayerUI && exceptEl !== multiplayerUI.panelEl) multiplayerUI.close();
  if (exceptEl !== $('#modeNoticeCard')) {
    if (exceptEl) dismissModeNotice();
    else {
      const mc = $('#modeNoticeCard'), mp = $('#modeNoticePill');
      if (mc) mc.hidden = true;
      if (mp) mp.setAttribute('aria-expanded', 'false');
    }
  }
  if (exceptEl !== $('#walkMinimapBox') && mapOpen) {
    mapOpen = false;
    if ($('#walkMinimapBox')) $('#walkMinimapBox').hidden = true;
    if ($('#globalMapBtn')) $('#globalMapBtn').classList.remove('active');
    if ($('#walkMapMenuBtn')) $('#walkMapMenuBtn').classList.remove('active');
  }
}
if ($('#walkMoreBtn')) $('#walkMoreBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('#walkMoreMenu');
  const next = menu ? menu.hidden : false;
  if (next) closeAllWalkSidePanels(menu);
  setWalkMoreOpen(next);
});
if ($('#walkCleanBtn')) $('#walkCleanBtn').addEventListener('click', (e) => { e.stopPropagation(); setWalkClean(true); });
if ($('#walkCleanRestoreBtn')) $('#walkCleanRestoreBtn').addEventListener('click', (e) => { e.stopPropagation(); setWalkClean(false); });
if ($('#walkMapMenuBtn')) $('#walkMapMenuBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  setWalkMoreOpen(false);
  mapAutoOpenedByWalk = false;
  setMapOpen(!mapOpen);
});
if ($('#walkHelpBtn')) $('#walkHelpBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const card = $('#walkHelpCard');
  const next = card ? card.hidden : false;
  setWalkMoreOpen(false);
  if (next) closeAllWalkSidePanels(card);
  setWalkHelpOpen(next);
});
if ($('#walkHelpClose')) $('#walkHelpClose').addEventListener('click', (e) => { e.stopPropagation(); setWalkHelpOpen(false); });
if ($('#walkQuestBtn')) $('#walkQuestBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const qp = $('#walkQuestPanel');
  const next = qp ? qp.hidden : false;
  setWalkMoreOpen(false);
  closeAllWalkSidePanels(qp);
  if (qp) { qp.hidden = !next; if (next) renderQuestUI(); }
});
if ($('#walkQuestClose')) $('#walkQuestClose').addEventListener('click', (e) => { e.stopPropagation(); $('#walkQuestPanel').hidden = true; });
if ($('#walkOrbitBtn')) $('#walkOrbitBtn').addEventListener('click', (e) => { e.stopPropagation(); setWalkMoreOpen(false); toggleWalkOrbit(); });
if ($('#walkRouteBtn')) $('#walkRouteBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const rp = $('#walkRoutePanel');
  const next = rp ? rp.hidden : false;
  setWalkMoreOpen(false);
  closeAllWalkSidePanels(rp);
  if (rp) { rp.hidden = !next; if (next) renderRouteUI(); }
});
if ($('#walkRouteClose')) $('#walkRouteClose').addEventListener('click', (e) => { e.stopPropagation(); $('#walkRoutePanel').hidden = true; });
if ($('#walkStampBtn')) $('#walkStampBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const sp = $('#walkStampPanel');
  const next = sp ? sp.hidden : false;
  setWalkMoreOpen(false);
  closeAllWalkSidePanels(sp);
  if (sp) { sp.hidden = !next; if (next) renderStampUI(); }
});
if ($('#walkStampClose')) $('#walkStampClose').addEventListener('click', (e) => { e.stopPropagation(); $('#walkStampPanel').hidden = true; });
renderStampUI();
renderRouteUI();

/* ---------- 蓬中校园跑酷惰性加载、四重防穿模过滤、18 件图鉴 UI 与朱砂金章 ---------- */
let parkourSys = null;
let parkourInitPromise = null;
let parkourActiveCat = 'all';
let parkourNoticeTimer = null;
let parkourLastNoticeItemId = null;
let parkourResetConfirmTimer = null;

function isParkourBlocked(x, z, pad = 0.72) {
  // 1) 建筑 OBB、步行阻挡、护栏与边界
  if (isWalkBlocked(x, z, pad)) return true;
  // 2) 13 处主楼深嵌门斗防穿模（保持水平安全净距）
  for (let i = 0; i < buildingDoors.length; i++) {
    const d = buildingDoors[i];
    if (Math.hypot(x - d.x, z - d.z) < 3.2 + pad * 0.4) return true;
  }
  // 3) 怀昔园跪象池椭圆水域 + 露天标准主泳池 + 双圆戏水池
  const rx = 16.5 + pad, rz = 9.5 + pad;
  const gx = (x + 136.5) / rx, gz = (z + 56.0) / rz;
  if (gx * gx + gz * gz <= 1.0) return true;
  if (x >= -124 - pad && x <= -92 + pad && z >= 141 - pad && z <= 179 + pad) return true;
  if (Math.hypot(x + 78, z - 154) <= 8.8 + pad) return true;
  if (Math.hypot(x + 67, z - 166) <= 6.6 + pad) return true;
  // 4) 操场北角施工围挡全区（额外安全余量）
  if (x >= 119.5 - pad && x <= 150.0 + pad && z >= -11.0 - pad && z <= 8.2 + pad) return true;
  return false;
}

function readParkourSavedSummary() {
  try {
    const raw = localStorage.getItem('pengxi_parkour_v1');
    if (!raw) return { coins: 0, bestCombo: 0, collectedCount: 0, totalItems: PARKOUR_ITEMS.length };
    const p = JSON.parse(raw);
    const col = p && p.collected && typeof p.collected === 'object'
      ? Object.keys(p.collected).filter((k) => PARKOUR_ITEM_MAP.has(k)).length
      : 0;
    return {
      coins: Math.max(0, Number(p?.coins) || 0),
      bestCombo: Math.max(0, Number(p?.bestCombo) || 0),
      collectedCount: col,
      totalItems: PARKOUR_ITEMS.length,
    };
  } catch (_) {
    return { coins: 0, bestCombo: 0, collectedCount: 0, totalItems: PARKOUR_ITEMS.length };
  }
}

function syncParkourHud(stats, pulse = false) {
  const s = stats || (parkourSys ? parkourSys.getHudStats() : readParkourSavedSummary());
  const cEl = $('#pkCoinCnt'), dEl = $('#pkDexCnt');
  if (cEl) cEl.textContent = String(s.coins);
  if (dEl) dEl.textContent = `${s.collectedCount}/${s.totalItems}`;
  const btn = $('#walkParkourBtn');
  if (btn && pulse) {
    btn.classList.remove('pulse');
    void btn.offsetWidth;
    btn.classList.add('pulse');
  }
  const pCnt = $('#pkPanelCount'), sc = $('#pkStatCoins'), sb = $('#pkStatCombo'), sp = $('#pkStatProg');
  if (pCnt) pCnt.textContent = String(s.collectedCount);
  if (sc) sc.textContent = String(s.coins);
  if (sb) sb.textContent = String(s.bestCombo);
  if (sp) sp.textContent = `${s.collectedCount}/${s.totalItems}`;
  const note = $('#pkMilestoneNote'), cardBtn = $('#pkCardBtn');
  if (s.collectedCount >= s.totalItems) {
    latestPostcardSeal = { title: '跑酷全图鉴', sub: '蓬中18件全集', gold: true };
    if (note) note.textContent = '🎉 已集齐全部 18 件蓬溪中学跑酷情怀图鉴！已解锁「蓬中跑酷全图鉴」明信片朱砂金章！';
    if (cardBtn) cardBtn.hidden = false;
  } else {
    if (note) {
      const nextTier = s.collectedCount < 6 ? 6 : (s.collectedCount < 12 ? 12 : 18);
      note.textContent = `已收集 ${s.collectedCount}/${s.totalItems} 件（距下一里程碑 ${nextTier} 件还差 ${nextTier - s.collectedCount} 件）；集齐 18 件解锁「蓬中跑酷全图鉴」明信片朱砂金章！`;
    }
    if (cardBtn) cardBtn.hidden = true;
  }
}

function showParkourCollectPill(ev) {
  const pill = $('#parkourCollectNotice'), txt = $('#parkourCollectText');
  if (!pill || !txt || !ev || !ev.item) return;
  parkourLastNoticeItemId = ev.item.id;
  const tag = ev.isNew ? '新收集' : `×${ev.count}`;
  txt.textContent = `${ev.item.icon} ${tag}「${ev.item.name}」+${ev.bonusCoins}币 (${ev.totalCollected}/${ev.totalItems})`;
  pill.hidden = false;
  clearTimeout(parkourNoticeTimer);
  parkourNoticeTimer = setTimeout(() => { pill.hidden = true; }, 6000);
}

function renderParkourDex(highlightId = null) {
  syncParkourHud();

/* ---------- 蓬溪中学零费用轻量多人在线同屏（默认单机冷启 0 增量，点击 #walkOnlineBtn 后按需建连） ---------- */
let multiplayerUI = null;
const multiplayerSys = new PengxiMultiplayerSystem({
  campus,
  camera,
  roles: WALK_AVATARS,
  stageEl: $('#stage'),
  labelLayer: $('#peerLabelLayer'),
  groundYAt: getWalkGroundY,
  isPointBlocked: isParkourBlocked,
  getSeasonKey: getCurrentSeasonKey,
  getLocalState: () => ({
    walkOn,
    thirdPerson: walkThirdPerson,
    roleId: walkRoleId,
    x: walkPos.x,
    y: walkCurY,
    z: walkPos.z,
    avatarYaw: walkAvatarYaw,
    moving: walkAnim.move > 0.12 || Boolean(walkTarget),
    sprinting: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    jumpY: walkJump.y,
    jumpFlip: walkJump.flip,
  }),
  teleportLocal: (tx, tz, yaw) => {
    const ok = teleport(tx, tz, yaw);
    if (ok) {
      walkPitch = walkPitchTarget = -0.14;
      walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
      updateJumpDotsUI();
      resetWalkOrbit();
    }
    return ok;
  },
  onStateChange: (snap) => {
    if (multiplayerUI) multiplayerUI.render(snap);
  },
});
campus.add(multiplayerSys.group);
multiplayerUI = new PengxiMultiplayerUI({
  system: multiplayerSys,
  walkHudEl: $('#walkHud'),
  onOpen: (panelEl) => {
    closeAllWalkSidePanels(panelEl);
  },
  onStatusHint: (msg) => showWalkToast(msg, 2800),
});
  const tabs = $('#pkCatTabs'), listEl = $('#pkDexList');
  if (!tabs || !listEl) return;
  const collected = parkourSys ? parkourSys.state.collected : (() => {
    try { return JSON.parse(localStorage.getItem('pengxi_parkour_v1') || '{}').collected || {}; } catch (_) { return {}; }
  })();

  tabs.innerHTML = PARKOUR_CATEGORIES.map((c) => {
    const cnt = c.id === 'all'
      ? PARKOUR_ITEMS.filter((it) => Boolean(collected[it.id])).length
      : PARKOUR_ITEMS.filter((it) => it.cat === c.id && Boolean(collected[it.id])).length;
    const tot = c.id === 'all' ? PARKOUR_ITEMS.length : PARKOUR_ITEMS.filter((it) => it.cat === c.id).length;
    return `<button type="button" data-pcat="${c.id}" class="${parkourActiveCat === c.id ? 'active' : ''}">${esc(c.label)} ${cnt}/${tot}</button>`;
  }).join('');
  tabs.querySelectorAll('button[data-pcat]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      parkourActiveCat = b.dataset.pcat || 'all';
      renderParkourDex();
    });
  });

  const shown = parkourActiveCat === 'all' ? PARKOUR_ITEMS : PARKOUR_ITEMS.filter((it) => it.cat === parkourActiveCat);
  listEl.innerHTML = shown.map((it) => {
    const rec = collected[it.id];
    const got = Boolean(rec);
    return `<div class="pk-dex-card ${got ? 'got' : 'locked'}${highlightId === it.id ? ' flash' : ''}" data-item-id="${esc(it.id)}">
      <div class="pk-dex-head">
        <span class="pk-dex-title">${it.icon} ${esc(got ? it.name : '？？？ · 待发现')}</span>
        <span class="pk-dex-tag">${got ? `${esc(it.rarity)} ×${rec.count || 1}` : '未收集'}</span>
      </div>
      <p class="pk-dex-desc">${esc(got ? it.desc : `线索：${it.clue}`)}</p>
      ${got ? `<div class="pk-dex-meta">首次拾取于：${esc(rec.firstRoad || '德才广场中轴大道')}</div>` : ''}
    </div>`;
  }).join('');

  if (highlightId) {
    const card = listEl.querySelector(`[data-item-id="${highlightId}"]`);
    if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

async function ensureParkourReady() {
  if (parkourSys) return parkourSys;
  if (!parkourInitPromise) {
    parkourInitPromise = import('./js/parkour.js?v=45').then(({ PengxiParkourSystem }) => {
      const sys = new PengxiParkourSystem({
        isBlocked: isParkourBlocked,
        groundYAt: getWalkGroundY,
        isMuted: () => (typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false),
        onHudUpdate: (stats, pulse) => {
          syncParkourHud(stats, pulse);
          if ($('#walkParkourPanel') && !$('#walkParkourPanel').hidden) renderParkourDex();
          if (typeof syncSnackShopPanel === 'function') syncSnackShopPanel();
        },
        onCoinCollected: (ev) => {
          if (typeof triggerFirstCoinSnackTip === 'function') triggerFirstCoinSnackTip(ev);
        },
        onItemCollected: (ev) => {
          showParkourCollectPill(ev);
          if (ev.totalCollected >= ev.totalItems) {
            latestPostcardSeal = { title: '跑酷全图鉴', sub: '蓬中18件全集', gold: true };
            showWalkToast('🎉 集齐全部 18 件蓬中跑酷情怀图鉴！已解锁「蓬中跑酷全图鉴」明信片朱砂金章！', 5000);
          }
          if ($('#walkParkourPanel') && !$('#walkParkourPanel').hidden) renderParkourDex(ev.item.id);
        },
        onComboChange: (combo) => {
          const el = $('#parkourCombo');
          if (!el) return;
          if (combo >= 2 && walkOn) {
            el.textContent = `🔥 ${combo} 连击`;
            el.hidden = false;
          } else {
            el.hidden = true;
          }
        },
      });
      campus.add(sys.group);
      parkourSys = sys;
      syncParkourHud(sys.getHudStats(), false);
      if (walkOn) sys.setVisible(true, walkPos, walkYaw);
      return sys;
    }).catch((err) => {
      parkourInitPromise = null;
      throw err;
    });
  }
  return parkourInitPromise;
}

function toggleParkourPanel(forceOpen = null, highlightId = null) {
  const panel = $('#walkParkourPanel');
  if (!panel) return;
  const next = forceOpen !== null ? Boolean(forceOpen) : panel.hidden;
  setWalkMoreOpen(false);
  if (next) {
    closeAllWalkSidePanels(panel);
    if ($('#parkourCollectNotice')) $('#parkourCollectNotice').hidden = true;
    if ($('#parkourCombo')) $('#parkourCombo').hidden = true;
    panel.hidden = false;
    renderParkourDex(highlightId);
  } else {
    panel.hidden = true;
  }
}

if ($('#walkParkourBtn')) $('#walkParkourBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleParkourPanel(); });
if ($('#walkParkourClose')) $('#walkParkourClose').addEventListener('click', (e) => { e.stopPropagation(); toggleParkourPanel(false); });
if ($('#parkourCollectNotice')) $('#parkourCollectNotice').addEventListener('click', (e) => {
  e.stopPropagation();
  $('#parkourCollectNotice').hidden = true;
  parkourActiveCat = 'all';
  toggleParkourPanel(true, parkourLastNoticeItemId);
});
if ($('#pkFindNearBtn')) $('#pkFindNearBtn').addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!walkOn) setWalk(true, 'gate');
  const sys = await ensureParkourReady();
  const res = sys.findNearestSpecial(walkPos);
  if (res) {
    walkCurY = getWalkGroundY(res.x, res.z);
    walkPos.set(res.x, walkCurY, res.z);
    walkYaw = walkYawTarget = walkAvatarYaw = res.yaw;
    walkPitch = walkPitchTarget = -0.14;
    walkTarget = null; walkMarker.visible = false;
    toggleParkourPanel(false);
    showWalkToast(`🧭 已来到「${res.block.roadName}」奇趣块前，冲刺跳跃撞碎它！`);
  }
});
if ($('#pkCardBtn')) $('#pkCardBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  latestPostcardSeal = { title: '跑酷全图鉴', sub: '蓬中18件全集', gold: true };
  if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true);
});
if ($('#pkResetBtn')) $('#pkResetBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const btn = $('#pkResetBtn');
  if (!btn.classList.contains('confirm')) {
    btn.classList.add('confirm');
    btn.textContent = '再点确认清空';
    clearTimeout(parkourResetConfirmTimer);
    parkourResetConfirmTimer = setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = '重置进度'; }, 3200);
    return;
  }
  btn.classList.remove('confirm');
  btn.textContent = '重置进度';
  if (parkourSys) parkourSys.resetProgress();
  else {
    try { localStorage.removeItem('pengxi_parkour_v1'); } catch (_) {}
    syncParkourHud();

/* ---------- 蓬溪中学零费用轻量多人在线同屏（默认单机冷启 0 增量，点击 #walkOnlineBtn 后按需建连） ---------- */
let multiplayerUI = null;
const multiplayerSys = new PengxiMultiplayerSystem({
  campus,
  camera,
  roles: WALK_AVATARS,
  stageEl: $('#stage'),
  labelLayer: $('#peerLabelLayer'),
  groundYAt: getWalkGroundY,
  isPointBlocked: isParkourBlocked,
  getSeasonKey: getCurrentSeasonKey,
  getLocalState: () => ({
    walkOn,
    thirdPerson: walkThirdPerson,
    roleId: walkRoleId,
    x: walkPos.x,
    y: walkCurY,
    z: walkPos.z,
    avatarYaw: walkAvatarYaw,
    moving: walkAnim.move > 0.12 || Boolean(walkTarget),
    sprinting: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    jumpY: walkJump.y,
    jumpFlip: walkJump.flip,
  }),
  teleportLocal: (tx, tz, yaw) => {
    const ok = teleport(tx, tz, yaw);
    if (ok) {
      walkPitch = walkPitchTarget = -0.14;
      walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
      updateJumpDotsUI();
      resetWalkOrbit();
    }
    return ok;
  },
  onStateChange: (snap) => {
    if (multiplayerUI) multiplayerUI.render(snap);
  },
});
campus.add(multiplayerSys.group);
multiplayerUI = new PengxiMultiplayerUI({
  system: multiplayerSys,
  walkHudEl: $('#walkHud'),
  onOpen: (panelEl) => {
    closeAllWalkSidePanels(panelEl);
  },
  onStatusHint: (msg) => showWalkToast(msg, 2800),
});
  }
  renderParkourDex();
  showWalkToast('已清空本机跑酷金币与图鉴进度');
});
syncParkourHud();

/* ---------- 蓬溪中学零费用轻量多人在线同屏（默认单机冷启 0 增量，点击 #walkOnlineBtn 后按需建连） ---------- */
let multiplayerUI = null;
const multiplayerSys = new PengxiMultiplayerSystem({
  campus,
  camera,
  roles: WALK_AVATARS,
  stageEl: $('#stage'),
  labelLayer: $('#peerLabelLayer'),
  groundYAt: getWalkGroundY,
  isPointBlocked: isParkourBlocked,
  getSeasonKey: getCurrentSeasonKey,
  getLocalState: () => ({
    walkOn,
    thirdPerson: walkThirdPerson,
    roleId: walkRoleId,
    x: walkPos.x,
    y: walkCurY,
    z: walkPos.z,
    avatarYaw: walkAvatarYaw,
    moving: walkAnim.move > 0.12 || Boolean(walkTarget),
    sprinting: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    jumpY: walkJump.y,
    jumpFlip: walkJump.flip,
  }),
  teleportLocal: (tx, tz, yaw) => {
    const ok = teleport(tx, tz, yaw);
    if (ok) {
      walkPitch = walkPitchTarget = -0.14;
      walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
      updateJumpDotsUI();
      resetWalkOrbit();
    }
    return ok;
  },
  onStateChange: (snap) => {
    if (multiplayerUI) multiplayerUI.render(snap);
  },
});
campus.add(multiplayerSys.group);
multiplayerUI = new PengxiMultiplayerUI({
  system: multiplayerSys,
  walkHudEl: $('#walkHud'),
  onOpen: (panelEl) => {
    closeAllWalkSidePanels(panelEl);
  },
  onStatusHint: (msg) => showWalkToast(msg, 2800),
});

/* ---------- 学苑路智能红绿灯过街系统 + 街对面「零食有鸣」旗舰店完整购物闭环 ---------- */
let snackCoinTipShown = false;
let snackCoinTipTimer = null;
let snackPanelTab = 'browse'; // 'browse' | 'cart' | 'checkout' | 'bag'
let snackZoneFilter = 'all';
let snackBagChoice = 'store_bag'; // 'store_bag' | 'own_bag'
let snackCtxKey = '';
let snackCtxTick = 0;

function readParkourCoinsNow() {
  if (parkourSys) return Math.max(0, Number(parkourSys.state.coins) || 0);
  return readParkourSavedSummary().coins;
}
function addParkourCoinsNow(delta) {
  const n = Math.max(0, Math.floor(Number(delta) || 0));
  if (!n) return readParkourCoinsNow();
  if (parkourSys) return parkourSys.addCoins(n);
  try {
    const raw = JSON.parse(localStorage.getItem('pengxi_parkour_v1') || '{}');
    raw.coins = Math.max(0, Number(raw.coins) || 0) + n;
    if (!raw.collected) raw.collected = {};
    localStorage.setItem('pengxi_parkour_v1', JSON.stringify(raw));
  } catch (_) {}
  syncParkourHud(null, true);
  return readParkourCoinsNow();
}
function spendParkourCoinsNow(amount) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!n) return false;
  if (parkourSys) return parkourSys.spendCoins(n);
  const cur = readParkourCoinsNow();
  if (cur < n) return false;
  try {
    const raw = JSON.parse(localStorage.getItem('pengxi_parkour_v1') || '{}');
    raw.coins = Math.max(0, cur - n);
    if (!raw.collected) raw.collected = {};
    localStorage.setItem('pengxi_parkour_v1', JSON.stringify(raw));
  } catch (_) { return false; }
  syncParkourHud(null, true);
  return true;
}

const snackShop = new PengxiSnackShopSystem({
  campus,
  walkAvatar,
  isMuted: () => (typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false),
  getCoins: readParkourCoinsNow,
  spendCoins: spendParkourCoinsNow,
  addCoins: addParkourCoinsNow,
  onStateChange: () => {
    syncSnackShopPanel();
    snackCtxKey = '';
  },
  onToast: (msg, ms) => showWalkToast(msg, ms || 3000),
});

function triggerFirstCoinSnackTip() {
  if (snackCoinTipShown || !walkOn) return;
  snackCoinTipShown = true;
  const pill = $('#snackCoinTipPill');
  if (!pill) return;
  pill.hidden = false;
  clearTimeout(snackCoinTipTimer);
  snackCoinTipTimer = setTimeout(() => { pill.hidden = true; }, 11000);
}
if ($('#snackCoinTipPill')) {
  $('#snackCoinTipPill').addEventListener('click', (e) => {
    e.stopPropagation();
    $('#snackCoinTipPill').hidden = true;
    clearTimeout(snackCoinTipTimer);
    setActiveNav({ name: '街对面 · 零食有鸣旗舰店', x: 193.4, z: -48.0 });
    showWalkToast('🧭 已开启金线导航！沿正门斜坡过斑马线（等绿灯）就到「零食有鸣」啦！', 3800);
  });
}

function openSnackPanel(tab = null, zoneId = null) {
  const panel = $('#walkSnackPanel');
  if (!panel) return;
  if (tab) snackPanelTab = tab;
  if (zoneId) snackZoneFilter = zoneId;
  setWalkMoreOpen(false);
  closeAllWalkSidePanels(panel);
  panel.hidden = false;
  syncSnackShopPanel();
}
function closeSnackPanel() {
  const panel = $('#walkSnackPanel');
  if (panel) panel.hidden = true;
}
if ($('#walkSnackClose')) $('#walkSnackClose').addEventListener('click', (e) => { e.stopPropagation(); closeSnackPanel(); });
if ($('#snClaimWelcomeBtn')) $('#snClaimWelcomeBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  snackShop.claimWelcomeBonus();
});
document.querySelectorAll('#walkSnackPanel .sn-mode-tabs button').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    snackPanelTab = btn.dataset.sntab || 'browse';
    syncSnackShopPanel();
  });
});
document.querySelectorAll('#snCarrierStrip button').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    snackShop.setCarrierMode(btn.dataset.carrier || 'none');
  });
});

function syncSnackShopPanel() {
  const bal = readParkourCoinsNow();
  const cart = snackShop.getCartSummary();
  const ownedTotal = snackShop.getOwnedTotalCount();
  if ($('#snBalCoins')) $('#snBalCoins').textContent = String(bal);
  if ($('#snCartBadge')) $('#snCartBadge').textContent = String(cart.totalQty);
  if ($('#snBagBadge')) $('#snBagBadge').textContent = String(ownedTotal);
  if ($('#snWelcomeBanner')) $('#snWelcomeBanner').hidden = Boolean(snackShop.persisted.welcomeClaimed);

  document.querySelectorAll('#walkSnackPanel .sn-mode-tabs button').forEach((b) => {
    b.classList.toggle('active', b.dataset.sntab === snackPanelTab);
  });
  document.querySelectorAll('#snCarrierStrip button').forEach((b) => {
    b.classList.toggle('active', b.dataset.carrier === snackShop.carrierMode);
  });
  const zWrap = $('#snZoneTabs');
  const body = $('#snPanelBody');
  const panel = $('#walkSnackPanel');
  if (!body || !panel || panel.hidden) return;

  if (zWrap) {
    if (snackPanelTab === 'browse') {
      zWrap.hidden = false;
      const allZones = [{ id: 'all', short: '全部货架', icon: '✨' }, ...SNACK_ZONES];
      zWrap.innerHTML = allZones.map((z) => (
        `<button type="button" data-snzone="${z.id}" class="${snackZoneFilter === z.id ? 'active' : ''}">${z.icon} ${esc(z.short)}</button>`
      )).join('');
      zWrap.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          snackZoneFilter = b.dataset.snzone || 'all';
          syncSnackShopPanel();
        });
      });
    } else {
      zWrap.hidden = true;
    }
  }

  const renderThumbStyle = (it) => {
    const tile = typeof it.tile === 'number' ? it.tile : 0;
    const col = tile % 6;
    const row = Math.floor(tile / 6);
    return `background-position:${(col * 20).toFixed(1)}% ${(row * 20).toFixed(1)}%;background-color:${it.colorHex}`;
  };

  if (snackPanelTab === 'browse') {
    const activeZone = snackZoneFilter === 'all' ? null : SNACK_ZONE_MAP.get(snackZoneFilter);
    const rIdx = activeZone ? (activeZone.renderIdx || 0) : 0;
    const rCol = rIdx % 2;
    const rRow = Math.floor(rIdx / 2);
    const bannerTitle = activeZone ? `${activeZone.icon} ${activeZone.name}` : '🏬 748㎡ 大型零食有鸣 · 白板货架 10 大分区';
    const bannerSub = activeZone ? activeZone.tagline : '含潮玩玩具盲盒区、口香糖专区、散称亚克力称重岛与 15 米冰饮大冷柜';
    const bannerHtml = `<div class="sn-zone-banner" style="background-position:${rCol * 100}% ${rRow * 100}%">
      <div class="sn-zone-banner-cap"><strong>${esc(bannerTitle)}</strong><span>${esc(bannerSub)}</span></div>
    </div>`;
    const list = snackZoneFilter === 'all' ? SNACK_ITEMS : SNACK_ITEMS.filter((it) => it.zoneId === snackZoneFilter);
    body.innerHTML = bannerHtml + list.map((it) => {
      const inCart = snackShop.cartItems.get(it.id) || 0;
      return `<div class="sn-item-card">
        <div class="sn-item-thumb" style="${renderThumbStyle(it)}" title="${esc(it.name)}"></div>
        <div class="sn-item-info">
          <div class="sn-item-name"><span>${esc(it.name)}</span><span class="sn-item-price">🪙 ${it.price}</span></div>
          <div class="sn-item-desc">${esc(it.desc)}</div>
        </div>
        <div class="sn-item-btns">
          <button type="button" class="sn-btn-add" data-snadd="${it.id}">${inCart > 0 ? `+ 放车里(${inCart})` : '+ 放购物车'}</button>
          <button type="button" class="sn-btn-buy" data-snbuy="${it.id}">⚡ 直接拿走</button>
        </div>
      </div>`;
    }).join('');
    body.querySelectorAll('[data-snadd]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        snackShop.addToCart(b.dataset.snadd, 1);
      });
    });
    body.querySelectorAll('[data-snbuy]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const res = snackShop.buyItemNow(b.dataset.snbuy, snackBagChoice);
        if (!res.ok && res.reason === 'insufficient_coins') {
          showWalkToast(`🪙 金币不够啦（需 ${res.need}，当前 ${res.balance}）！可点上方领体验币，或过街回校跑酷吃金币！`, 3600);
        }
      });
    });
  } else if (snackPanelTab === 'cart') {
    if (!cart.lines.length) {
      body.innerHTML = '<div class="sn-empty-note">🛒 购物车还是空的～<br>去逛逛白板货架、玩具盲盒区、口香糖区和 15 米冰饮冷柜，把喜欢的放进车里吧！</div>';
    } else {
      body.innerHTML = cart.lines.map(({ item, qty, subtotal }) => (
        `<div class="sn-item-card">
          <div class="sn-item-thumb" style="${renderThumbStyle(item)}" title="${esc(item.name)}"></div>
          <div class="sn-item-info">
            <div class="sn-item-name"><span>${esc(item.name)}</span><span class="sn-item-price">🪙 ${subtotal}</span></div>
            <div class="sn-item-desc">单价 ${item.price} 金币 × ${qty} 件</div>
          </div>
          <div class="sn-qty-row">
            <button type="button" class="sn-qty-btn" data-sndec="${item.id}">-</button>
            <span>${qty}</span>
            <button type="button" class="sn-qty-btn" data-sninc="${item.id}">+</button>
          </div>
        </div>`
      )).join('') + `<button type="button" class="sn-pay-btn" id="snGoCheckoutBtn">💳 去收银台结账（共 ${cart.totalQty} 件 · 🪙 ${cart.totalCoins}）</button>`;
      body.querySelectorAll('[data-sndec]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); snackShop.addToCart(b.dataset.sndec, -1); }));
      body.querySelectorAll('[data-sninc]').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); snackShop.addToCart(b.dataset.sninc, 1); }));
      const goBtn = body.querySelector('#snGoCheckoutBtn');
      if (goBtn) goBtn.addEventListener('click', (ev) => { ev.stopPropagation(); snackPanelTab = 'checkout'; syncSnackShopPanel(); });
    }
  } else if (snackPanelTab === 'checkout') {
    if (!cart.lines.length) {
      body.innerHTML = '<div class="sn-empty-note">💁‍♀️ 服务员：欢迎光临零食有鸣！<br>先挑选零食放进购物车，再到收银台我帮你扫码算账装袋哦～</div>';
    } else {
      const canAfford = bal >= cart.totalCoins;
      const rows = cart.lines.map(({ item, qty, subtotal }) => (
        `<div class="sn-receipt-row"><span>${item.icon} ${esc(item.name)} × ${qty}</span><span>🪙 ${subtotal}</span></div>`
      )).join('');
      body.innerHTML = `
        <div class="sn-receipt-box">
          <div style="font-weight:800;margin-bottom:5px;color:#9A1B14">🧾 零食有鸣收银小票（服务员扫码核算）</div>
          ${rows}
          <div class="sn-receipt-total"><span>合计 ${cart.totalQty} 件</span><span>🪙 ${cart.totalCoins} 金币</span></div>
          <div style="margin-top:5px;font-size:11px;color:${canAfford ? '#166534' : '#B91C1C'}">
            当前跑酷金币：<b>${bal}</b> 枚${canAfford ? ` · 结账后剩余 <b>${bal - cart.totalCoins}</b> 枚` : ` · 还差 <b>${cart.totalCoins - bal}</b> 枚（可回校跑酷吃币或减选几件）`}
          </div>
          <div style="margin-top:8px;font-size:11.5px;font-weight:700;color:#4A3724">选择装袋方式：</div>
          <div class="sn-bag-choices">
            <button type="button" class="sn-bag-opt ${snackBagChoice === 'store_bag' ? 'active' : ''}" data-bagopt="store_bag">🛍️ 店员给「零食有鸣」大黄袋装好</button>
            <button type="button" class="sn-bag-opt ${snackBagChoice === 'own_bag' ? 'active' : ''}" data-bagopt="own_bag">🎒 从身上掏出自己的环保袋装进去</button>
          </div>
          <button type="button" class="sn-pay-btn" id="snConfirmPayBtn" ${canAfford ? '' : 'disabled'}>
            ${canAfford ? `✅ 确认支付 🪙 ${cart.totalCoins} 金币并装袋` : '🪙 金币不足 · 先去校内跑酷赚金币'}
          </button>
        </div>`;
      body.querySelectorAll('[data-bagopt]').forEach((b) => {
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          snackBagChoice = b.dataset.bagopt === 'own_bag' ? 'own_bag' : 'store_bag';
          syncSnackShopPanel();
        });
      });
      const payBtn = body.querySelector('#snConfirmPayBtn');
      if (payBtn) {
        payBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const res = snackShop.checkoutCart(snackBagChoice);
          if (res.ok) {
            snackPanelTab = 'bag';
            syncSnackShopPanel();
          }
        });
      }
    }
  } else if (snackPanelTab === 'bag') {
    const entries = Object.entries(snackShop.persisted.owned).filter(([, cnt]) => cnt > 0);
    if (!entries.length) {
      body.innerHTML = '<div class="sn-empty-note">🎒 你的零食袋空空的～<br>快去挑几包魔芋爽、大薯片或冰气泡水结账装袋吧！</div>';
    } else {
      const bagLabel = snackShop.persisted.bagType === 'own_bag' ? '🎒 自带随身环保袋' : '🛍️ 零食有鸣大黄手提袋';
      body.innerHTML = `<div style="font-size:11.5px;font-weight:700;color:#7C2D12;padding:2px 4px">${bagLabel} · 共 ${ownedTotal} 件（累计消费 ${snackShop.persisted.totalSpent} 金币）</div>` +
        entries.map(([id, cnt]) => {
          const it = SNACK_ITEM_MAP.get(id);
          if (!it) return '';
          return `<div class="sn-item-card">
            <div class="sn-item-thumb" style="${renderThumbStyle(it)}" title="${esc(it.name)}"></div>
            <div class="sn-item-info">
              <div class="sn-item-name"><span>${esc(it.name)}</span><span class="sn-item-price">× ${cnt}</span></div>
              <div class="sn-item-desc">${esc(it.desc)}</div>
            </div>
            <button type="button" class="sn-btn-add" data-sneat="${it.id}">${it.zoneId === 'wall_toys' ? '🎁 拆开玩' : '😋 吃一口'}</button>
          </div>`;
        }).join('');
      body.querySelectorAll('[data-sneat]').forEach((b) => {
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          snackShop.eatOwnedSnack(b.dataset.sneat);
        });
      });
    }
  }
}

function handleSnackPickTag(tag) {
  if (!tag) return false;
  if (tag === 'crosswalk_btn') {
    snackShop.requestCrosswalkGreen();
    return true;
  }
  if (tag === 'store_door') {
    snackShop.toggleDoor();
    return true;
  }
  if (tag === 'cart_bay') {
    snackShop.setCarrierMode(snackShop.carrierMode === 'cart' ? 'basket' : 'cart');
    openSnackPanel('browse');
    return true;
  }
  if (tag === 'checkout') {
    openSnackPanel('checkout');
    return true;
  }
  if (tag.startsWith('shelf:')) {
    const zid = tag.slice(6);
    openSnackPanel('browse', zid);
    return true;
  }
  return false;
}

function updateSnackActionBar() {
  const bar = $('#snackActionBar');
  if (!bar) return;
  if (!walkOn || $('#stage')?.classList.contains('hud-clean')) {
    if (!bar.hidden) bar.hidden = true;
    return;
  }
  const ctx = snackShop.getNearbyContext(walkPos);
  const cart = snackShop.getCartSummary();
  const owned = snackShop.getOwnedTotalCount();
  const btns = [];

  if (ctx.nearCrosswalkWait || ctx.onCrosswalk) {
    const tr = ctx.traffic;
    if (tr.pedColor === 'green') {
      btns.push({ act: 'crosswalk', cls: 'traffic-go', txt: `🟢 行人绿灯 ${tr.remainSec}s · 车已停请过街` });
    } else {
      btns.push({ act: 'crosswalk', cls: 'traffic-wait', txt: `🚦 红灯 ${tr.remainSec}s · 按按钮过街` });
    }
  }
  if (ctx.nearDoor) {
    btns.push({
      act: 'door',
      cls: 'primary',
      txt: snackShop.door.open ? '🚪 关上玻璃门 (E)' : '🚪 点击开门 · 进零食有鸣 (E)',
    });
  }
  if (ctx.inside) {
    if (!snackShop.persisted.welcomeClaimed) {
      btns.push({ act: 'welcome', cls: 'primary', txt: `🎉 领开业福利 +${WELCOME_BONUS_COINS} 金币` });
    }
    if (ctx.nearCartBay || snackShop.carrierMode === 'none') {
      btns.push({
        act: 'cart_toggle',
        cls: '',
        txt: snackShop.carrierMode === 'cart' ? '🧺 改提购物篮' : '🛒 推购物车',
      });
    }
    if (ctx.nearZone) {
      btns.push({ act: `shelf:${ctx.nearZone.id}`, cls: 'primary', txt: `${ctx.nearZone.icon} 选${ctx.nearZone.short} (E)` });
    } else {
      btns.push({ act: 'browse', cls: '', txt: '🛍 逛全部零食' });
    }
    if (ctx.nearCheckout || cart.totalQty > 0) {
      btns.push({ act: 'checkout', cls: ctx.nearCheckout ? 'primary' : '', txt: `💳 收银台结账(${cart.totalQty}件·🪙${cart.totalCoins})` });
    }
  }
  if (owned > 0 && (ctx.inside || ctx.nearDoor || ctx.nearCrosswalkWait)) {
    btns.push({ act: 'bag', cls: '', txt: `🎒 零食袋(${owned})` });
  }

  const key = btns.map((b) => `${b.act}:${b.txt}`).join('|');
  if (key === snackCtxKey) return;
  snackCtxKey = key;
  if (!btns.length) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }
  bar.hidden = false;
  bar.innerHTML = btns.map((b) => `<button type="button" class="sn-ctx-btn ${b.cls}" data-snact="${esc(b.act)}">${esc(b.txt)}</button>`).join('');
  bar.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const act = btn.dataset.snact || '';
      if (act === 'crosswalk') snackShop.requestCrosswalkGreen();
      else if (act === 'door') snackShop.toggleDoor();
      else if (act === 'welcome') snackShop.claimWelcomeBonus();
      else if (act === 'cart_toggle') snackShop.setCarrierMode(snackShop.carrierMode === 'cart' ? 'basket' : 'cart');
      else if (act === 'browse') openSnackPanel('browse', 'all');
      else if (act === 'checkout') openSnackPanel('checkout');
      else if (act === 'bag') openSnackPanel('bag');
      else if (act.startsWith('shelf:')) openSnackPanel('browse', act.slice(6));
    });
  });
}

/* ---------- 街对面双层「蓬溪综合医院 · 神奇宝贝治疗中心」+ 操场五大传说精灵球 + v43 路上受伤小精灵救助打针输液闭环 ---------- */
let hospitalPanelTab = 'rescue'; // 'rescue' | 'pokemon' | 'student' | 'floors'
let hospitalCtxKey = '';
const _carryWorldV = new THREE.Vector3();
const _carryLocalV = new THREE.Vector3();
const _carryInvM = new THREE.Matrix4();

legendaryBalls = new PlaygroundPokeballsSystem({
  campus,
  camera,
  canvas,
  badgeLayerEl: $('#pokeballBadgesLayer'),
  getGroundY: (x, z) => getWalkGroundY(x, z, GROUND_Y),
  isMuted: () => (typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false),
  onToast: (msg, ms) => showWalkToast(msg, ms || 3400),
  onStateChange: () => {
    hospitalCtxKey = '';
    syncHospitalPanel();
  },
});

hospitalSys = new PengxiHospitalSystem({
  campus,
  isMobile: IS_MOBILE,
  isMuted: () => (typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false),
  onToast: (msg, ms) => showWalkToast(msg, ms || 3400),
  onStateChange: () => {
    hospitalCtxKey = '';
    syncHospitalPanel();
  },
  getPokemonList: () => (legendaryBalls ? legendaryBalls.getPokemonStatusList() : []),
  onHealPokemonAll: () => {
    if (legendaryBalls) legendaryBalls.healAllPokemon();
  },
});

rescueSys = new HospitalRescueSystem({
  campus,
  hospitalSys,
  getGroundY: (x, z, refY) => getWalkGroundY(x, z, typeof refY === 'number' ? refY : GROUND_Y),
  isPointBlocked: (x, z, pad = 0.50) => isWalkBlocked(x, z, pad),
  resolveWalkPos: (ox, oz, nx, nz) => resolveWalkPos(ox, oz, nx, nz),
  getCarryAnchorPos: () => {
    const anchor = walkAvatarActiveEntry?.parts?.carryAnchor;
    if (!anchor || !walkAvatar.visible) return null;
    anchor.getWorldPosition(_carryWorldV);
    _carryInvM.copy(campus.matrixWorld).invert();
    _carryLocalV.copy(_carryWorldV).applyMatrix4(_carryInvM);
    _carryLocalV.y -= 0.16;
    return _carryLocalV;
  },
  isMuted: () => (typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false),
  onToast: (msg, ms) => showWalkToast(msg, ms || 3400),
  onStateChange: () => {
    hospitalCtxKey = '';
    syncHospitalPanel();
    updateHospitalAndBallActionBar();
  },
  onOpenRescuePanel: () => openHospitalPanel('rescue'),
  onOpenPostcard: () => { if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true); },
});

function teleportHospitalFloor(targetFloor) {
  if (!hospitalSys) return null;
  const dest = hospitalSys.getElevatorDestination(targetFloor);
  walkPos.set(dest.x, dest.y, dest.z);
  walkCurY = dest.y;
  walkTarget = null;
  walkMarker.visible = false;
  walkJump.y = 0; walkJump.vy = 0;
  hospitalCtxKey = '';
  syncHospitalPanel();
  return dest;
}

function openHospitalPanel(tab = null) {
  const panel = $('#walkHospitalPanel');
  if (!panel) return;
  if (tab) hospitalPanelTab = tab;
  setWalkMoreOpen(false);
  closeAllWalkSidePanels(panel);
  panel.hidden = false;
  syncHospitalPanel();
}
function closeHospitalPanel() {
  const panel = $('#walkHospitalPanel');
  if (panel) panel.hidden = true;
}
if ($('#walkHospitalClose')) $('#walkHospitalClose').addEventListener('click', (e) => { e.stopPropagation(); closeHospitalPanel(); });
document.querySelectorAll('#walkHospitalPanel .hosp-mode-tabs button').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    hospitalPanelTab = btn.dataset.hosptab || 'pokemon';
    syncHospitalPanel();
  });
});

function syncHospitalPanel() {
  const panel = $('#walkHospitalPanel');
  const body = $('#hospPanelBody');
  if (!panel || !body) return;
  const floor = hospitalSys ? hospitalSys.getFloorIndex(walkPos.x, walkPos.z, walkCurY) : 0;
  const badge = $('#hospFloorBadge');
  if (badge) badge.textContent = floor === 2 ? '2F 住院病房' : (floor === 1 ? '1F 综合大堂' : '院外广场');
  document.querySelectorAll('#walkHospitalPanel .hosp-mode-tabs button').forEach((b) => {
    b.classList.toggle('active', b.dataset.hosptab === hospitalPanelTab);
  });
  if (panel.hidden) return;

  if (hospitalPanelTab === 'rescue') {
    const onBed = rescueSys ? rescueSys.getBedCritter() : null;
    const carried = rescueSys ? rescueSys.getCarriedCritter() : null;
    const comp = rescueSys ? rescueSys.getPlayingCompanion() : null;
    const roadList = rescueSys ? rescueSys.getRoadInjuredList() : [];
    const recCount = rescueSys ? (rescueSys.persisted.recoveredCount || 0) : 0;
    const recHist = rescueSys ? (rescueSys.persisted.recoveredHistory || []) : [];

    let mainBlock = '';
    if (onBed) {
      const st = onBed.state;
      const pctDrip = Math.round((onBed.dripProgress || 0) * 100);
      const pctInj = Math.round((onBed.injectProgress || 0) * 100);
      const stLabel = st === 'on_bed' ? '待打消炎针'
        : (st === 'injecting' ? `打针中 ${pctInj}%`
        : (st === 'injected' ? '已打针 · 待输液'
        : (st === 'dripping' ? `正在输液 ${pctDrip}%`
        : '✅ 完全康复')));
      const stCls = st === 'recovered' ? 'is-ok' : (st === 'dripping' ? 'is-drip' : ((st === 'injecting' || st === 'injected') ? 'is-warn' : ''));
      const hpCol = onBed.hp >= 100 ? '#16A34A' : (onBed.hp >= 55 ? '#0EA5E9' : '#DC2626');
      const displayName = st === 'recovered' ? onBed.species.healthyName : onBed.species.injuredName;
      const injDone = (st === 'injected' || st === 'dripping' || st === 'recovered');
      const dripDone = (st === 'recovered');
      const dripLocked = (st === 'on_bed' || st === 'injecting');
      const playLocked = (st !== 'recovered');

      mainBlock = `
        <div class="rescue-step-card">
          <div class="hosp-card-row">
            <strong>🛏 ${onBed.bedIdx + 1} 号护理床 · ${esc(displayName)}</strong>
            <span class="rescue-step-badge ${stCls}">${esc(stLabel)}</span>
          </div>
          <div class="hosp-card-row" style="font-size:11.5px">
            <span>当前恢复体力：<b style="color:${hpCol}">${onBed.hp}%</b></span>
            <span>${st === 'recovered' ? '绷带已解除 · 活力满格' : '绷带包扎护理中'}</span>
          </div>
          <div class="hosp-hp-track"><div class="hosp-hp-fill" style="width:${onBed.hp}%;background:${hpCol}"></div></div>

          <button type="button" id="rescueInjectBtn" class="rescue-step-btn ${injDone ? 'is-done' : ''}" data-locked="${st !== 'on_bed' ? '1' : '0'}">
            ${injDone ? '✓ 步骤一：已打消炎针（体力升至 55%）' : (st === 'injecting' ? `💉 正在轻推消炎针… ${pctInj}%` : '💉 步骤一：打消炎针（必先完成）')}
          </button>

          <button type="button" id="rescueDripBtn" class="rescue-step-btn step-drip ${dripDone ? 'is-done' : (dripLocked ? 'is-locked' : '')}" data-locked="${st !== 'injected' ? '1' : '0'}">
            ${dripDone ? '✓ 步骤二：输液已完成 100%' : (st === 'dripping' ? `💧 正在输液中 ${pctDrip}%，输完才能出院游玩` : (dripLocked ? '🔒 步骤二：挂上输液瓶（需先打消炎针）' : '💧 步骤二：挂上输液瓶（输至 100% 康复）'))}
          </button>
          ${st === 'dripping' ? `<div class="hosp-hp-track"><div class="hosp-hp-fill" style="width:${pctDrip}%;background:#0EA5E9"></div></div><div class="rescue-progress-note">💧 吊瓶药液持续滴落中：${pctDrip}% · 请耐心等待输液完成</div>` : ''}

          <button type="button" id="rescuePlayBtn" class="rescue-step-btn step-play ${playLocked ? 'is-locked' : ''}" data-locked="${playLocked ? '1' : '0'}" ${playLocked ? 'aria-disabled="true"' : ''}>
            ${playLocked ? (st === 'dripping' ? `🔒 正在输液中 ${pctDrip}%，输完才能出院游玩` : '🔒 ✨ 点开继续去游玩（需完全康复解锁）') : '✨ 点开继续去游玩（已 100% 完全康复！）'}
          </button>
        </div>`;
    } else if (carried) {
      const inHosp1F = hospitalSys && hospitalSys.isInsideBuilding(walkPos.x, walkPos.z) && walkCurY < 3.6;
      mainBlock = `
        <div class="rescue-step-card">
          <div class="hosp-card-row">
            <strong>🤲 正怀抱着：${esc(carried.species.injuredName)}</strong>
            <span class="rescue-step-badge">护送送医中</span>
          </div>
          <div class="hosp-treat-desc">${esc(carried.species.injuryDesc)}。请把它放上 1F 护理床，按顺序完成「先打针 → 再输液至 100%」才能康复游玩！</div>
          <button type="button" id="rescuePlaceBedBtn" class="rescue-step-btn step-drip">${inHosp1F ? '🛏 放上护理床治疗' : '⚡ 带它走进 1F 护理床并放上病床'}</button>
        </div>`;
    } else {
      const roadHtml = roadList.length
        ? roadList.map((rc) => `
          <div class="hosp-treat-card">
            <div class="hosp-card-row">
              <strong>🩹 ${esc(rc.species.injuredName)}</strong>
              <span style="font-size:11px;opacity:0.78">📍 ${esc(rc.spotName)}</span>
            </div>
            <div class="hosp-treat-desc">${esc(rc.species.injuryDesc)}</div>
            <button type="button" class="hosp-btn-soft" data-rescue-nav="${rc.uid}">🧭 金线导航去找它</button>
          </div>`).join('')
        : `<div class="hosp-treat-card"><div class="hosp-treat-desc">当前校园路上都很平安，点击下方巡查按钮可随时发现新的待救助小家伙～</div></div>`;
      mainBlock = roadHtml;
    }

    const compBlock = comp
      ? `<div class="rescue-step-card">
          <div class="hosp-card-row">
            <strong>✨ 正在伴游：${esc(comp.species.healthyName)}</strong>
            <span class="rescue-step-badge is-ok">活力 100%</span>
          </div>
          <div class="hosp-btn-row">
            <button type="button" class="hosp-btn-soft" id="rescueCompPhotoBtn">📸 一起拍明信片</button>
            <button type="button" class="hosp-btn-soft" id="rescueCompFreeBtn">🌿 让它自由玩耍</button>
          </div>
        </div>`
      : '';

    const histHtml = recHist.length
      ? `<div class="hosp-treat-card">
          <div class="hosp-card-row"><strong>🏅 已康复小家伙（点击可再邀伴游）</strong><span>${recHist.length} 种</span></div>
          <div class="hosp-btn-row">
            ${recHist.map((sid) => {
              const sp = RESCUE_SPECIES.find((s) => s.id === sid);
              return sp ? `<button type="button" class="hosp-btn-soft" data-rescue-summon="${esc(sid)}">✨ ${esc(sp.healthyName)}</button>` : '';
            }).join('')}
          </div>
        </div>`
      : '';

    body.innerHTML = `
      <div class="hosp-hero-card">
        <strong>❤️ 1F 宠物急救打针输液专区（累计康复 ${recCount} 只）</strong>
        发现路上受伤小家伙 → 抱进医院放上护理床 → <b>先打消炎针 → 再挂水输液至 100%</b>，完全康复后就能点开一起逛蓬溪中学啦！
      </div>
      ${mainBlock}
      ${compBlock}
      ${histHtml}
      <button type="button" class="hosp-btn-soft" id="rescuePatrolBtn">📡 巡查路上是否有受伤小家伙</button>`;

    const injBtn = body.querySelector('#rescueInjectBtn');
    if (injBtn) injBtn.addEventListener('click', (ev) => { ev.stopPropagation(); rescueSys?.startInjection(); });
    const dripBtn = body.querySelector('#rescueDripBtn');
    if (dripBtn) dripBtn.addEventListener('click', (ev) => { ev.stopPropagation(); rescueSys?.startIvDrip(); });
    const playBtn = body.querySelector('#rescuePlayBtn');
    if (playBtn) playBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const res = rescueSys?.startPlayingWithRecovered(null, walkPos);
      if (res && res.ok) closeHospitalPanel();
    });
    const placeBtn = body.querySelector('#rescuePlaceBedBtn');
    if (placeBtn) placeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (hospitalSys && !hospitalSys.door.open) hospitalSys.toggleDoor(true);
      if (!hospitalSys?.isInsideBuilding(walkPos.x, walkPos.z) || walkCurY >= 3.6) {
        walkCurY = HOSPITAL_BOUNDS.floor1Y;
        walkPos.set(209.2, walkCurY, -14.4);
        walkYaw = walkYawTarget = walkAvatarYaw = Math.PI;
        walkTarget = null; walkMarker.visible = false;
      }
      rescueSys?.placeCarriedOnBed();
    });
    const patrolBtn = body.querySelector('#rescuePatrolBtn');
    if (patrolBtn) patrolBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const found = rescueSys?.patrolRoadInjured();
      if (found) {
        setActiveNav({ name: `${found.species.injuredName}（${found.spotName}）`, x: found.x, z: found.z });
      }
    });
    const photoBtn = body.querySelector('#rescueCompPhotoBtn');
    if (photoBtn) photoBtn.addEventListener('click', (ev) => { ev.stopPropagation(); closeHospitalPanel(); if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true); });
    const freeBtn = body.querySelector('#rescueCompFreeBtn');
    if (freeBtn) freeBtn.addEventListener('click', (ev) => { ev.stopPropagation(); rescueSys?.releasePlayingCompanion(); });
    body.querySelectorAll('[data-rescue-nav]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const uid = Number(b.dataset.rescueNav);
        const target = rescueSys?.getRoadInjuredList().find((c) => c.uid === uid);
        if (target) {
          setActiveNav({ name: `${target.species.injuredName}（${target.spotName}）`, x: target.x, z: target.z });
          closeHospitalPanel();
          showWalkToast(`🧭 已开启金线导航！快去「${target.spotName}」抱起${target.species.injuredName}送医吧～`, 3600);
        }
      });
    });
    body.querySelectorAll('[data-rescue-summon]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        rescueSys?.summonRecoveredHistory(b.dataset.rescueSummon, walkPos);
        closeHospitalPanel();
      });
    });
  } else if (hospitalPanelTab === 'pokemon') {
    const mons = legendaryBalls ? legendaryBalls.getPokemonStatusList() : [];
    const anyInjured = mons.some((m) => m.hp < 100);
    const cards = mons.map((m) => {
      const col = m.hp >= 75 ? '#16A34A' : (m.hp >= 45 ? '#D97706' : '#DC2626');
      return `<div class="hosp-poke-card">
        <div class="hosp-card-row">
          <strong>${esc(m.ballBadge)} · ${esc(m.pokemonName)}</strong>
          <span style="font-weight:800;color:${col}">HP ${m.hp}% ${m.released ? '· 操场已释放' : '· 球内休养'}</span>
        </div>
        <div class="hosp-hp-track"><div class="hosp-hp-fill" style="width:${m.hp}%;background:${col}"></div></div>
      </div>`;
    }).join('');
    body.innerHTML = `
      <div class="hosp-hero-card">
        <strong>👩‍⚕️ 1F 乔伊护士 & 粉圆吉利蛋助手</strong>
        欢迎来到蓬溪综合医院 1F 神奇宝贝治疗中心！把受伤或疲惫的神奇宝贝精灵球放进 6 槽位全息恢复机，几秒钟就能全部元气满满！
      </div>
      ${cards}
      <button type="button" class="hosp-btn-main" id="hospHealAllPokeBtn">💖 放入恢复机 · 治疗全部神奇宝贝${anyInjured ? '（满血复活）' : '（做个元气护理）'}</button>
      <div class="hosp-btn-row">
        <button type="button" class="hosp-btn-soft" id="hospSimFatigueBtn">⚡ 模拟战斗轻伤</button>
        <button type="button" class="hosp-btn-soft" id="hospGoBallsBtn">🔮 去操场精灵球</button>
      </div>`;
    const healBtn = body.querySelector('#hospHealAllPokeBtn');
    if (healBtn) healBtn.addEventListener('click', (ev) => { ev.stopPropagation(); hospitalSys.triggerPokemonHeal(); });
    const simBtn = body.querySelector('#hospSimFatigueBtn');
    if (simBtn) simBtn.addEventListener('click', (ev) => { ev.stopPropagation(); legendaryBalls.simulateBattleFatigue(); showWalkToast('⚡ 五只传说神兽刚结束激烈演武略显疲惫，快点击上方恢复机满血治疗！', 3200); });
    const goBalls = body.querySelector('#hospGoBallsBtn');
    if (goBalls) goBalls.addEventListener('click', (ev) => { ev.stopPropagation(); closeHospitalPanel(); teleportWalkSpot('pokeballs'); });
  } else if (hospitalPanelTab === 'student') {
    const hp = hospitalSys.persisted.studentHp ?? 100;
    const buff = hospitalSys.persisted.studentBuff || '健康状态良好';
    const hpCol = hp >= 80 ? '#16A34A' : '#D97706';
    const listHtml = STUDENT_TREATMENTS.map((t) => `
      <div class="hosp-treat-card">
        <div class="hosp-card-row">
          <strong>${t.icon} ${esc(t.name)}</strong>
          <span style="font-size:11px;opacity:0.75">${esc(t.dept)}</span>
        </div>
        <div class="hosp-treat-desc">${esc(t.desc)}</div>
        <button type="button" class="hosp-btn-soft" data-streat="${esc(t.id)}">🩺 立即诊疗恢复</button>
      </div>`).join('');
    body.innerHTML = `
      <div class="hosp-hero-card">
        <strong>🩺 蓬溪中学校医诊疗科（1F 急诊 + 2F 病房）</strong>
        当前同学体力：<b style="color:${hpCol}">${hp}%</b> · 状态：${esc(buff)}（已累计诊疗 ${hospitalSys.persisted.studentTreatCount || 0} 次）
        <div class="hosp-hp-track" style="margin-top:6px"><div class="hosp-hp-fill" style="width:${hp}%;background:${hpCol}"></div></div>
      </div>
      ${listHtml}
      <button type="button" class="hosp-btn-soft" id="hospSimTiredBtn">🏃 模拟操场擦伤疲惫（体验诊疗）</button>`;
    body.querySelectorAll('[data-streat]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        hospitalSys.triggerStudentTreatment(b.dataset.streat, walkPos);
      });
    });
    const simTired = body.querySelector('#hospSimTiredBtn');
    if (simTired) simTired.addEventListener('click', (ev) => { ev.stopPropagation(); hospitalSys.simulateStudentTired(); });
  } else {
    body.innerHTML = `
      <div class="hosp-hero-card">
        <strong>🏥 双层综合医院空间导览（912㎡ × 2 层）</strong>
        既可以从东南角实心双跑大楼梯慢慢走上去，也可以直接点击下方玻璃观光电梯秒达对应楼层！
      </div>
      <div class="hosp-treat-card">
        <div class="hosp-card-row"><strong>1F · 神奇宝贝治疗中心 & 急诊分诊</strong><span>y = 0.59m</span></div>
        <div class="hosp-treat-desc">中央红白精灵球大堂、弧形治疗前台、6槽位全息恢复机、乔伊护士、吉利蛋助手、蓝色PC终端、学生急诊台。</div>
        <button type="button" class="hosp-btn-soft" id="hospElev1Btn">🛗 乘观光电梯到 1F 大堂</button>
      </div>
      <div class="hosp-treat-card">
        <div class="hosp-card-row"><strong>2F · 学生综合病房 & 宝可梦VIP康复舱</strong><span>y = 5.55m</span></div>
        <div class="hosp-treat-desc">挑空玻璃中庭俯瞰1F大厅、4张洁白学生病床与值班校医、3座透明宝可梦康复舱、观景长廊远眺校园。</div>
        <button type="button" class="hosp-btn-main" id="hospElev2Btn">🛗 乘观光电梯上 2F 病房</button>
      </div>`;
    const b1 = body.querySelector('#hospElev1Btn');
    if (b1) b1.addEventListener('click', (ev) => { ev.stopPropagation(); if (!hospitalSys.door.open) hospitalSys.toggleDoor(true); teleportHospitalFloor(1); });
    const b2 = body.querySelector('#hospElev2Btn');
    if (b2) b2.addEventListener('click', (ev) => { ev.stopPropagation(); if (!hospitalSys.door.open) hospitalSys.toggleDoor(true); teleportHospitalFloor(2); });
  }
}

function handleHospitalPickTag(tag) {
  if (!tag || !hospitalSys) return false;
  if (tag === 'hospital_door') {
    hospitalSys.toggleDoor();
    return true;
  }
  if (tag === 'rescue_bed') {
    if (rescueSys && rescueSys.getCarriedCritter()) {
      rescueSys.placeCarriedOnBed();
    } else {
      openHospitalPanel('rescue');
    }
    return true;
  }
  if (tag === 'heal_pokemon') {
    openHospitalPanel('pokemon');
    return true;
  }
  if (tag === 'heal_student') {
    openHospitalPanel('student');
    return true;
  }
  if (tag === 'hospital_elevator') {
    const curFl = hospitalSys.getFloorIndex(walkPos.x, walkPos.z, walkCurY);
    teleportHospitalFloor(curFl === 2 ? 1 : 2);
    return true;
  }
  return false;
}

function updateHospitalAndBallActionBar() {
  const bar = $('#hospitalActionBar');
  const pill = $('#rescueStatusPill');
  if (!bar) return;
  if (!walkOn || $('#stage')?.classList.contains('hud-clean')) {
    if (!bar.hidden) bar.hidden = true;
    if (pill && !pill.hidden) pill.hidden = true;
    return;
  }
  const btns = [];
  let pillHtml = '';
  let pillCls = 'rescue-status-pill';

  // 0. v43 路上受伤小精灵救助 / 怀抱送医 / 医院护理床打针输液 / 出院伴游轻交互
  const hctx = hospitalSys ? hospitalSys.getNearbyContext(walkPos) : null;
  if (rescueSys) {
    const carried = rescueSys.getCarriedCritter();
    const onBed = rescueSys.getBedCritter();
    const comp = rescueSys.getPlayingCompanion();
    const nearInj = rescueSys.getNearestRoadInjured(walkPos, 7.2);

    if (carried) {
      pillHtml = `🤲 怀抱护送中：<b>${esc(carried.species.injuredName)}</b> · 沿暖粉脉冲线送至对面医院 1F 护理床打针输液`;
      if (hctx && hctx.inside && hctx.floor === 1) {
        btns.push({ act: 'rescue_place_bed', cls: 'rescue-bed', txt: '🛏 放上护理床治疗 (E)' });
      } else {
        btns.push({ act: 'rescue_tp_hosp', cls: 'rescue-carry', txt: '⚡ 直达医院门口' });
      }
      if (nearInj) {
        btns.push({ act: `rescue_pick:${nearInj.critter.uid}`, cls: '', txt: `🩹 查看${nearInj.critter.species.injuredName}` });
      }
    } else if (nearInj) {
      const c = nearInj.critter;
      pillHtml = `🩹 <b>${esc(c.species.injuredName)}</b>：它路上受伤了，先抱去街对面综合医院打针输液治好，完全康复后才能点开一起游玩！`;
      btns.push({ act: `rescue_pick:${c.uid}`, cls: 'rescue-carry', txt: '🤲 抱起来送去医院 (E)' });
    } else if (onBed && hctx && hctx.inside && hctx.floor === 1) {
      if (onBed.state === 'on_bed') {
        pillHtml = `🛏 <b>${esc(onBed.species.injuredName)}</b>已躺上护理床（体力 25%）：请先打消炎针，再挂水输液至 100%`;
        btns.push({ act: 'rescue_inject', cls: 'hosp-primary', txt: '💉 打消炎针' });
      } else if (onBed.state === 'injecting') {
        pillHtml = `💉 正在为<b>${esc(onBed.species.injuredName)}</b>轻推消炎针…`;
      } else if (onBed.state === 'injected') {
        pillHtml = `💧 已打针（体力 55%）：必须继续挂水输液至 100% 才能完全康复！`;
        btns.push({ act: 'rescue_drip', cls: 'rescue-bed', txt: '💧 挂上输液瓶' });
      } else if (onBed.state === 'dripping') {
        const pct = Math.round(onBed.dripProgress * 100);
        pillHtml = `💧 正在输液中 ${pct}%（液面持续下降），输完才能出院游玩`;
      } else if (onBed.state === 'recovered') {
        pillCls += ' is-recovered';
        pillHtml = `✅ <b>${esc(onBed.species.healthyName)}</b>已 100% 完全康复！快点开一起去逛校园吧！`;
        btns.push({ act: 'rescue_play', cls: 'rescue-play', txt: '✨ 点开继续去游玩' });
      }
      btns.push({ act: 'hosp_panel_rescue', cls: '', txt: '❤️ 宠物急救输液' });
    } else if (comp) {
      pillCls += ' is-playing';
      pillHtml = `✨ <b>${esc(comp.species.healthyName)}</b>已完全康复，正蹦跳着陪你逛校园！`;
      btns.push({ act: 'rescue_comp_photo', cls: 'rescue-play', txt: '📸 一起拍明信片' });
      btns.push({ act: 'rescue_comp_free', cls: '', txt: '🌿 让它自由玩耍' });
    }
  }

  // 1. 医院附近及双层室内交互按钮
  if (hctx) {
    if (hctx.nearDoor) {
      btns.push({
        act: 'hosp_door',
        cls: 'hosp-primary',
        txt: hospitalSys.door.open ? '🚪 关医院门 (E)' : '🏥 开门进蓬溪医院 · 综合护理中心 (E)',
      });
    }
    if (hctx.inside) {
      if (hctx.floor === 1) {
        if (!btns.some((b) => b.act === 'hosp_panel_rescue')) {
          btns.push({ act: 'hosp_panel_rescue', cls: hctx.nearRescueBeds ? 'rescue-bed' : '', txt: '❤️ 宠物急救输液' });
        }
        if (hctx.nearPokemonDesk) {
          btns.push({ act: 'hosp_heal_poke_now', cls: 'hosp-primary', txt: '💖 乔伊护士 · 治疗全部精灵球 (E)' });
        } else {
          btns.push({ act: 'hosp_panel_poke', cls: '', txt: '💖 恢复机' });
        }
        btns.push({ act: 'hosp_panel_stu', cls: '', txt: hctx.nearTriageDesk ? '🩺 急诊台 · 治疗学生 (E)' : '🩺 校医室' });
        btns.push({ act: 'hosp_elev_2', cls: '', txt: '🛗 上 2F 病房' });
      } else {
        btns.push({ act: 'hosp_panel_stu', cls: 'hosp-primary', txt: hctx.nearDoctorDesk ? '🩺 2F 校医诊疗学生 (E)' : '🩺 学生住院诊疗' });
        btns.push({ act: 'hosp_panel_poke', cls: '', txt: hctx.nearRehabPods ? '💖 2F 康复舱' : '💖 恢复机' });
        btns.push({ act: 'hosp_elev_1', cls: '', txt: '🛗 回 1F 大堂' });
      }
    }
  }

  // 2. 操场五颗特制精灵球附近快捷释放/绝招/送医按钮
  const nearBall = legendaryBalls ? legendaryBalls.getNearestBall(walkPos, 11.5) : null;
  if (nearBall) {
    const e = nearBall.entry;
    const sp = e.spot;
    const cls = `ball-${sp.ballType}`;
    if (!e.released) {
      btns.push({ act: `ball_toggle:${sp.id}`, cls, txt: `${sp.ballBadge} · 点击释放【${sp.pokemonName}】 (E)` });
    } else {
      btns.push({ act: `ball_move:${sp.id}`, cls, txt: `✨ ${sp.pokemonName}施展「${sp.moveName}」` });
      btns.push({ act: `ball_toggle:${sp.id}`, cls: '', txt: `⚡ 收回${sp.ballName} (E)` });
      if (e.hp < 100) {
        btns.push({ act: 'ball_go_hosp', cls: 'hosp-primary', txt: `🏥 HP ${e.hp}% · 去对面医院治疗` });
      }
    }
  }

  if (pill) {
    if (pillHtml) {
      pill.hidden = false;
      pill.className = pillCls;
      pill.innerHTML = pillHtml;
    } else {
      pill.hidden = true;
    }
  }

  const key = btns.map((b) => `${b.act}:${b.txt}`).join('|');
  if (key === hospitalCtxKey) return;
  hospitalCtxKey = key;
  if (!btns.length) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }
  bar.hidden = false;
  bar.innerHTML = btns.map((b) => `<button type="button" class="sn-ctx-btn ${b.cls}" data-hact="${esc(b.act)}">${esc(b.txt)}</button>`).join('');
  bar.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const act = btn.dataset.hact || '';
      if (act === 'hosp_door') hospitalSys.toggleDoor();
      else if (act === 'hosp_panel_rescue') openHospitalPanel('rescue');
      else if (act === 'rescue_place_bed') rescueSys?.placeCarriedOnBed();
      else if (act === 'rescue_tp_hosp') {
        if (hospitalSys && !hospitalSys.door.open) hospitalSys.toggleDoor(true);
        walkCurY = getWalkGroundY(193.5, -5.0);
        walkPos.set(193.5, walkCurY, -5.0);
        walkYaw = walkYawTarget = walkAvatarYaw = Math.PI * 0.5;
        walkPitch = walkPitchTarget = -0.06;
        walkTarget = null; walkMarker.visible = false;
        hospitalCtxKey = '';
        showWalkToast('🏥 已护送抵达蓬溪综合医院大门口！大门已自动敞开，走进去左转即可放上 1F 护理床～', 3600);
        updateHospitalAndBallActionBar();
      } else if (act.startsWith('rescue_pick:')) {
        rescueSys?.pickUpCritter(Number(act.slice(12)), walkPos);
      } else if (act === 'rescue_inject') {
        openHospitalPanel('rescue');
        rescueSys?.startInjection();
      } else if (act === 'rescue_drip') {
        openHospitalPanel('rescue');
        rescueSys?.startIvDrip();
      } else if (act === 'rescue_play') {
        rescueSys?.startPlayingWithRecovered(null, walkPos);
        closeHospitalPanel();
      } else if (act === 'rescue_comp_photo') {
        if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true);
      } else if (act === 'rescue_comp_free') {
        rescueSys?.releasePlayingCompanion();
      } else if (act === 'hosp_heal_poke_now') { openHospitalPanel('pokemon'); hospitalSys.triggerPokemonHeal(); }
      else if (act === 'hosp_panel_poke') openHospitalPanel('pokemon');
      else if (act === 'hosp_panel_stu') openHospitalPanel('student');
      else if (act === 'hosp_elev_2') teleportHospitalFloor(2);
      else if (act === 'hosp_elev_1') teleportHospitalFloor(1);
      else if (act === 'ball_go_hosp') {
        setActiveNav({ name: '蓬溪综合医院 · 1F 恢复中心', x: 193.0, z: -5.0 });
        showWalkToast('🧭 已开启金线导航！前往学苑路对面零食有鸣旁的「蓬溪综合医院」找乔伊护士恢复满血吧！', 3800);
      } else if (act.startsWith('ball_toggle:')) {
        legendaryBalls.toggleRelease(act.slice(12));
      } else if (act.startsWith('ball_move:')) {
        legendaryBalls.performSignatureMove(act.slice(10));
      }
    });
  });
}

function isWalkBlocked(x, z, pad = 1.2, refY) {
  // 护栏留出两端开口，阻止横穿扶手。
  for(const r of WALK_RAMPS) {
    if(r.kind==='gate'||r.rails===false) continue;
    const along=(x-r.x0)*r.ux+(z-r.z0)*r.uz;
    const cross=Math.abs((x-r.x0)*r.uz-(z-r.z0)*r.ux);
    const offset=r.kind==='stairs'?r.hw+(r.topHalf-r.hw)*along/r.len+0.17:r.hw-0.19;
    if(along>0.5 && along<r.len-0.5 && Math.abs(cross-offset)<0.29) return true;
  }
  // 街对面大型「零食有鸣」旗舰超市与斑马线走廊（x=184..220.5, z=-67.5..-28.5）及双层「蓬溪综合医院」走廊（x=184..222.5, z=-26.2..16.2）
  const inSnackCorridor = z >= -67.5 && z <= -28.5 && x >= 184 && x <= 220.5;
  const inHospitalCorridor = hospitalSys && hospitalSys.isInCorridor(x, z);
  const inEastBetween = z > -28.5 && z < -26.2 && x >= 184 && x <= 220.5;
  if (inSnackCorridor) {
    if (snackShop.isBlocked(x, z)) return true;
  } else if (inHospitalCorridor || inEastBetween) {
    const curRef = typeof refY === 'number' ? refY : (typeof walkCurY === 'number' ? walkCurY : GROUND_Y);
    if (hospitalSys && hospitalSys.isBlocked(x, z, curRef)) return true;
  } else {
    if (x < -262 || x > 195.2 || z < -156 || z > 204) return true;
  }
  for (let i = 0; i < walkColliders.length; i++) {
    const c = walkColliders[i];
    if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
  }
  return false;
}
// 物理步与帧率无关。陡坡细分到每步升降不超过 24 cm，断崖与栏杆只允许沿边滑动。
function resolveWalkPos(ox,oz,nx,nz,trace) {
  const n=Math.max(1,Math.ceil(Math.hypot(nx-ox,nz-oz)/0.095));
  let x=ox,z=oz,y=getWalkGroundY(x,z,walkCurY);
  function step(tx,tz) {
    if (isWalkBlocked(tx,tz,1.2,y)) return false;
    const h=getWalkGroundY(tx,tz,y);
    if (Math.abs(h-y)>0.2400001) return false;
    if(trace) trace(tx,tz,h,y);
    x=tx;z=tz;y=h;return true;
  }
  for(let i=1;i<=n;i++) {
    const tx=x+(nx-ox)/n,tz=z+(nz-oz)/n;
    if(!step(tx,tz)) {
      if(tx!==x) step(tx,z);
      if(tz!==z) step(x,tz);
    }
  }
  return {x,z,y};
}
function walkStride(dx,dz,dist) {
  let step=dist;
  while (step>0.001 && Math.abs(getWalkGroundY(walkPos.x+dx*step,walkPos.z+dz*step,walkCurY)-walkCurY)>0.24) step*=0.5;
  return {x:dx*step,z:dz*step};
}
function setWalkViewMode(thirdPerson) {
  walkThirdPerson = Boolean(thirdPerson);
  if (!walkThirdPerson && walkOrbit) resetWalkOrbit();
  const vb = $('#walkViewBtn');
  if (vb) {
    vb.classList.toggle('active', !walkThirdPerson);
    vb.textContent = walkThirdPerson ? '👁 第一视角' : '🧍 背影视角';
  }
  syncWalkOrbitUI();
  if (walkOn) { camera.fov = walkThirdPerson ? 48 : 52; camera.updateProjectionMatrix(); }
}
const walkViewBtnEl = $('#walkViewBtn');
if (walkViewBtnEl) walkViewBtnEl.addEventListener('click', (e) => { e.stopPropagation(); setWalkMoreOpen(false); setWalkViewMode(!walkThirdPerson); });

function teleportWalkSpot(key) {
  const sp = WALK_SPOTS[key] || WALK_SPOTS.gate;
  walkActiveSpot = key;
  walkCurY = getWalkGroundY(sp.x, sp.z);
  walkPos.set(sp.x, walkCurY, sp.z);
  walkYaw = walkYawTarget = walkAvatarYaw = sp.yaw; walkPitch = walkPitchTarget = sp.pitch;
  walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
  updateJumpDotsUI();
  resetWalkOrbit();
  walkTarget = null; walkMarker.visible = false;
  document.querySelectorAll('#walkSpots button').forEach((b) => b.classList.toggle('active', b.dataset.spot === key));
  if (parkourSys && parkourSys.group.visible) parkourSys.ensureNearby(walkPos, walkYaw);
}
function setShadowRange(closeMode) {
  const r = closeMode ? 68 : 310;
  sunLight.shadow.camera.left = -r; sunLight.shadow.camera.right = r;
  sunLight.shadow.camera.top = r; sunLight.shadow.camera.bottom = -r;
  sunLight.shadow.camera.updateProjectionMatrix();
  lastShadowBounds = {
    frustumHalf: r,
    span: r * 2,
    texelStep: Number(((r * 2) / (sunLight.shadow.mapSize.x || 1024)).toFixed(4)),
  };
  if (!closeMode) { sunLight.target.position.set(0, 0, 0); sunLight.target.updateMatrixWorld(); }
  if (closeMode && walkCamSpringArm) walkCamSpringArm.reset(6.0);
}
function setWalk(on, spotKey = null) {
  if (on && tourOn) setTour(false, true);
  if (!on) dismissModeNotice();
  walkOn = Boolean(on);
  const wb = $('#walkBtn');
  if (wb) { wb.classList.toggle('active', walkOn); wb.textContent = walkOn ? '退出漫步' : '🚶 漫步'; }
  const hud = $('#walkHud');
  if (hud) { hud.classList.toggle('open', walkOn); hud.setAttribute('aria-hidden', String(!walkOn)); }
  const dock = $('#walkDock');
  if (dock) dock.hidden = !walkOn;
  const stg = $('#stage'); if (stg) stg.classList.toggle('is-walking', walkOn);
  const jlbl = $('#walkJoyLbl'); if (jlbl) jlbl.textContent = walkOn ? '漫步' : '移动';
  controls.enabled = !walkOn;
  setShadowRange(walkOn);
  if (walkOn) {
    touchWalkHudActivity();
    camera.fov = walkThirdPerson ? 48 : 52; camera.updateProjectionMatrix();
    pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
    teleportWalkSpot(spotKey || 'gate');
    setWalkViewMode(walkThirdPerson);
    setWalkMoreOpen(false);
    setWalkHelpOpen(false);
    if (mapOpen) setMapOpen(false);
    if (window.__syncSprintChip) window.__syncSprintChip();
    syncParkourBtnVisibility();
    if (parkourModeOn) {
      ensureParkourReady().then((sys) => {
        if (walkOn && parkourModeOn && sys) sys.setVisible(true, walkPos, walkYaw);
      }).catch(() => {});
    }
  } else {
    if (returnBook) returnBook.exitAllPhotoStates();
    if (window.__syncSprintChip) window.__syncSprintChip();
    if (parkourSys) parkourSys.setVisible(false);
    if ($('#parkourCombo')) $('#parkourCombo').hidden = true;
    if ($('#parkourCollectNotice')) $('#parkourCollectNotice').hidden = true;
    if ($('#snackCoinTipPill')) $('#snackCoinTipPill').hidden = true;
    if ($('#snackActionBar')) $('#snackActionBar').hidden = true;
    if ($('#hospitalActionBar')) $('#hospitalActionBar').hidden = true;
    if ($('#rescueStatusPill')) $('#rescueStatusPill').hidden = true;
    if ($('#interiorPromptBar')) { $('#interiorPromptBar').hidden = true; $('#interiorPromptBar').innerHTML = ''; }
    interiorPromptKind = '';
    if (interiorCtrl && interiorCtrl.getState().active) interiorCtrl.exit(true);
    snackCtxKey = '';
    hospitalCtxKey = '';
    if (multiplayerUI) multiplayerUI.close();
    if (multiplayerSys && multiplayerSys.status !== 'offline') multiplayerSys.disconnect({ reason: '' });
    walkTarget = null; walkMarker.visible = false; walkAvatar.visible = false;
    walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
    updateJumpDotsUI();
    resetWalkOrbit();
    setWalkClean(false);
    $('#stage')?.classList.remove('walk-hud-faded');
    if (window.__resetWalkJoy) window.__resetWalkJoy();
    if (mapAutoOpenedByWalk) { mapAutoOpenedByWalk = false; setMapOpen(false); }
    setActiveNav(null); setNearbyNpc(null);
    closeAllWalkSidePanels();
    if ($('#walkToast')) $('#walkToast').hidden = true;
    WALK_NPCS.forEach((npc) => { if (npc.badgeEl) npc.badgeEl.style.display = 'none'; });
    for (const k in walkKeys) delete walkKeys[k];
    camera.fov = camera.aspect < 0.85 ? 46 : 34; camera.updateProjectionMatrix();
    camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update();
  }
  updateTourBar();
}
if ($('#walkBtn')) $('#walkBtn').addEventListener('click', () => setWalk(!walkOn));
if ($('#walkExitBtn')) $('#walkExitBtn').addEventListener('click', () => setWalk(false));
document.querySelectorAll('#walkSpots button').forEach((b) => {
  b.addEventListener('click', (e) => { e.stopPropagation(); if (!walkOn) setWalk(true, b.dataset.spot); else teleportWalkSpot(b.dataset.spot); });
});
if ($('#walkNearby')) {
  $('#walkNearby').addEventListener('click', (e) => {
    e.stopPropagation();
    if (walkNearbyRef && walkNearbyRef.filter) {
      const list = walkNearbyRef.filter();
      openDrawer(walkNearbyRef.title, list, `共 ${list.length} 幅实拍与档案，点击放大`, walkNearbyRef.note || '');
    }
  });
}
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if ($('#lightbox')?.classList.contains('open')) return;
  const inCampus = $('#view-campus').classList.contains('active');
  if (!inCampus) return;
  if (/^(Escape|Key[WASDCV]|Arrow.+|Space)$/.test(e.code)) dismissModeNotice();
  if (e.code === 'KeyM') { setMapOpen(!mapOpen); return; }
  if (e.code === 'KeyP') { checkPhotoStampUnlock(); if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(true); return; }
  if (walkOn && e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) triggerWalkJump();
    return;
  }
  if (walkOn && e.code === 'KeyB') { toggleParkourPanel(); return; }
  if (walkOn && e.code === 'KeyE') {
    const hctx = hospitalSys ? hospitalSys.getNearbyContext(walkPos) : null;
    if (rescueSys) {
      if (rescueSys.getCarriedCritter() && hctx && hctx.inside && hctx.floor === 1) {
        rescueSys.placeCarriedOnBed();
        return;
      }
      const nearInj = rescueSys.getNearestRoadInjured(walkPos, 7.2);
      if (nearInj) {
        rescueSys.pickUpCritter(nearInj.critter.uid, walkPos);
        return;
      }
    }
    const nearBall = legendaryBalls ? legendaryBalls.getNearestBall(walkPos, 11.5) : null;
    if (nearBall) { legendaryBalls.toggleRelease(nearBall.entry.spot.id); return; }
    if (hctx) {
      if (hctx.nearDoor) { hospitalSys.toggleDoor(); return; }
      if (hctx.nearRescueBeds) { openHospitalPanel('rescue'); return; }
      if (hctx.nearPokemonDesk) { openHospitalPanel('pokemon'); hospitalSys.triggerPokemonHeal(); return; }
      if (hctx.nearTriageDesk || hctx.nearDoctorDesk) { openHospitalPanel('student'); return; }
      if (hctx.nearElevator) { teleportHospitalFloor(hctx.floor === 2 ? 1 : 2); return; }
    }
    const ctx = snackShop.getNearbyContext(walkPos);
    if (ctx.nearDoor) { snackShop.toggleDoor(); return; }
    if (ctx.nearCheckout) { openSnackPanel('checkout'); return; }
    if (ctx.nearZone) { openSnackPanel('browse', ctx.nearZone.id); return; }
    if (ctx.nearCartBay) { snackShop.setCarrierMode(snackShop.carrierMode === 'cart' ? 'basket' : 'cart'); return; }
    if (ctx.nearCrosswalkWait) { snackShop.requestCrosswalkGreen(); return; }
  }
  if (walkOn && e.code === 'KeyV') { setWalkViewMode(!walkThirdPerson); return; }
  if (walkOn && e.code === 'KeyC') { cycleWalkRole(); return; }
  if (walkOn && e.code === 'KeyQ') {
    const qp = $('#walkQuestPanel');
    if (qp) {
      const next = qp.hidden;
      closeAllWalkSidePanels(qp);
      qp.hidden = !next;
      if (next) renderQuestUI();
    }
    return;
  }
  if (walkOn && e.code === 'Escape') {
    if ($('#stage')?.classList.contains('hud-clean')) { setWalkClean(false); return; }
    setWalk(false);
    return;
  }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code)) {
    walkKeys[e.code] = true;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (walkOn) { walkTarget = null; walkMarker.visible = false; }
      else { if (tourOn) setTour(false, true); }
      e.preventDefault();
    }
  }
});
window.addEventListener('keyup', (e) => { if (walkKeys[e.code]) delete walkKeys[e.code]; });
window.addEventListener('blur', () => { for (const k in walkKeys) delete walkKeys[k]; });

const PERIODS = [
  { name: '晨光入校', start: 420, end: 480, range: '07:00–08:00' },
  { name: '早读升旗', start: 480, end: 540, range: '08:00–09:00' },
  { name: '上午课堂', start: 540, end: 720, range: '09:00–12:00' },
  { name: '午休沁馨', start: 720, end: 840, range: '12:00–14:00' },
  { name: '下午课堂', start: 840, end: 1000, range: '14:00–16:40' },
  { name: '操场活动', start: 1000, end: 1110, range: '16:40–18:30' },
  { name: '黄昏晚自习', start: 1110, end: 1290, range: '18:30–21:30' },
  { name: '晚归熄灯', start: 1290, end: 1380, range: '21:30–23:00' },
];
const periodEls = [];
PERIODS.forEach((p) => {
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'period-btn';
  btn.innerHTML = `<span class="pr-fill"></span><span class="pr-name">${esc(p.name)}</span><span class="pr-range">${esc(p.range)}</span>`;
  btn.addEventListener('click', () => { simMin = p.start + 6; if (p.start <= 480) flagRaiseElapsed = 0; lastClockStr = ''; updateClockUI(simMin); });
  $('#periodBar').appendChild(btn);
  periodEls.push({ ...p, btn, fill: btn.querySelector('.pr-fill') });
});

function shortStatus(m) {
  if (simDay === 6) return '周末静谧';
  if (simDay === 1 && m >= 420 && m <= 545 && weatherMode !== 'rain' && weatherMode !== 'snow') return '足球场升旗仪式';
  if (simDay === 5 && m >= 945 && m <= 1080) return '回家专车发车';
  if (simDay === 7 && m >= 880 && m <= 1120) return '周日返校高峰';
  for (const p of PERIODS) if (m >= p.start && m < p.end) return p.name;
  return '静谧校园';
}

// 10 站近景优化自动导览（首站正门近景切入、顺路掠景大型零食有鸣旗舰店、支持站内直看蓬中实拍、全程自动轮播两遍完整四季）
const TOUR_STOPS = [
  { name: '学苑路正门 · 德才广场',     desc: '风帆拱肋门房、红砂岩校名碑、闭环门禁与校前广场',       tgt: [126, Y_PLAZA + 5.5, -45], from: [206, 35, -8],    to: [196, 33, -78],   dur: 6.0, filterKey: 'gate' },
  { name: '学苑路过街 · 零食有鸣旗舰店', desc: '电子眼斑马线礼让车流与街对面 748㎡ 纯白白板货架旗舰超市', tgt: [196, 3.8, -48],         from: [152, 26, -12],   to: [148, 28, -84],   dur: 5.2, filterKey: 'gate' },
  { name: '勤政楼 · 校史馆 · 天象馆',  desc: '背倚凤凰山密林的五层红砖弧楼、楼前车位与银白穹顶',     tgt: [74, Y_PLAZA + 9, -86],    from: [132, 46, -10],   to: [42, 48, -10],    dur: 5.8, filterKey: 'admin' },
  { name: '文昌大楼 A–E 栋',          desc: '五栋连廊教学群、宏伟石梯步、钢拱与全排教室大窗',       tgt: [-12, Y_MID + 11, -36],    from: [84, 50, 12],     to: [78, 52, -82],    dur: 6.0, filterKey: 'teaching' },
  { name: '怀昔园 · 状元桥与池塘',     desc: '仿老校红砖门、镂空状元拱桥、叠石假山飞瀑与池中锦鲤',   tgt: [-134, Y_AUX + 5, -58],    from: [-78, 38, -18],   to: [-92, 40, -96],   dur: 5.8, filterKey: 'garden' },
  { name: '明谦楼 · 文杰楼 · 逸夫楼',  desc: '实验与信息双翼楼、明黄楼梯塔、波浪天桥与艺术中心',     tgt: [-156, Y_AUX + 11, -26],   from: [-78, 52, 34],    to: [-84, 50, -86],   dur: 5.8, filterKey: 'lab' },
  { name: '沁馨苑 · 三苑公寓 · 新综合楼', desc: '稳坐高台的食堂与三栋宿舍、切坡绿荫与 2025 新综合楼', tgt: [-190, Y_LIFE + 9, -20],   from: [-92, 68, 96],    to: [-106, 66, -122], dur: 6.0, filterKey: 'life' },
  { name: '400米田径场 · 升旗广场',    desc: '鲜红跑道、蓝黄看台、五环主席台与周一升旗方阵 / 足球赛', tgt: [86, GROUND_Y + 6, 88],   from: [192, 54, 140],   to: [168, 52, 24],    dur: 5.8, filterKey: 'sports' },
  { name: '波浪体育馆 · 球场与泳池',   desc: '马鞍波浪大馆、双侧入口门厅、室外篮球场与露天泳池畅游', tgt: [-44, Y_MID + 9, 126],     from: [56, 54, 212],    to: [-112, 54, 208],  dur: 6.0, filterKey: 'sports' },
  { name: '凤凰山与四级台地全景',      desc: '背靠连绵凤凰山、依山逐级展开的四级立体校园全景回望',   tgt: [-18, 12, -12],            from: [248, 144, 138],  to: [212, 138, 198],  dur: 5.4, filterKey: 'history' },
];
// 导览全程自动轮播两遍完整四季：第 1 站盛夏迎宾 → 第 2–9 站春樱/盛夏/秋叶/冬雪 × 2 → 第 10 站回归盛夏衔接自由漫游
const TOUR_SEASON_SCHEDULE = ['sunny', 'blossom', 'sunny', 'autumn', 'snow', 'blossom', 'sunny', 'autumn', 'snow', 'sunny'];
const WEATHER_META = {
  blossom: { icon: '🌸', name: '春樱', cls: 'w-blossom', svg: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.2"/><path d="M12 4.5a2.8 2.8 0 0 1 2.2 4.5A2.8 2.8 0 0 1 18.8 12a2.8 2.8 0 0 1-3.4 3.5A2.8 2.8 0 0 1 12 19.5a2.8 2.8 0 0 1-3.4-4 2.8 2.8 0 0 1-3.4-3.5A2.8 2.8 0 0 1 9.8 9 2.8 2.8 0 0 1 12 4.5Z"/></svg>' },
  sunny:   { icon: '☀',  name: '盛夏', cls: '',          svg: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' },
  autumn:  { icon: '🍂', name: '秋叶', cls: 'w-autumn',  svg: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5c-7 0-12 4-13 11 4 1 11-1 13-11Z"/><path d="M5 19c2-2 5-5 9-7"/></svg>' },
  snow:    { icon: '❄',  name: '冬雪', cls: 'w-snow',    svg: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/></svg>' },
  rain:    { icon: '⛈',  name: '雷雨', cls: 'w-rain',    svg: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 14.5h11a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.2 6.8a3.8 3.8 0 0 0-1.7 7.7Z"/><path d="M9 17.5 8 20M13 17.5 12 20M17 17.5 16 20"/></svg>' },
};

const _tStartPos = DEFAULT_CAM.clone(), _tStartTgt = DEFAULT_TGT.clone();
const _tFrom = new THREE.Vector3(), _tTo = new THREE.Vector3(), _tTgt = new THREE.Vector3(), _tMid = new THREE.Vector3();
let tourFlyDur = 0;
const TOUR_TOTAL_DUR = TOUR_STOPS.reduce((acc, s) => acc + (s.dur || 6.0), 0);

function getCampusMode() {
  return walkOn ? 'walk' : (tourOn ? 'tour' : 'overview');
}
function syncWeatherTriggerUI() {
  const meta = WEATHER_META[weatherMode] || WEATHER_META.sunny;
  const trig = $('#weatherTriggerBtn');
  if (trig) {
    trig.innerHTML = `${meta.svg}<span>${meta.name} ▾</span>`;
    trig.classList.remove('w-blossom', 'w-autumn', 'w-snow', 'w-rain');
    if (meta.cls) trig.classList.add(meta.cls);
  }
  const tag = $('#tourSeasonTag');
  if (tag) tag.textContent = meta.name;
  document.querySelectorAll('#sdWeatherGrid button').forEach((b) => {
    b.classList.toggle('active', b.dataset.sdWeather === weatherMode);
  });
}
function syncCampusModeUI() {
  const mode = getCampusMode();
  document.querySelectorAll('#campusModeGroup .mode-btn').forEach((b) => {
    const active = b.dataset.mode === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const stg = $('#stage');
  if (stg) stg.classList.toggle('is-touring', mode === 'tour');
  const deck = $('#tourDeck');
  if (deck) deck.hidden = (mode !== 'tour');
  const bar = $('#tourBar');
  if (bar) bar.classList.toggle('is-tour', mode === 'tour');
  const pBtn = $('#tourPauseBtn');
  if (pBtn) {
    pBtn.textContent = tourPaused ? '继续' : '暂停';
    pBtn.classList.toggle('active', tourPaused);
  }
  if (mode !== 'tour') {
    const fill = $('#tourProgressFill');
    if (fill) fill.style.transform = 'scaleX(0)';
  }
  if (mode !== 'walk') dismissModeNotice();
}
function switchCampusMode(mode, opts = {}) {
  dismissModeNotice();
  if (mode === 'walk') {
    setWalk(true, opts.spot || 'gate');
  } else if (mode === 'tour') {
    tourPaused = false;
    goTourStop(opts.stop !== undefined ? opts.stop : 0, true);
  } else {
    if (walkOn) setWalk(false);
    if (tourOn) setTour(false, true);
    syncCampusModeUI();
  }
}
function finishTourToWalk() {
  if (seasonShowcaseOn) stopSeasonShowcase();
  tourOn = false;
  tourPaused = false;
  if (!weatherManual && simDay !== 2 && weatherMode !== 'sunny') setWeather('sunny', false);
  setWalk(true, 'gate');
  const notice = $('#modeNotice');
  if (notice) {
    // 导览播完平滑切入正门德才广场自由漫游，仅点亮右上角缩小半透明「!」微标，绝不居中弹大框
    setModeNoticeExpanded(false);
    notice.hidden = false;
    clearTimeout(modeNoticeTimer);
    modeNoticeTimer = setTimeout(dismissModeNotice, 18000);
  }
}
function updateTourProgressBar() {
  const fill = $('#tourProgressFill');
  if (!fill || !tourOn) return;
  let passed = 0;
  for (let i = 0; i < tourIdx; i++) passed += (TOUR_STOPS[i].dur || 6.0);
  passed += Math.min(tourElapsed, TOUR_STOPS[tourIdx]?.dur || 6.0);
  const ratio = Math.max(0, Math.min(1, passed / Math.max(1, TOUR_TOTAL_DUR)));
  fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
}

function updateTourBar() {
  const btn = $('#tourBtn'), el = $('#tourText');
  if (btn) { btn.classList.toggle('active', tourOn); btn.textContent = tourOn ? '自动导览' : '开启导览'; }
  syncCampusModeUI();
  const s = TOUR_STOPS[tourIdx];
  const cntEl = $('#tourCounter'), titleEl = $('#tourStopTitle');
  if (cntEl) cntEl.textContent = `${String(tourIdx + 1).padStart(2, '0')}/${TOUR_STOPS.length}`;
  if (titleEl && s) titleEl.textContent = s.name;
  syncWeatherTriggerUI();
  if (!el) return;
  if (tourOn && s) {
    el.innerHTML = `<strong>自动导览</strong> · ${esc(s.desc)}（拖动画面可随时接管）`;
    updateTourProgressBar();
  } else if (walkOn) {
    el.innerHTML = `<strong>四级台地自由漫游中</strong> · 左下摇杆或 WASD 顺坡漫步 / 长移 2 秒 3× 疾跑 / 空格三连跳前空翻`;
  } else {
    el.innerHTML = `<strong>校园全景中</strong> · 左下摇杆或方向键平移 / 拖动旋转 / 滚轮缩放 / 点击建筑看实拍`;
  }
}
function applyTourStopSeason(idx) {
  if (weatherManual || simDay === 2) return;
  const scheduled = TOUR_SEASON_SCHEDULE[idx % TOUR_SEASON_SCHEDULE.length] || 'sunny';
  if (weatherMode !== scheduled) setWeather(scheduled, false);
}
function goTourStop(idx, start = true, instant = false) {
  tourIdx = (idx + TOUR_STOPS.length) % TOUR_STOPS.length; tourElapsed = 0; tourPaused = false;
  const s = TOUR_STOPS[tourIdx];
  if (instant) {
    camera.position.copy(toWorld(...s.from));
    controls.target.copy(toWorld(...s.tgt));
    camera.lookAt(controls.target);
    _tStartPos.copy(camera.position); _tStartTgt.copy(controls.target);
    tourFlyDur = 0;
  } else {
    _tStartPos.copy(camera.position); _tStartTgt.copy(controls.target);
    const d0 = _tStartPos.distanceTo(toWorld(...s.from));
    tourFlyDur = d0 < 3.0 ? 0 : Math.min(2.4, Math.max(1.4, d0 / 115));
  }
  if (start) { if (walkOn) setWalk(false); tourOn = true; tourWasUserPaused = false; }
  applyTourStopSeason(tourIdx);
  updateTourBar();
}
function setTour(on, byUser = false) {
  tourOn = on; tourPaused = false;
  if (!on) { tourWasUserPaused = byUser; if (byUser && seasonShowcaseOn) stopSeasonShowcase(); }
  if (on) {
    if (walkOn) setWalk(false);
    tourElapsed = 0; _tStartPos.copy(camera.position); _tStartTgt.copy(controls.target);
    const d0 = _tStartPos.distanceTo(toWorld(...TOUR_STOPS[tourIdx].from));
    tourFlyDur = d0 < 3.0 ? 0 : Math.min(2.4, Math.max(1.4, d0 / 115));
    applyTourStopSeason(tourIdx);
  }
  updateTourBar();
}
if ($('#tourBtn')) $('#tourBtn').addEventListener('click', () => { if (tourOn) setTour(false, true); else goTourStop(tourIdx === 0 && tourWasUserPaused ? 1 : tourIdx, true); });
if ($('#tourPrev')) $('#tourPrev').addEventListener('click', () => goTourStop(tourIdx - 1, true));
if ($('#tourNext')) $('#tourNext').addEventListener('click', () => goTourStop(tourIdx + 1, true));
if ($('#tourPauseBtn')) $('#tourPauseBtn').addEventListener('click', () => {
  if (!tourOn) return;
  tourPaused = !tourPaused;
  updateTourBar();
});
if ($('#tourPhotoBtn')) $('#tourPhotoBtn').addEventListener('click', () => {
  const stop = TOUR_STOPS[tourIdx] || TOUR_STOPS[0];
  const fn = F[stop.filterKey] || F.gate;
  const list = fn ? fn() : PHOTOS;
  if (tourOn && !tourPaused) {
    tourPaused = true;
    tourPausedByDrawer = true;
    updateTourBar();
  }
  openDrawer(`${stop.name} · 校园实拍`, list, `共 ${list.length} 幅本站实拍与档案，关闭后无缝续播导览`, stop.desc || '');
});
$('#drawerClose').addEventListener('click', () => {
  if (tourPausedByDrawer && tourOn) {
    tourPausedByDrawer = false;
    tourPaused = false;
    updateTourBar();
  }
});
if ($('#tourSkipWalkBtn')) $('#tourSkipWalkBtn').addEventListener('click', () => finishTourToWalk());
document.querySelectorAll('#campusModeGroup .mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetMode = btn.dataset.mode;
    if (targetMode === 'tour' && getCampusMode() === 'tour' && tourPaused) {
      tourPaused = false;
      updateTourBar();
      return;
    }
    if (targetMode !== getCampusMode()) switchCampusMode(targetMode);
  });
});
if ($('#modeNoticePill')) {
  $('#modeNoticePill').addEventListener('click', (e) => {
    e.stopPropagation();
    const card = $('#modeNoticeCard');
    const next = card ? card.hidden : false;
    setModeNoticeExpanded(next);
    if (next) { clearTimeout(modeNoticeTimer); modeNoticeTimer = null; }
  });
}
if ($('#modeNoticeClose')) $('#modeNoticeClose').addEventListener('click', (e) => { e.stopPropagation(); dismissModeNotice(); });
if ($('#noticeKeepWalk')) $('#noticeKeepWalk').addEventListener('click', (e) => { e.stopPropagation(); dismissModeNotice(); });
document.querySelectorAll('#modeNotice [data-switch]').forEach((btn) => {
  btn.addEventListener('click', () => switchCampusMode(btn.dataset.switch));
});
document.addEventListener('pointerdown', (e) => {
  const card = $('#modeNoticeCard'), notice = $('#modeNotice');
  if (card && !card.hidden && notice && !notice.contains(e.target)) setModeNoticeExpanded(false);
  const helpCard = $('#walkHelpCard'), helpBtn = $('#walkHelpBtn');
  if (helpCard && !helpCard.hidden && !helpCard.contains(e.target) && (!helpBtn || !helpBtn.contains(e.target))) setWalkHelpOpen(false);
  const moreMenu = $('#walkMoreMenu'), moreBtn = $('#walkMoreBtn');
  if (moreMenu && !moreMenu.hidden && !moreMenu.contains(e.target) && (!moreBtn || !moreBtn.contains(e.target))) setWalkMoreOpen(false);
}, true);
$('#pauseBtn').addEventListener('click', (e) => { paused = !paused; e.target.textContent = paused ? '继续' : '暂停'; });
$('#pinsBtn').addEventListener('click', (e) => { pinsVisible = !pinsVisible; e.target.classList.toggle('active', pinsVisible); if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); });
$('#btnReset').addEventListener('click', () => { if (walkOn) setWalk(false); if (tourOn) setTour(false, true); camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update(); });
document.querySelectorAll('.speed-group button').forEach((b) => {
  b.addEventListener('click', () => {
    speedMult = Number(b.dataset.speed) || 1;
    document.querySelectorAll('.speed-group button').forEach((x) => x.classList.toggle('active', x === b));
    if (paused && speedMult > 1) { paused = false; $('#pauseBtn').textContent = '暂停'; }
  });
});

function setWeather(mode, manual = false) {
  const prevWeather = weatherMode;
  if (manual) stopSeasonShowcase();
  weatherMode = (mode === 'rain' || mode === 'blossom' || mode === 'autumn' || mode === 'snow') ? mode : 'sunny';
  weatherManual = manual;
  if (manual && weatherMode !== prevWeather && typeof returnBook !== 'undefined' && returnBook && returnBook.sounds) {
    returnBook.sounds.playSeasonChime();
  }
  const r = weatherMode === 'rain', bl = weatherMode === 'blossom', au = weatherMode === 'autumn', sn = weatherMode === 'snow';
  document.querySelectorAll('#weatherGroup button').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === weatherMode);
  });
  syncWeatherTriggerUI();
  applySeasonTheme(weatherMode);
  rainLines.visible = r;
  petalMesh.visible = bl;
  leafMesh.visible = au;
  gLeafMesh.visible = au;
  snowFlakeMesh.visible = sn;
  snowMeshes.forEach((m) => { m.visible = sn; });
  if (!r) { lightningBolt.visible = false; lightningFlash = 0; }
  else nextLightningAt = performance.now() + (seasonShowcaseOn ? 900 : 2600 + Math.random() * 3200);
  umbrellas.forEach((u) => { u.visible = r; });
  if (streetLifeV45) streetLifeV45.update(weatherMode, simMin >= 1140 || simMin < 360);
  lastClockStr = '';
  if (mapOpen) drawMinimap();
}

// 四季单键下拉浮层、双端八段作息浮层、页眉「更多 ▾」与搜图浮层、半透明「场景控制抽屉」与响应式音乐/搜索迁槽
const SCENE_PREFS_KEY = 'pengxi_scene_prefs_v1';
let walkHudAutoFadeEnabled = true;
let walkHudLastActivityAt = performance.now();
let walkHudForceFadeTest = null;
function loadScenePrefs() {
  try {
    const raw = localStorage.getItem(SCENE_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) { return {}; }
}
function saveScenePrefs(patch = {}) {
  try {
    const cur = loadScenePrefs();
    localStorage.setItem(SCENE_PREFS_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch (_) {}
}
const initScenePrefs = loadScenePrefs();
if (typeof initScenePrefs.autoFade === 'boolean') walkHudAutoFadeEnabled = initScenePrefs.autoFade;

function touchWalkHudActivity() {
  walkHudLastActivityAt = performance.now();
  if (walkHudForceFadeTest === true) walkHudForceFadeTest = null;
  const stg = $('#stage');
  if (stg && stg.classList.contains('walk-hud-faded')) stg.classList.remove('walk-hud-faded');
}
function isWalkHudFadeBlocked() {
  if (!walkOn || !walkHudAutoFadeEnabled) return true;
  if ($('#stage')?.classList.contains('hud-clean')) return true;
  if (walkJoy.active || walkJump.count > 0) return true;
  for (const k in walkKeys) if (walkKeys[k]) return true;
  const openIds = [
    '#walkHospitalPanel', '#walkSnackPanel', '#walkMoreMenu', '#walkQuestPanel',
    '#walkRoutePanel', '#walkStampPanel', '#walkParkourPanel', '#walkNpcModal',
    '#walkHelpCard', '#walkMinimapBox', '#sceneDrawer',
  ];
  for (const sel of openIds) {
    const el = $(sel);
    if (el && !el.hidden) return true;
  }
  if (multiplayerUI && multiplayerUI.panelEl && !multiplayerUI.panelEl.classList.contains('hidden')) return true;
  // 医院打针/输液/急救护床操作态严格不淡出
  if (rescueSys) {
    const rst = rescueSys.getDebugSnapshot(walkPos);
    if (rst && ['on_bed', 'injecting', 'injected', 'dripping', 'recovered', 'carried'].includes(rst.state)) return true;
  }
  return false;
}
function updateWalkHudAutoFade(now) {
  const stg = $('#stage');
  if (!stg) return;
  if (!walkOn) {
    stg.classList.remove('walk-hud-faded');
    return;
  }
  if (walkHudForceFadeTest === true && !isWalkHudFadeBlocked()) {
    stg.classList.add('walk-hud-faded');
    return;
  }
  if (walkHudForceFadeTest === false || isWalkHudFadeBlocked()) {
    stg.classList.remove('walk-hud-faded');
    return;
  }
  const idleMs = now - walkHudLastActivityAt;
  stg.classList.toggle('walk-hud-faded', idleMs >= 4500);
}

let setWeatherMenuOpen = () => {};
let setPeriodMenuOpen = () => {};
let setHeaderMoreOpen = () => {};
let setSearchPopOpen = () => {};
let setSceneDrawerOpen = () => {};
let syncSceneDrawerUI = () => {};
let setWideStage = () => false;
{
  const wDrop = $('#weatherDropdown'), wTrig = $('#weatherTriggerBtn');
  if (wDrop && wTrig) {
    if (wDrop.parentElement !== document.body) document.body.appendChild(wDrop);
    const posWeather = () => {
      const a = wTrig.getBoundingClientRect();
      const mw = Math.max(196, wDrop.offsetWidth || 196);
      const mh = wDrop.offsetHeight || 136;
      const left = Math.max(8, Math.min(window.innerWidth - mw - 8, a.left));
      let top = a.bottom + 6;
      if (top + mh > window.innerHeight - 10) top = Math.max(8, a.top - mh - 6);
      wDrop.style.left = `${Math.round(left)}px`;
      wDrop.style.top = `${Math.round(top)}px`;
    };
    setWeatherMenuOpen = (open) => {
      const on = Boolean(open);
      wDrop.classList.toggle('open', on);
      wDrop.setAttribute('aria-hidden', String(!on));
      wTrig.setAttribute('aria-expanded', String(on));
      if (on) { setPeriodMenuOpen(false); setHeaderMoreOpen(false); setSearchPopOpen(false); setSceneDrawerOpen(false); posWeather(); }
    };
    wTrig.addEventListener('click', (e) => { e.stopPropagation(); setWeatherMenuOpen(!wDrop.classList.contains('open')); });
    wDrop.addEventListener('click', (e) => e.stopPropagation());
    wDrop.querySelectorAll('#weatherGroup button').forEach((b) => {
      b.addEventListener('click', () => { setWeather(b.dataset.weather, true); setWeatherMenuOpen(false); });
    });
    window.addEventListener('resize', () => { if (wDrop.classList.contains('open')) posWeather(); });
  } else {
    document.querySelectorAll('#weatherGroup button').forEach((b) => {
      b.addEventListener('click', () => setWeather(b.dataset.weather, true));
    });
  }

  const pWrap = $('#periodBarWrap'), pTrig = $('#periodTriggerBtn');
  if (pWrap && pTrig) {
    if (pWrap.parentElement !== document.body) document.body.appendChild(pWrap);
    const posPeriod = () => {
      const a = pTrig.getBoundingClientRect();
      const mw = Math.min(460, window.innerWidth - 16);
      const left = Math.max(8, Math.min(window.innerWidth - mw - 8, a.left + a.width / 2 - mw / 2));
      const mh = pWrap.offsetHeight || 128;
      let top = a.bottom + 6;
      if (top + mh > window.innerHeight - 10) top = Math.max(8, a.top - mh - 6);
      pWrap.style.left = `${Math.round(left)}px`;
      pWrap.style.top = `${Math.round(top)}px`;
    };
    setPeriodMenuOpen = (open) => {
      const on = Boolean(open);
      pWrap.classList.toggle('open', on);
      pWrap.setAttribute('aria-hidden', String(!on));
      pTrig.setAttribute('aria-expanded', String(on));
      if (on) { setWeatherMenuOpen(false); setHeaderMoreOpen(false); setSearchPopOpen(false); setSceneDrawerOpen(false); posPeriod(); }
    };
    pTrig.addEventListener('click', (e) => { e.stopPropagation(); setPeriodMenuOpen(!pWrap.classList.contains('open')); });
    pWrap.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target && e.target.closest && e.target.closest('.period-btn')) setPeriodMenuOpen(false);
    });
    window.addEventListener('resize', () => { if (pWrap.classList.contains('open')) posPeriod(); });
  }

  const sWrap = $('#searchPopWrap'), sBtn = $('#searchToggleBtn'), sPop = $('#searchPopover');
  if (sWrap && sBtn && sPop) {
    setSearchPopOpen = (open) => {
      const on = Boolean(open);
      sWrap.classList.toggle('open', on);
      sBtn.setAttribute('aria-expanded', String(on));
      sPop.setAttribute('aria-hidden', String(!on));
      if (on) {
        setWeatherMenuOpen(false); setPeriodMenuOpen(false); setHeaderMoreOpen(false); setSceneDrawerOpen(false);
        const inp = $('#searchInput');
        if (inp) setTimeout(() => inp.focus(), 20);
      }
    };
    sBtn.addEventListener('click', (e) => { e.stopPropagation(); setSearchPopOpen(!sWrap.classList.contains('open')); });
    sPop.addEventListener('click', (e) => e.stopPropagation());
    $('#searchForm')?.addEventListener('submit', () => setSearchPopOpen(false));
  }

  const moreWrap = $('#headerMoreWrap'), moreBtn = $('#headerMoreBtn'), headerTools = $('#headerTools');
  if (moreWrap && moreBtn) {
    setHeaderMoreOpen = (open) => {
      const on = Boolean(open);
      moreWrap.classList.toggle('open', on);
      moreBtn.setAttribute('aria-expanded', String(on));
      if (on) { setWeatherMenuOpen(false); setPeriodMenuOpen(false); setSearchPopOpen(false); setSceneDrawerOpen(false); }
    };
    moreBtn.addEventListener('click', (e) => { e.stopPropagation(); setHeaderMoreOpen(!moreWrap.classList.contains('open')); });
    if (headerTools) {
      headerTools.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) setHeaderMoreOpen(false);
      });
    }
  }
  if ($('#postcardMobileBtn')) {
    $('#postcardMobileBtn').addEventListener('click', () => {
      setHeaderMoreOpen(false);
      if ($('#postcardNavBtn')) $('#postcardNavBtn').click();
    });
  }

  // 宽景沉浸模式一键切换
  setWideStage = (on) => {
    const active = Boolean(on);
    document.body.classList.toggle('wide-stage', active);
    const wb = $('#wideStageBtn');
    if (wb) { wb.classList.toggle('active', active); wb.setAttribute('aria-pressed', String(active)); }
    const sw = $('#sdWideBtn');
    if (sw) sw.classList.toggle('active', active);
    requestAnimationFrame(resize);
    return active;
  };
  if ($('#wideStageBtn')) $('#wideStageBtn').addEventListener('click', () => setWideStage(!document.body.classList.contains('wide-stage')));

  // 半透明「场景控制抽屉」（双端通用，自动持久化偏好）
  const sd = $('#sceneDrawer'), sdBtn = $('#sceneDrawerBtn'), sdClose = $('#sceneDrawerClose');
  if (sd && sdBtn) {
    if (sd.parentElement !== document.body) document.body.appendChild(sd);
    const sdPeriodGrid = $('#sdPeriodGrid');
    if (sdPeriodGrid && !sdPeriodGrid.childElementCount) {
      PERIODS.forEach((p, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.sdPeriodIdx = String(idx);
        b.textContent = p.name;
        b.addEventListener('click', () => {
          simMin = p.start + 6;
          if (p.start <= 480) flagRaiseElapsed = 0;
          lastClockStr = '';
          updateClockUI(simMin);
          syncSceneDrawerUI();
        });
        sdPeriodGrid.appendChild(b);
      });
    }
    const posDrawer = () => {
      const a = sdBtn.getBoundingClientRect();
      const dw = Math.min(358, window.innerWidth - 16);
      const left = Math.max(8, Math.min(window.innerWidth - dw - 8, a.right - dw));
      const top = Math.max(8, Math.min(window.innerHeight - 240, a.bottom + 6));
      sd.style.left = `${Math.round(left)}px`;
      sd.style.right = 'auto';
      sd.style.top = `${Math.round(top)}px`;
      sd.style.maxHeight = `${Math.max(220, Math.round(window.innerHeight - top - 10))}px`;
    };
    syncSceneDrawerUI = () => {
      sd.querySelectorAll('#sdWeatherGrid button').forEach((b) => b.classList.toggle('active', b.dataset.sdWeather === weatherMode));
      sd.querySelectorAll('#sdDayGrid button').forEach((b) => b.classList.toggle('active', Number(b.dataset.sdDay) === simDay));
      sd.querySelectorAll('#sdPeriodGrid button').forEach((b) => {
        const p = PERIODS[Number(b.dataset.sdPeriodIdx)];
        b.classList.toggle('active', Boolean(p && simMin >= p.start && simMin < p.end));
      });
      const sp = $('#sdPauseBtn');
      if (sp) { sp.textContent = paused ? '继续' : '暂停'; sp.classList.toggle('active', paused); }
      sd.querySelectorAll('[data-sd-speed]').forEach((b) => b.classList.toggle('active', Number(b.dataset.sdSpeed) === speedMult));
      if ($('#sdPinsBtn')) $('#sdPinsBtn').classList.toggle('active', pinsVisible);
      if ($('#sdWideBtn')) $('#sdWideBtn').classList.toggle('active', document.body.classList.contains('wide-stage'));
      if ($('#sdAutoFadeChk')) $('#sdAutoFadeChk').checked = walkHudAutoFadeEnabled;
      if ($('#sdSoundChk') && typeof returnBook !== 'undefined' && returnBook && returnBook.sounds) {
        $('#sdSoundChk').checked = Boolean(returnBook.sounds.getState().enabled);
      }
      if ($('#sdFantasyChk') && typeof returnBook !== 'undefined' && returnBook) {
        $('#sdFantasyChk').checked = Boolean(returnBook.getState().fantasy);
      }
    };
    setSceneDrawerOpen = (open) => {
      const on = Boolean(open);
      sd.hidden = !on;
      sd.setAttribute('aria-hidden', String(!on));
      sdBtn.setAttribute('aria-expanded', String(on));
      if (on) {
        setWeatherMenuOpen(false); setPeriodMenuOpen(false); setHeaderMoreOpen(false); setSearchPopOpen(false);
        syncSceneDrawerUI();
        posDrawer();
      }
    };
    sdBtn.addEventListener('click', (e) => { e.stopPropagation(); setSceneDrawerOpen(sd.hidden); });
    if (sdClose) sdClose.addEventListener('click', (e) => { e.stopPropagation(); setSceneDrawerOpen(false); });
    sd.addEventListener('click', (e) => e.stopPropagation());
    sd.querySelectorAll('#sdWeatherGrid button').forEach((b) => {
      b.addEventListener('click', () => {
        setWeather(b.dataset.sdWeather, true);
        saveScenePrefs({ weather: b.dataset.sdWeather });
        syncSceneDrawerUI();
      });
    });
    sd.querySelectorAll('#sdDayGrid button').forEach((b) => {
      b.addEventListener('click', () => {
        const d = Number(b.dataset.sdDay) || 1;
        setDay(d, true);
        saveScenePrefs({ day: d });
        syncSceneDrawerUI();
      });
    });
    if ($('#sdPauseBtn')) $('#sdPauseBtn').addEventListener('click', () => { $('#pauseBtn')?.click(); syncSceneDrawerUI(); });
    sd.querySelectorAll('[data-sd-speed]').forEach((b) => {
      b.addEventListener('click', () => {
        const sp = Number(b.dataset.sdSpeed) || 1;
        const target = document.querySelector(`.speed-group button[data-speed="${sp}"]`);
        if (target) target.click();
        saveScenePrefs({ speed: sp });
        syncSceneDrawerUI();
      });
    });
    if ($('#sdPinsBtn')) $('#sdPinsBtn').addEventListener('click', () => {
      $('#pinsBtn')?.click();
      saveScenePrefs({ pins: pinsVisible });
      syncSceneDrawerUI();
    });
    if ($('#sdSnapBtn')) $('#sdSnapBtn').addEventListener('click', () => { setSceneDrawerOpen(false); $('#snap3dBtn')?.click(); });
    if ($('#sdResetBtn')) $('#sdResetBtn').addEventListener('click', () => { setSceneDrawerOpen(false); $('#btnReset')?.click(); });
    if ($('#sdWideBtn')) $('#sdWideBtn').addEventListener('click', () => { setWideStage(!document.body.classList.contains('wide-stage')); syncSceneDrawerUI(); });
    if ($('#sdOneDayBtn')) $('#sdOneDayBtn').addEventListener('click', () => { setSceneDrawerOpen(false); if (oneDayRoute) oneDayRoute.start(0); });
    if ($('#sdAutoFadeChk')) $('#sdAutoFadeChk').addEventListener('change', (e) => {
      walkHudAutoFadeEnabled = Boolean(e.target.checked);
      saveScenePrefs({ autoFade: walkHudAutoFadeEnabled });
      touchWalkHudActivity();
    });
    if ($('#sdSoundChk')) $('#sdSoundChk').addEventListener('change', (e) => {
      const on = Boolean(e.target.checked);
      saveScenePrefs({ spatialSound: on });
      if (typeof returnBook !== 'undefined' && returnBook && returnBook.sounds) returnBook.sounds.setEnabled(on);
    });
    if ($('#sdFantasyChk')) $('#sdFantasyChk').addEventListener('change', (e) => {
      const on = Boolean(e.target.checked);
      saveScenePrefs({ fantasy: on });
      if (typeof returnBook !== 'undefined' && returnBook) {
        returnBook.scene.setFantasy(on);
        if (typeof animeCameos !== 'undefined' && animeCameos) animeCameos.setEnabled(on);
        try { localStorage.setItem('pengxi_childhood_on', on ? '1' : '0'); } catch (_) {}
        returnBook.syncMenuButtons();
      }
    });
    window.addEventListener('resize', () => { if (!sd.hidden) posDrawer(); });
  }

  // 漫步 HUD 自动淡出的交互唤醒监听
  const stgEl = $('#stage');
  if (stgEl) {
    ['pointerdown', 'touchstart'].forEach((ev) => stgEl.addEventListener(ev, touchWalkHudActivity, { passive: true, capture: true }));
  }
  ['.walk-hud-top', '#walkJoystick', '#walkJumpBtn'].forEach((sel) => {
    const el = $(sel);
    if (el) el.addEventListener('mouseenter', touchWalkHudActivity);
  });
  window.addEventListener('keydown', () => { if (walkOn) touchWalkHudActivity(); }, { passive: true });

  document.addEventListener('click', () => { setWeatherMenuOpen(false); setPeriodMenuOpen(false); setHeaderMoreOpen(false); setSearchPopOpen(false); setSceneDrawerOpen(false); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setWeatherMenuOpen(false); setPeriodMenuOpen(false); setHeaderMoreOpen(false); setSearchPopOpen(false); setSceneDrawerOpen(false); }
  });

  // 手机端：将音乐栏迁入标题行右侧单胶囊、搜索框迁入「时光影集」页内；桌面端归位到单行控制条与搜图浮层
  const placeResponsiveChrome = () => {
    const isSmall = window.innerWidth <= 860;
    const bgm = $('#bgmBar'), mobileMusicSlot = $('#mobileMusicSlot'), desktopBgmSlot = $('#desktopBgmSlot');
    if (bgm && mobileMusicSlot && desktopBgmSlot) {
      if (isSmall) {
        if (bgm.parentElement !== mobileMusicSlot) {
          bgm.classList.add('in-mobile-header');
          mobileMusicSlot.appendChild(bgm);
        }
      } else if (bgm.parentElement !== desktopBgmSlot) {
        bgm.classList.remove('in-mobile-header');
        desktopBgmSlot.appendChild(bgm);
      }
    }
    const sf = $('#searchForm'), tSlot = $('#timelineSearchSlot'), sPopEl = $('#searchPopover');
    if (sf && tSlot && sPopEl) {
      if (isSmall) {
        if (sf.parentElement !== tSlot) tSlot.appendChild(sf);
      } else if (sf.parentElement !== sPopEl) {
        sPopEl.appendChild(sf);
      }
    }
  };
  placeResponsiveChrome();
  window.addEventListener('resize', placeResponsiveChrome);
  if ($('#themeBtn')) $('#themeBtn').addEventListener('click', () => { if (mapOpen) setTimeout(drawMinimap, 20); });
}

function setDay(d, autoJump = false) {
  simDay = ((d - 1 + 7) % 7) + 1;
  if (!weatherManual) setWeather(simDay === 2 ? 'rain' : 'sunny', false);
  const db = $('#dayBtn'); db.textContent = `${DAY_NAMES[simDay]}▾`; db.classList.toggle('weekend', simDay >= 5);
  document.querySelectorAll('#dayMenu button').forEach((b) => b.classList.toggle('active', Number(b.dataset.day) === simDay));
  if (autoJump) {
    if (simDay === 5) simMin = 968;
    else if (simDay === 6) simMin = 600;
    else if (simDay === 7) simMin = 930;
    else if (simMin >= 1340) simMin = 445;
  }
  lastClockStr = ''; updateClockUI(simMin);
}
{
  const dayMenuEl = $('#dayMenu'), dayBtnEl = $('#dayBtn'), clockPillEl = $('.clock-pill');
  if (dayMenuEl && dayBtnEl) {
    // 移至 document.body 顶层 + fixed 定位，双端一点即开零裁切！
    if (dayMenuEl.parentElement !== document.body) document.body.appendChild(dayMenuEl);
    const closeDayMenu = () => { dayMenuEl.classList.remove('open'); dayMenuEl.setAttribute('aria-hidden', 'true'); };
    const positionDayMenu = () => {
      const anchor = (clockPillEl || dayBtnEl).getBoundingClientRect();
      const mw = Math.max(215, dayMenuEl.offsetWidth || 215);
      const mh = dayMenuEl.offsetHeight || 256;
      const left = Math.max(8, Math.min(window.innerWidth - mw - 8, anchor.left));
      let top = anchor.bottom + 6;
      if (top + mh > window.innerHeight - 10) top = Math.max(8, anchor.top - mh - 6);
      dayMenuEl.style.left = `${Math.round(left)}px`;
      dayMenuEl.style.top = `${Math.round(top)}px`;
    };
    const toggleDayMenu = (e) => {
      e.stopPropagation();
      const op = !dayMenuEl.classList.contains('open');
      if (op) {
        setWeatherMenuOpen(false); setPeriodMenuOpen(false); setHeaderMoreOpen(false); setSearchPopOpen(false); setSceneDrawerOpen(false);
        dayMenuEl.classList.add('open');
        dayMenuEl.setAttribute('aria-hidden', 'false');
        positionDayMenu();
      } else closeDayMenu();
    };
    if (clockPillEl) clockPillEl.addEventListener('click', toggleDayMenu);
    else dayBtnEl.addEventListener('click', toggleDayMenu);
    dayMenuEl.addEventListener('click', (e) => e.stopPropagation());
    dayMenuEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      setDay(Number(b.dataset.day) || 1, true);
      closeDayMenu();
    }));
    document.addEventListener('click', closeDayMenu);
    window.addEventListener('resize', () => { if (dayMenuEl.classList.contains('open')) positionDayMenu(); });
  }
}

const SEED_DANMU = [
  '梓州之东，厥为吾蓬；书案山下，校舍崇隆',
  '月假放学，回家专车直接开进德才广场接我们',
  '1995 年冬西街 20 号老文昌宫，藏着几代蓬中记忆',
  '月季花开时的孔子像：知者不惑，仁者不忧',
  '满树白花下的青铜雕像：未来在自己手中',
  '下课铃一响，顺着长梯步冲向沁馨苑干饭！',
  '怀昔园红砖老校门「求是·团结」，状元桥最惬意',
  '明谦楼和文杰楼的明黄楼梯塔，一眼就能认出来',
  '蓝黄看台背后高台上，就是银灰波浪体育馆',
  '2025 年新综合楼投用了，就在文凤居和篮球场旁',
  '勤政楼东墙写着「仁爱 自主 创新」，背靠凤凰山',
  '读活书、立大志、成人才、会运用！',
];
let danmuEnabled = true, danmuIdx = 0, danmuLane = 0;
const danmuLayer = $('#danmuLayer');
const DANMU_TRACKS = [{ top: '10px' }, { top: '42px' }, { bottom: '42px' }, { bottom: '10px' }];
const danmuLaneLastAt = [0, 0, 0, 0];
const BAD_WORDS_RE = /操你|草你|肏|日你|干你妈|你妈逼|妈逼|傻逼|煞笔|沙比|傻比|sb\b|cnm|nmsl|tmd|他妈的|她妈的|草泥马|操蛋|去死|滚蛋|智障|脑残|贱人|婊子|妓女|嫖娼|做爱|性交|强奸|乱伦|色情|黄片|成人网|赌博|博彩|六合彩|代开发票|办证|枪支|冰毒|海洛因|大麻|毒品|传销|法轮功|台独|藏独|疆独|港独|反共|习近平|毛泽东|邓小平|胡锦涛|江泽民|六四|天安门事件|fuck|shit|bitch|asshole|cunt|dick|porn/i;
function hasBlockedWord(str) {
  if (!str) return false;
  const clean = String(str).toLowerCase().replace(/[\s\-_.,，。！？!?:：;；'"~`*@#￥$%^&()（）【】\[\]]+/g, '');
  return BAD_WORDS_RE.test(clean) || BAD_WORDS_RE.test(String(str).toLowerCase());
}

const USER_DANMU_KEY = 'pengxi-user-danmu-v2';
let userDanmu = [];
try { userDanmu = JSON.parse(localStorage.getItem(USER_DANMU_KEY) || '[]').filter((x) => typeof x === 'string' && x.trim() && !hasBlockedWord(x)); } catch (_) {}

function spawnDanmu(text, isMine = false, isNight = false, forceTop = false) {
  if (!danmuEnabled || !danmuLayer || !$('#view-campus').classList.contains('active')) return;
  if (hasBlockedWord(text)) return;
  if (danmuLayer.childElementCount >= 6 && !forceTop) return;
  const now = performance.now();
  let laneIdx;
  if (forceTop) {
    laneIdx = danmuLaneLastAt[0] <= danmuLaneLastAt[1] ? 0 : 1;
  } else {
    laneIdx = danmuLane++ % DANMU_TRACKS.length;
    if (now - danmuLaneLastAt[laneIdx] < 5500) {
      let best = laneIdx;
      for (let i = 0; i < DANMU_TRACKS.length; i++) if (danmuLaneLastAt[i] < danmuLaneLastAt[best]) best = i;
      laneIdx = best;
    }
  }
  danmuLaneLastAt[laneIdx] = now;
  const el = document.createElement('div');
  el.className = 'danmu-item' + (isMine ? ' mine' : '') + (isNight ? ' night' : '');
  const mBadge = isMine ? String(text).match(/^\[([^\]]+)\]\s*(.*)$/) : null;
  if (mBadge) {
    const b = document.createElement('span'); b.className = 'danmu-badge'; b.textContent = mBadge[1];
    el.appendChild(b); el.appendChild(document.createTextNode(mBadge[2]));
  } else {
    el.textContent = text;
  }
  const tr = DANMU_TRACKS[laneIdx];
  if (tr.top) el.style.top = tr.top; if (tr.bottom) el.style.bottom = tr.bottom;
  el.style.setProperty('--dur', '18s');
  el.addEventListener('animationend', () => el.remove());
  danmuLayer.appendChild(el);
}
$('#danmuToggle').addEventListener('click', (e) => { danmuEnabled = !danmuEnabled; e.target.classList.toggle('active', danmuEnabled); e.target.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关'; if (!danmuEnabled) danmuLayer.innerHTML = ''; });
{
  const nInp = $('#danmuNick'), gInp = $('#danmuGrade');
  if (nInp) {
    const sn = localStorage.getItem('pengxi-nick') || ''; if (sn) nInp.value = sn;
    nInp.addEventListener('change', () => localStorage.setItem('pengxi-nick', nInp.value.trim().slice(0, 8)));
  }
  if (gInp) {
    const savedG = localStorage.getItem('pengxi-grade') || ''; if (savedG) gInp.value = savedG;
    gInp.addEventListener('change', () => localStorage.setItem('pengxi-grade', gInp.value.trim().slice(0, 10)));
  }
}
$('#danmuForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const nInp = $('#danmuNick'), gInp = $('#danmuGrade'), inp = $('#danmuInput');
  const nick = nInp ? nInp.value.trim().slice(0, 8) : '';
  const g = gInp ? gInp.value.trim().slice(0, 10) : '';
  const t = inp.value.trim().slice(0, 36);
  if (!t) return;
  if (!nick) { nInp?.focus(); showWalkToast('请先填写你的昵称再发弹幕（用来区分真人留言）', 2600); return; }
  if (hasBlockedWord(nick) || hasBlockedWord(g) || hasBlockedWord(t)) {
    showWalkToast('请文明留言，内容含不适宜词汇未能发出', 2800); return;
  }
  localStorage.setItem('pengxi-nick', nick);
  if (g) localStorage.setItem('pengxi-grade', g);
  const badge = g ? `校友 · ${g} · ${nick}` : `校友 · ${nick}`;
  const fullTxt = `[${badge}] ${t}`;
  if (!userDanmu.includes(fullTxt)) { userDanmu.push(fullTxt); try { localStorage.setItem(USER_DANMU_KEY, JSON.stringify(userDanmu.slice(-30))); } catch (_) {} }
  spawnDanmu(fullTxt, true, simMin >= 1140, true);
  inp.value = '';
});
let userDanmuIdx = 0, danmuTick = 0;
setInterval(() => {
  if (document.hidden || !$('#view-campus').classList.contains('active')) return;
  danmuTick++;
  if (userDanmu.length && danmuTick % 4 === 0) spawnDanmu(userDanmu[userDanmuIdx++ % userDanmu.length], true, simMin >= 1140, false);
  else spawnDanmu(SEED_DANMU[danmuIdx++ % SEED_DANMU.length], false, simMin >= 1140, false);
}, 2400);
setTimeout(() => spawnDanmu(SEED_DANMU[danmuIdx++ % SEED_DANMU.length], false, false, false), 600);

const SCHOOL_HISTORY = [
  ['1014年（北宋）', '起源于蓬溪跪象山学宫，开启巴蜀千年文脉', true],
  ['1799–1818年（清嘉庆）', '于西街建环溪书院，后改建文昌宫（头门、仪门、戏台、正殿、宗圣祠）', false],
  ['1904年（清光绪）', '改办蓬溪县官立高等小学堂，开启近代新式学堂先声', false],
  ['1924年', '于西街 20 号创办初中，定名「蓬溪县立初级中学」', true],
  ['1930年', '校长李青芝订校训「诚实、俭仆」，作《蓬溪中学校歌》', true],
  ['1944年', '始办高中，改称「蓬溪县立中学校」', false],
  ['1952年', '四川省人民政府批准为完全中学，定名「四川省蓬溪中学校」', true],
  ['1960–1985年', '先后定为绵阳地区重点中学（1960）、遂宁市重点中学（1985）', false],
  ['1992–1995年', '1992 年定校训「团结、进取、求实、文明」；1995 年拆文昌宫大殿建老校文昌楼', false],
  ['2000–2002年', '评为四川省重点中学（2000）、首批省级示范性普通高中（2002）', false],
  ['2003–2007年', '2003 年征地建城南新校；2004 年定校训「读活书、立大志、成人才、会运用」；2006 年整体迁入新校，2007 年西街原址移交下河小学', true],
  ['2012–2014年', '2012 年确立「团结求是、追求卓越」；2013 年体育馆建成；2014 年逸夫楼竣工', false],
  ['2019–2020年', '勤政楼屋顶标语更新为「建中华名校 育民族英才」；2020 年获评四川省一级示范高中', false],
  ['2023–2024年', '2023 年新综合楼开工；2024 年完成运动场大修，12 月举行 1924–2024 百年校庆', true],
  ['2025–2026年', '2025 年新综合楼投用、月假「回家专车」开进校园；2026 年承办四川省「贡嘎杯」田径赛', true],
];
{
  const chunk = `<div class="history-chunk">${SCHOOL_HISTORY.map(([y, t]) => `<p class="history-row"><span class="history-yr">${esc(y)}</span>${esc(t)}</p>`).join('')}</div>`;
  const tr = $('#historyTrack'); if (tr) tr.innerHTML = chunk + chunk;
  const tk = $('#historyTicker'); if (tk) tk.addEventListener('click', (e) => { if (e.target.id === 'openHistoryBtn') return; tk.classList.toggle('paused'); });
  const ob = $('#openHistoryBtn'); if (ob) ob.addEventListener('click', (e) => { e.stopPropagation(); showView('history'); });
  const full = $('#historyTimelineFull');
  if (full) {
    full.innerHTML = SCHOOL_HISTORY.map(([y, t, ms]) => `<div class="hist-item${ms ? ' milestone' : ''}"><div class="hist-item-yr">${esc(y)}</div><p class="hist-item-txt">${esc(t)}</p></div>`).join('');
  }
}

let ptrDown = null, walkLastX = 0, walkLastY = 0;
const _invCampus = new THREE.Matrix4(), _hitW = new THREE.Vector3(), _hitL = new THREE.Vector3();
const _walkEye = new THREE.Vector3(), _walkLook = new THREE.Vector3(), _walkWorldP = new THREE.Vector3();
canvas.addEventListener('pointerdown', (e) => {
  if (walkJoy.active && e.pointerId === walkJoy.pointerId) return;
  ptrDown = [e.clientX, e.clientY, performance.now()];
  walkLastX = e.clientX; walkLastY = e.clientY; walkDragged = false;
});
canvas.addEventListener('pointermove', (e) => {
  if (!ptrDown || (walkJoy.active && e.pointerId === walkJoy.pointerId)) return;
  const moved = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]);
  if (walkOn) {
    if (moved > 5) {
      walkDragged = true;
      walkLookManualUntil = performance.now() + 2600;
      if (walkOrbit) resetWalkOrbit();
    }
    const dx = e.clientX - walkLastX, dy = e.clientY - walkLastY;
    walkLastX = e.clientX; walkLastY = e.clientY;
    const sens = IS_MOBILE ? 0.0052 : 0.0040;
    // 统一四向「划哪看哪」手感：左划左看、右划右看、上划抬头、下划低头（站定时仅转镜头不转人物，360° 环看正面）
    walkYawTarget -= dx * sens;
    walkPitchTarget = Math.max(-0.52, Math.min(0.62, walkPitchTarget - dy * sens * 0.85));
    return;
  }
  if (tourOn && moved > 18) setTour(false, true);
});
canvas.addEventListener('wheel', () => { if (tourOn) setTour(false, true); }, { passive: true });
const raycaster = new THREE.Raycaster();
raycaster.layers.enable(1); // 合批前的拾取代理
canvas.addEventListener('pointerup', (e) => {
  if (!ptrDown || (walkJoy.active && e.pointerId === walkJoy.pointerId)) return;
  const dist = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]), dur = performance.now() - ptrDown[2];
  ptrDown = null; walkDragged = false;
  if (dist > 8 || dur > 420) return;
  const rect = canvas.getBoundingClientRect();
  const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);
  if (walkOn) {
    // 优先检测是否点击了 10 位楼前向导本体
    const npcHits = raycaster.intersectObjects(npcClickTargets, false);
    if (npcHits.length && npcHits[0].object.userData?.npcObj) {
      openNpcDialog(npcHits[0].object.userData.npcObj, false);
      return;
    }
    // 优先检测是否点击了路上受伤小精灵 / 护理床小精灵 / 康复伴游伙伴
    if (rescueSys && rescueSys.pickables.length) {
      const rescueHits = raycaster.intersectObjects(rescueSys.pickables, false);
      if (rescueHits.length && rescueHits[0].distance < 34 && rescueHits[0].object.userData?.rescueCritterUid) {
        if (rescueSys.handlePickCritter(rescueHits[0].object.userData.rescueCritterUid, walkPos)) return;
      }
    }
    // 优先检测是否点击了操场五大特制精灵球或其弹出的神兽
    if (legendaryBalls) {
      const ballHits = raycaster.intersectObjects(legendaryBalls.pickables, false);
      if (ballHits.length && ballHits[0].distance < 48 && ballHits[0].object.userData?.pokeballId) {
        legendaryBalls.toggleRelease(ballHits[0].object.userData.pokeballId);
        return;
      }
    }
    // 检测是否点击了双层「蓬溪综合医院」玻璃门、乔伊护士、治疗恢复机、急诊校医、病床或电梯
    if (hospitalSys) {
      const hospHits = raycaster.intersectObjects(hospitalSys.pickables, false);
      if (hospHits.length && hospHits[0].distance < 30 && hospHits[0].object.userData?.hospitalPick) {
        if (handleHospitalPickTag(hospHits[0].object.userData.hospitalPick)) return;
      }
    }
    // 检测是否点击了「零食有鸣」玻璃门、货架、购物车区、收银台/店员或红绿灯过街按钮
    const snackHits = raycaster.intersectObjects(snackShop.pickables, false);
    if (snackHits.length && snackHits[0].distance < 28 && snackHits[0].object.userData?.snackPick) {
      if (handleSnackPickTag(snackHits[0].object.userData.snackPick)) return;
    }
    // 漫步模式下轻点任意台地路面，发射射线落点并自动顺坡走到那里！
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -walkCurY);
    if (raycaster.ray.intersectPlane(plane, _hitW)) {
      _invCampus.copy(campus.matrixWorld).invert();
      _hitL.copy(_hitW).applyMatrix4(_invCampus);
      if (!isWalkBlocked(_hitL.x, _hitL.z)) {
        const gy = getWalkGroundY(_hitL.x, _hitL.z);
        walkTarget = { x: _hitL.x, z: _hitL.z };
        walkMarker.position.set(_hitL.x, gy + 0.16, _hitL.z);
        walkMarker.visible = true;
      }
    }
    return;
  }
  const npcHitsOverview = raycaster.intersectObjects(npcClickTargets, false);
  if (npcHitsOverview.length && npcHitsOverview[0].object.userData?.npcObj?.isDuelHost) {
    if (tourOn) setTour(false, true);
    openDuelNpcDialog();
    return;
  }
  if (legendaryBalls) {
    const ballHitsOv = raycaster.intersectObjects(legendaryBalls.pickables, false);
    if (ballHitsOv.length && ballHitsOv[0].object.userData?.pokeballId) {
      if (tourOn) setTour(false, true);
      legendaryBalls.toggleRelease(ballHitsOv[0].object.userData.pokeballId);
      return;
    }
  }
  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (!hits.length) return;
  if (tourOn) setTour(false, true);
  const { drawerTitle, drawerFilter, drawerNote } = hits[0].object.userData;
  if (drawerFilter) { const list = drawerFilter(); openDrawer(drawerTitle, list, `共 ${list.length} 幅实拍与档案，点击放大`, drawerNote || ''); }
});

const _proj = new THREE.Vector3();
function updatePins(isNight) {
  if (!pinsVisible || walkOn) { pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); return; }
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  const camDist = camera.position.distanceTo(controls.target), showTier2 = camDist <= 340;
  const list = [];
  for (const p of pinRegistry) {
    if (p.tier > 1 && !showTier2) { p.el.style.display = 'none'; continue; }
    p.anchor.getWorldPosition(_proj); _proj.project(camera);
    if (_proj.z > 1 || _proj.z < -1) { p.el.style.display = 'none'; continue; }
    const sx = (_proj.x * 0.5 + 0.5) * w, sy = (-_proj.y * 0.5 + 0.5) * h;
    if (sx < 14 || sx > w - 14 || sy < 14 || sy > h - 18) { p.el.style.display = 'none'; continue; }
    list.push({ ...p, sx, sy });
  }
  list.sort((a, b) => b.priority - a.priority);
  const placed = [];
  for (const p of list) {
    p.el.style.display = 'flex'; p.el.classList.toggle('night', isNight);
    const pw = p.el.offsetWidth || 88, ph = p.el.offsetHeight || 22;
    const x = Math.min(w - pw / 2 - 8, Math.max(pw / 2 + 8, p.sx));
    const y = Math.min(h - ph - 14, Math.max(8, p.sy - ph - 10));
    const bx = { l: x - pw / 2 - 4, r: x + pw / 2 + 4, t: y - 3, b: y + ph + 10 };
    if (placed.some((b) => !(bx.r < b.l || bx.l > b.r || bx.b < b.t || bx.t > b.b))) p.el.style.display = 'none';
    else { placed.push(bx); p.el.style.transform = `translate3d(${Math.round(x - pw / 2)}px, ${Math.round(y)}px, 0)`; }
  }
}

const SKY = [
  [420, 0xF5E6D3, 1.06], [540, 0xF2EDE4, 1.32], [1020, 0xF2EDE4, 1.30],
  [1095, 0xEED0AE, 1.02], [1145, 0xC6947E, 0.58], [1175, 0x26314A, 0.28], [1290, 0x1A2236, 0.16], [1380, 0x131929, 0.12],
];
const _cA = new THREE.Color(), _cB = new THREE.Color(), _rainDay = new THREE.Color(0xA6B3BC), _rainNight = new THREE.Color(0x131A28);
function skyAt(m) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [t0, c0, s0] = SKY[i], [t1, c1, s1] = SKY[i + 1];
    if (m >= t0 && m <= t1) { const k = (m - t0) / (t1 - t0); _cA.setHex(c0); _cB.setHex(c1); return { color: _cA.lerp(_cB, k), sun: s0 + (s1 - s0) * k }; }
  }
  return { color: _cA.setHex(0x131929), sun: 0.12 };
}

let lastClockStr = '';
function updateClockUI(m) {
  const hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(Math.floor(m % 60)).padStart(2, '0');
  const st = shortStatus(m), str = `${simDay}|${hh}:${mm}|${st}`;
  if (str !== lastClockStr) {
    lastClockStr = str;
    $('#clockTime').textContent = `${hh}:${mm}`;
    $('#clockStatus').textContent = st;
    const pt = $('#periodTriggerTxt');
    if (pt) {
      let curPeriod = PERIODS[0].name;
      for (const p of PERIODS) if (m >= p.start && m < p.end) { curPeriod = p.name; break; }
      pt.textContent = curPeriod.length > 4 ? curPeriod.slice(0, 4) : curPeriod;
    }
  }
  for (const p of periodEls) {
    p.btn.classList.toggle('active', m >= p.start && m < p.end);
    const pct = m >= p.end ? 100 : (m <= p.start ? 0 : ((m - p.start) / (p.end - p.start)) * 100);
    p.fill.style.width = `${pct.toFixed(1)}%`;
  }
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  if (!walkOn) camera.fov = camera.aspect < 0.85 ? 46 : 34;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

const _snowDay = new THREE.Color(0xD8E5F0), _snowNight = new THREE.Color(0x182334);
const _springTint = new THREE.Color(0xEDF2EC), _autumnTint = new THREE.Color(0xEFE1C5), _flashCol = new THREE.Color(0xDCE8F7);

function measureWalk(points) {
  let [x,z]=points[0], maxStep=0, jumps=0, steps=0, samples=0, rawMax=0, distance=0;
  const stuck=[],startY=getWalkGroundY(x,z);
  if(isWalkBlocked(x,z)) stuck.push([x,z,'start']);
  function tick(tx,tz,y,last) {
    const dh=Math.abs(y-last);
    if(dh>0.24+1e-6) jumps++;
    steps++; maxStep=Math.max(maxStep,dh);
  }
  for(let i=1;i<points.length && !stuck.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz);
    for(let j=1;j<=Math.ceil(d/0.8);j++) {
      const u=Math.min(j*0.8/d,1),tx=ax+dx*u,tz=az+dz*u;
      const next=resolveWalkPos(x,z,tx,tz,tick);
      rawMax=Math.max(rawMax,Math.abs(getWalkGroundY(next.x,next.z)-getWalkGroundY(x,z)));
      samples++; distance+=Math.hypot(next.x-x,next.z-z);
      x=next.x;z=next.z;
      if(Math.hypot(x-tx,z-tz)>1e-5) {stuck.push({x,z,tx,tz});break;}
    }
  }
  return {samples,steps,stuck,jumps,rawMax,maxStep,distance,startY,endY:getWalkGroundY(x,z),x,z};
}
function auditTerrainAndRoads(routes=[]) {
  campus.updateWorldMatrix(true,true);
  const probe=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  probe.layers.enable(1);
  const faults=[],walks=[],ends=[], counts={surface:0,flat:0,stairs:0,grass:0,rails:0};
  const hit=(x,z,objects)=>{
    probe.set(toWorld(x,100,z),down);
    return probe.intersectObjects(objects,false)[0]?.point.y ?? -Infinity;
  };
  const check=(name,points)=>{
    const forward=measureWalk(points),reverse=measureWalk([...points].reverse());
    walks.push({name,forward,reverse});
  };
  const test=(what,name,x,z,error,limit)=>{
    if(!Number.isFinite(error)||Math.abs(error)>limit) faults.push({what,name,x,z,error});
  };
  for(const [idx,r] of WALK_RAMPS.entries()) {
    const name=r.kind+'-'+idx;
    check(name,[[r.x0,r.z0],[r.x1,r.z1]]);
    const a=getWalkGroundY(r.x0-r.ux*0.08,r.z0-r.uz*0.08)-r.y0;
    const b=getWalkGroundY(r.x1+r.ux*0.08,r.z1+r.uz*0.08)-r.y1;
    ends.push({name,foot:a,head:b});
    test('foot',name,r.x0,r.z0,a,0.08); test('head',name,r.x1,r.z1,b,0.08);
    if(r.treads) {
      for(const mesh of r.treads) {
        const v=localPoint(mesh,0,0.5,0);
        test('tread',name,v.x,v.z,v.y-getWalkGroundY(v.x,v.z),0.095);
        counts.stairs++;
      }
    } else {
      for(let u=0.04;u<r.len;u+=0.4) for(const lateral of [-0.9,0,0.9]) {
        const x=r.x0+u*r.ux-r.uz*lateral*r.hw,z=r.z0+u*r.uz+r.ux*lateral*r.hw;
        const y=hit(x,z,[r.surface]), base=hit(x,z,[r.base]), ground=hit(x,z,terrainFaces);
        test('surface',name,x,z,y-getWalkGroundY(x,z)-0.07,0.015);
        test('support',name,x,z,y-base-0.15,0.035);
        if(ground>y+0.001) faults.push({what:'buried',name,x,z,y,ground});
        counts.surface++;
      }
    }
  }
  for(const [idx,g] of GRASS_SLOPES.entries()) {
    const x=g.x0+g.dx/2,z=g.z0+g.dz/2;
    check('grass-'+idx,[[x+g.nx*(g.run+0.4),z+g.nz*(g.run+0.4)],[x-g.nx*0.4,z-g.nz*0.4]]);
    for(const t of [0.1,0.5,0.9]) for(let u=0.15;u<g.run;u+=0.4) {
      const px=g.x0+g.dx*t+g.nx*u,pz=g.z0+g.dz*t+g.nz*u;
      test('grass',idx,px,pz,hit(px,pz,[g.mesh])-getWalkGroundY(px,pz),0.01);
      counts.grass++;
    }
  }
  for (const [idx,r] of flatRoads.entries()) {
    const nx=Math.ceil(r.w/0.8), nz=Math.ceil(r.d/0.8);
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
      const x=r.x+((i+0.5)/nx-0.5)*r.w,z=r.z+((j+0.5)/nz-0.5)*r.d;
      const top=r.mesh.position.y+r.mesh.scale.y/2;
      const floor=hit(x,z,terrainFaces);
      test('paving',idx,x,z,top-floor-0.05,0.01);
      test('walk',idx,x,z,getWalkGroundY(x,z)-r.y,0.08);
      counts.flat++;
    }
  }
  for(const {cap,a,b} of railSpans) {
    cap.updateMatrix();
    for (const [side,p] of [[-0.5,a],[0.5,b]]) {
      const v=new THREE.Vector3(side,0,0).applyMatrix4(cap.matrix);
      test('beam',counts.rails,p.x,p.z,v.distanceTo(p),0.001);
    }
    counts.rails++;
  }
  check('凤凰山',hillPathPts.map(([x,z])=>[x,z]));
  for (const {name,points} of routes) check(name,points);
  const trips=walks.flatMap(w=>[w.forward,w.reverse]);
  const stairTreeHits=plantRoots.filter(([x,z,pad])=>_isOnStairCorridor(x,z,pad)).length;
  const railTreeHits=campusGreenAudit.extraTrees.filter(t=>canopyNearRail(t.x,t.z)).length;
  const stuck=trips.reduce((n,t)=>n+t.stuck.length,0), jumps=trips.reduce((n,t)=>n+t.jumps,0);
  return {passed:!stuck&&!jumps&&!stairTreeHits&&!railTreeHits&&!faults.length,counts,railTreeHits,stairTreeHits,roots:plantRoots.length,
    roads:WALK_RAMPS.filter(r=>r.kind==='road').length,flats:flatRoads.length,stairs:stairFlights.length,
    hillSteps:hillTreads.length,grass:GRASS_SLOPES.length,stuck,jumps,maxStep:Math.max(...trips.map(t=>t.maxStep)),
    faultCount:faults.length,faults,ends,walks,
    roadBuried:faults.filter(f=>f.what==='buried'||(f.what==='paving'&&f.error<0)).length,
    unsupported:faults.filter(f=>f.what==='support'||(f.what==='paving'&&f.error>0)).length};
}
function teleport(x,z,yaw=walkYaw) {
  if(typeof x==='string' && Object.prototype.hasOwnProperty.call(WALK_SPOTS,x)) {teleportWalkSpot(x);return true;}
  if(![x,z,yaw].every(Number.isFinite)||isWalkBlocked(x,z)) return false;
  walkCurY=getWalkGroundY(x,z);walkPos.set(x,walkCurY,z);walkYaw=walkYawTarget=walkAvatarYaw=yaw;
  walkTarget=null; walkMarker.visible=false; return true;
}
window.__pengxiDebug = Object.freeze({
  lod:()=>({...lod.stats(),batch:syncCampus.audit(),angles:openWindows.map(w=>w.piv.rotation.y)}),
  snow:async()=> (await import('./js/snow-audit.js?v=45')).audit(campus,snowMeshes,snowSupports),
  welcome: Object.freeze({
    open: () => (welcomeCard ? welcomeCard.open() : false),
    close: (save = true) => (welcomeCard ? welcomeCard.close(save) : false),
    reset: () => (welcomeCard ? welcomeCard.reset() : false),
    getState: () => (welcomeCard ? welcomeCard.getState() : null),
  }),
  hudFade: Object.freeze({
    getState: () => ({
      enabled: walkHudAutoFadeEnabled,
      faded: Boolean($('#stage')?.classList.contains('walk-hud-faded')),
      blocked: isWalkHudFadeBlocked(),
      idleMs: Math.round(performance.now() - walkHudLastActivityAt),
    }),
    setEnabled: (on) => {
      walkHudAutoFadeEnabled = Boolean(on);
      saveScenePrefs({ autoFade: walkHudAutoFadeEnabled });
      touchWalkHudActivity();
      syncSceneDrawerUI();
      return walkHudAutoFadeEnabled;
    },
    forceFadeForTest: (on) => {
      walkHudForceFadeTest = on === null ? null : Boolean(on);
      if (on === true) walkHudLastActivityAt = performance.now() - 5000;
      else if (on === false) walkHudLastActivityAt = performance.now();
      updateWalkHudAutoFade(performance.now());
      return Boolean($('#stage')?.classList.contains('walk-hud-faded'));
    },
    touch: () => { touchWalkHudActivity(); return true; },
  }),
  sceneDrawer: Object.freeze({
    open: () => { setSceneDrawerOpen(true); return !$('#sceneDrawer')?.hidden; },
    close: () => { setSceneDrawerOpen(false); return Boolean($('#sceneDrawer')?.hidden); },
    getPrefs: () => loadScenePrefs(),
  }),
  setWideStage: (on) => setWideStage(on),
  setTheme: (t) => setTheme(t),
  v45: Object.freeze({
    streetAudit: () => (streetLifeV45 ? streetLifeV45.audit() : null),
    hasInteriorLoaded: () => interiorModuleLoaded,
    enterInterior: (kind = 'classroom') => enterCampusInterior(kind),
    exitInterior: () => exitCampusInterior(),
    interiorState: () => (interiorCtrl ? interiorCtrl.getState() : { active: false, kind: null, indoorSnow: 0 }),
    setClassroomPose: (k) => { if (interiorCtrl) interiorCtrl.setClassroomPose(k); },
    setClassroomLights: (on) => { if (interiorCtrl) interiorCtrl.setClassroomLights(on); },
    setCanteenStep: (s) => { if (interiorCtrl) interiorCtrl.setCanteenStep(s); },
    oneDay: Object.freeze({
      start: (idx = 0) => (oneDayRoute ? oneDayRoute.start(idx) : false),
      goStop: (idx = 0) => (oneDayRoute ? oneDayRoute.goStop(idx) : null),
      pause: (p = true) => { if (oneDayRoute) oneDayRoute.pause(p); },
      takeoverWalk: () => (oneDayRoute ? oneDayRoute.takeoverWalk() : false),
      exit: (restore = true) => (oneDayRoute ? oneDayRoute.exit(restore) : false),
      auditPaths: () => (oneDayRoute ? oneDayRoute.auditPaths() : null),
      getState: () => (oneDayRoute ? oneDayRoute.getState() : null),
    }),
    rainShelterState: () => ({
      shelteringCount: walkers.filter((w) => w.isSheltering).length,
      totalWalkers: walkers.length,
    }),
  }),
  lighting: () => ({
    phase: lastLightingState ? lastLightingState.phaseName : 'init',
    hemiIntensity: Number(hemiLight.intensity.toFixed(3)),
    sunIntensity: Number(sunLight.intensity.toFixed(3)),
    envIntensity: 'environmentIntensity' in scene ? Number(scene.environmentIntensity.toFixed(3)) : null,
    counts: lightingV42 ? lightingV42.getCounts() : null,
  }),
  shadowBounds: () => ({ ...lastShadowBounds, walkOn }),
  camOccludedFix: () => (walkCamSpringArm ? walkCamSpringArm.getState() : null),
  nightFadeBatches: () => (lightingV42 ? lightingV42.getNightFadeState() : null),
  spatialAudio: () => (returnBook && returnBook.sounds ? returnBook.sounds.getState() : null),
  setSpatialAudioEnabled: (on) => (returnBook && returnBook.sounds ? returnBook.sounds.setEnabled(on) : Promise.resolve(false)),
  setBgmMuted: (muted) => {
    const b = $('#bgmMute');
    const cur = typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false;
    if (b && Boolean(muted) !== cur) b.click();
    return typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false;
  },
  isWalkBlocked: (x, z, pad = 0.45) => isWalkBlocked(x, z, pad),
  getWalkGroundY: (x, z) => getWalkGroundY(x, z),
  returnBook: () => (returnBook ? returnBook.getState() : null),
  openReturnBook: (tab = 'childhood') => { if (returnBook) returnBook.openModal(tab); },
  closeReturnBook: () => { if (returnBook) returnBook.closeModal(); },
  triggerFullEgg: () => { if (returnBook) returnBook.triggerFullEgg(); },
  exitFullEgg: () => { if (returnBook) returnBook.exitAllPhotoStates(); },
  setFantasy: (on) => {
    if (returnBook) {
      returnBook.scene.setFantasy(on);
      if (typeof animeCameos !== 'undefined' && animeCameos) animeCameos.setEnabled(on);
      returnBook.syncMenuButtons();
    }
  },
  getAnimeCameos: () => (typeof animeCameos !== 'undefined' && animeCameos ? animeCameos.getSnapshot() : null),
  focusAnimeCameo: (id, dist = 2.8, sideOffset = 0.4) => {
    if (typeof animeCameos === 'undefined' || !animeCameos) return null;
    const a = animeCameos.actors.find((x) => x.def.id === id);
    if (!a) return null;
    if (walkOn) setWalk(false);
    if (tourOn) setTour(false);
    const p = a.built.root.position;
    const yaw = a.built.root.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const localCam = new THREE.Vector3(p.x + fx * dist + rx * sideOffset, p.y + 1.32, p.z + fz * dist + rz * sideOffset).applyMatrix4(campus.matrixWorld);
    const localTgt = new THREE.Vector3(p.x, p.y + 0.92, p.z).applyMatrix4(campus.matrixWorld);
    camera.position.copy(localCam);
    controls.target.copy(localTgt);
    controls.update();
    return { id, name: a.def.name, series: a.def.series, place: a.def.place, pos: [Number(p.x.toFixed(2)), Number(p.y.toFixed(2)), Number(p.z.toFixed(2))] };
  },
  setParkourEnabled: (on) => setParkourModeEnabled(on),
  getParkourEnabled: () => parkourModeOn,
  setSpeedTier: (t) => setWalkSpeedTier(t),
  getSpeedTier: () => walkSpeedTier,
  setGradDusk: (on) => { gradDuskOn = Boolean(on); },
  getGradDusk: () => gradDuskOn,
  enterWalkAt: (x, z, yaw = -Math.PI / 2) => {
    if (!walkOn) setWalk(true, 'gate');
    walkCurY = getWalkGroundY(x, z);
    walkPos.set(x, walkCurY, z);
    walkYaw = walkYawTarget = walkAvatarYaw = yaw;
    walkPitch = walkPitchTarget = -0.15;
    walkTarget = null; walkMarker.visible = false;
  },
  multiplayer: () => multiplayerSys,
  multiplayerUI: () => multiplayerUI,
  multiplayerConfig: () => ({ ...MULTIPLAYER_CONFIG }),
  quickEmotes: () => QUICK_EMOTES.map((e) => ({ ...e })),
  auditMultiplayer: () => multiplayerSys.audit(),
  getMultiplayerState: () => multiplayerSys.getSnapshot(),
  setWalkActionForSync: ({ dx = 0, dz = 0, moving = true, sprint = false, jumpY = 0, flip = 0 } = {}) => {
    if (!walkOn) return false;
    if (dx || dz) {
      const res = resolveWalkPos(walkPos.x, walkPos.z, walkPos.x + dx, walkPos.z + dz);
      walkPos.x = res.x; walkPos.z = res.z;
      walkCurY = getWalkGroundY(walkPos.x, walkPos.z);
      walkPos.y = walkCurY;
    }
    walkAnim.move = moving ? 1 : 0;
    walkJoy.sprintReady = Boolean(sprint);
    walkJoy.sprintEnabled = true;
    walkJump.y = Math.max(0, Number(jumpY) || 0);
    walkJump.flip = Number(flip) || 0;
    if (walkJump.y > 0) walkJump.count = 3;
    return true;
  },
  hasParkour: () => Boolean(parkourSys),
  ensureParkour: () => ensureParkourReady(),
  auditParkour: () => (parkourSys ? parkourSys.audit() : null),
  getParkourState: () => {
    const hud = parkourSys ? parkourSys.getHudStats() : readParkourSavedSummary();
    let sampleGroundCoin = null, sampleCloudCoin = null, sampleBlock = null;
    if (parkourSys) {
      for (const g of parkourSys.coinGroups) {
        for (const c of g.coins) {
          if (c.collected) continue;
          if (!sampleGroundCoin && c.offsetY <= 1.2) sampleGroundCoin = { x: c.x, y: c.y, z: c.z, offsetY: c.offsetY, groundY: c.groundY, roadId: g.roadId };
          if (!sampleCloudCoin && c.offsetY >= 4.5) sampleCloudCoin = { x: c.x, y: c.y, z: c.z, offsetY: c.offsetY, groundY: c.groundY, roadId: g.roadId };
        }
      }
      const blk = parkourSys.specialBlocks.find((b) => !b.collected);
      if (blk) sampleBlock = { id: blk.id, kind: blk.kind, x: blk.x, y: blk.y, z: blk.z, offsetY: blk.offsetY, groundY: blk.groundY, roadName: blk.roadName };
    }
    return {
      hasParkour: Boolean(parkourSys),
      visible: Boolean(parkourSys && parkourSys.group.visible),
      ...hud,
      burstCount: parkourSys ? parkourSys.burstParticles.length : 0,
      dropCount: parkourSys ? parkourSys.activeDrops.length : 0,
      sampleGroundCoin,
      sampleCloudCoin,
      sampleBlock,
      collectNoticeVisible: Boolean($('#parkourCollectNotice') && !$('#parkourCollectNotice').hidden),
      collectNoticeText: $('#parkourCollectText')?.textContent || '',
      panelOpen: Boolean($('#walkParkourPanel') && !$('#walkParkourPanel').hidden),
      seal: latestPostcardSeal,
    };
  },
  parkourStep: (dt = 0.05) => { if (parkourSys && parkourSys.group.visible) parkourSys.update(dt, walkPos, walkJump.y); },
  getSnackShopState: () => ({
    ...snackShop.getDebugSnapshot(),
    coins: readParkourCoinsNow(),
    insideStore: snackShop.isInsideStore(walkPos.x, walkPos.z),
    nearby: snackShop.getNearbyContext(walkPos),
    coinTipVisible: Boolean($('#snackCoinTipPill') && !$('#snackCoinTipPill').hidden),
    coinTipText: $('#snackCoinTipText')?.textContent || '',
    panelOpen: Boolean($('#walkSnackPanel') && !$('#walkSnackPanel').hidden),
    actionBarVisible: Boolean($('#snackActionBar') && !$('#snackActionBar').hidden),
    actionBarText: $('#snackActionBar')?.textContent || '',
  }),
  snackToggleDoor: (open) => snackShop.toggleDoor(open),
  snackSetCarrier: (mode) => snackShop.setCarrierMode(mode),
  snackClaimWelcome: () => snackShop.claimWelcomeBonus(),
  snackAddCart: (id, qty = 1) => snackShop.addToCart(id, qty),
  snackBuyNow: (id, bag = 'store_bag') => snackShop.buyItemNow(id, bag),
  snackCheckout: (bag = 'store_bag') => snackShop.checkoutCart(bag),
  snackEat: (id) => snackShop.eatOwnedSnack(id),
  snackRequestGreen: () => snackShop.requestCrosswalkGreen(),
  snackStep: (dt = 0.05) => { snackShop.update(dt, dt, walkOn, walkPos, roadCars, false); updateSnackActionBar(); },
  walkMove: (dx, dz) => { const r = resolveWalkPos(walkPos.x, walkPos.z, walkPos.x + dx, walkPos.z + dz); walkPos.x = r.x; walkPos.z = r.z; walkCurY = getWalkGroundY(walkPos.x, walkPos.z, r.y); walkPos.y = walkCurY; return { x: walkPos.x, y: walkPos.y, z: walkPos.z }; },
  openSnackPanel: (tab = 'browse', zoneId = 'all') => openSnackPanel(tab, zoneId),
  getHospitalState: () => ({
    ...(hospitalSys ? hospitalSys.getDebugSnapshot(walkPos) : {}),
    nearby: hospitalSys ? hospitalSys.getNearbyContext(walkPos) : null,
    panelOpen: Boolean($('#walkHospitalPanel') && !$('#walkHospitalPanel').hidden),
    actionBarVisible: Boolean($('#hospitalActionBar') && !$('#hospitalActionBar').hidden),
    actionBarText: $('#hospitalActionBar')?.textContent || '',
  }),
  hospitalToggleDoor: (open) => (hospitalSys ? hospitalSys.toggleDoor(open) : false),
  hospitalHealPokemon: () => (hospitalSys ? hospitalSys.triggerPokemonHeal() : false),
  hospitalTreatStudent: (id = 'scrape') => (hospitalSys ? hospitalSys.triggerStudentTreatment(id, walkPos) : null),
  hospitalSimulateTired: () => (hospitalSys ? hospitalSys.simulateStudentTired() : null),
  hospitalGoFloor: (fl = 2) => teleportHospitalFloor(fl),
  openHospitalPanel: (tab = 'rescue') => openHospitalPanel(tab),
  hospitalStep: (dt = 0.05) => {
    if (hospitalSys) hospitalSys.update(dt, walkOn, walkPos, false);
    if (rescueSys) rescueSys.update(dt, walkOn, walkPos, walkAvatarYaw, false);
    if (legendaryBalls) legendaryBalls.update(dt, walkOn, false);
    updateHospitalAndBallActionBar();
  },
  rescue: Object.freeze({
    getState: () => (rescueSys ? rescueSys.getDebugSnapshot(walkPos) : null),
    spawnOnRoad: (spotIdx = null, speciesIdx = null) => (rescueSys ? rescueSys.spawnInjuredOnRoad(spotIdx, speciesIdx) : null),
    pickUp: (uid = null) => (rescueSys ? rescueSys.pickUpCritter(uid, walkPos) : { ok: false }),
    placeOnBed: (bedIdx = null) => (rescueSys ? rescueSys.placeCarriedOnBed(bedIdx) : { ok: false }),
    startInjection: (bedIdx = null) => (rescueSys ? rescueSys.startInjection(bedIdx) : { ok: false }),
    startIvDrip: (bedIdx = null) => (rescueSys ? rescueSys.startIvDrip(bedIdx) : { ok: false }),
    startPlaying: (bedIdx = null) => (rescueSys ? rescueSys.startPlayingWithRecovered(bedIdx, walkPos) : { ok: false }),
    releaseCompanion: () => (rescueSys ? rescueSys.releasePlayingCompanion() : false),
    patrol: () => (rescueSys ? rescueSys.patrolRoadInjured() : null),
    step: (dt = 0.25, times = 1) => {
      if (!rescueSys) return null;
      for (let i = 0; i < times; i++) {
        if (walkAvatarActiveEntry) {
          poseWalk(
            walkAvatarActiveEntry.parts,
            walkAnim.phase,
            walkAnim.move,
            walkAnim.run * (1 - walkAnim.air),
            walkAnim.air,
            walkJump.flip,
            walkAnim.clock,
            false,
            rescueSys.carryPoseAmt
          );
          walkAvatar.updateMatrixWorld(true);
        }
        rescueSys.update(dt, walkOn, walkPos, walkAvatarYaw, false);
        if (hospitalSys) hospitalSys.update(dt, walkOn, walkPos, false);
      }
      updateHospitalAndBallActionBar();
      syncHospitalPanel();
      return rescueSys.getDebugSnapshot(walkPos);
    },
  }),
  getLegendaryBallsState: () => (legendaryBalls ? legendaryBalls.getDebugSnapshot() : { spots: [] }),
  toggleLegendaryBall: (id, state = null) => (legendaryBalls ? legendaryBalls.toggleRelease(id, state) : false),
  legendaryMove: (id) => (legendaryBalls ? legendaryBalls.performSignatureMove(id) : false),
  legendarySimulateFatigue: () => (legendaryBalls ? legendaryBalls.simulateBattleFatigue() : null),
  getRoadCarsState: () => roadCars.map((c) => ({ lane: c.lane, dir: c.dir, z: Number(c.z.toFixed(2)), speed: Number((c.curSpeed ?? c.speed).toFixed(2)) })),
  parkourReloadState: () => { if (parkourSys) { parkourSys.state = parkourSys._loadState(); syncParkourHud(parkourSys.getHudStats(), false); } else { syncParkourHud();

/* ---------- 蓬溪中学零费用轻量多人在线同屏（默认单机冷启 0 增量，点击 #walkOnlineBtn 后按需建连） ---------- */
let multiplayerUI = null;
const multiplayerSys = new PengxiMultiplayerSystem({
  campus,
  camera,
  roles: WALK_AVATARS,
  stageEl: $('#stage'),
  labelLayer: $('#peerLabelLayer'),
  groundYAt: getWalkGroundY,
  isPointBlocked: isParkourBlocked,
  getSeasonKey: getCurrentSeasonKey,
  getLocalState: () => ({
    walkOn,
    thirdPerson: walkThirdPerson,
    roleId: walkRoleId,
    x: walkPos.x,
    y: walkCurY,
    z: walkPos.z,
    avatarYaw: walkAvatarYaw,
    moving: walkAnim.move > 0.12 || Boolean(walkTarget),
    sprinting: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    jumpY: walkJump.y,
    jumpFlip: walkJump.flip,
  }),
  teleportLocal: (tx, tz, yaw) => {
    const ok = teleport(tx, tz, yaw);
    if (ok) {
      walkPitch = walkPitchTarget = -0.14;
      walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
      updateJumpDotsUI();
      resetWalkOrbit();
    }
    return ok;
  },
  onStateChange: (snap) => {
    if (multiplayerUI) multiplayerUI.render(snap);
  },
});
campus.add(multiplayerSys.group);
multiplayerUI = new PengxiMultiplayerUI({
  system: multiplayerSys,
  walkHudEl: $('#walkHud'),
  onOpen: (panelEl) => {
    closeAllWalkSidePanels(panelEl);
  },
  onStatusHint: (msg) => showWalkToast(msg, 2800),
}); } },
  parkourReset: () => { if (parkourSys) parkourSys.resetProgress(); else { try { localStorage.removeItem('pengxi_parkour_v1'); } catch (_) {} syncParkourHud();

/* ---------- 蓬溪中学零费用轻量多人在线同屏（默认单机冷启 0 增量，点击 #walkOnlineBtn 后按需建连） ---------- */
let multiplayerUI = null;
const multiplayerSys = new PengxiMultiplayerSystem({
  campus,
  camera,
  roles: WALK_AVATARS,
  stageEl: $('#stage'),
  labelLayer: $('#peerLabelLayer'),
  groundYAt: getWalkGroundY,
  isPointBlocked: isParkourBlocked,
  getSeasonKey: getCurrentSeasonKey,
  getLocalState: () => ({
    walkOn,
    thirdPerson: walkThirdPerson,
    roleId: walkRoleId,
    x: walkPos.x,
    y: walkCurY,
    z: walkPos.z,
    avatarYaw: walkAvatarYaw,
    moving: walkAnim.move > 0.12 || Boolean(walkTarget),
    sprinting: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    jumpY: walkJump.y,
    jumpFlip: walkJump.flip,
  }),
  teleportLocal: (tx, tz, yaw) => {
    const ok = teleport(tx, tz, yaw);
    if (ok) {
      walkPitch = walkPitchTarget = -0.14;
      walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
      updateJumpDotsUI();
      resetWalkOrbit();
    }
    return ok;
  },
  onStateChange: (snap) => {
    if (multiplayerUI) multiplayerUI.render(snap);
  },
});
campus.add(multiplayerSys.group);
multiplayerUI = new PengxiMultiplayerUI({
  system: multiplayerSys,
  walkHudEl: $('#walkHud'),
  onOpen: (panelEl) => {
    closeAllWalkSidePanels(panelEl);
  },
  onStatusHint: (msg) => showWalkToast(msg, 2800),
}); } },
  setWalkJumpY: (y) => { walkJump.y = Math.max(0, Number(y) || 0); },
  toggleParkourPanel: (open = null) => toggleParkourPanel(open),
  openContribute: (opts) => openPengxiContribute(opts),
  closeContribute: () => closeContributeModal(),
  openAbout: () => (window.__pengxiOpenAbout ? window.__pengxiOpenAbout() : false),
  closeAbout: () => (window.__pengxiCloseAbout ? window.__pengxiCloseAbout() : false),
  alumni: () => ensureAlumniCtrl(),
  getMetrics:()=>({drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,jsHeap:performance.memory?.usedJSHeapSize/1048576 || null,
    mode:getCampusMode(),walkPos:{x:walkPos.x,y:walkPos.y,z:walkPos.z},groundY:getWalkGroundY(walkPos.x,walkPos.z)}),
  auditTerrainAndRoads,teleport,getCollisionCount:()=>walkColliders.length,
  groundY:getWalkGroundY,
  getMode: () => getCampusMode(),
  switchMode: (m, opts) => switchCampusMode(m, opts),
  finishTourToWalk: () => finishTourToWalk(),
  setTourPaused: (v) => { if (tourOn) { tourPaused = Boolean(v); updateTourBar(); } },
  setWalkClean: (on) => setWalkClean(on),
  setWalkMoreOpen: (open) => setWalkMoreOpen(open),
  setWalkHelpOpen: (open) => setWalkHelpOpen(open),
  getUiState: () => ({
    mode: getCampusMode(),
    tourPaused,
    walkOn,
    clean: Boolean($('#stage')?.classList.contains('hud-clean')),
    dockVisible: Boolean($('#walkDock') && !$('#walkDock').hidden),
    moreOpen: Boolean($('#walkMoreMenu') && !$('#walkMoreMenu').hidden),
    helpOpen: Boolean($('#walkHelpCard') && !$('#walkHelpCard').hidden),
    modeNoticeVisible: Boolean($('#modeNotice') && !$('#modeNotice').hidden),
    modeNoticeExpanded: Boolean($('#modeNoticeCard') && !$('#modeNoticeCard').hidden),
    npcPillVisible: Boolean($('#walkNpcPill') && !$('#walkNpcPill').hidden),
    npcModalVisible: Boolean($('#walkNpcModal') && !$('#walkNpcModal').hidden),
    mapOpen,
    role: walkRoleId,
    gender: getActiveWalkRole().gender,
    spot: walkActiveSpot,
  }),

  setCam: (lx, ly, lz, tx, ty, tz) => { if (walkOn) setWalk(false); setTour(false, true); camera.position.copy(toWorld(lx, ly, lz)); controls.target.copy(toWorld(tx, ty, tz)); controls.update(); },
  setTime: (day, min) => { setDay(day, false); simMin = min; lastClockStr = ''; updateClockUI(simMin); },
  setWeather: (m) => setWeather(m, true),
  setWalk: (on, spot) => setWalk(on, spot),
  setWalkPose: (x, z, yaw, pitch = -0.16) => { walkCurY = getWalkGroundY(x, z); walkPos.set(x, walkCurY, z); walkYaw = walkYawTarget = walkAvatarYaw = yaw; walkPitch = walkPitchTarget = pitch; walkTarget = null; walkMarker.visible = false; },
  setWalkView: (tp) => setWalkViewMode(tp),
  setWalkRole: (id) => setWalkRole(id, false),
  getWalkRole: () => ({ id: walkRoleId, ...getActiveWalkRole() }),
  getWalkRoles: () => WALK_AVATARS.map((r) => ({ id: r.id, group: r.group, label: r.label, speedMult: r.speedMult, isTeacher: r.isTeacher })),
  triggerJump: () => triggerWalkJump(),
  toggleOrbit: () => toggleWalkOrbit(),
  resetOrbit: () => resetWalkOrbit(),
  setSprintEnabled: (v) => { walkJoy.sprintEnabled = Boolean(v); if (window.__syncSprintChip) window.__syncSprintChip(); },
  openNpc: (id) => {
    if (id === duelRefNpc.id) { openDuelNpcDialog(); return true; }
    const n = WALK_NPCS.find((x) => x.id === id);
    if (n) openNpcDialog(n, false);
    return Boolean(n);
  },
  getDuelReferee: () => ({ id: duelRefNpc.id, name: duelRefNpc.name, place: duelRefNpc.place, x: duelRefNpc.x, z: duelRefNpc.z, y: Number(duelRefNpc.groundY.toFixed(2)), dialogVisible: Boolean(duelNpcDialogEl && !duelNpcDialogEl.hidden) }),
  auditNpcs: () => ({
    total: WALK_NPCS.length,
    met: metNpcs.size,
    metIds: [...metNpcs],
    nearCount: WALK_NPCS.filter((n) => n.isNear).length,
    blocked: WALK_NPCS.filter((n) => isWalkBlocked(n.x, n.z, 0.35)).map((n) => n.id),
    list: WALK_NPCS.map((n) => ({ id: n.id, name: n.name, x: n.x, z: n.z, y: Number(n.groundY.toFixed(2)), isNear: n.isNear, waveAmt: Number(n.waveAmt.toFixed(2)), met: metNpcs.has(n.id) })),
    seal: latestPostcardSeal,
  }),
  setConstructionPhase: (sec) => { constructionSite.phase = sec % constructionSite.cycleSec; },
  getConstructionState: () => ({
    phase: Number(constructionSite.phase.toFixed(2)),
    cabYaw: Number((constructionSite.cab?.rotation.y || 0).toFixed(3)),
    boomRx: Number((constructionSite.boom?.rotation.x || 0).toFixed(3)),
    stickRx: Number((constructionSite.stick?.rotation.x || 0).toFixed(3)),
    bucketRx: Number((constructionSite.bucket?.rotation.x || 0).toFixed(3)),
    sandLoadVisible: Boolean(constructionSite.sandLoad?.visible),
    rollerX: Number((constructionSite.roller?.position.x || 0).toFixed(2)),
  }),
  setJoy: (x, y) => { walkJoy.active = Math.hypot(x, y) > 0.05; walkJoy.x = x; walkJoy.y = y; if (!walkOn && walkJoy.active) { if (tourOn) setTour(false, true); } },
  getCam: () => ({ cam: [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))], tgt: [Number(controls.target.x.toFixed(2)), Number(controls.target.y.toFixed(2)), Number(controls.target.z.toFixed(2))] }),
  getWalkState: () => ({
    walkOn, walkThirdPerson, x: Number(walkPos.x.toFixed(2)), y: Number(walkCurY.toFixed(2)), z: Number(walkPos.z.toFixed(2)),
    yaw: Number(walkYaw.toFixed(4)), avatarYaw: Number(walkAvatarYaw.toFixed(4)), pitch: Number(walkPitch.toFixed(4)),
    yawTarget: Number(walkYawTarget.toFixed(4)), pitchTarget: Number(walkPitchTarget.toFixed(4)),
    holdSec: Number(walkJoy.holdSec.toFixed(2)), sprintReady: walkJoy.sprintReady, sprintEnabled: walkJoy.sprintEnabled,
    sprintMult: 3.0,
    isSprint3x: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    isSprint4x: Boolean(walkJoy.sprintReady && walkJoy.sprintEnabled),
    runAnim: Number(walkAnim.run.toFixed(2)),
    jumpCount: walkJump.count, jumpY: Number(walkJump.y.toFixed(2)), jumpFlip: Number(walkJump.flip.toFixed(2)),
    orbitState: !walkOrbit ? 'idle' : (walkOrbit.returnAngle !== undefined ? 'returning' : (walkOrbit.paused ? 'paused' : 'playing')),
    orbitAngle: Number((walkOrbit?.angle || 0).toFixed(3)),
    camHeightAboveGround: Number((camera.position.y - walkCurY).toFixed(2)),
    metNpcs: metNpcs.size, totalNpcs: WALK_NPCS.length, role: walkRoleId,
    nearby: walkNearbyRef?.title || null,
  }),
  setMapOpen: (on) => setMapOpen(on),
  setNavGoal: (name, x, z) => setActiveNav(name ? { name, x, z } : null),
  goTour: (idx, instant = true) => { goTourStop(idx, true, instant); tourElapsed = tourFlyDur + 0.5; },
  getTourInfo: () => ({ tourOn, tourIdx, total: TOUR_STOPS.length, name: TOUR_STOPS[tourIdx]?.name, weatherMode, weatherManual, schedule: [...TOUR_SEASON_SCHEDULE] }),
  setWeatherMenuOpen: (on) => setWeatherMenuOpen(on),
  setPeriodMenuOpen: (on) => setPeriodMenuOpen(on),
  setHeaderMoreOpen: (on) => setHeaderMoreOpen(on),
  unlockStamp: () => checkPhotoStampUnlock(),
  getSoccerState: () => ({ ball: [Number(soccerMatch.bx.toFixed(2)), Number(soccerMatch.bz.toFixed(2))], mode: soccerMatch.mode, carrier: soccerMatch.carrier, players: soccerPlayers.length }),
  setPins: (v) => { pinsVisible = v; $('#pinsBtn').classList.toggle('active', v); if (!v) pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); },
  showView,
  stats: () => ({
    clickable: clickableMeshes.length, pins: pinRegistry.length, photos: PHOTOS.length,
    snowMeshes: snowMeshes.length, foliageItems: foliageItems.length, walkColliders: walkColliders.length,
    openWindows: openWindows.length, buildingDoors: buildingDoors.length,
    walkingPeople: walkingPeople.length, stamps: unlockedStamps.size, mapOpen,
    hillTrees: campusGreenAudit.hillTrees, hillShrubs: campusGreenAudit.hillShrubs,
    extraTrees: campusGreenAudit.extraTrees.length, extraBushes: campusGreenAudit.extraBushes.length,
    blossomClusters: campusGreenAudit.blossomClusters,
    glGeos: renderer.info.memory.geometries, glTexs: renderer.info.memory.textures,
    glCalls: renderer.info.render.calls, glTris: renderer.info.render.triangles, isMobile: IS_MOBILE, weatherMode, seasonShowcaseOn, walkOn, simDay, simMin,
  }),
  getRealismV41State: () => (realismV41 ? realismV41.getState() : null),
  setCameraLocalPose: (cx, cy, cz, tx, ty, tz) => {
    if (walkOn) setWalk(false);
    if (tourOn) setTour(false);
    const camW = new THREE.Vector3(cx, cy, cz).applyMatrix4(campus.matrixWorld);
    const tgtW = new THREE.Vector3(tx, ty, tz).applyMatrix4(campus.matrixWorld);
    camera.position.copy(camW);
    controls.target.copy(tgtW);
    controls.update();
    return true;
  },
  auditGreenery: () => JSON.parse(JSON.stringify(campusGreenAudit)),
});

const syncCampus = batchCampus(campus, walkAvatar, edgeMat);
const lod = buildingLOD(campus,IS_MOBILE,_lodHideNodes);

// v41 全量写实着色器与水岸/山岩 0 纹理生态总装（置于 batchCampus 之后，自动覆盖所有合批网格与四季材质！）
realismV41 = installCampusRealismV41({
  world,
  campus,
  gardenGroup,
  phoenixHill,
  getTerrainY,
  getHillHeight,
  plantAllowed,
  isMobile: IS_MOBILE,
  skyUniforms,
  seasonMats: [
    { mat: springLeafMats, kind: 'foliage' },
    { mat: summerLeafMats, kind: 'foliage' },
    { mat: autumnLeafMats, kind: 'foliage' },
    { mat: winterLeafMats, kind: 'foliage' },
    { mat: Object.values(grassSeasonMats), kind: 'grass' },
    { mat: Object.values(hillSeasonMats).flat(), kind: 'hill' },
  ],
});

// v42 电影光影、接地影、夜景暖光晕池、校名洗墙、22:00 逐栋熄灯、凤凰山晨雾与防遮挡相机总装（strictly +0 WebGL textures）
lightingV42 = installLightingAndAtmosphereV42({
  campus,
  getGroundY: getWalkGroundY,
  lampSpots,
  carSpots: [
    ...[48, 56, 64, 72, 80, 88].map((px) => [px, -26.2, Math.PI / 2]),
    ...[50, 56, 62, 92, 98, 104].map((px) => [px, -78.4, Math.PI / 2]),
    ...[-84, -89.5, -95, -100.5].map((pz) => [136.5, pz, Math.PI]),
  ],
  benchSpots: [
    ...[48, 72, 120, 138].map((bx) => [bx, -22.8, 0]),
    ...[-74, -52, -16, 8].map((bz) => [-101.6, bz, Math.PI / 2]),
  ],
  signWashTargets,
  teachingBatches: teachingWinBatches,
  dormWinMats,
  isMobile: IS_MOBILE,
});
walkCamSpringArm = createWalkCameraSpringArm({
  canopyObstructions,
  isWalkBlocked,
  getGroundY: getWalkGroundY,
});

// v45 学苑路周边街区、蓬溪城东天际线剪影与校园生活烟火气微景（严格 0 新增纹理，挂于 batchCampus 之后防误合批）
streetLifeV45 = installStreetAndCampusLifeV45({
  campus,
  getGroundY: getWalkGroundY,
  isWalkBlocked,
  buildingDoors,
  Y_PLAZA,
  Y_AUX,
  Y_LIFE,
  GROUND_Y,
});

// v45 按需动态加载真三维室内（文昌高三教室 / 沁馨苑高台食堂）：冷启 0 加载、退出 100% dispose 零泄漏 + 2s 防重入冷却
async function ensureInteriorController() {
  if (interiorCtrl) return interiorCtrl;
  if (!interiorInitPromise) {
    interiorInitPromise = import('./js/campus-interiors-v45.js?v=45').then(({ createCampusInteriorController }) => {
      interiorModuleLoaded = true;
      interiorCtrl = createCampusInteriorController({
        stageEl: $('#stage'),
        renderer,
        getWeather: () => weatherMode,
        getSimMin: () => simMin,
        showToast: (msg, ms) => showWalkToast(msg, ms),
        onStateChange: ({ active, kind, exitedKind }) => {
          const stg = $('#stage');
          if (stg) stg.classList.toggle('in-interior', Boolean(active));
          const ipb = $('#interiorPromptBar');
          if (active && ipb) { ipb.hidden = true; interiorPromptKind = ''; }
          if (!active) {
            interiorExitCooldownUntil = performance.now() + 2000;
            if (exitedKind === 'classroom') {
              walkCurY = getWalkGroundY(18.5, -38.0);
              walkPos.set(18.5, walkCurY, -38.0);
              walkYaw = walkYawTarget = walkAvatarYaw = Math.PI * 0.5;
            } else if (exitedKind === 'canteen') {
              walkCurY = getWalkGroundY(-154.0, -118.2);
              walkPos.set(-154.0, walkCurY, -118.2);
              walkYaw = walkYawTarget = walkAvatarYaw = 0;
            }
          }
        },
      });
      return interiorCtrl;
    });
  }
  return interiorInitPromise;
}

async function enterCampusInterior(kind = 'classroom') {
  const ctrl = await ensureInteriorController();
  if (!ctrl) return false;
  closeAllWalkSidePanels();
  return ctrl.enter(kind);
}
function exitCampusInterior() {
  if (!interiorCtrl) return false;
  return interiorCtrl.exit(false);
}

// v45 蓬溪专属旗舰剧情路线：「重返蓬中一天」（7 站沉浸调度 + 无损状态恢复）
oneDayRoute = createOneDayRouteController({
  stageEl: $('#stage'),
  isWalkBlocked,
  captureSnapshot: () => ({
    mode: getCampusMode(),
    simDay,
    simMin,
    weatherMode,
    weatherManual,
    paused,
    walkPos: [walkPos.x, walkPos.z],
    walkYaw,
    walkPitch,
  }),
  restoreSnapshot: (snap) => {
    if (interiorCtrl && interiorCtrl.getState().active) interiorCtrl.exit(true);
    simDay = snap.simDay;
    simMin = snap.simMin;
    paused = snap.paused;
    setDay(snap.simDay, false);
    setWeather(snap.weatherMode, snap.weatherManual);
    lastClockStr = '';
    updateClockUI(simMin);
    if (snap.mode === 'walk') {
      setWalk(true, 'gate');
      walkCurY = getWalkGroundY(snap.walkPos[0], snap.walkPos[1]);
      walkPos.set(snap.walkPos[0], walkCurY, snap.walkPos[1]);
      walkYaw = walkYawTarget = walkAvatarYaw = snap.walkYaw;
      walkPitch = walkPitchTarget = snap.walkPitch;
    } else if (snap.mode === 'tour') {
      switchCampusMode('tour');
    } else {
      switchCampusMode('overview');
    }
  },
  applyStopState: (st) => {
    if (interiorCtrl && interiorCtrl.getState().active) interiorCtrl.exit(true);
    if (!walkOn) setWalk(true, 'gate');
    setWeather(st.weather || 'sunny', true);
    simDay = 3;
    simMin = st.simMin;
    lastClockStr = '';
    updateClockUI(simMin);
    walkCurY = getWalkGroundY(st.pos[0], st.pos[1]);
    walkPos.set(st.pos[0], walkCurY, st.pos[1]);
    walkYaw = walkYawTarget = walkAvatarYaw = st.yaw;
    walkPitch = walkPitchTarget = st.pitch || -0.06;
    walkTarget = null;
    walkMarker.visible = false;
  },
  enterInterior: (kind) => enterCampusInterior(kind),
  onTakeoverWalk: () => {
    if (!walkOn) setWalk(true, 'gate');
  },
  showToast: (msg, ms) => showWalkToast(msg, ms),
});

// 蓬中 v33 返校手记、20位校园童年伙伴、怀昔园班级小菜园与写实萌宠总装（挂于 batchCampus 之后防误合批）
const returnBook = installPengxiReturnBook({
  campus,
  camera,
  hudEl: $('#walkHud'),
  getGroundY: getWalkGroundY,
  isBlocked: isWalkBlocked,
  getWalkPos: () => walkPos,
  getWalkYaw: () => walkYaw,
  isWalkOn: () => walkOn,
  getWeather: () => weatherMode,
  getSimMin: () => simMin,
  isIndoor: (x, z) => Boolean(
    (interiorCtrl && interiorCtrl.getState().active) ||
    (snackShop && snackShop.isInsideStore(x, z)) ||
    (hospitalSys && hospitalSys.isInsideBuilding(x, z))
  ),
  isMuted: () => (typeof window.__pengxiBgmMuted === 'function' ? window.__pengxiBgmMuted() : false),
  enterWalkAndTeleport: (x, z, yaw = -Math.PI / 2) => {
    if (!walkOn) setWalk(true, 'gate');
    walkCurY = getWalkGroundY(x, z);
    walkPos.set(x, walkCurY, z);
    walkYaw = walkYawTarget = walkAvatarYaw = yaw;
    walkPitch = walkPitchTarget = -0.15;
    walkTarget = null;
    walkMarker.visible = false;
  },
  setWalkPose: (x, z, yaw, pitch = -0.12) => {
    walkCurY = getWalkGroundY(x, z);
    walkPos.set(x, walkCurY, z);
    walkYaw = walkYawTarget = walkAvatarYaw = yaw;
    walkPitch = walkPitchTarget = pitch;
    walkTarget = null;
    walkMarker.visible = false;
  },
  setActiveNav: (goal) => {
    if (!goal) { setActiveNav(null); return; }
    setActiveNav({ name: goal.name, x: goal.tx ?? goal.x, z: goal.tz ?? goal.z });
  },
  openSpotPhotos: (name, filterKey, note) => {
    const fn = F[filterKey] || F.gate;
    const list = fn ? fn() : PHOTOS;
    openDrawer(`${name} · 校园实拍`, list, `共 ${list.length} 幅校园实拍与档案`, note || '');
  },
  openPostcard: (defaultTo3d, opts) => {
    if (window.__pengxiOpenPostcard) window.__pengxiOpenPostcard(defaultTo3d, opts);
  },
  setGradDusk: (on) => { gradDuskOn = Boolean(on); },
  isGradDusk: () => gradDuskOn,
  getSpeedTier: () => walkSpeedTier,
  setSpeedTier: (t) => setWalkSpeedTier(t),
  getParkourEnabled: () => parkourModeOn,
  setParkourEnabled: (on) => setParkourModeEnabled(on),
  showToast: (msg, ms) => showWalkToast(msg, ms),
});
returnBook.syncMenuButtons();

// 蓬中 v34 热门动漫主角校园彩蛋（21 位四级台地主干道巡游 + 樱木花道室外篮球场实战 + 越前龙马田径场南红区网球实战，0 新增纹理）
const animeCameos = new PengxiAnimeCameos({
  campus,
  initialEnabled: returnBook.getState().fantasy,
  isBlocked: (x, z, pad = 0.32) => isWalkBlocked(x, z, pad),
  groundYAt: getWalkGroundY,
  getWeather: () => weatherMode,
});
returnBook.attachAnimeCameos(animeCameos);

// 应用场景控制抽屉持久化偏好（非 URL 覆写项）
if (typeof initScenePrefs.fantasy === 'boolean') {
  returnBook.scene.setFantasy(initScenePrefs.fantasy);
  animeCameos.setEnabled(initScenePrefs.fantasy);
  returnBook.syncMenuButtons();
}
if (typeof initScenePrefs.pins === 'boolean' && !new URLSearchParams(window.location.search).has('pins')) {
  pinsVisible = initScenePrefs.pins;
  $('#pinsBtn')?.classList.toggle('active', pinsVisible);
  if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
}
syncSceneDrawerUI();

// v44 首访轻量「我的蓬中时光」欢迎卡 & 双氛围直达分流（带分享参数直链免打扰）
welcomeCard = installWelcomeCard({
  onRealisticWalk: () => {
    returnBook.scene.setFantasy(false);
    animeCameos.setEnabled(false);
    saveScenePrefs({ fantasy: false });
    returnBook.syncMenuButtons();
    syncSceneDrawerUI();
    showView('campus');
    switchCampusMode('walk', { spot: 'gate' });
  },
  onHistoryOrAlbum: (era) => {
    if (era === 'pre1990' || era === '1990_2005') {
      showView('history');
      setTimeout(() => document.getElementById('thenNowSection')?.scrollIntoView({ behavior: 'smooth' }), 160);
    } else {
      showView('timeline');
    }
  },
  onFunExplore: () => {
    returnBook.scene.setFantasy(true);
    animeCameos.setEnabled(true);
    saveScenePrefs({ fantasy: true });
    returnBook.syncMenuButtons();
    syncSceneDrawerUI();
    showView('campus');
    switchCampusMode('walk', { spot: 'gate' });
    showWalkToast('已开启校园趣味探索：去逛零食有鸣、医院救助或操场演武吧！', 3800);
  },
  onSkip: () => {},
});

if ($('#walkReturnBtn')) $('#walkReturnBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  closeAllWalkSidePanels();
  returnBook.openModal('childhood');
});
if ($('#walkChildhoodToggleBtn')) $('#walkChildhoodToggleBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const next = !returnBook.getState().fantasy;
  returnBook.scene.setFantasy(next);
  animeCameos.setEnabled(next);
  try { localStorage.setItem('pengxi_childhood_on', next ? '1' : '0'); } catch (_) {}
  returnBook.syncMenuButtons();
  setWalkMoreOpen(false);
  showWalkToast(next ? '✨ 已开启童年奇遇（全校 43 位校园童年伙伴）' : '已关闭童年奇遇，恢复纯粹写实校园');
});
if ($('#walkFullEggBtn')) $('#walkFullEggBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  setWalkMoreOpen(false);
  returnBook.triggerFullEgg();
});
if ($('#walkParkourToggleBtn')) $('#walkParkourToggleBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const next = !parkourModeOn;
  setParkourModeEnabled(next);
  setWalkMoreOpen(false);
  showWalkToast(next ? '🪙 已开启校园跑酷彩蛋，去四级台地吃金币吧！' : '已切回安静逛校园（跑酷金币与图鉴进度永久保留）');
});
const duel = installDuel({
  renderer,
  scene,
  campus,
  syncCampus,
  resize,
  walkKeys,
  origin: new THREE.Vector3(SOCCER_CX, GROUND_Y + 1.45, SOCCER_CZ),
  hidden: [
    mondayCeremonyGroup,
    soccerBall,
    ...soccerPlayers.map((p) => p.g),
    petalMesh,
    leafMesh,
    snowFlakeMesh,
    rainLines,
    lightningBolt,
    walkAvatar,
    duelRefNpc.mesh,
    duelRefNpc.ring,
    duelRefNpc.outerRing,
  ],
  captureCampusState: () => {
    closeDuelNpcDialog();
    if (duelRefNpc.badgeEl) duelRefNpc.badgeEl.style.display = 'none';
    return {
      camPos: camera.position.clone(),
      target: controls.target.clone(),
      fov: camera.fov,
      tourOn,
      walkOn,
      paused,
    };
  },
  restoreCampusState: (st) => {
    if (!st) return;
    camera.position.copy(st.camPos);
    controls.target.copy(st.target);
    camera.fov = st.fov;
    camera.updateProjectionMatrix();
    controls.update();
    tourOn = st.tourOn;
    paused = st.paused;
    updateTourBar();
  },
});
let lastNow = performance.now(), animMs = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
  if (duel.draw(now)) return;
  const dtSim = paused ? 0 : dt * speedMult;
  animMs += dtSim * 1000;
  if (!paused) { simMin += dtSim * 0.9; if (simMin >= 1380) { simMin = 420; setDay(simDay + 1, false); } }
  updateClockUI(simMin);

  // 电影感开屏：前 13 秒边高空导览边自动流转五态四季过场，随后柔滑回落盛夏（周二留雷雨）
  if (seasonShowcaseOn && tourOn && !walkOn && $('#view-campus').classList.contains('active')) {
    seasonShowcaseElapsed += dt;
    const step = Math.floor(seasonShowcaseElapsed / SHOWCASE_STEP_SEC);
    if (step >= SHOWCASE_SEQ.length) {
      seasonShowcaseOn = false; seasonShowcaseStep = -1;
      if (!weatherManual) setWeather(simDay === 2 ? 'rain' : 'sunny', false);
      updateTourBar();
    } else if (step !== seasonShowcaseStep) {
      seasonShowcaseStep = step; setWeather(SHOWCASE_SEQ[step], false); updateTourBar();
    }
  }

  const sk = skyAt(simMin);
  const isRain = weatherMode === 'rain', isBlossom = weatherMode === 'blossom', isAutumn = weatherMode === 'autumn', isSnow = weatherMode === 'snow';
  if (lightningFlash > 0) { lightningFlash = Math.max(0, lightningFlash - dt * 4.2); }

  // v42 集中式四时段电影光影矩阵（统一单向日影 + 拉开受光暖金/背光青冷立体反差）
  const lt = computeLightingV42({
    simMin,
    weatherMode,
    gradDuskOn,
    isMobile: IS_MOBILE,
    lightningFlash,
    sk,
  });
  lastLightingState = lt;
  const { isNight, dusk, nightK, golden, sunRelX, sunRelY, sunRelZ } = lt;

  if (!walkOn) sunLight.position.set(sunRelX, sunRelY, sunRelZ);

  skyUniforms.uZenith.value.copy(lt.zenith);
  skyUniforms.uHorizon.value.copy(lt.horizon);
  skyUniforms.uGround.value.copy(skyUniforms.uHorizon.value).multiplyScalar(0.84);
  scene.background.copy(skyUniforms.uHorizon.value);
  scene.fog.color.copy(skyUniforms.uHorizon.value);
  const clarity = IS_MOBILE ? 1.06 : 1.24;
  scene.fog.near = (isRain ? 250 : isSnow ? 320 : 410) * clarity;
  scene.fog.far = (isRain ? 800 : isSnow ? 920 : 1080) * clarity;
  skyUniforms.uSunDir.value.set(sunRelX, sunRelY, sunRelZ).normalize();
  skyUniforms.uSunCol.value.setHex(lt.sunColHex);
  skyUniforms.uSunPower.value = (1 - nightK) * (isRain ? 0.14 : (isSnow ? 0.38 : 0.96));
  skyUniforms.uCloudAlpha.value = isRain ? (0.82 * (1 - nightK * 0.45)) : (isSnow ? 0.64 : (0.44 * (1 - nightK * 0.78)));
  skyUniforms.uCloudTint.value.setHex(isRain ? 0x627280 : (golden > 0.25 ? 0xFFDFB8 : (nightK > 0.5 ? 0x1F2E49 : 0xFFFFFF)));
  skyUniforms.uTime.value = now * 0.001;
  skyDome.position.copy(camera.position); nightSkyGroup.position.copy(camera.position);

  sunLight.color.setHex(lt.sunHex);
  sunLight.intensity = lt.sunIntensity;
  hemiLight.color.setHex(lt.hemiSkyHex);
  hemiLight.groundColor.setHex(lt.hemiGndHex);
  hemiLight.intensity = lt.hemiIntensity;
  if ('environmentIntensity' in scene) scene.environmentIntensity = lt.envIntensity;

  // 水面微波、雷雨雨滴与写实气候着色器联动
  if (dtSim > 0) waterSharedTime.value += dt;
  for (let i = 0; i < waterReflectMats.length; i++) {
    const u = waterReflectMats[i].uniforms;
    u.uFogCol.value.copy(scene.fog.color); u.uFogNear.value = scene.fog.near; u.uFogFar.value = scene.fog.far;
    if (u.uRain) u.uRain.value = isRain ? 1.0 : 0.0;
    if (u.uNight) u.uNight.value = nightK;
  }
  if (realismV41) {
    realismV41.update({ nowSec: now * 0.001, weatherMode, nightK, fogCol: scene.fog.color });
  }

  // 夜晚分级闪烁星空与皎洁明月
  const starVis = (isRain || isSnow) ? 0 : clamp01((simMin - 1140) / 48);
  starMat.opacity = starVis * 0.78 * (0.86 + 0.14 * Math.sin(now * 0.0024));
  starBrightMat.opacity = starVis * 0.94 * (0.82 + 0.18 * Math.cos(now * 0.0033));
  const moonAppear = clamp01((simMin - 1125) / 45);
  moonDiscMat.opacity = isRain ? 0 : (isSnow ? moonAppear * 0.28 : moonAppear * 0.96);
  moonHaloMat.opacity = isRain ? 0 : (isSnow ? moonAppear * 0.24 : moonAppear * 0.72);
  moonDisc.visible = moonDiscMat.opacity > 0.01; moonHalo.visible = moonHaloMat.opacity > 0.01;

  const glow = isNight ? clamp01((simMin - 1100) / 55) : 0;
  if (lightingV42) {
    lightingV42.update({
      nowSec: now * 0.001,
      simMin,
      simDay,
      weatherMode,
      nightK,
      morningK: lt.morningK,
      cameraHeight: camera.position.y,
    });
  } else {
    teachingWinMats.forEach((m) => { m.emissiveIntensity = glow * (simDay === 6 ? 0.15 : 0.88) + (isRain && !isNight ? 0.24 : 0); });
    dormWinMats.forEach((m) => { m.emissiveIntensity = glow * 0.92; });
  }
  if (streetLifeV45) streetLifeV45.update(weatherMode, isNight);
  if (oneDayRoute) oneDayRoute.update(dt);
  if (interiorCtrl && interiorCtrl.getState().active) {
    if ($('#view-campus').classList.contains('active')) interiorCtrl.updateAndRender(dt);
    return;
  }
  lampMats.forEach((m) => { m.emissiveIntensity = Math.max(glow * 1.6, isRain ? 0.6 : 0); });
  const haloOp = Math.max(glow * 0.34, isRain ? 0.16 : 0);
  lampHalos.forEach((hm) => { hm.opacity = haloOp; hm.visible = haloOp > 0; });
  lampLights.forEach((l) => { l.intensity = Math.max(glow * 18, isRain ? 4.5 : 0); });
  carHeadMats.forEach((m) => { m.emissiveIntensity = Math.max(glow * 1.8, isRain ? 0.9 : 0); });
  carTailMats.forEach((m) => { m.emissiveIntensity = Math.max(glow * 1.2, isRain ? 0.8 : 0); });

  // 树木摇曳、水面浮叶与凤凰山盘旋飞鸟
  {
    const secT = now * 0.001;
    if (!paused) {
      for (let i = 0; i < waterFloaters.length; i++) {
        const wf = waterFloaters[i]; if (!wf.mesh.visible) continue;
        wf.mesh.position.x = wf.bx + Math.sin(secT * 0.65 + wf.phase) * 0.22;
        wf.mesh.position.z = wf.bz + Math.cos(secT * 0.52 + wf.phase) * 0.20;
        wf.mesh.rotation.y += dt * 0.22;
      }
    }
    const windGust = isRain ? (0.65 + 0.35 * Math.sin(secT * 2.8) * Math.cos(secT * 1.3)) : 0.14;
    const swayAmp = isRain ? 0.075 * windGust : (isSnow ? 0.016 : 0.010);
    for (let i = 0; i < swayTrees.length; i++) {
      const st = swayTrees[i];
      st.g.rotation.z = Math.sin(secT * (isRain ? 3.6 : 1.3) + st.phase) * swayAmp * st.amp + (isRain ? 0.028 : 0);
    }
    const hideBirds = isRain || nightK > 0.55;
    for (let i = 0; i < skyBirds.length; i++) {
      const b = skyBirds[i], vis = !hideBirds && (!isSnow || b.winterKeep);
      b.g.visible = vis; if (!vis) continue;
      if (!paused) b.angle += b.speed * dt;
      const a = b.angle;
      b.g.position.set(b.cx + Math.cos(a) * b.rx, b.baseY + Math.sin(a * 2 + b.flapPhase) * 2.6, b.cz + Math.sin(a) * b.rz);
      b.g.rotation.y = Math.atan2(-Math.sin(a) * b.rx * b.speed, Math.cos(a) * b.rz * b.speed);
      const flap = Math.sin(secT * b.flapSpeed + b.flapPhase) * 0.58 * (Math.sin(secT * 0.72 + b.flapPhase) > -0.25 ? 1.0 : 0.12);
      b.lw.rotation.z = flap; b.rw.rotation.z = -flap;
    }
  }

  // 怀昔园 14 条锦鲤悠然游弋 + 假山三叠飞瀑白浪涟漪（冬雪冰封自动隐藏）
  {
    const secT = now * 0.001, waterOpen = !isSnow;
    for (let i = 0; i < pondKoi.length; i++) {
      const k = pondKoi[i]; k.g.visible = waterOpen; if (!waterOpen) continue;
      if (dtSim > 0) k.ang += k.spd * dtSim;
      const nx = k.cx + Math.cos(k.ang) * k.rx, nz = k.cz + Math.sin(k.ang) * k.rz;
      const vx = -Math.sin(k.ang) * k.rx * k.spd, vz = Math.cos(k.ang) * k.rz * k.spd;
      k.g.position.set(nx, 0.30, nz); k.g.rotation.y = Math.atan2(vx, vz) + Math.sin(secT * 8 + i) * 0.14;
    }
    for (let i = 0; i < waterfallRings.length; i++) {
      const wr = waterfallRings[i]; wr.mesh.visible = waterOpen; if (!waterOpen) continue;
      const p = (secT * 0.95 + wr.phase) % 1;
      const sc = 0.65 + p * 2.1;
      wr.mesh.scale.set(sc, sc, 1); wr.mesh.material.opacity = (1 - p) * 0.62;
    }
  }

  // 全校两处 6 面五星红旗与校旗真实行波迎风飘扬 + 周一足球场庄严升旗仪式！
  {
    const secT = now * 0.001;
    const waveSpd = isRain ? 6.8 : 4.2, waveAmp = isRain ? 0.24 : 0.12;
    for (let fi = 0; fi < flags.length; fi++) {
      const fl = flags[fi], pos = fl.geo.attributes.position, bp = fl.basePos;
      for (let vi = 0; vi < pos.count; vi++) {
        const bx = bp[vi * 3], by = bp[vi * 3 + 1];
        const ratio = Math.max(0, bx / fl.w);
        const dz = Math.sin(secT * waveSpd - ratio * 4.2 + fl.phase + by * 0.35) * waveAmp * ratio;
        pos.setZ(vi, dz);
      }
      pos.needsUpdate = true;
    }
    const showMondayCeremony = simDay === 1 && simMin >= 420 && simMin <= 545 && !isRain && !isSnow;
    mondayCeremonyGroup.visible = showMondayCeremony;
    if (trackChinaFlag) {
      if (showMondayCeremony) {
        if (!paused) flagRaiseElapsed = (flagRaiseElapsed + dt) % 24;
        const rk = clamp01(flagRaiseElapsed / 16); // 16 秒庄严匀速升至杆顶，顶部飘扬 8 秒后重演
        trackChinaFlag.position.y = trackChinaFlagBotY + (trackChinaFlagTopY - trackChinaFlagBotY) * rk;
      } else {
        trackChinaFlag.position.y = trackChinaFlagTopY;
      }
    }
  }
  // 48 扇 1:1 像素级对齐双扇外推活动窗动画（雷雨大风呼呼向外拍打绝不穿墙，冬雪近乎闭合）
  {
    const secT = now * 0.001;
    for (let i = 0; i < openWindows.length; i++) {
      const ow = openWindows[i];
      let ang;
      if (isSnow) ang = ow.keepWinterCrack ? 0.16 : 0.02;
      else if (isRain) {
        const wave = 0.5 + 0.5 * Math.sin(secT * ow.gustSpeed + ow.phase);
        ang = Math.max(0.08, 0.14 + wave * 1.20 + Math.sin(secT * 20.0 + ow.phase) * 0.07);
      } else ang = ow.restAngle + Math.sin(secT * 1.35 + ow.phase) * 0.04;
      ow.piv.rotation.y = ow.openDir * ang;
    }
    // 10 位楼前向导金色脚底光环呼吸、近远景 LOD 切换（<34m 雕塑精模屈肘挥手 / >36m 40 面轻量代理）与头顶 0 纹理轻标
    const npcSeasonNow = getCurrentSeasonKey();
    _invCampus.copy(campus.matrixWorld).invert();
    _camLocalP.copy(camera.position).applyMatrix4(_invCampus);
    const refX = walkOn ? walkPos.x : _camLocalP.x;
    const refZ = walkOn ? walkPos.z : _camLocalP.z;
    const cW = canvas.clientWidth, cH = canvas.clientHeight;
    for (let i = 0; i < npcRings.length; i++) {
      const nr = npcRings[i], npc = nr.npc;
      const sc = 0.90 + Math.sin(secT * 3.0 + nr.phase) * 0.15;
      nr.ring.scale.set(sc, sc, 1);
      if (nr.outerRing) {
        const sc2 = 1.0 + Math.sin(secT * 2.4 + nr.phase + 1.2) * 0.12;
        nr.outerRing.scale.set(sc2, sc2, 1);
      }
      const distRef = Math.hypot(npc.x - refX, npc.z - refZ);
      const wantNear = npc.isNear ? distRef < 36 : distRef < 34;
      if (wantNear !== npc.isNear) setNpcLodState(npc, wantNear, npcSeasonNow);
      const playerDist = walkOn ? Math.hypot(npc.x - walkPos.x, npc.z - walkPos.z) : 999;
      const wantWave = (walkOn && playerDist < 12.5) || (npc.isDuelHost && distRef < 28) ? 1 : 0;
      npc.waveAmt += (wantWave - npc.waveAmt) * Math.min(1, dt * 6);
      const wantYaw = (walkOn && playerDist < 14.0) ? Math.atan2(walkPos.x - npc.x, walkPos.z - npc.z) : npc.ry;
      let nyDiff = wantYaw - npc.curYaw;
      while (nyDiff > Math.PI) nyDiff -= Math.PI * 2;
      while (nyDiff < -Math.PI) nyDiff += Math.PI * 2;
      npc.curYaw += nyDiff * Math.min(1, dt * 5.5);
      npc.mesh.rotation.y = npc.curYaw;
      if (npc.isNear && npc.activeNear) {
        const isTalking = Boolean(activeDialogNpc && activeDialogNpc.id === npc.id && ((npcModal && !npcModal.hidden) || (duelNpcDialogEl && !duelNpcDialogEl.hidden)));
        poseGuide(npc.activeNear, secT, npc.waveAmt, { ...npc.profile, phaseOffset: i * 2.3999632, near: playerDist < 12.5, talking: isTalking });
      }
      if (npc.badgeEl) {
        const showBadge = npc.isDuelHost
          ? (Boolean(cW && cH) && !duel.isOpen() && (walkOn ? playerDist <= 96 : distRef <= 185))
          : (walkOn && Boolean(cW && cH) && playerDist <= 76);
        if (!showBadge) {
          npc.badgeEl.style.display = 'none';
        } else {
          _proj.set(npc.x, npc.groundY + npc.badgeHeight + Math.sin(secT * 3.0 + i) * 0.08, npc.z).applyMatrix4(campus.matrixWorld).project(camera);
          if (_proj.z > 1 || _proj.z < -1) {
            npc.badgeEl.style.display = 'none';
          } else {
            const sx = (_proj.x * 0.5 + 0.5) * cW, sy = (-_proj.y * 0.5 + 0.5) * cH;
            if (sx < 14 || sx > cW - 14 || sy < 44 || sy > cH - 18) {
              npc.badgeEl.style.display = 'none';
            } else {
              npc.badgeEl.style.display = 'flex';
              const halfW = npc.isDuelHost ? Math.round((npc.badgeEl.offsetWidth || 88) * 0.5) : 12;
              npc.badgeEl.style.transform = `translate3d(${Math.round(sx - halfW)}px, ${Math.round(sy - 14)}px, 0)`;
            }
          }
        }
      }
    }
  }
  // 学苑路智能红绿灯、电子眼、车流排队停线礼让 + 「零食有鸣」自动滑门与店员动画
  snackShop.update(dt, dtSim, walkOn, walkPos, roadCars, isNight);
  // 双层「蓬溪综合医院 · 神奇宝贝治疗中心」与操场五大传说精灵球及 v43 救助系统实时动画
  if (hospitalSys) hospitalSys.update(dt, walkOn, walkPos, isNight);
  if (!walkOn && rescueSys) rescueSys.update(dt, false, walkPos, walkAvatarYaw, Boolean($('#stage')?.classList.contains('hud-clean')));
  if (legendaryBalls) legendaryBalls.update(dt, walkOn, Boolean($('#stage')?.classList.contains('hud-clean')));

  // 400米标准田径场 16 人迷你 7v7 足球赛（周一早升旗期间礼让暂停，晴/春/秋活跃对阵，冬雪留 3 位棉服赏雪同学！）
  {
    const playSoccer = !isRain && !isSnow && !isNight && simDay !== 6 && !mondayCeremonyGroup.visible;
    soccerBall.visible = playSoccer;
    if (playSoccer && dtSim > 0) {
      const sm = soccerMatch, stepDt = Math.min(0.06, dtSim);
      sm.kickCool = Math.max(0, sm.kickCool - stepDt);
      if (sm.mode === 'dribble') {
        const carrier = soccerPlayers[sm.carrier];
        sm.dribbleT -= stepDt;
        const goalZ = carrier.team === 0 ? SOCCER_CZ + 39 : SOCCER_CZ - 39;
        const toGoalAng = Math.atan2(SOCCER_CX - carrier.sX, goalZ - carrier.sZ);
        sm.dribbleAng += (toGoalAng - sm.dribbleAng) * Math.min(1, stepDt * 1.4) + Math.sin(now * 0.002 + sm.carrier) * stepDt * 1.2;
        carrier.sX = Math.max(SOCCER_CX - SOCCER_HX + 2, Math.min(SOCCER_CX + SOCCER_HX - 2, carrier.sX + Math.sin(sm.dribbleAng) * 5.2 * stepDt));
        carrier.sZ = Math.max(SOCCER_CZ - SOCCER_HZ + 4, Math.min(SOCCER_CZ + SOCCER_HZ - 4, carrier.sZ + Math.cos(sm.dribbleAng) * 5.2 * stepDt));
        carrier.sYaw = sm.dribbleAng;
        sm.bx = carrier.sX + Math.sin(carrier.sYaw) * 0.72; sm.bz = carrier.sZ + Math.cos(carrier.sYaw) * 0.72; sm.by = GROUND_Y + 0.42;
        if (sm.dribbleT <= 0) {
          const isShoot = Math.abs(goalZ - carrier.sZ) < 26;
          let tx = SOCCER_CX + (Math.random() - 0.5) * 9, tz = goalZ;
          if (!isShoot) {
            const mates = soccerPlayers.filter((p, idx) => idx !== sm.carrier && p.team === carrier.team && p.role !== 'gk');
            const m = mates[Math.floor(Math.random() * mates.length)];
            if (m) { tx = m.sX + (Math.random() - 0.5) * 4; tz = m.sZ + (Math.random() - 0.5) * 4; }
          }
          const dx = tx - sm.bx, dz = tz - sm.bz, d = Math.max(1, Math.hypot(dx, dz)), spd = isShoot ? 22 : 15;
          sm.vx = (dx / d) * spd; sm.vz = (dz / d) * spd; sm.vy = isShoot ? 3.8 : 1.8;
          sm.mode = 'ball'; sm.kickCool = 0.45; carrier.sKickT = 0.35;
        }
      } else {
        sm.bx += sm.vx * stepDt; sm.bz += sm.vz * stepDt; sm.by += sm.vy * stepDt; sm.vy -= 12 * stepDt;
        if (sm.by < GROUND_Y + 0.42) { sm.by = GROUND_Y + 0.42; sm.vy = Math.abs(sm.vy) * 0.42; sm.vx *= 0.88; sm.vz *= 0.88; }
        sm.vx *= Math.pow(0.55, stepDt); sm.vz *= Math.pow(0.55, stepDt);
        if (Math.abs(sm.bx - SOCCER_CX) > SOCCER_HX || Math.abs(sm.bz - SOCCER_CZ) > SOCCER_HZ) {
          sm.bx = SOCCER_CX + (Math.random() - 0.5) * 14; sm.bz = SOCCER_CZ + (Math.random() - 0.5) * 18; sm.vx = 0; sm.vz = 0;
        }
        soccerBall.rotation.x += sm.vz * stepDt * 2.5; soccerBall.rotation.z -= sm.vx * stepDt * 2.5;
      }
      soccerBall.position.set(sm.bx, sm.by, sm.bz);
      let chaserIdx = -1, bestD = 999;
      if (sm.mode === 'ball') {
        soccerPlayers.forEach((p, idx) => { const d = Math.hypot(p.sX - sm.bx, p.sZ - sm.bz); if (d < bestD) { bestD = d; chaserIdx = idx; } });
      }
      soccerPlayers.forEach((p, idx) => {
        p.g.visible = true;
        if (p.sKickT > 0) p.sKickT -= stepDt;
        if (sm.mode === 'dribble' && idx === sm.carrier) {
          p.g.position.set(p.sX, GROUND_Y + 0.18, p.sZ); p.g.rotation.y = p.sYaw; return;
        }
        if (p.role === 'gk') {
          p.sTx = Math.max(SOCCER_CX - 6, Math.min(SOCCER_CX + 6, sm.bx)); p.sTz = p.hz;
        } else if (idx === chaserIdx) {
          p.sTx = sm.bx; p.sTz = sm.bz;
        } else {
          p.sRethink -= stepDt;
          if (p.sRethink <= 0) {
            p.sRethink = 1.4 + Math.random() * 2.2;
            p.sTx = Math.max(SOCCER_CX - SOCCER_HX + 2, Math.min(SOCCER_CX + SOCCER_HX - 2, p.hx + (sm.bx - SOCCER_CX) * 0.35 + (Math.random() - 0.5) * 14));
            p.sTz = Math.max(SOCCER_CZ - SOCCER_HZ + 4, Math.min(SOCCER_CZ + SOCCER_HZ - 4, p.hz + (sm.bz - SOCCER_CZ) * 0.42 + (Math.random() - 0.5) * 16));
          }
        }
        // 防扎堆微排斥
        let repX = 0, repZ = 0;
        for (let j = 0; j < soccerPlayers.length; j++) {
          if (j === idx) continue;
          const dx = p.sX - soccerPlayers[j].sX, dz = p.sZ - soccerPlayers[j].sZ, d = Math.hypot(dx, dz);
          if (d > 0.01 && d < 3.6) { repX += (dx / d) * (3.6 - d); repZ += (dz / d) * (3.6 - d); }
        }
        const dx = (p.sTx + repX) - p.sX, dz = (p.sTz + repZ) - p.sZ, d = Math.hypot(dx, dz);
        if (d > 0.5) {
          const sp = idx === chaserIdx ? 7.4 : 4.2;
          p.sX += (dx / d) * sp * stepDt; p.sZ += (dz / d) * sp * stepDt; p.sYaw = Math.atan2(dx, dz);
        }
        if (sm.mode === 'ball' && sm.kickCool <= 0 && Math.hypot(p.sX - sm.bx, p.sZ - sm.bz) < 1.35) {
          sm.mode = 'dribble'; sm.carrier = idx; sm.dribbleT = 1.2 + Math.random() * 1.6;
          sm.dribbleAng = Math.atan2(SOCCER_CX - p.sX, (p.team === 0 ? SOCCER_CZ + 39 : SOCCER_CZ - 39) - p.sZ);
        }
        p.g.position.set(p.sX, GROUND_Y + 0.18, p.sZ); p.g.rotation.y = p.sYaw;
      });
    } else if (!playSoccer) {
      // 冬雪天操场留 3 位厚羽绒服赏雪同学，雨/夜全撤
      soccerPlayers.forEach((p, idx) => { p.g.visible = isSnow && !isNight && idx < 3; });
    }
  }

  // 盛夏露天标准泳池热火朝天畅游 + 双圆戏水池（盛夏全天白天 07:00–19:30 立即可见，双臂轮转划水 + 踢水白浪！）
  {
    const swimActive = weatherMode === 'sunny' && !isNight && simMin >= 420 && simMin <= 1170;
    swimGroup.visible = swimActive;
    if (swimActive && dtSim > 0) {
      const secT = now * 0.001;
      swimmers.forEach((sw) => {
        sw.z += sw.dir * sw.spd * dtSim;
        if (sw.z > 174.5) { sw.z = 174.5; sw.dir = -1; }
        if (sw.z < 145.5) { sw.z = 145.5; sw.dir = 1; }
        sw.g.position.set(sw.lx, Y_POOL + 0.32 + Math.sin(secT * 6.5 + sw.phase) * 0.04, sw.z);
        sw.g.rotation.y = sw.dir > 0 ? 0 : Math.PI;
        // 真实自由泳双臂交替划水 + 双腿拍水！
        const stroke = secT * 6.2 + sw.phase;
        if (sw.armL) sw.armL.rotation.x = Math.sin(stroke) * 1.15;
        if (sw.armR) sw.armR.rotation.x = Math.sin(stroke + Math.PI) * 1.15;
        if (sw.legL) sw.legL.position.y = 0.08 + Math.sin(stroke * 2.2) * 0.06;
        if (sw.legR) sw.legR.position.y = 0.08 - Math.sin(stroke * 2.2) * 0.06;
        const p = (secT * 1.6 + sw.phase) % 1;
        const sc = 0.78 + p * 0.85;
        sw.splash.scale.set(sc, sc, 1); sw.splash.material.opacity = 0.62 * (1 - p);
      });
      ringSwimmers.forEach((rs) => {
        rs.ang += 0.36 * dtSim;
        rs.g.position.set(rs.cx + Math.cos(rs.ang) * rs.rad, Y_POOL + 0.33 + Math.sin(secT * 2.8 + rs.ang) * 0.045, rs.cz + Math.sin(rs.ang) * rs.rad);
      });
    }
  }

  // 室外 4 片篮球场错峰打球（雨/雪/夜自动撤场）
  {
    const playBb = !isRain && !isSnow && !isNight && simDay !== 6;
    bballMesh.visible = playBb;
    bballPlayers.forEach((bp, i) => {
      bp.g.visible = playBb;
      if (!playBb) return;
      bp.ang += (0.85 + i * 0.14) * dtSim;
      bp.g.position.set(bp.cx + Math.cos(bp.ang) * bp.rad, Y_AUX + 0.16, bp.cz + Math.sin(bp.ang) * bp.rad);
      bp.g.rotation.y = -bp.ang;
    });
    if (playBb) {
      const t = (now * 0.0016) % 1;
      bballMesh.position.set(-108 + Math.sin(now * 0.001) * 3.2, Y_AUX + 1.2 + Math.sin(t * Math.PI) * 2.4, 88 + Math.cos(now * 0.001) * 2.4);
    }
  }

  const showFridayBus = simDay === 5 && simMin >= 945 && simMin <= 1080;
  fridayBuses.forEach((b) => { b.visible = showFridayBus; });
  const gateOpen = showFridayBus || (simMin >= 435 && simMin <= 485) || (simDay === 7 && simMin >= 880 && simMin <= 1120);
  const armTarget = gateOpen ? Math.PI * 0.44 : 0;
  barrierArms.forEach(({ arm, dir }) => {
    const tgt = -dir * armTarget;
    arm.rotation.x += (tgt - arm.rotation.x) * Math.min(1, dt * 4);
  });

  const activeWalk = simDay === 6 ? 6 : (isSnow ? 10 : walkers.length);
  const RAIN_SHELTERS = [
    [13.4, -38.0],
    [13.4, -18.0],
    [13.4, -58.0],
    [76.0, -76.5],
  ];
  walkers.forEach((w, i) => {
    w.mesh.visible = i < activeWalk && !isNight; if (!w.mesh.visible) { w.isSheltering = false; return; }
    const goldenPhase = i * 2.3999632;
    if (isRain && i < 12) {
      const sh = RAIN_SHELTERS[i % RAIN_SHELTERS.length];
      const tx = sh[0] + ((i % 3) - 1) * 0.9;
      const tz = sh[1] + (Math.floor(i / 4) - 1) * 1.1;
      const curX = w.mesh.position.x || tx, curZ = w.mesh.position.z || tz;
      const dx = tx - curX, dz = tz - curZ, dist = Math.hypot(dx, dz);
      if (dist > 0.45 && dtSim > 0) {
        const step = Math.min(dist, 5.2 * dtSim);
        const nx = curX + (dx / dist) * step, nz = curZ + (dz / dist) * step;
        w.mesh.position.set(nx, getWalkGroundY(nx, nz) + 0.08 + Math.abs(Math.sin(animMs * 0.008 + goldenPhase)) * 0.05, nz);
        w.mesh.rotation.y = Math.atan2(dx, dz);
      } else {
        w.mesh.position.set(tx, getWalkGroundY(tx, tz) + 0.08, tz);
      }
      w.isSheltering = true;
      return;
    }
    w.isSheltering = false;
    w.u += w.dir * w.speed * dtSim; if (w.u >= 1) { w.u = 1; w.dir = -1; } if (w.u <= 0) { w.u = 0; w.dir = 1; }
    const [wx, wz, ang] = sampleRoute(w.route, w.u);
    w.mesh.position.set(wx + w.offX, getWalkGroundY(wx+w.offX,wz+w.offZ) + 0.08 + Math.abs(Math.sin(animMs * 0.008 + goldenPhase)) * 0.06, wz + w.offZ);
    w.mesh.rotation.y = w.dir > 0 ? ang : ang + Math.PI;
  });

  // 全校所有行走师生实时迈腿摆臂自然动画！
  for (let i = 0; i < walkingPeople.length; i++) {
    const wp = walkingPeople[i];
    if (!wp.g.visible || wp.g.userData.staticPose) continue;
    const dx = wp.g.position.x - wp.lastX, dz = wp.g.position.z - wp.lastZ;
    wp.lastX = wp.g.position.x; wp.lastZ = wp.g.position.z;
    const mv = Math.hypot(dx, dz);
    if (mv > 0.003 && mv < 6) {
      wp.phase += mv * 3.2;
      const s = Math.sin(wp.phase) * 0.58;
      if (wp.legL) wp.legL.rotation.x = s;
      if (wp.legR) wp.legR.rotation.x = -s;
      if (wp.armL) wp.armL.rotation.x = -s * 0.72;
      if (wp.armR) wp.armR.rotation.x = s * 0.72;
    } else {
      if (wp.legL) wp.legL.rotation.x *= 0.82;
      if (wp.legR) wp.legR.rotation.x *= 0.82;
      if (wp.armL) wp.armL.rotation.x *= 0.82;
      if (wp.armR) wp.armR.rotation.x *= 0.82;
    }
  }

  if (isRain) {
    const arr = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr[i * 6 + 1] -= 95 * dt; arr[i * 6 + 4] -= 95 * dt;
      if (arr[i * 6 + 1] < 0) { const y0 = 110 + Math.random() * 40; arr[i * 6 + 1] = y0; arr[i * 6 + 4] = y0 - 6.5; }
    }
    rainGeo.attributes.position.needsUpdate = true;
    if (!paused && now > nextLightningAt) {
      lightningFlash = 1.0;
      const bx = (Math.random() - 0.5) * 320, bz = -180 + Math.random() * 140;
      const pts = []; for (let s = 0; s <= 7; s++) pts.push(new THREE.Vector3(bx + (Math.random() - 0.5) * 18, 150 - s * 21, bz + (Math.random() - 0.5) * 14));
      lightningBolt.geometry.setFromPoints(pts); lightningBolt.visible = true;
      setTimeout(playSoftThunder, 420);
      nextLightningAt = now + 5500 + Math.random() * 5500;
    } else if (lightningFlash < 0.35) lightningBolt.visible = false;
  } else if (isBlossom) {
    const secT = now * 0.001;
    for (let i = 0; i < PETAL_COUNT; i++) {
      const p = petalData[i];
      p.x += (p.vx + Math.sin(secT * 1.1 + p.phase) * 2.0) * dt; p.y -= p.vy * dt; p.z += (p.vz + Math.cos(secT * 0.9 + p.phase) * 1.6) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.8 * dt; p.rz += p.spin * 0.6 * dt;
      if (p.y < 2 || p.x > 205) { p.x = -195 + Math.random() * 365; p.y = 75 + Math.random() * 32; p.z = -140 + Math.random() * 305; }
      petalDummy.position.set(p.x, p.y, p.z); petalDummy.rotation.set(p.rx, p.ry, p.rz); petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix(); petalMesh.setMatrixAt(i, petalDummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  } else if (isAutumn) {
    const secT = now * 0.001;
    for (let i = 0; i < LEAF_COUNT; i++) {
      const p = leafData[i];
      p.x += (p.vx + Math.sin(secT * 0.95 + p.phase) * 2.2) * dt; p.y -= p.vy * dt; p.z += (p.vz + Math.cos(secT * 0.85 + p.phase) * 1.8) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.9 * dt; p.rz += p.spin * 0.7 * dt;
      if (p.y < 2 || p.x > 205) { p.x = -195 + Math.random() * 365; p.y = 75 + Math.random() * 32; p.z = -140 + Math.random() * 305; }
      petalDummy.position.set(p.x, p.y, p.z); petalDummy.rotation.set(p.rx, p.ry, p.rz); petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix(); leafMesh.setMatrixAt(i, petalDummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  } else if (isSnow) {
    const secT = now * 0.001;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const p = snowData[i];
      p.x += (p.vx + Math.sin(secT * 0.85 + p.phase) * 1.5) * dt; p.y -= p.vy * dt; p.z += (p.vz + Math.cos(secT * 0.75 + p.phase) * 1.3) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
      if (p.y < 1.5 || p.x > 210) { p.x = -225 + Math.random() * 415; p.y = 82 + Math.random() * 32; p.z = -170 + Math.random() * 365; }
      petalDummy.position.set(p.x, p.y, p.z); petalDummy.rotation.set(p.rx, p.ry, p.rz); petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix(); snowFlakeMesh.setMatrixAt(i, petalDummy.matrix);
    }
    snowFlakeMesh.instanceMatrix.needsUpdate = true;
  }

  // 操场北角成套施工车队实时作业动画（挖掘机 6 阶段挖沙/抬臂/回转/倒进自卸卡车 + 振动压路机前后碾压）
  if (constructionSite.cab) {
    const working = !isRain && !isNight;
    const secT = now * 0.001;
    const blink = working ? (0.45 + 0.95 * (0.5 + 0.5 * Math.sin(secT * 7.5))) : 0.25;
    for (let bi = 0; bi < constructionSite.beacons.length; bi++) constructionSite.beacons[bi].emissiveIntensity = blink;
    if (working && dtSim > 0) {
      constructionSite.phase = (constructionSite.phase + dtSim) % constructionSite.cycleSec;
      constructionSite.rollerPhase += dtSim * 0.55;
    }
    const ph = constructionSite.phase;
    const smStep = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
    const lerp = (a, b, t) => a + (b - a) * t;
    const YAW_SAND = -1.436, YAW_TRUCK = -3.09;
    let cYaw = YAW_SAND, bRx = 0.06, sRx = -0.22, kRx = 0.15, sandVis = false, sandScale = 0.01, dumpK = 0;
    if (!working) {
      // 夜间或雷雨停工收臂待命
      cYaw = -1.85; bRx = 0.12; sRx = 0.22; kRx = 0.45;
    } else if (ph < 1.8) {
      // 1) 伸臂下探切入沙堆
      const t = smStep(ph / 1.8);
      cYaw = YAW_SAND;
      bRx = lerp(0.06, 0.26, t); sRx = lerp(-0.22, -0.56, t); kRx = lerp(0.15, -0.35, t);
    } else if (ph < 3.6) {
      // 2) 小臂向后拉收 + 铲斗向内卷合挖起满斗黄沙
      const t = smStep((ph - 1.8) / 1.8);
      cYaw = YAW_SAND;
      bRx = lerp(0.26, 0.12, t); sRx = lerp(-0.56, 0.30, t); kRx = lerp(-0.35, 0.92, t);
      sandVis = t > 0.22; sandScale = clamp01((t - 0.22) / 0.65);
    } else if (ph < 5.6) {
      // 3) 举高大臂 + 上车体回转 95° 对准自卸卡车货箱上方
      const t = smStep((ph - 3.6) / 2.0);
      cYaw = lerp(YAW_SAND, YAW_TRUCK, t);
      bRx = lerp(0.12, -0.45, Math.min(1, t * 1.25));
      sRx = lerp(0.30, -0.38, t);
      kRx = lerp(0.92, 0.84, t);
      sandVis = true; sandScale = 1.0;
    } else if (ph < 7.6) {
      // 4) 前伸小臂并向外翻转铲斗倾泻黄沙进自卸车斗
      const t = smStep((ph - 5.6) / 2.0);
      cYaw = YAW_TRUCK;
      bRx = lerp(-0.45, -0.42, t); sRx = lerp(-0.38, -0.50, t); kRx = lerp(0.84, -0.74, t);
      dumpK = clamp01((t - 0.15) / 0.75);
      sandVis = dumpK < 0.85; sandScale = Math.max(0.05, 1.0 - dumpK * 1.15);
    } else if (ph < 9.6) {
      // 5) 收斗并平稳回转面向沙堆
      const t = smStep((ph - 7.6) / 2.0);
      cYaw = lerp(YAW_TRUCK, YAW_SAND, t);
      bRx = lerp(-0.42, 0.06, t); sRx = lerp(-0.50, -0.22, t); kRx = lerp(-0.74, 0.15, t);
    } else {
      // 6) 短暂停顿准备下一铲
      cYaw = YAW_SAND; bRx = 0.06; sRx = -0.22; kRx = 0.15;
    }
    constructionSite.cab.rotation.y = cYaw;
    constructionSite.boom.rotation.x = bRx;
    constructionSite.stick.rotation.x = sRx;
    constructionSite.bucket.rotation.x = kRx;
    constructionSite.sandLoad.visible = sandVis;
    if (sandVis) constructionSite.sandLoad.scale.set(0.95 * sandScale, 0.72 * sandScale, 0.88 * sandScale);
    // 倾倒阶段下落沙粒 + 卡车车厢沙堆微微增高
    for (let gi = 0; gi < constructionSite.fallingGrains.length; gi++) {
      const fg = constructionSite.fallingGrains[gi];
      const u = clamp01((dumpK - fg.lag) * 2.1);
      const show = working && dumpK > 0.05 && u > 0 && u < 1;
      fg.m.visible = show;
      if (show) {
        fg.m.position.set(136.8 + fg.offX, GROUND_Y + 3.45 - u * u * 1.65, -6.0 + fg.offZ);
        fg.m.rotation.set(u * 4.2 + gi, u * 3.1, gi);
      }
    }
    if (constructionSite.truckSand) {
      const fillBoost = 0.82 + 0.16 * Math.sin((ph / constructionSite.cycleSec) * Math.PI);
      constructionSite.truckSand.scale.set(1.25, fillBoost, 0.62);
    }
    // 压路机慢速前后往返压实与滚轮自转
    if (constructionSite.roller && constructionSite.rollerDrum) {
      const offX = Math.sin(constructionSite.rollerPhase) * 1.9;
      constructionSite.roller.position.x = 126.4 + offX;
      constructionSite.rollerDrum.rotation.z = -offX / 0.62;
    }
  }

  campus.updateMatrixWorld(true);
  if (returnBook) returnBook.updateFrame(dt, now * 0.001);
  if ($('#view-campus').classList.contains('active')) {
    animeCameos.update(dt, animMs * 0.001);
  }
  if (walkOn) {
    updateWalkOrbit(dt);
    const roleCfg = getActiveWalkRole();
    const roleSpd = roleCfg.speedMult; // 学生 1.00，老师 0.58 从容慢步
    if (walkKeys.KeyQ) walkYawTarget += 1.65 * dt;
    if (walkKeys.KeyE) walkYawTarget -= 1.65 * dt;
    let yDiff = walkYawTarget - walkYaw;
    while (yDiff > Math.PI) yDiff -= Math.PI * 2;
    while (yDiff < -Math.PI) yDiff += Math.PI * 2;
    walkYaw += yDiff * Math.min(1, dt * 11.5);
    walkPitch += (walkPitchTarget - walkPitch) * Math.min(1, dt * 11.5);

    const fKey = (walkKeys.KeyW || walkKeys.ArrowUp ? 1 : 0) - (walkKeys.KeyS || walkKeys.ArrowDown ? 1 : 0);
    const rKey = (walkKeys.KeyD || walkKeys.ArrowRight ? 1 : 0) - (walkKeys.KeyA || walkKeys.ArrowLeft ? 1 : 0);
    const keyMoveActive = (fKey !== 0 || rKey !== 0);
    const joyMag = walkJoy.active ? Math.hypot(walkJoy.x, walkJoy.y) : 0;
    const usingJoy = joyMag > 0.12;
    const fIn = usingJoy ? walkJoy.y : fKey, rIn = usingJoy ? walkJoy.x : rKey;
    const inMag = Math.hypot(fIn, rIn);

    // 三档步速（1=慢逛不误触冲刺，2=轻快2×，3=火影3×；按住 Shift 在慢逛档可临时 1.8× 轻快走）
    const joyElRef = $('#walkJoystick'), sprintChipRef = $('#walkSprintChip');
    if (inMag > 0.35) {
      if (walkJoy.holdStartAt <= 0) walkJoy.holdStartAt = now;
      walkJoy.holdSec = (now - walkJoy.holdStartAt) * 0.001;
      walkJoy.releaseSec = 0;
      walkJoy.fromKey = keyMoveActive && !usingJoy;
      if (walkJoy.holdSec >= 2.0) walkJoy.sprintReady = true;
    } else if (walkJoy.holdStartAt > 0 || walkJoy.sprintReady) {
      if (walkJoy.fromKey && walkJoy.releaseSec < 0.16) {
        walkJoy.releaseSec += dt;
      } else {
        walkJoy.holdStartAt = 0;
        walkJoy.holdSec = 0;
        walkJoy.releaseSec = 0;
        walkJoy.fromKey = false;
        walkJoy.sprintReady = false;
      }
    }
    const isSprintFast = (walkSpeedTier === 3 && inMag > 0.35);
    if (sprintChipRef) {
      if (sprintChipRef.hidden) {
        sprintChipRef.hidden = false;
        if (window.__syncSprintChip) window.__syncSprintChip();
      }
    }
    if (joyElRef) joyElRef.classList.toggle('sprinting', isSprintFast);

    const walk1xSpd = usingJoy ? (5.4 + Math.min(1, joyMag) * 3.8) : 9.2;
    const speedMul = walkSpeedTier === 3 ? 3.0 : (walkSpeedTier === 2 ? 2.0 : ((walkKeys.ShiftLeft || walkKeys.ShiftRight) ? 1.8 : 1.0));
    const speed = walk1xSpd * speedMul * roleSpd;
    let movedDist = 0;
    const prevX = walkPos.x, prevZ = walkPos.z;
    if (Math.abs(fIn) > 0.02 || Math.abs(rIn) > 0.02) {
      const len = Math.max(1, Math.hypot(fIn, rIn)), nf = fIn / len, nr = rIn / len;
      const fx = Math.sin(walkYaw), fz = Math.cos(walkYaw), rx = -Math.cos(walkYaw), rz = Math.sin(walkYaw);
      const stride = walkStride(fx * nf + rx * nr, fz * nf + rz * nr, speed * dt);
      const res = resolveWalkPos(walkPos.x, walkPos.z, walkPos.x + stride.x, walkPos.z + stride.z);
      movedDist = Math.hypot(res.x - walkPos.x, res.z - walkPos.z);
      walkPos.x = res.x; walkPos.z = res.z;
      if (typeof res.y === 'number') walkCurY = res.y;
      if (usingJoy && !walkDragged && !walkOrbit) {
        if (Math.abs(walkJoy.x) > 0.14) walkYawTarget -= walkJoy.x * 1.42 * dt;
      }
      if (!walkDragged && !walkOrbit && walkThirdPerson && now > walkLookManualUntil) {
        walkPitchTarget += (-0.16 - walkPitchTarget) * Math.min(1, dt * 3.6);
      }
    } else if (walkTarget) {
      const dx = walkTarget.x - walkPos.x, dz = walkTarget.z - walkPos.z, d = Math.hypot(dx, dz);
      if (d < 0.75) { walkTarget = null; walkMarker.visible = false; }
      else {
        const step = Math.min(d, 13.5 * roleSpd * dt);
        const stride = walkStride(dx / d, dz / d, step);
        const res = resolveWalkPos(walkPos.x, walkPos.z, walkPos.x + stride.x, walkPos.z + stride.z);
        movedDist = Math.hypot(res.x - walkPos.x, res.z - walkPos.z);
        walkPos.x = res.x; walkPos.z = res.z;
        if (typeof res.y === 'number') walkCurY = res.y;
        if (!walkDragged && !walkOrbit) {
          let diff = Math.atan2(dx, dz) - walkYawTarget;
          while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
          walkYawTarget += diff * Math.min(1, dt * 4.5);
        }
        if (movedDist < 0.001) { walkTarget = null; walkMarker.visible = false; }
      }
    }
    // 解耦人物朝向 walkAvatarYaw 与相机水平角 walkYaw：移动时转向行进方向，站定拖动屏幕可 360° 环看正面与穿搭
    if (movedDist > 0.002) {
      const moveYaw = Math.atan2(walkPos.x - prevX, walkPos.z - prevZ);
      let aDiff = moveYaw - walkAvatarYaw;
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;
      walkAvatarYaw += aDiff * Math.min(1, dt * 14);
    } else if (!walkThirdPerson) {
      walkAvatarYaw = walkYaw;
    }

    // 高差在移动前已限步，脚底直接跟随连续高程，避免上坡陷地和下坡悬空。
    const targetY = getWalkGroundY(walkPos.x, walkPos.z);
    walkCurY = targetY;
    walkPos.y = walkCurY;

    // 三连跳抛物线物理 + 第 3 跳 360° 空中前空翻 + 顺坡落地弹性压缩
    if (walkJump.y > 0 || walkJump.vy !== 0) {
      walkJump.vy -= 26.0 * dt;
      walkJump.y += walkJump.vy * dt;
      if (walkJump.flip > 0) {
        walkJump.flip = Math.min(Math.PI * 2, walkJump.flip + dt * 11.2);
      }
      if (walkJump.y <= 0) {
        walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0;
        walkJump.landSquash = 1.0;
        updateJumpDotsUI();
      }
    } else if (walkJump.landSquash > 0) {
      walkJump.landSquash = Math.max(0, walkJump.landSquash - dt * 6.5);
    }

    walkJoy.elevBlend += ((usingJoy ? 1 : 0) - walkJoy.elevBlend) * Math.min(1, dt * 4.5);
    if (walkMarker.visible) {
      const pulse = (now * 0.0022) % 1;
      walkRingPulse.scale.set(0.85 + pulse * 1.15, 0.85 + pulse * 1.15, 1);
      walkRingPulse.material.opacity = (1 - pulse) * 0.78;
    }
    if (movedDist > 0.005) {
      walkBob += movedDist * (roleCfg.isTeacher ? 1.05 : 1.28);
      walkAvatarPhase += movedDist * (roleCfg.isTeacher ? 1.85 : 2.45);
    }
    walkAvatar.visible = walkThirdPerson;
    walkAvatar.position.set(walkPos.x, walkCurY + 0.02 + walkJump.y, walkPos.z);
    walkAvatar.rotation.y = walkAvatarYaw;
    const sqY = 1 - Math.sin(walkJump.landSquash * Math.PI) * 0.12;
    const sqXZ = 1 + Math.sin(walkJump.landSquash * Math.PI) * 0.06;
    walkAvatar.scale.set(sqXZ, sqY, sqXZ);

    const kAnim = 1 - Math.exp(-dt * 14);
    const isMovingNow = movedDist > 0.003;
    const inAirNow = walkJump.y > 0.05;
    walkAnim.move += (Number(isMovingNow) - walkAnim.move) * kAnim;
    walkAnim.air += (Number(inAirNow) - walkAnim.air) * (1 - Math.exp(-dt * 24));
    walkAnim.run += (Number(isMovingNow && isSprintFast && !inAirNow) - walkAnim.run) * kAnim;
    walkAnim.clock += dt;
    walkAnim.phase += dt * (8.4 + walkAnim.run * 8.2 + Number(speedMul > 1.5 && !isSprintFast) * 2.4) * roleSpd * walkAnim.move;
    const stepHalf = Math.floor(walkAnim.phase / Math.PI);
    if (isMovingNow && !inAirNow && stepHalf !== lastWalkStepHalf) {
      lastWalkStepHalf = stepHalf;
      if (returnBook && returnBook.sounds) returnBook.sounds.playStep(isSprintFast);
    }

    walkFootShadow.position.y = 0.018 - walkJump.y;
    walkFootShadow.scale.set(1, 1, 0.74 + 0.30 * walkAnim.move);
    walkFootShadow.material.opacity = 1 / (1 + walkJump.y * 0.67);

    if (walkAvatarActiveEntry) {
      walkAvatarActiveEntry.umb.visible = (weatherMode === 'rain');
      const hasCoatOrSkirt = ['skirt', 'longcoat', 'labcoat'].includes(roleCfg.profile.style);
      poseWalk(
        walkAvatarActiveEntry.parts,
        walkAnim.phase,
        walkAnim.move,
        walkAnim.run * (1 - walkAnim.air),
        walkAnim.air,
        walkJump.flip,
        walkAnim.clock,
        hasCoatOrSkirt,
        rescueSys ? rescueSys.carryPoseAmt : 0
      );
      if (rescueSys && rescueSys.carryPoseAmt > 0.01) {
        walkAvatar.updateMatrixWorld(true);
      }
    }
    if (rescueSys) {
      rescueSys.update(dt, walkOn, walkPos, walkAvatarYaw, Boolean($('#stage')?.classList.contains('hud-clean')));
    }

    // 蓬中校园跑酷实时更新（4× 极速防穿隧扫掠碰撞 + 轻磁吸 + 12 星屑爆裂粒子 + 3D 掉落）
    if (parkourSys && parkourSys.group.visible) {
      parkourSys.update(dt, walkPos, walkJump.y);
    }
    if (++snackCtxTick % 8 === 0) {
      updateSnackActionBar();
      updateHospitalAndBallActionBar();
    }

    // 漫步高位通透第三人称视角（进入零食有鸣或蓬溪双层医院室内自动压低机位贴合对应楼层吊顶，绝不穿屋顶！）+ 「↻ 绕一圈」特写 + 第一视角
    const cp = Math.cos(walkPitch);
    if (walkThirdPerson) {
      const eb = walkJoy.elevBlend;
      const sprintRatio = walkAnim.run;
      const focus = walkOrbit?.focus || 0;
      const camYaw = walkYaw + (walkOrbit?.angle || 0);
      const inStore = snackShop.isInsideStore(walkPos.x, walkPos.z);
      const inHospital = Boolean(hospitalSys && hospitalSys.isInsideBuilding(walkPos.x, walkPos.z));
      const inIndoor = inStore || inHospital;
      const desiredBack = inIndoor
        ? THREE.MathUtils.lerp(2.75, 2.05, focus)
        : THREE.MathUtils.lerp(6.0 + eb * 1.4 + sprintRatio * 0.55, 2.55, focus);
      const indoorCeil = inHospital
        ? (walkCurY >= 3.85 ? HOSPITAL_BOUNDS.roofY - 0.65 : HOSPITAL_BOUNDS.floor2Y - 0.65)
        : SNACK_SHOP_BOUNDS.floorY + 3.45;
      const baseCamY = inIndoor
        ? Math.min(indoorCeil, Math.max(walkCurY + 1.95, walkCurY + 2.55 - Math.sin(walkPitch) * 0.95))
        : Math.max(walkCurY + 2.45, walkCurY + (4.45 + eb * 1.15 + sprintRatio * 0.45) - Math.sin(walkPitch) * 2.2) + walkJump.y * 0.80;
      const focusCamY = Math.max(walkCurY + 1.48, walkCurY + 1.92 - Math.sin(walkPitch) * 1.25) + walkJump.y * 0.85;
      const desiredCamY = THREE.MathUtils.lerp(baseCamY, focusCamY, focus);
      // v42 Camera Spring Arm：自动避让树冠球、建筑与挡墙，根治怀昔园与林荫道满屏绿叶糊脸
      const armRes = walkCamSpringArm
        ? walkCamSpringArm.resolve({
            walkPos,
            walkCurY,
            walkJumpY: walkJump.y,
            camYaw,
            desiredBack,
            desiredCamY,
            inStore,
            inHospital,
            dt,
          })
        : { camX: walkPos.x - Math.sin(camYaw) * desiredBack, camY: desiredCamY, camZ: walkPos.z - Math.cos(camYaw) * desiredBack };
      _walkEye.set(armRes.camX, armRes.camY, armRes.camZ).applyMatrix4(campus.matrixWorld);
      const lookFarX = walkPos.x + Math.sin(camYaw) * (9.0 + eb * 2.2);
      const lookFarY = walkCurY + (1.62 - eb * 0.14) + Math.sin(walkPitch) * 6.0 + walkJump.y * 0.85;
      const lookFarZ = walkPos.z + Math.cos(camYaw) * (9.0 + eb * 2.2);
      _walkLook.set(
        THREE.MathUtils.lerp(lookFarX, walkPos.x, focus),
        THREE.MathUtils.lerp(lookFarY, walkCurY + 1.48 + walkJump.y, focus),
        THREE.MathUtils.lerp(lookFarZ, walkPos.z, focus)
      ).applyMatrix4(campus.matrixWorld);
    } else {
      const bobY = (walkJump.y <= 0.02 && movedDist > 0.005) ? Math.sin(walkBob) * 0.055 : 0;
      const eyeY = walkCurY + 2.25 + (roleCfg.eyeOffset || 0) + bobY + walkJump.y;
      _walkEye.set(walkPos.x, eyeY, walkPos.z).applyMatrix4(campus.matrixWorld);
      _walkLook.set(walkPos.x + Math.sin(walkYaw) * cp * 14, eyeY + Math.sin(walkPitch) * 14, walkPos.z + Math.cos(walkYaw) * cp * 14).applyMatrix4(campus.matrixWorld);
    }
    if (returnBook && returnBook.scene.isCameraLocked()) {
      const tmpCam = { position: _walkEye, aspect: camera.aspect };
      returnBook.scene.applyCameraOverride(tmpCam, _walkLook);
      _walkEye.applyMatrix4(campus.matrixWorld);
      _walkLook.applyMatrix4(campus.matrixWorld);
    }
    camera.position.copy(_walkEye); camera.lookAt(_walkLook);

    _walkWorldP.set(walkPos.x, walkCurY, walkPos.z).applyMatrix4(campus.matrixWorld);
    lastShadowBounds = updateWalkShadowSnapped(sunLight, _walkWorldP, sunRelX, sunRelY, sunRelZ, 68);

    // 3D 贴坡金线导航动画 + 到达自动打卡故事路线！
    if (activeNavGoal) {
      updateNavLineGeometry(now);
      const gd = Math.hypot(activeNavGoal.x - walkPos.x, activeNavGoal.z - walkPos.z);
      if (gd < 8.5) {
        if (activeNavGoal.isRoute && activeRouteId) {
          const rt = WALK_ROUTES.find((r) => r.id === activeRouteId);
          if (rt) {
            const curStop = rt.stops[routeStopIdx];
            routeStopIdx++;
            if (routeStopIdx >= rt.stops.length) {
              completedRoutes.add(rt.id); saveRoutes();
              latestPostcardSeal = { title: '全线打卡', sub: rt.title };
              setActiveNav(null);
              showWalkToast(`🎉 走完《${rt.title}》全线！已获「全线打卡」红章，点路线可领足迹明信片～`, 4500);
            } else {
              const nxt = rt.stops[routeStopIdx];
              setActiveNav({ name: `${rt.title} · ${nxt.name}`, x: nxt.x, z: nxt.z, isRoute: true });
              showWalkToast(`✓ 打卡「${curStop.name}」→ 下一站「${nxt.name}」`, 4000);
            }
            renderRouteUI();
          }
        } else {
          const arrived = activeNavGoal.name; setActiveNav(null);
          showWalkToast(`✨ 已抵达「${arrived}」`);
        }
      }
    }

    // v45 文昌大楼门厅 / 沁馨苑食堂门前弹出轻量可点击室内胶囊（离开自动收起，其余门斗保留温馨提示）
    {
      const ipb = $('#interiorPromptBar');
      const dWenchang = Math.hypot(10.62 - walkPos.x, -38.00 - walkPos.z);
      const dCanteen = Math.hypot(-156.00 - walkPos.x, -122.10 - walkPos.z);
      let wantKind = '';
      if (now >= interiorExitCooldownUntil && (!interiorCtrl || !interiorCtrl.getState().active)) {
        if (dWenchang < 7.8) wantKind = 'classroom';
        else if (dCanteen < 7.8) wantKind = 'canteen';
      }
      if (wantKind !== interiorPromptKind && ipb) {
        interiorPromptKind = wantKind;
        if (!wantKind) {
          ipb.hidden = true;
          ipb.innerHTML = '';
        } else {
          const lbl = wantKind === 'classroom' ? '走进文昌教室' : '走进沁馨苑食堂';
          ipb.innerHTML = `<button type="button" id="interiorEnterBtn" class="interior-prompt-btn">${lbl} →</button>`;
          ipb.hidden = false;
          ipb.querySelector('#interiorEnterBtn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            enterCampusInterior(wantKind);
          });
        }
      }
    }

    // 走近其余主楼玻璃大门礼貌弹出「仅开放室外漫步」温馨提示
    if (now > walkDoorCooldown) {
      for (let i = 0; i < buildingDoors.length; i++) {
        const dr = buildingDoors[i];
        if (dr.name === '文昌大楼门厅' || dr.name === '沁馨苑食堂') continue;
        if (Math.hypot(dr.x - walkPos.x, dr.z - walkPos.z) < 5.2 && dr.name !== walkLastDoorName) {
          walkLastDoorName = dr.name; walkDoorCooldown = now + 7000;
          showWalkToast(dr.msg, 3400); break;
        }
      }
    }

    // v44 自由漫游 4.5s 无操作 HUD 自动轻淡出（医院急救操作态与面板展开态自动豁免）
    updateWalkHudAutoFade(now);

    if (now - walkNearbyTick > 180) {
      walkNearbyTick = now;
      let best = null, bestD = 54;
      for (let i = 0; i < pinRegistry.length; i++) {
        const p = pinRegistry[i]; if (!p.pinPos) continue;
        const d = Math.hypot(p.pinPos[0] - walkPos.x, p.pinPos[2] - walkPos.z);
        if (d < bestD) { bestD = d; best = p; }
      }
      const gymDist = Math.hypot(-4 - walkPos.x, 122 - walkPos.z);
      if (gymDist < bestD && gymDist < 58) {
        const sp = pinRegistry.find((p) => p.title.includes('体育运动区'));
        if (sp) { bestD = gymDist; best = { ...sp, title: '波浪体育馆 · 体育运动区' }; }
      }
      walkNearbyRef = best;
      const nb = $('#walkNearby'), nm = $('#walkNearbyName');
      if (nb && nm) { if (best) { nm.textContent = best.title; nb.hidden = false; } else nb.hidden = true; }
      let bestNpc = null, bestNpcD = 15.0;
      const allNpcs = [...WALK_NPCS, duelRefNpc];
      for (let i = 0; i < allNpcs.length; i++) {
        const d = Math.hypot(allNpcs[i].x - walkPos.x, allNpcs[i].z - walkPos.z);
        if (d < bestNpcD) { bestNpcD = d; bestNpc = allNpcs[i]; }
      }
      setNearbyNpc(bestNpc, bestNpcD, now);
    }
  } else if (tourOn) {
    // 电影感连续两段无跳帧巡游：先经二次贝塞尔抬高弧线顺滑转场（绝不穿楼撞山），再按独立 0→1 进度平稳赏景；第 9 站播完自动切正门自由漫游！
    if (!tourPaused) tourElapsed += dt;
    const s = TOUR_STOPS[tourIdx];
    _tFrom.copy(toWorld(...s.from)); _tTo.copy(toWorld(...s.to)); _tTgt.copy(toWorld(...s.tgt));
    if (tourFlyDur > 0 && tourElapsed < tourFlyDur) {
      const k = smoothStep01(tourElapsed / tourFlyDur);
      _tMid.addVectors(_tStartPos, _tFrom).multiplyScalar(0.5);
      _tMid.y = Math.max(_tStartPos.y, _tFrom.y) + 22;
      const ik = 1 - k;
      camera.position.set(
        ik * ik * _tStartPos.x + 2 * ik * k * _tMid.x + k * k * _tFrom.x,
        ik * ik * _tStartPos.y + 2 * ik * k * _tMid.y + k * k * _tFrom.y,
        ik * ik * _tStartPos.z + 2 * ik * k * _tMid.z + k * k * _tFrom.z
      );
      controls.target.lerpVectors(_tStartTgt, _tTgt, k);
    } else {
      const viewDur = Math.max(1.0, s.dur - tourFlyDur);
      const u = smoothStep01((tourElapsed - tourFlyDur) / viewDur);
      camera.position.lerpVectors(_tFrom, _tTo, u);
      controls.target.copy(_tTgt);
    }
    camera.lookAt(controls.target);
    updateTourProgressBar();
    if (!tourPaused && tourElapsed >= s.dur) {
      if (tourIdx >= TOUR_STOPS.length - 1) finishTourToWalk();
      else goTourStop(tourIdx + 1, true);
    }
  } else {
    // 全局全景模式虚拟小摇杆 + 电脑方向键/WASD：上推前进、下拉后退，推左校园左移、推右校园右移（按用户直觉校准！）
    const fKey = (walkKeys.KeyW || walkKeys.ArrowUp ? 1 : 0) - (walkKeys.KeyS || walkKeys.ArrowDown ? 1 : 0);
    const rKey = (walkKeys.KeyD || walkKeys.ArrowRight ? 1 : 0) - (walkKeys.KeyA || walkKeys.ArrowLeft ? 1 : 0);
    const joyMag = walkJoy.active ? Math.hypot(walkJoy.x, walkJoy.y) : 0;
    const inX = joyMag > 0.08 ? walkJoy.x : rKey;
    const inY = joyMag > 0.08 ? walkJoy.y : fKey;
    if (Math.hypot(inX, inY) > 0.08) {
      _joyFwd.set(controls.target.x - camera.position.x, 0, controls.target.z - camera.position.z);
      if (_joyFwd.lengthSq() < 1e-4) { camera.getWorldDirection(_joyFwd); _joyFwd.y = 0; }
      _joyFwd.normalize();
      _joyRight.set(-_joyFwd.z, 0, _joyFwd.x);
      const dist = camera.position.distanceTo(controls.target);
      const moveSpd = Math.max(22, Math.min(180, dist * 0.65));
      // 四向完全符合直觉：推上前进、下拉后退、往左搬镜头向左移（去看左侧建筑）、往右搬镜头向右移（去看右侧建筑）！
      const dx = (_joyFwd.x * inY + _joyRight.x * inX) * moveSpd * dt;
      const dz = (_joyFwd.z * inY + _joyRight.z * inX) * moveSpd * dt;
      const nextTx = Math.max(-250, Math.min(210, controls.target.x + dx));
      const nextTz = Math.max(-210, Math.min(230, controls.target.z + dz));
      const adx = nextTx - controls.target.x, adz = nextTz - controls.target.z;
      controls.target.x = nextTx; controls.target.z = nextTz;
      camera.position.x += adx; camera.position.z += adz;
    }
    controls.update();
  }

  if ($('#view-campus').classList.contains('active')) {
    camera.updateMatrixWorld();
    multiplayerSys.update(dt, walkOn);
    shadowFrameTick = (shadowFrameTick + 1) % (IS_MOBILE ? 8 : 3);
    if (shadowFrameTick === 0) renderer.shadowMap.needsUpdate = true;
    if (lod.update(camera,teachingWinMats[0].emissiveIntensity,dormWinMats[0].emissiveIntensity)) renderer.shadowMap.needsUpdate=true;
    syncCampus();
    updateWaterReflection();
    renderer.render(scene, camera);
    updatePins(isNight);
    if (mapOpen && now - mapDrawTick > 95) { mapDrawTick = now; drawMinimap(); }
  }
}

{
  const q = new URLSearchParams(location.search);
  if (q.get('day')) { const dv = Number(q.get('day')); if (dv >= 1 && dv <= 7) setDay(dv, false); }
  const hasW = Boolean(q.get('weather'));
  if (['blossom', 'sunny', 'autumn', 'snow', 'rain'].includes(q.get('weather'))) setWeather(q.get('weather'), true);
  if (q.get('t')) simMin = Math.max(420, Math.min(1379, Number(q.get('t')) || 445));
  if (q.get('pins') === '0') { pinsVisible = false; $('#pinsBtn').classList.remove('active'); pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); }
  if (q.get('danmu') === '0') { danmuEnabled = false; if ($('#danmuToggle')) { $('#danmuToggle').classList.remove('active'); $('#danmuToggle').textContent = '弹幕 关'; } danmuLayer.innerHTML = ''; }
  if (q.get('view') && ['campus', 'timeline', 'places', 'history', 'alumni'].includes(q.get('view'))) showView(q.get('view'));
  if (q.get('walk') === '1') setWalk(true, q.get('spot') || 'gate');
  if (q.get('route') === 'oneday' && oneDayRoute) oneDayRoute.start(0);
  if (q.get('tour') === '0' || q.get('walk') === '1') tourOn = false;
  if (tourOn && !walkOn) goTourStop(0, true, true);
}

resize();
updateClockUI(simMin);
updateTourBar();
$('#loading').style.display = 'none';
requestAnimationFrame(animate);
{
  const duelEntry = new URLSearchParams(location.search).get('duel');
  if (duelEntry === '1' || duelEntry === 'show') {
    requestAnimationFrame(() => duel.open(duelEntry === 'show'));
  }
}

/* ---------- 极轻校园背景轻音乐（《水边的阿狄丽娜》与《起风了》交替循环，含清晰播放/暂停与独立静音键） ---------- */
{
  const BGM_TRACKS = [
    { title: '水边的阿狄丽娜', src: './audio/01_adeline.mp3',  vol: 0.20 },
    { title: '起风了',         src: './audio/02_qifengle.mp3', vol: 0.13 },
  ];
  const bgmAudio = new Audio();
  bgmAudio.preload = 'metadata';
  bgmAudio.playsInline = true;
  bgmAudio.src = BGM_TRACKS[0].src;
  let bgmIdx = 0, bgmPlaying = false, bgmUserPaused = false, bgmMuted = false, bgmFadeTimer = null, bgmAutoBlocked = false;
  const btnToggle = $('#bgmToggle'), btnMute = $('#bgmMute'), btnNext = $('#bgmNext');

  function updateBgmUI() {
    const t = BGM_TRACKS[bgmIdx];
    const shortTitle = t.title === '水边的阿狄丽娜' ? '阿狄丽娜' : t.title;
    const svgPlay = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    const svgPause = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
    const svgVol = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
    const svgMuted = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
    if (btnToggle) {
      const activePlay = bgmPlaying && !bgmMuted;
      btnToggle.classList.toggle('playing', activePlay);
      btnToggle.classList.toggle('need-tap', !bgmPlaying && !bgmUserPaused && !bgmMuted && bgmAutoBlocked);
      btnToggle.innerHTML = `${bgmPlaying ? svgPause : svgPlay}<span id="bgmTrackLabel">${esc(shortTitle)}</span>`;
      btnToggle.title = bgmPlaying ? '点击暂停背景轻音乐' : '点击播放背景轻音乐';
    }
    if (btnMute) {
      btnMute.classList.toggle('muted', bgmMuted);
      btnMute.innerHTML = bgmMuted ? svgMuted : svgVol;
      btnMute.title = bgmMuted ? '点击恢复声音' : '一键静音（同步静音雷声）';
    }
  }
  window.addEventListener('resize', updateBgmUI);

  function fadeVolumeTo(target, ms = 1400) {
    if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    const start = bgmAudio.volume;
    const steps = 20, stepMs = ms / steps;
    let step = 0;
    bgmFadeTimer = setInterval(() => {
      step++;
      const k = Math.min(1, step / steps);
      bgmAudio.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k >= 1) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    }, stepMs);
  }

  function playTrack(idx, autoFade = true) {
    bgmIdx = (idx + BGM_TRACKS.length) % BGM_TRACKS.length;
    updateBgmUI();
    const tr = BGM_TRACKS[bgmIdx];
    if (!bgmAudio.src.endsWith(tr.src.replace('./', ''))) {
      bgmAudio.src = tr.src;
    }
    bgmAudio.muted = bgmMuted;
    bgmAudio.volume = autoFade ? 0.01 : tr.vol;
    const p = bgmAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        bgmPlaying = true; bgmAutoBlocked = false;
        updateBgmUI();
        if (autoFade) fadeVolumeTo(tr.vol, 1500);
      }).catch(() => {
        bgmPlaying = false; bgmAutoBlocked = true;
        updateBgmUI();
      });
    } else {
      bgmPlaying = true;
      updateBgmUI();
      if (autoFade) fadeVolumeTo(tr.vol, 1500);
    }
  }

  bgmAudio.addEventListener('ended', () => {
    if (!bgmUserPaused && !bgmMuted) playTrack(bgmIdx + 1, true);
  });

  if (btnToggle) {
    btnToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (bgmPlaying) {
        bgmUserPaused = true;
        bgmPlaying = false;
        if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
        bgmAudio.pause();
        updateBgmUI();
      } else {
        bgmUserPaused = false;
        bgmMuted = false;
        bgmAudio.muted = false;
        playTrack(bgmIdx, true);
      }
    });
  }
  if (btnMute) {
    btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      bgmMuted = !bgmMuted;
      bgmAudio.muted = bgmMuted;
      if (bgmMuted) {
        bgmUserPaused = true;
        if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
        if (bgmPlaying) { bgmAudio.pause(); bgmPlaying = false; }
      } else {
        bgmUserPaused = false;
        if (!bgmPlaying) playTrack(bgmIdx, true);
      }
      updateBgmUI();
    });
  }
  if (btnNext) {
    btnNext.addEventListener('click', (e) => {
      e.stopPropagation();
      bgmUserPaused = false;
      bgmMuted = false;
      bgmAudio.muted = false;
      playTrack(bgmIdx + 1, true);
    });
  }

  window.__pengxiBgmMuted = () => bgmMuted || bgmUserPaused || !bgmPlaying;
  function tryAutoStart(e) {
    if (thunderAudioCtx && thunderAudioCtx.state === 'suspended') { try { thunderAudioCtx.resume(); } catch (_) {} }
    if (bgmUserPaused || bgmMuted || bgmPlaying) return;
    if (e && e.target && e.target.closest && e.target.closest('#bgmBar')) return;
    playTrack(bgmIdx, true);
  }
  for (const evName of ['pointerdown', 'click', 'touchend', 'keydown', 'wheel']) {
    window.addEventListener(evName, tryAutoStart, { passive: true, capture: true });
  }
  document.addEventListener('WeixinJSBridgeReady', () => {
    if (!bgmUserPaused && !bgmMuted && !bgmPlaying) playTrack(0, true);
  }, false);
  playTrack(0, true);
  setTimeout(() => { if (!bgmUserPaused && !bgmMuted && !bgmPlaying) playTrack(0, true); }, 800);
  updateBgmUI();
}

/* ---------- 页脚抖音号一键复制 + 补图建校四入口 + 「ⓘ 说明与免责」弹窗 ---------- */
{
  const bindCopyHandle = (btn, idleLabel) => {
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id || DOUYIN_HANDLE;
      await copyPlainText(id);
      btn.textContent = '已复制';
      setTimeout(() => { btn.textContent = idleLabel; }, 2000);
    });
  };
  bindCopyHandle($('#copyDouyinBtn'), '复制号');
  bindCopyHandle($('#aboutCopyDouyinBtn'), '📋 复制抖音号');

  // 补图建校四入口：页眉 / 抽屉底栏 / 百年校史 / 页脚
  if ($('#contribNavBtn')) $('#contribNavBtn').addEventListener('click', () => openPengxiContribute({ tab: 'model' }));
  if ($('#footerContribBtn')) $('#footerContribBtn').addEventListener('click', () => openPengxiContribute({ tab: 'model' }));
  if ($('#historyContribBtn')) $('#historyContribBtn').addEventListener('click', () => openPengxiContribute({ preset: '老校旧照', tab: 'model' }));
  if ($('#drawerContribBtn')) $('#drawerContribBtn').addEventListener('click', () => {
    const title = $('#drawerTitle')?.textContent || '';
    let preset = null;
    if (title.includes('文昌')) preset = '文昌 A/C 栋标语';
    else if (title.includes('怀昔')) preset = '怀昔园棂星门';
    else if (title.includes('公寓') || title.includes('沁馨')) preset = '三苑宿舍门牌';
    else if (title.includes('正门')) preset = '2025 南校门近照';
    openPengxiContribute({ preset, tab: 'model' });
  });

  // 全站「ⓘ 说明与免责」弹窗控制
  const aboutModal = $('#aboutModal');
  const openAboutModal = () => {
    if (!aboutModal) return null;
    aboutModal.classList.add('open');
    aboutModal.setAttribute('aria-hidden', 'false');
    const dlg = aboutModal.querySelector('.about-dialog');
    const r = dlg ? dlg.getBoundingClientRect() : null;
    return {
      opened: aboutModal.classList.contains('open'),
      insideViewport: Boolean(r && r.left >= -1 && r.top >= -1 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1),
    };
  };
  const closeAboutModal = () => {
    if (!aboutModal) return false;
    aboutModal.classList.remove('open');
    aboutModal.setAttribute('aria-hidden', 'true');
    return true;
  };
  if ($('#aboutNavBtn')) $('#aboutNavBtn').addEventListener('click', openAboutModal);
  if ($('#footerAboutBtn')) $('#footerAboutBtn').addEventListener('click', openAboutModal);
  if ($('#aboutCloseBtn')) $('#aboutCloseBtn').addEventListener('click', closeAboutModal);
  if (aboutModal) aboutModal.addEventListener('click', (e) => { if (e.target === aboutModal) closeAboutModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aboutModal?.classList.contains('open')) closeAboutModal(); });
  if ($('#aboutOpenContribBtn')) $('#aboutOpenContribBtn').addEventListener('click', () => { closeAboutModal(); openPengxiContribute({ tab: 'model' }); });
  if ($('#aboutOpenAlumniBtn')) $('#aboutOpenAlumniBtn').addEventListener('click', () => { closeAboutModal(); showView('alumni'); });

  window.__pengxiOpenAbout = openAboutModal;
  window.__pengxiCloseAbout = closeAboutModal;
}

/* ---------- 穿越三十年 · 今昔对照滑块（纯宽度裁切 + 固定全宽内图，100% 兼容 iOS Safari / 微信） ---------- */
{
  const PAIRS = [
    {
      before: 'photos/landmarks/wx_history_1990_189.webp',
      after:  'photos/landmarks/px_huaixi_gate.webp',
      left:   '1990 · 西街老校区红砖拱门',
      right:  '如今 · 怀昔园仿老校门楼',
    },
    {
      before: 'photos/landmarks/px_hist_wenchang_1995.webp',
      after:  'photos/landmarks/px_front_pano_hd.webp',
      left:   '1995 · 西街 20 号文昌宫旧照',
      right:  '如今 · 学苑路新校全景',
    },
  ];
  const stage = $('#compareStage'), range = $('#compareRange');
  const wrapB = $('#compareBeforeWrap'), divider = $('#compareDivider');
  const imgB = $('#compareBefore'), imgA = $('#compareAfter');
  const lblL = $('#compareLabelLeft'), lblR = $('#compareLabelRight');
  if (stage && range && wrapB && divider && imgB) {
    let splitPct = 50;
    const syncWidth = () => {
      const w = stage.clientWidth;
      if (w > 20) imgB.style.width = `${w}px`;
    };
    const applySplit = (val) => {
      splitPct = Math.max(4, Math.min(96, Number(val) || 50));
      syncWidth();
      wrapB.style.width = `${splitPct}%`;
      divider.style.left = `${splitPct}%`;
      range.value = String(Math.round(splitPct));
    };
    window.__pengxiSyncCompare = () => applySplit(splitPct);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => syncWidth()).observe(stage);
    }
    window.addEventListener('resize', syncWidth);
    range.addEventListener('input', () => applySplit(range.value));
    range.addEventListener('change', () => applySplit(range.value));
    // 同步支持手机手指和鼠标直接在画面任意位置按住拖动
    const updateFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      applySplit(pct);
    };
    let dragging = false;
    stage.addEventListener('pointerdown', (e) => { dragging = true; updateFromClientX(e.clientX); });
    window.addEventListener('pointermove', (e) => { if (dragging) updateFromClientX(e.clientX); });
    window.addEventListener('pointerup', () => { dragging = false; });

    document.querySelectorAll('#compareTabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pair = PAIRS[Number(btn.dataset.pair) || 0];
        document.querySelectorAll('#compareTabs button').forEach((b) => b.classList.toggle('active', b === btn));
        imgB.src = pair.before;
        if (imgA) imgA.src = pair.after;
        if (lblL) lblL.textContent = pair.left;
        if (lblR) lblR.textContent = pair.right;
        applySplit(50);
      });
    });
    applySplit(50);
  }
}

/* ---------- 蓬溪中学校友纪念明信片生成器（900×1200 3:4 暖纸竖版，支持实时 3D 拍照） ---------- */
{
  const modal = $('#cardModal');
  const previewImg = $('#cardPreviewImg');
  const gradeInp = $('#cardGrade');
  const quoteInp = $('#cardQuote');
  const dlBtn = $('#cardDownloadBtn');
  const closeBtn = $('#cardCloseBtn');
  const openBtn = $('#postcardNavBtn');
  const bannerBtn = $('#postcardBannerBtn');
  const snapBtn = $('#snap3dBtn');

  let activeScene = 'photos/landmarks/px_front_pano_hd.webp';
  let cached3dDataUrl = null;
  let lastCardDataUrl = '';
  let renderSeq = 0;

  function capture3dFrame() {
    if (returnBook && returnBook.sounds) returnBook.sounds.playShutter();
    renderer.render(scene, camera);
    try { return canvas.toDataURL('image/png'); } catch (_) { return null; }
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCoverImg(ctx, im, x, y, w, h, r = 16) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    const ir = im.width / Math.max(im.height, 1);
    const tr = w / h;
    let sx = 0, sy = 0, sw = im.width, sh = im.height;
    if (ir > tr) { sw = im.height * tr; sx = (im.width - sw) / 2; }
    else { sh = im.width / tr; sy = (im.height - sh) / 2; }
    ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function wrapCjkLines(ctx, text, maxW, maxLines = 3) {
    const lines = [];
    let cur = '';
    for (const ch of String(text || '').replace(/\r?\n/g, ' ')) {
      const test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  async function renderPostcard() {
    const seq = ++renderSeq;
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (_) {}
    }
    const W = 900, H = 1200;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // 暖纸底色与精致双层画框
    ctx.fillStyle = '#F6F2EA';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#DDD3C1';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = 'rgba(36, 79, 69, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    // 顶部眉标与朱砂印章 + 淡墨邮戳
    ctx.fillStyle = '#6F685E';
    ctx.font = '600 18px "PengxiSerif", "Songti SC", serif';
    ctx.fillText('SICHUAN PENGXI HIGH SCHOOL · 1924–2026', 60, 86);
    ctx.fillStyle = '#244F45';
    ctx.font = '400 20px "PengxiWenKai", "Kaiti SC", serif';
    ctx.fillText('书案山文脉 · 凤凰山下时光明信片', 60, 118);

    // 邮戳圆圈（若已解锁蓬中摄影红章/故事路线打卡章/「蓬中全校通」金章，自动盖上对应印章！）
    ctx.save();
    ctx.translate(722, 92);
    ctx.rotate(-0.14);
    const hasSeal = Boolean(latestPostcardSeal);
    const isGoldSeal = Boolean(latestPostcardSeal?.gold);
    ctx.strokeStyle = isGoldSeal ? '#D8A234' : (hasSeal ? 'rgba(196, 77, 54, 0.72)' : 'rgba(36, 79, 69, 0.34)');
    ctx.lineWidth = isGoldSeal ? 2.8 : 2;
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hasSeal ? 'rgba(196, 77, 54, 0.82)' : 'rgba(36, 79, 69, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hasSeal ? 'rgba(196, 77, 54, 0.94)' : 'rgba(36, 79, 69, 0.65)';
    ctx.font = '600 12.5px "PengxiSerif", serif';
    ctx.textAlign = 'center';
    ctx.fillText(hasSeal ? latestPostcardSeal.title : '凤凰山下', 0, -4);
    ctx.font = '400 10.5px "PengxiWenKai", serif';
    ctx.fillText(hasSeal ? latestPostcardSeal.sub.slice(0, 6) : '蓬中留念', 0, 15);
    ctx.restore();

    // 砖红方形小印章「蓬中」
    ctx.save();
    roundRectPath(ctx, 792, 62, 48, 48, 8);
    ctx.fillStyle = '#C44D36';
    ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = '600 21px "PengxiSerif", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('蓬中', 816, 87);
    ctx.restore();

    // 主图区
    const srcUrl = activeScene === '3d' ? (cached3dDataUrl || 'photos/landmarks/px_front_pano_hd.webp') : activeScene;
    try {
      const im = await loadImage(srcUrl);
      if (seq !== renderSeq) return;
      drawCoverImg(ctx, im, 56, 150, 788, 536, 18);
      ctx.strokeStyle = 'rgba(36, 33, 29, 0.12)';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, 56, 150, 788, 536, 18);
      ctx.stroke();
    } catch (_) {}

    // 3D 场景时右上角轻印时刻与五态天气标签
    if (activeScene === '3d') {
      const wLabel = SHOWCASE_TITLES[weatherMode] || '盛夏晴朗';
      const clk = `${DAY_NAMES[simDay]} ${$('#clockTime')?.textContent || '07:25'} · ${wLabel}`;
      ctx.save();
      ctx.font = '400 18px "PengxiWenKai", serif';
      const tw = ctx.measureText(clk).width + 28;
      roundRectPath(ctx, 828 - tw, 168, tw, 34, 17);
      ctx.fillStyle = 'rgba(24, 22, 20, 0.56)';
      ctx.fill();
      ctx.fillStyle = '#FFFDF8';
      ctx.fillText(clk, 828 - tw + 14, 191);
      ctx.restore();
    }

    // 主标题 + 届别徽章
    ctx.fillStyle = '#24211D';
    ctx.font = '600 38px "PengxiSerif", "Songti SC", serif';
    ctx.fillText('四川省蓬溪中学校', 60, 756);

    const gradeTxt = (gradeInp?.value || '').trim() || '蓬中校友';
    ctx.save();
    ctx.font = '600 22px "PengxiSerif", serif';
    const gw = Math.min(260, ctx.measureText(gradeTxt).width + 38);
    roundRectPath(ctx, 840 - gw, 722, gw, 44, 22);
    ctx.fillStyle = '#244F45';
    ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gradeTxt, 840 - gw / 2, 745);
    ctx.restore();

    // 霞鹜文楷温暖寄语卡片区
    roundRectPath(ctx, 58, 796, 784, 196, 16);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.strokeStyle = '#E2DACB';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // 左侧砖红竖装饰线
    roundRectPath(ctx, 78, 826, 6, 136, 3);
    ctx.fillStyle = '#C44D36';
    ctx.fill();

    const rawQuote = (quoteInp?.value || '').trim();
    const quoteTxt = (!rawQuote || hasBlockedWord(rawQuote)) ? '离校多年，归来仍是凤凰山下的少年。' : rawQuote;
    ctx.fillStyle = '#24211D';
    ctx.font = '400 31px "PengxiWenKai", "Kaiti SC", serif';
    const lines = wrapCjkLines(ctx, quoteTxt, 706, 3);
    const startY = lines.length === 1 ? 896 : (lines.length === 2 ? 876 : 856);
    lines.forEach((ln, idx) => ctx.fillText(ln, 108, startY + idx * 46));

    // 底部分割线与校训署名
    ctx.strokeStyle = '#DDD3C1';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(60, 1044); ctx.lineTo(840, 1044); ctx.stroke();

    ctx.fillStyle = '#244F45';
    ctx.font = '400 22px "PengxiWenKai", "Kaiti SC", serif';
    ctx.fillText('读活书 · 立大志 · 成人才 · 会运用', 60, 1090);

    ctx.fillStyle = '#6F685E';
    ctx.font = '400 18px "PengxiWenKai", serif';
    ctx.fillText('蓬溪中学 · 时光影集（1014 学宫启脉 · 1924 创办中学）', 60, 1132);

    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#24211D';
    ctx.font = '600 19px "PengxiSerif", serif';
    ctx.fillText('宁静De太阳族制作', 840, 1090);
    ctx.fillStyle = '#6F685E';
    ctx.font = '400 17px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('抖音号：ningjingDetyz', 840, 1132);
    ctx.restore();

    lastCardDataUrl = cv.toDataURL('image/png');
    if (previewImg) previewImg.src = lastCardDataUrl;
  }

  function setSceneChip(val) {
    activeScene = val;
    document.querySelectorAll('#cardSceneChips button').forEach((b) => b.classList.toggle('active', b.dataset.scene === val));
    if (val === '3d') cached3dDataUrl = capture3dFrame();
    renderPostcard();
  }

  let savedQuoteBeforeCustom = null;
  function openCardModal(defaultTo3d = false, opts = {}) {
    if (!modal) return;
    const savedG = localStorage.getItem('pengxi-grade');
    if (savedG && gradeInp && (!gradeInp.value || gradeInp.value === '蓬中校友')) gradeInp.value = savedG;
    if (opts && opts.customQuote && quoteInp) {
      if (savedQuoteBeforeCustom === null) savedQuoteBeforeCustom = quoteInp.value;
      quoteInp.value = opts.customQuote;
    } else if (savedQuoteBeforeCustom !== null && quoteInp) {
      quoteInp.value = savedQuoteBeforeCustom;
      savedQuoteBeforeCustom = null;
    }
    if (defaultTo3d) {
      cached3dDataUrl = capture3dFrame();
      setSceneChip('3d');
    } else {
      cached3dDataUrl = capture3dFrame();
      renderPostcard();
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeCardModal() {
    if (!modal) return;
    if (savedQuoteBeforeCustom !== null && quoteInp) {
      quoteInp.value = savedQuoteBeforeCustom;
      savedQuoteBeforeCustom = null;
    }
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  if (openBtn) openBtn.addEventListener('click', () => openCardModal(false));
  if (bannerBtn) bannerBtn.addEventListener('click', () => openCardModal(false));
  if (snapBtn) snapBtn.addEventListener('click', () => { checkPhotoStampUnlock(); openCardModal(true); });
  if (closeBtn) closeBtn.addEventListener('click', closeCardModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeCardModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal?.classList.contains('open')) closeCardModal(); });

  document.querySelectorAll('#cardSceneChips button').forEach((b) => b.addEventListener('click', () => setSceneChip(b.dataset.scene)));
  document.querySelectorAll('#cardGradePresets button').forEach((b) => b.addEventListener('click', () => {
    if (gradeInp) gradeInp.value = b.dataset.val;
    localStorage.setItem('pengxi-grade', b.dataset.val);
    renderPostcard();
  }));
  document.querySelectorAll('#cardQuotePresets button').forEach((b) => b.addEventListener('click', () => {
    if (quoteInp) quoteInp.value = b.dataset.val;
    renderPostcard();
  }));
  if (gradeInp) gradeInp.addEventListener('input', () => { localStorage.setItem('pengxi-grade', gradeInp.value.trim().slice(0, 14)); renderPostcard(); });
  if (quoteInp) quoteInp.addEventListener('input', renderPostcard);

  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      if (!lastCardDataUrl) return;
      const a = document.createElement('a');
      const g = (gradeInp?.value || '校友').replace(/[^\u4e00-\u9fa5A-Za-z0-9_-]/g, '');
      a.download = `蓬溪中学纪念明信片_${g || '校友'}.png`;
      a.href = lastCardDataUrl;
      a.click();
    });
  }
  window.__pengxiOpenPostcard = openCardModal;
}
