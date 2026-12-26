import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
function showView(name) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('#mainNav button[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  $('#favNavBtn').classList.toggle('active', name === 'gallery' && $('#galleryTitle').textContent === '我的收藏');
  if (name !== 'gallery') lastView = name;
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
  themeBtn.textContent = t === 'light' ? '暗房' : '暖纸';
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

fetch('data.json?v=14').then((r) => r.json()).then((data) => {
  PHOTOS = data.photos.map((a) => ({ p: a[0], d: a[1], t: a[2], y: a[3], c: a[4], l: a[5], a: a[6], f: a[7] }));
  const badge = $('.btn-badge');
  if (badge) { badge.textContent = `${PHOTOS.length} 幅实拍`; badge.title = `收录 ${PHOTOS.length} 幅校园实拍、历史老照与平面图`; }
  buildTimeline(); buildPlaces(); buildHistoryGallery();
}).catch((err) => { $('#timelineMeta').textContent = '索引加载失败：' + err.message; });

/* ============================================================================
   2. 暖纸莫兰迪建筑沙盘风 · 四川省蓬溪中学 3D 四级立体台地校园
      真实还原「东低西高、南低北高」川中浅丘多层阶梯台地、白砖挡土墙毛石堡坎、
      斜坡环道、绵延凤凰山与西麓浅丘，配 219 幅去重实拍与校史档案
   ============================================================================ */
const canvas = $('#gl');
const pinsLayer = $('#pinsLayer');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xF6F2EA);
scene.fog = new THREE.Fog(0xF6F2EA, 440, 1080);

const camera = new THREE.PerspectiveCamera(34, 1.6, 0.5, 1800);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.panSpeed = 1.1;
controls.maxPolarAngle = Math.PI * 0.478;
controls.minDistance = 20;
controls.maxDistance = 560;

// 温润日光建筑棚拍光效（暖白半球光 + 柔和暖阳 + 淡青背补光）
const hemiLight = new THREE.HemisphereLight(0xFFFDF8, 0xB2AA9C, 0.96);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xFFF4E0, 1.32);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -310; sunLight.shadow.camera.right = 310;
sunLight.shadow.camera.top = 310; sunLight.shadow.camera.bottom = -310;
sunLight.shadow.camera.near = 20; sunLight.shadow.camera.far = 760;
sunLight.shadow.bias = -0.00035; sunLight.shadow.normalBias = 0.04;
scene.add(sunLight);
const fillLight = new THREE.DirectionalLight(0xD8E7F4, 0.34);
fillLight.position.set(-165, 92, -135);
scene.add(fillLight);

let _seed = 10141924;
const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const MAT = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, ...o });

const teachingWinMats = [];
const dormWinMats = [];
const lampMats = [];
const lampLights = [];
const carHeadMats = [];
const carTailMats = [];
const clickableMeshes = [];
const pinRegistry = [];
const edgeMat = new THREE.LineBasicMaterial({ color: 0x7A7266, transparent: true, opacity: 0.18 });

// 真实川中浅丘四级阶梯台地高程基准（东低西高、南低北高）
const GROUND_Y = 0.55;  // Tier 0：学苑路、文星路、400米田径场
const Y_PLAZA  = 2.35;  // Tier 1：大正门、校前广场、勤政楼（高出操场 +1.8m）
const Y_MID    = 5.40;  // Tier 2：文昌大楼 A–E 栋、多功能体育馆高台、西南环岛（+4.85m）
const Y_POOL   = 6.20;  // Tier 2.5：游泳池过渡台地
const Y_AUX    = 9.00;  // Tier 3：书案路、明谦/文杰/逸夫楼、怀昔园、篮球场、2025新综合楼（+8.45m）
const Y_LIFE   = 14.20; // Tier 4：沁馨苑高台食堂、文凰/栖梧/文凤居高坡宿舍、超市（+13.65m）

function getTerrainY(lx, lz) {
  if ((lx <= -118 && lx >= -268 && lz <= -114 && lz >= -162) ||
      (lx <= -206 && lx >= -272 && lz <= 92 && lz >= -146) ||
      (lx <= -178 && lx >= -256 && lz <= 92 && lz >= 54)) {
    return Y_LIFE;
  }
  if (lx <= -88 && lx >= -206 && lz <= 136 && lz >= -114) {
    return Y_AUX;
  }
  if (lx <= -50 && lx >= -138 && lz > 136 && lz <= 186) {
    return Y_POOL;
  }
  if (lx <= 22 && lx > -88 && lz <= 58 && lz >= -116) {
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

const world = new THREE.Group();
scene.add(world);

// 无限暖纸延伸大地（与网页 #F6F2EA 温柔衔接，呈现高级建筑沙盘感）
const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), MAT(0xEFEAE0, { roughness: 0.96 }));
outerGround.rotation.x = -Math.PI / 2; outerGround.position.y = -0.15; outerGround.receiveShadow = true;
world.add(outerGround);

const campus = new THREE.Group();
campus.rotation.y = 0.42;
world.add(campus);
campus.updateMatrixWorld(true);

const toWorld = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), campus.rotation.y);
const DEFAULT_CAM = toWorld(274, 152, 148);
const DEFAULT_TGT = toWorld(-16, 10, -14);
camera.position.copy(DEFAULT_CAM);
controls.target.copy(DEFAULT_TGT);
controls.update();

/* ---------- 精雕几何工厂 ---------- */
function box(p, x, y, z, w, h, d, c, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat));
  p.add(m); return m;
}
function cyl(p, x, y, z, rt, rb, h, c, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  p.add(m); return m;
}
function sphere(p, x, y, z, r, c, o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.wSeg || 14, o.hSeg || 10), o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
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
  p.add(m); return m;
}
function bench(p, x, z, ry = 0, baseY = GROUND_Y + 0.05) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = ry; p.add(g);
  box(g, 0, 0.46, 0, 2.2, 0.09, 0.56, 0x9C7554);
  box(g, 0, 0.88, -0.25, 2.2, 0.44, 0.08, 0x9C7554, { rx: -0.16 });
  for (const sx of [-0.85, 0.85]) box(g, sx, 0.23, 0, 0.1, 0.46, 0.52, 0x4A4C50);
  return g;
}
function addSolidStairs(parent, { x, z, baseY = GROUND_Y, width, steps, totalH, depth, dirX = 0, dirZ = 0, color = 0xE2DBD0, flare = 0 }) {
  const stepH = totalH / steps, stepD = depth / steps;
  for (let i = 0; i < steps; i++) {
    const h = totalH - i * stepH, dist = (i + 0.5) * stepD, w = width + i * flare;
    const bw = dirX !== 0 ? stepD + 0.04 : w, bd = dirZ !== 0 ? stepD + 0.04 : w;
    box(parent, x + dirX * dist, baseY + h / 2, z + dirZ * dist, bw, h, bd, color);
  }
}

// 莫兰迪建筑立面纹理（柔和陶土瓷砖、灰白纤细窗格、浅灰檐线、暖黄夜窗灯光）
function makeFacadeMat({ floors = 5, cols = 12, wall = '#F2EDE4', win = '#738FA1', stripe = '#B66A58', stripeH = 0.28, kind = 'teaching', ac = true }) {
  const draw = (isEmissive) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = isEmissive ? '#000000' : wall;
    ctx.fillRect(0, 0, 512, 256);
    const fh = 256 / floors, cw = 512 / cols;
    if (!isEmissive) {
      ctx.fillStyle = 'rgba(120,114,104,0.06)';
      for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 512, 1);
    }
    for (let f = 0; f < floors; f++) {
      if (!isEmissive) {
        if (stripe) {
          ctx.fillStyle = stripe;
          ctx.fillRect(0, f * fh + fh * (1 - stripeH), 512, fh * stripeH);
          ctx.fillStyle = 'rgba(255,250,242,0.14)';
          for (let by = f * fh + fh * (1 - stripeH) + 3; by < (f + 1) * fh; by += 4) ctx.fillRect(0, by, 512, 1);
        }
        ctx.fillStyle = 'rgba(105,98,88,0.22)';
        ctx.fillRect(0, f * fh, 512, 2.5);
      }
      for (let i = 0; i < cols; i++) {
        const px = 4.5, pyTop = 5.5, pyBot = stripe ? fh * stripeH + 2.5 : 6.5;
        const wx = i * cw + px, wy = f * fh + pyTop;
        const ww = cw - px * 2, wh = Math.max(8, fh - pyTop - pyBot);
        if (isEmissive) {
          if (((f * 7 + i * 11) % 5) !== 0) {
            ctx.fillStyle = (f + i) % 3 === 0 ? '#FFE6A8' : '#FFCD73';
            ctx.fillRect(wx, wy, ww, wh);
          }
        } else {
          ctx.fillStyle = win;
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = 'rgba(255,253,248,0.32)';
          ctx.fillRect(wx, wy, ww, wh * 0.26);
          ctx.fillStyle = 'rgba(244,240,234,0.68)';
          ctx.fillRect(wx + ww * 0.33, wy, 1.3, wh);
          ctx.fillRect(wx + ww * 0.66, wy, 1.3, wh);
          ctx.fillRect(wx, wy + wh * 0.65, ww, 1.4);
          ctx.fillStyle = wall;
          ctx.fillRect(i * cw - 2.2, f * fh, 4.4, fh);
          if (ac && (i % 4 === 1) && f < floors - 1) {
            ctx.fillStyle = '#DED9CF';
            ctx.fillRect(wx + ww - 7, wy + wh + 2, 6, 5);
          }
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return tex;
  };
  const mat = new THREE.MeshStandardMaterial({
    map: draw(false), roughness: 0.85, metalness: 0.03,
    emissive: new THREE.Color(0xFFCB70), emissiveMap: draw(true), emissiveIntensity: 0,
  });
  if (kind === 'teaching') teachingWinMats.push(mat);
  else if (kind === 'dorm') dormWinMats.push(mat);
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

// 多层次自然树木（涂白梧桐/软色香樟/雪松/棕榈/垂柳/春樱秋枫）
function tree(p, x, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, o.baseY ?? GROUND_Y, z); p.add(g);
  if (o.palm) {
    const th = o.h || 3.4;
    cyl(g, 0, th / 2, 0, 0.20, 0.28, th, 0x765C47, { seg: 7 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      box(g, Math.cos(a) * 1.15, th + 0.32, Math.sin(a) * 1.15, 2.2, 0.12, 0.52, 0x567E56, { ry: -a, rz: -0.26, cast: false });
    }
    return g;
  }
  const th = o.h || (2.3 + rnd() * 0.9);
  cyl(g, 0, th / 2, 0, 0.16, 0.25, th, 0x6F5744, { seg: 7 });
  if (o.whitewash) cyl(g, 0, 0.56, 0, 0.26, 0.28, 1.1, 0xF3EFE6, { seg: 7 });
  if (o.pine) {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 3.8, 7), MAT(0x4A6E50));
    c1.position.y = th + 1.1; c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.9, 7), MAT(0x5A7E5E));
    c2.position.y = th + 2.9; c2.castShadow = true; g.add(c2);
    return g;
  }
  const r = o.r || (2.1 + rnd() * 0.85);
  const softGreens = [0x5B7F5C, 0x6A8D66, 0x76996E, 0x4E7353, 0x809E72];
  const leaf = o.leaf ?? softGreens[Math.floor(rnd() * softGreens.length)];
  sphere(g, 0, th + r * 0.72, 0, r, leaf, { sy: o.willow ? 1.18 : 0.84 });
  sphere(g, r * 0.46, th + r * 0.50, r * 0.28, r * 0.64, leaf, { sy: 0.82, cast: false });
  sphere(g, -r * 0.38, th + r * 0.56, -r * 0.26, r * 0.56, leaf, { sy: 0.84, cast: false });
  if (o.willow) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cyl(g, Math.cos(a) * r * 0.72, th + 0.45, Math.sin(a) * r * 0.72, 0.04, 0.11, 2.2, 0x86A873, { seg: 5, cast: false });
    }
  } else if (o.blossom) {
    for (let i = 0; i < 4; i++) sphere(g, (rnd() - 0.5) * r, th + r * 0.8, (rnd() - 0.5) * r, r * 0.40, o.blossom, { cast: false });
  }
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
    pinRegistry.push({ el, anchor, priority, tier });
  }
}

function makeBlock(parent, { x, z, w, h, d, baseY = GROUND_Y, floors = 5, cols = 12, wall = '#F2EDE4', win = '#738FA1', stripe = '#B66A58', stripeH = 0.26, kind = 'teaching', ry = 0, roofColor = 0xDDD6C8, endSolidColor = null }) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = ry;
  const sideMat = makeFacadeMat({ floors, cols, wall, win, stripe, stripeH, kind });
  const endMat = endSolidColor
    ? MAT(endSolidColor, { roughness: 0.88 })
    : makeFacadeMat({ floors, cols: Math.max(2, Math.round(cols * (d / w))), wall, win, stripe, stripeH, kind });
  const roofMat = MAT(roofColor, { roughness: 0.88 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [endMat, endMat, roofMat, roofMat, sideMat, sideMat]);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), edgeMat));
  g.add(body);
  box(g, 0, 0.38, 0, w + 0.5, 0.76, d + 0.5, 0xD2CABB);
  box(g, 0, h + 0.34, 0, w + 0.35, 0.68, d + 0.35, 0xEAE4D8);
  box(g, w * 0.24, h + 1.25, 0, Math.min(4.6, w * 0.15), 1.5, Math.min(3.8, d * 0.36), 0xE2DBD0);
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
  const topMat = MAT(topColor, { roughness: 0.94 });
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
  return mesh;
}

