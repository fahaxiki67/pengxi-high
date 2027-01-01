// 蓬溪中学 · 时光影集 v33 童年奇遇：亚古兽 & 皮卡丘 3D 雕塑引擎（零新增 WebGL 纹理）
// 严格 0 新增 WebGL 纹理：采用平滑放样 loft + ExtrudeGeometry + 顶点色合批（MeshStandardMaterial vertexColors:true）
// 造型比例与配色忠实参照初代第一季官方 TV 设定（AG 彩稿 / D43 决定稿 & 1998.7.31 修订版 P08/P09），统一面向 +Z、脚底精准落于 y=0。
import * as T from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js?v=34';

export const CHILDHOOD_STORAGE_KEY = 'pengxi_childhood_on';

export const mascotMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.62,
  metalness: 0.02,
});

export function loft(rows, n = 22, power = 1, warp = null) {
  const xyz = [];
  const ids = [];
  const round = (v) => Math.sign(v) * Math.pow(Math.abs(v), power);
  rows.forEach(([y, w, d, x = 0, z = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const s = Math.sin(a);
      const c = Math.cos(a);
      xyz.push(x + w * round(s), y + (warp ? warp(c, s, j) : 0), z + d * round(c));
      if (j) {
        const l = (j - 1) * n + i;
        const r = (j - 1) * n + ((i + 1) % n);
        ids.push(l, r, l + n, r, r + n, l + n);
      }
    }
  });
  const end = (rows.length - 1) * n;
  for (let i = 1; i < n - 1; i++) ids.push(0, i + 1, i, end, end + i, end + i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(ids);
  g.computeVertexNormals();
  return g;
}

// 沿 Z 轴纵向雕塑放样：每个切片为 [z, halfW, halfH, cx, cy, power?]，支持按角度 (cosY, sinX, j) 精准塑形（专用于一体化恐龙头骨与吻部）
export function loftZ(rows, n = 28, defaultPower = 0.85, warp = null) {
  const xyz = [];
  const ids = [];
  const round = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  rows.forEach(([z, w, h, cx = 0, cy = 0, p = defaultPower], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const sx = Math.sin(a); // +1 右, -1 左
      const cyA = Math.cos(a); // +1 顶, -1 底
      let px = cx + w * round(sx, p);
      let py = cy + h * round(cyA, p);
      let pz = z;
      if (warp) {
        const delta = warp(sx, cyA, j, px, py, pz);
        if (delta) {
          if (delta[0]) px += delta[0];
          if (delta[1]) py += delta[1];
          if (delta[2]) pz += delta[2];
        }
      }
      xyz.push(px, py, pz);
      if (j) {
        const l = (j - 1) * n + i;
        const r = (j - 1) * n + ((i + 1) % n);
        ids.push(l, l + n, r, r, l + n, r + n);
      }
    }
  });
  const end = (rows.length - 1) * n;
  for (let i = 1; i < n - 1; i++) ids.push(0, i, i + 1, end, end + i + 1, end + i);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(ids);
  g.computeVertexNormals();
  return g;
}

