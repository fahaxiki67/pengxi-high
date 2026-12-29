// 蓬溪中学正门街对面 · 学苑路智能红绿灯/电子眼过街系统 + 「零食有鸣」3D 旗舰店完整购物引擎
// 1:1 复刻 Pascal 建筑尺寸（16m×12m×4.2m），460+ 挂墙/满架零食采用 3 个共享 InstancedMesh（0 纹理开销），
// 全店仅 1 张共享 CanvasTexture 门头大招牌，严守手机微信端 < 90 纹理红线。
import * as THREE from 'three';
import { makePerson, poseGuide } from './people.js?v=30';
import {
  SNACK_SHOP_BOUNDS,
  SNACK_SHOP_STORAGE_KEY,
  SNACK_ZONES,
  SNACK_ITEMS,
  SNACK_ITEM_MAP,
  WELCOME_BONUS_COINS,
} from './snack-shop-data.js?v=30';

const GROUND_Y = 0.55;
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _col = new THREE.Color();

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

function makeFasciaTexture() {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 192;
  const ctx = c.getContext('2d');
  // 品牌明黄底色 + 上下热烈红边条（贴合 16.4m × 1.48m 门头比例，文字零拉扁！）
  ctx.fillStyle = '#FFD200';
  ctx.fillRect(0, 0, 1536, 192);
  ctx.fillStyle = '#E52820';
  ctx.fillRect(0, 0, 1536, 14);
  ctx.fillRect(0, 178, 1536, 14);

  // 左侧品牌正圆红徽标（按 1.38x 水平预补偿，贴上 11:1 灯箱正好成正圆！）
  ctx.save();
  ctx.translate(158, 96);
  ctx.scale(0.72, 1.0);
  ctx.fillStyle = '#E52820';
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#FFFDF5';
  ctx.stroke();
  ctx.fillStyle = '#FFD200';
  ctx.font = '900 56px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('鸣', 0, 3);
  ctx.restore();

  // 中央醒目主标「零食有鸣」+ 副标（同样做比例补偿，字形端庄挺拔）
  ctx.save();
  ctx.translate(768, 86);
  ctx.scale(0.78, 1.0);
  ctx.font = '900 94px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#FFFDF5';
  ctx.strokeText('零 食 有 鸣', 0, -6);
  ctx.fillStyle = '#E52820';
  ctx.fillText('零 食 有 鸣', 0, -6);
  ctx.fillStyle = '#2B221C';
  ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('蓬溪中学正门旗舰店  ·  跑酷金币全场通用', 0, 60);
  ctx.restore();

  // 右侧特惠红标
  ctx.save();
  ctx.translate(1366, 96);
  ctx.scale(0.74, 1.0);
  ctx.fillStyle = '#E52820';
  ctx.beginPath();
  ctx.roundRect(-115, -54, 230, 108, 20);
  ctx.fill();
  ctx.fillStyle = '#FFD200';
  ctx.font = '900 40px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('逛吃必来', 0, -14);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('开门迎客', 0, 26);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function build7SegDigit(parent, x, y, z, scale, matPool) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const segSpecs = [
    [0, 0.36, 0.30, 0.06],   // a top
    [0.16, 0.18, 0.06, 0.30], // b upper-right
    [0.16, -0.18, 0.06, 0.30], // c lower-right
    [0, -0.36, 0.30, 0.06],   // d bottom
    [-0.16, -0.18, 0.06, 0.30], // e lower-left
    [-0.16, 0.18, 0.06, 0.30], // f upper-left
    [0, 0, 0.30, 0.06],        // g middle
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
    // ctx: { campus, walkAvatar, isMuted, getCoins, spendCoins, addCoins, onStateChange, onToast }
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

    // 交通红绿灯状态机（28 秒循环：车绿 12s -> 车黄 2.5s -> 行人绿 11s -> 行人绿闪 2.5s）
    this.traffic = {
      cycle: 28.0,
      time: 16.0, // 开场处于行人绿灯方便近看礼让停车效果
      phase: 'ped_green',
      vehColor: 'red',
      pedColor: 'green',
      remainSec: 10,
      pedRequested: false,
      flashTimer: 0,
      stoppedCarsCount: 0,
    };

    // 门、购物车、篮子、袋子与店内商品持久化状态
    this.door = {
      open: false,
      amt: 0, // 0 闭合 .. 1 完全滑开
      leftMesh: null,
      rightMesh: null,
    };
    this.carrierMode = 'none'; // 'none' | 'cart' | 'basket'
    this.cartItems = new Map(); // itemId -> count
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
      bagType: 'none', // 'none' | 'store_bag' | 'own_bag'
      owned: {},       // itemId -> count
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
    // 双向机动车停止线（南行车道 x=167.5..177.4 @ z=-56.2；北行车道 x=178.6..188.5 @ z=-39.8）
    addBox(tg, 172.4, 0.615, -56.2, 10.2, 0.025, 0.42, whitePaintMat, { cast: false });
    addBox(tg, 183.6, 0.615, -39.8, 10.2, 0.025, 0.42, whitePaintMat, { cast: false });
    // 双黄实线分隔（斑马线南北两端）
    for (const segZ of [-66, -30]) {
      addBox(tg, 177.72, 0.615, segZ, 0.16, 0.02, 16, yellowLineMat, { cast: false });
      addBox(tg, 178.28, 0.615, segZ, 0.16, 0.02, 16, yellowLineMat, { cast: false });
    }

    // 2) 东侧人行道至零食有鸣前坪无缝铺装与缘石无障碍坡道 + 黄色盲道条
    addBox(tg, 195.8, GROUND_Y + 0.02, -48.0, 2.8, 0.08, 22.0, sidewalkMat, { cast: false });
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

    // 辅助函数：建带悬臂交通灯 + 电子眼摄像头 + 行人过街灯 + 3D 倒计时的立杆
    const buildSignalGantry = (px, pz, armDirX, vehFaceDirZ, pedFaceDirX) => {
      const g = new THREE.Group();
      g.position.set(px, GROUND_Y, pz);
      tg.add(g);

      // 混凝土底座 + 镀锌主立杆
      addCyl(g, 0, 0.22, 0, 0.34, 0.38, 0.44, makeMat(0xB8B4AA), { seg: 10 });
      addCyl(g, 0, 3.35, 0, 0.14, 0.18, 6.4, poleMat, { seg: 12, cast: true });

      // 顶部横向悬臂（伸出至对应车道正上方）
      const armLen = 9.2;
      addCyl(g, armDirX * (armLen * 0.5), 6.15, 0, 0.095, 0.12, armLen, poleMat, { rz: Math.PI / 2, seg: 10, cast: true });
      // 斜撑加劲杆
      addBox(g, armDirX * 0.85, 5.55, 0, 1.5, 0.08, 0.08, poleMat, { rz: armDirX * 0.62 });

      // 悬臂上 3 盏车行红绿灯箱（朝向来车方向 vehFaceDirZ）
      const sigX = armDirX * 5.8;
      const boxZ = vehFaceDirZ * 0.22;
      addBox(g, sigX, 6.12, boxZ, 1.68, 0.62, 0.36, darkHousingMat, { cast: true });
      // 左侧红、中黄、右绿
      const lensSpecs = [
        { ox: -0.50, mat: this.sigMats.vehRed },
        { ox: 0.0, mat: this.sigMats.vehYellow },
        { ox: 0.50, mat: this.sigMats.vehGreen },
      ];
      lensSpecs.forEach(({ ox, mat }) => {
        const lens = addCyl(g, sigX + ox, 6.12, boxZ + vehFaceDirZ * 0.19, 0.18, 0.18, 0.05, mat, { rx: Math.PI / 2, seg: 14 });
        lens.castShadow = false;
        // 遮阳罩
        addBox(g, sigX + ox, 6.32, boxZ + vehFaceDirZ * 0.28, 0.38, 0.05, 0.22, darkHousingMat);
      });

      // 悬臂交通违章/监控电子眼摄像头 + 补光灯（2 套双摄模块）
      for (const camOff of [2.9, 7.6]) {
        const cx = armDirX * camOff;
        // 悬挂支架
        addCyl(g, cx, 5.88, 0, 0.035, 0.035, 0.52, poleMat, { seg: 8 });
        // 白色防水摄像机机身（朝来车方向俯角监控）
        const camGroup = new THREE.Group();
        camGroup.position.set(cx, 5.62, vehFaceDirZ * 0.10);
        camGroup.rotation.x = vehFaceDirZ > 0 ? 0.22 : -0.22;
        addBox(camGroup, 0, 0, 0, 0.24, 0.20, 0.52, camWhiteMat, { cast: true });
        addBox(camGroup, 0, 0.11, vehFaceDirZ * 0.06, 0.27, 0.04, 0.62, camWhiteMat); // 遮雨檐
        addCyl(camGroup, 0, -0.01, vehFaceDirZ * 0.28, 0.075, 0.085, 0.08, camLensMat, { rx: Math.PI / 2, seg: 12 });
        // 旁侧 LED 爆闪补光灯箱 + 红色工作指示灯
        addBox(camGroup, armDirX * 0.26, 0, vehFaceDirZ * 0.02, 0.22, 0.22, 0.16, darkHousingMat);
        addBox(camGroup, armDirX * 0.26, 0, vehFaceDirZ * 0.11, 0.16, 0.16, 0.02, makeMat(0xEEF5FF, { emissive: 0xD8EAFF, emissiveIntensity: 0.45 }));
        addBox(camGroup, -armDirX * 0.08, -0.06, vehFaceDirZ * 0.27, 0.03, 0.03, 0.02, this.sigMats.camLed);
        g.add(camGroup);
      }

      // 主杆中段：行人红绿灯箱 + 3D 两位倒计时牌（朝斑马线对面行人方向 pedFaceDirX）
      const pedHead = new THREE.Group();
      pedHead.position.set(pedFaceDirX * 0.24, 2.95, 0);
      pedHead.rotation.y = pedFaceDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(pedHead);

      addBox(pedHead, 0, 0, 0, 0.54, 1.38, 0.26, darkHousingMat, { cast: true, tag: 'crosswalk_btn' });
      // 上方倒计时屏底板
      addBox(pedHead, 0, 0.42, 0.135, 0.44, 0.36, 0.02, makeMat(0x101318));
      const tens = build7SegDigit(pedHead, -0.10, 0.42, 0.15, 0.38, this.sigMats);
      const ones = build7SegDigit(pedHead, 0.10, 0.42, 0.15, 0.38, this.sigMats);
      this.countdownDisplays.push({ tens, ones });

      // 中间行人红灯 + 下方行人绿灯
      addCyl(pedHead, 0, 0.0, 0.14, 0.15, 0.15, 0.04, this.sigMats.pedRed, { rx: Math.PI / 2, seg: 14, tag: 'crosswalk_btn' });
      addCyl(pedHead, 0, -0.42, 0.14, 0.15, 0.15, 0.04, this.sigMats.pedGreen, { rx: Math.PI / 2, seg: 14, tag: 'crosswalk_btn' });

      // 柱底 1.25m 处行人过街按键盒（可直接点击触发变灯）
      const btnBox = addBox(g, pedFaceDirX * 0.20, 1.26, 0, 0.14, 0.28, 0.18, makeMat(0xF0C228), { tag: 'crosswalk_btn' });
      const btnDot = addCyl(g, pedFaceDirX * 0.28, 1.26, 0, 0.045, 0.045, 0.04, this.sigMats.btnGlow, { rz: Math.PI / 2, seg: 12, tag: 'crosswalk_btn' });
      this.pickables.push(btnBox, btnDot);
    };

    // 西北侧主杆（管南行来车 dir=+1 -> 灯朝 -Z；行人灯朝 +X 给路东看）
    buildSignalGantry(166.2, -55.2, +1, -1, +1);
    // 东南侧主杆（管北行来车 dir=-1 -> 灯朝 +Z；行人灯朝 -X 给校门看）
    buildSignalGantry(190.4, -40.8, -1, +1, -1);

    // 另在西南角与东北角补 2 根矮杆辅助行人过街灯（过街四面都看得清！）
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
      tr.time = 10.8; // 1.2s 后切黄灯，再 2.5s 切行人绿灯
      tr.pedRequested = true;
      this._playTone([660, 880], 0.08, 'sine', 0.07);
      this.onToast('🚦 已按下过街请求按钮！马上变红灯拦停来车，请稍候 3 秒…', 2800);
      return true;
    }
    this.onToast('🚦 信号灯正在切换中，车流即将刹停礼让！', 2200);
    return false;
  }

  /* ============================================================================
     二、「零食有鸣」3D 旗舰店（1:1 对齐 Pascal 16m×12m×4.2m 空间方案）
     ============================================================================ */
  _buildSnackStore() {
    const B = SNACK_SHOP_BOUNDS;
    const sg = new THREE.Group();
    sg.name = 'lingshiYoumingStore';
    this.root.add(sg);
    this.storeGroup = sg;

    const yellowBrandMat = makeMat(0xFFD200, { roughness: 0.42, metalness: 0.08 });
    const redBrandMat = makeMat(0xE52820, { roughness: 0.40, metalness: 0.10 });
    const wallCreamMat = makeMat(0xFFF8E7, { roughness: 0.85 });
    const tileFloorMat = makeMat(0xF5F1E6, { roughness: 0.62, metalness: 0.04 });
    const ceilingMat = makeMat(0xFAF8F2, { roughness: 0.88 });
    const frameDarkMat = makeMat(0x262A32, { roughness: 0.36, metalness: 0.52 });
    const glassMat = makeMat(0xCBE7F2, { roughness: 0.12, metalness: 0.18, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
    const ledLightMat = makeMat(0xFFFDF2, { emissive: 0xFFF2C6, emissiveIntensity: 1.15, roughness: 0.2 });
    const rackMetalMat = makeMat(0xD8DCE0, { roughness: 0.38, metalness: 0.55 });
    const rackBackMat = makeMat(0xF7F3E6, { roughness: 0.78 });
    const coolerBlueMat = makeMat(0xDDF4FF, { emissive: 0x7ED4FF, emissiveIntensity: 0.45, roughness: 0.22 });

    const y0 = B.floorY;
    const W = B.maxX - B.minX; // 12m deep
    const D = B.maxZ - B.minZ; // 16m wide along street
    const H = B.wallH;         // 4.2m

    // 1) 地坪瓷砖 + 门前红黄迎宾脚垫
    addBox(sg, B.centerX, y0 - 0.04, B.centerZ, W + 0.4, 0.12, D + 0.4, tileFloorMat, { cast: false });
    addBox(sg, B.doorX - 0.65, y0 + 0.015, B.doorZ, 1.35, 0.03, 3.2, redBrandMat, { cast: false });
    addBox(sg, B.doorX - 0.65, y0 + 0.022, B.doorZ, 1.05, 0.02, 2.7, yellowBrandMat, { cast: false });

    // 2) 三面实体外墙（外明黄 + 内暖白双层薄贴面，彻底杜绝单面透穿）
    // 北墙 z = -56
    addBox(sg, B.centerX, y0 + H / 2, B.minZ - 0.08, W + 0.36, H, 0.18, yellowBrandMat, { cast: true });
    addBox(sg, B.centerX, y0 + H / 2, B.minZ + 0.06, W - 0.12, H, 0.12, wallCreamMat);
    // 南墙 z = -40
    addBox(sg, B.centerX, y0 + H / 2, B.maxZ + 0.08, W + 0.36, H, 0.18, yellowBrandMat, { cast: true });
    addBox(sg, B.centerX, y0 + H / 2, B.maxZ - 0.06, W - 0.12, H, 0.12, wallCreamMat);
    // 东背墙 x = 209
    addBox(sg, B.maxX + 0.08, y0 + H / 2, B.centerZ, 0.18, H, D + 0.36, yellowBrandMat, { cast: true });
    addBox(sg, B.maxX - 0.06, y0 + H / 2, B.centerZ, 0.12, H, D - 0.12, wallCreamMat);

    // 3) 西立面门面（朝学苑路与蓬溪中学正门！左右超大落地橱窗 + 中央 3.3m 双开自动滑门）
    // 窗台矮裙墙 & 顶部过梁 & 立柱
    addBox(sg, B.doorX, y0 + 0.16, -53.0, 0.24, 0.32, 6.2, yellowBrandMat);
    addBox(sg, B.doorX, y0 + 0.16, -43.0, 0.24, 0.32, 6.2, yellowBrandMat);
    addBox(sg, B.doorX, y0 + 3.55, B.centerZ, 0.28, 1.30, D + 0.24, yellowBrandMat, { cast: true });
    // 四根深灰立面框柱
    for (const pz of [-55.9, -49.75, -46.25, -40.1]) {
      addBox(sg, B.doorX, y0 + 1.65, pz, 0.26, 3.3, 0.24, frameDarkMat, { cast: true });
    }
    // 左右大橱窗透明玻璃（从校门和斑马线一眼就能看清满屋彩色零食！）
    for (const [wz, ww] of [[-52.85, 5.95], [-43.15, 5.95]]) {
      addBox(sg, B.doorX, y0 + 1.65, wz, 0.06, 2.75, ww, glassMat, { cast: false });
      addBox(sg, B.doorX, y0 + 2.98, wz, 0.12, 0.08, ww, frameDarkMat);
      addBox(sg, B.doorX, y0 + 0.34, wz, 0.12, 0.08, ww, frameDarkMat);
      addBox(sg, B.doorX, y0 + 1.65, wz, 0.10, 2.72, 0.08, frameDarkMat); // 中梃
      // 玻璃上醒目品牌红黄腰带
      addBox(sg, B.doorX - 0.04, y0 + 1.18, wz, 0.02, 0.12, ww - 0.1, redBrandMat, { cast: false });
    }

    // 4) 中央双开自动滑门（点击或按 E 平滑向两侧滑开）
    // 门头自动感应器横梁
    addBox(sg, B.doorX - 0.05, y0 + 2.96, B.doorZ, 0.32, 0.22, 3.6, frameDarkMat);
    addBox(sg, B.doorX - 0.22, y0 + 2.96, B.doorZ, 0.06, 0.08, 0.42, makeMat(0x18E068, { emissive: 0x10C454, emissiveIntensity: 1.0 }));

    const makeDoorLeaf = (sideSign) => {
      const leaf = new THREE.Group();
      leaf.position.set(B.doorX, y0 + 1.46, B.doorZ + sideSign * 0.84);
      const pane = addBox(leaf, 0, 0, 0, 0.06, 2.82, 1.64, glassMat, { tag: 'store_door' });
      const topBar = addBox(leaf, 0, 1.38, 0, 0.10, 0.10, 1.66, frameDarkMat, { tag: 'store_door' });
      const botBar = addBox(leaf, 0, -1.36, 0, 0.10, 0.14, 1.66, frameDarkMat, { tag: 'store_door' });
      const outerStile = addBox(leaf, 0, 0, sideSign * 0.80, 0.10, 2.82, 0.08, frameDarkMat, { tag: 'store_door' });
      const innerStile = addBox(leaf, 0, 0, -sideSign * 0.80, 0.10, 2.82, 0.08, frameDarkMat, { tag: 'store_door' });
      // 品牌腰线 + 推拉把手
      addBox(leaf, -0.04, -0.24, 0, 0.025, 0.16, 1.54, yellowBrandMat, { tag: 'store_door' });
      addBox(leaf, -0.045, -0.08, 0, 0.025, 0.08, 1.54, redBrandMat, { tag: 'store_door' });
      const handle = addCyl(leaf, -0.08, -0.15, -sideSign * 0.64, 0.024, 0.024, 0.68, makeMat(0xECEFF3, { metalness: 0.8, roughness: 0.2 }), { tag: 'store_door' });
      this.pickables.push(pane, topBar, botBar, outerStile, innerStile, handle);
      sg.add(leaf);
      return leaf;
    };
    this.door.leftMesh = makeDoorLeaf(-1);
    this.door.rightMesh = makeDoorLeaf(+1);

    // 5) 屋顶、挑檐与 1 张高清「零食有鸣」旗舰招牌灯箱（全店唯一新增 CanvasTexture！）
    addBox(sg, B.centerX, y0 + H + 0.12, B.centerZ, W + 0.6, 0.26, D + 0.6, ceilingMat, { cast: true });
    // 门头外挑 1.1m 明黄红大招牌灯箱
    addBox(sg, B.doorX - 0.55, y0 + H + 0.45, B.centerZ, 1.25, 1.54, D + 0.72, yellowBrandMat, { cast: true });
    addBox(sg, B.doorX - 0.55, y0 + H + 1.25, B.centerZ, 1.32, 0.14, D + 0.80, redBrandMat);
    addBox(sg, B.doorX - 0.55, y0 + H - 0.34, B.centerZ, 1.32, 0.12, D + 0.80, redBrandMat);

    const fasciaTex = makeFasciaTexture();
    const fasciaMat = new THREE.MeshStandardMaterial({
      map: fasciaTex,
      roughness: 0.42,
      metalness: 0.05,
      emissive: new THREE.Color(0xFFF3C4),
      emissiveMap: fasciaTex,
      emissiveIntensity: 0.32,
    });
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(D + 0.4, 1.48), fasciaMat);
    signBoard.position.set(B.doorX - 1.19, y0 + H + 0.45, B.centerZ);
    signBoard.rotation.y = -Math.PI / 2;
    signBoard.userData.snackPick = 'store_door';
    sg.add(signBoard);
    this.pickables.push(signBoard);
    this.fasciaMat = fasciaMat;

    // 门头底面暖亮筒灯带 + 室内 4 排高亮 LED 天花灯槽
    addBox(sg, B.doorX - 0.62, y0 + H - 0.37, B.centerZ, 0.22, 0.05, D - 0.8, ledLightMat);
    for (const lx of [199.4, 202.2, 205.0, 207.5]) {
      addBox(sg, lx, y0 + H - 0.06, B.centerZ, 0.36, 0.06, D - 2.2, ledLightMat);
    }

    // 6) 室内 3 面满墙挂钩货架 + 2 排中岛双面货架 + 冰饮冷柜
    // Helper: 货架背板与层板
    const buildWallRack = (x, z, w, d, rotY, tag, isCooler = false) => {
      const g = new THREE.Group();
      g.position.set(x, y0, z);
      g.rotation.y = rotY;
      sg.add(g);
      const bodyMat = isCooler ? makeMat(0x2D3846, { roughness: 0.4 }) : rackBackMat;
      const back = addBox(g, 0, 1.25, -d / 2 + 0.06, w, 2.50, 0.12, bodyMat, { tag });
      const header = addBox(g, 0, 2.62, 0, w + 0.06, 0.28, d + 0.04, isCooler ? makeMat(0x1E88E5) : yellowBrandMat, { tag });
      addBox(g, 0, 2.48, d / 2, w, 0.06, 0.04, redBrandMat);
      addBox(g, 0, 0.14, 0, w, 0.28, d, isCooler ? makeMat(0x263238) : rackMetalMat, { tag });
      if (isCooler) {
        addBox(g, 0, 1.32, -d / 2 + 0.14, w - 0.24, 2.15, 0.04, coolerBlueMat, { tag });
        // 透明冰柜门框
        addBox(g, 0, 1.35, d / 2 + 0.02, w - 0.14, 2.24, 0.04, glassMat, { tag });
      }
      // 4 层层板 / 挂钩横杆
      for (const sy of [0.55, 1.02, 1.48, 1.94]) {
        addBox(g, 0, sy, 0.02, w - 0.08, 0.045, d - 0.08, rackMetalMat, { tag });
        addBox(g, 0, sy - 0.02, d / 2 - 0.02, w - 0.08, 0.04, 0.03, yellowBrandMat); // 价签条
      }
      this.pickables.push(back, header);
    };

    // 北墙辣味挂钩墙（面朝 +Z）
    buildWallRack(205.2, B.minZ + 0.42, 6.6, 0.62, 0, 'shelf:wall_spicy', false);
    // 东背墙超大膨化薯片墙（面朝 -X）
    buildWallRack(B.maxX - 0.42, B.centerZ, 13.4, 0.66, -Math.PI / 2, 'shelf:wall_chips', false);
    // 南墙冰饮冷柜（面朝 -Z）
    buildWallRack(205.0, B.maxZ - 0.44, 6.8, 0.68, Math.PI, 'shelf:cooler_drinks', true);

    // 2 排中岛双面货架（x=202.8，分别在 z=-50.2 与 z=-45.4，四周通道宽 >= 2.0m 绝不卡人！）
    const buildIslandGondola = (cx, cz, lenX, tag) => {
      const g = new THREE.Group();
      g.position.set(cx, y0, cz);
      sg.add(g);
      const core = addBox(g, 0, 0.96, 0, lenX, 1.92, 0.14, rackBackMat, { tag });
      const top = addBox(g, 0, 2.02, 0, lenX + 0.08, 0.20, 0.88, yellowBrandMat, { tag });
      addBox(g, 0, 1.92, 0.45, lenX + 0.04, 0.05, 0.03, redBrandMat);
      addBox(g, 0, 1.92, -0.45, lenX + 0.04, 0.05, 0.03, redBrandMat);
      addBox(g, 0, 0.12, 0, lenX, 0.24, 0.96, rackMetalMat, { tag });
      for (const sy of [0.54, 0.96, 1.38, 1.74]) {
        addBox(g, 0, sy, 0, lenX - 0.06, 0.04, 0.88, rackMetalMat, { tag });
        addBox(g, 0, sy - 0.02, 0.44, lenX - 0.06, 0.035, 0.025, yellowBrandMat);
        addBox(g, 0, sy - 0.02, -0.44, lenX - 0.06, 0.035, 0.025, yellowBrandMat);
      }
      this.pickables.push(core, top);
    };
    buildIslandGondola(202.8, -50.2, 4.2, 'shelf:gondola_biscuit');
    buildIslandGondola(202.8, -45.4, 4.2, 'shelf:gondola_sweet');

    // 7) 460+ 立体彩色零食满墙满架渲染（3 个共享 InstancedMesh，0 新增纹理！）
    this._populateInstancedSnacks(sg, y0);

    // 8) 入口右手边：购物车 & 购物篮停放区（x=198.5, z=-42.2）
    this._buildCartBay(sg, 198.5, y0, -42.2);

    // 9) 入口左手边：收银台 + POS 扫码机 + 黄色购物袋挂架 + 3D 零食有鸣服务员（x=199.3, z=-53.4）
    this._buildCheckoutAndClerk(sg, 199.3, y0, -53.4);
  }

  _populateInstancedSnacks(parent, y0) {
    const pouches = []; // { x, y, z, sx, sy, sz, ry, col }
    const boxes = [];
    const bottles = [];

    const pushRow = (arr, count, fn) => {
      for (let i = 0; i < count; i++) arr.push(fn(i));
    };

    const spicyColors = [0xE53935, 0xFF7043, 0xFFB300, 0x6D4C41, 0xD81B60, 0xF4511E];
    const chipColors = [0xFBC02D, 0x43A047, 0xEF6C00, 0xE64A19, 0x1E88E5, 0xEC407A, 0x8E24AA];
    const biscuitColors = [0x1E88E5, 0x5D4037, 0x00897B, 0xF59E0B, 0xC62828, 0xFFD54F];
    const sweetColors = [0xEC407A, 0x7B1FA2, 0x1565C0, 0x4E342E, 0xFF8F00, 0x26C6DA];
    const drinkColors = [0xF48FB1, 0xFDD835, 0xD32F2F, 0x26A69A, 0x42A5F5, 0x66BB6A];

    // 北墙挂钩辣味零食墙（4 层 × 24 包 = 96 包挂满！）
    [0.72, 1.18, 1.64, 2.10].forEach((ryH, row) => {
      pushRow(pouches, 24, (i) => ({
        x: 202.1 + i * 0.265,
        y: y0 + ryH,
        z: -55.44 + (row % 2) * 0.04,
        sx: 0.19,
        sy: 0.27,
        sz: 0.08,
        ry: 0,
        col: spicyColors[(i + row * 2) % spicyColors.length],
      }));
    });

    // 东背墙大包薯片与膨化墙（4 层 × 38 包 = 152 包挂满摆满！）
    [0.74, 1.20, 1.66, 2.12].forEach((ryH, row) => {
      pushRow(pouches, 38, (i) => ({
        x: 208.38 - (row % 2) * 0.05,
        y: y0 + ryH,
        z: -54.4 + i * 0.345,
        sx: 0.25,
        sy: 0.32,
        sz: 0.12,
        ry: Math.PI / 2,
        col: chipColors[(i + row * 3) % chipColors.length],
      }));
    });

    // 中岛 A 饼干糕点双面架（4 层 × 2 面 × 13 件 = 104 盒/包）
    [0.69, 1.11, 1.53, 1.88].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(boxes, 13, (i) => ({
          x: 200.92 + i * 0.31,
          y: y0 + ryH,
          z: -50.2 + side * 0.26,
          sx: 0.22,
          sy: 0.24,
          sz: 0.14,
          ry: 0,
          col: biscuitColors[(i + row + (side > 0 ? 2 : 0)) % biscuitColors.length],
        }));
      }
    });

    // 中岛 B 糖果果冻巧克力双面架（4 层 × 2 面 × 13 件 = 104 包/盒）
    [0.68, 1.10, 1.52, 1.86].forEach((ryH, row) => {
      for (const side of [-1, 1]) {
        pushRow(pouches, 13, (i) => ({
          x: 200.92 + i * 0.31,
          y: y0 + ryH,
          z: -45.4 + side * 0.26,
          sx: 0.21,
          sy: 0.25,
          sz: 0.10,
          ry: 0,
          col: sweetColors[(i * 2 + row + (side > 0 ? 1 : 0)) % sweetColors.length],
        }));
      }
    });

    // 南墙冰饮冷柜（4 层 × 24 瓶 = 96 瓶彩色气泡水/柠檬茶/红罐牛奶！）
    [0.69, 1.16, 1.62, 2.08].forEach((ryH, row) => {
      pushRow(bottles, 24, (i) => ({
        x: 201.85 + i * 0.27,
        y: y0 + ryH,
        z: -40.55,
        sx: 0.11,
        sy: row === 2 ? 0.20 : 0.27,
        sz: 0.11,
        ry: 0,
        col: drinkColors[(i + row * 2) % drinkColors.length],
      }));
    });

    const buildIM = (geo, items, name, roughness = 0.42) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, metalness: 0.08 });
      const im = new THREE.InstancedMesh(geo, mat, items.length);
      im.name = name;
      im.castShadow = false;
      im.receiveShadow = true;
      items.forEach((it, idx) => {
        _e.set(0, it.ry, 0);
        _q.setFromEuler(_e);
        _p.set(it.x, it.y, it.z);
        _s.set(it.sx, it.sy, it.sz);
        _m4.compose(_p, _q, _s);
        im.setMatrixAt(idx, _m4);
        _col.setHex(it.col);
        im.setColorAt(idx, _col);
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      parent.add(im);
      return im;
    };

    buildIM(new THREE.BoxGeometry(1, 1, 1), pouches, 'snackPouchesIM', 0.36);
    buildIM(new THREE.BoxGeometry(1, 1, 1), boxes, 'snackBoxesIM', 0.52);
    buildIM(new THREE.CylinderGeometry(0.45, 0.50, 1, 8), bottles, 'snackBottlesIM', 0.24);
    this.totalDisplaySnackCount = pouches.length + boxes.length + bottles.length;
  }

  _buildMiniCartMesh(scale = 1.0, tag = null) {
    const g = new THREE.Group();
    const wireMat = makeMat(0xCFD6DC, { roughness: 0.28, metalness: 0.72 });
    const yellowMat = makeMat(0xFFD200, { roughness: 0.38 });
    const redMat = makeMat(0xE52820, { roughness: 0.42 });
    const wheelMat = makeMat(0x282C32, { roughness: 0.65 });

    // 四轮底架
    for (const [wx, wz] of [[-0.22, -0.28], [0.22, -0.28], [-0.22, 0.28], [0.22, 0.28]]) {
      addCyl(g, wx, 0.07, wz, 0.065, 0.065, 0.04, wheelMat, { rz: Math.PI / 2, seg: 8, tag });
    }
    addBox(g, 0, 0.14, 0, 0.46, 0.04, 0.62, wireMat, { tag });
    // 两侧倾斜支架
    addBox(g, -0.22, 0.46, -0.24, 0.04, 0.68, 0.04, wireMat, { rx: 0.14, tag });
    addBox(g, 0.22, 0.46, -0.24, 0.04, 0.68, 0.04, wireMat, { rx: 0.14, tag });
    // 车筐（透明感框架 + 底部实托盘 + 醒目黄围边）
    addBox(g, 0, 0.56, 0.04, 0.48, 0.04, 0.62, wireMat, { tag });
    addBox(g, 0, 0.86, 0.04, 0.52, 0.05, 0.66, yellowMat, { tag });
    addBox(g, 0, 0.71, 0.35, 0.48, 0.28, 0.03, redMat, { tag });
    addBox(g, -0.24, 0.71, 0.04, 0.03, 0.28, 0.62, wireMat, { tag });
    addBox(g, 0.24, 0.71, 0.04, 0.03, 0.28, 0.62, wireMat, { tag });
    addBox(g, 0, 0.71, -0.26, 0.48, 0.28, 0.03, wireMat, { tag });
    // 推车手把（面向后方 -Z 贴合玩家双手）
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

    // 停放区地面黄框 + 立牌
    addBox(g, 0, 0.015, 0, 2.2, 0.03, 2.4, makeMat(0xFFE066), { cast: false, tag: 'cart_bay' });
    addBox(g, 0, 0.025, 0, 1.9, 0.02, 2.1, makeMat(0xF5F1E6), { cast: false, tag: 'cart_bay' });

    // 停放 2 辆待用迷你购物车 + 1 摞明黄购物篮
    for (let i = 0; i < 2; i++) {
      const c = this._buildMiniCartMesh(0.95, 'cart_bay');
      c.position.set(-0.42 + i * 0.56, 0, -0.35);
      c.rotation.y = Math.PI;
      g.add(c);
      c.traverse((m) => { if (m.isMesh) this.pickables.push(m); });
    }
    const basketMat = makeMat(0xFFD200, { roughness: 0.45 });
    const basketHandleMat = makeMat(0xE52820, { roughness: 0.45 });
    for (let k = 0; k < 4; k++) {
      const b = addBox(g, 0.52, 0.16 + k * 0.14, 0.58, 0.46, 0.22, 0.34, basketMat, { tag: 'cart_bay' });
      addBox(g, 0.52, 0.27 + k * 0.14, 0.58, 0.48, 0.03, 0.36, basketHandleMat, { tag: 'cart_bay' });
      this.pickables.push(b);
    }
  }

  _buildCheckoutAndClerk(parent, x, y0, z) {
    const cg = new THREE.Group();
    cg.position.set(x, y0, z);
    parent.add(cg);

    const counterBodyMat = makeMat(0xFFFDF8, { roughness: 0.52 });
    const counterTopMat = makeMat(0xFFD200, { roughness: 0.38 });
    const counterStripeMat = makeMat(0xE52820, { roughness: 0.42 });
    const posDarkMat = makeMat(0x232830, { roughness: 0.35, metalness: 0.4 });
    const posScreenMat = makeMat(0x2CC9A0, { emissive: 0x1FB88F, emissiveIntensity: 0.85, roughness: 0.2 });

    // L 型收银台（面向南侧 +Z 顾客队列）
    const base = addBox(cg, 0, 0.46, 0, 3.1, 0.92, 0.84, counterBodyMat, { cast: true, tag: 'checkout' });
    const top = addBox(cg, 0, 0.94, 0, 3.22, 0.08, 0.94, counterTopMat, { cast: true, tag: 'checkout' });
    addBox(cg, 0, 0.68, 0.43, 3.12, 0.16, 0.03, counterStripeMat, { tag: 'checkout' });
    // POS 收银屏 + 扫码枪 + 购物袋挂架
    addBox(cg, -0.55, 1.18, -0.05, 0.44, 0.34, 0.08, posDarkMat, { ry: 0.25, tag: 'checkout' });
    addBox(cg, -0.55, 1.18, 0.0, 0.38, 0.26, 0.02, posScreenMat, { ry: 0.25, tag: 'checkout' });
    addCyl(cg, -0.55, 1.02, -0.06, 0.05, 0.07, 0.14, posDarkMat);
    // 红色扫码台灯区
    addBox(cg, 0.18, 0.99, 0.06, 0.36, 0.03, 0.30, posDarkMat, { tag: 'checkout' });
    addBox(cg, 0.18, 1.01, 0.06, 0.22, 0.015, 0.14, makeMat(0xFF4444, { emissive: 0xFF2222, emissiveIntensity: 0.9 }));
    // 台侧明黄「零食有鸣」购物袋挂架（一摞待装黄袋）
    addBox(cg, 1.10, 1.16, 0.08, 0.34, 0.36, 0.12, counterTopMat, { tag: 'checkout' });
    addBox(cg, 1.10, 1.36, 0.08, 0.24, 0.06, 0.06, counterStripeMat, { tag: 'checkout' });
    this.pickables.push(base, top);

    // 3D 零食有鸣黄围裙服务员（复用 people.js 零纹理雕塑人物引擎！）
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
    clerk.model.position.set(x - 0.15, y0, z - 0.95);
    clerk.model.rotation.y = 0; // 面向 +Z 顾客
    clerk.model.traverse((m) => {
      if (m.isMesh) {
        m.userData.snackPick = 'checkout';
        this.pickables.push(m);
      }
    });
    parent.add(clerk.model);
    this.clerk = clerk;

    // 服务员递袋子道具（仅结账递货动画 2.2s 内显现！）
    const handBag = this._buildFilledBagMesh('store_bag');
    handBag.position.set(x + 0.35, y0 + 1.18, z + 0.22);
    handBag.visible = false;
    parent.add(handBag);
    this.clerkHandBag = handBag;
  }

  _buildFilledBagMesh(kind = 'store_bag') {
    const g = new THREE.Group();
    const isStore = kind === 'store_bag';
    const bodyMat = makeMat(isStore ? 0xFFD200 : 0xEFE6D2, { roughness: isStore ? 0.42 : 0.84 });
    const trimMat = makeMat(isStore ? 0xE52820 : 0x7A5A3A, { roughness: 0.55 });
    // 袋身
    addBox(g, 0, 0.16, 0, 0.30, 0.34, 0.16, bodyMat);
    // 醒目横条标识
    addBox(g, 0, 0.18, 0.084, 0.24, 0.09, 0.015, trimMat);
    addBox(g, 0, 0.18, -0.084, 0.24, 0.09, 0.015, trimMat);
    // 双提手
    for (const sz of [-0.055, 0.055]) {
      addBox(g, -0.07, 0.38, sz, 0.025, 0.13, 0.022, trimMat);
      addBox(g, 0.07, 0.38, sz, 0.025, 0.13, 0.022, trimMat);
      addBox(g, 0, 0.44, sz, 0.16, 0.024, 0.022, trimMat);
    }
    // 袋口探出的彩色零食包顶角（肉眼可见鼓鼓囊囊！）
    const peekCols = [0xE53935, 0x43A047, 0x1E88E5, 0xFB8C00];
    peekCols.forEach((col, i) => {
      addBox(g, -0.09 + i * 0.06, 0.34 + (i % 2) * 0.03, (i % 2 ? 0.025 : -0.025), 0.09, 0.11, 0.05, makeMat(col), { rz: (i - 1.5) * 0.14 });
    });
    return g;
  }

  _buildPlayerProps() {
    if (!this.walkAvatar) return;

    // 1) 主角前方推行的 3D 购物车（含动态堆满零食容器）
    this.playerCartGroup = new THREE.Group();
    this.playerCartGroup.position.set(0, 0.0, 0.96);
    this.playerCartGroup.visible = false;
    const cartMesh = this._buildMiniCartMesh(0.92);
    this.playerCartGroup.add(cartMesh);
    this.cartSnacksContainer = new THREE.Group();
    this.playerCartGroup.add(this.cartSnacksContainer);
    this.walkAvatar.add(this.playerCartGroup);

    // 2) 主角右手提着的明黄购物篮
    this.playerBasketGroup = new THREE.Group();
    this.playerBasketGroup.position.set(0.40, 0.50, 0.16);
    this.playerBasketGroup.visible = false;
    addBox(this.playerBasketGroup, 0, 0, 0, 0.32, 0.22, 0.42, makeMat(0xFFD200));
    addBox(this.playerBasketGroup, 0, 0.11, 0, 0.34, 0.035, 0.44, makeMat(0xE52820));
    addBox(this.playerBasketGroup, 0, 0.22, 0, 0.26, 0.025, 0.03, makeMat(0xE52820));
    this.basketSnacksContainer = new THREE.Group();
    this.playerBasketGroup.add(this.basketSnacksContainer);
    this.walkAvatar.add(this.playerBasketGroup);

    // 3) 结账后主角左手拎着的 3D 装满零食购物袋（店员大黄袋 / 自己随身帆布袋二选一）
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

    // 清理并按实际选入的零食颜色实时堆入车筐/购物篮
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
        for (let k = 0; k < cnt && flat.length < 16; k++) flat.push(it);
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
     三、公共业务接口（门、购物车、加购、直接买、结账扣金币、装袋、吃零食）
     ============================================================================ */
  toggleDoor(forceOpen = null) {
    const next = forceOpen !== null ? Boolean(forceOpen) : !this.door.open;
    if (next === this.door.open) return next;
    this.door.open = next;
    if (next) {
      this._playTone([659.25, 880.0, 1046.5], 0.11, 'sine', 0.09);
      this.onToast('🚪 叮咚～欢迎光临「零食有鸣」蓬中店！进门右手边可推购物车哦～', 3200);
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
    if (mode === 'cart') this.onToast('🛒 已推上「零食有鸣」迷你购物车！逛货架选零食放进去吧～', 2800);
    else if (mode === 'basket') this.onToast('🧺 已拎起明黄购物篮！随时去挑喜欢的零食～', 2600);
    else this.onToast('👐 已放回购物车/篮子。', 2000);
    this.onStateChange();
  }

  claimWelcomeBonus() {
    if (this.persisted.welcomeClaimed) return false;
    this.persisted.welcomeClaimed = true;
    this._saveState();
    this.addCoins(WELCOME_BONUS_COINS);
    this._playTone([523.25, 659.25, 783.99, 1046.5], 0.09, 'triangle', 0.09);
    this.onToast(`🎉 领取开业福利 +${WELCOME_BONUS_COINS} 枚金币成功！现在就能逛店买零食啦！`, 3600);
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
      // 未选车时顺手提个黄篮子更有沉浸感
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

  // 直接单买拿走（跳过购物车，同样扣跑酷金币并装入所选袋子）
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

  // 收银台统一结账（扣除跑酷金币 + 服务员递黄袋 / 自掏环保袋）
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
    this.carrierMode = 'none'; // 结完账放好购物车，拎着袋子走！
    this._syncCartVisual();
    this._syncBagVisual();

    if (finalBag === 'store_bag') this.clerkHandoverTimer = 2.6;
    else this.bagPullTimer = 1.8;

    // 扫码“滴-滴-收款成功”欢快音效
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
     四、精细室内防穿模碰撞 & 位置感知
     ============================================================================ */
  isInsideStore(x, z) {
    const B = SNACK_SHOP_BOUNDS;
    return x >= B.minX + 0.1 && x <= B.maxX - 0.1 && z >= B.minZ + 0.1 && z <= B.maxZ - 0.1;
  }

  isBlocked(x, z) {
    const B = SNACK_SHOP_BOUNDS;
    const pad = 0.44;
    // 只在门店周边与内部做精细检测
    if (x < B.minX - 1.2 || x > B.maxX + 1.2 || z < B.minZ - 1.2 || z > B.maxZ + 1.2) return false;

    const hitBox = (minX, maxX, minZ, maxZ, p = pad) => (
      x > minX - p && x < maxX + p && z > minZ - p && z < maxZ + p
    );

    // 三面实体外墙
    if (hitBox(B.minX - 0.2, B.maxX + 0.2, B.minZ - 0.25, B.minZ + 0.25, pad)) return true; // 北墙
    if (hitBox(B.minX - 0.2, B.maxX + 0.2, B.maxZ - 0.25, B.maxZ + 0.25, pad)) return true; // 南墙
    if (hitBox(B.maxX - 0.25, B.maxX + 0.25, B.minZ - 0.2, B.maxZ + 0.2, pad)) return true; // 东背墙

    // 西立面左右橱窗墙（留出中央 3.3m 宽自动玻璃门洞 z=-49.65..-46.35）
    if (hitBox(B.minX - 0.25, B.minX + 0.25, B.minZ - 0.2, B.doorZ - B.doorHalfW, pad)) return true;
    if (hitBox(B.minX - 0.25, B.minX + 0.25, B.doorZ + B.doorHalfW, B.maxZ + 0.2, pad)) return true;

    // 自动门关闭时阻挡穿越门洞；开启后（amt >= 0.62）完全放行！
    if (this.door.amt < 0.62) {
      if (hitBox(B.minX - 0.22, B.minX + 0.22, B.doorZ - B.doorHalfW, B.doorZ + B.doorHalfW, 0.36)) return true;
    }

    // 室内货架、收银台碰撞（通道宽 >= 1.9m，走路推车不卡顿）
    if (hitBox(200.7, 204.9, -50.68, -49.72, 0.38)) return true; // 中岛 A
    if (hitBox(200.7, 204.9, -45.88, -44.92, 0.38)) return true; // 中岛 B
    if (hitBox(197.7, 200.9, -54.0, -52.9, 0.36)) return true;   // 收银台
    if (hitBox(201.9, 208.5, -55.9, -55.0, 0.32)) return true;   // 北墙货架
    if (hitBox(207.9, 208.9, -55.2, -40.8, 0.32)) return true;   // 东墙薯片架
    if (hitBox(201.5, 208.5, -41.0, -40.1, 0.32)) return true;   // 南墙冰饮冷柜
    return false;
  }

  getNearbyContext(walkPos) {
    const x = walkPos.x;
    const z = walkPos.z;
    const inside = this.isInsideStore(x, z);

    // 1) 路口红绿灯过街提示（站在斑马线两端等候区）
    const nearWestWait = Math.hypot(x - 166.5, z - (-48.0)) < 5.5;
    const nearEastWait = Math.hypot(x - 190.5, z - (-48.0)) < 4.2 && !inside;
    const onCrosswalk = x >= 167.2 && x <= 189.2 && z >= -54.5 && z <= -41.5;

    // 2) 店门口距离
    const distDoor = Math.hypot(x - SNACK_SHOP_BOUNDS.doorX, z - SNACK_SHOP_BOUNDS.doorZ);
    const nearDoor = distDoor < 3.6;

    // 3) 室内各功能区检测
    let nearCartBay = false;
    let nearCheckout = false;
    let nearZone = null;
    if (inside) {
      nearCartBay = Math.hypot(x - 198.6, z - (-42.8)) < 2.9;
      nearCheckout = Math.hypot(x - 199.3, z - (-52.2)) < 2.8;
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
     五、每帧驱动：红绿灯、倒计时、学苑路车流礼让、滑门动画、店员挥手与递袋
     ============================================================================ */
  update(dt, simDt, walkOn, walkPos, roadCars, isNight = false) {
    // 1) 红绿灯周期推进（独立真实时间 dt，暂停游戏时间时红绿灯仍可用或随 dt 平滑运行）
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

    // 同步 3D 信号灯发光强度
    const boost = isNight ? 2.4 : 1.75;
    this.sigMats.vehRed.emissiveIntensity = tr.vehColor === 'red' ? boost : 0.04;
    this.sigMats.vehYellow.emissiveIntensity = tr.vehColor === 'yellow' ? boost : 0.04;
    this.sigMats.vehGreen.emissiveIntensity = tr.vehColor === 'green' ? boost : 0.04;
    this.sigMats.pedRed.emissiveIntensity = tr.pedColor === 'red' ? boost : 0.04;
    this.sigMats.pedGreen.emissiveIntensity = tr.pedColor === 'green' ? boost : 0.04;

    // 同步 3D 两位倒计时数码管
    const sec = Math.max(0, Math.min(99, tr.remainSec));
    const dTens = Math.floor(sec / 10);
    const dOnes = sec % 10;
    const digitOnMat = tr.vehColor === 'red' ? this.sigMats.pedGreen : this.sigMats.vehRed;
    for (const disp of this.countdownDisplays) {
      set7SegValue(disp.tens, dTens, dTens > 0 ? digitOnMat : this.sigMats.off, this.sigMats.off);
      set7SegValue(disp.ones, dOnes, digitOnMat, this.sigMats.off);
    }

    // 电子眼工作灯微闪
    this.sigMats.camLed.emissiveIntensity = 0.6 + 0.8 * Math.abs(Math.sin(tr.flashTimer * 2.6));
    if (this.fasciaMat) {
      this.fasciaMat.emissiveIntensity = isNight ? 0.85 : 0.30;
    }

    // 2) 学苑路车辆物理：严守红绿灯停止线 + 排队跟车防追尾 + 斑马线礼让行人！
    const stepDt = Math.max(0, simDt);
    const pedOnRoad = walkOn && walkPos.x >= 166.2 && walkPos.x <= 189.8 && walkPos.z >= -55.8 && walkPos.z <= -40.2;
    const redOrYellow = tr.vehColor === 'red' || tr.vehColor === 'yellow';
    let stoppedCount = 0;

    for (let i = 0; i < roadCars.length; i++) {
      const c = roadCars[i];
      if (typeof c.curSpeed !== 'number') c.curSpeed = c.speed;

      let mustStop = false;
      // (a) 红/黄灯停车线判定：南行停在 z <= -59.2，北行停在 z >= -36.8
      if (redOrYellow) {
        if (c.dir > 0 && c.z >= -76.0 && c.z <= -58.6) mustStop = true;
        if (c.dir < 0 && c.z <= -20.0 && c.z >= -37.4) mustStop = true;
      }
      // (b) 斑马线行人礼让（行人在马路上时，接近斑马线的车辆立即停下礼让）
      if (pedOnRoad) {
        if (c.dir > 0 && c.z >= -76.0 && c.z <= -57.5) mustStop = true;
        if (c.dir < 0 && c.z <= -20.0 && c.z >= -38.5) mustStop = true;
      }
      // (c) 任意路段前方礼让漫步主角
      if (walkOn && Math.abs(walkPos.x - c.lane) < 3.6) {
        const ahead = (walkPos.z - c.z) * c.dir;
        if (ahead > 1.2 && ahead < 13.0) mustStop = true;
      }
      // (d) 同车道前车防追尾排队距离（>= 7.4m，红灯时多车整齐排队绝不穿模！）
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

    // 3) 自动双开玻璃门平滑滑动动画
    const targetDoor = this.door.open ? 1 : 0;
    this.door.amt += (targetDoor - this.door.amt) * Math.min(1, dt * 6.5);
    if (Math.abs(targetDoor - this.door.amt) < 0.004) this.door.amt = targetDoor;
    const slide = this.door.amt * 1.48;
    if (this.door.leftMesh) this.door.leftMesh.position.z = SNACK_SHOP_BOUNDS.doorZ - 0.84 - slide;
    if (this.door.rightMesh) this.door.rightMesh.position.z = SNACK_SHOP_BOUNDS.doorZ + 0.84 + slide;

    // 4) 收银台 3D 服务员挥手迎宾 + 递黄袋动画
    this.clerkTime += dt;
    if (this.clerk) {
      const distClerk = walkOn ? Math.hypot(walkPos.x - 199.15, walkPos.z - (-54.35)) : 99;
      const waveAmt = distClerk < 6.5 ? 0.92 : 0.0;
      poseGuide(this.clerk, this.clerkTime, this.clerkHandoverTimer > 0 ? 0.55 : waveAmt, this.clerkProfile);
      if (distClerk < 7.0 && walkOn) {
        const wantYaw = Math.atan2(walkPos.x - 199.15, walkPos.z - (-54.35));
        this.clerk.model.rotation.y += (wantYaw - this.clerk.model.rotation.y) * Math.min(1, dt * 6);
      } else {
        this.clerk.model.rotation.y += (0 - this.clerk.model.rotation.y) * Math.min(1, dt * 4);
      }
    }

    if (this.clerkHandoverTimer > 0) {
      this.clerkHandoverTimer = Math.max(0, this.clerkHandoverTimer - dt);
      if (this.clerkHandBag) {
        this.clerkHandBag.visible = this.clerkHandoverTimer > 0.1;
        const p = 1 - this.clerkHandoverTimer / 2.6;
        this.clerkHandBag.position.z = -53.2 + Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5) * 0.72;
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
      traffic: { ...this.traffic },
      playerCartVisible: Boolean(this.playerCartGroup && this.playerCartGroup.visible),
      playerBasketVisible: Boolean(this.playerBasketGroup && this.playerBasketGroup.visible),
      playerStoreBagVisible: Boolean(this.playerStoreBag && this.playerStoreBag.visible),
      playerOwnBagVisible: Boolean(this.playerOwnBag && this.playerOwnBag.visible),
    };
  }
}