// 绿草斜坡护坎（衔接高低两级台地，立体感鲜明！）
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
  const m = new THREE.Mesh(geo, MAT(col, { roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  campus.add(m);
}

// 实心斜坡车行道（平滑顶面 + 内缩底座，绝不悬空亦无横纹穿模）
function addSlopedRoad(x0, z0, y0, x1, z1, y1, w = 10, col = 0xE2DBD0) {
  const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0;
  const hLen = Math.hypot(dx, dz);
  const fullLen = Math.hypot(hLen, dy);
  const yaw = -Math.atan2(dz, dx);
  const pitch = Math.atan2(dy, hLen);
  const g = new THREE.Group();
  g.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.08, (z0 + z1) / 2);
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  g.rotation.z = pitch;
  const top = new THREE.Mesh(new THREE.BoxGeometry(fullLen + 0.6, 0.32, w), MAT(col, { roughness: 0.90 }));
  top.receiveShadow = true; top.castShadow = true;
  g.add(top);
  campus.add(g);
  const steps = Math.max(5, Math.ceil(hLen / 5));
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const px = x0 + dx * t, pz = z0 + dz * t, py = y0 + dy * t;
    const baseH = Math.max(0.25, py - 0.42);
    box(campus, px, baseH / 2, pz, hLen / steps + 0.2, baseH, w - 0.5, 0xC4BDB0, { ry: yaw, cast: false });
  }
}

// Tier 0（最低基底，Y = 0.55）：全校实景有机多边形底盘（含田径场与周边边界）
addTerracePlateau([
  [158, -116], [158, 196], [-142, 196], [-222, 152], [-266, 98],
  [-268, -86], [-234, -138], [-136, -158], [-68, -142], [18, -184], [122, -162],
], GROUND_Y, { topColor: 0xC4D3B6, sideColor: 0xB8B1A3, rimColor: 0xDDD6C8 });

// Tier 1（Y = 2.35，+1.8m）：大正门、校前广场与勤政楼台地
addTerracePlateau([
  [158, -116], [158, -18], [22, -18], [22, -116],
], Y_PLAZA, { topColor: 0xC6D5B8, sideColor: 0xB5AFA2, rimColor: 0xDED8CC });

// Tier 2A（Y = 5.40，+4.85m）：文昌大楼 A–E 栋教学台地与西南环岛
addTerracePlateau([
  [22, -116], [22, 58], [-88, 58], [-88, -116],
], Y_MID, { topColor: 0xC2D2B4, sideColor: 0xACA69A, rimColor: 0xDDD7CB });

// Tier 2B（Y = 5.40，+4.85m）：多功能体育馆高台（紧贴看台背后 4.85m 白瓷砖高挡土墙＋毛石堡坎！）
addTerracePlateau([
  [35, 62], [35, 182], [-50, 182], [-50, 62],
], Y_MID, { topColor: 0xC0D0B2, sideColor: 0xC4C0B8, rimColor: 0xE2DDD3 });
// 2026 贡嘎杯实拍标志：看台背后白瓷砖高挡墙 + 墙根深灰毛石堡坎
box(campus, 35.15, GROUND_Y + 1.0, 108, 0.45, 2.0, 106, 0x7A7E82);
box(campus, 35.18, GROUND_Y + 3.4, 108, 0.36, 2.85, 106, 0xEAE8E2);
box(campus, 34.4, Y_MID + 0.55, 108, 1.4, 1.0, 104, 0x5A7E56);

// Tier 2.5（Y = 6.20）：游泳池过渡台地
addTerracePlateau([
  [-50, 136], [-50, 186], [-138, 186], [-138, 136],
], Y_POOL, { topColor: 0xBED0B1, sideColor: 0xA8A397, rimColor: 0xDAD4C7 });

// Tier 3（Y = 9.00，+8.45m）：西侧辅楼台地（书案路、明谦/文杰/逸夫楼、怀昔园、篮球场、2025新综合楼）
addTerracePlateau([
  [-88, -114], [-88, 136], [-206, 136], [-206, -114],
], Y_AUX, { topColor: 0xBCCEAF, sideColor: 0xA49E92, rimColor: 0xD8D2C5 });

// Tier 4（Y = 14.20，+13.65m）：依山最高生活台地（沁馨苑食堂、文凰居、栖梧居、超市、文凤居）
addTerracePlateau([
  [-118, -158], [-118, -114], [-206, -114], [-206, 54], [-178, 54], [-178, 92],
  [-256, 92], [-268, 56], [-268, -86], [-234, -138],
], Y_LIFE, { topColor: 0xB6CAA9, sideColor: 0x8F8A80, rimColor: 0xD4CEC1 });

// 各级台地之间真实绿草斜坡护坎（消除呆板垂直刀切，还原川中浅丘坡坎质感！）
addGrassSlope(-88, -112, -88, 56, Y_MID, Y_AUX, 6.2, 0x8AA678);     // 书案路东侧（俯瞰西南环岛与文昌后坡）
addGrassSlope(-50, 66, -50, 134, Y_MID, Y_AUX, 5.6, 0x87A375);      // 篮球场东侧下望体育馆高台
addGrassSlope(-118, -114, -206, -114, Y_AUX, Y_LIFE, 7.2, 0x7E9C6D);// 沁馨苑南侧依山切坡草坡（与实拍一致）
addGrassSlope(-206, -114, -206, 54, Y_AUX, Y_LIFE, 7.2, 0x7E9C6D);  // 栖梧居东侧依山草坡
addGrassSlope(-178, 92, -252, 92, Y_AUX, Y_LIFE, 6.5, 0x829F71);    // 文凤居南侧朝向新综合楼草坡
addGrassSlope(-52, 186, -138, 186, GROUND_Y, Y_POOL, 7.5, 0x8FA97D);// 游泳池南侧坡坎下望文星路

// 温润米白石材校内立体主干道网（平段 + 真实上坡斜坡段！）
const roadMat = MAT(0xE2DBD0, { roughness: 0.91 });
const addRoad = (x, z, w, d, y = GROUND_Y) => {
  box(campus, x, y + 0.03, z, w, 0.06, d, 0, { mat: roadMat, cast: false });
};
addRoad(17, -28, 10, 146, Y_MID);       // 跪象路东段（文昌前）
addRoad(-95, -24, 10, 174, Y_AUX);      // 书案路（Tier 3）
addRoad(-146, 58, 114, 10, Y_AUX);      // 跪象路南西段（Tier 3）
addRoad(-154, -116, 118, 9, Y_LIFE);    // 环溪路北高段（食堂门前）
addRoad(-212, -22, 9.5, 162, Y_LIFE);   // 环溪路西高段（宿舍区门前）
addRoad(-32, -112, 108, 9, Y_MID);      // 跪象路北环（Tier 2）
addRoad(-44, 122, 11, 112, Y_MID);      // 文体路（体育馆西侧平台）
addRoad(-136, 98, 10, 74, Y_AUX);       // 英才路（新综合楼与篮球场之间）

// 关键上坡斜坡道路（串联四级台地，车辆与学生沿坡上行！）
addSlopedRoad(46, -112, Y_PLAZA, 20, -112, Y_MID, 9.0);     // 跪象路东北坡道（广场→文昌北）
addSlopedRoad(-84, -112, Y_MID, -102, -112, Y_AUX, 9.0);    // 跪象路转书案路北坡道
addSlopedRoad(-102, -112, Y_AUX, -126, -116, Y_LIFE, 8.8);  // 环溪路北段上坡进食堂
addSlopedRoad(-46, 58, Y_MID, -94, 58, Y_AUX, 9.5);         // 跪象路南段爬坡（体育馆北→书案路）
addSlopedRoad(-192, 56, Y_AUX, -212, 34, Y_LIFE, 9.0);      // 环溪路西南段「沿环形大道上行」进宿舍区
addSlopedRoad(58, 60, GROUND_Y, 26, 68, Y_MID, 10.5);       // 体育馆机动车专用通道（操场北端爬坡上体育馆台地！）
addSlopedRoad(36, 184, GROUND_Y, 16, 174, Y_MID, 10.0);     // 体育馆南侧引道（文星路爬坡上体育馆正门）
addSlopedRoad(-136, 198, GROUND_Y, -136, 136, Y_AUX, 9.5);  // 英才路南门坡道（文星路上坡进南校门）

// 校内凤凰山（海拔 391.89m，背靠勤政楼拔地而起至相对高差 ~29m）+ 西麓/北麓绵延浅丘山岭！
const phoenixHill = new THREE.Group(); campus.add(phoenixHill);
const hillTerraces = [
  // 凤凰山主峰（勤政楼正北后方，从 Tier 1 抬升至 Y = 29.2！）
  [54, -142, 56, 7.2, 32, 0x91AC80, Y_PLAZA - 0.5],
  [54, -145, 45, 13.8, 25, 0x7D9A6D, Y_PLAZA - 0.5],
  [54, -147, 33, 20.5, 19, 0x6D8D60, Y_PLAZA - 0.5],
  [54, -149, 19, 26.8, 13, 0x5E7F54, Y_PLAZA - 0.5],
  // 凤凰山西肩岭（天象馆与文昌A北后方）
  [-14, -146, 44, 7.5, 26, 0x93AE83, Y_MID - 0.5],
  [-14, -150, 29, 14.2, 18, 0x7E9C6F, Y_MID - 0.5],
  // 北麓与西麓绵延浅丘山带（1:1 还原校门全景照片中宿舍与食堂背后环抱全校的青翠山脊！）
  [-155, -178, 54, 10.5, 24, 0x89A579, Y_LIFE - 1.5],
  [-228, -166, 48, 12.2, 26, 0x7E9B6E, Y_LIFE - 1.5],
  [-292, -62, 36, 11.0, 56, 0x85A276, Y_LIFE - 2.0],
  [-290, 42, 34, 10.2, 48, 0x8BA77B, Y_LIFE - 2.0],
  [-252, 128, 38, 8.5, 32, 0x92AC82, Y_AUX - 1.0],
];
for (const [hx, hz, rx, hy, rz, col, by] of hillTerraces) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.68, rx, hy, 24), MAT(col, { roughness: 0.96 }));
  m.scale.set(1, 1, rz / rx); m.position.set(hx, by + hy / 2, hz); m.receiveShadow = true; m.castShadow = false;
  phoenixHill.add(m);
}
// 凤凰山主峰 + 西肩岭 + 西麓北麓山脊共 165 棵浓密苍翠山林，打造真实川中丘陵绿海天际线！
for (let i = 0; i < 165; i++) {
  let tx, tz, ty;
  if (i < 115) {
    const westPeak = i >= 82;
    const cx = westPeak ? -14 : 54, cz = westPeak ? -149 : -146;
    const rxMax = westPeak ? 36 : 48, rzScale = 0.56;
    const baseH = westPeak ? Y_MID : Y_PLAZA;
    const maxH = westPeak ? 13.5 : 25.5;
    const a = rnd() * Math.PI * 2, rad = 3 + rnd() * rxMax;
    tx = cx + Math.cos(a) * rad; tz = cz + Math.sin(a) * rad * rzScale;
    if (tz > -118) continue;
    const distNorm = Math.min(1, Math.hypot((tx - cx) / (rxMax + 8), (tz - cz) / ((rxMax + 8) * rzScale)));
    ty = baseH + Math.max(0.5, (1 - distNorm) * maxH);
  } else {
    // 西麓/北麓浅丘山岭林带（宿舍与食堂后坡）
    const northRidge = i < 138;
    if (northRidge) {
      tx = -245 + rnd() * 145; tz = -164 - rnd() * 26;
      ty = Y_LIFE + 3.5 + rnd() * 6.5;
    } else {
      tx = -274 - rnd() * 32; tz = -112 + rnd() * 210;
      ty = Y_LIFE + 2.5 + rnd() * 6.2;
    }
  }
  tree(phoenixHill, tx, tz, {
    baseY: ty, h: 2.2 + rnd() * 1.5, r: 2.2 + rnd() * 1.4,
    pine: i % 3 === 0,
    leaf: i % 11 === 0 ? 0x927858 : (i % 4 === 0 ? 0x456947 : (i % 2 === 0 ? 0x547A52 : 0x648A5E)),
  });
}
// 凤凰山顶优雅八角亭（坐落山顶 Y = 28.8）
const hilltop = new THREE.Group(); hilltop.position.set(54, Y_PLAZA + 26.3, -149); phoenixHill.add(hilltop);
cyl(hilltop, 0, 0.35, 0, 3.5, 3.9, 0.7, 0xDBD5C9, { seg: 8 });
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  cyl(hilltop, Math.cos(a) * 2.6, 2.0, Math.sin(a) * 2.6, 0.12, 0.13, 3.2, 0x8C4339, { seg: 6 });
}
const topRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.1, 8), MAT(0x5E6268, { roughness: 0.82 }));
topRoof.position.y = 4.6; topRoof.castShadow = true; hilltop.add(topRoof);

// 凤凰山后方半透明淡化高楼剪影（依山势坐落高处，还原实拍山顶住宅天际线）
const ghostWall = MAT(0xE2DCD0, { transparent: true, opacity: 0.46, roughness: 0.94 });
const ghostWarm = MAT(0xDDD2BE, { transparent: true, opacity: 0.48, roughness: 0.92 });
const ghostRoof = MAT(0xB89382, { transparent: true, opacity: 0.44, roughness: 0.92 });
const ghostFrame = MAT(0x887C6E, { transparent: true, opacity: 0.42, roughness: 0.88 });
for (const [hx, hz, hh] of [[52, -192, 46], [82, -186, 48], [116, -174, 44]]) {
  box(campus, hx, Y_MID + hh / 2, hz, 24, hh, 13, 0, { ry: 0.24, mat: ghostWarm, cast: false });
  box(campus, hx, Y_MID + hh + 1.8, hz, 16, 0.45, 9, 0, { ry: 0.24, mat: ghostFrame, cast: false });
  for (const fx of [-7.5, 0, 7.5]) box(campus, hx + fx * Math.cos(0.24), Y_MID + hh + 0.9, hz - fx * Math.sin(0.24), 0.45, 1.8, 0.45, 0, { mat: ghostFrame, cast: false });
}
[[-48, -198], [-12, -212], [20, -208]].forEach(([tx, tz]) => {
  box(campus, tx, Y_AUX + 9, tz, 30, 18, 11.5, 0, { ry: 0.34, mat: ghostWall, cast: false });
  box(campus, tx, Y_AUX + 18.4, tz, 30.4, 0.8, 11.9, 0, { ry: 0.34, mat: ghostRoof, cast: false });
});
for (const [cx, cz, ch] of [[-128, -238, 46], [-152, -244, 50], [-180, -232, 42]]) {
  box(campus, cx, Y_AUX + ch / 2, cz, 18, ch, 14, 0, { mat: ghostWarm, cast: false });
}
for (let vz = -120; vz <= 140; vz += 36) {
  box(campus, 218, GROUND_Y + 8, vz, 24, 16, 13, 0, { mat: ghostWall, cast: false });
  box(campus, 218, GROUND_Y + 16.4, vz, 24.4, 0.8, 13.4, 0, { mat: ghostRoof, cast: false });
}

