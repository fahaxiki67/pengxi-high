// 蓬溪中学 · 时光影集 v43：路上受伤小精灵救助 → 主角双臂3D怀抱送医 → 综合医院1F打针与输液至100%康复 → 解锁点开继续游玩伴游闭环
// 严守底线：严格 +0 新增 WebGL 纹理（全部纯顶点色/纯色共享材质）、严守 v42 版权去名规范（全采用原创可爱中性代称）
import * as THREE from 'three';
import { SculptBatch, makeSoftFootShadow } from './childhood-mascots.js?v=43';
import { HOSPITAL_BOUNDS } from './pokemon-hospital.js?v=43';

export const RESCUE_STORAGE_KEY = 'pengxi_hospital_rescue_v1';

// 6 处开阔安全校园路旁点位（均避开建筑墙体与主车道中心，启动时再次做避障校验）
export const RESCUE_ROAD_SPOTS = [
  { id: 'gate_plaza',        name: '德才广场花坛边', x: 116.5, z: -36.5, yaw: -Math.PI * 0.35 },
  { id: 'xueyuan_crosswalk', name: '学苑路斑马线旁', x: 174.5, z: -32.5, yaw: Math.PI * 0.55 },
  { id: 'wenchang_east',     name: '文昌楼前坪东侧', x: 34.0,  z: -32.0, yaw: Math.PI * 0.30 },
  { id: 'huaixi_mouth',      name: '书案路怀昔园口', x: -92.0, z: -48.0, yaw: Math.PI * 0.25 },
  { id: 'gym_south',         name: '波浪体育馆高台', x: -40.0, z: 128.0, yaw: Math.PI * 0.40 },
  { id: 'qinxin_foot',       name: '沁馨苑坡道底端', x: -114.0, z: -96.0, yaw: Math.PI * 0.40 },
];

// 5 种原创中性萌宠物种（0 版权实名、高辨识度配色与形态）
export const RESCUE_SPECIES = [
  {
    id: 'spark_mouse',
    injuredName: '受伤的小电鼠',
    healthyName: '元气小电鼠',
    shortName: '小电鼠',
    accentHex: '#F59E0B',
    injuryDesc: '脚踝扭伤擦破皮，正在路边微微发抖',
    primary: 0xFFD43B,
    secondary: 0xE89B1E,
    cheek: 0xF05252,
    tip: 0x2B2927,
  },
  {
    id: 'ember_lizard',
    injuredName: '受伤的小火蜥',
    healthyName: '元气小火蜥',
    shortName: '小火蜥',
    accentHex: '#EA580C',
    injuryDesc: '淋雨着凉没力气，小尾巴火苗也变弱了',
    primary: 0xF97336,
    secondary: 0xFDE68A,
    cheek: 0xFF9F68,
    tip: 0xEF4444,
  },
  {
    id: 'aqua_turtle',
    injuredName: '受伤的小水龟',
    healthyName: '元气小水龟',
    shortName: '小水龟',
    accentHex: '#0284C7',
    injuryDesc: '爬坡不小心摔了一跤，正缩着小脑袋休息',
    primary: 0x5CC8F5,
    secondary: 0xA1623B,
    cheek: 0xFFF4D6,
    tip: 0x2E86C1,
  },
  {
    id: 'leaf_sprout',
    injuredName: '受伤的小叶兽',
    healthyName: '元气小叶兽',
    shortName: '小叶兽',
    accentHex: '#16A34A',
    injuryDesc: '背上的嫩叶耷拉着，走不动路需要照顾',
    primary: 0x6FD6A8,
    secondary: 0x2E9E5B,
    cheek: 0x43B581,
    tip: 0x1E7E46,
  },
  {
    id: 'sky_chick',
    injuredName: '受伤的小羽鸟',
    healthyName: '元气小羽鸟',
    shortName: '小羽鸟',
    accentHex: '#6366F1',
    injuryDesc: '小翅膀微微擦伤飞不起来，正求助地看着路人',
    primary: 0x7BAFF5,
    secondary: 0xFFF9EE,
    cheek: 0xF59E0B,
    tip: 0x3B6FD8,
  },
];

// 共享纯色材质（全模块 0 新增 WebGL 纹理）
const SHARED_MATS = {
  bandage: new THREE.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.78 }),
  plaster: new THREE.MeshStandardMaterial({ color: 0xF7DFC4, roughness: 0.76 }),
  crossRed: new THREE.MeshStandardMaterial({ color: 0xE63946, roughness: 0.42, emissive: 0xC81D25, emissiveIntensity: 0.42 }),
  aidDisc: new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.30, emissive: 0xFFF5F5, emissiveIntensity: 0.55 }),
  guideOrb: new THREE.MeshStandardMaterial({ color: 0xFF7B93, roughness: 0.22, emissive: 0xFF4D6D, emissiveIntensity: 0.92, transparent: true, opacity: 0.88 }),
};

