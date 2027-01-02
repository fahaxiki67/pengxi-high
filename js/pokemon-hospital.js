// 蓬溪中学正门对面（紧邻「零食有鸣」南侧）· 大型双层综合医院（神奇宝贝治疗中心 + 学生校医诊疗部）
// 占地 38m × 24m（912㎡，双层建面 ~1,824㎡），总高 12.6m（标志性经典珊瑚红圆拱屋顶 + 发光精灵球/红十字双徽章）
// 1F：经典神奇宝贝治疗中心（中央红白精灵球地徽、弧形主治疗前台、6槽位全息恢复机、乔伊风护士、吉利蛋风助手、PC终端、观察温箱）+ 学生急诊分诊台 & 校医护士
// 2F：挑空玻璃中庭（俯瞰1F治疗大厅）+ 学生综合病房（4病床+校医医生+配药台）+ 神奇宝贝VIP特护康复舱 + 观景走廊
// 双路径上下楼：实心双跑折返无障碍大楼梯（连续坡度 100% 可步走）+ 透明玻璃观光电梯（一键直达）
// 性能红线：全栋仅新增 1 张紧凑门头招牌纹理，其余全部纯色/顶点色共享材质与合批几何体，严守手机微信端 < 90 纹理红线。
import * as THREE from 'three';
import { makePerson, poseGuide } from './people.js?v=44';
import { SculptBatch, makeSoftFootShadow } from './childhood-mascots.js?v=44';

export const HOSPITAL_STORAGE_KEY = 'pengxi_hospital_v1';

export const HOSPITAL_BOUNDS = {
  minX: 197.0,
  maxX: 221.0,
  minZ: -24.0,
  maxZ: 14.0,
  floor1Y: 0.59,
  floor2Y: 5.55,
  midLandingY: 3.07,
  roofY: 10.10,
  doorX: 197.0,
  doorZ: -5.0,
  doorHalfW: 2.3,
  centerX: 209.0,
  centerZ: -5.0,
  // 电梯轿厢位置（西侧偏南）
  elevX: 199.6,
  elevZ: 4.8,
  // 双跑楼梯井区域（东南角）
  stairMinX: 205.5,
  stairMaxX: 219.8,
  stairMinZ: 7.6,
  stairMaxZ: 13.4,
};

export const STUDENT_TREATMENTS = [
  {
    id: 'scrape',
    icon: '🩹',
    name: '操场擦伤清创包扎',
    dept: '1F 急诊分诊',
    desc: '打球或跑步摔破膝盖？护士轻柔碘伏消毒，贴上透气创可贴。',
    toast: '🩹 校医护士已为你用温和碘伏消毒并包扎好伤口，元气满满！',
    buff: '贴心创可贴守护中',
  },
  {
    id: 'fever',
    icon: '🌡️',
    name: '感冒发烧测温退热',
    dept: '2F 学生内科',
    desc: '测体温、喝一杯暖融融的温水冲剂，在2楼阳光病床小憩片刻。',
    toast: '🌡️ 体温恢复 36.5℃ 正常！喝完暖暖的退热饮，整个人轻松多啦～',
    buff: '清凉退热贴守护中',
  },
  {
    id: 'eyes',
    icon: '👁️',
    name: '晚自习护眼舒缓',
    dept: '2F 五官校医室',
    desc: '刷题太久眼睛酸涩？滴上清凉舒缓眼药水，远眺窗外凤凰山绿意。',
    toast: '👁️ 滴完清凉护眼液并远眺凤凰山，双眼瞬间明亮清晰！',
    buff: '明眸护眼状态',
  },
  {
    id: 'full_check',
    icon: '✨',
    name: '蓬中元气全套体检',
    dept: '双科联合体检',
    desc: '身高体重、心肺听诊加维生素补给，瞬间恢复 100% 青春活力！',
    toast: '✨ 全套体检全优通过！校医为你盖上「健康元气章」，活力 100%！',
    buff: '100% 满血元气祝福',
  },
];

function makeMat(hex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.06,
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
  if (opts.tag) m.userData.hospitalPick = opts.tag;
  parent.add(m);
  return m;
}

function addCyl(parent, x, y, z, rt, rb, h, mat, opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opts.seg ?? 14), mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.cast ?? false;
  m.receiveShadow = opts.receive ?? true;
  if (opts.tag) m.userData.hospitalPick = opts.tag;
  parent.add(m);
  return m;
}

// 全栋唯一 1 张门头招牌贴图（电脑 1024×192，手机 512×96）
function makeHospitalSignTexture(isMobile) {
  const c = document.createElement('canvas');
  c.width = isMobile ? 512 : 1024;
  c.height = isMobile ? 96 : 192;
  const ctx = c.getContext('2d');
  const s = c.width / 1024;
  ctx.scale(s, s);

  // 经典宝可梦中心珊瑚红底 + 顶部与底部纯白医疗边条
  ctx.fillStyle = '#E64646';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 178, 1024, 14);

  // 左侧红十字医疗白徽章
  ctx.save();
  ctx.translate(106, 96);
  ctx.scale(0.68, 1.0);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E63946';
  ctx.fillRect(-16, -42, 32, 84);
  ctx.fillRect(-42, -16, 84, 32);
  ctx.restore();

  // 中央主副标题（水平轻微预压缩适配 36m 宽挑檐）
  ctx.save();
  ctx.translate(512, 86);
  ctx.scale(0.68, 1.0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 72px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#9E1E24';
  ctx.strokeText('蓬溪综合医院 · 神奇宝贝治疗中心', 0, -10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('蓬溪综合医院 · 神奇宝贝治疗中心', 0, -10);

  ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#FFE8E8';
  ctx.fillText('1F 宝可梦中心 · 乔伊护士站 & 学生急诊   |   2F 学生综合病房 · 宝可梦特护康复', 0, 52);
  ctx.restore();

  // 右侧经典精灵球徽标
  ctx.save();
  ctx.translate(918, 96);
  ctx.scale(0.68, 1.0);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D62828';
  ctx.beginPath();
  ctx.arc(0, 0, 54, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22262E';
  ctx.fillRect(-56, -7, 112, 14);
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobile ? 2 : 4;
  return tex;
}

// 零纹理 3D 吉利蛋风粉圆护士助手雕塑（站在1F主治乔伊护士身旁！）
function buildChanseyHelperSculpt() {
  const root = new THREE.Group();
  root.name = 'hospital_chansey_helper';
  root.add(makeSoftFootShadow(0.48));

  const rig = new THREE.Group();
  root.add(rig);

  const b = new SculptBatch();
  const PINK = 0xF7B2C4;
  const PINK_SH = 0xE591A8;
  const PINK_TIP = 0xDF7A96;
  const POUCH = 0xFAD3DF;
  const EGG = 0xFFF9EE;
  const FOOT = 0xE07A94;
  const EYE = 0x1F242C;
  const WHITE = 0xFFFFFF;
  const RED = 0xE53935;

  // 圆滚滚鸡蛋形粉身躯
  const body = new THREE.SphereGeometry(0.46, 20, 14);
  body.scale(1.02, 1.16, 0.94);
  body.translate(0, 0.56, 0);
  b.addGrad(body, PINK_SH, PINK, 0.08, 1.08);

  // 肚子前方口袋 + 暖白小蛋
  const pouch = new THREE.SphereGeometry(0.28, 14, 10);
  pouch.scale(1.08, 0.72, 0.55);
  pouch.translate(0, 0.36, 0.35);
  b.add(pouch, POUCH);

  const egg = new THREE.SphereGeometry(0.15, 14, 12);
  egg.scale(0.92, 1.22, 0.88);
  egg.translate(0, 0.44, 0.42);
  b.add(egg, EGG);

  // 两侧三绺经典粉耳羽
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const ear = new THREE.SphereGeometry(0.11 - k * 0.014, 10, 8);
      ear.scale(1.9, 0.55, 0.65);
      ear.rotateZ(s * (0.28 - k * 0.32));
      ear.translate(s * (0.48 + k * 0.02), 0.78 - k * 0.12, 0.02);
      b.add(ear, k === 2 ? PINK_TIP : PINK);
    }
    // 小短手
    const arm = new THREE.SphereGeometry(0.11, 10, 8);
    arm.scale(1.15, 0.75, 0.85);
    arm.translate(s * 0.40, 0.52, 0.22);
    b.add(arm, PINK_SH);
    // 圆脚掌
    const foot = new THREE.SphereGeometry(0.14, 10, 8);
    foot.scale(0.95, 0.52, 1.45);
    foot.translate(s * 0.20, 0.07, 0.08);
    b.add(foot, FOOT);
    // 笑眯眯黑豆眼 + 高光
    const eye = new THREE.SphereGeometry(0.044, 10, 8);
    eye.translate(s * 0.14, 0.78, 0.38);
    b.add(eye, EYE);
    const hl = new THREE.SphereGeometry(0.015, 8, 6);
    hl.translate(s * 0.13, 0.80, 0.42);
    b.add(hl, WHITE);
    // 粉红腮红
    const cheek = new THREE.SphereGeometry(0.048, 8, 6);
    cheek.scale(1.2, 0.65, 0.4);
    cheek.translate(s * 0.23, 0.71, 0.36);
    b.add(cheek, 0xF07B9B);
  }

  // 头顶可爱迷你白底红十字护士帽
  const cap = new THREE.BoxGeometry(0.32, 0.18, 0.12);
  cap.translate(0, 1.13, 0.04);
  b.add(cap, WHITE);
  const crV = new THREE.BoxGeometry(0.042, 0.11, 0.025);
  crV.translate(0, 1.13, 0.105);
  b.add(crV, RED);
  const crH = new THREE.BoxGeometry(0.11, 0.042, 0.025);
  crH.translate(0, 1.13, 0.105);
  b.add(crH, RED);

  b.mount(rig);
  return { root, rig };
}

// 零纹理微型休息宝可梦（放在1F透明观察温箱与2F康复舱内休养）
function buildRestingMon(colorHex, accentHex) {
  const g = new THREE.Group();
  const mat1 = makeMat(colorHex, { roughness: 0.55 });
  const mat2 = makeMat(accentHex, { roughness: 0.55 });
  const eyeM = makeMat(0x1E2228, { roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat1);
  body.scale.set(1.15, 0.82, 1.25);
  body.position.set(0, 0.22, 0);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mat1);
  head.position.set(0, 0.34, 0.22);
  g.add(head);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 8), mat2);
    ear.position.set(s * 0.12, 0.50, 0.20);
    ear.rotation.z = -s * 0.28;
    g.add(ear);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.02), eyeM);
    eye.position.set(s * 0.075, 0.36, 0.39);
    g.add(eye);
  }
  return g;
}

export class PengxiHospitalSystem {
  constructor(opts = {}) {
    this.campus = opts.campus;
    this.isMobile = Boolean(opts.isMobile);
    this.isMuted = opts.isMuted || (() => false);
    this.onToast = opts.onToast || (() => {});
    this.onStateChange = opts.onStateChange || (() => {});
    this.getPokemonList = opts.getPokemonList || (() => []);
    this.onHealPokemonAll = opts.onHealPokemonAll || (() => {});

    this.root = new THREE.Group();
    this.root.name = 'pengxiHospitalSystem';
    this.root.userData.noBatch = true;
    this.campus.add(this.root);

    this.pickables = [];
    this.door = { open: false, amt: 0, leftMesh: null, rightMesh: null };
    this.healAnim = { active: false, timer: 0, duration: 3.4, slotBalls: [], glowRings: [] };
    this.studentHealFx = { active: false, timer: 0, group: null, orbs: [] };
    this.elevCar = null;
    this.elevTargetFloor = 1;
    this.elevCurY = HOSPITAL_BOUNDS.floor1Y;
    this.ambulanceLights = [];
    this.jennyLights = [];
    this.nurses = [];
    this.chansey = null;
    this.restingMons = [];
    this.rescueBeds = [];
    this.rescueNurse = null;
    this.audioCtx = null;
    this.clock = 0;

    this.persisted = this._loadState();

    this._buildMaterials();
    this._buildExteriorAndShell();
    this._buildFloor1PokemonCenter();
    this._buildFloor1RescueNursingZone();
    this._buildFloor1EmergencyAndStairs();
    this._buildFloor2WardsAndRehab();
    this._buildAmbulance();
    this._buildOfficerJennyPatrol();
    this._buildStudentHealFx();
  }

  _loadState() {
    const def = {
      studentHp: 100,
      studentBuff: '',
      studentTreatCount: 0,
      pokemonHealCount: 0,
      lastTreatText: '',
    };
    try {
      const raw = JSON.parse(localStorage.getItem(HOSPITAL_STORAGE_KEY) || '{}');
      return { ...def, ...raw };
    } catch (_) {
      return def;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(HOSPITAL_STORAGE_KEY, JSON.stringify(this.persisted));
    } catch (_) {}
  }

  _registerPick(mesh, tag) {
    if (!mesh) return mesh;
    mesh.userData.hospitalPick = tag;
    this.pickables.push(mesh);
    return mesh;
  }