// 东侧学苑路 + 南侧文星路（柔和灰石路面，不黑硬！）
const asphaltMat = MAT(0x74777C, { roughness: 0.92 });
box(campus, 178, 0.25, 15, 24, 0.5, 620, 0, { mat: asphaltMat, cast: false });
box(campus, 164, 0.36, 15, 5, 0.6, 620, 0xDFD9CE, { cast: false });
box(campus, 192, 0.36, 15, 5, 0.6, 620, 0xDFD9CE, { cast: false });
for (let z = -250; z <= 270; z += 18) box(campus, 178, 0.52, z, 0.35, 0.04, 7.5, 0xF2EFE6, { cast: false });
box(campus, -20, 0.25, 214, 620, 0.5, 24, 0, { mat: asphaltMat, cast: false });
for (let x = -270; x <= 250; x += 20) box(campus, x, 0.52, 214, 8, 0.04, 0.35, 0xF2EFE6, { cast: false });
for (let z = -170; z <= 185; z += 18) {
  if (z > -82 && z < -28) continue;
  tree(campus, 161.5, z, { whitewash: true, h: 2.3, r: 1.9 });
  tree(campus, 193.5, z, { whitewash: true, h: 2.3, r: 2.0 });
}

/* ============================================================================
   4. 正门（学苑路289号）、温润红石碑、弧形百叶门房 & 校前广场（Tier 1: Y_PLAZA = 2.35）
   ============================================================================ */
const gateGroup = new THREE.Group(); campus.add(gateGroup);

const plazaFloor = new THREE.Mesh(
  new THREE.BoxGeometry(132, 0.14, 58),
  new THREE.MeshStandardMaterial({ map: makePlazaTex(), roughness: 0.88 })
);
plazaFloor.position.set(90, Y_PLAZA + 0.05, -49); plazaFloor.receiveShadow = true; gateGroup.add(plazaFloor);
box(gateGroup, 90, Y_PLAZA + 0.125, -38.5, 130, 0.03, 1.35, 0xDAC9A8, { cast: false });
box(gateGroup, 90, Y_PLAZA + 0.125, -44.2, 130, 0.03, 1.35, 0xDAC9A8, { cast: false });

// 校门外学苑路前坪斜坡引道（从学苑路 0.55 平顺爬升至校门广场 2.35！）
const gateForecourt = new THREE.Mesh(
  new THREE.BoxGeometry(13.5, 0.18, 66),
  new THREE.MeshStandardMaterial({ map: makeGateDiamondTex(), roughness: 0.92 })
);
gateForecourt.position.set(162.2, (GROUND_Y + Y_PLAZA) / 2, -48);
gateForecourt.rotation.z = -Math.atan2(Y_PLAZA - GROUND_Y, 13.2);
gateForecourt.receiveShadow = true; gateGroup.add(gateForecourt);
box(gateGroup, 160.2, (GROUND_Y + Y_PLAZA) / 4, -48, 8.2, (GROUND_Y + Y_PLAZA) / 2, 65.5, 0x9C9890, { cast: false });
for (let pz = -76; pz <= -20; pz += 4.2) {
  if (pz > -59 && pz < -45) continue;
  stoneBall(gateGroup, 167.2, pz, 0.62);
}
for (let zb = -56; zb <= -36; zb += 2.6) box(gateGroup, 174.5, 0.54, zb, 7.2, 0.03, 1.1, 0xF2EFE6, { cast: false });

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
buildGoldFence(156, -16, 156, 174, 16, GROUND_Y);
buildGoldFence(156, -108, 156, -78, 3, Y_PLAZA);
buildGoldFence(156, 174, 44, 174, 10, GROUND_Y);
buildGoldFence(44, -20.5, 154, -20.5, 10, Y_PLAZA);

// 校前广场（2.35）与下方田径场（0.55）之间的阶梯绿篱、宣传栏与宽石阶（1:1 对照校门俯拍实景！）
box(gateGroup, 98, Y_PLAZA + 0.48, -18.4, 108, 0.82, 2.2, 0x5E8258);
addSolidStairs(gateGroup, { x: 96, z: -17.5, baseY: GROUND_Y, width: 32, steps: 6, totalH: Y_PLAZA - GROUND_Y, depth: 4.5, dirX: 0, dirZ: 1, color: 0xDDD6C8 });
for (const bx of [62, 96, 126]) {
  box(gateGroup, bx - 2.4, Y_PLAZA + 1.9, -18.0, 0.14, 2.9, 0.14, 0xA8ACA8);
  box(gateGroup, bx + 2.4, Y_PLAZA + 1.9, -18.0, 0.14, 2.9, 0.14, 0xA8ACA8);
  const bd = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 2.4, 0.2),
    MAT(0xFFFFFF, { map: makeSignTex(['读活书 · 立大志', '成人才 · 会运用'], { bg: '#F7F3EA', fg: '#2C4F46', border: '#B8B2A6', font: 'bold 46px "Songti SC", serif', cw: 512, ch: 200 }) })
  );
  bd.position.set(bx, Y_PLAZA + 2.8, -18.0); bd.castShadow = true; gateGroup.add(bd);
}
for (const px of [52, 74, 84, 110, 140]) tree(gateGroup, px, -15.2, { baseY: GROUND_Y, palm: true, h: 3.2 });
for (const bx of [48, 72, 102, 132]) bench(gateGroup, bx, -22.8, 0, Y_PLAZA + 0.05);

// 温润古砖红斜坡校名石碑「四川省蓬溪中学」（坐落正门广场 Tier 1）
const monument = new THREE.Group(); monument.position.set(156.2, Y_PLAZA, -34.5); gateGroup.add(monument);
box(monument, 0, 0.34, 0, 3.5, 0.68, 15.8, 0xACA69C);
box(monument, 0, 0.72, 0, 3.0, 0.16, 15.0, 0x62855C);
const monoBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.6, 14.4), MAT(0xAE5545, { roughness: 0.72 }));
monoBody.position.set(0, 1.82, 0); monoBody.rotation.z = -0.20; monoBody.castShadow = true; monument.add(monoBody);
const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.82, 0); faceGroup.rotation.z = -0.20;
const np = new THREE.Mesh(
  new THREE.PlaneGeometry(13.6, 2.1),
  MAT(0xFFFFFF, { map: makeSignTex(['四川省蓬溪中学'], { bg: '#AE5545', fg: '#F0D58A', font: 'bold 114px "Songti SC", "STSong", serif', cw: 1400, ch: 230 }), roughness: 0.65 })
);
np.position.set(0.70, 0, 0); np.rotation.y = Math.PI / 2; faceGroup.add(np); monument.add(faceGroup);
box(monument, -1.55, 2.2, 0, 0.14, 3.6, 13.8, 0xA8C8D4, { matOpts: { transparent: true, opacity: 0.44, roughness: 0.16, metalness: 0.25 } });
for (const gz of [-5.8, -2.9, 0, 2.9, 5.8]) box(monument, -1.62, 2.2, gz, 0.28, 3.65, 0.12, 0xCFD5D8);
for (const tz of [-29, -34.5, -40]) tree(gateGroup, 152.2, tz, { baseY: Y_PLAZA, h: 2.2, r: 1.85, leaf: 0x9C474E });
tree(gateGroup, 151.5, -25.2, { baseY: Y_PLAZA, h: 2.8, r: 2.6, leaf: 0x527853 });

// 门房 + 琥珀黄「接待室」门框 + 三道递减弧形百叶风帆拱肋 + 轻盈平顶伸缩门通道
const guardHouse = new THREE.Group(); guardHouse.position.set(148.5, Y_PLAZA, -27.5); gateGroup.add(guardHouse);
box(guardHouse, 0, 1.85, 0, 9.2, 3.7, 13.6, 0xEFECE6, { edge: true });
box(guardHouse, 0, 3.85, 0, 9.7, 0.34, 14.2, 0x7A7F84);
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
// 门房北侧紧接轻盈平顶门岗雨棚（行人通道）
box(guardHouse, 1.2, 3.45, -10.2, 5.2, 0.32, 6.8, 0xE6E1D6);
for (const px of [-1.0, 3.4]) cyl(guardHouse, px, 1.72, -13.2, 0.16, 0.18, 3.4, 0x7A7E82, { seg: 8 });

// 2025–2026 改造的南校门（Tier 3 英才路口）与拓宽后的后校门（东北角）
const southGate = new THREE.Group(); southGate.position.set(-136, Y_AUX, 128); gateGroup.add(southGate);
box(southGate, -5.8, 1.5, 0, 3.2, 3.0, 4.2, 0xEFECE6, { edge: true });
box(southGate, 0, 3.2, 0, 15.2, 0.42, 4.6, 0xDDD6C8);
box(southGate, 6.6, 1.5, 0, 0.85, 3.0, 0.85, 0xC8BFA8);
box(southGate, 0, 0.82, 0, 9.5, 1.55, 0.32, 0xCFD2D6, { matOpts: { metalness: 0.45, roughness: 0.4 } });

const backGate = new THREE.Group(); backGate.position.set(152, GROUND_Y, -148); gateGroup.add(backGate);
box(backGate, 0, 1.45, -5.2, 3.4, 2.9, 3.2, 0xEFECE6, { edge: true });
box(backGate, 0, 0.8, 0.5, 0.35, 1.5, 8.2, 0xCFD2D6);

box(gateGroup, 154.8, Y_PLAZA + 0.88, -58, 0.42, 1.75, 12, 0xCFD1D4, { matOpts: { metalness: 0.55, roughness: 0.38 } });
const barrierArms = [];
for (const bz of [-48, -68]) {
  box(gateGroup, 151.5, Y_PLAZA + 0.62, bz, 0.55, 1.24, 0.55, 0xCFA04E);
  const arm = new THREE.Group(); arm.position.set(151.5, Y_PLAZA + 1.0, bz);
  box(arm, 0, 0, bz === -48 ? -3.0 : 3.0, 0.12, 0.14, 6.0, 0xECEAE4);
  box(arm, 0, 0, bz === -48 ? -4.5 : 4.5, 0.13, 0.15, 1.5, 0xB85648);
  gateGroup.add(arm); barrierArms.push(arm);
}
for (let pz = -68; pz <= -26; pz += 4.2) stoneBall(gateGroup, 33.5, pz, Y_PLAZA + 0.10);
for (const [fx, fz] of [[36, -62], [36, -52], [36, -32], [36, -25], [142, -52], [142, -64]]) flowerPot(gateGroup, fx, fz, Y_PLAZA + 0.10);

// 广场东北角圆形造型绿篱花坛 + 高杆灯塔
cyl(gateGroup, 118, Y_PLAZA + 0.42, -63, 6.2, 6.6, 0.72, 0xDFD9CE, { seg: 28 });
cyl(gateGroup, 118, Y_PLAZA + 0.78, -63, 5.6, 5.6, 0.30, 0x62875C, { seg: 28 });
sphere(gateGroup, 118, Y_PLAZA + 1.48, -63, 2.5, 0x52784F, { sy: 0.52 });
sphere(gateGroup, 114.8, Y_PLAZA + 1.2, -61.5, 1.7, 0x668C5F, { sy: 0.48 });
sphere(gateGroup, 121.0, Y_PLAZA + 1.2, -64.2, 1.7, 0x668C5F, { sy: 0.48 });
highMastLamp(gateGroup, 114, -67, 17.0, Y_PLAZA);
highMastLamp(gateGroup, 44, -22, 17.0, Y_PLAZA);

// 升旗台（广场西端中轴）
const flagGroup = new THREE.Group(); flagGroup.position.set(35.5, Y_PLAZA + 0.12, -41); gateGroup.add(flagGroup);
box(flagGroup, 0, 0.24, 0, 3.0, 0.48, 9.2, 0xDBD5C9);
const flags = [];
[[-2.7, 11.8, 0x456F9E], [0, 14.0, 0xBF3A32], [2.7, 11.8, 0x456F9E]].forEach(([fz, fh, col]) => {
  cyl(flagGroup, 0, fh / 2 + 0.38, fz, 0.07, 0.11, fh, 0xE2E3E4, { seg: 8, matOpts: { metalness: 0.6, roughness: 0.3 } });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.45, 6, 2), MAT(col, { side: THREE.DoubleSide, roughness: 0.72 }));
  fl.position.set(-1.15, fh - 0.52, fz); flagGroup.add(fl); flags.push(fl);
});

function makeParkedCar(p, x, z, ry, col, baseY = Y_PLAZA + 0.12) {
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = ry; p.add(g);
  box(g, 0, 0.65, 0, 4.2, 0.74, 1.82, col);
  box(g, -0.25, 1.22, 0, 2.3, 0.58, 1.58, 0xD8E2EA);
  for (const [wx, wz] of [[-1.28, 0.84], [1.28, 0.84], [-1.28, -0.84], [1.28, -0.84]]) {
    cyl(g, wx, 0.33, wz, 0.33, 0.33, 0.22, 0x3A3D42, { rx: Math.PI / 2, seg: 10 });
  }
}
const carCols = [0xEFECE6, 0x4B5158, 0xA8574C, 0x8F98A0, 0xDFD8CE, 0x526578];
[48, 56, 64, 72, 80, 88].forEach((px, i) => makeParkedCar(gateGroup, px, -26.2, Math.PI / 2, carCols[i % carCols.length]));
[60, 68, 76, 84, 92].forEach((px, i) => makeParkedCar(gateGroup, px, -70.8, Math.PI / 2, carCols[(i + 2) % carCols.length]));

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
const adminEndMat = MAT(0xECEAE4, { roughness: 0.84 });