// 沿 3D 骨架路径做变半径平滑放样（用于粗壮前臂与恐龙大爪等非等径肢体）
export function loftBone(pts, seg = 14) {
  // pts: [[x, y, z, rx, ry], ...]
  const xyz = [];
  const ids = [];
  const tangents = [];
  for (let j = 0; j < pts.length; j++) {
    const prev = pts[Math.max(0, j - 1)];
    const next = pts[Math.min(pts.length - 1, j + 1)];
    const t = new T.Vector3(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
    tangents.push(t);
  }
  let up = new T.Vector3(0, 1, 0);
  if (Math.abs(tangents[0].dot(up)) > 0.92) up.set(0, 0, 1);
  let normal = new T.Vector3().crossVectors(up, tangents[0]).normalize();
  let binormal = new T.Vector3().crossVectors(tangents[0], normal).normalize();

  for (let j = 0; j < pts.length; j++) {
    const [px, py, pz, r1, r2 = r1] = pts[j];
    const t = tangents[j];
    if (j > 0) {
      const prevT = tangents[j - 1];
      const axis = new T.Vector3().crossVectors(prevT, t);
      const len = axis.length();
      if (len > 1e-5) {
        const ang = Math.asin(Math.min(1, len));
        axis.normalize();
        normal.applyAxisAngle(axis, ang).normalize();
        binormal.crossVectors(t, normal).normalize();
      }
    }
    for (let i = 0; i < seg; i++) {
      const a = (i * 2 * Math.PI) / seg;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      xyz.push(
        px + normal.x * (r1 * ca) + binormal.x * (r2 * sa),
        py + normal.y * (r1 * ca) + binormal.y * (r2 * sa),
        pz + normal.z * (r1 * ca) + binormal.z * (r2 * sa)
      );
      if (j) {
        const l = (j - 1) * seg + i;
        const r = (j - 1) * seg + ((i + 1) % seg);
        ids.push(l, r, l + seg, r, r + seg, l + seg);
      }
    }
  }
  const end = (pts.length - 1) * seg;
  for (let i = 1; i < seg - 1; i++) ids.push(0, i + 1, i, end, end + i, end + i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(ids);
  g.computeVertexNormals();
  return g;
}

export class SculptBatch {
  constructor() {
    this.shapes = [];
  }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    if (x || y || z) g.translate(x, y, z);
    if (!g.attributes.normal) g.computeVertexNormals();
    const rgb = new T.Color(col);
    const cnt = g.attributes.position.count;
    const colors = new Float32Array(cnt * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.shapes.push(g);
  }
  addGrad(geo, colBot, colTop, yMin, yMax, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    if (x || y || z) g.translate(x, y, z);
    if (!g.attributes.normal) g.computeVertexNormals();
    const c1 = new T.Color(colBot);
    const c2 = new T.Color(colTop);
    const tmp = new T.Color();
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const span = Math.max(0.0001, yMax - yMin);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, Math.min(1, (pos.getY(i) - yMin) / span));
      tmp.copy(c1).lerp(c2, t);
      tmp.toArray(colors, i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.shapes.push(g);
  }
  oval(col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, seg = 16) {
    const g = new T.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.72))).scale(w, h, d);
    this.add(g, col, x, y, z, rx, ry, rz);
  }
  cone(col, x, y, z, rBot, h, rx = 0, ry = 0, rz = 0, seg = 10) {
    const g = new T.ConeGeometry(rBot, h, seg);
    this.add(g, col, x, y, z, rx, ry, rz);
  }
  tube(col, pts, r, seg = 10, tubular = 16) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    const g = new T.TubeGeometry(curve, tubular, r, seg, false);
    this.add(g, col);
  }
  mount(parent, castShadow = true) {
    const merged = mergeGeometries(this.shapes, false);
    for (let i = 0; i < this.shapes.length; i++) this.shapes[i].dispose();
    this.shapes.length = 0;
    const mesh = new T.Mesh(merged, mascotMat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

export function makeSoftFootShadow(radius = 0.36) {
  const g = new T.CircleGeometry(radius, 20);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i)) / radius;
    const a = Math.max(0, 1 - r * r) * 0.24;
    colors[i * 4] = 0.14;
    colors[i * 4 + 1] = 0.12;
    colors[i * 4 + 2] = 0.10;
    colors[i * 4 + 3] = a;
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 4));
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  );
  m.position.y = 0.012;
  return m;
}