  _playNotes(notes, dur = 0.14, type = 'triangle', gainVal = 0.11, gap = 0.16) {
    if (this.isMuted()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const now = this.audioCtx.currentTime;
      notes.forEach((entry, idx) => {
        const freq = Array.isArray(entry) ? entry[0] : entry;
        const d = Array.isArray(entry) ? entry[1] : dur;
        const t0 = Array.isArray(entry) && entry[2] !== undefined ? now + entry[2] : now + idx * gap;
        const osc = this.audioCtx.createOscillator();
        const g = this.audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(gainVal, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        osc.connect(g).connect(this.audioCtx.destination);
        osc.start(t0);
        osc.stop(t0 + d + 0.03);
      });
    } catch (_) {}
  }

  // 经典宝可梦中心五音治愈旋律（叮-叮-叮-叮-咚！）
  playPokemonHealJingle() {
    this._playNotes([
      [987.77, 0.16, 0.00], // B5
      [987.77, 0.16, 0.22], // B5
      [987.77, 0.16, 0.44], // B5
      [783.99, 0.18, 0.66], // G5
      [1318.51, 0.48, 0.90], // E6
    ], 0.18, 'triangle', 0.12);
  }

  playStudentHealJingle() {
    this._playNotes([
      [523.25, 0.14, 0.00],
      [659.25, 0.14, 0.14],
      [783.99, 0.16, 0.28],
      [1046.50, 0.34, 0.44],
    ], 0.15, 'sine', 0.10);
  }

  _buildMaterials() {
    const signTex = makeHospitalSignTexture(this.isMobile);
    this.m = {
      wallWhite: makeMat(0xF8F9FB, { roughness: 0.72 }),
      wallWarm: makeMat(0xF4EFEA, { roughness: 0.78 }),
      coralRed: makeMat(0xE64646, { roughness: 0.48, metalness: 0.08 }),
      coralSoft: makeMat(0xF48B8E, { roughness: 0.56 }),
      roofRed: makeMat(0xDC3E42, { roughness: 0.44, metalness: 0.10 }),
      floor1: makeMat(0xF7ECEC, { roughness: 0.80 }),
      floor2: makeMat(0xECF3F6, { roughness: 0.78 }),
      tileMint: makeMat(0xD8EFEA, { roughness: 0.75 }),
      woodWarm: makeMat(0xCFA378, { roughness: 0.68 }),
      metalSilver: makeMat(0xCDD5DE, { roughness: 0.30, metalness: 0.72 }),
      darkFrame: makeMat(0x2B333E, { roughness: 0.46, metalness: 0.35 }),
      glass: makeMat(0xB8E2F2, { roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.36 }),
      glassDoor: makeMat(0xCCEAF6, { roughness: 0.10, metalness: 0.18, transparent: true, opacity: 0.44 }),
      glassGreen: makeMat(0x98F0D0, { roughness: 0.15, metalness: 0.12, transparent: true, opacity: 0.34, emissive: 0x26C485, emissiveIntensity: 0.25 }),
      crossRed: makeMat(0xE52B34, { roughness: 0.38, emissive: 0xC81D25, emissiveIntensity: 0.35 }),
      glowWhite: makeMat(0xFFFDF8, { roughness: 0.25, emissive: 0xFFF4E0, emissiveIntensity: 0.55 }),
      glowCyan: makeMat(0x52D1FF, { roughness: 0.22, emissive: 0x35B8F2, emissiveIntensity: 0.65 }),
      glowGold: makeMat(0xFFE066, { roughness: 0.22, emissive: 0xFFC233, emissiveIntensity: 0.85 }),
      bedSheet: makeMat(0xE4F1FA, { roughness: 0.85 }),
      bedBlanket: makeMat(0x7AB5D6, { roughness: 0.82 }),
      curtain: makeMat(0xCFEAE6, { roughness: 0.86, transparent: true, opacity: 0.78 }),
      sofaRed: makeMat(0xDF646A, { roughness: 0.76 }),
      plantGreen: makeMat(0x4F9B5A, { roughness: 0.78 }),
      signMat: makeMat(0xFFFFFF, { map: signTex, roughness: 0.36, emissive: 0xFFFFFF, emissiveIntensity: 0.28 }),
    };
  }

  _buildExteriorAndShell() {
    const B = HOSPITAL_BOUNDS;
    const w = B.maxX - B.minX; // 24m
    const d = B.maxZ - B.minZ; // 38m
    const cx = B.centerX;      // 209
    const cz = B.centerZ;      // -5
    const f1 = B.floor1Y;      // 0.59
    const f2 = B.floor2Y;      // 5.55
    const hTotal = B.roofY - f1; // 9.51m

    // 稳固基座台阶 + 门前迎宾无障碍坡道地垫
    addBox(this.root, cx, f1 - 0.14, cz, w + 1.2, 0.28, d + 1.2, this.m.darkFrame, { receive: true });
    addBox(this.root, cx, f1 - 0.02, cz, w, 0.06, d, this.m.floor1, { receive: true });
    // 门前红白引导垫（x=194.2..197.0, z=-8.2..-1.8）
    addBox(this.root, 195.6, f1 - 0.03, B.doorZ, 2.9, 0.06, 6.4, this.m.wallWarm);
    addBox(this.root, 196.1, f1 + 0.005, B.doorZ, 1.8, 0.02, 4.4, this.m.coralSoft);

    // 三面实体外墙（北墙、南墙、东墙），带二层观景长窗开口感装饰框
    // 北墙 (z = -24)
    addBox(this.root, cx, f1 + hTotal / 2, B.minZ, w, hTotal, 0.34, this.m.wallWhite);
    // 南墙 (z = +14)
    addBox(this.root, cx, f1 + hTotal / 2, B.maxZ, w, hTotal, 0.34, this.m.wallWhite);
    // 东墙 (x = 221)
    addBox(this.root, B.maxX, f1 + hTotal / 2, cz, 0.34, hTotal, d, this.m.wallWhite);

    // 西立面（面向学苑路与蓬溪中学）：一层落地大橱窗 + 中央 4.6m 自动双开门，二层全景蓝灰玻璃幕墙
    const doorMinZ = B.doorZ - B.doorHalfW; // -7.3
    const doorMaxZ = B.doorZ + B.doorHalfW; // -2.7
    // 一层西墙南北两侧矮墙裙 + 玻璃大窗
    const northLen = doorMinZ - B.minZ; // 16.7m
    const northCZ = (B.minZ + doorMinZ) / 2; // -15.65
    addBox(this.root, B.minX, f1 + 0.45, northCZ, 0.28, 0.90, northLen, this.m.wallWhite);
    addBox(this.root, B.minX, f1 + 2.75, northCZ, 0.14, 3.70, northLen - 0.5, this.m.glass);
    // 窗棂立柱
    for (let z = B.minZ + 3.2; z < doorMinZ - 1.2; z += 4.2) {
      addBox(this.root, B.minX, f1 + 2.4, z, 0.24, 4.8, 0.22, this.m.wallWhite);
    }

    const southLen = B.maxZ - doorMaxZ; // 16.7m
    const southCZ = (doorMaxZ + B.maxZ) / 2; // 5.65
    addBox(this.root, B.minX, f1 + 0.45, southCZ, 0.28, 0.90, southLen, this.m.wallWhite);
    addBox(this.root, B.minX, f1 + 2.75, southCZ, 0.14, 3.70, southLen - 0.5, this.m.glass);
    for (let z = doorMaxZ + 3.2; z < B.maxZ - 1.2; z += 4.2) {
      addBox(this.root, B.minX, f1 + 2.4, z, 0.24, 4.8, 0.22, this.m.wallWhite);
    }

    // 入口门头实心门斗 + 两侧珊瑚红装饰柱 + 顶部门梁 + 经典宝可梦中心立体红白「P」字门牌
    addBox(this.root, B.minX - 0.35, f1 + 2.4, doorMinZ - 0.18, 0.88, 4.8, 0.36, this.m.coralRed);
    addBox(this.root, B.minX - 0.35, f1 + 2.4, doorMaxZ + 0.18, 0.88, 4.8, 0.36, this.m.coralRed);
    addBox(this.root, B.minX - 0.55, f1 + 4.35, B.doorZ, 1.45, 0.72, B.doorHalfW * 2 + 1.4, this.m.coralRed);
    addBox(this.root, B.minX - 1.28, f1 + 4.35, B.doorZ, 0.08, 0.52, B.doorHalfW * 2 + 1.0, this.m.glowWhite);
    // 门头中央立体「P」字经典宝可梦中心徽章（白底圆牌 + 鲜红立体 P 字）
    const pBadge = new THREE.Group();
    pBadge.position.set(B.minX - 1.38, f1 + 4.35, B.doorZ);
    addCyl(pBadge, 0, 0, 0, 0.72, 0.72, 0.14, this.m.glowWhite, { rz: Math.PI / 2, seg: 22 });
    addBox(pBadge, -0.09, 0.0, -0.22, 0.08, 0.82, 0.14, this.m.coralRed);
    addBox(pBadge, -0.09, 0.34, 0.04, 0.08, 0.14, 0.44, this.m.coralRed);
    addBox(pBadge, -0.09, 0.02, 0.04, 0.08, 0.14, 0.44, this.m.coralRed);
    addBox(pBadge, -0.09, 0.18, 0.24, 0.08, 0.44, 0.14, this.m.coralRed);
    this.root.add(pBadge);

    // 4.6m 自动感应玻璃双开门（可点击/按 E 滑开）
    const leafW = B.doorHalfW - 0.05; // 2.25m
    const buildDoorLeaf = (zCenter) => {
      const g = new THREE.Group();
      g.position.set(B.minX, f1, zCenter);
      const pane = addBox(g, 0, 1.98, 0, 0.10, 3.88, leafW, this.m.glassDoor, { tag: 'hospital_door' });
      this._registerPick(pane, 'hospital_door');
      addBox(g, 0, 3.92, 0, 0.16, 0.10, leafW + 0.04, this.m.metalSilver, { tag: 'hospital_door' });
      addBox(g, 0, 0.08, 0, 0.16, 0.14, leafW + 0.04, this.m.metalSilver, { tag: 'hospital_door' });
      // 珊瑚红装饰防撞腰线
      addBox(g, -0.06, 1.32, 0, 0.03, 0.14, leafW - 0.1, this.m.coralRed, { tag: 'hospital_door' });
      this.root.add(g);
      return g;
    };
    this.door.leftMesh = buildDoorLeaf(B.doorZ - B.doorHalfW / 2);
    this.door.rightMesh = buildDoorLeaf(B.doorZ + B.doorHalfW / 2);
    // 门侧透明感应点击热区（更易点击开门）
    const doorHit = addBox(this.root, B.minX - 0.18, f1 + 2.0, B.doorZ, 0.65, 3.8, B.doorHalfW * 2, makeMat(0xffffff, { transparent: true, opacity: 0.001 }), { receive: false });
    this._registerPick(doorHit, 'hospital_door');

    // 层间洁白与珊瑚红双色外挑腰线（高度 y = 5.42）
    addBox(this.root, cx - 0.3, f2 - 0.12, cz, w + 1.1, 0.48, d + 0.9, this.m.wallWhite);
    addBox(this.root, B.minX - 0.88, f2 - 0.12, cz, 0.16, 0.24, d + 0.92, this.m.coralRed);

    // 二层西立面全景玻璃幕墙（可以望见校园全景！）
    addBox(this.root, B.minX, f2 + 0.48, cz, 0.28, 0.96, d, this.m.wallWhite);
    addBox(this.root, B.minX, f2 + 2.55, cz, 0.14, 3.2, d - 0.6, this.m.glass);
    for (let z = B.minZ + 3.8; z < B.maxZ - 2; z += 4.8) {
      addBox(this.root, B.minX, f2 + 2.3, z, 0.26, 4.4, 0.24, this.m.wallWhite);
    }

    // 屋顶楼板 + 经典宝可梦中心标志性巨型珊瑚红拱形屋顶！
    addBox(this.root, cx, B.roofY, cz, w + 1.2, 0.38, d + 1.2, this.m.wallWhite);
    // 珊瑚红大圆拱顶（沿 Z 轴横向延伸的半圆拱壳，从操场与教学楼一眼醒目！）
    const domeGeo = new THREE.CylinderGeometry(7.2, 7.2, d - 3.6, 22, 1, false, 0, Math.PI);
    domeGeo.rotateX(Math.PI / 2);
    domeGeo.rotateZ(Math.PI / 2);
    domeGeo.scale(1.45, 0.34, 1.0);
    const domeMesh = new THREE.Mesh(domeGeo, this.m.roofRed);
    domeMesh.position.set(cx, B.roofY + 0.12, cz);
    domeMesh.castShadow = true;
    domeMesh.receiveShadow = true;
    this.root.add(domeMesh);

    // 拱顶正面中央发光巨型「精灵球 + 医疗红十字」3D 屋顶地标牌（面向 -X 学校方向）
    const crest = new THREE.Group();
    crest.position.set(B.minX - 0.55, B.roofY + 1.35, B.doorZ);
    this.root.add(crest);
    // 白色发光圆形底座
    addCyl(crest, 0, 0, 0, 2.35, 2.35, 0.38, this.m.glowWhite, { rz: Math.PI / 2, seg: 24 });
    // 上半红弧环
    const crestTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.05, 0.44, 24, 1, false, 0, Math.PI),
      this.m.coralRed
    );
    crestTop.rotation.set(0, Math.PI / 2, Math.PI / 2);
    crestTop.position.set(-0.04, 0, 0);
    crest.add(crestTop);
    // 赤道深灰横条 + 中心红十字医疗徽标
    addBox(crest, -0.06, 0, 0, 0.46, 0.32, 4.18, this.m.darkFrame);
    addCyl(crest, -0.10, 0, 0, 0.88, 0.88, 0.46, this.m.glowWhite, { rz: Math.PI / 2, seg: 20 });
    addBox(crest, -0.35, 0, 0, 0.10, 1.05, 0.34, this.m.crossRed);
    addBox(crest, -0.35, 0, 0, 0.10, 0.34, 1.05, this.m.crossRed);