const adminMain = new THREE.Mesh(new THREE.BoxGeometry(66, 17.2, 13.5), [adminEndMat, adminEndMat, MAT(0xDDD6C8), MAT(0xDDD6C8), adminMat, adminMat]);
adminMain.position.set(78, Y_PLAZA + 8.6, -88); adminMain.castShadow = true; adminMain.receiveShadow = true;
adminGroup.add(adminMain);
box(adminGroup, 78, Y_PLAZA + 17.55, -88, 66.5, 0.72, 13.9, 0xEAE4D8);
box(adminGroup, 83, Y_PLAZA + 8.8, -81.1, 4.4, 17.6, 1.4, 0x546E7D, { matOpts: { roughness: 0.25, metalness: 0.28 } });
for (let my = 3.2; my <= 16.0; my += 3.2) box(adminGroup, 83, Y_PLAZA + my, -80.35, 4.5, 0.24, 0.14, 0xEAE6DE);

const roofBanner = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 2.7),
  new THREE.MeshBasicMaterial({
    map: makeSignTex(['建中华名校  育民族英才'], { fg: '#B84A3A', transparent: true, font: 'bold 78px "Songti SC", "STSong", serif', cw: 1280, ch: 120 }),
    transparent: true, side: THREE.DoubleSide,
  })
);
roofBanner.position.set(76, Y_PLAZA + 19.2, -80.8); adminGroup.add(roofBanner);

const eastWing = new THREE.Group(); eastWing.position.set(121, Y_PLAZA, -82); eastWing.rotation.y = -0.32; adminGroup.add(eastWing);
box(eastWing, -3, 8.8, 0, 14, 17.6, 14.5, 0xEEECE6, { edge: true });
cyl(eastWing, 4.0, 8.8, 0, 7.25, 7.25, 17.6, 0xEEECE6, { seg: 20 });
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

const arcSegs = 6, arcR = 26, arcCx = 110, arcCz = -108;
for (let i = 0; i < arcSegs; i++) {
  const am = Math.PI * 0.5 - ((i + 0.5) / arcSegs) * 0.42;
  const seg = new THREE.Mesh(new THREE.BoxGeometry(4.4, 17.2, 13.5), [adminEndMat, adminEndMat, MAT(0xDDD6C8), MAT(0xDDD6C8), adminArcMat, adminArcMat]);
  seg.position.set(arcCx + Math.cos(am) * (arcR - 6.5), Y_PLAZA + 8.6, arcCz + Math.sin(am) * (arcR - 6.5));
  seg.rotation.y = Math.PI * 0.5 - am; seg.castShadow = true; seg.receiveShadow = true;
  adminGroup.add(seg);
}

const wallGroup = new THREE.Group(); adminGroup.add(wallGroup);
[
  { x: 96, z: -74.5, w: 9.2, h: 3.1, title: '凤 凰 苑' },
  { x: 82, z: -74.5, w: 8.6, h: 2.7, title: null },
  { x: 68, z: -74.5, w: 8.4, h: 2.4, title: null },
  { x: 54, z: -74.5, w: 8.0, h: 2.1, title: null },
].forEach((cw) => {
  box(wallGroup, cw.x, Y_PLAZA + cw.h / 2, cw.z, cw.w, cw.h, 0.72, 0xCCC9C2, { edge: true });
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

// 坡脚圆形台座「天象馆」（抬升至 Y_PLAZA + 1.4 过渡至凤凰山坡脚与文昌A栋台地！）
const planetGroup = new THREE.Group(); planetGroup.position.set(37, Y_PLAZA + 1.4, -87.5); campus.add(planetGroup);
cyl(planetGroup, 0, -0.7, 0, 9.2, 10.2, 1.4, 0xD2CCC0, { seg: 24 });
// 底层两层玻璃幕墙门厅
box(planetGroup, 0, 4.4, 0, 12.2, 8.8, 12.2, 0x5A7682, { matOpts: { roughness: 0.24, metalness: 0.28 } });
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
wcBlocks.forEach((b) => {
  const blk = makeBlock(wenchangGroup, { ...b, baseY: Y_MID, floors: 5, cols: 14, ...wcStyle });
  pitchedRoof(blk, -b.w * 0.18, b.h + 0.65, 0, b.w * 0.52, b.d * 0.86, 2.2, 0x5C636B, 'x');
});

makeBlock(wenchangGroup, { x: 1.0, z: -36, w: 11.2, h: 13.4, d: 126, baseY: Y_MID, floors: 4, cols: 22, wall: '#EEECE6', win: '#637F91', stripe: '#C68876', stripeH: 0.18 });

// 实拍逐栋放大核实确认的三组八字标语（A/C 栋属客观盲区，保持素雅留白不臆造）
const bWallSign = makeSignTex(['B栋', '治学严谨', '为人师表'], { bg: '#EEF0F2', fg: '#B49149', vertical: true, font: 'bold 54px "Songti SC", serif', cw: 360, ch: 680 });
const dWallSign = makeSignTex(['D栋', '奉献为乐', '成才为荣'], { bg: '#EEF0F2', fg: '#B49149', vertical: true, font: 'bold 54px "Songti SC", serif', cw: 360, ch: 680 });
const eWallSign = makeSignTex(['E栋', '团结求是', '追求卓越'], { bg: '#EEF0F2', fg: '#B49149', vertical: true, font: 'bold 54px "Songti SC", serif', cw: 360, ch: 680 });

addSailTower(wenchangGroup, 7.6, -90, 22.0, { winSide: 1 });
addSailTower(wenchangGroup, 7.6, -61, 24.0, { sideSign: bWallSign, winSide: 1 });
addSailTower(wenchangGroup, 7.6, -15, 24.0, { sideSign: dWallSign, winSide: -1 });
addSailTower(wenchangGroup, 7.6, +20, 23.2, { sideSign: eWallSign, winSide: -1 });

// 文昌大楼正东门廊（Tier 2 = 5.40，外接下沉至校前广场 2.35 的两段式宏伟宽大石梯步！）
const portal = new THREE.Group(); portal.position.set(8.5, Y_MID, -38); wenchangGroup.add(portal);
box(portal, -2, 1.45, 0, 12.0, 2.9, 36, 0xE2DBD0);
box(portal, -2, 9.5, 0, 8.2, 11.0, 19.0, 0xEEEBE4);
const led = new THREE.Mesh(
  new THREE.PlaneGeometry(16.8, 1.15),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['读活书 · 立大志 · 成人才 · 会运用'], { bg: '#382220', fg: '#F0B67A', font: 'bold 48px "Songti SC", serif', cw: 1024, ch: 92 }) })
);
led.position.set(2.15, 9.6, 0); led.rotation.y = Math.PI / 2; portal.add(led);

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
const goldTitle = new THREE.Mesh(
  new THREE.PlaneGeometry(14.5, 2.4),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['文 昌 大 楼'], { fg: '#BA9648', transparent: true, font: 'bold 86px "Songti SC", "STSong", serif', cw: 720, ch: 130 }), transparent: true, side: THREE.DoubleSide })
);
goldTitle.position.set(2.8, 24.4, 0); goldTitle.rotation.y = Math.PI / 2; portal.add(goldTitle);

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
for (const [lx, lz, lry] of [[-74, -84, 0.26], [-74, -56, -0.22], [-74, -26, 0.24], [-74, 4, -0.20], [-74, 28, 0.22]]) {
  makeBlock(wenchangGroup, { x: lx, z: lz, w: 15, h: 11.2, d: 12, baseY: Y_MID, floors: 3, cols: 4, wall: '#EEE9DF', win: '#637F91', stripe: '#C68876', stripeH: 0.22, ry: lry });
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

makeBlock(labGroup, { x: -158, z: +20, w: 86, h: 18.2, d: 14, baseY: Y_AUX, floors: 5, cols: 16, ...labMatStyle });
makeBlock(labGroup, { x: -158, z: -26, w: 86, h: 18.2, d: 14, baseY: Y_AUX, floors: 5, cols: 16, ...labMatStyle });
makeBlock(labGroup, { x: -162, z: -3, w: 12, h: 15.2, d: 34, baseY: Y_AUX, floors: 4, cols: 6, wall: '#EFEBE2', win: '#6D899B', stripe: '#B87466', stripeH: 0.32 });

// 灰白方盒楼梯塔（顶部「口」字方框）+ 正面外凸微弧暖黄高墙板（中部 3 格竖向窗洞）
for (const tz of [-26, 20]) {
  const yTower = new THREE.Group(); yTower.position.set(-113.5, Y_AUX, tz); labGroup.add(yTower);
  box(yTower, -0.4, 9.2, 0, 4.2, 18.4, 6.2, 0xEAE6DD, { edge: true });
  box(yTower, -0.4, 20.6, 0, 4.4, 0.55, 6.4, 0xEFECE4);
  for (const [cx, cz] of [[-2.1, -2.7], [-2.1, 2.7], [1.4, -2.7], [1.4, 2.7]]) {
    box(yTower, cx, 19.4, cz, 0.55, 2.2, 0.55, 0xE6E2D9);
  }
  const segs = 12, panelH = 18.6;
  for (let s = 0; s < segs; s++) {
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
addSolidStairs(labGroup, { x: -115, z: 20, baseY: Y_AUX, width: 7.5, steps: 5, totalH: 1.2, depth: 3.4, dirX: 1, dirZ: 0, color: 0xE2DBD0 });

registerClickable(labGroup, {
  title: '明谦楼（实验楼）· 文杰楼（信息楼）',
  filter: F.lab,
  note: '南排明谦楼（实验楼）、北排文杰楼（信息楼），配明黄弧面楼梯塔与波浪天桥。',
  pinName: '明谦楼 · 文杰楼', pinPos: [-156, Y_AUX + 23, -3], pinColor: '#B58F3D', priority: 8, tier: 1,
});

// 逸夫楼（Tier 3 = 9.00：烟熏赭红主塔 + 暖白翼 + 艺术教学中心玻璃门厅）
const yifuGroup = new THREE.Group(); yifuGroup.position.set(-158, Y_AUX, -90); campus.add(yifuGroup);
makeBlock(yifuGroup, { x: -8, z: 0, w: 50, h: 17.5, d: 14, baseY: 0, floors: 5, cols: 10, wall: '#F2EFE8', win: '#6C8798', stripe: '#E4DFD6', stripeH: 0.22 });
box(yifuGroup, 19, 9.8, 1.0, 10.5, 19.6, 15.2, 0x98746C, { edge: true });
const yfSign = new THREE.Mesh(
  new THREE.PlaneGeometry(3.8, 12.5),
  MAT(0xFFFFFF, { map: makeSignTex(['逸夫楼'], { bg: '#98746C', fg: '#E6CA7A', vertical: true, font: 'bold 84px "Songti SC", "STSong", serif', cw: 200, ch: 640 }) })
);
yfSign.position.set(19, 10.5, 8.65); yifuGroup.add(yfSign);
box(yifuGroup, 30.5, 4.4, 2.2, 13.5, 8.8, 12.2, 0xF2EEE6, { edge: true });
box(yifuGroup, 30.5, 3.8, 8.34, 11.4, 6.8, 0.16, 0x3D5261, { matOpts: { roughness: 0.20, metalness: 0.36 } });
for (const gx of [26.8, 30.5, 34.2]) box(yifuGroup, gx, 3.8, 8.44, 0.14, 6.8, 0.08, 0xD8D4CC);
box(yifuGroup, 30.5, 4.8, 8.44, 11.4, 0.14, 0.08, 0xD8D4CC);
const artSign = new THREE.Mesh(
  new THREE.PlaneGeometry(9.6, 1.25),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['艺术教学中心'], { fg: '#C49E4A', transparent: true, font: 'bold 68px "Songti SC", serif', cw: 640, ch: 96 }), transparent: true })
);
artSign.position.set(30.5, 8.0, 8.44); yifuGroup.add(artSign);

registerClickable(yifuGroup, {
  title: '逸夫楼（艺术教学中心）',
  filter: F.lab,
  note: '位于怀昔园北侧，2014 年邵逸夫先生捐资援建的艺术教学中心。',
  pinName: '逸夫楼 · 艺术中心', pinPos: [-144, Y_AUX + 23, -90], pinColor: '#8C675F', priority: 7, tier: 2,
});

/* ============================================================================
   8. 怀昔园 & 跪象池（Tier 3: Y_AUX = 9.00，含独立落位广场的孔子像与书案路雕塑）
   ============================================================================ */
const gardenGroup = new THREE.Group(); gardenGroup.position.set(-134, Y_AUX, -58); campus.add(gardenGroup);
box(gardenGroup, 0, 0.06, 0, 44, 0.12, 26, 0x7E9C6F, { cast: false });
const pond = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 0.16, 28), MAT(0x4E7D73, { roughness: 0.25, metalness: 0.16 }));
pond.scale.set(1.35, 1, 0.72); pond.position.set(-3, 0.12, 2); gardenGroup.add(pond);
for (let i = 0; i < 24; i++) {
  const a = rnd() * Math.PI * 2, rad = 2 + rnd() * 6.5;
  cyl(gardenGroup, -5 + Math.cos(a) * rad * 1.2, 0.24, 2.5 + Math.sin(a) * rad * 0.65, 0.82, 0.82, 0.05, 0x5E9454, { seg: 8, cast: false });
  if (i % 5 === 0) sphere(gardenGroup, -5 + Math.cos(a) * rad * 1.2, 0.40, 2.5 + Math.sin(a) * rad * 0.65, 0.24, 0xDC8A9E, { cast: false });
}