// ---------------------------------------------------------------------------
// 1. 亚古兽（Agumon）——初代第一季 AG 展览彩稿 + D43 决定稿精雕重构版（v58.3）
//    核心修正：一体化 Z 向放样方圆大恐龙头吻（彻底去小熊耳球与扁鸭嘴）、半嵌翠绿大眼与上眼角、
//    粗壮前臂与大白弯爪、宽厚一体上翘三角恐龙尾、明朗饱和金橙黄配色。
// ---------------------------------------------------------------------------
export function buildAgumonSculpt() {
  const root = new T.Group();
  root.name = 'mascot_agumon';

  // 初代 AG 彩稿正宗明朗金橙黄（阳光下饱满鲜活不发暗）
  const ORANGE = 0xFAAE28;
  const ORANGE_HI = 0xFFCB4D;
  const ORANGE_SH = 0xE69218;
  const EYE_GREEN = 0x1ED25E;
  const EYE_DARK = 0x0B7A34;
  const INK = 0x191716;
  const WHITE = 0xFFFDF8;
  const CLAW = 0xFCFBF7;
  const NOSTRIL = 0x8F4E10;
  const MOUTH_LINE = 0x6E380E;

  root.add(makeSoftFootShadow(0.40));

  const bodyRig = new T.Group();
  root.add(bodyRig);

  // 辅助：3 段弧形立体弯曲大恐龙爪（厚实、微弯、锐利）
  const addCurvedClaw = (batch, base, dir, downVec, len, rBase, col = CLAW) => {
    const b = new T.Vector3(...base);
    const d = new T.Vector3(...dir).normalize();
    const dn = new T.Vector3(...downVec).normalize();
    const p0 = b.clone();
    const p1 = b.clone().addScaledVector(d, len * 0.36).addScaledVector(dn, len * 0.04);
    const p2 = b.clone().addScaledVector(d, len * 0.72).addScaledVector(dn, len * 0.14);
    const p3 = b.clone().addScaledVector(d, len * 1.00).addScaledVector(dn, len * 0.28);
    batch.add(
      loftBone([
        [p0.x, p0.y, p0.z, rBase, rBase * 0.88],
        [p1.x, p1.y, p1.z, rBase * 0.82, rBase * 0.72],
        [p2.x, p2.y, p2.z, rBase * 0.44, rBase * 0.38],
        [p3.x, p3.y, p3.z, 0.003, 0.003],
      ], 10),
      col
    );
  };

  // --- 躯干（略微前倾的小霸王龙体态 + 粗短脖子 + 强壮恐龙大腿与超大三趾脚丫）---
  const bBody = new SculptBatch();

  bBody.addGrad(
    loft([
      [0.185, 0.145, 0.148, 0, -0.024],
      [0.255, 0.196, 0.196, 0, -0.006],
      [0.355, 0.208, 0.214, 0,  0.018], // 圆润结实的小肚腩
      [0.455, 0.188, 0.186, 0,  0.014],
      [0.535, 0.166, 0.158, 0,  0.010], // 宽厚肩胸
      [0.595, 0.134, 0.128, 0,  0.010], // 粗壮厚实脖子
      [0.658, 0.108, 0.104, 0,  0.010], // 深入头颅内部，平滑零接缝无重面
    ], 26, 0.88),
    ORANGE_SH, ORANGE_HI, 0.185, 0.658
  );

  // 强壮恐龙双腿（反曲大腿轮廓 + 短粗脚踝 + 宽厚三趾大脚掌与粗大白脚爪，脚底严落 y=0）
  for (const s of [-1, 1]) {
    const lx = s * 0.146;
    // 饱满臀腿外扩肌理
    bBody.oval(ORANGE, lx + s * 0.014, 0.250, -0.018, 0.104, 0.122, 0.114, 0.16, 0, s * -0.10, 16);
    // 反曲小腿过渡（膝微前探、踝微后收）
    bBody.add(
      loft([
        [0.056, 0.076, 0.080, lx + s * 0.014, -0.024],
        [0.138, 0.086, 0.092, lx + s * 0.006,  0.008],
        [0.232, 0.098, 0.106, lx + s * 0.004, -0.010],
      ], 18, 0.90),
      ORANGE
    );
    // 超级宽厚结实的大脚掌（微外八，贴地 y=0）
    const fx = lx + s * 0.020;
    bBody.add(
      loft([
        [0.000, 0.120, 0.164, fx, 0.048],
        [0.028, 0.128, 0.172, fx, 0.052],
        [0.062, 0.114, 0.146, fx, 0.036],
        [0.094, 0.082, 0.100, fx, 0.002],
      ], 20, 0.78),
      ORANGE
    );
    // 3 根厚实饱满的脚趾 + 粗壮洁白大脚爪
    const toeSpecs = [
      { ox: -0.072 * s, oz: 0.186, yaw: -0.26 * s, sc: 0.94 },
      { ox:  0.006 * s, oz: 0.206, yaw:  0.03 * s, sc: 1.08 },
      { ox:  0.080 * s, oz: 0.176, yaw:  0.28 * s, sc: 0.92 },
    ];
    for (const ts of toeSpecs) {
      const tx = fx + ts.ox;
      bBody.oval(ORANGE_HI, tx, 0.038, ts.oz - 0.032, 0.040 * ts.sc, 0.034 * ts.sc, 0.048 * ts.sc, 0, ts.yaw, 0, 12);
      addCurvedClaw(
        bBody,
        [tx + Math.sin(ts.yaw) * 0.012, 0.034, ts.oz - 0.002],
        [Math.sin(ts.yaw), -0.06, Math.cos(ts.yaw)],
        [0, -1, 0],
        0.092 * ts.sc,
        0.029 * ts.sc,
        CLAW
      );
    }
  }
  bBody.mount(bodyRig);

  // --- 宽厚一体上翘三角形恐龙尾（直接由腰臀后部饱满延展，绝非细鼠尾）---
  const tailPivot = new T.Group();
  tailPivot.position.set(0, 0.285, -0.095);
  bodyRig.add(tailPivot);
  {
    const bt = new SculptBatch();
    bt.addGrad(
      loftZ([
        [-0.300, 0.014, 0.016, 0,  0.145, 0.85], // 尾尖短粗上翘
        [-0.255, 0.048, 0.056, 0,  0.118, 0.84],
        [-0.195, 0.088, 0.096, 0,  0.082, 0.84],
        [-0.120, 0.124, 0.128, 0,  0.042, 0.86],
        [-0.045, 0.148, 0.142, 0,  0.012, 0.90], // 宽厚连体尾根无缝融进臀背
        [ 0.020, 0.130, 0.125, 0,  0.002, 0.92],
      ], 20, 0.86),
      ORANGE_SH, ORANGE, -0.10, 0.17
    );
    bt.mount(tailPivot);
  }

  // --- 双臂（由宽肩自然过渡、前臂明显加粗宽厚 + 3 根超大雪白弯曲恐龙爪）---
  const buildArm = (side, raised = false) => {
    const pivot = new T.Group();
    pivot.position.set(side * 0.158, 0.500, 0.014);
    bodyRig.add(pivot);
    const ba = new SculptBatch();

    if (raised) {
      // 左臂：友好微屈上抬打招呼（还原 AG 彩稿正视图经典姿势，前臂渐粗饱满）
      ba.add(
        loftBone([
          [-side * 0.022,  0.008, -0.006, 0.068, 0.066], // 深入肩窝无接缝
          [ side * 0.048, -0.028,  0.016, 0.056, 0.054],
          [ side * 0.122, -0.048,  0.042, 0.058, 0.056], // 肘部微屈
          [ side * 0.205, -0.016,  0.076, 0.066, 0.060], // 粗壮前臂
          [ side * 0.278,  0.028,  0.112, 0.070, 0.054], // 宽厚手掌
          [ side * 0.312,  0.048,  0.128, 0.052, 0.038],
        ], 16),
        ORANGE
      );
      // 3 根醒目大白恐龙爪向外张开微弯
      const claws = [
        { p: [side * 0.296, 0.076, 0.140], d: [side * 0.85,  0.46, 0.30], dn: [0, -0.5, 0.85], len: 0.122, r: 0.025 },
        { p: [side * 0.308, 0.046, 0.132], d: [side * 0.96,  0.18, 0.22], dn: [0, -0.7, 0.70], len: 0.138, r: 0.027 },
        { p: [side * 0.296, 0.014, 0.116], d: [side * 0.92, -0.18, 0.14], dn: [0, -0.8, 0.55], len: 0.118, r: 0.024 },
      ];
      for (const c of claws) addCurvedClaw(ba, c.p, c.d, c.dn, c.len, c.r, CLAW);
    } else {
      // 右臂：自然下垂微前探，前臂粗壮有力 + 标志大白弯爪垂至大腿旁
      ba.add(
        loftBone([
          [-side * 0.022,  0.008, -0.006, 0.068, 0.066],
          [ side * 0.050, -0.068,  0.018, 0.058, 0.056],
          [ side * 0.088, -0.155,  0.052, 0.064, 0.062],
          [ side * 0.098, -0.242,  0.104, 0.072, 0.066], // 粗壮宽厚前臂
          [ side * 0.086, -0.302,  0.146, 0.068, 0.054], // 厚实手掌
          [ side * 0.076, -0.332,  0.166, 0.050, 0.038],
        ], 16),
        ORANGE
      );
      const claws = [
        { p: [side * 0.042, -0.320, 0.164], d: [-0.30, -0.82, 0.50], dn: [-0.3, 0, -0.95], len: 0.116, r: 0.021 },
        { p: [side * 0.076, -0.328, 0.182], d: [ 0.00, -0.80, 0.60], dn: [ 0.0, 0, -1.00], len: 0.132, r: 0.023 },
        { p: [side * 0.110, -0.316, 0.158], d: [ 0.30, -0.82, 0.46], dn: [ 0.3, 0, -0.95], len: 0.114, r: 0.020 },
      ];
      for (const c of claws) addCurvedClaw(ba, c.p, c.d, c.dn, c.len, c.r, CLAW);
    }
    ba.mount(pivot);
    return pivot;
  };
  const rightArm = buildArm(-1, false);
  const leftArm = buildArm(1, true);

  // --- 头部（Z 向一体化方圆恐龙头骨+饱满额头+柔和鼻梁折角+方圆大吻部）---
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.585, 0.016);
  bodyRig.add(headPivot);
  {
    const bh = new SculptBatch();

    // 1. 一体化上颅骨 + 饱满圆额 + 融合式方圆额角 + 柔和鼻梁折角 + 宽厚大吻部
    const skullWarp = (sx, cyA, j) => {
      let dy = 0;
      let dx = 0;
      // 后颅与额顶融合式微方圆双骨棱（介于圆平与小耳之间，正背面见柔和方圆双额角）
      if (j >= 1 && j <= 4 && cyA > 0.30) {
        const topMask = (cyA - 0.30) / 0.70;
        const crestWeight = j === 2 ? 1.0 : j === 3 ? 0.88 : j === 1 ? 0.45 : 0.40;
        const ridge = Math.exp(-Math.pow((Math.abs(sx) - 0.68) / 0.25, 2));
        const valley = Math.exp(-Math.pow(sx / 0.34, 2));
        dy += topMask * crestWeight * (0.032 * ridge - 0.010 * valley);
        dx += Math.sign(sx) * topMask * crestWeight * 0.012 * ridge;
      }
      // 吻部中前段下沿微平收，自然承托微笑上唇线
      if (j >= 5 && j <= 8 && cyA < -0.20) {
        const botMask = (-cyA - 0.20) / 0.80;
        dy += botMask * 0.010;
      }
      return [dx, dy, 0];
    };

    bh.addGrad(
      loftZ([
        [-0.172, 0.048, 0.050, 0, 0.215, 0.88], // 后脑勺圆润收尾
        [-0.136, 0.152, 0.158, 0, 0.232, 0.80],
        [-0.068, 0.194, 0.188, 0, 0.236, 0.76], // 后颅饱满最宽处（头顶微方圆双额棱）
        [ 0.022, 0.198, 0.188, 0, 0.230, 0.74], // 饱满圆额（侧面形成清晰可爱脑门轮廓）
        [ 0.098, 0.176, 0.150, 0, 0.194, 0.70], // 眼眶前柔和鼻梁折角！
        [ 0.178, 0.156, 0.118, 0, 0.168, 0.66], // 厚实方圆大吻中段（宽阔有力）
        [ 0.264, 0.140, 0.096, 0, 0.148, 0.64], // 宽厚钝方吻前段
        [ 0.336, 0.114, 0.072, 0, 0.135, 0.68], // 吻端倒角收口
        [ 0.368, 0.054, 0.036, 0, 0.128, 0.80], // 钝方圆吻尖正面
      ], 32, 0.76, skullWarp),
      ORANGE_SH, ORANGE_HI, 0.01, 0.435
    );

    // 2. 宽厚圆润下颌（与上吻和颈部自然一体）
    bh.addGrad(
      loftZ([
        [-0.055, 0.132, 0.066, 0, 0.062, 0.86],
        [ 0.045, 0.156, 0.064, 0, 0.060, 0.78],
        [ 0.148, 0.144, 0.054, 0, 0.062, 0.72],
        [ 0.246, 0.124, 0.044, 0, 0.068, 0.68],
        [ 0.316, 0.090, 0.034, 0, 0.074, 0.72],
        [ 0.344, 0.042, 0.018, 0, 0.078, 0.82],
      ], 26, 0.76),
      ORANGE_SH, ORANGE, 0.00, 0.12
    );

    // 3. 轻盈元气微笑大嘴线 + 6 颗醒目洁白小尖牙
    bh.tube(MOUTH_LINE, [
      [-0.168, 0.126, 0.100],
      [-0.152, 0.092, 0.198],
      [-0.124, 0.076, 0.292],
      [-0.068, 0.072, 0.348],
      [ 0.000, 0.072, 0.362],
      [ 0.068, 0.072, 0.348],
      [ 0.124, 0.076, 0.292],
      [ 0.152, 0.092, 0.198],
      [ 0.168, 0.126, 0.100],
    ], 0.0046, 6, 22);

    // 3 对标志白色小尖犬牙（位置精准醒目）
    for (const s of [-1, 1]) {
      bh.cone(WHITE, s * 0.060, 0.066, 0.344, 0.013, 0.032, Math.PI, 0, s * 0.08, 6);
      bh.cone(WHITE, s * 0.120, 0.072, 0.280, 0.015, 0.038, Math.PI, 0, s * 0.12, 6);
      bh.cone(WHITE, s * 0.148, 0.086, 0.192, 0.013, 0.032, Math.PI, 0, s * 0.15, 6);
    }

    // 4. 吻端前上方一对清晰小鼻孔（正面/45° 一目了然）
    for (const s of [-1, 1]) {
      bh.oval(NOSTRIL, s * 0.056, 0.172, 0.348, 0.012, 0.0085, 0.010, 0.28, s * 0.36, s * -0.26, 8);
    }

    // 5. 半嵌式翡翠绿动漫大眼（正面清晰完整可见亮绿大眼 + 45°/侧面神采奕奕）
    for (const s of [-1, 1]) {
      const ex = s * 0.146;
      const ey = 0.256;
      const ez = 0.108;
      const yaw = s * 0.50;   // 黄金朝向角：正面清晰露出整只翡翠绿大眼与高光，侧面依然圆润大气！
      const pitch = -0.10;
      const roll = s * -0.04;
      const nx = Math.sin(yaw);
      const nz = Math.cos(yaw);
      const push = (dist) => [ex + nx * dist, ey, ez + nz * dist];

      // 黑色利落眼框 + 后上眼角微挑
      bh.oval(INK, ...push(0.000), 0.058, 0.078, 0.017, pitch, yaw, roll, 16);
      bh.oval(INK, ex + nx * 0.002 - nz * s * 0.042, ey + 0.046, ez + nz * 0.002 + nx * s * 0.042 - 0.016, 0.020, 0.010, 0.010, pitch, yaw, s * 0.20, 8);
      // 洁白眼白
      bh.oval(WHITE, ...push(0.0045), 0.050, 0.070, 0.016, pitch, yaw, roll, 16);
      // 亮翡翠绿大虹膜
      bh.oval(EYE_GREEN, ...push(0.009), 0.042, 0.060, 0.014, pitch, yaw, roll, 16);
      // 上半深翠绿阴影月牙
      bh.oval(EYE_DARK, ex + nx * 0.011, ey + 0.020, ez + nz * 0.011, 0.034, 0.024, 0.013, pitch, yaw, roll, 12);
      // 中央纯黑竖椭圆瞳孔
      bh.oval(INK, ...push(0.013), 0.022, 0.036, 0.012, pitch, yaw, roll, 14);
      // 左上大颗明亮白色主高光
      bh.oval(WHITE, ex + nx * 0.018 - s * 0.006, ey + 0.026, ez + nz * 0.018 + 0.012, 0.016, 0.019, 0.008, pitch, yaw, roll, 10);
      // 下缘柔和浅翠反光点
      bh.oval(0xB8FCD0, ex + nx * 0.017, ey - 0.026, ez + nz * 0.017, 0.010, 0.008, 0.006, pitch, yaw, roll, 8);
    }

    bh.mount(headPivot);
  }

  return {
    root,
    parts: { bodyRig, headPivot, tailPivot, leftArm, rightArm },
    update(t) {
      const breath = Math.sin(t * 2.2);
      bodyRig.position.y = Math.max(0, breath * 0.012);
      bodyRig.scale.set(1 + breath * 0.012, 1 - breath * 0.010, 1 + breath * 0.012);
      headPivot.rotation.x = Math.sin(t * 1.45) * 0.045;
      headPivot.rotation.y = Math.sin(t * 0.85) * 0.09;
      tailPivot.rotation.y = Math.sin(t * 3.1) * 0.16;
      leftArm.rotation.z = Math.sin(t * 3.4) * 0.11;
      rightArm.rotation.x = Math.sin(t * 1.8) * 0.05;
    },
  };
}