    // 西立面巨幅发光招牌灯箱（使用全栋唯一 1 张 CanvasTexture！）
    addBox(this.root, B.minX - 0.72, B.roofY - 0.55, cz, 0.46, 1.88, d - 1.4, this.m.coralRed);
    const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(d - 2.0, 1.66), this.m.signMat);
    signPlane.position.set(B.minX - 0.98, B.roofY - 0.55, cz);
    signPlane.rotation.y = -Math.PI / 2;
    this.root.add(signPlane);

    // 入口顶部小发光红十字灯牌（两侧）
    for (const sz of [B.doorZ - 4.2, B.doorZ + 4.2]) {
      addBox(this.root, B.minX - 0.25, f1 + 4.35, sz, 0.22, 0.84, 0.84, this.m.glowWhite);
      addBox(this.root, B.minX - 0.38, f1 + 4.35, sz, 0.06, 0.54, 0.18, this.m.crossRed);
      addBox(this.root, B.minX - 0.38, f1 + 4.35, sz, 0.06, 0.18, 0.54, this.m.crossRed);
    }
  }

  _buildFloor1PokemonCenter() {
    const B = HOSPITAL_BOUNDS;
    const f1 = B.floor1Y;
    const cz = B.doorZ; // -5.0

    // 1. 一楼大堂正中经典红白巨型精灵球地面徽章（0 新增纹理！）
    const emblemX = 205.6;
    addCyl(this.root, emblemX, f1 + 0.015, cz, 3.35, 3.35, 0.02, this.m.darkFrame, { seg: 32 });
    addCyl(this.root, emblemX, f1 + 0.020, cz, 3.12, 3.12, 0.02, this.m.wallWhite, { seg: 32 });
    const halfRed = new THREE.Mesh(
      new THREE.CylinderGeometry(3.12, 3.12, 0.024, 28, 1, false, -Math.PI / 2, Math.PI),
      this.m.coralRed
    );
    halfRed.position.set(emblemX, f1 + 0.023, cz);
    this.root.add(halfRed);
    addBox(this.root, emblemX, f1 + 0.028, cz, 0.42, 0.02, 6.26, this.m.darkFrame);
    addCyl(this.root, emblemX, f1 + 0.032, cz, 0.96, 0.96, 0.02, this.m.darkFrame, { seg: 24 });
    addCyl(this.root, emblemX, f1 + 0.037, cz, 0.66, 0.66, 0.02, this.m.wallWhite, { seg: 24 });

    // 2. 经典 LGPE 暖红+洁白圆弧流线主治疗前台（x = 213.2, z = -10.8 .. +0.8）
    const counterX = 213.2;
    const counterGrp = new THREE.Group();
    this.root.add(counterGrp);
    // 主白弧柜台（正面 + 左右圆弧端柱 + 暖红双层台面收边）
    const frontC = addBox(counterGrp, counterX, f1 + 0.56, cz, 1.15, 1.12, 9.6, this.m.wallWhite, { tag: 'heal_pokemon' });
    this._registerPick(frontC, 'heal_pokemon');
    addBox(counterGrp, counterX, f1 + 1.15, cz, 1.38, 0.10, 9.8, this.m.coralRed, { tag: 'heal_pokemon' });
    // 左右圆润转角柱（还原去皮去伊 LGPE 标志性大圆角红白前台）
    for (const s of [-1, 1]) {
      addCyl(counterGrp, counterX + 0.15, f1 + 0.56, cz + s * 4.85, 0.68, 0.68, 1.12, this.m.wallWhite, { seg: 18, tag: 'heal_pokemon' });
      addCyl(counterGrp, counterX + 0.15, f1 + 1.15, cz + s * 4.85, 0.76, 0.76, 0.10, this.m.coralRed, { seg: 18, tag: 'heal_pokemon' });
    }
    addBox(counterGrp, counterX + 2.2, f1 + 0.56, cz - 5.2, 4.2, 1.12, 0.85, this.m.wallWhite);
    addBox(counterGrp, counterX + 2.2, f1 + 1.15, cz - 5.2, 4.3, 0.10, 0.98, this.m.coralRed);
    addBox(counterGrp, counterX + 2.2, f1 + 0.56, cz + 5.2, 4.2, 1.12, 0.85, this.m.wallWhite);
    addBox(counterGrp, counterX + 2.2, f1 + 1.15, cz + 5.2, 4.3, 0.10, 0.98, this.m.coralRed);
    // 前台正面双层发光柔光灯带 + 经典立体精灵球圆饰
    addBox(counterGrp, counterX - 0.59, f1 + 0.92, cz, 0.04, 0.08, 9.2, this.m.glowWhite);
    addBox(counterGrp, counterX - 0.59, f1 + 0.16, cz, 0.05, 0.12, 9.4, this.m.coralSoft);
    addCyl(counterGrp, counterX - 0.60, f1 + 0.54, cz, 0.34, 0.34, 0.06, this.m.coralRed, { rz: Math.PI / 2, seg: 20 });
    addCyl(counterGrp, counterX - 0.64, f1 + 0.54, cz, 0.14, 0.14, 0.05, this.m.glowWhite, { rz: Math.PI / 2, seg: 14 });
    // 前台台面迷你双色花盆（还原 LGPE 治疗台侧边温馨小花篮）
    addCyl(counterGrp, counterX - 0.12, f1 + 1.32, cz - 3.6, 0.24, 0.18, 0.24, this.m.woodWarm, { seg: 12 });
    const flw1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), this.m.coralSoft);
    flw1.position.set(counterX - 0.12, f1 + 1.54, cz - 3.6);
    counterGrp.add(flw1);

    // 前台上方优雅红白双层弧形顶篷与柔光灯带
    addBox(counterGrp, counterX + 1.4, f1 + 3.85, cz, 4.2, 0.28, 11.4, this.m.coralRed);
    addBox(counterGrp, counterX - 0.72, f1 + 3.85, cz, 0.10, 0.16, 11.0, this.m.glowWhite);
    // 背后弧形暖光治疗背墙 + 浅青屏幕框 + 巨型发光红十字标志
    addBox(counterGrp, 218.8, f1 + 2.2, cz, 0.45, 4.4, 11.0, this.m.wallWarm);
    addBox(counterGrp, 218.52, f1 + 2.95, cz, 0.12, 1.35, 0.42, this.m.crossRed);
    addBox(counterGrp, 218.52, f1 + 2.95, cz, 0.12, 0.42, 1.35, this.m.crossRed);

    // 3. 核心：1:1 精雕 6 槽位宝可梦治疗恢复机（对照豆包 8 张恢复机特写：白拱双翼+黄十字顶冠+深灰 2×3 球槽+侧边按键！）
    const machX = 216.9;
    const machBody = addBox(this.root, machX, f1 + 0.80, cz, 1.55, 1.60, 2.95, this.m.wallWhite, { tag: 'heal_pokemon' });
    this._registerPick(machBody, 'heal_pokemon');
    // 左右白色流线侧翼与前缘白色拱形防撞护栏
    for (const s of [-1, 1]) {
      addBox(this.root, machX - 0.05, f1 + 1.70, cz + s * 1.24, 1.45, 0.22, 0.46, this.m.wallWhite, { tag: 'heal_pokemon' });
    }
    addBox(this.root, machX - 0.70, f1 + 1.74, cz, 0.20, 0.28, 2.65, this.m.wallWhite, { tag: 'heal_pokemon' });
    // 侧边迷你按键控制面板
    addBox(this.root, machX - 0.56, f1 + 1.82, cz + 1.22, 0.36, 0.04, 0.28, this.m.darkFrame, { tag: 'heal_pokemon' });
    // 中央深灰 2×3 球槽内盘
    addBox(this.root, machX - 0.12, f1 + 1.66, cz, 1.12, 0.12, 2.02, this.m.darkFrame, { tag: 'heal_pokemon' });
    // 顶部经典白色圆拱顶罩 + 标志性鲜亮黄十字顶冠！
    const archTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.46, 20, 1, false, 0, Math.PI),
      this.m.wallWhite
    );
    archTop.rotation.set(0, Math.PI / 2, Math.PI / 2);
    archTop.scale.set(1.0, 0.62, 1.0);
    archTop.position.set(machX + 0.52, f1 + 1.64, cz);
    this.root.add(archTop);
    addBox(this.root, machX + 0.48, f1 + 2.26, cz, 0.28, 0.08, 0.62, this.m.glowGold, { tag: 'heal_pokemon' });
    addBox(this.root, machX + 0.48, f1 + 2.26, cz, 0.54, 0.08, 0.18, this.m.glowGold, { tag: 'heal_pokemon' });
    // 背面大屏状态显示器
    addBox(this.root, machX + 0.72, f1 + 2.68, cz, 0.18, 0.95, 2.35, this.m.darkFrame);
    this.healScreenMat = makeMat(0x52D8FF, { emissive: 0x35B8F2, emissiveIntensity: 0.55, roughness: 0.25 });
    addBox(this.root, machX + 0.61, f1 + 2.68, cz, 0.06, 0.78, 2.12, this.healScreenMat, { tag: 'heal_pokemon' });

    // 6 个精灵球插槽（2列×3排：红白球/大师球/超级球/高级球混装更传神！）+ 发光恢复环
    const slotTopHex = [0xE03131, 0x6F38B5, 0x2570D4, 0x262A34, 0xE03131, 0xE03131];
    this.healAnim.slotBalls = [];
    this.healAnim.glowRings = [];
    let slotIdx = 0;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const sx = machX - 0.36 + c * 0.44;
        const sz = cz - 0.66 + r * 0.66;
        const sy = f1 + 1.74;
        const ringMat = makeMat(0xA6E8FF, { emissive: 0x60CFFF, emissiveIntensity: 0.38, roughness: 0.3 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 8, 18), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(sx, sy, sz);
        this.root.add(ring);

        const bGrp = new THREE.Group();
        bGrp.position.set(sx, sy + 0.11, sz);
        const topM = makeMat(slotTopHex[slotIdx % slotTopHex.length], { roughness: 0.32, emissive: 0xFFD43B, emissiveIntensity: 0.0 });
        const topH = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), topM);
        const botH = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), this.m.wallWhite);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.114, 0.114, 0.024, 14), this.m.darkFrame);
        bGrp.add(topH, botH, band);
        this.root.add(bGrp);
        this.healAnim.slotBalls.push({ grp: bGrp, mat: topM, baseY: sy + 0.11 });
        this.healAnim.glowRings.push({ mesh: ring, mat: ringMat });
        slotIdx++;
      }
    }

    // 4. 乔伊小姐主治护士（对照豆包 14 张多角度参考图：标志性亮粉双大圆环麻花辫 + 粉边红十字大护士帽！）
    const joyProfile = {
      adult: true,
      female: true,
      style: 'skirt',
      cut: 'bob',
      shirt: 0xFFE6EE,
      pants: 0xFFFFFF,
      skirtColor: 0xFF9EB8,
      accent: 0xE63946,
      hair: 0xF57EA2,
      skin: 0xF7D5BE,
      height: 1.05,
      widthScale: 0.90,
      whiteShoes: true,
    };
    const joyRig = makePerson(joyProfile);
    joyRig.model.position.set(214.7, f1, cz);
    joyRig.model.rotation.y = -Math.PI / 2;
    if (joyRig.head) {
      const pinkHairM = makeMat(0xF57EA2, { roughness: 0.62 });
      // 标志性左右两只大圆环垂耳粉发环（乔伊小姐灵魂剪影！）
      for (const s of [-1, 1]) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.040, 10, 18), pinkHairM);
        loop.position.set(s * 0.21, -0.02, -0.02);
        loop.rotation.y = s * 0.22;
        loop.rotation.z = s * 0.28;
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.05), this.m.wallWhite);
        ribbon.position.set(s * 0.15, 0.08, -0.01);
        joyRig.head.add(loop, ribbon);
      }
      // 经典宽弧粉白红十字大护士帽
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.16, 0.11), this.m.wallWhite);
      cap.position.set(0, 0.25, 0.02);
      const capTrim = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.032, 0.115), this.m.coralSoft);
      capTrim.position.set(0, 0.18, 0.02);
      const crV = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.096, 0.024), this.m.crossRed);
      crV.position.set(0, 0.25, 0.078);
      const crH = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.036, 0.024), this.m.crossRed);
      crH.position.set(0, 0.25, 0.078);
      joyRig.head.add(cap, capTrim, crV, crH);
    }
    this.root.add(joyRig.model);
    joyRig.model.traverse((o) => { if (o.isMesh) this._registerPick(o, 'heal_pokemon'); });
    this.nurses.push({
      rig: joyRig,
      profile: joyProfile,
      x: 214.7,
      z: cz,
      baseYaw: -Math.PI / 2,
      floor: 1,
      role: 'joy',
    });

    // 粉圆吉利蛋风宝可梦助手（站在主前台左前方开阔迎宾区，一推门 100% 完整可见！）
    this.chansey = buildChanseyHelperSculpt();
    this.chansey.root.position.set(211.6, f1, cz - 3.6);
    this.chansey.root.rotation.y = -Math.PI * 0.62;
    this.root.add(this.chansey.root);
    this.chansey.root.traverse((o) => { if (o.isMesh) this._registerPick(o, 'heal_pokemon'); });

    // 5. 一层北侧：候诊沙发休息区 + 2 台蓝色 PC 精灵传送终端 + 2 座宝可梦透明休养温箱
    // 珊瑚红软沙发组（z = -20.5 .. -15.5）
    const addSofa = (x, z, w, d, ry = 0) => {
      const sg = new THREE.Group();
      sg.position.set(x, f1, z);
      sg.rotation.y = ry;
      addBox(sg, 0, 0.26, 0, w, 0.44, d, this.m.sofaRed);
      addBox(sg, 0, 0.62, -d / 2 + 0.14, w, 0.60, 0.24, this.m.coralRed);
      addBox(sg, -w / 2 + 0.12, 0.44, 0, 0.22, 0.36, d, this.m.coralRed);
      addBox(sg, w / 2 - 0.12, 0.44, 0, 0.22, 0.36, d, this.m.coralRed);
      this.root.add(sg);
    };
    addSofa(203.2, -21.8, 4.4, 1.05, 0);
    addSofa(200.2, -17.6, 3.6, 1.05, Math.PI / 2);
    // 玻璃茶几 + 绿植盆栽
    addBox(this.root, 203.2, f1 + 0.42, -18.2, 2.0, 0.08, 1.2, this.m.glass);
    addBox(this.root, 203.2, f1 + 0.20, -18.2, 1.6, 0.36, 0.8, this.m.metalSilver);
    for (const [px, pz] of [[199.2, -22.2], [208.5, -22.2], [218.2, -12.6], [199.2, -10.8]]) {
      addCyl(this.root, px, f1 + 0.32, pz, 0.36, 0.28, 0.64, this.m.wallWarm);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), this.m.plantGreen);
      bush.position.set(px, f1 + 0.98, pz);
      this.root.add(bush);
    }

    // 2 台经典蓝色 PC 终端机（靠近北墙东段 x=212.4 / 214.4, z=-22.5）
    for (const pcx of [212.2, 214.2]) {
      const pc = addBox(this.root, pcx, f1 + 1.05, -22.4, 1.15, 2.1, 0.85, this.m.wallWhite, { tag: 'heal_pokemon' });
      this._registerPick(pc, 'heal_pokemon');
      addBox(this.root, pcx, f1 + 1.48, -21.95, 0.88, 0.62, 0.06, this.m.glowCyan, { tag: 'heal_pokemon' });
      addBox(this.root, pcx, f1 + 0.98, -21.85, 0.84, 0.12, 0.36, this.m.darkFrame);
    }

    // 2 座透明暖光宝可梦休养温箱（东墙北段 x=219.2, z=-19.2 / -16.2）
    const restColors = [[0xFFD452, 0xF08A3C], [0x79C8F2, 0x3D85C6]];
    [-19.2, -16.2].forEach((tz, i) => {
      addBox(this.root, 219.0, f1 + 0.42, tz, 1.65, 0.84, 2.1, this.m.wallWhite);
      addBox(this.root, 219.0, f1 + 1.38, tz, 1.52, 1.08, 1.92, this.m.glassGreen);
      addBox(this.root, 219.0, f1 + 1.98, tz, 1.62, 0.14, 2.04, this.m.coralSoft);
      const mon = buildRestingMon(restColors[i][0], restColors[i][1]);
      mon.position.set(219.0, f1 + 0.85, tz);
      mon.rotation.y = -Math.PI / 2;
      this.root.add(mon);
      this.restingMons.push({ grp: mon, baseY: f1 + 0.85, phase: i * 1.9 });
    });
  }

  // v43 新增：1F 宽敞大堂北侧「3D 宠物打针输液护理专区」（2 张实体护理病床 + 浅青护栏 + 床头监护屏 + 动态输液架/吊瓶/下坠药液滴/导管 + 治疗护士与 3D 注射器，严格 +0 纹理）
  _buildFloor1RescueNursingZone() {
    const B = HOSPITAL_BOUNDS;
    const f1 = B.floor1Y;

    // 柔和薄荷医疗防滑地垫，清晰划分急救护理专区（位于大堂北侧开阔区，不挡前台、恢复机、沙发、楼梯与电梯）
    addBox(this.root, 211.2, f1 + 0.012, -16.8, 7.6, 0.024, 4.4, this.m.tileMint);
    addBox(this.root, 211.2, f1 + 0.018, -14.65, 7.6, 0.012, 0.14, this.m.coralSoft);

    const railMat = makeMat(0x9BE0D6, { roughness: 0.35, metalness: 0.12, transparent: true, opacity: 0.72 });
    const mattressMat = makeMat(0xFFF9F4, { roughness: 0.82 });
    const ivBottleGlass = makeMat(0xDFF6FF, { roughness: 0.10, metalness: 0.10, transparent: true, opacity: 0.44 });
    const ivTubeMat = makeMat(0xBCEBFF, { roughness: 0.22, transparent: true, opacity: 0.78 });
    const dropMat = makeMat(0x52D8FF, { roughness: 0.12, emissive: 0x3BC8F6, emissiveIntensity: 0.85 });

    const bedConfigs = [
      { id: 'bed_1', name: '1号急救护理床', x: 209.2, z: -16.8 },
      { id: 'bed_2', name: '2号急救护理床', x: 213.2, z: -16.8 },
    ];

    this.rescueBeds = bedConfigs.map((cfg, idx) => {
      const g = new THREE.Group();
      g.name = `rescue_${cfg.id}`;
      g.position.set(cfg.x, f1, cfg.z);
      this.root.add(g);

      // 1. 实体宠物护理病床（横向展开 w=1.68, d=1.06, 高度齐胸方便清晰看清小精灵、绷带与打针输液）
      const bedBase = addBox(g, 0, 0.64, 0, 1.68, 0.16, 1.06, this.m.wallWhite, { tag: 'rescue_bed' });
      this._registerPick(bedBase, 'rescue_bed');
      // 4 根不锈钢床腿 + 滚轮
      for (const [lx, lz] of [[-0.74, -0.44], [0.74, -0.44], [-0.74, 0.44], [0.74, 0.44]]) {
        addCyl(g, lx, 0.30, lz, 0.036, 0.040, 0.60, this.m.metalSilver, { seg: 10 });
        addCyl(g, lx, 0.05, lz, 0.052, 0.052, 0.08, this.m.darkFrame, { seg: 10 });
      }
      // 白洁软垫 + 枕垫
      const padMesh = addBox(g, 0, 0.78, 0, 1.56, 0.14, 0.94, mattressMat, { tag: 'rescue_bed' });
      this._registerPick(padMesh, 'rescue_bed');
      addBox(g, -0.52, 0.87, 0, 0.36, 0.08, 0.68, this.m.bedSheet);
      // 浅青安全护栏（后护栏、左右护栏、低矮前护栏不挡镜头）
      addBox(g, 0, 0.98, -0.50, 1.64, 0.24, 0.05, railMat);
      addBox(g, -0.82, 0.96, 0, 0.05, 0.22, 1.02, railMat);
      addBox(g, 0.82, 0.96, 0, 0.05, 0.22, 1.02, railMat);
      addBox(g, 0, 0.90, 0.50, 1.44, 0.11, 0.045, railMat);
      // 醒目红白小十字床尾徽章
      addBox(g, 0, 0.64, 0.545, 0.18, 0.06, 0.02, this.m.crossRed);
      addBox(g, 0, 0.64, 0.545, 0.06, 0.18, 0.02, this.m.crossRed);

      // 2. 床头生命体征监护小屏（西侧 x = -1.04，随治疗进度由红→黄→翠绿亮起！）
      const monitorScreenMat = makeMat(0x52D1FF, { emissive: 0x35B8F2, emissiveIntensity: 0.55, roughness: 0.22 });
      const monitorLedMat = makeMat(0x52D1FF, { emissive: 0x35B8F2, emissiveIntensity: 0.70, roughness: 0.20 });
      addCyl(g, -1.04, 0.56, -0.18, 0.03, 0.04, 1.12, this.m.metalSilver, { seg: 10 });
      addCyl(g, -1.04, 0.04, -0.18, 0.22, 0.24, 0.08, this.m.darkFrame, { seg: 14 });
      const monBox = addBox(g, -1.04, 1.24, -0.18, 0.44, 0.34, 0.14, this.m.darkFrame, { tag: 'rescue_bed' });
      this._registerPick(monBox, 'rescue_bed');
      addBox(g, -1.04, 1.24, -0.10, 0.36, 0.25, 0.02, monitorScreenMat, { tag: 'rescue_bed' });
      // 心电脉动光条 + 顶部状态灯珠
      const ecgBar = addBox(g, -1.04, 1.24, -0.085, 0.28, 0.026, 0.014, this.m.glowWhite);
      addCyl(g, -1.04, 1.45, -0.18, 0.045, 0.045, 0.07, monitorLedMat, { seg: 10 });

      // 3. 3D 不锈钢输液架 + 透明吊瓶 + 实时下降药液柱 + 滴壶 + 3 颗下坠晶莹药液滴 + 弧形输液导管（东侧 x = +1.04）
      const ivGroup = new THREE.Group();
      ivGroup.position.set(1.04, 0, -0.16);
      g.add(ivGroup);

      // 不锈钢底座十字脚 + 2.18m 立杆 + 顶挂横杆
      addBox(ivGroup, 0, 0.05, 0, 0.52, 0.05, 0.07, this.m.metalSilver);
      addBox(ivGroup, 0, 0.05, 0, 0.07, 0.05, 0.52, this.m.metalSilver);
      addCyl(ivGroup, 0, 1.09, 0, 0.024, 0.030, 2.18, this.m.metalSilver, { seg: 12 });
      addBox(ivGroup, -0.10, 2.16, 0, 0.30, 0.032, 0.032, this.m.metalSilver);

      // 吊瓶组件（平时半隐或待机，挂水时高位清晰展示）
      const bottleGroup = new THREE.Group();
      bottleGroup.position.set(-0.20, 1.88, 0);
      ivGroup.add(bottleGroup);
      // 顶部小挂钩 + 透明吊瓶外壳 + 底部橡胶塞
      addCyl(bottleGroup, 0, 0.24, 0, 0.012, 0.012, 0.14, this.m.metalSilver, { seg: 8 });
      const bottleShell = addCyl(bottleGroup, 0, 0, 0, 0.095, 0.095, 0.34, ivBottleGlass, { seg: 16, tag: 'rescue_bed' });
      this._registerPick(bottleShell, 'rescue_bed');
      addCyl(bottleGroup, 0, -0.18, 0, 0.042, 0.038, 0.05, this.m.darkFrame, { seg: 12 });

      // 内部药液柱（锚定底部，随 dripProgress 0→1 真实线性下降！）
      const liquidMat = makeMat(0x52D8FF, {
        roughness: 0.16,
        transparent: true,
        opacity: 0.84,
        emissive: 0x35B8F2,
        emissiveIntensity: 0.50,
      });
      const liquidH = 0.28;
      const liquidGeo = new THREE.CylinderGeometry(0.080, 0.080, liquidH, 14);
      liquidGeo.translate(0, liquidH / 2, 0); // 原点在底部，scale.y 直接控制液面高度！
      const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
      liquidMesh.position.set(0, -0.145, 0);
      bottleGroup.add(liquidMesh);

      // 中段透明滴壶 + 3 颗匀速下坠 3D 晶莹药液滴
      const chamberY = -0.34;
      addCyl(bottleGroup, 0, chamberY, 0, 0.040, 0.036, 0.22, ivBottleGlass, { seg: 12 });
      const drops = [];
      const dropGeo = new THREE.SphereGeometry(0.022, 10, 8);
      for (let d = 0; d < 3; d++) {
        const dm = new THREE.Mesh(dropGeo, dropMat);
        dm.scale.set(0.85, 1.35, 0.85);
        dm.position.set(0, chamberY + 0.08, 0);
        dm.visible = false;
        bottleGroup.add(dm);
        drops.push({ mesh: dm, phase: d / 3 });
      }

      // 柔和弧形输液导管（从滴壶底部优雅弯曲直连护理床中小精灵侧边）
      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.84, 1.43, -0.16),
        new THREE.Vector3(0.82, 1.12, -0.06),
        new THREE.Vector3(0.54, 0.96, 0.06),
        new THREE.Vector3(0.24, 0.96, 0.02),
      ]);
      const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 18, 0.014, 8, false), ivTubeMat);
      tubeMesh.visible = false;
      g.add(tubeMesh);

      // 4. 康复治愈光粒环（输液中温柔上升，100% 康复瞬间绿心璀璨绽放！）
      const fxGroup = new THREE.Group();
      fxGroup.position.set(0, 0.92, 0);
      fxGroup.visible = false;
      g.add(fxGroup);
      const heartMat = makeMat(0x4EE89B, { emissive: 0x26C485, emissiveIntensity: 0.95, roughness: 0.25 });
      const goldMat = makeMat(0xFFE066, { emissive: 0xFFC233, emissiveIntensity: 0.90, roughness: 0.25 });
      const fxOrbs = [];
      const orbGeo = new THREE.OctahedronGeometry(0.068, 1);
      for (let k = 0; k < 10; k++) {
        const om = new THREE.Mesh(orbGeo, k % 3 === 0 ? goldMat : heartMat);
        fxGroup.add(om);
        fxOrbs.push({ mesh: om, ang: (k / 10) * Math.PI * 2, lift: (k % 5) * 0.18 });
      }

      // 小精灵平躺/坐卧在护理床上的精准挂点
      const petAnchor = new THREE.Group();
      petAnchor.position.set(-0.04, 0.85, 0.02);
      g.add(petAnchor);

      return {
        id: cfg.id,
        name: cfg.name,
        index: idx,
        x: cfg.x,
        y: f1,
        z: cfg.z,
        group: g,
        petAnchor,
        monitorScreenMat,
        monitorLedMat,
        ecgBar,
        bottleGroup,
        liquidMesh,
        liquidMat,
        drops,
        chamberY,
        tubeMesh,
        fxGroup,
        fxOrbs,
        visualState: 'idle',
        dripProgress: 0,
      };
    });

    // 5. 宠物护理专区专属治疗护士 + 可动 3D 轻巧注射器（0 新增纹理！）
    const nurseProfile = {
      adult: true,
      female: true,
      style: 'skirt',
      cut: 'bob',
      shirt: 0xFFF0F4,
      pants: 0xFFFFFF,
      skirtColor: 0x7ED4C8,
      accent: 0xE63946,
      hair: 0x4A312C,
      skin: 0xF7D5BE,
      height: 1.03,
      widthScale: 0.90,
      whiteShoes: true,
    };
    const nurseRig = makePerson(nurseProfile);
    nurseRig.model.position.set(211.2, f1, -18.25);
    nurseRig.model.rotation.y = 0;
    if (nurseRig.head) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.10), this.m.wallWhite);
      cap.position.set(0, 0.24, 0.02);
      const crV = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.082, 0.022), this.m.crossRed);
      crV.position.set(0, 0.24, 0.072);
      const crH = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.030, 0.022), this.m.crossRed);
      crH.position.set(0, 0.24, 0.072);
      nurseRig.head.add(cap, crV, crH);
    }
    this.root.add(nurseRig.model);
    nurseRig.model.traverse((o) => { if (o.isMesh) this._registerPick(o, 'rescue_bed'); });

    // 精雕 3D 注射器（独立组，打针时由治疗护士稳持靠近护理床轻推注射！）
    const syringeGrp = new THREE.Group();
    syringeGrp.visible = false;
    syringeGrp.scale.setScalar(1.28);
    // 透明针筒（沿 +Z 指向针尖）
    const barrelMat = makeMat(0xEEF9FF, { roughness: 0.12, transparent: true, opacity: 0.56 });
    const medMat = makeMat(0x4EE89B, { roughness: 0.20, emissive: 0x26C485, emissiveIntensity: 0.72 });
    const needleMat = makeMat(0xDDE5EE, { roughness: 0.18, metalness: 0.88 });
    addCyl(syringeGrp, 0, 0, 0, 0.044, 0.044, 0.30, barrelMat, { rx: Math.PI / 2, seg: 14 });
    // 筒口握翼
    addBox(syringeGrp, 0, 0, -0.15, 0.15, 0.03, 0.018, this.m.wallWhite);
    // 筒内淡绿消炎药液（随推进缩短）
    const syrMedGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.22, 12);
    syrMedGeo.rotateX(Math.PI / 2);
    syrMedGeo.translate(0, 0, -0.11); // 原点在前端，scale.z 直接向针尖压缩
    const syrMedMesh = new THREE.Mesh(syrMedGeo, medMat);
    syrMedMesh.position.set(0, 0, 0.12);
    syringeGrp.add(syrMedMesh);
    // 白色推杆 + 推柄
    const plungerGrp = new THREE.Group();
    addCyl(plungerGrp, 0, 0, -0.12, 0.016, 0.016, 0.24, this.m.wallWhite, { rx: Math.PI / 2, seg: 10 });
    addCyl(plungerGrp, 0, 0, -0.24, 0.046, 0.046, 0.022, this.m.coralSoft, { rx: Math.PI / 2, seg: 12 });
    addCyl(plungerGrp, 0, 0, 0.0, 0.038, 0.038, 0.03, this.m.darkFrame, { rx: Math.PI / 2, seg: 12 });
    plungerGrp.position.set(0, 0, -0.08);
    syringeGrp.add(plungerGrp);
    // 锥形针座 + 细银针头
    addCyl(syringeGrp, 0, 0, 0.18, 0.016, 0.034, 0.07, this.m.coralSoft, { rx: Math.PI / 2, seg: 10 });
    addCyl(syringeGrp, 0, 0, 0.28, 0.006, 0.008, 0.16, needleMat, { rx: Math.PI / 2, seg: 8 });
    this.root.add(syringeGrp);

    this.rescueNurse = {
      rig: nurseRig,
      profile: nurseProfile,
      homeX: 211.2,
      homeZ: -18.25,
      x: 211.2,
      z: -18.25,
      curYaw: 0,
      syringeGrp,
      syrMedMesh,
      plungerGrp,
      injectActive: false,
      injectBedIdx: 0,
      injectProg: 0,
    };
  }

  // 由 js/hospital-rescue-v43.js 实时驱动 2 张护理床的监护屏、吊瓶液面、下坠药滴与治疗护士打针动作
  setRescueBedVisual(bedIdx, state, opts = {}) {
    const bed = this.rescueBeds[bedIdx];
    if (!bed) return;
    const prog = Math.max(0, Math.min(1, opts.dripProgress ?? 0));
    const injectProg = Math.max(0, Math.min(1, opts.injectProgress ?? 0));
    bed.visualState = state;
    bed.dripProgress = prog;

    // 监护屏颜色：待机浅青 → 待打针珊瑚红 → 已打针琥珀黄 → 输液中脉动蓝绿 → 完全康复翠绿
    const scr = bed.monitorScreenMat;
    const led = bed.monitorLedMat;
    if (state === 'on_bed') {
      scr.color.setHex(0xFF5A5F); scr.emissive.setHex(0xE63946); scr.emissiveIntensity = 0.78;
      led.color.setHex(0xFF4D4F); led.emissive.setHex(0xFF2D20); led.emissiveIntensity = 1.0;
    } else if (state === 'injecting' || state === 'injected') {
      scr.color.setHex(0xFFD166); scr.emissive.setHex(0xF59E0B); scr.emissiveIntensity = 0.75;
      led.color.setHex(0xFFD166); led.emissive.setHex(0xF59E0B); led.emissiveIntensity = 0.95;
    } else if (state === 'dripping') {
      scr.color.setHex(0x38BDF8); scr.emissive.setHex(0x10B981); scr.emissiveIntensity = 0.85;
      led.color.setHex(0x34D399); led.emissive.setHex(0x10B981); led.emissiveIntensity = 1.1;
    } else if (state === 'recovered') {
      scr.color.setHex(0x4ADE80); scr.emissive.setHex(0x16A34A); scr.emissiveIntensity = 0.95;
      led.color.setHex(0x4ADE80); led.emissive.setHex(0x22C55E); led.emissiveIntensity = 1.25;
    } else {
      scr.color.setHex(0x52D1FF); scr.emissive.setHex(0x35B8F2); scr.emissiveIntensity = 0.45;
      led.color.setHex(0x52D1FF); led.emissive.setHex(0x35B8F2); led.emissiveIntensity = 0.55;
    }

    // 输液瓶液面高度与导管/下坠药滴显示控制
    const showBottle = (state === 'on_bed' || state === 'injecting' || state === 'injected' || state === 'dripping');
    bed.bottleGroup.visible = showBottle;
    bed.tubeMesh.visible = (state === 'dripping');
    if (showBottle) {
      const level = state === 'dripping' ? Math.max(0.10, 1.0 - prog * 0.88) : 1.0;
      bed.liquidMesh.scale.set(1, level, 1);
      bed.liquidMat.color.setHex(state === 'dripping' ? 0x4EE8C8 : 0x52D8FF);
    }

    // 治疗护士打针动作同步（支持 1 号床与 2 号床任意一床打针）
    if (this.rescueNurse) {
      if (state === 'injecting') {
        this.rescueNurse.injectActive = true;
        this.rescueNurse.injectBedIdx = bedIdx;
        this.rescueNurse.injectProg = injectProg;
      } else if (this.rescueNurse.injectBedIdx === bedIdx) {
        this.rescueNurse.injectActive = false;
        this.rescueNurse.injectProg = 0;
      }
    }
  }

  _buildFloor1EmergencyAndStairs() {
    const B = HOSPITAL_BOUNDS;
    const f1 = B.floor1Y;
    const f2 = B.floor2Y;
    const midY = B.midLandingY;

    // 1. 一层南侧：学生急诊预检分诊台 + 校医护士 + 2张急诊床
    const triageX = 211.2;
    const triageZ = 3.2;
    const triDesk = addBox(this.root, triageX, f1 + 0.54, triageZ, 1.0, 1.08, 4.4, this.m.wallWhite, { tag: 'heal_student' });
    this._registerPick(triDesk, 'heal_student');
    addBox(this.root, triageX, f1 + 1.10, triageZ, 1.14, 0.08, 4.5, this.m.tileMint, { tag: 'heal_student' });
    addBox(this.root, triageX + 0.1, f1 + 1.34, triageZ - 1.1, 0.36, 0.42, 0.52, this.m.glowCyan, { tag: 'heal_student' });

    // 分诊台校医护士（淡青医疗服 + 护士帽）
    const triageProfile = {
      adult: true,
      female: true,
      style: 'skirt',
      cut: 'ponytail',
      shirt: 0xD4F1EC,
      pants: 0xFFFFFF,
      skirtColor: 0x6BB5AE,
      accent: 0x2F857A,
      hair: 0x2D2420,
      skin: 0xF2CCB0,
      height: 1.03,
      widthScale: 0.90,
      whiteShoes: true,
    };
    const triRig = makePerson(triageProfile);
    triRig.model.position.set(triageX + 1.25, f1, triageZ);
    triRig.model.rotation.y = -Math.PI / 2;
    if (triRig.head) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.09), this.m.wallWhite);
      cap.position.set(0, 0.24, 0.02);
      const crV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.078, 0.02), this.m.crossRed);
      crV.position.set(0, 0.24, 0.068);
      const crH = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.028, 0.02), this.m.crossRed);
      crH.position.set(0, 0.24, 0.068);
      triRig.head.add(cap, crV, crH);
    }
    this.root.add(triRig.model);
    triRig.model.traverse((o) => { if (o.isMesh) this._registerPick(o, 'heal_student'); });
    this.nurses.push({
      rig: triRig,
      profile: triageProfile,
      x: triageX + 1.25,
      z: triageZ,
      baseYaw: -Math.PI / 2,
      floor: 1,
      role: 'triage',
    });

    // 2 张一层急诊处理床（靠东墙南侧 x = 217.8, z = 2.2 / 5.4）
    for (const bz of [2.1, 5.2]) {
      this._addHospitalBed(217.8, f1, bz, -Math.PI / 2, 'heal_student');
      // 淡青隔断挂帘
      addBox(this.root, 217.6, f1 + 1.55, bz - 1.48, 2.8, 2.1, 0.05, this.m.curtain);
    }

    // 2. 透明玻璃观光电梯井（x = 199.6, z = 4.8，贯通 1F 和 2F！）
    const ex = B.elevX;
    const ez = B.elevZ;
    // 电梯透明玻璃井道四周角柱 + 玻璃壁（东侧开口朝走廊）
    for (const [ox, oz] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) {
      addBox(this.root, ex + ox, f1 + 4.7, ez + oz, 0.16, 9.4, 0.16, this.m.metalSilver);
    }
    const elevHit1 = addBox(this.root, ex, f1 + 1.6, ez, 2.2, 3.2, 2.2, this.m.glass, { tag: 'hospital_elevator' });
    this._registerPick(elevHit1, 'hospital_elevator');
    const elevHit2 = addBox(this.root, ex, f2 + 1.6, ez, 2.2, 3.2, 2.2, this.m.glass, { tag: 'hospital_elevator' });
    this._registerPick(elevHit2, 'hospital_elevator');
    // 电梯移动轿厢地板与顶灯
    this.elevCar = new THREE.Group();
    this.elevCar.position.set(ex, f1, ez);
    addBox(this.elevCar, 0, 0.06, 0, 2.1, 0.12, 2.1, this.m.coralSoft, { tag: 'hospital_elevator' });
    addBox(this.elevCar, 0, 2.85, 0, 2.1, 0.12, 2.1, this.m.glowWhite);
    this.root.add(this.elevCar);

    // 3. 东南角实心双跑折返无障碍大楼梯（100% 可步走上下二楼！）
    // 第 1 跑：x = 205.5 -> 216.5 (len=11m), z = 7.8..10.2 (center 9.0, width 2.4m), y = 0.59 -> 3.07
    const steps1 = 16;
    for (let i = 0; i < steps1; i++) {
      const t0 = i / steps1;
      const t1 = (i + 1) / steps1;
      const sx = 205.5 + (t0 + t1) * 0.5 * 11.0;
      const topY = f1 + t1 * (midY - f1);
      const h = topY - f1 + 0.08;
      addBox(this.root, sx, f1 + h / 2 - 0.04, 9.0, 11.0 / steps1 + 0.04, h, 2.4, i % 2 === 0 ? this.m.wallWarm : this.m.wallWhite);
    }
    // 休息平台：x = 216.5..220.4, z = 7.6..13.5, y = 3.07
    addBox(this.root, 218.45, (f1 + midY) / 2, 10.55, 3.9, midY - f1, 5.9, this.m.wallWarm);
    // 第 2 跑：x = 216.5 -> 205.5 (len=11m), z = 10.8..13.2 (center 12.0, width 2.4m), y = 3.07 -> 5.55
    const steps2 = 16;
    for (let i = 0; i < steps2; i++) {
      const t0 = i / steps2;
      const t1 = (i + 1) / steps2;
      const sx = 216.5 - (t0 + t1) * 0.5 * 11.0;
      const topY = midY + t1 * (f2 - midY);
      addBox(this.root, sx, topY - 0.22, 12.0, 11.0 / steps2 + 0.05, 0.44, 2.4, i % 2 === 0 ? this.m.wallWhite : this.m.floor2);
    }
    // 双跑中间隔墙与双侧珊瑚红安全扶手
    addBox(this.root, 211.0, (f1 + f2) / 2, 10.5, 11.0, 3.2, 0.22, this.m.wallWhite);
    addBox(this.root, 211.0, f1 + (midY - f1) / 2 + 0.95, 7.72, 11.1, 0.10, 0.10, this.m.coralRed, { rz: Math.atan2(midY - f1, 11.0) });
    addBox(this.root, 211.0, midY + (f2 - midY) / 2 + 0.95, 13.30, 11.1, 0.10, 0.10, this.m.coralRed, { rz: -Math.atan2(f2 - midY, 11.0) });
  }

  _addHospitalBed(x, floorY, z, ry, tag) {
    const bg = new THREE.Group();
    bg.position.set(x, floorY, z);
    bg.rotation.y = ry;
    // 洁白病床架
    const frame = addBox(bg, 0, 0.36, 0, 1.18, 0.22, 2.25, this.m.wallWhite, { tag });
    this._registerPick(frame, tag);
    // 四腿 + 床头板/床尾板
    addBox(bg, 0, 0.62, -1.08, 1.20, 0.92, 0.10, this.m.wallWarm);
    addBox(bg, 0, 0.48, 1.08, 1.20, 0.62, 0.08, this.m.wallWarm);
    // 床垫、枕头与浅蓝被子
    addBox(bg, 0, 0.54, 0, 1.10, 0.18, 2.08, this.m.bedSheet, { tag });
    addBox(bg, 0, 0.66, -0.76, 0.78, 0.14, 0.42, this.m.wallWhite);
    addBox(bg, 0, 0.65, 0.26, 1.12, 0.16, 1.38, this.m.bedBlanket, { tag });
    // 不锈钢输液挂杆 + 吊瓶
    addCyl(bg, -0.78, 1.02, -0.68, 0.025, 0.03, 2.04, this.m.metalSilver);
    addBox(bg, -0.78, 1.98, -0.68, 0.34, 0.03, 0.03, this.m.metalSilver);
    addCyl(bg, -0.64, 1.76, -0.68, 0.055, 0.055, 0.22, this.m.glassDoor);
    // 床头柜 + 生命体征监护屏
    addBox(bg, 0.86, 0.38, -0.76, 0.52, 0.76, 0.52, this.m.wallWhite);
    addBox(bg, 0.86, 0.92, -0.76, 0.38, 0.28, 0.10, this.m.darkFrame);
    addBox(bg, 0.86, 0.92, -0.70, 0.32, 0.22, 0.02, this.m.glowCyan);
    this.root.add(bg);
  }

  _buildFloor2WardsAndRehab() {
    const B = HOSPITAL_BOUNDS;
    const f2 = B.floor2Y;
    const slabH = 0.24;

    // 1. 二楼结构楼板（绕开中庭挑空 x=204.6..213.6, z=-11.6..1.6 与东南角楼梯井 x=205.5..220.4, z=7.6..13.5！）
    // 北大块（学生住院病房区：x=197.2..220.8, z=-23.8..-11.6）
    addBox(this.root, 209.0, f2 - slabH / 2, -17.7, 23.6, slabH, 12.2, this.m.floor2);
    // 西走廊（观景长廊 + 电梯厅：x=197.2..204.6, z=-11.6..13.8）
    addBox(this.root, 200.9, f2 - slabH / 2, 1.1, 7.4, slabH, 25.4, this.m.floor2);
    // 东大块（宝可梦 VIP 康复病房：x=213.6..220.8, z=-11.6..7.6）
    addBox(this.root, 217.2, f2 - slabH / 2, -2.0, 7.2, slabH, 19.2, this.m.floor2);
    // 南连接桥（连通西走廊、东病房与楼梯二跑出口：x=204.6..213.6, z=1.6..7.6）
    addBox(this.root, 209.1, f2 - slabH / 2, 4.6, 9.0, slabH, 6.0, this.m.floor2);
    // 二跑楼梯顶连接平台（x=204.6..205.6, z=7.6..13.8）
    addBox(this.root, 205.1, f2 - slabH / 2, 10.7, 1.0, slabH, 6.2, this.m.floor2);

    // 2. 二楼中庭挑空 1.15m 透明玻璃安全栏杆（围住中庭四边 + 楼梯井北沿）
    const addRail = (x, z, w, d) => {
      addBox(this.root, x, f2 + 0.56, z, w, 1.06, d, this.m.glass);
      addBox(this.root, x, f2 + 1.12, z, w + 0.04, 0.08, d + 0.04, this.m.metalSilver);
    };
    addRail(209.1, -11.6, 9.0, 0.12); // 中庭北栏
    addRail(209.1, 1.6, 9.0, 0.12);   // 中庭南栏
    addRail(204.6, -5.0, 0.12, 13.2); // 中庭西栏
    addRail(213.6, -5.0, 0.12, 13.2); // 中庭东栏
    addRail(213.0, 7.6, 14.8, 0.12);  // 楼梯井北沿护栏

    // 3. 二层北翼：学生综合住院病房（4 张洁白病床 + 值班校医医生 + 药房窗口 & 视力表）
    [200.8, 205.2, 211.8, 216.2].forEach((bx) => {
      this._addHospitalBed(bx, f2, -21.8, 0, 'heal_student');
    });
    // 2F 校医诊疗服务台
    const docDesk = addBox(this.root, 208.5, f2 + 0.54, -14.2, 3.6, 1.08, 1.0, this.m.wallWhite, { tag: 'heal_student' });
    this._registerPick(docDesk, 'heal_student');
    addBox(this.root, 208.5, f2 + 1.10, -14.2, 3.7, 0.08, 1.12, this.m.tileMint, { tag: 'heal_student' });
    // 视力测试灯箱板（靠北墙中段）
    addBox(this.root, 208.5, f2 + 1.95, -23.65, 1.1, 1.45, 0.12, this.m.glowWhite, { tag: 'heal_student' });
    for (let r = 0; r < 5; r++) {
      addBox(this.root, 208.5, f2 + 2.38 - r * 0.22, -23.56, 0.58 - r * 0.06, 0.07, 0.03, this.m.darkFrame);
    }

    // 2F 值班校医（白大褂男医生，微笑挥手！）
    const docProfile = {
      adult: true,
      female: false,
      style: 'suit',
      cut: 'crop',
      glasses: true,
      shirt: 0xF8FAFC,
      pants: 0x334155,
      accent: 0x2F857A,
      hair: 0x241F1C,
      skin: 0xEFC6A2,
      height: 1.10,
      widthScale: 0.96,
      whiteShoes: true,
    };
    const docRig = makePerson(docProfile);
    docRig.model.position.set(208.5, f2, -15.4);
    docRig.model.rotation.y = 0;
    this.root.add(docRig.model);
    docRig.model.traverse((o) => { if (o.isMesh) this._registerPick(o, 'heal_student'); });
    this.nurses.push({
      rig: docRig,
      profile: docProfile,
      x: 208.5,
      z: -15.4,
      baseYaw: 0,
      floor: 2,
      role: 'doctor',
    });

    // 4. 二层东翼：3 座神奇宝贝 VIP 透明圆弧特护康复舱（x = 218.2, z = -8.6 / -2.0 / 4.2）
    const podColors = [[0xF279A8, 0xFFCEDF], [0x7FD492, 0x3E8E5A], [0xB392F0, 0x6F42C1]];
    [-8.6, -2.0, 4.2].forEach((pz, i) => {
      const base = addCyl(this.root, 218.2, f2 + 0.36, pz, 1.32, 1.42, 0.72, this.m.wallWhite, { tag: 'heal_pokemon', seg: 18 });
      this._registerPick(base, 'heal_pokemon');
      addCyl(this.root, 218.2, f2 + 1.56, pz, 1.18, 1.18, 1.68, this.m.glassGreen, { tag: 'heal_pokemon', seg: 18 });
      addCyl(this.root, 218.2, f2 + 2.48, pz, 1.30, 1.24, 0.22, this.m.coralSoft, { seg: 18 });
      addCyl(this.root, 218.2, f2 + 0.76, pz, 1.04, 1.04, 0.08, this.m.glowCyan, { seg: 16 });
      const mon = buildRestingMon(podColors[i][0], podColors[i][1]);
      mon.position.set(218.2, f2 + 0.80, pz);
      mon.rotation.y = -Math.PI / 2;
      this.root.add(mon);
      this.restingMons.push({ grp: mon, baseY: f2 + 0.80, phase: i * 2.1 + 0.7 });
    });

    // 5. 二层西侧观景长廊木质休息长椅（隔着玻璃望向蓬溪中学正门与操场！）
    for (const bz of [-8.8, -2.0]) {
      addBox(this.root, 198.4, f2 + 0.44, bz, 0.75, 0.14, 3.2, this.m.woodWarm);
      addBox(this.root, 198.4, f2 + 0.22, bz - 1.3, 0.62, 0.44, 0.16, this.m.metalSilver);
      addBox(this.root, 198.4, f2 + 0.22, bz + 1.3, 0.62, 0.44, 0.16, this.m.metalSilver);
    }
  }

  // 医院北侧 7m 救护通道停放 1 辆精致校园急救车（x = 204.5, z = -27.5，绝不挡零食有鸣与医院入口！）
  _buildAmbulance() {
    const g = new THREE.Group();
    g.position.set(204.5, 0.55, -27.5);
    g.rotation.y = -Math.PI / 2;
    this.root.add(g);

    // 车身主体 + 车头驾驶室
    addBox(g, 0, 1.25, -0.5, 2.25, 1.85, 3.7, this.m.wallWhite);
    addBox(g, 0, 1.05, 2.05, 2.18, 1.45, 1.55, this.m.wallWhite);
    // 红色医疗急救腰带 + 两侧大红十字
    addBox(g, 0, 0.92, 0.25, 2.29, 0.24, 5.1, this.m.coralRed);
    for (const sx of [-1.15, 1.15]) {
      addBox(g, sx, 1.55, -0.55, 0.04, 0.66, 0.22, this.m.crossRed);
      addBox(g, sx, 1.55, -0.55, 0.04, 0.22, 0.66, this.m.crossRed);
    }
    // 挡风玻璃 + 4 只车轮
    addBox(g, 0, 1.38, 2.75, 1.92, 0.66, 0.14, this.m.darkFrame);
    for (const [wx, wz] of [[-1.08, -1.55], [1.08, -1.55], [-1.08, 1.65], [1.08, 1.65]]) {
      addCyl(g, wx, 0.42, wz, 0.42, 0.42, 0.28, this.m.darkFrame, { rz: Math.PI / 2, seg: 14 });
    }
    // 车顶蓝红交替警示灯
    const redL = makeMat(0xFF3B30, { emissive: 0xFF2D20, emissiveIntensity: 0.9 });
    const bluL = makeMat(0x2F80ED, { emissive: 0x1A73E8, emissiveIntensity: 0.9 });
    addBox(g, -0.45, 2.28, 1.25, 0.46, 0.20, 0.30, redL);
    addBox(g, 0.45, 2.28, 1.25, 0.46, 0.20, 0.30, bluL);
    this.ambulanceLights.push(redL, bluL);
  }

  // 医院正门北侧广场边角（x=194.2, z=-15.5）：君莎小姐 & 白色流线警用巡逻摩托护学岗（对照豆包 16 张参考图，零新增纹理！）
  _buildOfficerJennyPatrol() {
    const px = 194.2;
    const pz = -15.5;
    const py = 0.55;
    const motoGrp = new THREE.Group();
    motoGrp.name = 'officer_jenny_patrol';
    motoGrp.position.set(px, py, pz);
    motoGrp.rotation.y = -Math.PI * 0.35; // 斜朝学苑路与蓬溪中学正门方向巡视
    this.root.add(motoGrp);

    const policeBlue = makeMat(0x1E56A0, { roughness: 0.42, metalness: 0.18 });
    const tireDark = makeMat(0x1D2228, { roughness: 0.85 });
    const seatDark = makeMat(0x262C36, { roughness: 0.72 });
    const lampGlow = makeMat(0xFFF6D6, { emissive: 0xFFE699, emissiveIntensity: 0.85 });
    const redBeacon = makeMat(0xFF3B30, { emissive: 0xFF2A20, emissiveIntensity: 1.0 });
    const bluBeacon = makeMat(0x2E86FF, { emissive: 0x1E6FE8, emissiveIntensity: 1.0 });
    this.jennyLights.push(redBeacon, bluBeacon);

    // 1. 白色流线型警用摩托（前后宽胎 + 流线白车壳 + 深蓝警纹 + 透明风挡 + 双大灯 + 红蓝爆闪警灯）
    for (const wz of [-0.78, 0.84]) {
      addCyl(motoGrp, 0, 0.36, wz, 0.36, 0.36, 0.22, tireDark, { rz: Math.PI / 2, seg: 16 });
      addCyl(motoGrp, 0, 0.36, wz, 0.19, 0.19, 0.24, this.m.metalSilver, { rz: Math.PI / 2, seg: 12 });
    }
    // 车身主体与流线前整流罩
    addBox(motoGrp, 0, 0.66, 0.06, 0.56, 0.46, 1.56, this.m.wallWhite);
    addBox(motoGrp, 0, 0.94, 0.78, 0.62, 0.44, 0.62, this.m.wallWhite, { rx: 0.26 });
    // 深蓝警用流线侧饰带
    for (const sx of [-0.29, 0.29]) {
      addBox(motoGrp, sx, 0.68, 0.18, 0.03, 0.12, 1.24, policeBlue);
    }
    // 透明弧形前风挡 + 双圆发光大灯 + 车把
    addBox(motoGrp, 0, 1.28, 0.86, 0.54, 0.40, 0.06, this.m.glassDoor, { rx: -0.42 });
    for (const hx of [-0.14, 0.14]) {
      addCyl(motoGrp, hx, 0.92, 1.10, 0.09, 0.09, 0.08, lampGlow, { rx: Math.PI / 2, seg: 12 });
    }
    addBox(motoGrp, 0, 1.08, 0.54, 0.76, 0.05, 0.06, this.m.metalSilver);
    // 鞍座 + 后警用装备尾箱 + 红蓝爆闪警灯杆
    addBox(motoGrp, 0, 0.92, -0.18, 0.42, 0.14, 0.68, seatDark);
    addBox(motoGrp, 0, 0.96, -0.78, 0.48, 0.34, 0.42, this.m.wallWhite);
    addBox(motoGrp, 0, 0.98, -0.78, 0.50, 0.09, 0.44, policeBlue);
    // 双排气管
    for (const sx of [-0.26, 0.26]) {
      addCyl(motoGrp, sx, 0.38, -0.74, 0.055, 0.065, 0.74, this.m.metalSilver, { rx: Math.PI / 2 - 0.16, seg: 10 });
    }
    // 后部伸缩警灯杆 + 红蓝双灯
    addCyl(motoGrp, -0.22, 1.38, -0.96, 0.024, 0.024, 0.72, this.m.metalSilver, { seg: 8 });
    addCyl(motoGrp, -0.22, 1.78, -0.96, 0.085, 0.085, 0.16, redBeacon, { seg: 12 });
    addCyl(motoGrp, 0.22, 1.24, -0.96, 0.024, 0.024, 0.42, this.m.metalSilver, { seg: 8 });
    addCyl(motoGrp, 0.22, 1.48, -0.96, 0.075, 0.075, 0.14, bluBeacon, { seg: 12 });

    // 2. 君莎小姐（蓝绿齐肩外翘短发 + 深蓝警服短裙 + 带白星徽大檐警帽，守卫在摩托旁！）
    const jennyProfile = {
      adult: true,
      female: true,
      style: 'skirt',
      cut: 'bob',
      shirt: 0x2658A8,
      pants: 0x24344D,
      skirtColor: 0x1D488F,
      accent: 0xE8F1FF,
      hair: 0x35969B,
      skin: 0xF5D2B8,
      height: 1.06,
      widthScale: 0.90,
      whiteShoes: true,
    };
    const jennyRig = makePerson(jennyProfile);
    jennyRig.model.position.set(px - 0.95, py, pz + 0.45);
    jennyRig.model.rotation.y = -Math.PI * 0.42;
    if (jennyRig.head) {
      // 经典深蓝大檐警帽 + 白色警徽星标
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.11, 14), policeBlue);
      capTop.position.set(0, 0.22, 0.0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.14), tireDark);
      visor.position.set(0, 0.17, 0.12);
      visor.rotation.x = 0.15;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), this.m.glowGold);
      star.position.set(0, 0.22, 0.155);
      jennyRig.head.add(capTop, visor, star);
    }
    this.root.add(jennyRig.model);
    this.nurses.push({
      rig: jennyRig,
      profile: jennyProfile,
      x: px - 0.95,
      z: pz + 0.45,
      baseYaw: -Math.PI * 0.42,
      floor: 1,
      role: 'jenny',
    });
  }

  // 主角接受治疗时的柔和治愈光粒环（零纹理）
  _buildStudentHealFx() {
    const g = new THREE.Group();
    g.visible = false;
    this.root.add(g);
    const orbGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const mats = [
      makeMat(0x70E8B4, { emissive: 0x3AD693, emissiveIntensity: 0.85 }),
      makeMat(0xFF9EB5, { emissive: 0xFF6E92, emissiveIntensity: 0.85 }),
      makeMat(0xFFE074, { emissive: 0xFFC533, emissiveIntensity: 0.85 }),
    ];
    const orbs = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(orbGeo, mats[i % mats.length]);
      g.add(m);
      orbs.push({ mesh: m, ang: (i / 12) * Math.PI * 2, hOff: (i % 4) * 0.42 });
    }
    this.studentHealFx.group = g;
    this.studentHealFx.orbs = orbs;
  }

  /* ============================================================================
     双层连续高程判定 & 防穿模碰撞（1F / 楼梯 / 2F 严丝合缝）
     ============================================================================ */
  isInCorridor(x, z) {
    return z >= -26.2 && z <= 16.2 && x >= 184.0 && x <= 222.5;
  }

  isInsideBuilding(x, z) {
    const B = HOSPITAL_BOUNDS;
    return x >= B.minX + 0.08 && x <= B.maxX - 0.08 && z >= B.minZ + 0.08 && z <= B.maxZ - 0.08;
  }

  // 返回在医院区域内的精确行走高度（结合当前角色参考高度 curY 识别 1F / 双跑楼梯 / 2F）
  getGroundY(x, z, curY = 0.59) {
    const B = HOSPITAL_BOUNDS;
    if (!this.isInsideBuilding(x, z)) return null;

    // 1. 双跑折返楼梯井区域（x=205.5..220.4, z=7.6..13.5）
    if (x >= 205.5 && x <= 220.4 && z >= 7.6 && z <= 13.5) {
      // 中转休息平台（x >= 216.5）
      if (x >= 216.5) return B.midLandingY;
      // 第 1 跑（z = 7.6..10.45，x=205.5->216.5: 0.59->3.07）
      if (z <= 10.45) {
        const t = Math.max(0, Math.min(1, (x - 205.5) / 11.0));
        return B.floor1Y + t * (B.midLandingY - B.floor1Y);
      }
      // 第 2 跑（z >= 10.55，x=216.5->205.5: 3.07->5.55）
      const t = Math.max(0, Math.min(1, (216.5 - x) / 11.0));
      return B.midLandingY + t * (B.floor2Y - B.midLandingY);
    }

    // 2. 非楼梯井室内区域：根据当前角色参考高度判断楼层
    if (curY >= 3.85) return B.floor2Y;
    return B.floor1Y;
  }

  getFloorIndex(x, z, curY = 0.59) {
    if (!this.isInsideBuilding(x, z)) return 0;
    return curY >= 3.85 ? 2 : 1;
  }

  isBlocked(x, z, curY = 0.59) {
    const B = HOSPITAL_BOUNDS;
    const pad = 0.42;
    if (x < B.minX - 1.5 || x > B.maxX + 1.5 || z < B.minZ - 5.5 || z > B.maxZ + 1.5) return false;

    const hitBox = (minX, maxX, minZ, maxZ, p = pad) => (
      x > minX - p && x < maxX + p && z > minZ - p && z < maxZ + p
    );

    // 室外北侧急救车与君莎警用摩托护学岗碰撞盒
    if (hitBox(201.6, 207.4, -28.8, -26.2, 0.40)) return true;
    if (hitBox(193.0, 195.4, -16.8, -14.2, 0.36)) return true;

    // 三面实体外墙（全高度）
    if (hitBox(B.minX - 0.24, B.maxX + 0.24, B.minZ - 0.28, B.minZ + 0.28, pad)) return true;
    if (hitBox(B.minX - 0.24, B.maxX + 0.24, B.maxZ - 0.28, B.maxZ + 0.28, pad)) return true;
    if (hitBox(B.maxX - 0.28, B.maxX + 0.28, B.minZ - 0.24, B.maxZ + 0.24, pad)) return true;

    const floor = this.getFloorIndex(x, z, curY);

    // 西立面墙体：二层整面为玻璃幕墙不可穿出，一层在中央留 4.6m 自动双开门洞
    if (floor === 2) {
      if (hitBox(B.minX - 0.26, B.minX + 0.26, B.minZ - 0.2, B.maxZ + 0.2, pad)) return true;
    } else {
      if (hitBox(B.minX - 0.26, B.minX + 0.26, B.minZ - 0.2, B.doorZ - B.doorHalfW, pad)) return true;
      if (hitBox(B.minX - 0.26, B.minX + 0.26, B.doorZ + B.doorHalfW, B.maxZ + 0.2, pad)) return true;
      if (this.door.amt < 0.58) {
        if (hitBox(B.minX - 0.24, B.minX + 0.24, B.doorZ - B.doorHalfW, B.doorZ + B.doorHalfW, 0.34)) return true;
      }
    }

    if (!this.isInsideBuilding(x, z)) return false;

    // 双跑楼梯中间隔墙（z = 10.42..10.58, x = 205.5..216.3）
    if (hitBox(205.5, 216.3, 10.38, 10.62, 0.22)) return true;

    if (floor === 1) {
      // 1F 主治疗前台 U 型区（留出前端充裕交互空间，不挡玩家站前台前）
      if (hitBox(212.6, 219.5, -10.5, 0.5, 0.32)) return true;
      // 1F 北侧沙发/茶几/PC终端/观察温箱
      if (hitBox(200.9, 205.5, -22.5, -21.2, 0.30)) return true;
      if (hitBox(199.5, 200.8, -19.5, -15.7, 0.30)) return true;
      if (hitBox(202.2, 204.2, -18.8, -17.6, 0.28)) return true;
      if (hitBox(211.4, 215.0, -23.2, -21.6, 0.30)) return true;
      if (hitBox(218.0, 220.2, -20.5, -15.0, 0.32)) return true;
      // 1F 大堂北侧「3D 打针输液宠物护理专区」（2 张护理床 + 治疗护士区，南侧 z=-15.8..-10.8 保持 5m 宽畅通道）
      if (hitBox(208.1, 214.4, -18.7, -16.15, 0.26)) return true;
      // 1F 南侧学生急诊台与2张急诊床
      if (hitBox(210.7, 213.4, 1.0, 5.4, 0.30)) return true;
      if (hitBox(216.4, 219.4, 0.9, 6.4, 0.30)) return true;
      // 1F 禁止从第2跑楼梯下方侧面硬穿（z=10.6..13.5, x=205.5..216.3）
      if (curY < 2.2 && hitBox(205.5, 216.3, 10.65, 13.5, 0.26)) return true;
    } else if (floor === 2) {
      // 2F 中庭挑空护栏禁止跌落！（x=204.6..213.6, z=-11.6..1.6）
      if (hitBox(204.65, 213.55, -11.55, 1.55, 0.32)) return true;
      // 2F 楼梯井北沿及第1跑上方挑空防护（z=7.6..10.45, x=205.5..216.3）
      if (curY > 4.2 && hitBox(205.5, 216.3, 7.6, 10.45, 0.28)) return true;
      // 2F 北翼 4 张病床与校医桌
      if (hitBox(199.8, 206.4, -23.2, -20.4, 0.30)) return true;
      if (hitBox(210.8, 217.4, -23.2, -20.4, 0.30)) return true;
      if (hitBox(206.6, 210.4, -16.1, -13.6, 0.30)) return true;
      // 2F 东翼 3 座宝可梦康复舱
      if (hitBox(216.8, 219.8, -10.1, 5.7, 0.30)) return true;
    }
    return false;
  }

  /* ============================================================================
     交互操作：开门、治疗受伤神奇宝贝、治疗学生、乘坐玻璃电梯上下楼
     ============================================================================ */
  toggleDoor(forceOpen = null) {
    const next = forceOpen === null ? !this.door.open : Boolean(forceOpen);
    if (next === this.door.open) return this.door.open;
    this.door.open = next;
    this._playNotes(next ? [587.33, 880.0] : [659.25, 493.88], 0.12, 'sine', 0.08, 0.10);
    this.onToast(next ? '🏥 自动门已打开，欢迎来到蓬溪综合医院 · 神奇宝贝治疗中心！' : '🚪 医院玻璃门已关好～', 2600);
    this.onStateChange();
    return this.door.open;
  }

  triggerPokemonHeal() {
    this.healAnim.active = true;
    this.healAnim.timer = this.healAnim.duration;
    this.persisted.pokemonHealCount = (this.persisted.pokemonHealCount || 0) + 1;
    this.persisted.lastTreatText = '刚刚在 1F 宝可梦治疗中心完成了全员恢复';
    this._saveState();
    this.onHealPokemonAll();
    this.playPokemonHealJingle();
    this.onToast('💖 乔伊护士：叮～叮～叮～叮咚！你的神奇宝贝已经全部恢复 100% 活力啦！', 4000);
    this.onStateChange();
    return true;
  }

  triggerStudentTreatment(treatId, walkPos = null) {
    const tr = STUDENT_TREATMENTS.find((t) => t.id === treatId) || STUDENT_TREATMENTS[0];
    this.persisted.studentHp = 100;
    this.persisted.studentBuff = tr.buff;
    this.persisted.studentTreatCount = (this.persisted.studentTreatCount || 0) + 1;
    this.persisted.lastTreatText = `完成「${tr.name}」`;
    this._saveState();
    this.studentHealFx.active = true;
    this.studentHealFx.timer = 2.8;
    if (walkPos && this.studentHealFx.group) {
      this.studentHealFx.group.position.set(walkPos.x, walkPos.y, walkPos.z);
      this.studentHealFx.group.visible = true;
    }
    this.playStudentHealJingle();
    this.onToast(tr.toast, 3800);
    this.onStateChange();
    return tr;
  }

  simulateStudentTired() {
    this.persisted.studentHp = 58;
    this.persisted.studentBuff = '运动擦伤 / 略有疲惫';
    this._saveState();
    this.onToast('🏃 模拟操场剧烈运动后略显疲惫（体力 58%），快找校医护士治疗恢复吧！', 3000);
    this.onStateChange();
  }

  // 返回电梯目标落脚坐标（安全站在电梯门东侧走廊内，零碰撞）
  getElevatorDestination(targetFloor) {
    const fl = targetFloor === 2 ? 2 : 1;
    this.elevTargetFloor = fl;
    this._playNotes(fl === 2 ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25], 0.11, 'sine', 0.08, 0.09);
    this.onToast(fl === 2 ? '🛗 叮咚！已抵达 2F 学生综合病房与宝可梦特护康复区' : '🛗 叮咚！已回到 1F 神奇宝贝治疗中心大堂', 2600);
    return {
      x: 202.0,
      y: fl === 2 ? HOSPITAL_BOUNDS.floor2Y : HOSPITAL_BOUNDS.floor1Y,
      z: HOSPITAL_BOUNDS.elevZ,
      floor: fl,
    };
  }

  getNearbyContext(walkPos) {
    const x = walkPos.x;
    const y = walkPos.y;
    const z = walkPos.z;
    const inside = this.isInsideBuilding(x, z);
    const floor = this.getFloorIndex(x, z, y);
    const distDoor = Math.hypot(x - HOSPITAL_BOUNDS.doorX, z - HOSPITAL_BOUNDS.doorZ);
    const nearDoor = distDoor < 4.2 && y < 3.0;
    const nearPokemonDesk = inside && floor === 1 && Math.hypot(x - 211.2, z - (-5.0)) < 5.6;
    const nearRescueBeds = inside && floor === 1 && Math.hypot(x - 211.0, z - (-15.0)) < 5.4;
    const nearTriageDesk = inside && floor === 1 && Math.hypot(x - 209.6, z - 3.2) < 4.6;
    const nearDoctorDesk = inside && floor === 2 && Math.hypot(x - 208.5, z - (-13.0)) < 5.5;
    const nearRehabPods = inside && floor === 2 && x >= 213.6 && z >= -11.0 && z <= 6.5;
    const nearElevator = inside && Math.hypot(x - HOSPITAL_BOUNDS.elevX, z - HOSPITAL_BOUNDS.elevZ) < 4.2;

    return {
      inside,
      floor,
      nearDoor,
      nearPokemonDesk,
      nearRescueBeds,
      nearTriageDesk,
      nearDoctorDesk,
      nearRehabPods,
      nearElevator,
    };
  }

  update(dt, walkOn, walkPos, isNight = false) {
    this.clock += dt;

    // 1. 4.6m 自动感应玻璃双开门动画
    const targetDoor = this.door.open ? 1 : 0;
    this.door.amt += (targetDoor - this.door.amt) * Math.min(1, dt * 6.5);
    if (Math.abs(targetDoor - this.door.amt) < 0.004) this.door.amt = targetDoor;
    const slide = this.door.amt * 2.05;
    if (this.door.leftMesh) this.door.leftMesh.position.z = HOSPITAL_BOUNDS.doorZ - HOSPITAL_BOUNDS.doorHalfW / 2 - slide;
    if (this.door.rightMesh) this.door.rightMesh.position.z = HOSPITAL_BOUNDS.doorZ + HOSPITAL_BOUNDS.doorHalfW / 2 + slide;

    // 2. 电梯轿厢平滑升降
    const wantElevY = this.elevTargetFloor === 2 ? HOSPITAL_BOUNDS.floor2Y : HOSPITAL_BOUNDS.floor1Y;
    this.elevCurY += (wantElevY - this.elevCurY) * Math.min(1, dt * 4.2);
    if (this.elevCar) this.elevCar.position.y = this.elevCurY;

    // 3. 3 位护士/医生动态挥手迎宾 + 吉利蛋助手欢快轻跳
    for (let i = 0; i < this.nurses.length; i++) {
      const n = this.nurses[i];
      const sameFloor = !walkOn || (n.floor === 1 ? walkPos.y < 3.6 : walkPos.y >= 3.6);
      const dist = walkOn && sameFloor ? Math.hypot(walkPos.x - n.x, walkPos.z - n.z) : 99;
      const wave = dist < 7.5 ? 0.88 : 0.0;
      poseGuide(n.rig, this.clock + i * 0.9, wave, n.profile);
      if (dist < 8.0 && walkOn && sameFloor) {
        const wantYaw = Math.atan2(walkPos.x - n.x, walkPos.z - n.z);
        n.rig.model.rotation.y += (wantYaw - n.rig.model.rotation.y) * Math.min(1, dt * 5.5);
      } else {
        n.rig.model.rotation.y += (n.baseYaw - n.rig.model.rotation.y) * Math.min(1, dt * 3.8);
      }
    }
    if (this.chansey) {
      const bounce = Math.abs(Math.sin(this.clock * 2.8)) * 0.09;
      this.chansey.rig.position.y = bounce;
      this.chansey.rig.rotation.z = Math.sin(this.clock * 2.8) * 0.06;
    }

    // 4. 休养温箱与康复舱内小宝可梦均匀呼吸起伏
    for (const rm of this.restingMons) {
      const s = 1 + Math.sin(this.clock * 2.1 + rm.phase) * 0.04;
      rm.grp.scale.set(1, s, 1);
    }

    // 4.5 v43 宠物急救护理床实时动态动画（下坠药液滴 + 床头心电脉冲 + 治愈光粒 + 治疗护士 3D 打针推药）
    for (let i = 0; i < this.rescueBeds.length; i++) {
      const bed = this.rescueBeds[i];
      const st = bed.visualState;
      const pulse = 0.5 + 0.5 * Math.sin(this.clock * (st === 'on_bed' ? 8.0 : 4.2));
      if (bed.ecgBar) {
        bed.ecgBar.scale.x = 0.45 + pulse * 0.65;
      }
      // 输液滴壶内晶莹药液滴匀速下坠
      const dripping = (st === 'dripping');
      for (let d = 0; d < bed.drops.length; d++) {
        const dr = bed.drops[d];
        dr.mesh.visible = dripping;
        if (dripping) {
          const u = (this.clock * 1.45 + dr.phase) % 1;
          dr.mesh.position.y = bed.chamberY + 0.085 - u * u * 0.17;
          dr.mesh.scale.set(0.85, 1.15 + u * 0.5, 0.85);
        }
      }
      // 治愈光粒（输液中轻柔飘升，100% 康复瞬间绽放欢快旋转绿心！）
      const showFx = (st === 'dripping' || st === 'recovered');
      bed.fxGroup.visible = showFx;
      if (showFx) {
        const fast = st === 'recovered';
        bed.fxOrbs.forEach((o, k) => {
          const ang = o.ang + this.clock * (fast ? 3.2 : 1.6);
          const rad = fast ? (0.58 + 0.18 * Math.sin(this.clock * 4 + k)) : 0.48;
          const h = ((this.clock * (fast ? 0.95 : 0.45) + o.lift) % 1.05);
          o.mesh.position.set(Math.cos(ang) * rad, h, Math.sin(ang) * rad * 0.72);
          const sc = (fast ? 1.15 : 0.68) * Math.sin(Math.min(1, h / 1.05) * Math.PI);
          o.mesh.scale.setScalar(Math.max(0.08, sc));
        });
      }
    }

    if (this.rescueNurse) {
      const rn = this.rescueNurse;
      const targetBed = this.rescueBeds[rn.injectBedIdx] || this.rescueBeds[0];
      const wantX = rn.injectActive && targetBed ? targetBed.x + 0.42 : rn.homeX;
      const wantZ = rn.injectActive && targetBed ? targetBed.z - 0.88 : rn.homeZ;
      rn.x += (wantX - rn.x) * Math.min(1, dt * 5.2);
      rn.z += (wantZ - rn.z) * Math.min(1, dt * 5.2);
      rn.rig.model.position.set(rn.x, HOSPITAL_BOUNDS.floor1Y, rn.z);
      const distPlayer = walkOn && walkPos.y < 3.6 ? Math.hypot(walkPos.x - rn.x, walkPos.z - rn.z) : 99;
      const wantYaw = rn.injectActive && targetBed
        ? Math.atan2(targetBed.x - rn.x, targetBed.z - rn.z)
        : (distPlayer < 6.5 ? Math.atan2(walkPos.x - rn.x, walkPos.z - rn.z) : 0);
      rn.curYaw += (wantYaw - rn.curYaw) * Math.min(1, dt * 6.0);
      rn.rig.model.rotation.y = rn.curYaw;
      poseGuide(rn.rig, this.clock + 1.4, (!rn.injectActive && distPlayer < 5.5) ? 0.8 : 0, rn.profile);

      if (rn.injectActive && targetBed) {
        // 3D 轻巧注射器：靠近 → 温柔轻推注射（药液缩短） → 退回
        const p = rn.injectProg;
        const approach = p < 0.25 ? (p / 0.25) : (p > 0.82 ? Math.max(0, (1 - p) / 0.18) : 1.0);
        const push = p < 0.25 ? 0 : Math.min(1, (p - 0.25) / 0.55);
        // 护士右手抬起前伸持针
        const rightSide = rn.rig.sides[1];
        if (rightSide) {
          rightSide.arm.rotation.set(-0.72 * approach, -0.18 * approach, 0.14);
          rightSide.elbow.rotation.set(-0.55 * approach, 0, 0);
        }
        rn.syringeGrp.visible = true;
        const sx = THREE.MathUtils.lerp(rn.x + 0.12, targetBed.x + 0.24, approach);
        const sy = THREE.MathUtils.lerp(HOSPITAL_BOUNDS.floor1Y + 1.32, HOSPITAL_BOUNDS.floor1Y + 1.18, approach);
        const sz = THREE.MathUtils.lerp(rn.z + 0.46, targetBed.z - 0.18, approach);
        rn.syringeGrp.position.set(sx, sy, sz);
        rn.syringeGrp.lookAt(targetBed.x - 0.04, HOSPITAL_BOUNDS.floor1Y + 1.02, targetBed.z + 0.02);
        rn.syrMedMesh.scale.set(1, 1, Math.max(0.08, 1 - push * 0.88));
        rn.plungerGrp.position.z = -0.08 + push * 0.18;
      } else {
        rn.syringeGrp.visible = false;
      }
    }

    // 5. 6 槽位神奇宝贝恢复机脉冲光效动画
    if (this.healAnim.active) {
      this.healAnim.timer = Math.max(0, this.healAnim.timer - dt);
      const prog = 1 - this.healAnim.timer / this.healAnim.duration;
      this.healAnim.slotBalls.forEach((sb, idx) => {
        const pulse = Math.max(0, Math.sin((prog * 14 - idx * 0.55) * Math.PI * 0.5));
        sb.mat.emissiveIntensity = 0.35 + pulse * 1.65;
        sb.grp.position.y = sb.baseY + pulse * 0.06;
        sb.grp.rotation.y += dt * 4.5;
      });
      this.healAnim.glowRings.forEach((gr, idx) => {
        const pulse = 0.5 + 0.5 * Math.sin(this.clock * 10 - idx * 0.8);
        gr.mat.emissive.setHex(0xFFD43B);
        gr.mat.emissiveIntensity = 0.5 + pulse * 1.4;
      });
      if (this.healScreenMat) {
        this.healScreenMat.emissive.setHex(0x4EE89B);
        this.healScreenMat.emissiveIntensity = 0.9 + 0.4 * Math.sin(this.clock * 12);
      }
      if (this.healAnim.timer <= 0) {
        this.healAnim.active = false;
        this.healAnim.slotBalls.forEach((sb) => {
          sb.mat.emissiveIntensity = 0;
          sb.grp.position.y = sb.baseY;
        });
        this.healAnim.glowRings.forEach((gr) => {
          gr.mat.emissive.setHex(0x60CFFF);
          gr.mat.emissiveIntensity = 0.35;
        });
        if (this.healScreenMat) {
          this.healScreenMat.emissive.setHex(0x35B8F2);
          this.healScreenMat.emissiveIntensity = 0.55;
        }
      }
    }

    // 6. 学生治愈光粒特效
    if (this.studentHealFx.active && this.studentHealFx.group) {
      this.studentHealFx.timer = Math.max(0, this.studentHealFx.timer - dt);
      if (walkOn) {
        this.studentHealFx.group.position.set(walkPos.x, walkPos.y, walkPos.z);
      }
      const p = 1 - this.studentHealFx.timer / 2.8;
      this.studentHealFx.orbs.forEach((o) => {
        const a = o.ang + this.clock * 3.8;
        const r = 0.85 - p * 0.25;
        o.mesh.position.set(Math.cos(a) * r, 0.35 + ((o.hOff + p * 1.8) % 1.85), Math.sin(a) * r);
        const sc = Math.sin(Math.min(1, p) * Math.PI);
        o.mesh.scale.setScalar(0.3 + sc * 0.9);
      });
      if (this.studentHealFx.timer <= 0) {
        this.studentHealFx.active = false;
        this.studentHealFx.group.visible = false;
      }
    }

    // 7. 室外急救车与君莎警用摩托蓝红灯温和闪烁 + 夜间招牌提亮
    const alt = Math.floor(this.clock * 3.2) % 2 === 0;
    if (this.ambulanceLights.length === 2) {
      this.ambulanceLights[0].emissiveIntensity = alt ? 1.5 : 0.15;
      this.ambulanceLights[1].emissiveIntensity = alt ? 0.15 : 1.5;
    }
    if (this.jennyLights.length === 2) {
      this.jennyLights[0].emissiveIntensity = alt ? 0.25 : 1.55;
      this.jennyLights[1].emissiveIntensity = alt ? 1.55 : 0.25;
    }
    if (this.m.signMat) {
      this.m.signMat.emissiveIntensity = isNight ? 0.85 : 0.30;
    }
  }

  getDebugSnapshot(walkPos) {
    return {
      bounds: { ...HOSPITAL_BOUNDS },
      doorOpen: this.door.open,
      doorAmt: Number(this.door.amt.toFixed(3)),
      inside: walkPos ? this.isInsideBuilding(walkPos.x, walkPos.z) : false,
      floor: walkPos ? this.getFloorIndex(walkPos.x, walkPos.z, walkPos.y) : 0,
      healAnimActive: this.healAnim.active,
      studentHp: this.persisted.studentHp,
      studentBuff: this.persisted.studentBuff,
      studentTreatCount: this.persisted.studentTreatCount,
      pokemonHealCount: this.persisted.pokemonHealCount,
      elevTargetFloor: this.elevTargetFloor,
      nurseCount: this.nurses.length,
    };
  }
}