// 复古砖红仿老校二道门「蓬溪县立初级中學 / 求是·团结」（三段巴洛克波浪山花 + 十字镂空红砖窗！）
const oldGate = new THREE.Group(); oldGate.position.set(16, 0, -4); oldGate.rotation.y = Math.PI / 2; gardenGroup.add(oldGate);
box(oldGate, -4.6, 2.5, 0, 4.6, 5.0, 0.88, 0xA4493D);
box(oldGate, 4.6, 2.5, 0, 4.6, 5.0, 0.88, 0xA4493D);
box(oldGate, 0, 4.4, 0, 4.8, 2.5, 0.96, 0xA4493D);
// 中央大圆拱 + 两侧小圆拱三段连续巴洛克波浪山花与白边线脚
cyl(oldGate, 0, 5.65, 0, 2.35, 2.35, 0.94, 0xA4493D, { rx: Math.PI / 2, seg: 16 });
cyl(oldGate, 0, 5.82, 0, 2.48, 2.48, 0.90, 0xF2EDE4, { rx: Math.PI / 2, seg: 16 });
for (const ax of [-4.6, 4.6]) {
  cyl(oldGate, ax, 5.05, 0, 1.55, 1.55, 0.92, 0xA4493D, { rx: Math.PI / 2, seg: 14 });
  cyl(oldGate, ax, 5.20, 0, 1.66, 1.66, 0.88, 0xF2EDE4, { rx: Math.PI / 2, seg: 14 });
  // 两侧红砖十字形镂空透气花格（2024 生态蓬中高清图实锤细节！）
  for (const hx of [ax - 1.55, ax + 1.55]) {
    box(oldGate, hx, 3.65, 0.45, 0.42, 0.14, 0.1, 0x2E2420);
    box(oldGate, hx, 3.65, 0.45, 0.14, 0.42, 0.1, 0x2E2420);
  }
}
const ogTop = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 0.95), MAT(0xFFFFFF, { map: makeSignTex(['蓬溪县立初级中學'], { bg: '#F4EFE5', fg: '#332E29', font: 'bold 42px "Songti SC", serif', cw: 440, ch: 96 }) }));
ogTop.position.set(0, 4.55, 0.50); oldGate.add(ogTop);
for (const [qx, qt] of [[-4.6, '求是'], [4.6, '团结']]) {
  const qp = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.65), MAT(0xFFFFFF, { map: makeSignTex([qt], { bg: '#F4EFE5', fg: '#332E29', border: '#D8D2C6', vertical: true, font: 'bold 104px "Songti SC", serif', cw: 220, ch: 280 }) }));
  qp.position.set(qx, 2.05, 0.46); oldGate.add(qp);
}

// 状元石拱桥（灰色单孔拱桥 + 实体青石板栏板！）
const bridge = new THREE.Group(); bridge.position.set(5.5, 0.15, 0.5); gardenGroup.add(bridge);
for (let i = -4; i <= 4; i++) {
  const by = 1.68 - (i * i) * 0.092;
  box(bridge, i * 1.15, by / 2, 0, 1.25, by, 2.8, 0xDDD8CE);
  box(bridge, i * 1.15, by + 0.44, 1.28, 1.18, 0.84, 0.18, 0xE7E2D8);
  box(bridge, i * 1.15, by + 0.44, -1.28, 1.18, 0.84, 0.18, 0xE7E2D8);
}

// 「书案留印」青砖灰瓦微缩老教学楼 + 池畔「凤凰磐涅」亮红双翼曲面交错金属雕塑
const miniOld = new THREE.Group(); miniOld.position.set(-4.5, 0.15, -6.5); gardenGroup.add(miniOld);
box(miniOld, 0, 2.35, 0, 10.4, 4.7, 5.1, 0x7D8084, { edge: true });
box(miniOld, 0, 2.95, 2.60, 8.0, 0.96, 0.16, 0x8F3A32);
pitchedRoof(miniOld, 0, 4.7, 0, 11.2, 5.8, 2.0, 0x5B6066, 'x');
// 黑色方形抛光花岗岩基座 + 亮红双翼向上交错升腾飘带（「凤凰磐涅」雕塑实景对照！）
box(gardenGroup, 1.2, 0.72, 5.2, 2.0, 1.44, 2.0, 0x2F3236);
const wingMat1 = MAT(0xC8332B, { roughness: 0.34, metalness: 0.24 });
const wingMat2 = MAT(0xDC4438, { roughness: 0.34, metalness: 0.24 });
box(gardenGroup, 0.95, 2.95, 5.25, 0.24, 3.6, 1.45, 0xC8332B, { rz: 0.28, ry: 0.38, mat: wingMat1 });
box(gardenGroup, 1.48, 2.75, 5.05, 0.22, 3.2, 1.32, 0xDC4438, { rz: -0.26, ry: -0.45, mat: wingMat2 });
box(gardenGroup, 1.15, 4.25, 5.15, 0.18, 1.35, 0.82, 0xDC4438, { rz: 0.08, ry: 0.2, mat: wingMat2 });

// 「环溪听涛」红木双层重檐八角攒尖亭
const pav = new THREE.Group(); pav.position.set(-15.5, 0.15, -3.5); gardenGroup.add(pav);
cyl(pav, 0, 0.28, 0, 3.2, 3.5, 0.56, 0xD8D2C7, { seg: 8 });
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  cyl(pav, Math.cos(a) * 2.4, 1.85, Math.sin(a) * 2.4, 0.11, 0.13, 3.1, 0x8A342B, { seg: 6 });
}
const pavEave1 = new THREE.Mesh(new THREE.ConeGeometry(4.1, 1.25, 8), MAT(0x565C63, { roughness: 0.78 }));
pavEave1.position.y = 3.75; pavEave1.castShadow = true; pav.add(pavEave1);
cyl(pav, 0, 4.35, 0, 1.8, 1.9, 0.85, 0x8A342B, { seg: 8 });
const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(2.95, 1.55, 8), MAT(0x50565D, { roughness: 0.78 }));
pavRoof.position.y = 5.25; pavRoof.castShadow = true; pav.add(pavRoof);
sphere(pav, 0, 6.1, 0, 0.24, 0xC6A254);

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

// 红砂岩历代先贤名人高浮雕长墙 + 「未来在自己手中」舵轮青铜雕塑（稳落书案路绿带 Tier 3 = Y_AUX）
const sagesWall = new THREE.Group(); sagesWall.position.set(42, 0, 18); gardenGroup.add(sagesWall);
box(sagesWall, 0, 0.22, 0, 1.6, 0.44, 13.0, 0xCFC9BE);
box(sagesWall, 0, 1.92, 0, 0.85, 3.05, 11.8, 0xB86A52, { edge: true });
for (let si = -4.2; si <= 4.2; si += 2.1) {
  box(sagesWall, 0.46, 1.85, si, 0.16, 2.25, 0.95, 0xC67B62);
  sphere(sagesWall, 0.50, 2.85, si, 0.24, 0xCC8268);
}
const futureG = new THREE.Group(); futureG.position.set(42, 0, -6); gardenGroup.add(futureG);
box(futureG, 0, 0.42, 0, 2.0, 0.84, 1.5, 0x9C443B);
cyl(futureG, 0, 1.75, 0, 0.34, 0.44, 1.85, 0x54504B, { seg: 10 });
sphere(futureG, 0, 2.85, 0, 0.24, 0x54504B);
const helm = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 16), MAT(0x635E58, { metalness: 0.45, roughness: 0.45 }));
helm.position.set(0.36, 1.95, 0); helm.rotation.y = Math.PI / 2; futureG.add(helm);
tree(futureG, -2.4, -2.2, { baseY: 0, h: 2.3, r: 2.4, leaf: 0xF3F1EC });

for (const [rx, ry, rz, rr] of [[-13, 1.2, 5.5, 1.8], [-15.0, 1.8, 6.2, 2.1], [-11.2, 0.9, 6.7, 1.3]]) {
  sphere(gardenGroup, rx, ry, rz, rr, 0x9C9890, { sy: 0.78 });
}
tree(gardenGroup, 10, 7.5, { baseY: 0.12, willow: true, h: 2.0, r: 1.8, leaf: 0x729968 });
tree(gardenGroup, -9, 9.2, { baseY: 0.12, willow: true, h: 1.9, r: 1.7, leaf: 0x7A9F70 });

registerClickable(gardenGroup, {
  title: '怀昔园 · 文化园区（百年老校记忆园）',
  filter: F.garden,
  note: '仿老校红砖门「求是·团结」、状元桥、凤凰雕塑与重檐八角亭，连同孔子像、先贤浮雕墙与「未来在自己手中」铜雕，浓缩百年蓬中记忆。',
  pinName: '怀昔园 · 文化园区', pinPos: [-134, Y_AUX + 11, -58], pinColor: '#A4493D', priority: 9, tier: 1,
});

/* ============================================================================
   9. 依山高台生活区（Tier 4: Y_LIFE = 14.20）：沁馨苑食堂 + 文凰/栖梧/文凤居 + 2025综合楼（Tier 3）
   ============================================================================ */
const lifeGroup = new THREE.Group(); campus.add(lifeGroup);

const canteen = new THREE.Group(); canteen.position.set(-158, Y_LIFE, -134); lifeGroup.add(canteen);
box(canteen, 0, 5.8, 0, 52, 11.6, 22, 0xF2EFE7, { edge: true });
box(canteen, 0, 6.2, 11.1, 38, 8.6, 0.18, 0x72A699, { matOpts: { roughness: 0.28, metalness: 0.18 } });
for (let mx = -18; mx <= 18; mx += 4.5) box(canteen, mx, 6.2, 11.22, 0.14, 8.6, 0.1, 0xECEAE4);
box(canteen, 0, 12.6, 4.5, 48, 0.72, 12, 0xF3F0E9);
for (let cx = -20; cx <= 20; cx += 8) box(canteen, cx, 11.8, 10.0, 0.52, 1.8, 0.52, 0xEAE4D9);
box(canteen, 2, 4.4, 12.2, 23, 1.4, 2.0, 0xC4654B);
box(canteen, -9.0, 2.3, 12.2, 1.3, 4.6, 2.0, 0xC4654B);
box(canteen, 13.0, 2.3, 12.2, 1.3, 4.6, 2.0, 0xC4654B);
const qxSign = new THREE.Mesh(
  new THREE.PlaneGeometry(13, 1.15),
  MAT(0xFFFFFF, { map: makeSignTex(['沁  馨  苑'], { bg: '#C4654B', fg: '#F4DCA0', font: 'bold 84px "Songti SC", "STSong", serif', cw: 640, ch: 100 }) })
);
qxSign.position.set(2, 4.4, 13.24); canteen.add(qxSign);
box(canteen, -29, 5.5, 0, 7.5, 11.0, 18, 0xEFEBE2, { edge: true });
for (const ly of [3.6, 7.4]) box(canteen, -29, ly, 9.1, 7.2, 0.75, 0.14, 0xAEB2B6);
// 沁馨苑门前依山长台阶：从下方环溪路/逸夫楼台地（9.00）攀升 +5.2m 直上食堂高台（14.20）！
addSolidStairs(lifeGroup, { x: -156, z: -114, baseY: Y_AUX, width: 14, steps: 18, totalH: Y_LIFE - Y_AUX, depth: 9.2, dirX: 0, dirZ: 1, color: 0xBC7766 });
for (const px of [-14, -6, 2, 10]) tree(canteen, px, 14.2, { baseY: 0, palm: true, h: 3.3 });
sphere(canteen, -28, 1.25, 14.2, 1.3, 0xD8D2C6, { sx: 1.1, sy: 1.35, sz: 0.7 });

