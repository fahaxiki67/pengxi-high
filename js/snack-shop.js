// 蓬溪中学正门街对面 · 学苑路智能红绿灯/电子眼过街系统 + 大型「零食有鸣」旗舰量贩超市（34m×22m×5.0m，748㎡）
// 全店纯白白板货架（暖白层板灯+明黄价签条）+ 10 大分区（含潮玩玩具盲盒区、口香糖薄荷糖专区、散称透明亚克力称重岛、15m 冰饮大冷柜等）
// 1,500+ 立体商品全部贴合 6×6 独立商品包装图集（仅 2 次合批绘制），搭配 4 幅实景风分区渲染灯箱与 12 块悬挂吊牌；
// 全店仅 4 张 WebGL 纹理（+3 净增），严守手机微信端 < 90 纹理红线。
import * as THREE from 'three';
import { makePerson, poseGuide } from './people.js?v=44';
import {
  SNACK_SHOP_BOUNDS,
  SNACK_SHOP_STORAGE_KEY,
  SNACK_ZONES,
  SNACK_ITEMS,
  SNACK_ITEM_MAP,
  WELCOME_BONUS_COINS,
} from './snack-shop-data.js?v=44';

const GROUND_Y = 0.55;
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _v3 = new THREE.Vector3();
const _n3 = new THREE.Vector3();
const _nMat = new THREE.Matrix3();

// 7 段数码管编码（用于纯几何 3D 红绿灯倒计时，0 新增纹理）
const SEG_DIGITS = {
  0: [1, 1, 1, 1, 1, 1, 0],
  1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1],
  3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1],
  5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1],
  7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1],
  9: [1, 1, 1, 1, 0, 1, 1],
};

function makeMat(hex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    map: opts.map ?? null,
  });
}

function addBox(parent, x, y, z, w, h, d, mat, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast ?? false;
  m.receiveShadow = opts.receive ?? true;
  if (opts.tag) m.userData.snackPick = opts.tag;
  parent.add(m);
  return m;
}

function addCyl(parent, x, y, z, rt, rb, h, mat, opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opts.seg ?? 10), mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast ?? false;
  m.receiveShadow = opts.receive ?? true;
  if (opts.tag) m.userData.snackPick = opts.tag;
  parent.add(m);
  return m;
}

// 为 PlaneGeometry 裁切图集子区域 UV（用于 2x2 实景渲染灯箱与 3x4 悬挂吊牌，0 额外纹理！）
function makeAtlasPlaneGeo(w, h, col, row, cols, rows, pad = 0.004) {
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv;
  const u0 = col / cols + pad;
  const u1 = (col + 1) / cols - pad;
  const v1 = 1 - row / rows - pad;
  const v0 = 1 - (row + 1) / rows + pad;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
  }
  uv.needsUpdate = true;
  return geo;
}

// 高性能静态合批器：把 1,500+ 不同包装贴图的立体商品合并为 2 个单次绘制 BufferGeometry（极低 DrawCall，全端顺滑！）
function buildMergedAtlasGeometry(baseGeo, items, cols = 6, rows = 6) {
  const srcPos = baseGeo.attributes.position;
  const srcNorm = baseGeo.attributes.normal;
  const srcUv = baseGeo.attributes.uv;
  const srcIdx = baseGeo.index;
  const vCount = srcPos.count;
  const iCount = srcIdx ? srcIdx.count : vCount;
  const totalV = vCount * items.length;
  const totalI = iCount * items.length;

  const positions = new Float32Array(totalV * 3);
  const normals = new Float32Array(totalV * 3);
  const uvs = new Float32Array(totalV * 2);
  const indices = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);
  const pad = 0.005;

  for (let n = 0; n < items.length; n++) {
    const it = items[n];
    _e.set(it.rx || 0, it.ry || 0, it.rz || 0);
    _q.setFromEuler(_e);
    _p.set(it.x, it.y, it.z);
    _s.set(it.sx, it.sy, it.sz);
    _m4.compose(_p, _q, _s);
    _nMat.getNormalMatrix(_m4);

    const tile = ((it.tile || 0) % (cols * rows) + cols * rows) % (cols * rows);
    const col = tile % cols;
    const row = Math.floor(tile / cols);
    const u0 = col / cols + pad;
    const u1 = (col + 1) / cols - pad;
    const v1 = 1 - row / rows - pad;
    const v0 = 1 - (row + 1) / rows + pad;

    const vOff = n * vCount;
    for (let v = 0; v < vCount; v++) {
      _v3.fromBufferAttribute(srcPos, v).applyMatrix4(_m4);
      const p3 = (vOff + v) * 3;
      positions[p3] = _v3.x;
      positions[p3 + 1] = _v3.y;
      positions[p3 + 2] = _v3.z;

      _n3.fromBufferAttribute(srcNorm, v).applyMatrix3(_nMat).normalize();
      normals[p3] = _n3.x;
      normals[p3 + 1] = _n3.y;
      normals[p3 + 2] = _n3.z;

      const p2 = (vOff + v) * 2;
      const su = srcUv.getX(v);
      const sv = srcUv.getY(v);
      uvs[p2] = u0 + su * (u1 - u0);
      uvs[p2 + 1] = v0 + sv * (v1 - v0);
    }

    const iOff = n * iCount;
    if (srcIdx) {
      for (let k = 0; k < iCount; k++) indices[iOff + k] = srcIdx.getX(k) + vOff;
    } else {
      for (let k = 0; k < iCount; k++) indices[iOff + k] = k + vOff;
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  out.computeBoundingSphere();
  baseGeo.dispose();
  return out;
}

function makeFasciaTexture() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 192;
  const ctx = c.getContext('2d');
  // 品牌明黄底色 + 上下热烈红边条（贴合 34.6m × 1.72m 超宽旗舰门头，做水平预压缩防文字拉扁！）
  ctx.fillStyle = '#FFD200';
  ctx.fillRect(0, 0, 2048, 192);
  ctx.fillStyle = '#E52820';
  ctx.fillRect(0, 0, 2048, 14);
  ctx.fillRect(0, 178, 2048, 14);

  // 左侧品牌正圆红徽标
  ctx.save();
  ctx.translate(185, 96);
  ctx.scale(0.56, 1.0);
  ctx.fillStyle = '#E52820';
  ctx.beginPath();
  ctx.arc(0, 0, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#FFFDF5';
  ctx.stroke();
  ctx.fillStyle = '#FFD200';
  ctx.font = '900 58px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('鸣', 0, 3);
  ctx.restore();

  // 左中品类亮点胶囊
  ctx.save();
  ctx.translate(470, 96);
  ctx.scale(0.58, 1.0);
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.roundRect(-215, -48, 430, 96, 18);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#E52820';
  ctx.stroke();
  ctx.fillStyle = '#C41C16';
  ctx.font = '900 32px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('十大分区 · 潮玩玩具', 0, -14);
  ctx.fillStyle = '#4A2C16';
  ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('口香糖 · 散称 · 15米冰饮墙', 0, 22);
  ctx.restore();

  // 中央超大主标「零食有鸣 · 大型量贩零食超市」
  ctx.save();
  ctx.translate(1055, 86);
  ctx.scale(0.62, 1.0);
  ctx.font = '900 94px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#FFFDF5';
  ctx.strokeText('零 食 有 鸣  ·  大 型 零 食 超 市', 0, -8);
  ctx.fillStyle = '#E52820';
  ctx.fillText('零 食 有 鸣  ·  大 型 零 食 超 市', 0, -8);
  ctx.fillStyle = '#2B221C';
  ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('蓬溪中学正门 748㎡ 旗舰大店  ·  白板货架全品类  ·  跑酷金币全场通用', 0, 58);
  ctx.restore();

  // 右侧特惠红标
  ctx.save();
  ctx.translate(1820, 96);
  ctx.scale(0.58, 1.0);
  ctx.fillStyle = '#E52820';
  ctx.beginPath();
  ctx.roundRect(-165, -56, 330, 112, 22);
  ctx.fill();
  ctx.fillStyle = '#FFD200';
  ctx.font = '900 42px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('大型旗舰店', 0, -16);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 25px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('全品类 · 欢迎逛吃', 0, 26);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 12 块室内高空悬挂分区吊牌合图（3 列 × 4 行，单张 1024×1024 纹理覆盖全店 12 个区域导视！）
function makeZoneSignsTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1024, 1024);

  const signs = [
    ['1区 · 潮玩玩具', '盲盒 · 积木 · 闪卡 · 捏捏', '#D62828', '#FFD200'],
    ['2区 · 口香糖专区', '木糖醇瓶装 · 绿箭 · 薄荷糖', '#059669', '#FFD200'],
    ['3区 · 散称称重岛', '透明亚克力筐 · 自由混抓', '#EA580C', '#FFD200'],
    ['4区 · 膨化薯片墙', '原味 · 青柠 · 番茄 · 锅巴', '#E52820', '#FFD200'],
    ['5区 · 辣味卤味墙', '魔芋爽 · 大面筋 · 无骨鸡爪', '#B91C1C', '#FFD200'],
    ['6区 · 饼干糕点区', '曲奇 · 威化 · 仙贝 · 厚吐司', '#D97706', '#FFF3C4'],
    ['7区 · 糖果果冻区', '吸吸果冻 · QQ糖 · 巧克力', '#DB2777', '#FCE7F3'],
    ['8区 · 坚果肉脯区', '开心果 · 芒果干 · 猪肉脯', '#15803D', '#DCFCE7'],
    ['9区 · 速食面包区', '桶面 · 藤椒面 · 自热火锅', '#7C3AED', '#EDE9FE'],
    ['10区 · 冰饮大冷柜', '气泡水 · 柠檬茶 · 红罐牛奶', '#0284C7', '#E0F2FE'],
    ['收银结账台', '扫码算账 · 大黄袋 / 环保袋', '#E52820', '#FFD200'],
    ['爆款特价堆头', '零食有鸣 · 蓬中同学必逛', '#F59E0B', '#9A1B14'],
  ];

  const cols = 3;
  const rows = 4;
  const cw = 1024 / cols;
  const ch = 1024 / rows;

  signs.forEach(([title, sub, bg, accent], idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x0 = col * cw;
    const y0 = row * ch;

    // 品牌吊牌底框（顶部黄条+大字主色+清晰白字）
    ctx.fillStyle = '#FFD200';
    ctx.fillRect(x0 + 6, y0 + 6, cw - 12, ch - 12);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x0 + 14, y0 + 14, cw - 28, ch - 28, 16);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // 顶部品牌小徽标条
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(x0 + 78, y0 + 26, cw - 156, 36, 18);
    ctx.fill();
    ctx.fillStyle = bg === '#F59E0B' ? '#FFFDF5' : '#7C1D16';
    ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('零食有鸣 · 超市导视', x0 + cw / 2, y0 + 44);

    // 主区名
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 40px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(title, x0 + cw / 2, y0 + ch * 0.50);

    // 副标题
    ctx.fillStyle = '#FFF7D6';
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(sub, x0 + cw / 2, y0 + ch * 0.77);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function build7SegDigit(parent, x, y, z, scale, matPool) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const segSpecs = [
    [0, 0.36, 0.30, 0.06],
    [0.16, 0.18, 0.06, 0.30],
    [0.16, -0.18, 0.06, 0.30],
    [0, -0.36, 0.30, 0.06],
    [-0.16, -0.18, 0.06, 0.30],
    [-0.16, 0.18, 0.06, 0.30],
    [0, 0, 0.30, 0.06],
  ];
  const meshes = segSpecs.map(([sx, sy, sw, sh]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sw * scale, sh * scale, 0.03), matPool.off);
    m.position.set(sx * scale, sy * scale, 0);
    g.add(m);
    return m;
  });
  parent.add(g);
  return meshes;
}

function set7SegValue(meshes, digit, onMat, offMat) {
  const pattern = SEG_DIGITS[digit] || SEG_DIGITS[0];
  for (let i = 0; i < 7; i++) {
    meshes[i].material = pattern[i] ? onMat : offMat;
  }
}

export class PengxiSnackShopSystem {
  constructor(ctx) {
    this.campus = ctx.campus;
    this.walkAvatar = ctx.walkAvatar;
    this.isMuted = ctx.isMuted || (() => false);
    this.getCoins = ctx.getCoins || (() => 0);
    this.spendCoins = ctx.spendCoins || (() => false);
    this.addCoins = ctx.addCoins || (() => {});
    this.onStateChange = ctx.onStateChange || (() => {});
    this.onToast = ctx.onToast || (() => {});

    this.root = new THREE.Group();
    this.root.name = 'pengxiSnackShopAndCrossing';
    this.root.userData.noBatch = true;
    this.campus.add(this.root);

    this.pickables = [];
    this.audioCtx = null;

    // 交通红绿灯状态机（28 秒循环）
    this.traffic = {
      cycle: 28.0,
      time: 16.0,
      phase: 'ped_green',
      vehColor: 'red',
      pedColor: 'green',
      remainSec: 10,
      pedRequested: false,
      flashTimer: 0,
      stoppedCarsCount: 0,
    };

    // 自动滑门、购物车、篮子、袋子与店员状态
    this.door = {
      open: false,
      amt: 0,
      leftMesh: null,
      rightMesh: null,
    };
    this.carrierMode = 'none';
    this.cartItems = new Map();
    this.clerkHandoverTimer = 0;
    this.bagPullTimer = 0;
    this.clerkTime = 0;

    this.persisted = this._loadState();

    this._buildTrafficCrossing();
    this._buildSnackStore();
    this._buildPlayerProps();
    this._syncCartVisual();
    this._syncBagVisual();
  }