// 零纹理精雕 5 种原创可爱小精灵（脚底落于 y=0，面向 +Z）
function buildRescueCritterModel(spec) {
  const root = new THREE.Group();
  root.name = `rescue_critter_${spec.id}`;
  const shadow = makeSoftFootShadow(0.36);
  root.add(shadow);

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const b = new SculptBatch();
  const EYE = 0x1E222A;
  const WHITE = 0xFFFFFF;
  const p = spec.primary;
  const s2 = spec.secondary;

  if (spec.id === 'spark_mouse') {
    // 圆润小电鼠：金黄身躯 + 圆头 + 尖长黑尖耳 + 红脸颊 + 闪电折尾
    const torso = new THREE.SphereGeometry(0.24, 16, 12);
    torso.scale(0.96, 1.15, 0.92);
    torso.translate(0, 0.29, 0);
    b.add(torso, p);

    const head = new THREE.SphereGeometry(0.22, 16, 12);
    head.scale(1.06, 0.95, 0.98);
    head.translate(0, 0.56, 0.04);
    b.add(head, p);

    // 双尖耳（下黄上黑尖）
    for (const s of [-1, 1]) {
      const ear = new THREE.ConeGeometry(0.055, 0.24, 10);
      ear.rotateZ(-s * 0.38);
      ear.translate(s * 0.16, 0.77, 0.02);
      b.add(ear, p);
      const earTip = new THREE.ConeGeometry(0.032, 0.10, 10);
      earTip.rotateZ(-s * 0.38);
      earTip.translate(s * 0.20, 0.85, 0.02);
      b.add(earTip, spec.tip);
      // 粉红电颊
      const ck = new THREE.SphereGeometry(0.046, 10, 8);
      ck.scale(1.0, 0.85, 0.55);
      ck.translate(s * 0.16, 0.52, 0.19);
      b.add(ck, spec.cheek);
      // 小短臂 & 小脚丫
      const arm = new THREE.SphereGeometry(0.058, 10, 8);
      arm.scale(0.85, 1.3, 0.9);
      arm.translate(s * 0.20, 0.35, 0.12);
      b.add(arm, p);
      const foot = new THREE.SphereGeometry(0.068, 10, 8);
      foot.scale(0.85, 0.55, 1.45);
      foot.translate(s * 0.12, 0.04, 0.08);
      b.add(foot, p);
    }
    // 闪电折线尾
    const t1 = new THREE.BoxGeometry(0.04, 0.18, 0.09);
    t1.rotateX(-0.55); t1.translate(0, 0.25, -0.24);
    b.add(t1, s2);
    const t2 = new THREE.BoxGeometry(0.04, 0.22, 0.14);
    t2.rotateX(0.32); t2.translate(0, 0.42, -0.33);
    b.add(t2, p);
  } else if (spec.id === 'ember_lizard') {
    // 珊瑚橘小火蜥：奶黄肚皮 + 圆头短吻 + 翘尾小火苗
    const torso = new THREE.SphereGeometry(0.23, 16, 12);
    torso.scale(0.95, 1.18, 0.96);
    torso.translate(0, 0.29, 0);
    b.add(torso, p);
    const belly = new THREE.SphereGeometry(0.18, 14, 10);
    belly.scale(0.92, 1.05, 0.62);
    belly.translate(0, 0.27, 0.13);
    b.add(belly, s2);
    const head = new THREE.SphereGeometry(0.21, 16, 12);
    head.scale(0.98, 0.96, 1.15);
    head.translate(0, 0.57, 0.06);
    b.add(head, p);
    for (const s of [-1, 1]) {
      const arm = new THREE.SphereGeometry(0.056, 10, 8);
      arm.scale(0.85, 1.25, 0.85);
      arm.translate(s * 0.20, 0.34, 0.12);
      b.add(arm, p);
      const foot = new THREE.SphereGeometry(0.072, 10, 8);
      foot.scale(0.92, 0.56, 1.38);
      foot.translate(s * 0.12, 0.04, 0.06);
      b.add(foot, p);
    }
    const tail = new THREE.ConeGeometry(0.085, 0.38, 10);
    tail.rotateX(-1.05); tail.translate(0, 0.22, -0.26);
    b.add(tail, p);
    const flame = new THREE.OctahedronGeometry(0.09, 1);
    flame.scale(0.85, 1.35, 0.85); flame.translate(0, 0.36, -0.42);
    b.add(flame, spec.tip);
  } else if (spec.id === 'aqua_turtle') {
    // 晴空蓝小水龟：圆背龟壳 + 奶油腹甲 + 卷曲蓬松尾
    const torso = new THREE.SphereGeometry(0.23, 16, 12);
    torso.scale(1.02, 1.08, 0.92);
    torso.translate(0, 0.28, 0.02);
    b.add(torso, spec.cheek);
    const shell = new THREE.SphereGeometry(0.25, 16, 12);
    shell.scale(1.02, 1.12, 0.72);
    shell.translate(0, 0.31, -0.10);
    b.add(shell, s2);
    const rim = new THREE.TorusGeometry(0.23, 0.036, 8, 18);
    rim.scale(1.0, 1.08, 0.6);
    rim.translate(0, 0.30, -0.02);
    b.add(rim, WHITE);
    const head = new THREE.SphereGeometry(0.20, 16, 12);
    head.translate(0, 0.57, 0.07);
    b.add(head, p);
    for (const s of [-1, 1]) {
      const arm = new THREE.SphereGeometry(0.06, 10, 8);
      arm.translate(s * 0.22, 0.34, 0.11);
      b.add(arm, p);
      const foot = new THREE.SphereGeometry(0.074, 10, 8);
      foot.scale(0.95, 0.58, 1.35);
      foot.translate(s * 0.13, 0.04, 0.07);
      b.add(foot, p);
    }
    const tail = new THREE.SphereGeometry(0.11, 12, 10);
    tail.scale(0.9, 1.15, 1.1);
    tail.translate(0, 0.21, -0.29);
    b.add(tail, p);
  } else if (spec.id === 'leaf_sprout') {
    // 薄荷青小叶兽：四足圆墩身躯 + 背部翡翠饱满嫩芽花苞
    const body = new THREE.SphereGeometry(0.27, 16, 12);
    body.scale(1.08, 0.85, 1.24);
    body.translate(0, 0.27, 0);
    b.add(body, p);
    const bulb = new THREE.ConeGeometry(0.22, 0.32, 12);
    bulb.translate(0, 0.54, -0.05);
    b.add(bulb, s2);
    const head = new THREE.SphereGeometry(0.21, 16, 12);
    head.scale(1.12, 0.88, 0.95);
    head.translate(0, 0.34, 0.24);
    b.add(head, p);
    for (const s of [-1, 1]) {
      const ear = new THREE.ConeGeometry(0.052, 0.11, 8);
      ear.rotateZ(-s * 0.28);
      ear.translate(s * 0.13, 0.49, 0.22);
      b.add(ear, p);
      for (const fz of [-0.14, 0.16]) {
        const leg = new THREE.CylinderGeometry(0.064, 0.068, 0.20, 10);
        leg.translate(s * 0.17, 0.10, fz);
        b.add(leg, p);
      }
    }
  } else {
    // 天蓝小羽鸟：蓬松圆鸟身 + 奶白圆肚 + 暖黄小尖喙 + 双绒翼 + 呆萌羽冠
    const body = new THREE.SphereGeometry(0.25, 16, 12);
    body.scale(1.05, 1.10, 1.02);
    body.translate(0, 0.32, 0);
    b.add(body, p);
    const belly = new THREE.SphereGeometry(0.19, 14, 10);
    belly.scale(0.95, 1.02, 0.65);
    belly.translate(0, 0.29, 0.14);
    b.add(belly, s2);
    const head = new THREE.SphereGeometry(0.20, 16, 12);
    head.translate(0, 0.58, 0.03);
    b.add(head, p);
    const crest = new THREE.ConeGeometry(0.055, 0.16, 8);
    crest.rotateX(-0.25); crest.translate(0, 0.79, 0.01);
    b.add(crest, spec.tip);
    const beak = new THREE.ConeGeometry(0.045, 0.11, 8);
    beak.rotateX(Math.PI / 2); beak.translate(0, 0.55, 0.24);
    b.add(beak, spec.cheek);
    for (const s of [-1, 1]) {
      const wing = new THREE.SphereGeometry(0.11, 12, 8);
      wing.scale(0.45, 1.25, 1.15);
      wing.rotateZ(s * 0.35);
      wing.translate(s * 0.26, 0.36, -0.02);
      b.add(wing, spec.tip);
      const foot = new THREE.SphereGeometry(0.06, 10, 8);
      foot.scale(0.9, 0.5, 1.45);
      foot.translate(s * 0.10, 0.035, 0.06);
      b.add(foot, spec.cheek);
    }
  }

  // 统一呆萌大圆黑豆眼 + 白色高光点（所有物种通用）
  const eyeY = spec.id === 'leaf_sprout' ? 0.38 : 0.60;
  const eyeZ = spec.id === 'leaf_sprout' ? 0.42 : 0.21;
  for (const s of [-1, 1]) {
    const eye = new THREE.SphereGeometry(0.036, 10, 8);
    eye.translate(s * 0.095, eyeY, eyeZ);
    b.add(eye, EYE);
    const hl = new THREE.SphereGeometry(0.014, 8, 6);
    hl.translate(s * 0.088, eyeY + 0.014, eyeZ + 0.028);
    b.add(hl, WHITE);
  }

  const mainMesh = b.mount(bodyRig);
  mainMesh.castShadow = true;

  // 受伤绷带与十字创可贴组（完全康复后一键隐藏消失！）
  const bandageGroup = new THREE.Group();
  bandageGroup.name = 'injury_bandage_group';
  const isQuad = spec.id === 'leaf_sprout';
  // 额头斜绕白绷带
  const headBand = new THREE.Mesh(
    new THREE.TorusGeometry(isQuad ? 0.195 : 0.202, 0.028, 8, 18),
    SHARED_MATS.bandage
  );
  headBand.position.set(0, isQuad ? 0.41 : 0.66, isQuad ? 0.23 : 0.04);
  headBand.rotation.set(Math.PI * 0.42, 0.18, 0.24);
  bandageGroup.add(headBand);
  // 额头正中红十字小敷贴
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.024), SHARED_MATS.plaster);
  patch.position.set(0.06, isQuad ? 0.46 : 0.70, isQuad ? 0.39 : 0.22);
  patch.rotation.z = -0.22;
  const pCrV = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.052, 0.028), SHARED_MATS.crossRed);
  pCrV.position.copy(patch.position); pCrV.position.z += 0.005; pCrV.rotation.z = -0.22;
  const pCrH = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.018, 0.028), SHARED_MATS.crossRed);
  pCrH.position.copy(patch.position); pCrH.position.z += 0.005; pCrH.rotation.z = -0.22;
  bandageGroup.add(patch, pCrV, pCrH);

  // 身侧创可贴
  const sidePatch = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.075, 0.13), SHARED_MATS.bandage);
  sidePatch.position.set(0.22, 0.30, 0.04);
  sidePatch.rotation.x = 0.25;
  bandageGroup.add(sidePatch);
  bodyRig.add(bandageGroup);

  // 头顶柔和闪烁的 3D 红白急救十字微标（仅在路上受伤且近距时显示）
  const aidCrossGroup = new THREE.Group();
  aidCrossGroup.position.set(0, isQuad ? 0.98 : 1.18, 0);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), SHARED_MATS.aidDisc);
  disc.rotation.x = Math.PI / 2;
  const cV = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.17, 0.052), SHARED_MATS.crossRed);
  const cH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.052, 0.052), SHARED_MATS.crossRed);
  aidCrossGroup.add(disc, cV, cH);
  root.add(aidCrossGroup);

  // 透明略大点击热区方便点击选中
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.001, depthWrite: false })
  );
  hitMesh.position.set(0, 0.48, 0);
  root.add(hitMesh);

  return {
    root,
    bodyRig,
    bandageGroup,
    aidCrossGroup,
    shadow,
    pickMeshes: [mainMesh, hitMesh],
  };
}