function makeDormBuilding(parent, x, z, w, d, ry = 0, nameText = null) {
  const dg = new THREE.Group(); dg.position.set(x, Y_LIFE, z); dg.rotation.y = ry; parent.add(dg);
  const h = 20.2;
  const body = makeBlock(dg, { x: 0, z: 0, w, h, d, baseY: 0, floors: 6, cols: Math.max(8, Math.round(w / 5)), wall: '#D18E7E', win: '#6C8695', stripe: '#F1EDE6', stripeH: 0.14, kind: 'dorm', endSolidColor: 0xCC8A7B });
  body.position.y = 0;
  box(dg, 0, h - 1.5, 0, w + 0.16, 3.1, d + 0.16, 0xEFECE6);
  const bays = Math.max(4, Math.floor((w - 6) / 7.5));
  const clothCols = [0x5B7FA8, 0xECEAE4, 0xC97A82, 0x6A967A, 0xD8BE7A];
  for (let b = 0; b < bays; b++) {
    const bx = -w / 2 + 5 + b * ((w - 10) / Math.max(1, bays - 1));
    box(dg, bx - 2.6, h / 2, d / 2 + 1.05, 0.4, h, 2.1, 0xEFECE4);
    for (let fl = 1; fl < 6; fl++) {
      const fy = fl * 3.18 + 0.7;
      box(dg, bx, fy, d / 2 + 0.98, 4.3, 1.12, 1.85, 0xDBD6CE);
      if ((b + fl) % 2 === 0) box(dg, bx + ((fl % 3) - 1) * 0.85, fy + 0.96, d / 2 + 1.4, 0.62, 0.82, 0.1, clothCols[(b + fl) % clothCols.length], { cast: false });
    }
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

makeDormBuilding(lifeGroup, -222, -96, 46, 16, 0.22, '文凰居');
makeDormBuilding(lifeGroup, -244, -12, 82, 16.5, Math.PI / 2, '栖梧居');
box(lifeGroup, -228, Y_LIFE + 0.08, -12, 14, 0.14, 58, 0x8EA87C, { cast: false });
for (let gz = -36; gz <= 12; gz += 12) box(lifeGroup, -228 + Math.sin(gz * 0.12) * 3.5, Y_LIFE + 0.16, gz, 2.6, 0.06, 11.5, 0xDDD6C8, { cast: false });

// 西北角高台「超市」
makeBlock(lifeGroup, { x: -246, z: 44, w: 20, h: 7.4, d: 15, baseY: Y_LIFE, floors: 2, cols: 5, wall: '#F0EBE2', win: '#637F91', stripe: '#C6886C', stripeH: 0.20 });

// 文凤居（坐落 Tier 4 南缘高台，下望 2025 新综合楼）
makeDormBuilding(lifeGroup, -216, 73, 66, 16.5, 0.22, '文凤居');
addSolidStairs(lifeGroup, { x: -206, z: 92, baseY: Y_AUX, width: 8.5, steps: 16, totalH: Y_LIFE - Y_AUX, depth: 8.0, dirX: 0, dirZ: 1, color: 0xDDD6C8 });

// 2025 建成投用「新建综合楼（9407.55㎡）」——坐落 Tier 3（9.00）原「怡园」地块，背倚文凤居高台！
const zhl = new THREE.Group(); zhl.position.set(-168, Y_AUX, 108); lifeGroup.add(zhl);
box(zhl, 0, 0.08, 15, 58, 0.16, 20, 0xE2DBD0, { cast: false });
makeBlock(zhl, { x: 0, z: 0, w: 54, h: 18.2, d: 18, baseY: 0, floors: 5, cols: 12, wall: '#EDE6D8', win: '#4C6274', stripe: '#C4775E', stripeH: 0.18 });
for (let vx = -22; vx <= 22; vx += 8.8) box(zhl, vx, 9.1, 9.14, 2.1, 18.2, 0.34, 0xC67B62);
box(zhl, 0, 4.1, 12.0, 22, 0.85, 5.6, 0x52575E);
for (const px of [-8.5, -2.8, 2.8, 8.5]) cyl(zhl, px, 2.0, 14.2, 0.36, 0.36, 4.0, 0xE6E0D4, { seg: 10 });

registerClickable(lifeGroup, {
  title: '高台生活区：沁馨苑食堂 · 学生公寓 · 2025 新综合楼',
  filter: F.life,
  note: '依山高台上的沁馨苑食堂与文凰居、栖梧居、文凤居学生公寓，沿环溪路上坡可达。',
  pinName: '沁馨苑 · 学生公寓', pinPos: [-168, Y_LIFE + 22, -130], pinColor: '#568A7C', priority: 9, tier: 1,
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
for (const gz of [43, 133]) {
  box(sportsGroup, 95, GROUND_Y + 1.5, gz, 0.22, 2.8, 0.22, 0xF5F4F0);
  box(sportsGroup, 105, GROUND_Y + 1.5, gz, 0.22, 2.8, 0.22, 0xF5F4F0);
  box(sportsGroup, 100, GROUND_Y + 2.85, gz, 10.2, 0.22, 0.22, 0xF5F4F0);
}
addSolidStairs(sportsGroup, { x: 98, z: -2.6, baseY: GROUND_Y, width: 68, steps: 5, totalH: 1.5, depth: 5.8, dirX: 0, dirZ: 1, color: 0xDDD6C8 });

// 2026 雾霾湖蓝 + 麦穗暖黄分段露天看台 + 端庄花岗岩五环主席台（柔和莫兰迪质感！）
const stand = new THREE.Group(); stand.position.set(40, GROUND_Y, 88); sportsGroup.add(stand);
box(stand, 0.8, 1.25, 0, 8.6, 2.5, 22, 0xDDD8CE, { edge: true });
// 2026 贡嘎杯 4K 实拍确认：主席台正面白瓷砖矮墙镶嵌五色奥运五环装饰！
[
  [-2.6, 1.56, 0x2F70B3], [0, 1.56, 0x2A2D32], [2.6, 1.56, 0xC83E37],
  [-1.3, 1.02, 0xD8A73A], [1.3, 1.02, 0x3A8A57],
].forEach(([rz, ry, rc]) => {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 20), MAT(rc, { roughness: 0.45, metalness: 0.25 }));
  ring.position.set(5.18, ry, rz); ring.rotation.y = Math.PI / 2; stand.add(ring);
});
addSolidStairs(stand, { x: 1.2, z: -11.0, baseY: 0, width: 3.4, steps: 6, totalH: 2.45, depth: 3.2, dirX: 0, dirZ: -1, color: 0xA46256 });
addSolidStairs(stand, { x: 1.2, z: 11.0, baseY: 0, width: 3.4, steps: 6, totalH: 2.45, depth: 3.2, dirX: 0, dirZ: 1, color: 0xA46256 });
const stageWall = new THREE.Mesh(
  new THREE.PlaneGeometry(17.6, 4.0),
  MAT(0xFFFFFF, { map: makeSignTex(['四川省蓬溪中学 · 主运动场', '更快 · 更高 · 更强 · 更团结'], { bg: '#3E5E82', fg: '#F5EFE2', border: '#D4B46A', font: 'bold 48px "Songti SC", serif', cw: 900, ch: 200 }) })
);
stageWall.position.set(-2.6, 4.5, 0); stageWall.rotation.y = Math.PI / 2; stand.add(stageWall);
for (const [fz, fh, col] of [[-2.4, 10.2, 0x4E7299], [0, 11.8, 0xB84038], [2.4, 10.2, 0xEFECE4]]) {
  cyl(stand, -2.0, 2.5 + fh / 2, fz, 0.06, 0.09, fh, 0xE2E2E0, { seg: 6 });
  box(stand, -2.0, 2.5 + fh - 0.65, fz + 0.85, 0.05, 1.1, 1.65, col, { cast: false });
}
const standSegs = [
  [-52, 16, 0xD4B364], [-34, 16, 0x5A83A8], [-19, 10, 0xD4B364],
  [19, 10, 0x5A83A8], [34, 16, 0xD4B364], [52, 16, 0x5A83A8],
];
standSegs.forEach(([sz, slen, col]) => {
  box(stand, -1.2, 1.75, sz, 7.8, 3.5, slen, 0xE2DDD3);
  for (let st = 0; st < 5; st++) box(stand, -0.4 + st * 1.05, 0.52 + (4 - st) * 0.60, sz, 1.08, 0.54, slen - 0.35, col);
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
  return pts;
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

// 底层深邃蓝灰玻璃幕墙核心筒（无缝托起波浪飘带）
const metalTex = makeMetalPanelTex('#D8DCDE');
const glassCoreMat = MAT(0x2F4352, { roughness: 0.22, metalness: 0.34, side: THREE.DoubleSide });
gym.add(makeWaveRibbonMesh(24.8, 35.8, 6.5, 3.2, 12.2, 0.42, glassCoreMat));
// 玻璃幕墙外围银灰金属竖肋
const glassPts = roundedRectLoop(25.0, 36.0, 6.5, 6);
glassPts.forEach(([gx, gz]) => box(gym, gx, 6.6, gz, 0.20, 6.8, 0.20, 0xC8CED2, { cast: false }));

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
}

// 2021–2026 现状实拍确认的东立面金色「体育馆」三字（置于最上层飘带正中波谷上沿！）
const gymSign = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 2.7),
  new THREE.MeshBasicMaterial({ map: makeSignTex(['体  育  馆'], { fg: '#C4A252', transparent: true, font: 'bold 96px "Songti SC", "STSong", serif', cw: 880, ch: 150 }), transparent: true })
);
gymSign.position.set(30.9, 16.05, 0); gymSign.rotation.y = Math.PI / 2; gym.add(gymSign);

addSolidStairs(gym, { x: -16, z: 43, baseY: 0, width: 11, steps: 9, totalH: 3.4, depth: 7.4, dirX: 0, dirZ: 1, color: 0xC6C2BA });
addSolidStairs(gym, { x: 16, z: 43, baseY: 0, width: 11, steps: 9, totalH: 3.4, depth: 7.4, dirX: 0, dirZ: 1, color: 0xC6C2BA });
box(gym, 0, 0.34, 55, 42, 0.68, 8, 0xE6E0D6);
for (let sx = -18; sx <= 18; sx += 4.5) stoneBall(gym, sx, 58, 0.68);
box(gym, 22, 0.38, 53, 11, 0.52, 4.2, 0xC89652);
tree(gym, 26, 53, { baseY: 0.38, palm: true, h: 1.8 });

// 室外 4 片篮球场（Tier 3 = 9.00）+ 标准泳池与双圆戏水池（过渡台地 Tier 2.5 = 6.20）
const bballFloor = new THREE.Mesh(
  new THREE.BoxGeometry(72, 0.14, 52),
  new THREE.MeshStandardMaterial({ map: makeBasketballTex(2, 2, '#689688', '#BD6D5A'), roughness: 0.88 })
);
bballFloor.position.set(-92, Y_AUX + 0.08, 100); bballFloor.receiveShadow = true; sportsGroup.add(bballFloor);
for (const bx of [-122, -94, -89, -62]) for (const bz of [88, 112]) {
  cyl(sportsGroup, bx, Y_AUX + 1.8, bz, 0.11, 0.13, 3.5, 0x52575E, { seg: 6 });
  box(sportsGroup, bx, Y_AUX + 3.3, bz, 0.14, 1.25, 1.75, 0xF2EFE9);
}
box(sportsGroup, -94, Y_POOL + 0.12, 160, 68, 0.24, 42, 0xE4DDD2, { cast: false });
const mainPool = new THREE.Mesh(new THREE.BoxGeometry(28, 0.12, 34), new THREE.MeshStandardMaterial({ map: makePoolTex(), roughness: 0.26 }));
mainPool.position.set(-108, Y_POOL + 0.22, 160); sportsGroup.add(mainPool);
cyl(sportsGroup, -78, Y_POOL + 0.22, 154, 7.6, 7.6, 0.16, 0x6BB6CC, { seg: 24, cast: false });
cyl(sportsGroup, -67, Y_POOL + 0.22, 166, 5.4, 5.4, 0.16, 0x76C0D4, { seg: 24, cast: false });

registerClickable(sportsGroup, {
  title: '体育运动区：400米田径场 · 蓝黄看台 · 体育馆 · 泳池篮球场',
  filter: F.sports,
  note: '400 米标准田径场与蓝黄露天看台，背后高台坐落多功能体育馆，西侧为篮球场与泳池。',
  pinName: '400米田径场 · 体育馆', pinPos: [58, Y_MID + 14, 102], pinColor: '#A85243', priority: 9, tier: 1,
});

/* ============================================================================
   11. 120+ 棵全校林荫乔木（自动贴合四级台地高程）、木质长凳与夜间路灯
   ============================================================================ */
const treeSpots = [
  // 跪象路（东段）涂白林荫行道树
  [25, -14], [25, 2], [25, 18], [25, 34], [25, 50], [33, 70], [33, 92], [33, 114], [33, 136],
  // 书案路双排浓密林荫道（Tier 3）
  [-92, -94], [-92, -74], [-92, -54], [-92, -34], [-92, -14], [-92, 6], [-92, 26], [-92, 44],
  [-103, -82], [-103, -62], [-103, -42], [-103, -22], [-103, -2], [-103, 18], [-103, 38],
  // 文昌大楼 A–E 四大庭院（Tier 2）
  [-56, -78], [-38, -78], [-20, -78], [-54, -51], [-36, -51], [-18, -51],
  [-54, -25], [-36, -25], [-18, -25], [-56, 4], [-38, 4], [-20, 4],
  // 明谦/文杰庭院苍翠大树（Tier 3）
  [-192, -3], [-178, -10], [-178, 5], [-146, -11], [-146, 6], [-134, -3],
  // 环溪路与生活区棕榈香樟林荫（Tier 4 / Tier 3）
  [-210, -92], [-210, -68], [-210, -44], [-210, -20], [-210, 4], [-210, 28], [-210, 52],
  [-184, -116], [-130, -116], [-106, -108],
  [-176, 56], [-150, 56], [-124, 56], [-98, 56], [-72, 56], [-44, 56], [-18, 56],
  // 校园西界高台林带（Tier 4）
  [-260, -68], [-260, -32], [-260, 4], [-260, 40], [-252, 86], [-234, 118],
  // 文星路沿线行道树（Tier 0）
  [-130, 196], [-96, 196], [-62, 196], [-28, 196], [8, 196], [42, 196], [76, 196], [110, 196], [142, 196],
];
treeSpots.forEach(([tx, tz], i) => tree(campus, tx, tz, {
  baseY: getTerrainY(tx, tz),
  whitewash: tx === 25 || tx === -92,
  h: 2.2 + (i % 3) * 0.42, r: 1.9 + (i % 4) * 0.28,
  pine: i % 9 === 0, palm: i % 13 === 5,
  blossom: i % 15 === 3 ? 0xD996A6 : null,
}));
for (const bz of [-68, -42, -16, 12]) bench(campus, -91.5, bz, Math.PI / 2, Y_AUX + 0.05);

const lampSpots = [
  [36, -68], [64, -68], [92, -68], [36, -25], [64, -25], [92, -25], [124, -25],
  [18, -8], [18, 28], [33, 76], [33, 120],
  [-94, -62], [-94, -18], [-94, 26], [-134, 56], [-76, 56],
];
lampSpots.forEach(([lx, lz]) => {
  const ly = getTerrainY(lx, lz);
  cyl(campus, lx, ly + 2.7, lz, 0.07, 0.11, 5.4, 0x4E5156, { seg: 6 });
  const lm = new THREE.MeshStandardMaterial({ color: 0xFFF3CF, emissive: 0xFFD27A, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.30, 8, 6), lm);
  bulb.position.set(lx, ly + 5.55, lz); campus.add(bulb); lampMats.push(lm);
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
function makeStudent(shirtCol, umbCol = 0xC46556) {
  const g = new THREE.Group();
  cyl(g, 0, 0.44, 0, 0.15, 0.19, 0.88, 0x344254, { seg: 6 });
  box(g, 0, 1.06, 0, 0.42, 0.54, 0.26, shirtCol);
  sphere(g, 0, 1.54, 0, 0.18, 0xECC8A8);
  const umb = new THREE.Group(); umb.position.set(0, 1.9, 0);
  umb.add(new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.32, 8), MAT(umbCol, { side: THREE.DoubleSide })));
  cyl(umb, 0, -0.32, 0, 0.025, 0.025, 0.64, 0x444444, { seg: 5 });
  umb.visible = false; g.add(umb); umbrellas.push(umb);
  return g;
}
// 立体校园步行路线：[x, z, y] 沿平段与坡道平顺上下行
const ROUTES = [
  [[146, -41, Y_PLAZA], [34, -41, Y_PLAZA], [22, -38, Y_MID]],
  [[17, -40, Y_MID], [17, 46, Y_MID], [-46, 58, Y_MID], [-94, 58, Y_AUX]],
  [[-95, -80, Y_AUX], [-95, 48, Y_AUX], [-152, 56, Y_AUX]],
  [[-212, -108, Y_LIFE], [-156, -116, Y_LIFE], [-126, -116, Y_LIFE], [-102, -112, Y_AUX]],
  [[-212, -40, Y_LIFE], [-212, 34, Y_LIFE], [-192, 56, Y_AUX], [-95, 58, Y_AUX]],
  [[60, 60, GROUND_Y], [26, 68, Y_MID], [-44, 72, Y_MID], [-44, 146, Y_MID]],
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

const RAIN_COUNT = 1600;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_COUNT * 6);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (rnd() - 0.5) * 560, ry = rnd() * 140, rz = (rnd() - 0.5) * 560;
  rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
  rainPos[i * 6 + 3] = rx - 1.2; rainPos[i * 6 + 4] = ry - 6.5; rainPos[i * 6 + 5] = rz + 1.2;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xC8D8E6, transparent: true, opacity: 0.42 }));