  _loadState() {
    const fallback = {
      welcomeClaimed: false,
      bagType: 'none',
      owned: {},
      totalSpent: 0,
      orders: 0,
    };
    try {
      const raw = localStorage.getItem(SNACK_SHOP_STORAGE_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return fallback;
      const owned = {};
      if (p.owned && typeof p.owned === 'object') {
        for (const [k, v] of Object.entries(p.owned)) {
          if (SNACK_ITEM_MAP.has(k) && Number(v) > 0) owned[k] = Math.floor(Number(v));
        }
      }
      const hasOwned = Object.keys(owned).length > 0;
      return {
        welcomeClaimed: Boolean(p.welcomeClaimed),
        bagType: hasOwned && (p.bagType === 'store_bag' || p.bagType === 'own_bag') ? p.bagType : 'none',
        owned,
        totalSpent: Math.max(0, Number(p.totalSpent) || 0),
        orders: Math.max(0, Number(p.orders) || 0),
      };
    } catch (_) {
      return fallback;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(SNACK_SHOP_STORAGE_KEY, JSON.stringify(this.persisted));
    } catch (_) {}
  }

  _playTone(freqs, dur = 0.12, type = 'triangle', gainVal = 0.08) {
    if (this.isMuted()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
      const now = this.audioCtx.currentTime;
      freqs.forEach((f, idx) => {
        const osc = this.audioCtx.createOscillator();
        const g = this.audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, now + idx * (dur * 0.78));
        g.gain.setValueAtTime(0.0001, now + idx * (dur * 0.78));
        g.gain.exponentialRampToValueAtTime(gainVal, now + idx * (dur * 0.78) + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * (dur * 0.78) + dur);
        osc.connect(g);
        g.connect(this.audioCtx.destination);
        osc.start(now + idx * (dur * 0.78));
        osc.stop(now + idx * (dur * 0.78) + dur + 0.02);
      });
    } catch (_) {}
  }

  /* ============================================================================
     一、学苑路全宽斑马线、东西人行道坡道、双向红绿灯（含 3D 倒计时）与交通摄像头
     ============================================================================ */
  _buildTrafficCrossing() {
    const tg = new THREE.Group();
    tg.name = 'xueyuanCrossingGroup';
    this.root.add(tg);

    const whitePaintMat = makeMat(0xF5F3EC, { roughness: 0.85 });
    const yellowLineMat = makeMat(0xF0BE38, { roughness: 0.78 });
    const poleMat = makeMat(0x4A525C, { roughness: 0.42, metalness: 0.58 });
    const darkHousingMat = makeMat(0x1E2228, { roughness: 0.45, metalness: 0.35 });
    const camWhiteMat = makeMat(0xECEFF3, { roughness: 0.38, metalness: 0.25 });
    const camLensMat = makeMat(0x111722, { roughness: 0.14, metalness: 0.72 });
    const sidewalkMat = makeMat(0xDFD9CE, { roughness: 0.88 });
    const tactileMat = makeMat(0xE8C84A, { roughness: 0.82 });

    // 1) 全宽斑马线（横跨学苑路 x=167.8..188.2，z=-53.2..-42.8）
    for (let z = -53.0; z <= -43.0; z += 2.0) {
      addBox(tg, 178.0, 0.615, z, 19.6, 0.025, 0.96, whitePaintMat, { cast: false });
    }
    addBox(tg, 172.4, 0.615, -56.2, 10.2, 0.025, 0.42, whitePaintMat, { cast: false });
    addBox(tg, 183.6, 0.615, -39.8, 10.2, 0.025, 0.42, whitePaintMat, { cast: false });
    for (const segZ of [-66, -30]) {
      addBox(tg, 177.72, 0.615, segZ, 0.16, 0.02, 16, yellowLineMat, { cast: false });
      addBox(tg, 178.28, 0.615, segZ, 0.16, 0.02, 16, yellowLineMat, { cast: false });
    }

    // 2) 东侧人行道至 34m 大型零食有鸣门前广场无缝铺装 + 无障碍坡道 + 黄色盲道条
    addBox(tg, 195.8, GROUND_Y + 0.02, -48.0, 3.0, 0.08, 38.0, sidewalkMat, { cast: false });
    addBox(tg, 189.7, GROUND_Y + 0.03, -48.0, 0.9, 0.06, 11.4, sidewalkMat, { cast: false });
    addBox(tg, 190.4, GROUND_Y + 0.065, -48.0, 0.42, 0.02, 11.2, tactileMat, { cast: false });
    addBox(tg, 166.5, GROUND_Y + 0.045, -48.0, 0.42, 0.02, 11.2, tactileMat, { cast: false });

    // 3) 信号灯发光材质组
    this.sigMats = {
      vehRed: makeMat(0xFF2B2B, { emissive: 0xFF2222, emissiveIntensity: 1.8, roughness: 0.25 }),
      vehYellow: makeMat(0xFFC400, { emissive: 0xFFB300, emissiveIntensity: 0.0, roughness: 0.25 }),
      vehGreen: makeMat(0x18E068, { emissive: 0x10CC58, emissiveIntensity: 0.0, roughness: 0.25 }),
      pedRed: makeMat(0xFF3333, { emissive: 0xFF2222, emissiveIntensity: 0.0, roughness: 0.25 }),
      pedGreen: makeMat(0x19E670, { emissive: 0x12D460, emissiveIntensity: 1.8, roughness: 0.25 }),
      off: makeMat(0x2A2F36, { roughness: 0.65 }),
      camLed: makeMat(0xFF3D3D, { emissive: 0xFF2222, emissiveIntensity: 1.2, roughness: 0.2 }),
      btnGlow: makeMat(0xFFD200, { emissive: 0xFFB800, emissiveIntensity: 0.9, roughness: 0.3 }),
    };

    this.countdownDisplays = [];

    const buildSignalGantry = (px, pz, armDirX, vehFaceDirZ, pedFaceDirX) => {
      const g = new THREE.Group();
      g.position.set(px, GROUND_Y, pz);
      tg.add(g);

      addCyl(g, 0, 0.22, 0, 0.34, 0.38, 0.44, makeMat(0xB8B4AA), { seg: 10 });
      addCyl(g, 0, 3.35, 0, 0.14, 0.18, 6.4, poleMat, { seg: 12, cast: true });

      const armLen = 9.2;
      addCyl(g, armDirX * (armLen * 0.5), 6.15, 0, 0.095, 0.12, armLen, poleMat, { rz: Math.PI / 2, seg: 10, cast: true });
      addBox(g, armDirX * 0.85, 5.55, 0, 1.5, 0.08, 0.08, poleMat, { rz: armDirX * 0.62 });

      const sigX = armDirX * 5.8;
      const boxZ = vehFaceDirZ * 0.22;
      addBox(g, sigX, 6.12, boxZ, 1.68, 0.62, 0.36, darkHousingMat, { cast: true });
      const lensSpecs = [
        { ox: -0.50, mat: this.sigMats.vehRed },
        { ox: 0.0, mat: this.sigMats.vehYellow },
        { ox: 0.50, mat: this.sigMats.vehGreen },
      ];
      lensSpecs.forEach(({ ox, mat }) => {
        const lens = addCyl(g, sigX + ox, 6.12, boxZ + vehFaceDirZ * 0.19, 0.18, 0.18, 0.05, mat, { rx: Math.PI / 2, seg: 14 });
        lens.castShadow = false;
        addBox(g, sigX + ox, 6.32, boxZ + vehFaceDirZ * 0.28, 0.38, 0.05, 0.22, darkHousingMat);
      });

      for (const camOff of [2.9, 7.6]) {
        const cx = armDirX * camOff;
        addCyl(g, cx, 5.88, 0, 0.035, 0.035, 0.52, poleMat, { seg: 8 });
        const camGroup = new THREE.Group();
        camGroup.position.set(cx, 5.62, vehFaceDirZ * 0.10);
        camGroup.rotation.x = vehFaceDirZ > 0 ? 0.22 : -0.22;
        addBox(camGroup, 0, 0, 0, 0.24, 0.20, 0.52, camWhiteMat, { cast: true });
        addBox(camGroup, 0, 0.11, vehFaceDirZ * 0.06, 0.27, 0.04, 0.62, camWhiteMat);
        addCyl(camGroup, 0, -0.01, vehFaceDirZ * 0.28, 0.075, 0.085, 0.08, camLensMat, { rx: Math.PI / 2, seg: 12 });
        addBox(camGroup, armDirX * 0.26, 0, vehFaceDirZ * 0.02, 0.22, 0.22, 0.16, darkHousingMat);
        addBox(camGroup, armDirX * 0.26, 0, vehFaceDirZ * 0.11, 0.16, 0.16, 0.02, makeMat(0xEEF5FF, { emissive: 0xD8EAFF, emissiveIntensity: 0.45 }));
        addBox(camGroup, -armDirX * 0.08, -0.06, vehFaceDirZ * 0.27, 0.03, 0.03, 0.02, this.sigMats.camLed);
        g.add(camGroup);
      }

      const pedHead = new THREE.Group();
      pedHead.position.set(pedFaceDirX * 0.24, 2.95, 0);
      pedHead.rotation.y = pedFaceDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(pedHead);

      addBox(pedHead, 0, 0, 0, 0.54, 1.38, 0.26, darkHousingMat, { cast: true, tag: 'crosswalk_btn' });
      addBox(pedHead, 0, 0.42, 0.135, 0.44, 0.36, 0.02, makeMat(0x101318));
      const tens = build7SegDigit(pedHead, -0.10, 0.42, 0.15, 0.38, this.sigMats);
      const ones = build7SegDigit(pedHead, 0.10, 0.42, 0.15, 0.38, this.sigMats);
      this.countdownDisplays.push({ tens, ones });

      addCyl(pedHead, 0, 0.0, 0.14, 0.15, 0.15, 0.04, this.sigMats.pedRed, { rx: Math.PI / 2, seg: 14, tag: 'crosswalk_btn' });
      addCyl(pedHead, 0, -0.42, 0.14, 0.15, 0.15, 0.04, this.sigMats.pedGreen, { rx: Math.PI / 2, seg: 14, tag: 'crosswalk_btn' });

      const btnBox = addBox(g, pedFaceDirX * 0.20, 1.26, 0, 0.14, 0.28, 0.18, makeMat(0xF0C228), { tag: 'crosswalk_btn' });
      const btnDot = addCyl(g, pedFaceDirX * 0.28, 1.26, 0, 0.045, 0.045, 0.04, this.sigMats.btnGlow, { rz: Math.PI / 2, seg: 12, tag: 'crosswalk_btn' });
      this.pickables.push(btnBox, btnDot);
    };

    buildSignalGantry(166.2, -55.2, +1, -1, +1);
    buildSignalGantry(190.4, -40.8, -1, +1, -1);

    const buildPedAuxPole = (px, pz, pedFaceDirX) => {
      const g = new THREE.Group();
      g.position.set(px, GROUND_Y, pz);
      tg.add(g);
      addCyl(g, 0, 1.65, 0, 0.08, 0.10, 3.3, poleMat, { seg: 10 });
      const ph = new THREE.Group();
      ph.position.set(pedFaceDirX * 0.16, 2.85, 0);
      ph.rotation.y = pedFaceDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(ph);
      addBox(ph, 0, 0, 0, 0.44, 0.86, 0.20, darkHousingMat, { tag: 'crosswalk_btn' });
      addCyl(ph, 0, 0.20, 0.11, 0.13, 0.13, 0.04, this.sigMats.pedRed, { rx: Math.PI / 2, seg: 12, tag: 'crosswalk_btn' });
      addCyl(ph, 0, -0.20, 0.11, 0.13, 0.13, 0.04, this.sigMats.pedGreen, { rx: Math.PI / 2, seg: 12, tag: 'crosswalk_btn' });
      const btn = addBox(g, pedFaceDirX * 0.14, 1.24, 0, 0.12, 0.24, 0.16, makeMat(0xF0C228), { tag: 'crosswalk_btn' });
      this.pickables.push(btn);
    };
    buildPedAuxPole(166.2, -40.8, +1);
    buildPedAuxPole(190.4, -55.2, -1);
  }

  requestCrosswalkGreen() {
    const tr = this.traffic;
    if (tr.phase === 'ped_green' || tr.phase === 'ped_flash') {
      this.onToast('🟢 现在正是行人绿灯，车辆已停下礼让，请直接走斑马线过街！', 2600);
      return true;
    }
    if (tr.phase === 'veh_green' && tr.time < 10.8) {
      tr.time = 10.8;
      tr.pedRequested = true;
      this._playTone([660, 880], 0.08, 'sine', 0.07);
      this.onToast('🚦 已按下过街请求按钮！马上变红灯拦停来车，请稍候 3 秒…', 2800);
      return true;
    }
    this.onToast('🚦 信号灯正在切换中，车流即将刹停礼让！', 2200);
    return false;
  }