// ---------------------------------------------------------------------------
// 2. 皮卡丘（Pikachu）——1998.7.31 修订版 P08/P09 初代肥嘟嘟胖皮精雕版
// ---------------------------------------------------------------------------
export function buildPikachuSculpt() {
  const root = new T.Group();
  root.name = 'mascot_pikachu';

  // 清甜明快暖黄（绝不发绿发暗）
  const YELLOW = 0xFFE033;
  const YELLOW_HI = 0xFFEB5C;
  const YELLOW_SH = 0xEBC21E;
  const CHEEK_RED = 0xEF352C;   // 鲜明圆润大红电囊
  const STRIPE_BRN = 0x7A4620;  // 背部两条横纹 & 闪电尾根深棕
  const INK = 0x18191D;
  const WHITE = 0xFFFFFF;
  const MOUTH_COL = 0x4E2E14;

  root.add(makeSoftFootShadow(0.32));

  const bodyRig = new T.Group();
  root.add(bodyRig);

  const bb = new SculptBatch();

  // 一体化初代胖皮圆滚滚葫芦身躯（脸颊自然丰满，不再用外球遮盖红电囊！）
  bb.addGrad(
    loft([
      [0.045, 0.142, 0.136, 0, -0.008],
      [0.095, 0.196, 0.186, 0, -0.004],
      [0.175, 0.214, 0.204, 0, 0.004],
      [0.265, 0.196, 0.186, 0, 0.006],
      [0.345, 0.168, 0.160, 0, 0.004],
      [0.415, 0.194, 0.180, 0, 0.010], // 饱满圆润双颊直接放样一体成型！
      [0.485, 0.186, 0.176, 0, 0.008],
      [0.560, 0.162, 0.155, 0, 0.000],
      [0.615, 0.112, 0.108, 0, -0.004],
      [0.642, 0.045, 0.044, 0, -0.006],
    ], 28, 0.94),
    YELLOW_SH, YELLOW_HI, 0.045, 0.645
  );

  // 微微前翘的可爱小嘴部弧面（收敛不挡五官）
  bb.oval(YELLOW_HI, 0, 0.440, 0.156, 0.058, 0.036, 0.034, 0, 0, 0, 12);

  // 背部两条标志性深棕色水平横纹（紧贴背弧，正背/侧面清晰）
  for (const [sy, sz, halfW, h] of [
    [0.295, -0.170, 0.126, 0.024],
    [0.195, -0.190, 0.140, 0.026],
  ]) {
    bb.tube(STRIPE_BRN, [
      [-halfW, sy, sz + 0.054],
      [-halfW * 0.55, sy, sz + 0.010],
      [0, sy, sz - 0.004],
      [halfW * 0.55, sy, sz + 0.010],
      [halfW, sy, sz + 0.054],
    ], h, 8, 16);
  }

  // 短圆胖手臂（胸前轻收）
  for (const s of [-1, 1]) {
    bb.tube(YELLOW, [
      [s * 0.158, 0.342, 0.046],
      [s * 0.142, 0.272, 0.116],
      [s * 0.112, 0.226, 0.148],
    ], 0.042, 12, 10);
    bb.oval(YELLOW_HI, s * 0.106, 0.214, 0.158, 0.034, 0.030, 0.032, 0, 0, 0, 10);
    for (let f = -1; f <= 1; f++) {
      bb.cone(YELLOW_HI, s * 0.106 + f * 0.015, 0.195, 0.170, 0.0085, 0.020, Math.PI * 0.88, 0, 0, 6);
    }
  }

  // 底部浑圆大腿与微外八扁圆小脚丫（脚底严落 y=0）
  for (const s of [-1, 1]) {
    bb.oval(YELLOW, s * 0.130, 0.108, 0.020, 0.070, 0.072, 0.076, 0, 0, 0, 12);
    const fx = s * 0.126;
    const yaw = s * 0.36;
    bb.add(
      loft([
        [0.000, 0.042, 0.082, 0, 0.024],
        [0.016, 0.046, 0.088, 0, 0.026],
        [0.034, 0.040, 0.076, 0, 0.018],
        [0.046, 0.026, 0.046, 0, 0.004],
      ], 14, 0.82),
      YELLOW, fx, 0, 0.038, 0, yaw, 0
    );
    for (const tz of [-0.020, 0, 0.020]) {
      const tx = fx + Math.sin(yaw) * 0.108 + Math.cos(yaw) * tz;
      const tzW = 0.038 + Math.cos(yaw) * 0.108 - Math.sin(yaw) * tz;
      bb.oval(YELLOW_HI, tx, 0.015, tzW, 0.012, 0.012, 0.016, 0, yaw, 0, 8);
    }
  }

  // --- 五官（完全外露、清晰立体：黑圆眼+大白高光 + 鲜红圆电囊 + 小黑鼻 + W 形小猫嘴）---
  for (const s of [-1, 1]) {
    const ex = s * 0.076;
    const ey = 0.490;
    const ez = 0.168;
    const eyaw = s * 0.28;
    bb.oval(INK, ex, ey, ez, 0.034, 0.037, 0.020, -0.04, eyaw, 0, 14);
    bb.oval(WHITE, ex - 0.009 + s * 0.003, ey + 0.012, ez + 0.015, 0.013, 0.014, 0.008, -0.04, eyaw, 0, 10);
    // 鲜红大圆电囊：精准贴于双颊外曲面最外层，正面/45°/侧面都超醒目！
    bb.oval(CHEEK_RED, s * 0.136, 0.422, 0.138, 0.042, 0.042, 0.022, 0.04, s * 0.56, 0, 16);
  }
  // 精致倒三角小黑鼻头（清晰外露）
  bb.oval(INK, 0, 0.464, 0.188, 0.012, 0.0085, 0.009, 0, 0, 0, 10);
  // 标志 W 形小猫微笑嘴（清晰外露于吻面最外侧）
  bb.tube(MOUTH_COL, [
    [-0.038, 0.432, 0.182],
    [-0.019, 0.423, 0.192],
    [0.000,  0.435, 0.194],
    [0.019,  0.423, 0.192],
    [0.038,  0.432, 0.182],
  ], 0.0052, 6, 16);

  bb.mount(bodyRig);

  // --- 长尖耳（尖端 1/3 利落深黑）---
  const buildEar = (side, baseTiltZ, baseTiltX) => {
    const piv = new T.Group();
    piv.position.set(side * 0.095, 0.592, -0.005);
    piv.rotation.set(baseTiltX, 0, baseTiltZ);
    bodyRig.add(piv);

    const be = new SculptBatch();
    be.add(
      loft([
        [0.000, 0.042, 0.036],
        [0.055, 0.050, 0.042, 0, 0.004],
        [0.130, 0.046, 0.038, 0, 0.005],
        [0.205, 0.036, 0.030, 0, 0.002],
      ], 16, 0.92),
      YELLOW_HI
    );
    be.add(
      loft([
        [0.200, 0.0365, 0.0305, 0, 0.002],
        [0.255, 0.024,  0.020,  0, -0.002],
        [0.298, 0.011,  0.010,  0, -0.005],
        [0.318, 0.003,  0.003,  0, -0.006],
      ], 16, 0.92),
      INK
    );
    be.mount(piv);
    return piv;
  };
  const leftEar = buildEar(1, -0.56, -0.10);
  const rightEar = buildEar(-1, 0.70, -0.08);

  // --- 3 段折角立体闪电尾（带倒角厚度 + 尾根深棕锯齿分色）---
  const tailPivot = new T.Group();
  tailPivot.position.set(0, 0.135, -0.175);
  tailPivot.rotation.set(-0.22, -0.34, -0.12);
  bodyRig.add(tailPivot);
  {
    const bt = new SculptBatch();

    const brownShape = new T.Shape();
    brownShape.moveTo(0.00, 0.00);
    brownShape.lineTo(0.055, 0.018);
    brownShape.lineTo(0.115, 0.095);
    brownShape.lineTo(0.085, 0.112);
    brownShape.lineTo(0.105, 0.135);
    brownShape.lineTo(0.068, 0.145);
    brownShape.lineTo(0.078, 0.165);
    brownShape.lineTo(0.032, 0.155);
    brownShape.lineTo(0.050, 0.095);
    brownShape.lineTo(-0.015, 0.032);
    brownShape.closePath();

    const brownGeo = new T.ExtrudeGeometry(brownShape, {
      depth: 0.030,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    brownGeo.translate(0, 0, -0.015);
    bt.add(brownGeo, STRIPE_BRN, 0, 0, 0, 0, Math.PI * 0.5, 0);

    const yellowShape = new T.Shape();
    yellowShape.moveTo(0.032, 0.148);
    yellowShape.lineTo(0.108, 0.128);
    yellowShape.lineTo(0.175, 0.195);
    yellowShape.lineTo(0.132, 0.228);
    yellowShape.lineTo(0.258, 0.302);
    yellowShape.lineTo(0.205, 0.342);
    yellowShape.lineTo(0.395, 0.485);
    yellowShape.lineTo(0.235, 0.555);
    yellowShape.lineTo(0.118, 0.375);
    yellowShape.lineTo(0.152, 0.342);
    yellowShape.lineTo(0.055, 0.255);
    yellowShape.lineTo(0.092, 0.224);
    yellowShape.closePath();

    const yellowGeo = new T.ExtrudeGeometry(yellowShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    yellowGeo.translate(0, 0, -0.016);
    bt.add(yellowGeo, YELLOW_HI, 0, 0, 0, 0, Math.PI * 0.5, 0);

    bt.mount(tailPivot);
  }

  return {
    root,
    parts: { bodyRig, leftEar, rightEar, tailPivot },
    update(t) {
      const bounce = Math.sin(t * 2.8);
      bodyRig.position.y = Math.max(0, bounce * 0.014);
      bodyRig.scale.set(1 + bounce * 0.014, 1 - bounce * 0.012, 1 + bounce * 0.014);
      leftEar.rotation.z = -0.56 + Math.sin(t * 3.6) * 0.07;
      rightEar.rotation.z = 0.70 + Math.sin(t * 3.6 + 1.1) * 0.06;
      tailPivot.rotation.y = -0.34 + Math.sin(t * 4.4) * 0.14;
    },
  };
}

// ---------------------------------------------------------------------------
// 3. 校园小卖部童年门卫管理器（双年代单例共享零重复几何，精准落于开间零遮挡，独立开关可随时隐藏）
// ---------------------------------------------------------------------------
const GUARDIAN_SPOTS = {
  old: {
    agumon:  { x: -33.75, y: 0.62, z: -45.20, ry: Math.PI + 0.14 },
    pikachu: { x: -29.75, y: 0.62, z: -45.05, ry: Math.PI - 0.16 },
  },
  new: {
    agumon:  { x: -36.25, y: 0.62, z: -45.85, ry: Math.PI + 0.18 },
    pikachu: { x: -31.75, y: 0.62, z: -45.85, ry: Math.PI - 0.18 },
  },
};

export class YanwaiChildhoodGuardians {
  constructor({ campus, eraOld, eraNew, isOldEra }) {
    this.parent = campus || (eraOld && eraOld.parent) || eraOld;
    this.isOldEraFn = isOldEra || (() => true);
    this.enabled = this._loadEnabled();

    this.group = new T.Group();
    this.group.name = 'childhood_guardians_shared';
    this.agumon = buildAgumonSculpt();
    this.pikachu = buildPikachuSculpt();
    this.group.add(this.agumon.root, this.pikachu.root);
    if (this.parent) this.parent.add(this.group);

    this.syncVisibility();
  }

  _loadEnabled() {
    try {
      const raw = localStorage.getItem(CHILDHOOD_STORAGE_KEY);
      if (raw === null) return true;
      return raw === '1';
    } catch (_) {
      return true;
    }
  }

  setEnabled(on, persist = true) {
    this.enabled = Boolean(on);
    if (persist) {
      try { localStorage.setItem(CHILDHOOD_STORAGE_KEY, this.enabled ? '1' : '0'); } catch (_) {}
    }
    this.syncVisibility();
    return this.enabled;
  }

  syncVisibility() {
    const isOld = this.isOldEraFn();
    const spots = isOld ? GUARDIAN_SPOTS.old : GUARDIAN_SPOTS.new;
    this.agumon.root.position.set(spots.agumon.x, spots.agumon.y, spots.agumon.z);
    this.agumon.root.rotation.y = spots.agumon.ry;
    this.pikachu.root.position.set(spots.pikachu.x, spots.pikachu.y, spots.pikachu.z);
    this.pikachu.root.rotation.y = spots.pikachu.ry;
    this.group.visible = this.enabled;
  }

  update(animSec) {
    if (!this.enabled) return;
    this.agumon.update(animSec);
    this.pikachu.update(animSec + 0.7);
  }

  getDebugSnapshot() {
    const isOld = this.isOldEraFn();
    const ag = this.agumon.root;
    const pk = this.pikachu.root;
    return {
      enabled: this.enabled,
      era: isOld ? 'old' : 'new',
      agumon: { x: Number(ag.position.x.toFixed(2)), y: Number(ag.position.y.toFixed(2)), z: Number(ag.position.z.toFixed(2)), visible: this.enabled },
      pikachu: { x: Number(pk.position.x.toFixed(2)), y: Number(pk.position.y.toFixed(2)), z: Number(pk.position.z.toFixed(2)), visible: this.enabled },
    };
  }
}