export class HospitalRescueSystem {
  constructor(opts = {}) {
    this.campus = opts.campus;
    this.hospitalSys = opts.hospitalSys;
    this.getGroundY = opts.getGroundY || (() => 0.59);
    this.isPointBlocked = opts.isPointBlocked || (() => false);
    this.resolveWalkPos = opts.resolveWalkPos || ((ox, oz, nx, nz) => ({ x: nx, z: nz }));
    this.getCarryAnchorPos = opts.getCarryAnchorPos || (() => null);
    this.isMuted = opts.isMuted || (() => false);
    this.onToast = opts.onToast || (() => {});
    this.onStateChange = opts.onStateChange || (() => {});
    this.onOpenRescuePanel = opts.onOpenRescuePanel || (() => {});
    this.onOpenPostcard = opts.onOpenPostcard || (() => {});

    this.root = new THREE.Group();
    this.root.name = 'hospitalRescueSystemV43';
    this.root.userData.noBatch = true;
    this.campus.add(this.root);

    this.pickables = [];
    this.critters = []; // 活跃小精灵实例列表
    this.nextUid = 1;
    this.speciesCursor = 0;
    this.clock = 0;
    this.respawnTimer = 0;
    this.carryPoseAmt = 0;
    this.audioCtx = null;
    this.lastActionMsg = '';

    this.persisted = this._loadState();

    this._buildGuideOrbs();
    this._validateRoadSpots();
    // 启动即在校园安全路旁生成 2 只受伤小精灵（第 1 只在德才广场花坛边，第 2 只在学苑路斑马线旁）
    this.spawnInjuredOnRoad(0, 0);
    this.spawnInjuredOnRoad(1, 1);
  }

  _loadState() {
    const def = { recoveredCount: 0, recoveredHistory: [] };
    try {
      const raw = JSON.parse(localStorage.getItem(RESCUE_STORAGE_KEY) || '{}');
      return {
        recoveredCount: Number(raw.recoveredCount) || 0,
        recoveredHistory: Array.isArray(raw.recoveredHistory) ? raw.recoveredHistory.slice(-12) : [],
      };
    } catch (_) {
      return def;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(RESCUE_STORAGE_KEY, JSON.stringify(this.persisted));
    } catch (_) {}
  }

  _playNotes(notes, type = 'sine', gainVal = 0.09) {
    if (this.isMuted()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const now = this.audioCtx.currentTime;
      notes.forEach(([freq, dur, delay]) => {
        const t0 = now + (delay || 0);
        const osc = this.audioCtx.createOscillator();
        const g = this.audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g).connect(this.audioCtx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
      });
    } catch (_) {}
  }

  _validateRoadSpots() {
    // 若个别预设点有轻微碰撞则就近螺旋偏移至绝对安全开阔路面
    this.roadSpots = RESCUE_ROAD_SPOTS.map((sp) => {
      let x = sp.x;
      let z = sp.z;
      if (this.isPointBlocked(x, z, 0.55)) {
        outer: for (let r = 1.0; r <= 6.0; r += 1.0) {
          for (let a = 0; a < 12; a++) {
            const ang = (a / 12) * Math.PI * 2;
            const tx = sp.x + Math.cos(ang) * r;
            const tz = sp.z + Math.sin(ang) * r;
            if (!this.isPointBlocked(tx, tz, 0.55)) {
              x = tx; z = tz; break outer;
            }
          }
        }
      }
      return { ...sp, x, z, y: this.getGroundY(x, z) };
    });
  }