  /* ============================================================================
     二、大型「零食有鸣」旗舰零食超市（34m×22m×5.0m = 748㎡，全纯白白板货架 + 10 大分区）
     ============================================================================ */
  _buildSnackStore() {
    const B = SNACK_SHOP_BOUNDS;
    const sg = new THREE.Group();
    sg.name = 'lingshiYoumingStore';
    this.root.add(sg);
    this.storeGroup = sg;

    // 仅加载 2 张紧凑本地 WebP 图集 + 2 张 CanvasTexture（全店共 4 张纹理，严守手机端 < 90 纹理红线！）
    const loader = new THREE.TextureLoader();
    const packTex = loader.load('assets/snack/pack_atlas.webp?v=44');
    packTex.colorSpace = THREE.SRGBColorSpace;
    packTex.anisotropy = 4;

    const rendersTex = loader.load('assets/snack/store_renders_atlas.webp?v=44');
    rendersTex.colorSpace = THREE.SRGBColorSpace;
    rendersTex.anisotropy = 4;

    const zoneSignTex = makeZoneSignsTexture();

    const packAtlasMat = new THREE.MeshStandardMaterial({
      map: packTex,
      roughness: 0.34,
      metalness: 0.05,
    });
    const renderMuralMat = new THREE.MeshStandardMaterial({
      map: rendersTex,
      roughness: 0.36,
      metalness: 0.04,
      emissive: new THREE.Color(0xFFFDF5),
      emissiveMap: rendersTex,
      emissiveIntensity: 0.24,
      side: THREE.DoubleSide,
    });
    const zoneSignMat = new THREE.MeshStandardMaterial({
      map: zoneSignTex,
      roughness: 0.38,
      metalness: 0.04,
      emissive: new THREE.Color(0xFFF8DF),
      emissiveMap: zoneSignTex,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    });
    this.renderMuralMat = renderMuralMat;
    this.zoneSignMat = zoneSignMat;

    // 品牌与纯白「白板货架」材质组
    const yellowBrandMat = makeMat(0xFFD200, { roughness: 0.40, metalness: 0.06 });
    const redBrandMat = makeMat(0xE52820, { roughness: 0.38, metalness: 0.08 });
    const wallPureWhiteMat = makeMat(0xFAFAFC, { roughness: 0.78 });
    const floorTileMat = makeMat(0xF3F2EE, { roughness: 0.48, metalness: 0.05 });
    const aisleGuideMat = makeMat(0xE6E4DC, { roughness: 0.56 });
    const ceilingMat = makeMat(0xF8F9FB, { roughness: 0.86 });
    const frameDarkMat = makeMat(0x252A32, { roughness: 0.36, metalness: 0.52 });
    const glassMat = makeMat(0xD4EEFA, { roughness: 0.10, metalness: 0.16, transparent: true, opacity: 0.24, side: THREE.DoubleSide });
    const acrylicMat = makeMat(0xF0FAFF, { roughness: 0.08, metalness: 0.06, transparent: true, opacity: 0.34, side: THREE.DoubleSide });
    const ledLightMat = makeMat(0xFFFFFF, { emissive: 0xFFF9E8, emissiveIntensity: 1.25, roughness: 0.18 });
    const shelfLedMat = makeMat(0xFFFDF2, { emissive: 0xFFF4D0, emissiveIntensity: 1.0, roughness: 0.2 });

    // 纯白白板货架核心材质（洁白钢木背板 + 亮白层板 + 轻灰立柱 + 醒目明黄价签条！）
    const wbPanelMat = makeMat(0xFCFCFE, { roughness: 0.42, metalness: 0.04 });
    const wbShelfMat = makeMat(0xFFFFFF, { roughness: 0.32, metalness: 0.06 });
    const wbPostMat = makeMat(0xEEF0F4, { roughness: 0.36, metalness: 0.18 });
    const coolerFrameMat = makeMat(0x26313E, { roughness: 0.34, metalness: 0.52 });
    const coolerGlowMat = makeMat(0xE4F7FF, { emissive: 0x8CD9FF, emissiveIntensity: 0.58, roughness: 0.2 });

    const y0 = B.floorY;
    const W = B.maxX - B.minX; // 22m deep
    const D = B.maxZ - B.minZ; // 34m wide along street
    const H = B.wallH;         // 5.0m tall

    // 1) 超市亮面浅灰白大瓷砖地坪 + 中央主通道导视地砖条 + 门前红黄迎宾大地垫
    addBox(sg, B.centerX, y0 - 0.05, B.centerZ, W + 0.5, 0.14, D + 0.5, floorTileMat, { cast: false });
    addBox(sg, B.centerX, y0 + 0.008, B.centerZ, W - 2.0, 0.015, 2.8, aisleGuideMat, { cast: false });
    addBox(sg, 202.4, y0 + 0.008, B.centerZ, 1.8, 0.015, D - 4.0, aisleGuideMat, { cast: false });
    addBox(sg, 209.9, y0 + 0.008, B.centerZ, 1.8, 0.015, D - 4.0, aisleGuideMat, { cast: false });
    addBox(sg, B.doorX - 0.75, y0 + 0.016, B.doorZ, 1.5, 0.03, 4.4, redBrandMat, { cast: false });
    addBox(sg, B.doorX - 0.75, y0 + 0.023, B.doorZ, 1.15, 0.02, 3.8, yellowBrandMat, { cast: false });

    // 2) 三面实体外墙（外品牌明黄 + 内纯净亮白商业墙面，彻底防透穿）
    // 北墙 z = -65
    addBox(sg, B.centerX, y0 + H / 2, B.minZ - 0.10, W + 0.44, H, 0.22, yellowBrandMat, { cast: true });
    addBox(sg, B.centerX, y0 + H / 2, B.minZ + 0.07, W - 0.12, H, 0.12, wallPureWhiteMat);
    // 南墙 z = -31
    addBox(sg, B.centerX, y0 + H / 2, B.maxZ + 0.10, W + 0.44, H, 0.22, yellowBrandMat, { cast: true });
    addBox(sg, B.centerX, y0 + H / 2, B.maxZ - 0.07, W - 0.12, H, 0.12, wallPureWhiteMat);
    // 东背墙 x = 219
    addBox(sg, B.maxX + 0.10, y0 + H / 2, B.centerZ, 0.22, H, D + 0.44, yellowBrandMat, { cast: true });
    addBox(sg, B.maxX - 0.07, y0 + H / 2, B.centerZ, 0.12, H, D - 0.12, wallPureWhiteMat);

    // 3) 西立面 34m 旗舰落地大橱窗（朝向学苑路与蓬溪中学正门）+ 中央 4.2m 宽自动双开玻璃门
    addBox(sg, B.doorX, y0 + 0.18, -57.6, 0.26, 0.36, 14.8, yellowBrandMat);
    addBox(sg, B.doorX, y0 + 0.18, -38.4, 0.26, 0.36, 14.8, yellowBrandMat);
    addBox(sg, B.doorX, y0 + 4.18, B.centerZ, 0.30, 1.64, D + 0.28, yellowBrandMat, { cast: true });

    // 立面主框柱（对称分布于 34m 宽大橱窗）
    for (const pz of [-64.9, -57.5, -50.2, -45.8, -38.5, -31.1]) {
      addBox(sg, B.doorX, y0 + 1.80, pz, 0.28, 3.60, 0.26, frameDarkMat, { cast: true });
    }
    // 左右四幅超大落地透明玻璃橱窗（从街对面一眼望尽满屋白板货架与彩色零食！）
    for (const [wz, ww] of [[-61.2, 7.1], [-53.85, 7.0], [-42.15, 7.0], [-34.8, 7.1]]) {
      addBox(sg, B.doorX, y0 + 1.82, wz, 0.06, 3.12, ww, glassMat, { cast: false });
      addBox(sg, B.doorX, y0 + 3.36, wz, 0.12, 0.08, ww, frameDarkMat);
      addBox(sg, B.doorX, y0 + 0.36, wz, 0.12, 0.08, ww, frameDarkMat);
      addBox(sg, B.doorX, y0 + 1.82, wz, 0.10, 3.04, 0.08, frameDarkMat);
      // 橱窗防撞品牌红黄双腰带
      addBox(sg, B.doorX - 0.04, y0 + 1.12, wz, 0.02, 0.10, ww - 0.1, redBrandMat, { cast: false });
      addBox(sg, B.doorX - 0.04, y0 + 1.24, wz, 0.02, 0.07, ww - 0.1, yellowBrandMat, { cast: false });
    }

    // 橱窗内侧悬挂 4 幅实景风「零食有鸣」宣传灯箱画（展示膨化、玩具、口香糖散称、冰饮四大招牌场景！）
    const addRenderPanel = (x, y, z, w, h, rotY, renderIdx, tag = null) => {
      const col = renderIdx % 2;
      const row = Math.floor(renderIdx / 2);
      const geo = makeAtlasPlaneGeo(w, h, col, row, 2, 2, 0.005);
      const mesh = new THREE.Mesh(geo, renderMuralMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      if (tag) {
        mesh.userData.snackPick = tag;
        this.pickables.push(mesh);
      }
      sg.add(mesh);
      // 白黄细边框灯箱
      const gFrame = new THREE.Group();
      gFrame.position.set(x, y, z);
      gFrame.rotation.y = rotY;
      addBox(gFrame, 0, h / 2 + 0.04, -0.02, w + 0.12, 0.07, 0.06, yellowBrandMat);
      addBox(gFrame, 0, -h / 2 - 0.04, -0.02, w + 0.12, 0.07, 0.06, yellowBrandMat);
      addBox(gFrame, -w / 2 - 0.04, 0, -0.02, 0.07, h + 0.14, 0.06, wbPanelMat);
      addBox(gFrame, w / 2 + 0.04, 0, -0.02, 0.07, h + 0.14, 0.06, wbPanelMat);
      sg.add(gFrame);
      return mesh;
    };

    // 左右外橱窗靠边各挂 1 幅精品实景海报（留出大面积透明窗一眼看进白板货架！）
    addRenderPanel(B.doorX + 0.18, y0 + 2.05, -62.5, 2.55, 1.44, -Math.PI / 2, 1, 'shelf:wall_toys');
    addRenderPanel(B.doorX + 0.18, y0 + 2.05, -33.5, 2.55, 1.44, -Math.PI / 2, 3, 'shelf:cooler_drinks');

    // 4) 中央 4.2m 宽双开自动滑门（点击或按 E 平滑向两侧滑开）
    addBox(sg, B.doorX - 0.06, y0 + 3.36, B.doorZ, 0.34, 0.24, 4.5, frameDarkMat);
    addBox(sg, B.doorX - 0.24, y0 + 3.36, B.doorZ, 0.06, 0.08, 0.52, makeMat(0x18E068, { emissive: 0x10C454, emissiveIntensity: 1.0 }));

    const makeDoorLeaf = (sideSign) => {
      const leaf = new THREE.Group();
      leaf.position.set(B.doorX, y0 + 1.62, B.doorZ + sideSign * 1.04);
      const pane = addBox(leaf, 0, 0, 0, 0.06, 3.16, 2.04, glassMat, { tag: 'store_door' });
      const topBar = addBox(leaf, 0, 1.54, 0, 0.10, 0.10, 2.06, frameDarkMat, { tag: 'store_door' });
      const botBar = addBox(leaf, 0, -1.52, 0, 0.10, 0.14, 2.06, frameDarkMat, { tag: 'store_door' });
      const outerStile = addBox(leaf, 0, 0, sideSign * 1.00, 0.10, 3.16, 0.08, frameDarkMat, { tag: 'store_door' });
      const innerStile = addBox(leaf, 0, 0, -sideSign * 1.00, 0.10, 3.16, 0.08, frameDarkMat, { tag: 'store_door' });
      addBox(leaf, -0.04, -0.26, 0, 0.025, 0.16, 1.94, yellowBrandMat, { tag: 'store_door' });
      addBox(leaf, -0.045, -0.10, 0, 0.025, 0.08, 1.94, redBrandMat, { tag: 'store_door' });
      const handle = addCyl(leaf, -0.08, -0.15, -sideSign * 0.84, 0.026, 0.026, 0.74, makeMat(0xECEFF3, { metalness: 0.8, roughness: 0.2 }), { tag: 'store_door' });
      this.pickables.push(pane, topBar, botBar, outerStile, innerStile, handle);
      sg.add(leaf);
      return leaf;
    };
    this.door.leftMesh = makeDoorLeaf(-1);
    this.door.rightMesh = makeDoorLeaf(+1);

    // 5) 屋顶、挑檐与超宽 34.6m「零食有鸣 · 大型零食超市」旗舰招牌灯箱
    addBox(sg, B.centerX, y0 + H + 0.14, B.centerZ, W + 0.7, 0.28, D + 0.7, ceilingMat, { cast: true });
    addBox(sg, B.doorX - 0.62, y0 + H + 0.56, B.centerZ, 1.38, 1.78, D + 0.86, yellowBrandMat, { cast: true });
    addBox(sg, B.doorX - 0.62, y0 + H + 1.48, B.centerZ, 1.44, 0.14, D + 0.94, redBrandMat);
    addBox(sg, B.doorX - 0.62, y0 + H - 0.36, B.centerZ, 1.44, 0.12, D + 0.94, redBrandMat);

    const fasciaTex = makeFasciaTexture();
    const fasciaMat = new THREE.MeshStandardMaterial({
      map: fasciaTex,
      roughness: 0.40,
      metalness: 0.05,
      emissive: new THREE.Color(0xFFF3C4),
      emissiveMap: fasciaTex,
      emissiveIntensity: 0.34,
    });
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(D + 0.6, 1.72), fasciaMat);
    signBoard.position.set(B.doorX - 1.32, y0 + H + 0.56, B.centerZ);
    signBoard.rotation.y = -Math.PI / 2;
    signBoard.userData.snackPick = 'store_door';
    sg.add(signBoard);
    this.pickables.push(signBoard);
    this.fasciaMat = fasciaMat;

    // 门头外沿暖亮灯带 + 室内 6 排高亮商超长条 LED 吊顶灯带（通透雪亮！）
    addBox(sg, B.doorX - 0.68, y0 + H - 0.39, B.centerZ, 0.24, 0.05, D - 1.0, ledLightMat);
    for (const lx of [199.6, 203.0, 206.4, 209.8, 213.2, 216.6]) {
      addBox(sg, lx, y0 + H - 0.06, B.centerZ, 0.34, 0.07, D - 2.6, ledLightMat);
    }

    // 室内三面墙上方大型背光实景风展示灯箱（展示 4 幅零食有鸣门店分区渲染图，视觉沉浸拉满！）
    addRenderPanel(206.7, y0 + 3.82, B.minZ + 0.24, 4.4, 1.80, 0, 1, 'shelf:wall_toys');
    addRenderPanel(214.5, y0 + 3.82, B.minZ + 0.24, 4.4, 1.80, 0, 0, 'shelf:wall_spicy');
    addRenderPanel(B.maxX - 0.24, y0 + 3.82, -55.8, 5.2, 1.85, -Math.PI / 2, 0, 'shelf:wall_chips');
    addRenderPanel(B.maxX - 0.24, y0 + 3.82, -47.8, 5.2, 1.85, -Math.PI / 2, 2, 'shelf:island_bulk');
    addRenderPanel(B.maxX - 0.24, y0 + 3.82, -37.8, 5.2, 1.85, -Math.PI / 2, 3, 'shelf:wall_instant');
    addRenderPanel(206.0, y0 + 3.82, B.maxZ - 0.24, 4.8, 1.80, Math.PI, 3, 'shelf:cooler_drinks');
    addRenderPanel(213.6, y0 + 3.82, B.maxZ - 0.24, 4.8, 1.80, Math.PI, 2, 'shelf:checkout_gum');

    // 室内 12 块高空双面悬挂分类吊牌（真实零食有鸣商超导视，进店一眼看清玩具区/口香糖区/散称区/冷柜！）
    const addHangingSign = (x, z, rotY, signIdx, tag) => {
      const col = signIdx % 3;
      const row = Math.floor(signIdx / 3);
      const sw = 2.25;
      const sh = 0.78;
      const sy = y0 + 3.92;
      const g = new THREE.Group();
      g.position.set(x, sy, z);
      g.rotation.y = rotY;
      // 两根细吊杆连接屋顶
      const rodH = (y0 + H) - (sy + sh / 2);
      addCyl(g, -sw * 0.36, sh / 2 + rodH / 2, 0, 0.014, 0.014, rodH, wbPostMat, { seg: 6 });
      addCyl(g, sw * 0.36, sh / 2 + rodH / 2, 0, 0.014, 0.014, rodH, wbPostMat, { seg: 6 });
      // 薄白底板 + 正反双面吊牌图集
      addBox(g, 0, 0, 0, sw + 0.06, sh + 0.06, 0.04, wbPanelMat, { tag });
      const frontGeo = makeAtlasPlaneGeo(sw, sh, col, row, 3, 4, 0.008);
      const mFront = new THREE.Mesh(frontGeo, zoneSignMat);
      mFront.position.z = 0.024;
      if (tag) { mFront.userData.snackPick = tag; this.pickables.push(mFront); }
      g.add(mFront);
      const mBack = new THREE.Mesh(frontGeo, zoneSignMat);
      mBack.position.z = -0.024;
      mBack.rotation.y = Math.PI;
      if (tag) { mBack.userData.snackPick = tag; this.pickables.push(mBack); }
      g.add(mBack);
      sg.add(g);
    };

    addHangingSign(206.2, -62.2, 0, 0, 'shelf:wall_toys');             // 1区 潮玩玩具
    addHangingSign(206.2, -59.2, -Math.PI / 2, 0, 'shelf:wall_toys');  // 玩具中岛横看
    addHangingSign(200.6, -54.8, -Math.PI / 2, 1, 'shelf:checkout_gum'); // 2区 口香糖专区（收银旁）
    addHangingSign(206.2, -36.8, -Math.PI / 2, 1, 'shelf:checkout_gum'); // 2区 口香糖长架
    addHangingSign(207.6, -48.0, -Math.PI / 2, 2, 'shelf:island_bulk');  // 3区 散称称重岛
    addHangingSign(216.8, -53.5, -Math.PI / 2, 3, 'shelf:wall_chips');   // 4区 膨化薯片墙
    addHangingSign(214.4, -62.2, 0, 4, 'shelf:wall_spicy');              // 5区 辣味卤味墙
    addHangingSign(206.2, -53.2, -Math.PI / 2, 5, 'shelf:gondola_biscuit'); // 6区 饼干糕点
    addHangingSign(206.2, -42.8, -Math.PI / 2, 6, 'shelf:gondola_sweet');   // 7区 糖果果冻
    addHangingSign(213.4, -59.2, -Math.PI / 2, 7, 'shelf:gondola_nuts');    // 8区 坚果肉脯
    addHangingSign(213.4, -42.8, -Math.PI / 2, 8, 'shelf:wall_instant');    // 9区 速食面包
    addHangingSign(209.6, -33.4, Math.PI, 9, 'shelf:cooler_drinks');        // 10区 冰饮大冷柜
    addHangingSign(199.8, -58.6, 0, 10, 'checkout');                        // 收银结账台

    // 6) 纯白「白板货架」体系（三面高柜 + 8 座双面中岛白板货架 + 端头促销架 + 散称透明亚克力中岛 + 口香糖专架 + 15m 冰饮大冷柜）
    // (a) 靠墙纯白白板高货架（5 层白板 + 暖白层板灯 + 明黄价签条 + 顶部亮黄品牌眉板）
    const buildWhiteWallRack = (x, z, w, d, rotY, tag, opts = {}) => {
      const g = new THREE.Group();
      g.position.set(x, y0, z);
      g.rotation.y = rotY;
      sg.add(g);

      const isCooler = Boolean(opts.isCooler);
      const rackH = isCooler ? 2.68 : 2.74;
      const bodyMat = isCooler ? coolerFrameMat : wbPanelMat;
      const back = addBox(g, 0, rackH / 2, -d / 2 + 0.06, w, rackH, 0.12, bodyMat, { tag });
      // 纯白端头侧挡板（立面干净利落！）
      addBox(g, -w / 2 + 0.03, rackH / 2, 0, 0.06, rackH, d, isCooler ? coolerFrameMat : wbPostMat, { tag });
      addBox(g, w / 2 - 0.03, rackH / 2, 0, 0.06, rackH, d, isCooler ? coolerFrameMat : wbPostMat, { tag });
      // 顶部招牌眉板 + 暖白灯槽
      const headerMat = isCooler ? makeMat(0x0284C7, { roughness: 0.35 }) : (opts.headerHex ? makeMat(opts.headerHex, { roughness: 0.38 }) : yellowBrandMat);
      const header = addBox(g, 0, rackH + 0.14, 0, w + 0.06, 0.28, d + 0.06, headerMat, { tag });
      addBox(g, 0, rackH + 0.01, d / 2 + 0.02, w, 0.055, 0.03, redBrandMat);
      addBox(g, 0, rackH - 0.04, d / 2 - 0.08, w - 0.12, 0.03, 0.06, shelfLedMat);
      // 底部踢脚白柜
      addBox(g, 0, 0.15, 0, w, 0.30, d, isCooler ? coolerFrameMat : wbPanelMat, { tag });
      addBox(g, 0, 0.29, d / 2, w, 0.035, 0.03, yellowBrandMat);

      if (isCooler) {
        addBox(g, 0, 1.44, -d / 2 + 0.14, w - 0.24, 2.26, 0.04, coolerGlowMat, { tag });
        // 6 联透明玻璃冷柜门 + 竖向黑框 + 不锈钢拉手
        const bays = Math.max(2, Math.round(w / 2.4));
        const bayW = (w - 0.16) / bays;
        for (let b = 0; b < bays; b++) {
          const bx = -w / 2 + 0.08 + (b + 0.5) * bayW;
          addBox(g, bx, 1.45, d / 2 + 0.02, bayW - 0.08, 2.34, 0.035, glassMat, { tag });
          addBox(g, bx - bayW / 2 + 0.03, 1.45, d / 2 + 0.025, 0.06, 2.38, 0.05, coolerFrameMat);
          addCyl(g, bx + bayW * 0.36, 1.38, d / 2 + 0.08, 0.016, 0.016, 0.56, makeMat(0xDCE3EA, { metalness: 0.85, roughness: 0.2 }));
        }
        addBox(g, w / 2 - 0.05, 1.45, d / 2 + 0.025, 0.06, 2.38, 0.05, coolerFrameMat);
      }

      // 5 层纯白层板 + 层板下暖白 LED 灯条 + 明黄价签条
      const tiers = isCooler ? [0.56, 1.00, 1.44, 1.88, 2.30] : [0.58, 1.04, 1.50, 1.96, 2.40];
      for (const sy of tiers) {
        addBox(g, 0, sy, 0.02, w - 0.10, 0.042, d - 0.08, wbShelfMat, { tag });
        addBox(g, 0, sy - 0.018, d / 2 - 0.02, w - 0.10, 0.042, 0.026, yellowBrandMat);
        addBox(g, 0, sy - 0.028, d / 2 - 0.14, w - 0.14, 0.018, 0.035, shelfLedMat);
      }
      this.pickables.push(back, header);
    };

    // 北墙左侧：潮玩玩具盲盒纯白洞洞板高墙（7.4m 宽，面朝 +Z）
    buildWhiteWallRack(206.7, B.minZ + 0.44, 7.4, 0.72, 0, 'shelf:wall_toys', { headerHex: 0xFF6B35 });
    // 北墙右侧：爆款辣味与卤味挂钩墙（7.0m 宽，面朝 +Z）
    buildWhiteWallRack(214.5, B.minZ + 0.44, 7.0, 0.72, 0, 'shelf:wall_spicy');
    // 东背墙北中段：19m 巨无霸膨化薯片白板大墙（面朝 -X）
    buildWhiteWallRack(B.maxX - 0.44, -53.8, 19.2, 0.74, -Math.PI / 2, 'shelf:wall_chips');
    // 东背墙南段：11.4m 速食桶面与早餐面包白板墙（面朝 -X）
    buildWhiteWallRack(B.maxX - 0.44, -37.9, 11.4, 0.74, -Math.PI / 2, 'shelf:wall_instant', { headerHex: 0xF59E0B });
    // 南墙整面：15.6m 6 联玻璃门冰爽饮品大冷柜（面朝 -Z）
    buildWhiteWallRack(210.0, B.maxZ - 0.46, 15.6, 0.78, Math.PI, 'shelf:cooler_drinks', { isCooler: true });

    // (b) 双面纯白「白板货架」中岛（含两侧端头白板 + 明黄价签条 + 层板灯 + 朝入口端头爆款海报框）
    const buildWhiteGondola = (cx, cz, lenX, tag, opts = {}) => {
      const g = new THREE.Group();
      g.position.set(cx, y0, cz);
      sg.add(g);

      const gh = 1.98;
      // 中央纯白竖向隔断背板
      const core = addBox(g, 0, gh / 2, 0, lenX, gh, 0.10, wbPanelMat, { tag });
      // 左右两端纯白封边立板
      addBox(g, -lenX / 2 + 0.03, gh / 2, 0, 0.06, gh, 1.04, wbPostMat, { tag });
      addBox(g, lenX / 2 - 0.03, gh / 2, 0, 0.06, gh, 1.04, wbPostMat, { tag });
      // 顶部洁白封盖 + 醒目明黄品牌顶眉
      const top = addBox(g, 0, gh + 0.09, 0, lenX + 0.06, 0.18, 0.96, opts.headerHex ? makeMat(opts.headerHex, { roughness: 0.38 }) : yellowBrandMat, { tag });
      addBox(g, 0, gh + 0.01, 0.49, lenX + 0.04, 0.045, 0.025, redBrandMat);
      addBox(g, 0, gh + 0.01, -0.49, lenX + 0.04, 0.045, 0.025, redBrandMat);
      // 纯白底座踢脚
      addBox(g, 0, 0.12, 0, lenX, 0.24, 1.04, wbPanelMat, { tag });
      // 4 层纯白双面层板 + 暖白层板灯 + 明黄价签条
      for (const sy of [0.54, 0.96, 1.38, 1.78]) {
        addBox(g, 0, sy, 0, lenX - 0.08, 0.038, 0.96, wbShelfMat, { tag });
        addBox(g, 0, sy - 0.016, 0.48, lenX - 0.08, 0.038, 0.024, yellowBrandMat);
        addBox(g, 0, sy - 0.016, -0.48, lenX - 0.08, 0.038, 0.024, yellowBrandMat);
        addBox(g, 0, sy - 0.026, 0.38, lenX - 0.12, 0.016, 0.03, shelfLedMat);
        addBox(g, 0, sy - 0.026, -0.38, lenX - 0.12, 0.016, 0.03, shelfLedMat);
      }
      // 朝入口（-X 端头）挂迷你端头实景海报卡（一眼吸引进店顾客！）
      if (typeof opts.endRenderIdx === 'number') {
        const col = opts.endRenderIdx % 2;
        const row = Math.floor(opts.endRenderIdx / 2);
        const pGeo = makeAtlasPlaneGeo(0.92, 0.56, col, row, 2, 2, 0.008);
        const pm = new THREE.Mesh(pGeo, renderMuralMat);
        pm.position.set(-lenX / 2 - 0.015, 1.48, 0);
        pm.rotation.y = -Math.PI / 2;
        pm.userData.snackPick = tag;
        g.add(pm);
        this.pickables.push(pm);
      }
      this.pickables.push(core, top);
    };

    // 前排 4 座大型纯白中岛白板货架（x = 203.8..208.6，宽 4.8m）
    buildWhiteGondola(206.2, -59.2, 4.8, 'shelf:wall_toys', { headerHex: 0xFF6B35, endRenderIdx: 1 });
    buildWhiteGondola(206.2, -53.2, 4.8, 'shelf:gondola_biscuit', { endRenderIdx: 0 });
    buildWhiteGondola(206.2, -42.8, 4.8, 'shelf:gondola_sweet', { endRenderIdx: 2 });
    buildWhiteGondola(206.2, -36.8, 4.8, 'shelf:checkout_gum', { headerHex: 0x10B981, endRenderIdx: 2 });

    // 后排 4 座大型纯白中岛白板货架（x = 211.2..215.6，宽 4.4m）
    buildWhiteGondola(213.4, -59.2, 4.4, 'shelf:gondola_nuts', { headerHex: 0x15803D, endRenderIdx: 0 });
    buildWhiteGondola(213.4, -53.2, 4.4, 'shelf:wall_chips', { endRenderIdx: 0 });
    buildWhiteGondola(213.4, -42.8, 4.4, 'shelf:wall_instant', { headerHex: 0x7C3AED, endRenderIdx: 3 });
    buildWhiteGondola(213.4, -36.8, 4.4, 'shelf:cooler_drinks', { headerHex: 0x0284C7, endRenderIdx: 3 });

    // (c) 中轴核心：散称透明亚克力称重中岛（低矮 1.24m 纯白柜 + 20 格斜口透明亚克力筐 + 电子称重台！）
    const buildBulkAcrylicIsland = (cx, cz, lenX, tag) => {
      const g = new THREE.Group();
      g.position.set(cx, y0, cz);
      sg.add(g);

      // 纯白下储物柜底座（带明黄价签腰线）
      const base = addBox(g, 0, 0.42, 0, lenX, 0.84, 1.32, wbPanelMat, { tag });
      addBox(g, 0, 0.85, 0, lenX + 0.06, 0.04, 1.38, wbShelfMat, { tag });
      addBox(g, 0, 0.82, 0.69, lenX + 0.04, 0.06, 0.025, yellowBrandMat);
      addBox(g, 0, 0.82, -0.69, lenX + 0.04, 0.06, 0.025, yellowBrandMat);
      // 中央阶梯高台
      addBox(g, 0, 1.02, 0, lenX - 0.16, 0.34, 0.36, wbPanelMat, { tag });

      // 两排各 9 格透明亚克力斜口零食筐（隔板清晰可见！）
      const bins = Math.max(4, Math.floor((lenX - 0.2) / 0.56));
      const bw = (lenX - 0.24) / bins;
      for (const side of [-1, 1]) {
        // 透明外沿挡板 + 隔板
        addBox(g, 0, 1.04, side * 0.62, lenX - 0.2, 0.32, 0.03, acrylicMat, { tag });
        for (let b = 0; b <= bins; b++) {
          const bx = -lenX / 2 + 0.12 + b * bw;
          addBox(g, bx, 1.04, side * 0.39, 0.025, 0.34, 0.46, acrylicMat);
        }
        // 每格明黄小标价牌
        for (let b = 0; b < bins; b++) {
          const bx = -lenX / 2 + 0.12 + (b + 0.5) * bw;
          addBox(g, bx, 1.21, side * 0.63, bw * 0.58, 0.09, 0.02, yellowBrandMat);
        }
      }
      // 西端配一台迷你电子称重秤台（白柜+不锈钢秤盘+立柱数显屏）
      addBox(g, -lenX / 2 - 0.32, 0.44, 0, 0.56, 0.88, 0.72, wbPanelMat, { tag });
      addBox(g, -lenX / 2 - 0.32, 0.91, 0, 0.42, 0.05, 0.42, makeMat(0xD8E0E8, { metalness: 0.75, roughness: 0.22 }), { tag });
      addCyl(g, -lenX / 2 - 0.50, 1.15, 0, 0.02, 0.02, 0.48, frameDarkMat);
      addBox(g, -lenX / 2 - 0.50, 1.40, 0, 0.08, 0.22, 0.30, frameDarkMat);
      addBox(g, -lenX / 2 - 0.45, 1.40, 0, 0.02, 0.16, 0.24, makeMat(0x22C55E, { emissive: 0x16A34A, emissiveIntensity: 0.8 }));

      this.pickables.push(base);
    };
    buildBulkAcrylicIsland(206.4, -48.0, 4.2, 'shelf:island_bulk');
    buildBulkAcrylicIsland(213.4, -48.0, 3.8, 'shelf:island_bulk');

    // (d) 收银排队通道口：阶梯式纯白「口香糖与薄荷糖专架」（x=200.0, z=-54.8）
    const buildGumImpulseRack = (x, z) => {
      const g = new THREE.Group();
      g.position.set(x, y0, z);
      sg.add(g);
      const body = addBox(g, 0, 0.62, 0, 2.6, 1.24, 0.10, wbPanelMat, { tag: 'shelf:checkout_gum' });
      const top = addBox(g, 0, 1.32, 0, 2.66, 0.16, 0.72, makeMat(0x10B981, { roughness: 0.35 }), { tag: 'shelf:checkout_gum' });
      addBox(g, 0, 0.12, 0, 2.6, 0.24, 0.72, wbPanelMat, { tag: 'shelf:checkout_gum' });
      for (const sy of [0.42, 0.70, 0.98, 1.20]) {
        addBox(g, 0, sy, 0, 2.54, 0.032, 0.68, wbShelfMat, { tag: 'shelf:checkout_gum' });
        addBox(g, 0, sy - 0.014, 0.34, 2.54, 0.032, 0.02, yellowBrandMat);
        addBox(g, 0, sy - 0.014, -0.34, 2.54, 0.032, 0.02, yellowBrandMat);
      }
      this.pickables.push(body, top);
    };
    buildGumImpulseRack(200.1, -54.8);

    // 7) 1,500+ 件高辨识度立体商品满架满墙渲染（按 6×6 独立商品包装图集 UV 合批为 2 个网格，零纯色塑料块！）
    this._populateTexturedSnacks(sg, y0, packAtlasMat);

    // 8) 入口右手边：大型购物车 & 明黄购物篮停放区（x=199.2, z=-39.2）
    this._buildCartBay(sg, 199.2, y0, -39.2);

    // 9) 入口左手边：双通道收银台 + 双 POS 扫码机 + 2 位 3D 零食有鸣黄围裙服务员
    this._buildCheckoutAndClerks(sg, 199.8, y0, -58.6);
  }