rainLines.visible = false; scene.add(rainLines);
const lightningBolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 120, 0), new THREE.Vector3(0, 20, 0)]), new THREE.LineBasicMaterial({ color: 0xEEF6FF, transparent: true, opacity: 0.95 }));
lightningBolt.visible = false; scene.add(lightningBolt);
let lightningFlash = 0, nextLightningAt = 0;

/* 春日花瓣飘落粒子系统（呼应生态蓬中满园月季与春花，放大清晰度让全景一眼可见漫天飘花） */
const PETAL_COUNT = 420;
const petalGeo = new THREE.PlaneGeometry(2.15, 1.38);
const petalMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
const petalData = [];
const petalDummy = new THREE.Object3D();
const petalPalette = [new THREE.Color(0xE85A7A), new THREE.Color(0xF48CA4), new THREE.Color(0xFFBBC9), new THREE.Color(0xFFF0F4)];
for (let i = 0; i < PETAL_COUNT; i++) {
  const p = {
    x: -175 + rnd() * 370,
    y: 4 + rnd() * 92,
    z: -135 + rnd() * 300,
    vx: 4.5 + rnd() * 4.8,
    vy: 5.2 + rnd() * 4.6,
    vz: (rnd() - 0.5) * 3.0,
    rx: rnd() * Math.PI * 2,
    ry: rnd() * Math.PI * 2,
    rz: rnd() * Math.PI * 2,
    spin: 1.4 + rnd() * 2.2,
    phase: rnd() * Math.PI * 2,
    scale: 0.85 + rnd() * 0.78,
  };
  petalData.push(p);
  petalMesh.setColorAt(i, petalPalette[i % petalPalette.length]);
  petalDummy.position.set(p.x, p.y, p.z);
  petalDummy.rotation.set(p.rx, p.ry, p.rz);
  petalDummy.scale.setScalar(p.scale);
  petalDummy.updateMatrix();
  petalMesh.setMatrixAt(i, petalDummy.matrix);
}
petalMesh.instanceMatrix.needsUpdate = true;
if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
petalMesh.visible = false;
scene.add(petalMesh);

const DAY_NAMES = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
let simDay = 1, simMin = 445, speedMult = 1, paused = false, fpvOn = false, pinsVisible = true;
let weatherMode = 'sunny', weatherManual = false;
let tourOn = true, tourIdx = 0, tourElapsed = 0, tourWasUserPaused = false;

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
  btn.addEventListener('click', () => { simMin = p.start + 6; lastClockStr = ''; updateClockUI(simMin); });
  $('#periodBar').appendChild(btn);
  periodEls.push({ ...p, btn, fill: btn.querySelector('.pr-fill') });
});

function shortStatus(m) {
  if (simDay === 6) return '周末静谧';
  if (simDay === 5 && m >= 945 && m <= 1080) return '回家专车发车';
  if (simDay === 7 && m >= 880 && m <= 1120) return '周日返校高峰';
  for (const p of PERIODS) if (m >= p.start && m < p.end) return p.name;
  return '静谧校园';
}

const TOUR_STOPS = [
  { name: '全景俯瞰 · 凤凰山与学苑路', desc: '依山逐级展开的立体校园，点击建筑看实拍', tgt: [-16, 10, -14], from: [274, 152, 148], to: [208, 142, 232], dur: 6.5 },
  { name: '学苑路 289 号正门 · 德才广场', desc: '红砂岩校名碑、风帆门房与月假回家专车', tgt: [108, Y_PLAZA + 4, -46], from: [224, 52, -10], to: [204, 44, -90], dur: 7.5 },
  { name: '勤政楼 · 天象馆', desc: '五层红砖弧楼、校史馆主馆与银白穹顶', tgt: [72, Y_PLAZA + 10, -86], from: [120, 50, 14], to: [32, 48, 8], dur: 7.5 },
  { name: '文昌大楼 A–E 栋', desc: '五栋连廊教学楼与门前宽阔石梯步', tgt: [-10, Y_MID + 12, -36], from: [92, 50, 4], to: [88, 58, -96], dur: 8.0 },
  { name: '明谦楼 · 文杰楼', desc: '实验与信息双翼楼、明黄楼梯塔与波浪天桥', tgt: [-144, Y_AUX + 10, -3], from: [-64, 52, 54], to: [-72, 50, -54], dur: 7.5 },
  { name: '怀昔园 · 文化园区', desc: '红砖老校门、状元桥、凤凰雕塑与八角亭', tgt: [-134, Y_AUX + 4, -58], from: [-90, 36, -24], to: [-104, 33, -84], dur: 7.5 },
  { name: '沁馨苑 · 学生公寓 · 新综合楼', desc: '高台食堂长梯步、坡上宿舍区与新综合楼', tgt: [-174, Y_LIFE + 8, 42], from: [-82, 68, 178], to: [-175, 66, -42], dur: 7.5 },
  { name: '400米田径场 · 蓝黄看台', desc: '鲜红跑道、五环主席台与看台背后高台', tgt: [68, Y_MID + 5, 92], from: [212, 56, 122], to: [152, 66, 198], dur: 7.5 },
  { name: '多功能体育馆 · 球场泳池', desc: '流线波浪大馆、室外篮球场与游泳池', tgt: [-14, Y_MID + 12, 122], from: [128, 46, 166], to: [-76, 60, 212], dur: 7.5 },
];

const _tStartPos = DEFAULT_CAM.clone(), _tStartTgt = DEFAULT_TGT.clone();
const _tFrom = new THREE.Vector3(), _tTo = new THREE.Vector3(), _tTgt = new THREE.Vector3();
function updateTourBar() {
  const btn = $('#tourBtn'), el = $('#tourText');
  if (btn) { btn.classList.toggle('active', tourOn); btn.textContent = tourOn ? '自动导览' : '开启导览'; }
  if (!el) return;
  const s = TOUR_STOPS[tourIdx];
  if (tourOn) el.innerHTML = `<strong>自动巡游 ${tourIdx + 1}/${TOUR_STOPS.length} · ${esc(s.name)}</strong> — ${esc(s.desc)}`;
  else if (fpvOn) el.innerHTML = `<strong>第一视角跟随中</strong> · 拖动画面可随时退出并自由环视`;
  else el.innerHTML = `<strong>自由操控中</strong> · 左键旋转 / 滚轮缩放 / 点击任意建筑看 ${PHOTOS.length || 219} 幅实拍`;
}
function goTourStop(idx, start = true) {
  tourIdx = (idx + TOUR_STOPS.length) % TOUR_STOPS.length; tourElapsed = 0;
  _tStartPos.copy(camera.position); _tStartTgt.copy(controls.target);
  if (start) { if (fpvOn) setFpv(false); tourOn = true; tourWasUserPaused = false; }
  updateTourBar();
}
function setTour(on, byUser = false) {
  tourOn = on; if (!on) tourWasUserPaused = byUser;
  if (on) { if (fpvOn) setFpv(false); tourElapsed = 0; _tStartPos.copy(camera.position); _tStartTgt.copy(controls.target); }
  updateTourBar();
}
function setFpv(on) {
  if (on && tourOn) setTour(false, true);
  fpvOn = on;
  const b = $('#fpvBtn'); b.classList.toggle('active', on); b.textContent = on ? '退出视角' : '第一视角';
  if (!on) { camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update(); }
  updateTourBar();
}
$('#tourBtn').addEventListener('click', () => { if (tourOn) setTour(false, true); else goTourStop(tourIdx === 0 && tourWasUserPaused ? 1 : tourIdx, true); });
$('#tourPrev').addEventListener('click', () => goTourStop(tourIdx - 1, true));
$('#tourNext').addEventListener('click', () => goTourStop(tourIdx + 1, true));
$('#fpvBtn').addEventListener('click', () => setFpv(!fpvOn));
$('#pauseBtn').addEventListener('click', (e) => { paused = !paused; e.target.textContent = paused ? '继续' : '暂停'; });
$('#pinsBtn').addEventListener('click', (e) => { pinsVisible = !pinsVisible; e.target.classList.toggle('active', pinsVisible); if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); });
$('#btnReset').addEventListener('click', () => { if (tourOn) setTour(false, true); if (fpvOn) setFpv(false); camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update(); });
$('#btnRotate').addEventListener('click', () => { controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE; $('#btnRotate').classList.add('active'); $('#btnPan').classList.remove('active'); });
$('#btnPan').addEventListener('click', () => { controls.mouseButtons.LEFT = THREE.MOUSE.PAN; $('#btnPan').classList.add('active'); $('#btnRotate').classList.remove('active'); });
document.querySelectorAll('.speed-group button').forEach((b) => {
  b.addEventListener('click', () => {
    speedMult = Number(b.dataset.speed) || 1;
    document.querySelectorAll('.speed-group button').forEach((x) => x.classList.toggle('active', x === b));
    if (paused && speedMult > 1) { paused = false; $('#pauseBtn').textContent = '暂停'; }
  });
});

function setWeather(mode, manual = false) {
  weatherMode = (mode === 'rain' || mode === 'blossom') ? mode : 'sunny';
  weatherManual = manual;
  const r = weatherMode === 'rain';
  const bl = weatherMode === 'blossom';
  document.querySelectorAll('#weatherGroup button').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === weatherMode);
  });
  rainLines.visible = r;
  petalMesh.visible = bl;
  if (!r) { lightningBolt.visible = false; lightningFlash = 0; }
  else nextLightningAt = performance.now() + 2600 + Math.random() * 3200;
  umbrellas.forEach((u) => { u.visible = r; });
}
document.querySelectorAll('#weatherGroup button').forEach((b) => {
  b.addEventListener('click', () => setWeather(b.dataset.weather, true));
});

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
$('#dayBtn').addEventListener('click', (e) => { e.stopPropagation(); const m = $('#dayMenu'); const op = !m.classList.contains('open'); m.classList.toggle('open', op); m.setAttribute('aria-hidden', String(!op)); });
document.querySelectorAll('#dayMenu button').forEach((b) => b.addEventListener('click', () => { setDay(Number(b.dataset.day) || 1, true); $('#dayMenu').classList.remove('open'); $('#dayMenu').setAttribute('aria-hidden', 'true'); }));
document.addEventListener('click', () => { const m = $('#dayMenu'); if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); } });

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
function spawnDanmu(text, isMine = false, isNight = false, forceTop = false) {
  if (!danmuEnabled || !danmuLayer || !$('#view-campus').classList.contains('active')) return;
  if (danmuLayer.childElementCount >= 6 && !forceTop) return;
  const now = performance.now();
  let laneIdx;
  if (forceTop) {
    // 优先顶部两条轨道中更空闲的一条，彻底避免用户发送的弹幕与刚飘出的弹幕重叠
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
  el.textContent = text;
  const tr = DANMU_TRACKS[laneIdx];
  if (tr.top) el.style.top = tr.top; if (tr.bottom) el.style.bottom = tr.bottom;
  el.style.setProperty('--dur', '18s');
  el.addEventListener('animationend', () => el.remove());
  danmuLayer.appendChild(el);
}
$('#danmuToggle').addEventListener('click', (e) => { danmuEnabled = !danmuEnabled; e.target.classList.toggle('active', danmuEnabled); e.target.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关'; if (!danmuEnabled) danmuLayer.innerHTML = ''; });
{
  const gInp = $('#danmuGrade');
  if (gInp) {
    const savedG = localStorage.getItem('pengxi-grade') || '';
    if (savedG) gInp.value = savedG;
    gInp.addEventListener('change', () => localStorage.setItem('pengxi-grade', gInp.value.trim().slice(0, 10)));
  }
}
$('#danmuForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = $('#danmuInput'); const t = inp.value.trim().slice(0, 36); if (!t) return;
  const gInp = $('#danmuGrade');
  const g = gInp ? gInp.value.trim().slice(0, 10) : '';
  if (g) localStorage.setItem('pengxi-grade', g);
  const fullTxt = g ? `【${g}】${t}` : t;
  spawnDanmu(fullTxt, true, simMin >= 1140, true);
  inp.value = '';
});
setInterval(() => { if (!document.hidden && $('#view-campus').classList.contains('active')) spawnDanmu(SEED_DANMU[danmuIdx++ % SEED_DANMU.length], false, simMin >= 1140, false); }, 2400);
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

let ptrDown = null;
canvas.addEventListener('pointerdown', (e) => { ptrDown = [e.clientX, e.clientY, performance.now()]; });
canvas.addEventListener('pointermove', (e) => {
  if (!ptrDown) return;
  const moved = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]);
  if (tourOn && moved > 6) setTour(false, true);
  if (fpvOn && moved > 14) setFpv(false);
});
canvas.addEventListener('wheel', () => { if (tourOn) setTour(false, true); }, { passive: true });
const raycaster = new THREE.Raycaster();
canvas.addEventListener('pointerup', (e) => {
  if (!ptrDown) return;
  const dist = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]), dur = performance.now() - ptrDown[2];
  ptrDown = null;
  if (dist > 6 || dur > 420) return;
  const rect = canvas.getBoundingClientRect();
  const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (!hits.length) return;
  if (tourOn) setTour(false, true);
  const { drawerTitle, drawerFilter, drawerNote } = hits[0].object.userData;
  if (drawerFilter) { const list = drawerFilter(); openDrawer(drawerTitle, list, `共 ${list.length} 幅实拍与档案，点击放大`, drawerNote || ''); }
});