  _buildGuideOrbs() {
    this.guideGroup = new THREE.Group();
    this.guideGroup.visible = false;
    this.root.add(this.guideGroup);
    this.guideOrbs = [];
    const geo = new THREE.SphereGeometry(0.18, 10, 8);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(geo, SHARED_MATS.guideOrb);
      this.guideGroup.add(m);
      this.guideOrbs.push(m);
    }
  }

  _rebuildPickables() {
    this.pickables = [];
    for (const c of this.critters) {
      if (c.state === 'dismissed') continue;
      for (const pm of c.model.pickMeshes) {
        pm.userData.rescueCritterUid = c.uid;
        this.pickables.push(pm);
      }
    }
  }

  // 在安全路旁生成一只受伤小精灵
  spawnInjuredOnRoad(forceSpotIdx = null, forceSpeciesIdx = null) {
    const usedSpotIds = new Set(
      this.critters.filter((c) => c.state === 'injured').map((c) => c.spotId)
    );
    let spot = null;
    if (forceSpotIdx !== null && this.roadSpots[forceSpotIdx]) {
      spot = this.roadSpots[forceSpotIdx];
    } else {
      const free = this.roadSpots.filter((s) => !usedSpotIds.has(s.id));
      spot = free.length ? free[Math.floor(Math.random() * free.length)] : this.roadSpots[0];
    }
    if (!spot) return null;

    const specIdx = forceSpeciesIdx !== null
      ? (forceSpeciesIdx % RESCUE_SPECIES.length)
      : (this.speciesCursor++ % RESCUE_SPECIES.length);
    const species = RESCUE_SPECIES[specIdx];
    const model = buildRescueCritterModel(species);
    const gy = this.getGroundY(spot.x, spot.z);
    model.root.position.set(spot.x, gy, spot.z);
    model.root.rotation.y = spot.yaw;
    this.root.add(model.root);

    const critter = {
      uid: this.nextUid++,
      species,
      spotId: spot.id,
      spotName: spot.name,
      state: 'injured', // injured | carried | on_bed | injecting | injected | dripping | recovered | playing | dismissed
      hp: 25,
      injectProgress: 0,
      dripProgress: 0,
      bedIdx: -1,
      x: spot.x,
      y: gy,
      z: spot.z,
      yaw: spot.yaw,
      phase: Math.random() * Math.PI * 2,
      spinTimer: 0,
      model,
    };
    this.critters.push(critter);
    this._rebuildPickables();
    this.onStateChange();
    return critter;
  }

  getCarriedCritter() {
    return this.critters.find((c) => c.state === 'carried') || null;
  }

  getBedCritter(bedIdx = null) {
    const bedStates = new Set(['on_bed', 'injecting', 'injected', 'dripping', 'recovered']);
    if (bedIdx !== null) {
      return this.critters.find((c) => bedStates.has(c.state) && c.bedIdx === bedIdx) || null;
    }
    return this.critters.find((c) => bedStates.has(c.state)) || null;
  }

  getPlayingCompanion() {
    return this.critters.find((c) => c.state === 'playing') || null;
  }

  getRoadInjuredList() {
    return this.critters.filter((c) => c.state === 'injured');
  }

  // 返回当前核心关注的救助小精灵（优先床上 → 怀抱中 → 伴游中 → 最近路上受伤）
  getFocusCritter(walkPos = null) {
    const onBed = this.getBedCritter();
    if (onBed) return onBed;
    const carried = this.getCarriedCritter();
    if (carried) return carried;
    const playing = this.getPlayingCompanion();
    if (playing) return playing;
    const road = this.getRoadInjuredList();
    if (!road.length) return null;
    if (!walkPos) return road[0];
    let best = road[0];
    let bestD = Infinity;
    for (const c of road) {
      const d = Math.hypot(c.x - walkPos.x, c.z - walkPos.z);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  getNearestRoadInjured(walkPos, maxDist = 7.2) {
    if (!walkPos) return null;
    let best = null;
    let bestD = maxDist;
    for (const c of this.critters) {
      if (c.state !== 'injured') continue;
      const d = Math.hypot(c.x - walkPos.x, c.z - walkPos.z);
      if (d < bestD) { bestD = d; best = c; }
    }
    return best ? { critter: best, dist: bestD } : null;
  }

  canCritterPlay(critter) {
    return Boolean(critter && (critter.state === 'recovered' || critter.state === 'playing'));
  }

  // 步骤 1 → 2：未治好禁止游玩，点击抱起送去综合医院（带怀抱互斥保护）
  pickUpCritter(uid = null, walkPos = null) {
    const alreadyCarrying = this.getCarriedCritter();
    if (alreadyCarrying) {
      const msg = '怀里已经抱着一只受伤小家伙啦，先送去医院治好再来接它吧';
      this.lastActionMsg = msg;
      this.onToast(`🤲 ${msg}`, 3400);
      return { ok: false, reason: msg };
    }
    let target = null;
    if (uid !== null) {
      target = this.critters.find((c) => c.uid === uid && c.state === 'injured') || null;
    } else if (walkPos) {
      target = this.getNearestRoadInjured(walkPos, 10.0)?.critter || null;
    } else {
      target = this.getRoadInjuredList()[0] || null;
    }
    if (!target) {
      return { ok: false, reason: '附近暂无受伤小家伙' };
    }

    target.state = 'carried';
    target.hp = 25;
    target.model.shadow.visible = false;
    target.model.aidCrossGroup.visible = false;
    this._playNotes([[523.25, 0.12, 0], [659.25, 0.16, 0.10]], 'triangle', 0.10);
    const msg = `已把${target.species.injuredName}稳稳抱在怀里！快送去街对面综合医院 1F 护理床打针输液吧～`;
    this.lastActionMsg = msg;
    this.onToast(`🤲 ${msg}`, 4000);
    this.onStateChange();
    return { ok: true, critter: target };
  }

  // 步骤 2 → 3：走近医院 1F 护理床放上去准备治疗
  placeCarriedOnBed(preferredBedIdx = null) {
    const carried = this.getCarriedCritter();
    if (!carried) {
      const msg = '怀里现在没有需要送医的小家伙';
      this.lastActionMsg = msg;
      return { ok: false, reason: msg };
    }
    // 选择空闲护理床（优先 0 号床）
    let bedIdx = preferredBedIdx !== null && !this.getBedCritter(preferredBedIdx) ? preferredBedIdx : -1;
    if (bedIdx < 0) {
      for (let i = 0; i < (this.hospitalSys?.rescueBeds?.length || 2); i++) {
        if (!this.getBedCritter(i)) { bedIdx = i; break; }
      }
    }
    if (bedIdx < 0) {
      const msg = '两张护理床都在治疗中，请先照料完床上的小家伙';
      this.lastActionMsg = msg;
      this.onToast(`🛏 ${msg}`, 3200);
      return { ok: false, reason: msg };
    }

    const bed = this.hospitalSys?.rescueBeds?.[bedIdx];
    carried.state = 'on_bed';
    carried.bedIdx = bedIdx;
    carried.hp = 25;
    carried.injectProgress = 0;
    carried.dripProgress = 0;
    carried.model.shadow.visible = false;
    carried.model.aidCrossGroup.visible = false;
    carried.model.bandageGroup.visible = true;
    carried.model.root.scale.setScalar(0.86);
    if (bed) {
      carried.x = bed.x - 0.04;
      carried.y = bed.y + 0.85;
      carried.z = bed.z + 0.02;
      carried.model.root.position.set(carried.x, carried.y, carried.z);
      carried.model.root.rotation.set(0, 0, 0);
      this.hospitalSys.setRescueBedVisual(bedIdx, 'on_bed', { dripProgress: 0, injectProgress: 0 });
    }
    this._playNotes([[587.33, 0.12, 0], [783.99, 0.18, 0.11]], 'sine', 0.09);
    const msg = `已把${carried.species.injuredName}安放上 ${bedIdx + 1} 号护理床！请先打一针消炎针，再挂水输液至 100% 康复`;
    this.lastActionMsg = msg;
    this.onToast(`🛏 ${msg}`, 4000);
    this.onStateChange();
    this.onOpenRescuePanel();
    return { ok: true, critter: carried, bedIdx };
  }

  // 步骤 4-1：执行打消炎针（~2.5 秒动画，完成后 hp=55%，绷带仍在，不可直接游玩！）
  startInjection(bedIdx = null) {
    const c = this.getBedCritter(bedIdx);
    if (!c) {
      const msg = '护理床上还没有待治疗的小家伙';
      this.lastActionMsg = msg;
      return { ok: false, reason: msg };
    }
    if (c.state !== 'on_bed') {
      const msg = c.state === 'injecting'
        ? '正在轻推消炎针中，请稍候片刻'
        : '已经打过消炎针啦，请继续下一步挂水输液';
      this.lastActionMsg = msg;
      this.onToast(`💉 ${msg}`, 2800);
      return { ok: false, reason: msg };
    }
    c.state = 'injecting';
    c.injectProgress = 0;
    this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'injecting', { dripProgress: 0, injectProgress: 0 });
    this._playNotes([[660, 0.09, 0], [784, 0.12, 0.10], [880, 0.14, 0.22]], 'sine', 0.08);
    const msg = `治疗护士正在为${c.species.injuredName}轻推消炎针…`;
    this.lastActionMsg = msg;
    this.onToast(`💉 ${msg}`, 2600);
    this.onStateChange();
    return { ok: true, critter: c };
  }

  // 步骤 4-2：执行挂上输液瓶（严守门禁：未打针前禁止输液！~6.0 秒实时液面下降与药滴动画，100% 才完全康复）
  startIvDrip(bedIdx = null) {
    const c = this.getBedCritter(bedIdx);
    if (!c) {
      const msg = '护理床上还没有待输液的小家伙';
      this.lastActionMsg = msg;
      return { ok: false, reason: msg };
    }
    if (c.state === 'on_bed' || c.state === 'injecting') {
      const msg = '需先打一针消炎针，才能挂上输液瓶！';
      this.lastActionMsg = msg;
      this.onToast(`⚠️ ${msg}`, 3200);
      return { ok: false, reason: msg };
    }
    if (c.state !== 'injected') {
      const msg = c.state === 'dripping'
        ? `正在输液中 ${Math.round(c.dripProgress * 100)}%，输完才能出院游玩`
        : '已经输完液完全康复啦，可以点开继续去游玩！';
      this.lastActionMsg = msg;
      this.onToast(`💧 ${msg}`, 2800);
      return { ok: false, reason: msg };
    }
    c.state = 'dripping';
    c.dripProgress = 0;
    this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'dripping', { dripProgress: 0 });
    this._playNotes([[523.25, 0.10, 0], [659.25, 0.10, 0.12], [783.99, 0.14, 0.24]], 'triangle', 0.08);
    const msg = `已为${c.species.shortName}挂上营养恢复输液瓶，看着吊瓶药液一点点滴完吧～`;
    this.lastActionMsg = msg;
    this.onToast(`💧 ${msg}`, 3400);
    this.onStateChange();
    return { ok: true, critter: c };
  }

  // 步骤 5：完全康复后解锁「✨ 点开继续去游玩」（未达 recovered 严格拦截！）
  startPlayingWithRecovered(bedIdx = null, walkPos = null) {
    const c = this.getBedCritter(bedIdx);
    if (!c) {
      // 若护理床空着但有未康复的路上/怀抱小精灵，一律拦截
      const carried = this.getCarriedCritter();
      const msg = carried
        ? '它还在怀里未治疗康复，先放上医院护理床打针输液治好！'
        : '请先救治并等小家伙 100% 完全康复后再点开一起游玩！';
      this.lastActionMsg = msg;
      this.onToast(`⚠️ ${msg}`, 3200);
      return { ok: false, reason: msg };
    }
    if (c.state !== 'recovered') {
      let msg = '尚未完全康复，暂时不能点开游玩！';
      if (c.state === 'on_bed') msg = '还没打消炎针也没输液，必须先打针再输液至 100% 康复才能游玩！';
      else if (c.state === 'injecting') msg = '正在打消炎针中，打完针还需挂水输液至 100% 才能游玩！';
      else if (c.state === 'injected') msg = '已打针 · 必须继续挂水输液至 100% 才能完全康复游玩！';
      else if (c.state === 'dripping') msg = `正在输液中 ${Math.round(c.dripProgress * 100)}%，输完才能出院游玩！`;
      this.lastActionMsg = msg;
      this.onToast(`🔒 ${msg}`, 3200);
      return { ok: false, reason: msg };
    }

    // 若之前已有一只伴游伙伴，温柔送回自由玩耍
    const oldComp = this.getPlayingCompanion();
    if (oldComp) {
      oldComp.state = 'dismissed';
      oldComp.model.root.visible = false;
    }

    const bedIdxUsed = c.bedIdx;
    c.state = 'playing';
    c.bedIdx = -1;
    c.hp = 100;
    c.model.bandageGroup.visible = false;
    c.model.aidCrossGroup.visible = false;
    c.model.shadow.visible = true;
    c.model.root.scale.setScalar(0.95);
    c.spinTimer = 1.6;
    if (bedIdxUsed >= 0) {
      this.hospitalSys?.setRescueBedVisual(bedIdxUsed, 'idle', { dripProgress: 0 });
    }
    // 从护理床欢快跳下落在主角身旁安全位置
    const sx = walkPos ? walkPos.x : 209.2;
    const sz = walkPos ? walkPos.z + 1.2 : -14.2;
    const sy = this.getGroundY(sx, sz, walkPos ? walkPos.y : HOSPITAL_BOUNDS.floor1Y);
    c.x = sx; c.y = sy; c.z = sz;
    c.model.root.position.set(sx, sy, sz);
    // 出院 75 秒后自动刷新下一只路上受伤小家伙
    this.respawnTimer = 75.0;

    this._playNotes([[523.25, 0.11, 0], [659.25, 0.11, 0.10], [783.99, 0.12, 0.20], [1046.5, 0.30, 0.31]], 'triangle', 0.11);
    const msg = `✨ ${c.species.healthyName}欢快跳下护理床，现在正蹦跳着陪你逛蓬溪中学啦！`;
    this.lastActionMsg = msg;
    this.onToast(msg, 4200);
    this._rebuildPickables();
    this.onStateChange();
    return { ok: true, critter: c };
  }

  // 从已康复历史记录里重新呼唤一只康复伙伴伴游
  summonRecoveredHistory(speciesId, walkPos = null) {
    const spec = RESCUE_SPECIES.find((s) => s.id === speciesId);
    if (!spec) return false;
    const oldComp = this.getPlayingCompanion();
    if (oldComp) {
      oldComp.state = 'dismissed';
      oldComp.model.root.visible = false;
    }
    const model = buildRescueCritterModel(spec);
    model.bandageGroup.visible = false;
    model.aidCrossGroup.visible = false;
    model.shadow.visible = true;
    model.root.scale.setScalar(0.95);
    const sx = walkPos ? walkPos.x : 116.5;
    const sz = walkPos ? walkPos.z + 1.4 : -35.0;
    const sy = this.getGroundY(sx, sz, walkPos ? walkPos.y : 2.35);
    model.root.position.set(sx, sy, sz);
    this.root.add(model.root);
    const c = {
      uid: this.nextUid++,
      species: spec,
      spotId: 'history',
      spotName: '康复伴游',
      state: 'playing',
      hp: 100,
      injectProgress: 1,
      dripProgress: 1,
      bedIdx: -1,
      x: sx, y: sy, z: sz, yaw: 0,
      phase: 0, spinTimer: 1.2,
      model,
    };
    this.critters.push(c);
    this._rebuildPickables();
    this.onToast(`✨ ${spec.healthyName}又欢快地跑来陪你一起逛校园啦！`, 3200);
    this.onStateChange();
    return true;
  }

  releasePlayingCompanion() {
    const comp = this.getPlayingCompanion();
    if (!comp) return false;
    comp.state = 'dismissed';
    comp.model.root.visible = false;
    this._rebuildPickables();
    this.onToast(`🌿 ${comp.species.healthyName}开心地挥挥小手，去校园草坪自由玩耍啦！`, 3200);
    this.onStateChange();
    return true;
  }

  // 医院前台「📡 巡查路上是否有受伤小家伙」一键触发/定位
  patrolRoadInjured() {
    let road = this.getRoadInjuredList();
    if (!road.length) {
      this.spawnInjuredOnRoad();
      road = this.getRoadInjuredList();
    }
    const target = road[0];
    if (!target) return null;
    this.onToast(`📡 巡查发现：${target.species.injuredName}正在「${target.spotName}」等待救助！已为你标出位置～`, 4000);
    this.onStateChange();
    return target;
  }

  // 处理 3D 射线点击小精灵（未康复严禁游玩，弹出抱起/送医提示；已康复可互动跳跃）
  handlePickCritter(uid, walkPos) {
    const c = this.critters.find((x) => x.uid === uid);
    if (!c) return false;
    if (c.state === 'injured') {
      const dist = walkPos ? Math.hypot(c.x - walkPos.x, c.z - walkPos.z) : 99;
      if (dist < 8.5) {
        if (this.getCarriedCritter()) {
          this.pickUpCritter(uid, walkPos);
        } else {
          this.onToast(`🩹 ${c.species.injuredName}：它路上受伤了，先抱去街对面综合医院打针输液治好，完全康复后才能点开一起游玩！`, 4200);
        }
      } else {
        this.onToast(`🩹 走近「${c.spotName}」的${c.species.injuredName}，点「🤲 抱起来送去医院」护送去综合医院吧！`, 3600);
      }
      return true;
    }
    if (['on_bed', 'injecting', 'injected', 'dripping', 'recovered'].includes(c.state)) {
      this.onOpenRescuePanel();
      return true;
    }
    if (c.state === 'playing') {
      c.spinTimer = 1.4;
      this._playNotes([[783.99, 0.10, 0], [1046.5, 0.18, 0.10]], 'triangle', 0.09);
      this.onToast(`💛 ${c.species.healthyName}开心地转了个圈，超喜欢陪你一起逛蓬溪中学！`, 2800);
      return true;
    }
    return false;
  }

  // 每帧更新（动画、打针/输液进度、怀抱挂点跟随、贴地脉冲送医引导线、康复伴游防穿墙跟随、自动刷新）
  update(dt, walkOn, walkPos, walkAvatarYaw, isCleanHud = false) {
    const stepDt = Math.min(0.12, Math.max(0, dt || 0));
    this.clock += stepDt;

    // 1. 平滑更新主角怀抱双臂混合度
    const carried = this.getCarriedCritter();
    const wantCarry = (walkOn && carried) ? 1 : 0;
    this.carryPoseAmt += (wantCarry - this.carryPoseAmt) * Math.min(1, stepDt * 12);
    if (Math.abs(wantCarry - this.carryPoseAmt) < 0.005) this.carryPoseAmt = wantCarry;

    // 2. 自动补刷下一只路上受伤小家伙（出院约 75s 后）
    if (this.respawnTimer > 0) {
      this.respawnTimer -= stepDt;
      if (this.respawnTimer <= 0) {
        this.respawnTimer = 0;
        if (this.getRoadInjuredList().length < 2) {
          this.spawnInjuredOnRoad();
        }
      }
    }

    // 3. 怀抱送医贴地暖粉脉冲引导线（主角 → 医院大门 → 1F 护理床）
    if (walkOn && carried && walkPos && !isCleanHud) {
      this.guideGroup.visible = true;
      const insideHosp = this.hospitalSys && this.hospitalSys.isInsideBuilding(walkPos.x, walkPos.z);
      const goalX = insideHosp ? 209.2 : (HOSPITAL_BOUNDS.doorX - 1.5);
      const goalZ = insideHosp ? -14.8 : HOSPITAL_BOUNDS.doorZ;
      for (let i = 0; i < this.guideOrbs.length; i++) {
        const orb = this.guideOrbs[i];
        const t = ((i / this.guideOrbs.length) + (this.clock * 0.28)) % 1;
        const px = THREE.MathUtils.lerp(walkPos.x, goalX, t);
        const pz = THREE.MathUtils.lerp(walkPos.z, goalZ, t);
        const py = this.getGroundY(px, pz, walkPos.y) + 0.28 + Math.sin(this.clock * 5.2 + i * 0.7) * 0.08;
        orb.position.set(px, py, pz);
        const sc = (0.65 + 0.45 * Math.sin(t * Math.PI)) * (0.85 + 0.25 * Math.sin(this.clock * 6 + i));
        orb.scale.setScalar(sc);
      }
    } else {
      this.guideGroup.visible = false;
    }

    // 4. 更新每一只小精灵状态与实时 3D 动作
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      if (c.state === 'dismissed') continue;
      const rig = c.model.bodyRig;

      if (c.state === 'injured') {
        const gy = this.getGroundY(c.x, c.z);
        c.y = gy;
        c.model.root.position.set(c.x, gy, c.z);
        c.model.root.rotation.set(0, c.yaw, 0);
        c.model.root.scale.setScalar(1.0);
        // 虚弱微微歪坐 + 轻轻颤抖呼吸
        const shiver = Math.sin(this.clock * 11.5 + c.phase) * 0.025;
        const breath = 1 + Math.sin(this.clock * 2.2 + c.phase) * 0.035;
        rig.position.set(shiver * 0.35, -0.04, 0);
        rig.rotation.set(0.10, 0, 0.16 + shiver);
        rig.scale.set(1.02, 0.90 * breath, 1.02);
        c.model.bandageGroup.visible = true;

        // 急救红白微标：近距显示，远距自动淡出不挡全景
        const dist = walkPos ? Math.hypot(c.x - walkPos.x, c.z - walkPos.z) : 999;
        const showAid = !isCleanHud && (walkOn ? dist < 48 : dist < 72);
        c.model.aidCrossGroup.visible = showAid;
        if (showAid) {
          c.model.aidCrossGroup.position.y = (c.species.id === 'leaf_sprout' ? 0.98 : 1.18) + Math.sin(this.clock * 3.6 + c.phase) * 0.08;
          c.model.aidCrossGroup.rotation.y = this.clock * 1.6 + c.phase;
          const sPulse = 0.92 + 0.14 * Math.sin(this.clock * 5.2 + c.phase);
          c.model.aidCrossGroup.scale.setScalar(sPulse);
        }
      } else if (c.state === 'carried') {
        // 实时挂载到主角双臂胸前怀抱挂点，随主角走动、上下四级台地石梯、过斑马线平稳起伏！
        const anchor = this.getCarryAnchorPos();
        if (anchor) {
          c.x = anchor.x;
          c.y = anchor.y;
          c.z = anchor.z;
          c.model.root.position.set(anchor.x, anchor.y, anchor.z);
          c.model.root.rotation.set(0, walkAvatarYaw + Math.PI * 0.18, 0);
        } else if (walkPos) {
          const fx = Math.sin(walkAvatarYaw);
          const fz = Math.cos(walkAvatarYaw);
          c.x = walkPos.x + fx * 0.36;
          c.y = walkPos.y + 0.88;
          c.z = walkPos.z + fz * 0.36;
          c.model.root.position.set(c.x, c.y, c.z);
          c.model.root.rotation.set(0, walkAvatarYaw + Math.PI * 0.18, 0);
        }
        c.model.root.scale.setScalar(0.76);
        rig.position.set(0, Math.sin(this.clock * 3.4) * 0.015, 0);
        rig.rotation.set(-0.08, 0, 0.08 * Math.sin(this.clock * 2.1));
        rig.scale.set(1, 1, 1);
        c.model.bandageGroup.visible = true;
        c.model.aidCrossGroup.visible = false;
      } else if (c.state === 'on_bed') {
        const shiver = Math.sin(this.clock * 8.0 + c.phase) * 0.02;
        rig.position.set(0, 0, 0);
        rig.rotation.set(0.06, 0, 0.12 + shiver);
        rig.scale.set(1.02, 0.92 + Math.sin(this.clock * 2.4) * 0.03, 1.02);
        c.model.bandageGroup.visible = true;
        this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'on_bed', { dripProgress: 0 });
      } else if (c.state === 'injecting') {
        // ~2.5 秒打针过程
        c.injectProgress = Math.min(1, c.injectProgress + stepDt / 2.5);
        c.hp = Math.round(25 + c.injectProgress * 30);
        const wince = (c.injectProgress > 0.25 && c.injectProgress < 0.75) ? Math.sin(this.clock * 28) * 0.06 : 0;
        rig.position.set(wince * 0.4, 0.02 * Math.abs(wince), 0);
        rig.rotation.set(0.04, 0, 0.08 + wince);
        rig.scale.set(1, 0.96, 1);
        c.model.bandageGroup.visible = true;
        this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'injecting', {
          dripProgress: 0,
          injectProgress: c.injectProgress,
        });
        if (c.injectProgress >= 1) {
          c.state = 'injected';
          c.hp = 55;
          this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'injected', { dripProgress: 0, injectProgress: 1 });
          this._playNotes([[587.33, 0.12, 0], [880.0, 0.20, 0.12]], 'triangle', 0.09);
          this.onToast(`💉 消炎针打完啦（体力 55%）！请点击「💧 挂上输液瓶」继续输液至 100% 才能完全康复！`, 4000);
          this.onStateChange();
        }
      } else if (c.state === 'injected') {
        rig.position.set(0, 0, 0);
        rig.rotation.set(0.03, Math.sin(this.clock * 1.4) * 0.08, 0.04);
        rig.scale.set(1, 0.98 + Math.sin(this.clock * 2.2) * 0.025, 1);
        c.model.bandageGroup.visible = true;
        this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'injected', { dripProgress: 0 });
      } else if (c.state === 'dripping') {
        // ~6.0 秒实时挂水输液过程（液面下降 + 滴壶晶莹药滴 + 体力 55% → 100%）
        const prevPct = Math.floor(c.dripProgress * 20);
        c.dripProgress = Math.min(1, c.dripProgress + stepDt / 6.0);
        c.hp = Math.min(99, Math.round(55 + c.dripProgress * 45));
        const calm = 1 + Math.sin(this.clock * 2.0) * 0.03;
        rig.position.set(0, 0.015 * Math.sin(this.clock * 2.0), 0);
        rig.rotation.set(0, Math.sin(this.clock * 1.1) * 0.10, 0);
        rig.scale.set(1, calm, 1);
        c.model.bandageGroup.visible = true;
        this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'dripping', { dripProgress: c.dripProgress });
        const curPct = Math.floor(c.dripProgress * 20);
        if (curPct !== prevPct) this.onStateChange();
        if (c.dripProgress >= 1) {
          c.state = 'recovered';
          c.hp = 100;
          c.dripProgress = 1;
          c.model.bandageGroup.visible = false; // 康复瞬间创可贴与绷带自动消失！
          this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'recovered', { dripProgress: 1 });
          this.persisted.recoveredCount = (this.persisted.recoveredCount || 0) + 1;
          if (!this.persisted.recoveredHistory.includes(c.species.id)) {
            this.persisted.recoveredHistory.push(c.species.id);
          }
          this._saveState();
          this._playNotes([
            [523.25, 0.12, 0.00],
            [659.25, 0.12, 0.11],
            [783.99, 0.14, 0.22],
            [1046.50, 0.36, 0.34],
            [1318.51, 0.42, 0.48],
          ], 'triangle', 0.12);
          this.onToast(`✅ ${c.species.healthyName}已 100% 完全康复！快点「✨ 点开继续去游玩」带它去校园里撒欢吧！`, 4800);
          this.onStateChange();
        }
      } else if (c.state === 'recovered') {
        // 100% 完全康复：在护理床上欢快原地起跳！
        const hop = Math.abs(Math.sin(this.clock * 5.2 + c.phase)) * 0.22;
        rig.position.set(0, hop, 0);
        rig.rotation.set(0, Math.sin(this.clock * 2.6) * 0.32, Math.sin(this.clock * 5.2) * 0.08);
        rig.scale.set(1 + hop * 0.12, 1.02 - hop * 0.08, 1 + hop * 0.12);
        c.model.bandageGroup.visible = false;
        this.hospitalSys?.setRescueBedVisual(c.bedIdx, 'recovered', { dripProgress: 1 });
      } else if (c.state === 'playing') {
        // 出院伴游：蹦跳紧跟主角逛校园（内置防穿墙避障 + 四级台地贴坡 + 开心转圈）
        c.model.bandageGroup.visible = false;
        c.model.aidCrossGroup.visible = false;
        c.model.shadow.visible = true;
        let moving = false;
        if (walkOn && walkPos) {
          // 目标落点：主角右前侧肩并肩约 1.65m（第三人称视野清晰可见，绝不被主角背影或底部栏遮挡！）
          const rightX = Math.cos(walkAvatarYaw);
          const rightZ = -Math.sin(walkAvatarYaw);
          const fwdX = Math.sin(walkAvatarYaw);
          const fwdZ = Math.cos(walkAvatarYaw);
          const tx = walkPos.x + fwdX * 0.95 + rightX * 1.35;
          const tz = walkPos.z + fwdZ * 0.95 + rightZ * 1.35;
          const dx = tx - c.x;
          const dz = tz - c.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 18.0) {
            // 主角跨楼层或传送太远时，优雅跃迁至主角身边
            c.x = tx;
            c.z = tz;
            c.y = this.getGroundY(c.x, c.z, walkPos.y);
          } else if (dist > 0.75) {
            moving = true;
            const spd = Math.min(10.5, 3.6 + dist * 1.25);
            const step = Math.min(dist, spd * stepDt);
            const nx = c.x + (dx / dist) * step;
            const nz = c.z + (dz / dist) * step;
            const res = this.resolveWalkPos(c.x, c.z, nx, nz);
            c.x = res.x;
            c.z = res.z;
            c.y = this.getGroundY(c.x, c.z, walkPos.y);
            const wantYaw = Math.atan2(dx, dz);
            let yd = wantYaw - c.yaw;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            c.yaw += yd * Math.min(1, stepDt * 8.5);
          } else {
            // 停下时面向主角微笑摇晃
            const wantYaw = Math.atan2(walkPos.x - c.x, walkPos.z - c.z);
            let yd = wantYaw - c.yaw;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            c.yaw += yd * Math.min(1, stepDt * 5.0);
          }
        }
        c.model.root.position.set(c.x, c.y, c.z);
        if (c.spinTimer > 0) {
          c.spinTimer = Math.max(0, c.spinTimer - stepDt);
          const hop = Math.abs(Math.sin(this.clock * 9.0)) * 0.28;
          rig.position.set(0, hop, 0);
          c.model.root.rotation.set(0, c.yaw + (1.6 - c.spinTimer) * 5.5, 0);
        } else if (moving) {
          const hop = Math.abs(Math.sin(this.clock * 10.5 + c.phase)) * 0.20;
          rig.position.set(0, hop, 0);
          rig.rotation.set(0.08, 0, Math.sin(this.clock * 10.5 + c.phase) * 0.09);
          c.model.root.rotation.set(0, c.yaw, 0);
        } else {
          const idleHop = Math.max(0, Math.sin(this.clock * 3.8 + c.phase)) * 0.06;
          rig.position.set(0, idleHop, 0);
          rig.rotation.set(0, Math.sin(this.clock * 2.0) * 0.14, 0);
          c.model.root.rotation.set(0, c.yaw, 0);
        }
        rig.scale.set(1, 1, 1);
      }
    }
  }

  getDebugSnapshot(walkPos = null) {
    const focus = this.getFocusCritter(walkPos);
    const carried = this.getCarriedCritter();
    const onBed = this.getBedCritter();
    const comp = this.getPlayingCompanion();
    return {
      state: focus ? focus.state : 'idle',
      focusUid: focus ? focus.uid : null,
      focusName: focus ? (focus.state === 'recovered' || focus.state === 'playing' ? focus.species.healthyName : focus.species.injuredName) : '',
      hp: focus ? focus.hp : 0,
      injectProgress: focus ? Number(focus.injectProgress.toFixed(3)) : 0,
      dripProgress: focus ? Number(focus.dripProgress.toFixed(3)) : 0,
      bandageVisible: focus ? Boolean(focus.model.bandageGroup.visible) : false,
      canPlay: this.canCritterPlay(onBed || focus),
      isCarrying: Boolean(carried),
      carryPoseAmt: Number(this.carryPoseAmt.toFixed(3)),
      playingCompanion: Boolean(comp),
      companionName: comp ? comp.species.healthyName : '',
      companionPos: comp ? { x: Number(comp.x.toFixed(2)), y: Number(comp.y.toFixed(2)), z: Number(comp.z.toFixed(2)) } : null,
      recoveredCount: this.persisted.recoveredCount || 0,
      recoveredHistory: [...(this.persisted.recoveredHistory || [])],
      roadInjured: this.getRoadInjuredList().map((c) => ({
        uid: c.uid,
        name: c.species.injuredName,
        spotId: c.spotId,
        spotName: c.spotName,
        x: Number(c.x.toFixed(2)),
        y: Number(c.y.toFixed(2)),
        z: Number(c.z.toFixed(2)),
        hp: c.hp,
        canPlay: false,
      })),
      roadSpots: this.roadSpots.map((s) => ({
        id: s.id,
        name: s.name,
        x: Number(s.x.toFixed(2)),
        y: Number(s.y.toFixed(2)),
        z: Number(s.z.toFixed(2)),
        blocked: this.isPointBlocked(s.x, s.z, 0.50),
      })),
      bedSlots: (this.hospitalSys?.rescueBeds || []).map((b, idx) => {
        const bc = this.getBedCritter(idx);
        return {
          id: b.id,
          name: b.name,
          x: b.x,
          y: b.y,
          z: b.z,
          visualState: b.visualState,
          occupied: Boolean(bc),
          critterState: bc ? bc.state : 'empty',
          dripProgress: bc ? Number(bc.dripProgress.toFixed(3)) : 0,
        };
      }),
      lastActionMsg: this.lastActionMsg,
    };
  }
}