  _populateTexturedSnacks(parent, y0, packAtlasMat) {
    const boxItems = []; // { x, y, z, sx, sy, sz, rx, ry, rz, tile }
    const cylItems = []; // 瓶装口香糖、桶面、冰饮瓶/红罐

    const pushRow = (arr, count, fn) => {
      for (let i = 0; i < count; i++) arr.push(fn(i));
    };

    // 1区 · 北墙潮玩盲盒与儿童玩具白板墙（5 层 × 24 件 = 120 盒盲盒/积木/闪卡/跑车/捏捏乐！）
    const toyTiles = [0, 1, 2, 3, 4, 5];
    [0.74, 1.20, 1.66, 2.12, 2.56].forEach((ryH, row) => {
      pushRow(boxItems, 24, (i) => ({
        x: 203.32 + i * 0.292,
        y: y0 + ryH,
        z: -64.48 + (row % 2) * 0.05,
        sx: row === 2 ? 0.16 : 0.22,
        sy: row === 2 ? 0.28 : 0.26,
        sz: row === 2 ? 0.06 : 0.18,
        ry: 0,
        tile: toyTiles[(i + row * 2) % toyTiles.length],
      }));
    });

    // 1区延伸 · 前排最北潮玩玩具双面中岛（4 层 × 2 面 × 15 件 = 120 盒盲盒与积木！）
    [0.69, 1.11, 1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 15, (i) => ({
          x: 204.06 + i * 0.305,
          y: y0 + ryH,
          z: -59.2 + side * 0.28,
          sx: 0.22,
          sy: 0.24,
          sz: 0.18,
          ry: side > 0 ? 0 : Math.PI,
          tile: toyTiles[(i + row + (side > 0 ? 3 : 0)) % toyTiles.length],
        }));
      }
    });

    // 5区 · 北墙右段辣味卤味挂钩墙（5 层 × 24 包 = 120 包魔芋爽/辣条/无骨鸡爪/卤蛋！）
    const spicyTiles = [16, 17, 16, 26, 17, 16];
    [0.74, 1.20, 1.66, 2.12, 2.56].forEach((ryH, row) => {
      pushRow(boxItems, 24, (i) => ({
        x: 211.28 + i * 0.278,
        y: y0 + ryH,
        z: -64.48 + (row % 2) * 0.04,
        sx: 0.20,
        sy: 0.29,
        sz: 0.08,
        ry: 0,
        tile: spicyTiles[(i + row) % spicyTiles.length],
      }));
    });

    // 4区 · 东背墙 19m 巨无霸膨化薯片白板大墙（5 层 × 48 大包 = 240 包原味/青柠/番茄薯片与锅巴！）
    const chipTiles = [12, 13, 14, 15, 12, 14, 13];
    [0.76, 1.22, 1.68, 2.14, 2.58].forEach((ryH, row) => {
      pushRow(boxItems, 48, (i) => ({
        x: 218.42 - (row % 2) * 0.05,
        y: y0 + ryH,
        z: -63.0 + i * 0.39,
        sx: 0.27,
        sy: 0.34,
        sz: 0.13,
        ry: -Math.PI / 2,
        tile: chipTiles[(i + row * 2) % chipTiles.length],
      }));
    });

    // 9区 · 东背墙南段速食桶面与自热火锅白板墙（3 层桶面 90 桶 + 2 层自热火锅/吐司盒 56 盒！）
    [0.76, 1.22, 1.68].forEach((ryH, row) => {
      pushRow(cylItems, 30, (i) => ({
        x: 218.44,
        y: y0 + ryH,
        z: -43.2 + i * 0.365,
        sx: 0.19,
        sy: 0.24,
        sz: 0.19,
        ry: -Math.PI / 2,
        tile: row % 2 === 0 ? 30 : 31,
      }));
    });
    [2.14, 2.58].forEach((ryH, row) => {
      pushRow(boxItems, 28, (i) => ({
        x: 218.42,
        y: y0 + ryH,
        z: -43.1 + i * 0.39,
        sx: 0.26,
        sy: 0.25,
        sz: 0.18,
        ry: -Math.PI / 2,
        tile: (i + row) % 2 === 0 ? 32 : 21,
      }));
    });

    // 10区 · 南墙 15.6m 6 联冰爽饮品大冷柜（5 层 × 56 瓶/罐 = 280 瓶气泡水、柠檬茶、红罐旺仔牛奶！）
    const drinkTiles = [33, 34, 35, 33, 34, 35];
    [0.72, 1.16, 1.60, 2.04, 2.46].forEach((ryH, row) => {
      pushRow(cylItems, 56, (i) => ({
        x: 202.52 + i * 0.27,
        y: y0 + ryH,
        z: -31.52,
        sx: 0.12,
        sy: row === 2 ? 0.21 : 0.28,
        sz: 0.12,
        ry: Math.PI,
        tile: drinkTiles[(i + row) % drinkTiles.length],
      }));
    });

    // 2区(a) · 收银台旁口香糖/薄荷糖阶梯专架（4 层 × 2 面 × 13 件 = 104 瓶/盒口香糖与薄荷糖！）
    const gumBottleTiles = [6, 7, 10];
    const gumPackTiles = [8, 9, 11];
    [0.54, 0.82, 1.10, 1.30].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        const isBottleRow = row < 2;
        pushRow(isBottleRow ? cylItems : boxItems, 13, (i) => ({
          x: 198.96 + i * 0.19,
          y: y0 + ryH,
          z: -54.8 + side * 0.19,
          sx: isBottleRow ? 0.11 : 0.14,
          sy: isBottleRow ? 0.17 : 0.15,
          sz: isBottleRow ? 0.11 : 0.08,
          ry: side > 0 ? 0 : Math.PI,
          tile: isBottleRow
            ? gumBottleTiles[(i + row + (side > 0 ? 1 : 0)) % gumBottleTiles.length]
            : gumPackTiles[(i + row + (side > 0 ? 1 : 0)) % gumPackTiles.length],
        }));
      }
    });

    // 2区(b) · 前排最南独立口香糖/薄荷糖白板长架（2 层瓶装 64 瓶 + 2 层条装铁盒 64 盒 = 128 件！）
    [0.68, 1.10].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(cylItems, 16, (i) => ({
          x: 204.06 + i * 0.285,
          y: y0 + ryH,
          z: -36.8 + side * 0.26,
          sx: 0.13,
          sy: 0.21,
          sz: 0.13,
          ry: side > 0 ? 0 : Math.PI,
          tile: gumBottleTiles[(i + row) % gumBottleTiles.length],
        }));
      }
    });
    [1.52, 1.91].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 16, (i) => ({
          x: 204.06 + i * 0.285,
          y: y0 + ryH,
          z: -36.8 + side * 0.26,
          sx: 0.20,
          sy: 0.21,
          sz: 0.10,
          ry: side > 0 ? 0 : Math.PI,
          tile: gumPackTiles[(i + row) % gumPackTiles.length],
        }));
      }
    });

    // 6区 · 饼干糕点中岛（4 层 × 2 面 × 15 盒 = 120 盒）
    const biscuitTiles = [18, 19, 20, 21];
    [0.69, 1.11, 1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 15, (i) => ({
          x: 204.06 + i * 0.305,
          y: y0 + ryH,
          z: -53.2 + side * 0.28,
          sx: 0.23,
          sy: 0.25,
          sz: 0.14,
          ry: side > 0 ? 0 : Math.PI,
          tile: biscuitTiles[(i + row + (side > 0 ? 2 : 0)) % biscuitTiles.length],
        }));
      }
    });

    // 7区 · 糖果果冻巧克力中岛（4 层 × 2 面 × 15 包 = 120 包）
    const sweetTiles = [22, 23, 24, 22, 23];
    [0.69, 1.11, 1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 15, (i) => ({
          x: 204.06 + i * 0.305,
          y: y0 + ryH,
          z: -42.8 + side * 0.28,
          sx: 0.22,
          sy: 0.25,
          sz: 0.11,
          ry: side > 0 ? 0 : Math.PI,
          tile: sweetTiles[(i + row + (side > 0 ? 1 : 0)) % sweetTiles.length],
        }));
      }
    });

    // 8区 · 后排北坚果炒货肉脯中岛（4 层 × 2 面 × 14 包 = 112 包）
    const nutTiles = [27, 28, 29];
    [0.69, 1.11, 1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 14, (i) => ({
          x: 211.45 + i * 0.30,
          y: y0 + ryH,
          z: -59.2 + side * 0.28,
          sx: 0.22,
          sy: 0.26,
          sz: 0.11,
          ry: side > 0 ? 0 : Math.PI,
          tile: nutTiles[(i + row + (side > 0 ? 1 : 0)) % nutTiles.length],
        }));
      }
    });

    // 4区延伸 · 后排中北膨化网红中岛（4 层 × 2 面 × 14 包 = 112 包）
    [0.69, 1.11, 1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 14, (i) => ({
          x: 211.45 + i * 0.30,
          y: y0 + ryH,
          z: -53.2 + side * 0.28,
          sx: 0.23,
          sy: 0.27,
          sz: 0.12,
          ry: side > 0 ? 0 : Math.PI,
          tile: chipTiles[(i + row * 2) % chipTiles.length],
        }));
      }
    });

    // 9区延伸 · 后排中南速食与烘焙中岛（2 层桶面 56 桶 + 2 层火锅/面包盒 56 盒）
    [0.69, 1.11].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(cylItems, 14, (i) => ({
          x: 211.45 + i * 0.30,
          y: y0 + ryH,
          z: -42.8 + side * 0.28,
          sx: 0.17,
          sy: 0.22,
          sz: 0.17,
          ry: side > 0 ? 0 : Math.PI,
          tile: (i + row) % 2 === 0 ? 30 : 31,
        }));
      }
    });
    [1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 14, (i) => ({
          x: 211.45 + i * 0.30,
          y: y0 + ryH,
          z: -42.8 + side * 0.28,
          sx: 0.23,
          sy: 0.24,
          sz: 0.16,
          ry: side > 0 ? 0 : Math.PI,
          tile: (i + row) % 2 === 0 ? 32 : 21,
        }));
      }
    });

    // 10区延伸 · 后排最南整箱饮品乳品堆架（4 层 × 2 面 × 13 提箱 = 104 箱）
    [0.69, 1.11, 1.53, 1.92].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxItems, 13, (i) => ({
          x: 211.48 + i * 0.32,
          y: y0 + ryH,
          z: -36.8 + side * 0.28,
          sx: 0.26,
          sy: 0.24,
          sz: 0.18,
          ry: side > 0 ? 0 : Math.PI,
          tile: drinkTiles[(i + row + (side > 0 ? 1 : 0)) % drinkTiles.length],
        }));
      }
    });

    // 3区 · 中轴散称透明亚克力称重岛内部堆满缤纷散装零食块（2 岛共 52 格堆满！）
    const bulkTiles = [24, 25, 26];
    const fillBulkIsland = (cx, lenX) => {
      const bins = Math.max(4, Math.floor((lenX - 0.2) / 0.56));
      const bw = (lenX - 0.24) / bins;
      for (const side of [-1, 1]) {
        for (let b = 0; b < bins; b++) {
          const bx = cx - lenX / 2 + 0.12 + (b + 0.5) * bw;
          // 每格透明亚克力盒里装满斜坡状散称零食堆
          boxItems.push({
            x: bx,
            y: y0 + 0.99,
            z: -48.0 + side * 0.39,
            sx: bw - 0.06,
            sy: 0.22,
            sz: 0.38,
            rx: side * 0.18,
            ry: side > 0 ? 0 : Math.PI,
            tile: bulkTiles[(b + (side > 0 ? 1 : 0)) % bulkTiles.length],
          });
        }
      }
    };
    fillBulkIsland(206.4, 4.2);
    fillBulkIsland(213.4, 3.8);

    // 将全部 1,500+ 件高辨识度商品合并为仅 2 个 Mesh（极速渲染！）
    const boxMesh = new THREE.Mesh(buildMergedAtlasGeometry(new THREE.BoxGeometry(1, 1, 1), boxItems, 6, 6), packAtlasMat);
    boxMesh.name = 'snackBoxesMerged';
    boxMesh.receiveShadow = true;
    parent.add(boxMesh);

    const cylMesh = new THREE.Mesh(buildMergedAtlasGeometry(new THREE.CylinderGeometry(0.46, 0.50, 1, 8), cylItems, 6, 6), packAtlasMat);
    cylMesh.name = 'snackCylsMerged';
    cylMesh.receiveShadow = true;
    parent.add(cylMesh);

    this.totalDisplaySnackCount = boxItems.length + cylItems.length;
  }

  _buildMiniCartMesh(scale = 1.0, tag = null) {
    const g = new THREE.Group();
    const wireMat = makeMat(0xCFD6DC, { roughness: 0.28, metalness: 0.72 });
    const yellowMat = makeMat(0xFFD200, { roughness: 0.38 });
    const redMat = makeMat(0xE52820, { roughness: 0.42 });
    const wheelMat = makeMat(0x282C32, { roughness: 0.65 });

    for (const [wx, wz] of [[-0.22, -0.28], [0.22, -0.28], [-0.22, 0.28], [0.22, 0.28]]) {
      addCyl(g, wx, 0.07, wz, 0.065, 0.065, 0.04, wheelMat, { rz: Math.PI / 2, seg: 8, tag });
    }
    addBox(g, 0, 0.14, 0, 0.46, 0.04, 0.62, wireMat, { tag });
    addBox(g, -0.22, 0.46, -0.24, 0.04, 0.68, 0.04, wireMat, { rx: 0.14, tag });
    addBox(g, 0.22, 0.46, -0.24, 0.04, 0.68, 0.04, wireMat, { rx: 0.14, tag });
    addBox(g, 0, 0.56, 0.04, 0.48, 0.04, 0.62, wireMat, { tag });
    addBox(g, 0, 0.86, 0.04, 0.52, 0.05, 0.66, yellowMat, { tag });
    addBox(g, 0, 0.71, 0.35, 0.48, 0.28, 0.03, redMat, { tag });
    addBox(g, -0.24, 0.71, 0.04, 0.03, 0.28, 0.62, wireMat, { tag });
    addBox(g, 0.24, 0.71, 0.04, 0.03, 0.28, 0.62, wireMat, { tag });
    addBox(g, 0, 0.71, -0.26, 0.48, 0.28, 0.03, wireMat, { tag });
    addCyl(g, 0, 0.94, -0.32, 0.025, 0.025, 0.52, yellowMat, { rz: Math.PI / 2, seg: 8, tag });
    addBox(g, -0.24, 0.88, -0.28, 0.035, 0.14, 0.10, wireMat, { tag });
    addBox(g, 0.24, 0.88, -0.28, 0.035, 0.14, 0.10, wireMat, { tag });

    g.scale.setScalar(scale);
    return g;
  }

  _buildCartBay(parent, x, y0, z) {
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    parent.add(g);

    addBox(g, 0, 0.015, 0, 2.6, 0.03, 3.6, makeMat(0xFFE066), { cast: false, tag: 'cart_bay' });
    addBox(g, 0, 0.025, 0, 2.3, 0.02, 3.3, makeMat(0xF5F4F0), { cast: false, tag: 'cart_bay' });

    // 停放 4 辆迷你购物车 + 2 摞明黄购物篮（大型超市气派！）
    for (let i = 0; i < 4; i++) {
      const c = this._buildMiniCartMesh(0.95, 'cart_bay');
      c.position.set(-0.68 + (i % 2) * 0.64, 0, -0.95 + Math.floor(i / 2) * 0.92);
      c.rotation.y = Math.PI;
      g.add(c);
      c.traverse((m) => { if (m.isMesh) this.pickables.push(m); });
    }
    const basketMat = makeMat(0xFFD200, { roughness: 0.45 });
    const basketHandleMat = makeMat(0xE52820, { roughness: 0.45 });
    for (const bx of [0.58, 0.58]) {
      const bz = bx === 0.58 ? 0.86 : 1.32;
      for (let k = 0; k < 5; k++) {
        const b = addBox(g, bx, 0.16 + k * 0.14, bz, 0.46, 0.22, 0.34, basketMat, { tag: 'cart_bay' });
        addBox(g, bx, 0.27 + k * 0.14, bz, 0.48, 0.03, 0.36, basketHandleMat, { tag: 'cart_bay' });
        this.pickables.push(b);
      }
    }
  }

  _buildCheckoutAndClerks(parent, x, y0, z) {
    const cg = new THREE.Group();
    cg.position.set(x, y0, z);
    parent.add(cg);

    const counterBodyMat = makeMat(0xFFFFFF, { roughness: 0.46 });
    const counterTopMat = makeMat(0xFFD200, { roughness: 0.38 });
    const counterStripeMat = makeMat(0xE52820, { roughness: 0.42 });
    const posDarkMat = makeMat(0x232830, { roughness: 0.35, metalness: 0.4 });
    const posScreenMat = makeMat(0x2CC9A0, { emissive: 0x1FB88F, emissiveIntensity: 0.85, roughness: 0.2 });

    // 宽体纯白双工位收银台（3.6m 宽，面向 +Z 顾客结账通道）
    const base = addBox(cg, 0, 0.46, 0, 3.6, 0.92, 0.88, counterBodyMat, { cast: true, tag: 'checkout' });
    const top = addBox(cg, 0, 0.94, 0, 3.72, 0.08, 0.98, counterTopMat, { cast: true, tag: 'checkout' });
    addBox(cg, 0, 0.68, 0.45, 3.62, 0.16, 0.03, counterStripeMat, { tag: 'checkout' });

    // 2 套 POS 收银机 + 红色红外扫码台
    for (const ox of [-0.95, 0.55]) {
      addBox(cg, ox, 1.18, -0.05, 0.44, 0.34, 0.08, posDarkMat, { ry: 0.22, tag: 'checkout' });
      addBox(cg, ox, 1.18, 0.0, 0.38, 0.26, 0.02, posScreenMat, { ry: 0.22, tag: 'checkout' });
      addCyl(cg, ox, 1.02, -0.06, 0.05, 0.07, 0.14, posDarkMat);
      addBox(cg, ox + 0.56, 0.99, 0.06, 0.34, 0.03, 0.28, posDarkMat, { tag: 'checkout' });
      addBox(cg, ox + 0.56, 1.01, 0.06, 0.20, 0.015, 0.14, makeMat(0xFF4444, { emissive: 0xFF2222, emissiveIntensity: 0.9 }));
    }
    // 台侧明黄「零食有鸣」大黄袋挂架
    addBox(cg, 1.48, 1.16, 0.08, 0.34, 0.36, 0.12, counterTopMat, { tag: 'checkout' });
    addBox(cg, 1.48, 1.36, 0.08, 0.24, 0.06, 0.06, counterStripeMat, { tag: 'checkout' });
    this.pickables.push(base, top);

    // 1 号主收银员（3D 黄围裙服务员，复用 people.js 0 纹理雕塑人物）
    this.clerkProfile = {
      cut: 'pony',
      slim: true,
      style: 'skirt',
      collar: true,
      bowTie: true,
      tieColor: 0xE52820,
      shirt: 0xFFD200,
      autumnColor: 0xFFD200,
      winterColor: 0xFFD200,
      skirtColor: 0x262C36,
      skirtTrim: 0xE52820,
      hair: 0x241B17,
      skin: 0xF5D0B2,
      height: 0.96,
      accent: 0xE52820,
      whiteShoes: true,
    };
    const clerk = makePerson(this.clerkProfile, 'summer');
    clerk.model.position.set(x - 0.42, y0, z - 0.98);
    clerk.model.rotation.y = 0;
    clerk.model.traverse((m) => {
      if (m.isMesh) {
        m.userData.snackPick = 'checkout';
        this.pickables.push(m);
      }
    });
    parent.add(clerk.model);
    this.clerk = clerk;
    this.clerkAnchor = { x: x - 0.42, z: z - 0.98 };

    // 2 号副收银/导购员（右侧工位迎宾）
    this.helperProfile = {
      cut: 'short',
      slim: false,
      style: 'trousers',
      collar: true,
      tieColor: 0xE52820,
      shirt: 0xFFD200,
      autumnColor: 0xFFD200,
      winterColor: 0xFFD200,
      pants: 0x262C36,
      hair: 0x1E1916,
      skin: 0xEFC8A8,
      height: 1.0,
      accent: 0xE52820,
      whiteShoes: true,
    };
    const helper = makePerson(this.helperProfile, 'summer');
    helper.model.position.set(x + 0.85, y0, z - 0.98);
    helper.model.rotation.y = 0;
    helper.model.traverse((m) => {
      if (m.isMesh) {
        m.userData.snackPick = 'checkout';
        this.pickables.push(m);
      }
    });
    parent.add(helper.model);
    this.helperClerk = helper;

    const handBag = this._buildFilledBagMesh('store_bag');
    handBag.position.set(x + 0.10, y0 + 1.18, z + 0.24);
    handBag.visible = false;
    parent.add(handBag);
    this.clerkHandBag = handBag;
    this.checkoutAnchorZ = z;
  }

  _buildFilledBagMesh(kind = 'store_bag') {
    const g = new THREE.Group();
    const isStore = kind === 'store_bag';
    const bodyMat = makeMat(isStore ? 0xFFD200 : 0xEFE6D2, { roughness: isStore ? 0.42 : 0.84 });
    const trimMat = makeMat(isStore ? 0xE52820 : 0x7A5A3A, { roughness: 0.55 });
    addBox(g, 0, 0.16, 0, 0.30, 0.34, 0.16, bodyMat);
    addBox(g, 0, 0.18, 0.084, 0.24, 0.09, 0.015, trimMat);
    addBox(g, 0, 0.18, -0.084, 0.24, 0.09, 0.015, trimMat);
    for (const sz of [-0.055, 0.055]) {
      addBox(g, -0.07, 0.38, sz, 0.025, 0.13, 0.022, trimMat);
      addBox(g, 0.07, 0.38, sz, 0.025, 0.13, 0.022, trimMat);
      addBox(g, 0, 0.44, sz, 0.16, 0.024, 0.022, trimMat);
    }
    const peekCols = [0xE53935, 0x43A047, 0x1E88E5, 0xFB8C00];
    peekCols.forEach((col, i) => {
      addBox(g, -0.09 + i * 0.06, 0.34 + (i % 2) * 0.03, (i % 2 ? 0.025 : -0.025), 0.09, 0.11, 0.05, makeMat(col), { rz: (i - 1.5) * 0.14 });
    });
    return g;
  }

  _buildPlayerProps() {
    if (!this.walkAvatar) return;

    this.playerCartGroup = new THREE.Group();
    this.playerCartGroup.position.set(0, 0.0, 0.96);
    this.playerCartGroup.visible = false;
    const cartMesh = this._buildMiniCartMesh(0.92);
    this.playerCartGroup.add(cartMesh);
    this.cartSnacksContainer = new THREE.Group();
    this.playerCartGroup.add(this.cartSnacksContainer);
    this.walkAvatar.add(this.playerCartGroup);

    this.playerBasketGroup = new THREE.Group();
    this.playerBasketGroup.position.set(0.40, 0.50, 0.16);
    this.playerBasketGroup.visible = false;
    addBox(this.playerBasketGroup, 0, 0, 0, 0.32, 0.22, 0.42, makeMat(0xFFD200));
    addBox(this.playerBasketGroup, 0, 0.11, 0, 0.34, 0.035, 0.44, makeMat(0xE52820));
    addBox(this.playerBasketGroup, 0, 0.22, 0, 0.26, 0.025, 0.03, makeMat(0xE52820));
    this.basketSnacksContainer = new THREE.Group();
    this.playerBasketGroup.add(this.basketSnacksContainer);
    this.walkAvatar.add(this.playerBasketGroup);

    this.playerStoreBag = this._buildFilledBagMesh('store_bag');
    this.playerStoreBag.position.set(-0.38, 0.26, 0.10);
    this.playerStoreBag.visible = false;
    this.walkAvatar.add(this.playerStoreBag);

    this.playerOwnBag = this._buildFilledBagMesh('own_bag');
    this.playerOwnBag.position.set(-0.38, 0.26, 0.10);
    this.playerOwnBag.visible = false;
    this.walkAvatar.add(this.playerOwnBag);
  }

  _syncCartVisual() {
    if (!this.playerCartGroup || !this.playerBasketGroup) return;
    this.playerCartGroup.visible = this.carrierMode === 'cart';
    this.playerBasketGroup.visible = this.carrierMode === 'basket';

    const rebuildLoad = (container, isCart) => {
      while (container.children.length) {
        const ch = container.children.pop();
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) ch.material.dispose();
      }
      const flat = [];
      for (const [id, cnt] of this.cartItems.entries()) {
        const it = SNACK_ITEM_MAP.get(id);
        if (!it) continue;
        for (let k = 0; k < cnt && flat.length < 18; k++) flat.push(it);
      }
      flat.forEach((it, idx) => {
        const col = new THREE.Color(it.colorHex);
        const layer = Math.floor(idx / 6);
        const slot = idx % 6;
        const gx = (slot % 3 - 1) * (isCart ? 0.12 : 0.08);
        const gz = (Math.floor(slot / 3) - 0.5) * (isCart ? 0.20 : 0.14);
        const gy = (isCart ? 0.66 : 0.06) + layer * 0.11;
        const geo = it.shape === 'bottle' || it.shape === 'can'
          ? new THREE.CylinderGeometry(0.036, 0.04, 0.14, 7)
          : new THREE.BoxGeometry(0.11, 0.13, 0.07);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }));
        m.position.set(gx, gy, isCart ? gz + 0.04 : gz);
        m.rotation.set((idx % 3 - 1) * 0.12, idx * 0.5, (idx % 2 ? 0.15 : -0.15));
        container.add(m);
      });
    };
    rebuildLoad(this.cartSnacksContainer, true);
    rebuildLoad(this.basketSnacksContainer, false);
  }

  _syncBagVisual() {
    if (!this.playerStoreBag || !this.playerOwnBag) return;
    const ownedCount = this.getOwnedTotalCount();
    this.playerStoreBag.visible = ownedCount > 0 && this.persisted.bagType === 'store_bag';
    this.playerOwnBag.visible = ownedCount > 0 && this.persisted.bagType === 'own_bag';
  }

  /* ============================================================================
     三、公共业务接口（门、购物车、加购、直接买、结账扣金币、装袋、吃零食/拆盲盒）
     ============================================================================ */
  toggleDoor(forceOpen = null) {
    const next = forceOpen !== null ? Boolean(forceOpen) : !this.door.open;
    if (next === this.door.open) return next;
    this.door.open = next;
    if (next) {
      this._playTone([659.25, 880.0, 1046.5], 0.11, 'sine', 0.09);
      this.onToast('🚪 叮咚～欢迎光临「零食有鸣」大型旗舰超市！10 大分区白板货架任你逛～', 3400);
    } else {
      this._playTone([523.25, 392.0], 0.09, 'sine', 0.06);
      this.onToast('🚪 零食有鸣玻璃门已关闭。', 2000);
    }
    this.onStateChange();
    return next;
  }

  setCarrierMode(mode) {
    if (mode !== 'none' && mode !== 'cart' && mode !== 'basket') return;
    this.carrierMode = mode;
    this._syncCartVisual();
    this._playTone([440, 587.33], 0.07, 'triangle', 0.06);
    if (mode === 'cart') this.onToast('🛒 已推上「零食有鸣」迷你购物车！去玩具区、口香糖区和零食大墙装满吧～', 2800);
    else if (mode === 'basket') this.onToast('🧺 已拎起明黄购物篮！随时去挑喜欢的零食与盲盒～', 2600);
    else this.onToast('👐 已放回购物车/篮子。', 2000);
    this.onStateChange();
  }

  claimWelcomeBonus() {
    if (this.persisted.welcomeClaimed) return false;
    this.persisted.welcomeClaimed = true;
    this._saveState();
    this.addCoins(WELCOME_BONUS_COINS);
    this._playTone([523.25, 659.25, 783.99, 1046.5], 0.09, 'triangle', 0.09);
    this.onToast(`🎉 领取开业福利 +${WELCOME_BONUS_COINS} 枚金币成功！快去逛遍 10 大分区吧！`, 3600);
    this.onStateChange();
    return true;
  }

  addToCart(itemId, qty = 1) {
    const it = SNACK_ITEM_MAP.get(itemId);
    if (!it) return false;
    const prev = this.cartItems.get(itemId) || 0;
    const next = Math.max(0, Math.min(20, prev + qty));
    if (next <= 0) this.cartItems.delete(itemId);
    else this.cartItems.set(itemId, next);
    if (qty > 0 && this.carrierMode === 'none') {
      this.carrierMode = 'basket';
    }
    this._syncCartVisual();
    this._playTone(qty > 0 ? [587.33, 783.99] : [440, 330], 0.07, 'sine', 0.07);
    this.onStateChange();
    return true;
  }

  clearCart() {
    this.cartItems.clear();
    this._syncCartVisual();
    this.onStateChange();
  }

  getCartSummary() {
    const lines = [];
    let totalQty = 0;
    let totalCoins = 0;
    for (const [id, qty] of this.cartItems.entries()) {
      const it = SNACK_ITEM_MAP.get(id);
      if (!it || qty <= 0) continue;
      lines.push({ item: it, qty, subtotal: it.price * qty });
      totalQty += qty;
      totalCoins += it.price * qty;
    }
    return { lines, totalQty, totalCoins };
  }

  getOwnedTotalCount() {
    return Object.values(this.persisted.owned).reduce((s, n) => s + (Number(n) || 0), 0);
  }

  buyItemNow(itemId, bagType = 'store_bag') {
    const it = SNACK_ITEM_MAP.get(itemId);
    if (!it) return { ok: false, reason: 'not_found' };
    const bal = this.getCoins();
    if (bal < it.price) {
      this._playTone([280, 220], 0.12, 'sawtooth', 0.05);
      return { ok: false, reason: 'insufficient_coins', need: it.price, balance: bal };
    }
    if (!this.spendCoins(it.price)) return { ok: false, reason: 'spend_failed' };
    this.persisted.owned[it.id] = (this.persisted.owned[it.id] || 0) + 1;
    this.persisted.bagType = bagType === 'own_bag' ? 'own_bag' : 'store_bag';
    this.persisted.totalSpent += it.price;
    this.persisted.orders += 1;
    this._saveState();
    this._syncBagVisual();
    if (this.persisted.bagType === 'store_bag') this.clerkHandoverTimer = 2.4;
    else this.bagPullTimer = 1.6;
    this._playTone([659.25, 880, 1174.66], 0.10, 'triangle', 0.09);
    const bagTxt = this.persisted.bagType === 'store_bag' ? '店员装进了「零食有鸣」大黄袋交给你' : '已从身上掏出随身环保袋装好';
    this.onToast(`🛍️ 支付 ${it.price} 金币买下「${it.name}」，${bagTxt}！`, 3400);
    this.onStateChange();
    return { ok: true, spent: it.price, balance: this.getCoins(), bagType: this.persisted.bagType };
  }

  checkoutCart(bagType = 'store_bag') {
    const summary = this.getCartSummary();
    if (summary.totalQty <= 0) return { ok: false, reason: 'empty_cart' };
    const bal = this.getCoins();
    if (bal < summary.totalCoins) {
      this._playTone([280, 220], 0.12, 'sawtooth', 0.05);
      return { ok: false, reason: 'insufficient_coins', need: summary.totalCoins, balance: bal };
    }
    if (!this.spendCoins(summary.totalCoins)) return { ok: false, reason: 'spend_failed' };

    for (const line of summary.lines) {
      this.persisted.owned[line.item.id] = (this.persisted.owned[line.item.id] || 0) + line.qty;
    }
    const finalBag = bagType === 'own_bag' ? 'own_bag' : 'store_bag';
    this.persisted.bagType = finalBag;
    this.persisted.totalSpent += summary.totalCoins;
    this.persisted.orders += 1;
    this._saveState();

    this.cartItems.clear();
    this.carrierMode = 'none';
    this._syncCartVisual();
    this._syncBagVisual();

    if (finalBag === 'store_bag') this.clerkHandoverTimer = 2.6;
    else this.bagPullTimer = 1.8;

    this._playTone([1046.5, 1046.5, 1318.5, 1567.98], 0.09, 'triangle', 0.09);
    const bagMsg = finalBag === 'store_bag'
      ? '服务员已把零食装进「零食有鸣」大黄袋递到你手里！'
      : '你从身上掏出随身环保袋，把零食统统装进去啦！';
    this.onToast(`🧾 结账成功！共 ${summary.totalQty} 件花费 ${summary.totalCoins} 金币，${bagMsg}`, 4200);
    this.onStateChange();
    return { ok: true, spent: summary.totalCoins, totalQty: summary.totalQty, balance: this.getCoins(), bagType: finalBag };
  }

  eatOwnedSnack(itemId) {
    const it = SNACK_ITEM_MAP.get(itemId);
    const cur = this.persisted.owned[itemId] || 0;
    if (!it || cur <= 0) return false;
    if (cur <= 1) delete this.persisted.owned[itemId];
    else this.persisted.owned[itemId] = cur - 1;
    if (this.getOwnedTotalCount() === 0) this.persisted.bagType = 'none';
    this._saveState();
    this._syncBagVisual();
    this._playTone([523.25, 659.25, 783.99], 0.08, 'sine', 0.08);
    this.onToast(`😋 ${it.tasteLine}`, 3200);
    this.onStateChange();
    return true;
  }

  /* ============================================================================
     四、精细室内防穿模碰撞（全通道净宽 >= 2.3m）& 位置感知
     ============================================================================ */
  isInsideStore(x, z) {
    const B = SNACK_SHOP_BOUNDS;
    return x >= B.minX + 0.1 && x <= B.maxX - 0.1 && z >= B.minZ + 0.1 && z <= B.maxZ - 0.1;
  }

  isBlocked(x, z) {
    const B = SNACK_SHOP_BOUNDS;
    const pad = 0.44;
    if (x < B.minX - 1.4 || x > B.maxX + 1.4 || z < B.minZ - 1.4 || z > B.maxZ + 1.4) return false;

    const hitBox = (minX, maxX, minZ, maxZ, p = pad) => (
      x > minX - p && x < maxX + p && z > minZ - p && z < maxZ + p
    );

    // 三面实体外墙
    if (hitBox(B.minX - 0.25, B.maxX + 0.25, B.minZ - 0.28, B.minZ + 0.28, pad)) return true;
    if (hitBox(B.minX - 0.25, B.maxX + 0.25, B.maxZ - 0.28, B.maxZ + 0.28, pad)) return true;
    if (hitBox(B.maxX - 0.28, B.maxX + 0.28, B.minZ - 0.25, B.maxZ + 0.25, pad)) return true;

    // 西立面左右落地大橱窗（中央留 4.2m 宽自动双开门洞 z=-50.1..-45.9）
    if (hitBox(B.minX - 0.25, B.minX + 0.25, B.minZ - 0.2, B.doorZ - B.doorHalfW, pad)) return true;
    if (hitBox(B.minX - 0.25, B.minX + 0.25, B.doorZ + B.doorHalfW, B.maxZ + 0.2, pad)) return true;

    // 自动滑门未完全打开前禁止穿越
    if (this.door.amt < 0.62) {
      if (hitBox(B.minX - 0.22, B.minX + 0.22, B.doorZ - B.doorHalfW, B.doorZ + B.doorHalfW, 0.36)) return true;
    }

    // 三面靠墙白板高货架与南墙 15m 冰饮大冷柜
    if (hitBox(202.9, 218.2, -64.95, -63.95, 0.32)) return true; // 北墙玩具+辣味架
    if (hitBox(217.9, 218.95, -63.6, -32.0, 0.32)) return true;  // 东墙薯片+速食架
    if (hitBox(202.1, 217.9, -32.05, -31.05, 0.32)) return true; // 南墙 15m 冰饮大冷柜

    // 收银台 & 收银口香糖专架
    if (hitBox(197.9, 201.7, -60.2, -58.1, 0.34)) return true;   // 双通道收银台+店员区
    if (hitBox(198.7, 201.5, -55.2, -54.4, 0.32)) return true;   // 口香糖阶梯专架

    // 前排 4 座双面中岛白板货架（x=203.8..208.6）
    for (const cz of [-59.2, -53.2, -42.8, -36.8]) {
      if (hitBox(203.75, 208.65, cz - 0.54, cz + 0.54, 0.34)) return true;
    }
    // 后排 4 座双面中岛白板货架（x=211.2..215.6）
    for (const cz of [-59.2, -53.2, -42.8, -36.8]) {
      if (hitBox(211.15, 215.65, cz - 0.54, cz + 0.54, 0.34)) return true;
    }
    // 中轴 2 座散称透明亚克力称重岛（齐平前后两排中岛，完整让出 x=208.6..211.1 南北穿行主通道！）
    if (hitBox(203.65, 208.60, -48.68, -47.32, 0.34)) return true;
    if (hitBox(211.05, 215.40, -48.68, -47.32, 0.34)) return true;

    return false;
  }

  getNearbyContext(walkPos) {
    const x = walkPos.x;
    const z = walkPos.z;
    const inside = this.isInsideStore(x, z);

    const nearWestWait = Math.hypot(x - 166.5, z - (-48.0)) < 5.5;
    const nearEastWait = Math.hypot(x - 190.5, z - (-48.0)) < 4.2 && !inside;
    const onCrosswalk = x >= 167.2 && x <= 189.2 && z >= -54.5 && z <= -41.5;

    const distDoor = Math.hypot(x - SNACK_SHOP_BOUNDS.doorX, z - SNACK_SHOP_BOUNDS.doorZ);
    const nearDoor = distDoor < 3.9;

    let nearCartBay = false;
    let nearCheckout = false;
    let nearZone = null;
    if (inside) {
      nearCartBay = Math.hypot(x - 199.4, z - (-39.6)) < 3.4;
      nearCheckout = Math.hypot(x - 199.8, z - (-56.8)) < 3.2;
      let bestD = 999;
      for (const zn of SNACK_ZONES) {
        const d = Math.hypot(x - zn.x, z - zn.z);
        if (d < zn.radius && d < bestD) {
          bestD = d;
          nearZone = zn;
        }
      }
    }

    return {
      inside,
      nearDoor,
      distDoor,
      nearCartBay,
      nearCheckout,
      nearZone,
      nearCrosswalkWait: nearWestWait || nearEastWait,
      onCrosswalk,
      traffic: { ...this.traffic },
    };
  }

  /* ============================================================================
     五、每帧驱动：红绿灯、倒计时、学苑路车流礼让、滑门动画、双店员挥手与递袋
     ============================================================================ */
  update(dt, simDt, walkOn, walkPos, roadCars, isNight = false) {
    const tr = this.traffic;
    tr.time = (tr.time + dt) % tr.cycle;
    tr.flashTimer += dt;

    if (tr.time < 12.0) {
      tr.phase = 'veh_green';
      tr.vehColor = 'green';
      tr.pedColor = 'red';
      tr.remainSec = Math.ceil(12.0 - tr.time);
    } else if (tr.time < 14.5) {
      tr.phase = 'veh_yellow';
      tr.vehColor = 'yellow';
      tr.pedColor = 'red';
      tr.remainSec = Math.ceil(14.5 - tr.time);
    } else if (tr.time < 25.5) {
      tr.phase = 'ped_green';
      tr.vehColor = 'red';
      tr.pedColor = 'green';
      tr.remainSec = Math.ceil(25.5 - tr.time);
      tr.pedRequested = false;
    } else {
      tr.phase = 'ped_flash';
      tr.vehColor = 'red';
      tr.pedColor = Math.floor(tr.flashTimer * 4) % 2 === 0 ? 'green' : 'off';
      tr.remainSec = Math.ceil(28.0 - tr.time);
    }

    const boost = isNight ? 2.4 : 1.75;
    this.sigMats.vehRed.emissiveIntensity = tr.vehColor === 'red' ? boost : 0.04;
    this.sigMats.vehYellow.emissiveIntensity = tr.vehColor === 'yellow' ? boost : 0.04;
    this.sigMats.vehGreen.emissiveIntensity = tr.vehColor === 'green' ? boost : 0.04;
    this.sigMats.pedRed.emissiveIntensity = tr.pedColor === 'red' ? boost : 0.04;
    this.sigMats.pedGreen.emissiveIntensity = tr.pedColor === 'green' ? boost : 0.04;

    const sec = Math.max(0, Math.min(99, tr.remainSec));
    const dTens = Math.floor(sec / 10);
    const dOnes = sec % 10;
    const digitOnMat = tr.vehColor === 'red' ? this.sigMats.pedGreen : this.sigMats.vehRed;
    for (const disp of this.countdownDisplays) {
      set7SegValue(disp.tens, dTens, dTens > 0 ? digitOnMat : this.sigMats.off, this.sigMats.off);
      set7SegValue(disp.ones, dOnes, digitOnMat, this.sigMats.off);
    }

    this.sigMats.camLed.emissiveIntensity = 0.6 + 0.8 * Math.abs(Math.sin(tr.flashTimer * 2.6));
    if (this.fasciaMat) this.fasciaMat.emissiveIntensity = isNight ? 0.85 : 0.34;
    if (this.renderMuralMat) this.renderMuralMat.emissiveIntensity = isNight ? 0.58 : 0.24;
    if (this.zoneSignMat) this.zoneSignMat.emissiveIntensity = isNight ? 0.65 : 0.32;

    // 2) 学苑路车辆物理
    const stepDt = Math.max(0, simDt);
    const pedOnRoad = walkOn && walkPos.x >= 166.2 && walkPos.x <= 189.8 && walkPos.z >= -55.8 && walkPos.z <= -40.2;
    const redOrYellow = tr.vehColor === 'red' || tr.vehColor === 'yellow';
    let stoppedCount = 0;

    for (let i = 0; i < roadCars.length; i++) {
      const c = roadCars[i];
      if (typeof c.curSpeed !== 'number') c.curSpeed = c.speed;

      let mustStop = false;
      if (redOrYellow) {
        if (c.dir > 0 && c.z >= -76.0 && c.z <= -58.6) mustStop = true;
        if (c.dir < 0 && c.z <= -20.0 && c.z >= -37.4) mustStop = true;
      }
      if (pedOnRoad) {
        if (c.dir > 0 && c.z >= -76.0 && c.z <= -57.5) mustStop = true;
        if (c.dir < 0 && c.z <= -20.0 && c.z >= -38.5) mustStop = true;
      }
      if (walkOn && Math.abs(walkPos.x - c.lane) < 3.6) {
        const ahead = (walkPos.z - c.z) * c.dir;
        if (ahead > 1.2 && ahead < 13.0) mustStop = true;
      }
      for (let j = 0; j < roadCars.length; j++) {
        if (i === j) continue;
        const o = roadCars[j];
        if (o.dir !== c.dir || Math.abs(o.lane - c.lane) > 1.5) continue;
        const gap = (o.z - c.z) * c.dir;
        if (gap > 0 && gap < 7.6) {
          mustStop = true;
          break;
        }
      }

      const targetSpeed = mustStop ? 0 : c.speed;
      const accel = mustStop ? 26.0 : 12.0;
      if (c.curSpeed > targetSpeed) c.curSpeed = Math.max(targetSpeed, c.curSpeed - accel * dt);
      else c.curSpeed = Math.min(targetSpeed, c.curSpeed + accel * dt);

      if (c.curSpeed < 0.35) stoppedCount++;

      if (stepDt > 0 && c.curSpeed > 0.01) {
        c.z += c.dir * c.curSpeed * stepDt;
        if (c.z > 270) c.z = -250;
        if (c.z < -250) c.z = 270;
      }
      c.mesh.position.set(c.lane, 0.52, c.z);
      c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
    }
    tr.stoppedCarsCount = stoppedCount;

    // 3) 4.2m 宽双开玻璃门平滑滑动动画
    const targetDoor = this.door.open ? 1 : 0;
    this.door.amt += (targetDoor - this.door.amt) * Math.min(1, dt * 6.5);
    if (Math.abs(targetDoor - this.door.amt) < 0.004) this.door.amt = targetDoor;
    const slide = this.door.amt * 1.92;
    if (this.door.leftMesh) this.door.leftMesh.position.z = SNACK_SHOP_BOUNDS.doorZ - 1.04 - slide;
    if (this.door.rightMesh) this.door.rightMesh.position.z = SNACK_SHOP_BOUNDS.doorZ + 1.04 + slide;

    // 4) 双收银员挥手迎宾 + 递大黄袋动画
    this.clerkTime += dt;
    if (this.clerk && this.clerkAnchor) {
      const distClerk = walkOn ? Math.hypot(walkPos.x - this.clerkAnchor.x, walkPos.z - this.clerkAnchor.z) : 99;
      const waveAmt = distClerk < 7.5 ? 0.92 : 0.0;
      poseGuide(this.clerk, this.clerkTime, this.clerkHandoverTimer > 0 ? 0.55 : waveAmt, this.clerkProfile);
      if (distClerk < 8.0 && walkOn) {
        const wantYaw = Math.atan2(walkPos.x - this.clerkAnchor.x, walkPos.z - this.clerkAnchor.z);
        this.clerk.model.rotation.y += (wantYaw - this.clerk.model.rotation.y) * Math.min(1, dt * 6);
      } else {
        this.clerk.model.rotation.y += (0 - this.clerk.model.rotation.y) * Math.min(1, dt * 4);
      }
    }
    if (this.helperClerk && this.clerkAnchor) {
      const distH = walkOn ? Math.hypot(walkPos.x - (this.clerkAnchor.x + 1.27), walkPos.z - this.clerkAnchor.z) : 99;
      poseGuide(this.helperClerk, this.clerkTime + 1.2, distH < 8.0 ? 0.65 : 0.0, this.helperProfile);
    }

    if (this.clerkHandoverTimer > 0) {
      this.clerkHandoverTimer = Math.max(0, this.clerkHandoverTimer - dt);
      if (this.clerkHandBag) {
        this.clerkHandBag.visible = this.clerkHandoverTimer > 0.1;
        const p = 1 - this.clerkHandoverTimer / 2.6;
        this.clerkHandBag.position.z = (this.checkoutAnchorZ || -58.6) + 0.24 + Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5) * 0.72;
        this.clerkHandBag.position.y = SNACK_SHOP_BOUNDS.floorY + 1.05 + Math.sin(p * Math.PI) * 0.16;
      }
    } else if (this.clerkHandBag && this.clerkHandBag.visible) {
      this.clerkHandBag.visible = false;
    }

    if (this.bagPullTimer > 0) {
      this.bagPullTimer = Math.max(0, this.bagPullTimer - dt);
      if (this.playerOwnBag && this.playerOwnBag.visible) {
        const p = 1 - this.bagPullTimer / 1.8;
        const s = 0.25 + 0.75 * Math.min(1, p * 2.2);
        this.playerOwnBag.scale.setScalar(s);
      }
    } else if (this.playerOwnBag) {
      this.playerOwnBag.scale.setScalar(1);
    }
  }

  getDebugSnapshot() {
    const cart = this.getCartSummary();
    return {
      doorOpen: this.door.open,
      doorAmt: Number(this.door.amt.toFixed(3)),
      carrierMode: this.carrierMode,
      cartQty: cart.totalQty,
      cartCoins: cart.totalCoins,
      welcomeClaimed: this.persisted.welcomeClaimed,
      bagType: this.persisted.bagType,
      ownedTotal: this.getOwnedTotalCount(),
      owned: { ...this.persisted.owned },
      totalSpent: this.persisted.totalSpent,
      orders: this.persisted.orders,
      displaySnackCount: this.totalDisplaySnackCount,
      zoneCount: SNACK_ZONES.length,
      itemCount: SNACK_ITEMS.length,
      storeBounds: { ...SNACK_SHOP_BOUNDS },
      traffic: { ...this.traffic },
      playerCartVisible: Boolean(this.playerCartGroup && this.playerCartGroup.visible),
      playerBasketVisible: Boolean(this.playerBasketGroup && this.playerBasketGroup.visible),
      playerStoreBagVisible: Boolean(this.playerStoreBag && this.playerStoreBag.visible),
      playerOwnBagVisible: Boolean(this.playerOwnBag && this.playerOwnBag.visible),
    };
  }
}