const _proj = new THREE.Vector3();
function updatePins(isNight) {
  if (!pinsVisible || fpvOn) { pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); return; }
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
  if (str !== lastClockStr) { lastClockStr = str; $('#clockTime').textContent = `${hh}:${mm}`; $('#clockStatus').textContent = st; }
  for (const p of periodEls) {
    p.btn.classList.toggle('active', m >= p.start && m < p.end);
    const pct = m >= p.end ? 100 : (m <= p.start ? 0 : ((m - p.start) / (p.end - p.start)) * 100);
    p.fill.style.width = `${pct.toFixed(1)}%`;
  }
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

window.__pengxiDebug = {
  setCam: (lx, ly, lz, tx, ty, tz) => { setTour(false, true); camera.position.copy(toWorld(lx, ly, lz)); controls.target.copy(toWorld(tx, ty, tz)); controls.update(); },
  setTime: (day, min) => { setDay(day, false); simMin = min; lastClockStr = ''; updateClockUI(simMin); },
  setWeather: (m) => setWeather(m, true),
  setPins: (v) => { pinsVisible = v; $('#pinsBtn').classList.toggle('active', v); if (!v) pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); },
  stats: () => ({ clickable: clickableMeshes.length, pins: pinRegistry.length, photos: PHOTOS.length, simDay, simMin }),
};

let lastNow = performance.now(), animMs = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
  const dtSim = paused ? 0 : dt * speedMult;
  animMs += dtSim * 1000;
  if (!paused) { simMin += dtSim * 0.9; if (simMin >= 1380) { simMin = 420; setDay(simDay + 1, false); } }
  updateClockUI(simMin);

  const sk = skyAt(simMin), isNight = simMin >= 1140 || simMin < 430, isRain = weatherMode === 'rain';
  const bg = sk.color.clone();
  if (isRain) bg.lerp(isNight ? _rainNight : _rainDay, 0.50);
  if (lightningFlash > 0) { lightningFlash = Math.max(0, lightningFlash - dt * 4.5); bg.lerp(new THREE.Color(0xDCE8F7), lightningFlash * 0.45); }
  scene.background.copy(bg); scene.fog.color.copy(bg);
  const sunAng = clamp01((simMin - 420) / 720) * Math.PI;
  sunLight.position.set(Math.cos(sunAng) * 280, Math.sin(sunAng) * 220 + 48, 150);
  sunLight.intensity = isRain ? sk.sun * 0.52 : sk.sun;
  hemiLight.intensity = isNight ? 0.44 : (isRain ? 0.70 : 0.96);

  const glow = isNight ? clamp01((simMin - 1100) / 55) : 0;
  teachingWinMats.forEach((m) => { m.emissiveIntensity = glow * (simDay === 6 ? 0.15 : 0.85); });
  dormWinMats.forEach((m) => { m.emissiveIntensity = glow * 0.9; });
  lampMats.forEach((m) => { m.emissiveIntensity = glow * 1.4; });
  lampLights.forEach((l) => { l.intensity = glow * 18; });
  carHeadMats.forEach((m) => { m.emissiveIntensity = glow * 1.8; });
  carTailMats.forEach((m) => { m.emissiveIntensity = glow * 1.2; });

  flags.forEach((fl, fi) => { fl.rotation.y = Math.sin(now * 0.0028 + fi) * 0.14; });
  for (const c of roadCars) {
    c.z += c.dir * c.speed * dtSim; if (c.z > 270) c.z = -250; if (c.z < -250) c.z = 270;
    c.mesh.position.set(c.lane, 0.52, c.z); c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
  }

  const showFridayBus = simDay === 5 && simMin >= 945 && simMin <= 1080;
  fridayBuses.forEach((b) => { b.visible = showFridayBus; });
  const gateOpen = showFridayBus || (simMin >= 435 && simMin <= 485) || (simDay === 7 && simMin >= 880 && simMin <= 1120);
  const armTarget = gateOpen ? -Math.PI * 0.46 : 0;
  barrierArms.forEach((a) => { a.rotation.x += (armTarget - a.rotation.x) * Math.min(1, dt * 4); });

  const activeWalk = simDay === 6 ? 6 : walkers.length;
  walkers.forEach((w, i) => {
    w.mesh.visible = i < activeWalk && !isNight; if (!w.mesh.visible) return;
    w.u += w.dir * w.speed * dtSim; if (w.u >= 1) { w.u = 1; w.dir = -1; } if (w.u <= 0) { w.u = 0; w.dir = 1; }
    const [wx, wz, ang, wy] = sampleRoute(w.route, w.u);
    w.mesh.position.set(wx + w.offX, wy + 0.08 + Math.abs(Math.sin(animMs * 0.008 + i)) * 0.08, wz + w.offZ);
    w.mesh.rotation.y = w.dir > 0 ? ang : ang + Math.PI;
  });

  if (isRain) {
    const arr = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr[i * 6 + 1] -= 95 * dt; arr[i * 6 + 4] -= 95 * dt;
      if (arr[i * 6 + 1] < 0) { const y0 = 110 + Math.random() * 40; arr[i * 6 + 1] = y0; arr[i * 6 + 4] = y0 - 6.5; }
    }
    rainGeo.attributes.position.needsUpdate = true;
    if (now > nextLightningAt) {
      lightningFlash = 1.0;
      const bx = (Math.random() - 0.5) * 320, bz = -180 + Math.random() * 140;
      const pts = []; for (let s = 0; s <= 7; s++) pts.push(new THREE.Vector3(bx + (Math.random() - 0.5) * 18, 150 - s * 21, bz + (Math.random() - 0.5) * 14));
      lightningBolt.geometry.setFromPoints(pts); lightningBolt.visible = true;
      nextLightningAt = now + 4500 + Math.random() * 5500;
    } else if (lightningFlash < 0.35) lightningBolt.visible = false;
  } else if (weatherMode === 'blossom') {
    const secT = now * 0.001;
    for (let i = 0; i < PETAL_COUNT; i++) {
      const p = petalData[i];
      p.x += (p.vx + Math.sin(secT * 1.1 + p.phase) * 2.2) * dt;
      p.y -= p.vy * dt;
      p.z += (p.vz + Math.cos(secT * 0.9 + p.phase) * 1.8) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.8 * dt; p.rz += p.spin * 0.6 * dt;
      if (p.y < 2 || p.x > 205) {
        p.x = -185 + Math.random() * 360;
        p.y = 75 + Math.random() * 35;
        p.z = -140 + Math.random() * 290;
      }
      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(p.rx, p.ry, p.rz);
      petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix();
      petalMesh.setMatrixAt(i, petalDummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  }

  if (tourOn && !fpvOn) {
    tourElapsed += dt;
    const s = TOUR_STOPS[tourIdx], t = clamp01(tourElapsed / s.dur);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    _tFrom.copy(toWorld(...s.from)); _tTo.copy(toWorld(...s.to)); _tTgt.copy(toWorld(...s.tgt));
    if (t < 0.25) {
      const k = t / 0.25;
      camera.position.lerpVectors(_tStartPos, _tFrom, k * k * (3 - 2 * k));
      controls.target.lerpVectors(_tStartTgt, _tTgt, k * k * (3 - 2 * k));
    } else {
      camera.position.lerpVectors(_tFrom, _tTo, e); controls.target.copy(_tTgt);
    }
    if (tourElapsed >= s.dur) goTourStop(tourIdx + 1, true);
  } else if (fpvOn) {
    const hero = walkers[0], wp = new THREE.Vector3(); hero.mesh.getWorldPosition(wp);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(hero.mesh.getWorldQuaternion(new THREE.Quaternion()));
    camera.position.lerp(wp.clone().add(new THREE.Vector3(0, 3.2, 0)).sub(fwd.clone().multiplyScalar(8.5)), 0.08);
    controls.target.lerp(wp.clone().add(new THREE.Vector3(0, 1.5, 0)).add(fwd.clone().multiplyScalar(8)), 0.1);
  }

  controls.update();
  renderer.render(scene, camera);
  updatePins(isNight);
}

resize();
updateClockUI(simMin);
updateTourBar();
$('#loading').style.display = 'none';
requestAnimationFrame(animate);

/* ---------- 极轻校园背景轻音乐（《水边的阿狄丽娜》与《起风了》交替循环，含清晰播放/暂停与独立静音键） ---------- */
{
  const BGM_TRACKS = [
    { title: '水边的阿狄丽娜', src: './audio/01_adeline.mp3',  vol: 0.20 },
    { title: '起风了',         src: './audio/02_qifengle.mp3', vol: 0.13 },
  ];
  const bgmAudio = new Audio();
  bgmAudio.preload = 'none';
  let bgmIdx = 0, bgmPlaying = false, bgmUserPaused = false, bgmMuted = false, bgmFadeTimer = null;
  const btnToggle = $('#bgmToggle'), btnMute = $('#bgmMute'), btnNext = $('#bgmNext');

  function updateBgmUI() {
    const t = BGM_TRACKS[bgmIdx];
    if (btnToggle) {
      const activePlay = bgmPlaying && !bgmMuted;
      btnToggle.classList.toggle('playing', activePlay);
      btnToggle.textContent = bgmPlaying ? `⏸ ${t.title}` : `▶ 播放 · ${t.title}`;
      btnToggle.title = bgmPlaying ? '点击暂停背景轻音乐' : '点击播放背景轻音乐';
    }
    if (btnMute) {
      btnMute.classList.toggle('muted', bgmMuted);
      btnMute.textContent = bgmMuted ? '🔇 已静音' : '🔇 静音';
      btnMute.title = bgmMuted ? '点击恢复声音' : '一键静音';
    }
  }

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
        bgmPlaying = true;
        updateBgmUI();
        if (autoFade) fadeVolumeTo(tr.vol, 1500);
      }).catch(() => {
        bgmPlaying = false;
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
    if (bgmUserPaused || bgmMuted || bgmPlaying) return;
    if (e && e.target && e.target.closest && e.target.closest('#bgmBar')) return;
    playTrack(bgmIdx, true);
  }
  window.addEventListener('pointerdown', tryAutoStart, { passive: true });
  window.addEventListener('keydown', tryAutoStart, { passive: true });
  setTimeout(() => { if (!bgmUserPaused && !bgmMuted && !bgmPlaying) playTrack(0, true); }, 600);
  updateBgmUI();
}

/* ---------- 页脚胡光老师抖音号一键复制 ---------- */
{
  const dyBtn = $('#copyDouyinBtn');
  if (dyBtn) {
    dyBtn.addEventListener('click', () => {
      const id = dyBtn.dataset.id || 'ningjingDetyz';
      const done = () => {
        dyBtn.textContent = `已复制抖音号：${id}`;
        setTimeout(() => { dyBtn.textContent = `抖音号：${id}`; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(id).then(done).catch(() => {
          const ta = document.createElement('textarea');
          ta.value = id; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          ta.remove(); done();
        });
      } else {
        const ta = document.createElement('textarea');
        ta.value = id; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        ta.remove(); done();
      }
    });
  }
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

    // 邮戳圆圈
    ctx.save();
    ctx.translate(722, 92);
    ctx.rotate(-0.14);
    ctx.strokeStyle = 'rgba(36, 79, 69, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(36, 79, 69, 0.65)';
    ctx.font = '600 13px "PengxiSerif", serif';
    ctx.textAlign = 'center';
    ctx.fillText('凤凰山下', 0, -4);
    ctx.font = '400 12px "PengxiWenKai", serif';
    ctx.fillText('蓬中留念', 0, 15);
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

    // 3D 场景时右上角轻印时刻标签
    if (activeScene === '3d') {
      const clk = `${DAY_NAMES[simDay]} ${$('#clockTime')?.textContent || '07:25'} · ${$('#clockStatus')?.textContent || '校园风光'}`;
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

    const quoteTxt = (quoteInp?.value || '').trim() || '离校多年，归来仍是凤凰山下的少年。';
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
    ctx.fillText('蓬溪中学胡光老师制作', 840, 1090);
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

  function openCardModal(defaultTo3d = false) {
    if (!modal) return;
    const savedG = localStorage.getItem('pengxi-grade');
    if (savedG && gradeInp && (!gradeInp.value || gradeInp.value === '蓬中校友')) gradeInp.value = savedG;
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
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  if (openBtn) openBtn.addEventListener('click', () => openCardModal(false));
  if (bannerBtn) bannerBtn.addEventListener('click', () => openCardModal(false));
  if (snapBtn) snapBtn.addEventListener('click', () => openCardModal(true));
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
