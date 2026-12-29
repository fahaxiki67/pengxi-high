// 蓬溪中学雕塑级程序化人物模块：统一面向 +Z、脚底精准落于 y=0、全顶点色 0 新增纹理。
// 覆盖 8 位漫步主角、10 位楼前向导（含远景 40 面代理）及全校师生共享平滑放样几何。
import * as T from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js?v=26';

const clothMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
const ivory = 0xfff6e7;
const ink = 0x272330;
const tan = 0xc78549;
const brass = 0xf9bf61;
const tightWinter = 0x242832;

const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex();
const dark = (c, t = 0.38) => new T.Color(c).multiplyScalar(1 - t).getHex();
const at = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};

// 水平截面由下到上放样；每层可独立偏移中心、改变宽高圆角与局部形变。
function loft(rows, n = 16, power = 1, warp = null) {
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

class Batch {
  constructor() {
    this.shapes = [];
  }
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (geo.attributes.uv) geo.deleteAttribute('uv');
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const rgb = new T.Color(col);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.shapes.push(geo);
  }
  oval(c, x, y, z, w, h, d, tilt = 0, n = 12) {
    this.add(new T.SphereGeometry(1, n, Math.max(6, Math.round(n / 2))).scale(w, h, d), c, x, y, z, 0, 0, tilt);
  }
  trim(c, pts, r, n = 6) {
    const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    this.add(new T.TubeGeometry(path, Math.max(3, pts.length * (n < 6 ? 1 : 2)), r, n, false), c);
  }
  panel(c, x, y, z, w, h, d, tilt = 0) {
    const k = Math.min(h * 0.24, w * 0.32, d * 0.45);
    this.add(
      loft([[-h / 2, w * 0.43, d * 0.4], [-h / 2 + k, w / 2, d / 2], [h / 2 - k, w / 2, d / 2], [h / 2, w * 0.43, d * 0.4]], 12, 0.42),
      c, x, y, z, 0, 0, tilt
    );
  }
  geometry() {
    const merged = mergeGeometries(this.shapes);
    for (let i = 0; i < this.shapes.length; i++) this.shapes[i].dispose();
    this.shapes.length = 0;
    return merged;
  }
  mount(node, castShadow = true) {
    const m = new T.Mesh(this.geometry(), clothMat);
    m.castShadow = castShadow;
    node.add(m);
    return m;
  }
}

function portrait(node, p) {
  const b = new Batch();
  const { hair, skin, cut, glasses } = p;
  const isCap = p.style === 'cap';
  const isSecurity = p.style === 'security';
  const isLong = cut === 'bob' || cut === 'long';
  const sheen = mix(hair, 0x795040, 0.12);
  const fringe = cut === 'crop' ? 0.024 : 0;

  // 圆润雕像头型与柔和下颌
  b.add(
    loft([
      [-0.166, 0.046, 0.062, 0, 0.025],
      [-0.15, 0.092, 0.10, 0, 0.018],
      [-0.115, 0.13, 0.13, 0, 0.01],
      [-0.052, 0.156, 0.151],
      [0.027, 0.162, 0.154],
      [0.105, 0.146, 0.134],
      [0.157, 0.084, 0.085],
    ], 24, 0.92),
    skin
  );

  // 双耳、腮红、有神圆豆眼与高光、自然弯眉、可选眼镜
  for (const s of [-1, 1]) {
    b.oval(skin, s * 0.155, -0.032, -0.002, 0.031, 0.045, 0.026);
    b.oval(0xd98971, s * 0.165, -0.035, 0.016, 0.013, 0.023, 0.008);
    b.oval(0xe99d83, s * 0.091, -0.071, 0.123, 0.026, 0.011, 0.007, s * -0.12);
    b.oval(ink, s * 0.063, -0.026, 0.142, 0.014, 0.023, 0.009);
    b.oval(ivory, s * 0.063 - 0.003, -0.018, 0.15, 0.0046, 0.005, 0.002);
    b.trim(hair, [[s * 0.036, 0.014, 0.152], [s * 0.064, 0.022, 0.143], [s * 0.09, 0.017, 0.132]], 0.005);
    if (glasses) {
      b.add(new T.TorusGeometry(0.046, 0.005, 6, 24).scale(1.16, 0.95, 1), ink, s * 0.066, -0.027, 0.158, 0, s * 0.22);
      b.trim(ink, [[s * 0.116, -0.02, 0.147], [s * 0.164, -0.013, 0.064], [s * 0.17, 0.002, -0.018]], 0.004);
    }
  }
  if (glasses) b.trim(ink, [[-0.016, -0.019, 0.166], [0, -0.014, 0.169], [0.016, -0.019, 0.166]], 0.0045);
  b.oval(mix(skin, 0xe59779, 0.4), 0, -0.056, 0.149, 0.014, 0.013, 0.012);
  b.trim(0x914f44, [[-0.029, -0.093, 0.14], [0, -0.102, 0.14], [0.029, -0.093, 0.14]], 0.0046);

  // 后脑到前额的连续发际线、侧分刘海与鬓角
  b.add(
    loft([
      [-0.014, 0.145, 0.117, 0, -0.015],
      [0.002, 0.171, 0.172, 0, -0.007],
      [0.038, 0.183, 0.18, 0, -0.007],
      [0.098, 0.173, 0.17, 0, -0.009],
      [0.16, 0.133, 0.136, -0.01, -0.008],
      [0.193, 0.074, 0.08, -0.014, -0.008],
      [0.202, 0.013, 0.013, -0.015, 0],
    ], 28, 1, (c, s, j) => (Math.max(-0.133, Math.min(0.08, c * 0.168 - 0.071)) + 0.013 * s) * [1, 0.92, 0.78, 0.43, 0.1, 0, 0][j]),
    hair
  );
  for (const s of [-1, 1]) {
    b.oval(hair, s * 0.155, 0.032, 0.041, 0.025, 0.077, 0.05, s * 0.11);
    if (isLong) b.oval(hair, s * 0.157, -0.042, 0.015, 0.034, 0.156, 0.078, s * 0.06);
    if (cut === 'twin') b.oval(hair, s * 0.154, -0.015, 0.058, 0.024, 0.095, 0.042, s * 0.08);
  }

  if (isSecurity) {
    // 校门保安深蓝大檐帽（帽墙 + 宽平帽顶 + 金色帽带 + 亮黑帽檐 + 金色徽章）
    const capBlue = p.accent || 0x20354b;
    b.add(loft([[0.062, 0.184, 0.19], [0.112, 0.186, 0.192], [0.175, 0.215, 0.222, 0, 0.008], [0.228, 0.202, 0.208, 0, 0.006], [0.244, 0.14, 0.145, 0, 0.004]], 24), capBlue);
    b.add(loft([[0.072, 0.191, 0.197], [0.096, 0.192, 0.198]], 22), brass);
    b.oval(0x1b1e24, 0, 0.066, 0.178, 0.168, 0.016, 0.128);
    b.oval(brass, 0, 0.148, 0.206, 0.032, 0.034, 0.009);
  } else if (isCap) {
    b.add(loft([[0.046, 0.19, 0.199], [0.105, 0.192, 0.195], [0.17, 0.156, 0.16], [0.223, 0.058, 0.058]], 20), p.accent || 0xb84a39);
    b.oval(p.accent || 0xb84a39, 0, 0.052, 0.169, 0.162, 0.017, 0.125);
    b.oval(ivory, 0, 0.11, 0.193, 0.027, 0.028, 0.005);
  } else {
    b.oval(sheen, -0.05, 0.109 + fringe, 0.118, 0.128, 0.051, 0.061, 0.39, 20);
    b.oval(hair, 0.105, 0.096 + fringe, 0.106, 0.082, 0.042, 0.055, -0.78, 16);
    if (cut === 'tousled') {
      b.oval(sheen, -0.073, 0.154, 0.036, 0.126, 0.044, 0.087, 0.21);
      b.oval(hair, 0.063, 0.164, 0.048, 0.09, 0.045, 0.078, -0.38);
      b.oval(hair, -0.043, 0.19, -0.017, 0.061, 0.02, 0.022, -0.51);
    }
    if (cut === 'crop') b.oval(sheen, 0.04, 0.173, 0.075, 0.107, 0.051, 0.084, -0.23);
  }

  if (isLong) {
    const bottom = cut === 'long' ? -0.335 : -0.195;
    b.add(
      loft([
        [bottom, 0.132, 0.048, 0, -0.132],
        [bottom + 0.034, 0.182, 0.084, 0, -0.114],
        [-0.086, 0.188, 0.113, 0, -0.079],
        [0.062, 0.172, 0.133, 0, -0.063],
        [0.142, 0.121, 0.095, 0, -0.045],
      ], 20),
      hair
    );
    for (const s of [-1, 1]) b.oval(sheen, s * 0.158, -0.113, -0.086, 0.023, 0.135, 0.059, s * 0.075);
    if (cut === 'long' && !p.noHairRibbon) {
      const rb = p.ribbonColor || 0xa6343c;
      b.oval(rb, -0.14, -0.065, -0.174, 0.054, 0.031, 0.023, 0.38);
      b.oval(mix(rb, 0xffffff, 0.14), -0.07, -0.071, -0.202, 0.052, 0.031, 0.024, -0.45);
      b.oval(brass, -0.105, -0.068, -0.211, 0.015, 0.017, 0.012);
    }
  }
  if (cut === 'pony' || cut === 'bun') {
    b.oval(hair, 0, 0.076, -0.18, 0.089, 0.088, 0.089);
    b.oval(p.accent || 0xc83a2b, 0, 0.075, -0.235, 0.069, 0.057, 0.035);
  }
  if (cut === 'twin') {
    const tieCol = p.accent || 0xd4403a;
    for (const s of [-1, 1]) {
      b.oval(hair, s * 0.165, 0.058, -0.098, 0.054, 0.052, 0.054);
      b.oval(tieCol, s * 0.188, 0.052, -0.108, 0.044, 0.038, 0.036);
    }
  }
  b.mount(node);
}

function rucksack(b, p) {
  const c = p.bagColor || p.accent || 0x244f45;
  const edge = dark(c, 0.5);
  const flap = mix(c, 0xb8c5d8, 0.12);
  for (const s of [-1, 1]) {
    const x = s * 0.125;
    b.trim(edge, [[x, 0.15, 0.112], [x, 0.38, 0.11], [x, 0.522, 0.071], [x, 0.547, -0.008], [x, 0.46, -0.142]], 0.022);
    b.panel(tan, x, 0.283, 0.133, 0.038, 0.054, 0.014);
  }
  b.trim(edge, [[-0.048, 0.45, -0.172], [-0.043, 0.524, -0.174], [0.043, 0.524, -0.174], [0.048, 0.45, -0.172]], 0.013);
  b.panel(edge, 0, 0.272, -0.17, 0.359, 0.453, 0.155);
  b.panel(c, 0, 0.266, -0.203, 0.35, 0.435, 0.152);
  b.panel(flap, 0, 0.369, -0.231, 0.353, 0.192, 0.121);
  b.panel(tan, 0, 0.36, -0.297, 0.073, 0.064, 0.015, Math.PI / 4);
  for (const s of [-1, 1]) {
    b.panel(edge, s * 0.011, 0.36, -0.306, 0.007, 0.027, 0.004);
    b.panel(tan, s * 0.118, 0.28, -0.293, 0.028, 0.097, 0.018);
    b.panel(brass, s * 0.118, 0.278, -0.304, 0.034, 0.024, 0.007);
    b.panel(edge, s * 0.118, 0.278, -0.308, 0.02, 0.011, 0.003);
  }
  b.panel(flap, 0, 0.162, -0.255, 0.269, 0.149, 0.105);
  b.panel(edge, 0, 0.194, -0.31, 0.246, 0.01, 0.008);
  b.panel(brass, 0.092, 0.178, -0.318, 0.014, 0.042, 0.008, -0.25);
  b.panel(tan, 0, 0.075, -0.208, 0.34, 0.057, 0.152);
}

// 蓬中女生披肩长发专属：斜挎肩带 + 侧挎翻盖书包（后背零穿模）
function sidebag(b, p) {
  const c = p.bagColor || 0xb68a5a;
  const strap = dark(c, 0.42);
  const flap = mix(c, ivory, 0.26);
  b.trim(strap, [[-0.135, 0.515, 0.045], [-0.04, 0.35, 0.145], [0.12, 0.16, 0.145], [0.225, 0.04, 0.02]], 0.015);
  b.trim(strap, [[-0.135, 0.515, -0.045], [-0.03, 0.33, -0.145], [0.12, 0.14, -0.145], [0.225, 0.04, -0.02]], 0.015);
  b.panel(c, 0.245, -0.03, -0.01, 0.105, 0.25, 0.24);
  b.panel(flap, 0.285, 0.025, -0.01, 0.042, 0.13, 0.228);
  b.panel(brass, 0.309, -0.025, -0.01, 0.012, 0.032, 0.036);
}

function jacket(node, p, hemPivot, season) {
  const b = new Batch();
  const isWin = season === 'winter';
  const isAut = season === 'autumn';
  const baseShirt = isWin ? (p.winterColor || dark(p.shirt, 0.22)) : (isAut && p.autumnColor ? p.autumnColor : p.shirt);
  const c = baseShirt;
  const style = p.style;
  const accent = p.accent || 0xb83a3a;
  const edge = dark(c);
  const slim = Boolean(p.slim);
  const formal = style === 'briefcase' || style === 'labcoat' || style === 'longcoat' || style === 'security';
  const puff = isWin ? 1.07 : 1.0;
  const w = (slim ? 0.18 : 0.202) * puff;

  b.add(
    loft([
      [-0.024, 0.19 * puff, 0.129 * puff],
      [0.006, 0.201 * puff, 0.141 * puff],
      [0.078, w, 0.133 * puff],
      [0.19, w * 0.89, 0.12 * puff],
      [0.37, w * 1.04, 0.133 * puff],
      [0.454, w * 1.07, 0.119 * puff],
      [0.501, w * 0.91, 0.097 * puff],
      [0.54, 0.098, 0.082],
    ], 18, 0.83),
    c
  );
  b.add(loft([[0.492, 0.073, 0.068], [0.675, 0.068, 0.063]], 16), p.skin);
  b.add(loft([[0.508, 0.116, 0.097], [0.55, 0.098, 0.089], [0.567, 0.084, 0.08]], 16), (formal || p.collar) ? ivory : edge);

  // 校服白翻领 + 领带或红领结
  if (p.collar && !formal) {
    for (const s of [-1, 1]) {
      b.panel(ivory, s * 0.064, 0.486, 0.108 * puff, 0.088, 0.068, 0.022, -s * 0.48);
    }
    if (p.bowTie) {
      const bc = p.tieColor || 0xb83a3a;
      for (const s of [-1, 1]) b.oval(bc, s * 0.041, 0.448, 0.126 * puff, 0.053, 0.028, 0.023, s * 0.41);
      b.oval(brass, 0, 0.45, 0.148 * puff, 0.015, 0.015, 0.009);
    } else if (p.tieColor) {
      b.panel(p.tieColor, 0, 0.39, 0.132 * puff, 0.036, 0.185, 0.014);
    }
  }

  // 书包 / 侧挎包
  if (p.bagType === 'sidebag') {
    sidebag(b, p);
  } else if (p.bagType === 'backpack' || style === 'backpack' || style === 'ponytail_pack') {
    rucksack(b, p);
  }

  // 独立裙摆 / 套装裙 / 实验服下摆（挂在 hemPivot 走路防穿腿）
  if (style === 'skirt' || style === 'labcoat' || style === 'longcoat') {
    const hem = new Batch();
    const isSkirt = style === 'skirt';
    const low = isSkirt ? -0.228 : -0.195;
    const cc = isWin && p.winterSkirtColor ? p.winterSkirtColor : (p.skirtColor || c);
    hem.add(
      loft([
        [low, 0.258, 0.214],
        [low + 0.024, 0.255, 0.212],
        [0.01, 0.22, 0.164],
        [0.1, w * 1.09, 0.149 * puff],
      ], 24, 0.83, (co, si, j) => (j < 2 ? -0.03 * Math.abs(co) + (isSkirt ? 0.006 * Math.sin(Math.atan2(si, co) * 12) : 0) : 0)),
      cc
    );
    hem.add(loft([[0.07, w * 1.15, 0.162 * puff], [0.109, w * 1.105, 0.151 * puff]], 20, 0.8), style === 'longcoat' ? 0x6b4736 : dark(cc));
    if (isSkirt) {
      const trimCol = p.skirtTrim !== undefined ? p.skirtTrim : 0xf5f2ea;
      hem.add(
        loft([[low + 0.002, 0.261, 0.217], [low + 0.017, 0.261, 0.217]], 24, 0.83, (co) => -0.03 * Math.abs(co)),
        trimCol
      );
      if (!p.collar) {
        const bc = p.tieColor || 0x922e3b;
        for (const s of [-1, 1]) b.oval(bc, s * 0.041, 0.449, 0.126 * puff, 0.053, 0.028, 0.023, s * 0.41);
        b.oval(brass, 0, 0.451, 0.148 * puff, 0.015, 0.015, 0.009);
      }
    }
    hem.mount(hemPivot);
  }

  if (formal) {
    b.add(loft([[0.266, 0.012, 0.015, 0, 0.124 * puff], [0.486, 0.091, 0.026, 0, 0.102 * puff], [0.518, 0.069, 0.027, 0, 0.082 * puff]], 12), p.innerColor || ivory);
    for (const s of [-1, 1]) b.panel(mix(c, ivory, 0.18), s * 0.058, 0.397, 0.125 * puff, 0.049, 0.27, 0.026, -s * 0.41);
    if (style === 'briefcase' || style === 'security') {
      b.panel(style === 'security' ? 0x1b2b3e : (p.tieColor || 0x923941), 0, 0.411, 0.14 * puff, 0.033, 0.176, 0.014);
    }
    if (style === 'security') {
      for (const s of [-1, 1]) {
        b.panel(mix(c, ivory, 0.14), s * 0.105, 0.32, 0.132 * puff, 0.072, 0.072, 0.016);
        b.panel(brass, s * 0.155, 0.495, 0, 0.082, 0.016, 0.044, -s * 0.12);
      }
      b.oval(brass, -0.105, 0.375, 0.142 * puff, 0.018, 0.022, 0.008);
    }
    if (style === 'labcoat') {
      b.panel(0x557899, -0.116, 0.321, 0.119 * puff, 0.083, 0.063, 0.014);
      b.panel(ivory, -0.116, 0.315, 0.131 * puff, 0.071, 0.03, 0.009);
      b.trim(edge, [[-0.154, 0.212, -0.089], [0, 0.212, -0.129], [0.154, 0.212, -0.089]], 0.014);
    }
    for (let j = 0; j < 3; j++) b.oval(style === 'labcoat' ? 0x9facbe : brass, 0, 0.225 - j * 0.071, 0.135 * puff, 0.012, 0.012, 0.007);
  } else if (style === 'sport') {
    b.trim(ivory, [[0, 0.02, 0.145 * puff], [0, 0.22, 0.128 * puff], [0, 0.49, 0.112 * puff]], 0.007);
    for (const s of [-1, 1]) {
      b.panel(ivory, s * 0.115, 0.33, 0.132 * puff, 0.075, 0.022, 0.012);
      b.trim(0x22262e, [[s * 0.076, 0.515, 0.075], [s * 0.052, 0.40, 0.138 * puff], [0, 0.295, 0.146 * puff]], 0.006);
    }
    b.oval(0xd9e1e8, 0, 0.285, 0.152 * puff, 0.022, 0.016, 0.016);
  } else if (style === 'badge' || style === 'book' || style === 'longhair') {
    for (const s of [-1, 1]) b.trim(accent, [[s * 0.084, 0.52, 0.075], [s * 0.062, 0.41, 0.136 * puff], [0, 0.282, 0.14 * puff]], 0.008);
    b.panel(accent, 0, 0.243, 0.143 * puff, 0.099, 0.088, 0.014);
    b.panel(ivory, 0, 0.235, 0.155 * puff, 0.079, 0.048, 0.008);
  } else if (style !== 'skirt') {
    b.trim(edge, [[0, 0.015, 0.145 * puff], [0, 0.19, 0.122 * puff], [0, 0.36, 0.135 * puff], [0, 0.5, 0.107 * puff]], 0.005);
    b.panel(brass, 0, 0.451, 0.14 * puff, 0.017, 0.045, 0.013);
  }

  // 冬雪立体彩色围巾
  if (isWin) {
    const sc = p.scarfColor || (p.slim ? 0xc93832 : 0xe8ba4a);
    b.add(loft([[0.488, 0.135, 0.125], [0.535, 0.142, 0.132], [0.582, 0.128, 0.118]], 18), sc);
    b.panel(sc, 0.072, 0.345, 0.148 * puff, 0.078, 0.265, 0.028, -0.14);
    b.panel(dark(sc, 0.22), 0.088, 0.215, 0.152 * puff, 0.076, 0.022, 0.022, -0.14);
  }

  b.mount(node);
}

function limbs(hips, torso, p, s, season) {
  const isWin = season === 'winter';
  const isSum = season === 'summer';
  const isAut = season === 'autumn';
  const c = isWin ? (p.winterColor || dark(p.shirt, 0.22)) : (isAut && p.autumnColor ? p.autumnColor : p.shirt);
  const shortSleeve = isSum && p.shortSleeveInSummer !== false && !['briefcase', 'longcoat', 'labcoat', 'security'].includes(p.style);
  const arm = at(torso, s * (p.slim ? 0.205 : 0.23), 0.443);
  const elbow = at(arm, 0, -0.266);
  const sleeve = new Batch();
  const fore = new Batch();

  sleeve.add(loft([[-0.303, 0.061, 0.063], [-0.26, 0.064, 0.067], [-0.08, 0.074, 0.079], [0, 0.074, 0.073], [0.045, 0.057, 0.056], [0.065, 0.025, 0.027]], 12), c);
  if (p.style === 'sport') {
    sleeve.panel(ivory, s * 0.066, -0.13, 0, 0.014, 0.22, 0.028);
  }
  const foreCol = shortSleeve ? p.skin : c;
  fore.add(loft([[-0.232, 0.049, 0.052], [-0.193, 0.054, 0.06], [-0.052, 0.065, 0.069], [0.006, 0.061, 0.063]], 12), foreCol);
  if (!shortSleeve) {
    fore.add(loft([[-0.249, 0.054, 0.057], [-0.211, 0.058, 0.063]], 12), (p.style === 'briefcase' || p.style === 'security') ? ivory : dark(c));
  }
  fore.oval(p.skin, 0, -0.29, 0.007, 0.048, 0.076, 0.052);
  fore.oval(p.skin, -s * 0.029, -0.279, 0.044, 0.023, 0.039, 0.024);

  if (s < 0 && p.style === 'briefcase') {
    const leather = p.bagColor || p.accent || 0x5c3621;
    fore.trim(leather, [[0, -0.397, -0.066], [0, -0.306, -0.055], [0, -0.306, 0.055], [0, -0.397, 0.066]], 0.014);
    fore.panel(leather, 0, -0.498, 0, 0.103, 0.26, 0.354);
    fore.panel(dark(leather), -0.042, -0.442, 0, 0.036, 0.125, 0.35);
    fore.panel(brass, -0.063, -0.495, 0, 0.012, 0.038, 0.053);
  }
  if (s < 0 && p.handTote) {
    const tote = p.bagColor || 0x5c3328;
    fore.trim(dark(tote, 0.3), [[0, -0.37, -0.052], [0, -0.295, -0.042], [0, -0.295, 0.042], [0, -0.37, 0.052]], 0.011);
    fore.panel(tote, 0, -0.46, 0, 0.088, 0.22, 0.27);
    fore.panel(brass, -0.048, -0.44, 0, 0.012, 0.032, 0.046);
  }
  if (s < 0 && p.style === 'book') {
    fore.panel(0x294857, 0, -0.3, 0.081, 0.21, 0.29, 0.059, 0.16);
    fore.panel(p.accent || 0xf0e4cf, 0, -0.296, 0.087, 0.213, 0.274, 0.043, 0.16);
    fore.panel(0x386678, 0, -0.3, 0.114, 0.21, 0.29, 0.012, 0.16);
    fore.panel(brass, -0.008, -0.246, 0.123, 0.129, 0.024, 0.006, 0.16);
  }
  sleeve.mount(arm);
  fore.mount(elbow);

  // 双腿与鞋袜
  const leg = at(hips, s * 0.093);
  const knee = at(leg, 0, -0.366);
  const thigh = new Batch();
  const shin = new Batch();
  const isSkirtOrDress = p.style === 'skirt' || p.style === 'longcoat';
  const bareLeg = isSkirtOrDress && !isWin;
  const legCol = isSkirtOrDress ? (isWin ? tightWinter : p.skin) : p.pants;

  thigh.add(loft([[-0.409, 0.061, 0.064], [-0.37, 0.078, 0.079], [-0.21, 0.085, 0.092], [-0.04, 0.09, 0.102], [0.046, 0.076, 0.075]], 12, 0.85), legCol);
  shin.add(loft([[-0.335, 0.065, 0.071], [-0.295, 0.069, 0.075], [-0.143, 0.077, 0.088, 0, -0.009], [-0.025, 0.075, 0.078], [0.015, 0.07, 0.072]], 12, 0.85), legCol);
  if (bareLeg && p.style === 'skirt') {
    shin.add(loft([[-0.335, 0.068, 0.074], [-0.24, 0.072, 0.078], [-0.215, 0.074, 0.08]], 12), ivory);
  } else {
    shin.add(loft([[-0.322, 0.071, 0.076], [-0.29, 0.073, 0.078]], 12), mix(legCol, 0xffffff, 0.06));
  }

  const formalShoe = p.style === 'briefcase' || p.style === 'longcoat' || p.style === 'security';
  const darkGirlShoe = p.style === 'skirt' && !p.whiteShoes;
  const sole = (formalShoe || darkGirlShoe) ? 0x211f22 : ivory;
  const upperShoe = formalShoe ? 0x3b2b26 : (darkGirlShoe ? 0x29272d : (p.whiteShoes ? 0xf2f0ea : 0x313748));
  shin.add(loft([[-0.429, 0.076, 0.133, 0, 0.039], [-0.42, 0.084, 0.145, 0, 0.039], [-0.389, 0.085, 0.145, 0, 0.039]], 16, 0.7), sole);
  shin.add(loft([[-0.394, 0.084, 0.144, 0, 0.039], [-0.36, 0.081, 0.141, 0, 0.036], [-0.33, 0.074, 0.096], [-0.304, 0.069, 0.079]], 16, 0.75), upperShoe);
  if (!formalShoe && !darkGirlShoe) {
    shin.panel(ivory, 0, -0.355, -0.099, 0.064, 0.043, 0.019);
    shin.panel(ivory, 0, -0.348, 0.125, 0.098, 0.013, 0.026);
  }
  thigh.mount(leg);
  shin.mount(knee);
  return { s, arm, elbow, leg, knee };
}

export function makePerson(p, season = 'summer') {
  const model = new T.Group();
  const pivot = at(model, 0, 0.795);
  const torso = at(pivot);
  const head = at(torso, 0, 0.739);
  const sx = p.widthScale || 0.88;
  model.scale.set(sx, p.height || 0.96, sx);

  portrait(head, p);
  const hemPivot = at(pivot);
  jacket(torso, p, hemPivot, season);
  const sides = [-1, 1].map((s) => limbs(pivot, torso, p, s, season));

  let tail = null;
  if (p.cut === 'pony') {
    tail = at(head, 0, 0.076, -0.229);
    const b = new Batch();
    b.add(
      loft([
        [-0.315, 0.034, 0.025, 0.028, -0.055],
        [-0.265, 0.062, 0.041, 0.012, -0.068],
        [-0.14, 0.078, 0.064, 0, -0.068],
        [-0.045, 0.067, 0.056, 0, -0.039],
        [0.012, 0.04, 0.036],
      ], 14),
      p.hair
    );
    b.mount(tail, false);
  }

  let twinTails = null;
  if (p.cut === 'twin') {
    twinTails = [-1, 1].map((s) => {
      const tw = at(head, s * 0.192, 0.048, -0.108);
      const b = new Batch();
      b.add(
        loft([
          [-0.34, 0.026, 0.024, s * 0.072, -0.052],
          [-0.24, 0.048, 0.042, s * 0.056, -0.048],
          [-0.11, 0.056, 0.052, s * 0.032, -0.034],
          [-0.02, 0.044, 0.042, s * 0.012, -0.014],
          [0.015, 0.028, 0.028, 0, 0],
        ], 12),
        p.hair
      );
      b.mount(tw, false);
      return { s, node: tw };
    });
  }

  return { model, pivot, torso, head, sides, tail, twinTails, hemPivot, season };
}

// 顶点透明度脚底软阴影（0 新增纹理，跳跃时留在地面并随腾空高度自然淡化缩放）
export function makeFootShadow(radius = 0.42) {
  const disc = new T.CircleGeometry(radius, 32).rotateX(-Math.PI / 2);
  const colors = new Float32Array(disc.attributes.position.count * 4);
  colors[3] = 0.46;
  disc.setAttribute('color', new T.BufferAttribute(colors, 4));
  const mesh = new T.Mesh(
    disc,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  mesh.position.y = 0.018;
  return mesh;
}

// 正向 +Z：地面 4× 冲刺切入前倾俯身与双臂后伸火影跑姿势，空中支持第 3 跳 360° 前空翻
export function poseWalk(person, phase, move, run, air, flip, clock, coat = false) {
  const { pivot, torso, head, sides, tail, twinTails, hemPivot } = person;
  const stride = Math.sin(phase);
  const beat = Math.cos(phase * 2);
  const step = move * (1 - air);

  pivot.position.y = 0.795 + step * (-0.019 + 0.018 * beat + run * 0.018) + 0.004 * Math.sin(clock * 2.4);
  pivot.rotation.x = flip;

  if (coat && hemPivot) {
    hemPivot.rotation.x = -step * (0.07 + 0.095 * run) - 0.31 * air;
    hemPivot.scale.z = 1 + step * (0.085 + 0.15 * run) * Math.abs(stride) + 0.46 * air;
  }

  const lean = 0.057 * step + run * (0.64 + 0.025 * beat) + air * 0.13;
  torso.rotation.set(lean, 0.105 * step * stride * (1 - run * 0.7), 0.037 * step * stride);
  head.rotation.set(-lean * 0.76, -torso.rotation.y * 0.65, -torso.rotation.z * 0.72);

  if (tail) {
    tail.rotation.x = -0.14 - 0.14 * move - 0.75 * run + 0.11 * beat * step;
    tail.rotation.z = stride * 0.12 * step;
  }
  if (twinTails) {
    for (const { s, node } of twinTails) {
      node.rotation.x = -0.08 - 0.12 * move - 0.68 * run + 0.09 * beat * step;
      node.rotation.z = s * (0.06 + 0.18 * run) + stride * 0.13 * step;
    }
  }

  for (const { s, arm, elbow, leg, knee } of sides) {
    const swing = s * stride;
    const bend = Math.max(0, s * Math.cos(phase));
    const drive = coat ? 0.31 : 0.49;
    leg.rotation.x = step * (-swing * (drive + run * (coat ? 0.11 : 0.29)) - 0.07 - run * (coat ? 0.1 : 0.25)) + air * (s < 0 ? -0.95 : 0.34);
    knee.rotation.x = 0.055 + step * (0.12 + bend * (0.48 + 0.88 * run)) + air * (s < 0 ? 0.9 : 1.1);
    const sweep = swing * 0.41 * step + 0.06;
    arm.rotation.x = sweep * (1 - run - air) + run * (1.08 + 0.052 * beat + s * 0.034 * stride) - air * 1.19;
    arm.rotation.z = s * (0.098 + run * 0.32 + air * 0.44);
    elbow.rotation.x = -0.15 - 0.19 * step * (1 - run) + run * 0.09 - air * 0.27;
  }
}

// 10 位楼前向导呼吸与近身屈肘挥手迎宾
export function poseGuide(person, t, wave, opts = {}) {
  person.head.rotation.set(0.035 * Math.sin(t * 2), 0.08 * Math.sin(t), -0.07 * wave);
  person.torso.rotation.y = 0.034 * Math.sin(t * 1.3);
  if (person.tail) person.tail.rotation.z = 0.05 * Math.sin(t * 1.8);
  if (person.twinTails) {
    for (const { s, node } of person.twinTails) node.rotation.z = s * 0.06 + 0.04 * Math.sin(t * 1.8);
  }
  for (const { s, arm, elbow } of person.sides) {
    const w = s > 0 ? wave : 0;
    arm.rotation.set(-0.06 - w * 0.36, 0, s * (0.105 + 1.29 * w));
    elbow.rotation.set(opts.style === 'book' && s < 0 ? -1.12 : -0.15, 0, w * (1.43 + 0.31 * Math.sin(t * 7.2)));
  }
}

// 远景向导 40 面轻量代理（0 新增纹理，与近景精模无缝衔接）
let farGuideParts = null;
export function farShapes() {
  const top = new Batch();
  const base = new Batch();
  const open = (y, w, d, h, W, D, n) => {
    const g = loft([[y, w, d], [h, W, D]], n, 0.7);
    g.setIndex(Array.from(g.index.array.slice(0, n * 6)));
    return g.rotateY(Math.PI / n);
  };
  top.add(open(0.69, 0.22, 0.14, 1.21, 0.255, 0.148, 4), 0xffffff);
  for (const s of [-1, 1]) {
    top.add(open(0.67, 0.077, 0.083, 1.19, 0.088, 0.09, 3), 0xffffff, s * 0.208);
    base.add(open(0, 0.092, 0.1, 0.74, 0.116, 0.13, 3), 0x384253, s * 0.087);
  }
  const head = new T.OctahedronGeometry(0.169).scale(0.94, 1.26, 0.98);
  head.setIndex(Array.from({ length: head.attributes.position.count }, (_, i) => i));
  base.add(head, 0xedbc96, 0, 1.348, 0);
  const hair = new T.Color(0x302529);
  for (let i = 0; i < head.attributes.position.count; i += 3) {
    if (
      head.attributes.position.getY(i) > 1.35 ||
      head.attributes.position.getY(i + 1) > 1.35 ||
      head.attributes.position.getY(i + 2) > 1.35
    ) {
      for (let j = i; j < i + 3; j++) head.attributes.color.setXYZ(j, hair.r, hair.g, hair.b);
    }
  }
  return [top.geometry(), base.geometry()];
}

export function guideProxy(color, heightScale = 0.98) {
  farGuideParts ||= farShapes();
  const g = new T.Group();
  const topMesh = new T.Mesh(farGuideParts[0], new T.MeshStandardMaterial({ color, roughness: 0.84 }));
  const baseMesh = new T.Mesh(farGuideParts[1], clothMat);
  g.add(topMesh, baseMesh);
  g.scale.set(0.88, heightScale, 0.88);
  return { group: g, topMat: topMesh.material };
}

// 全校普通师生/路人共享平滑放样几何（不写顶点色，100% 兼容原有材质换季与零新增 DrawCall）
export function makeCrowdSmoothGeos() {
  const torso = loft([
    [-0.36, 0.21, 0.145],
    [-0.22, 0.23, 0.162],
    [0.02, 0.215, 0.155],
    [0.24, 0.255, 0.168],
    [0.34, 0.23, 0.142],
    [0.40, 0.12, 0.105],
  ], 12, 0.84);

  const leg = loft([
    [-0.24, 0.062, 0.066],
    [-0.08, 0.070, 0.076],
    [0.10, 0.082, 0.088],
    [0.24, 0.084, 0.088],
  ], 10, 0.88);

  const shoe = loft([
    [-0.045, 0.068, 0.118, 0, 0.015],
    [-0.01, 0.074, 0.124, 0, 0.015],
    [0.028, 0.066, 0.102, 0, 0.005],
    [0.045, 0.056, 0.072, 0, -0.012],
  ], 12, 0.72);

  const skirt = loft([
    [-0.18, 0.375, 0.32],
    [-0.09, 0.335, 0.285],
    [0.06, 0.265, 0.225],
    [0.18, 0.222, 0.188],
  ], 16, 0.86, (co, si, j) => (j < 2 ? 0.012 * Math.sin(Math.atan2(si, co) * 10) : 0));

  const armUp = loft([
    [-0.14, 0.062, 0.064],
    [0.0, 0.072, 0.075],
    [0.11, 0.074, 0.072],
    [0.16, 0.042, 0.042],
  ], 10, 0.9);

  const armDn = loft([
    [-0.15, 0.048, 0.050],
    [-0.02, 0.058, 0.061],
    [0.11, 0.064, 0.066],
    [0.15, 0.052, 0.054],
  ], 10, 0.9);

  return { torso, leg, shoe, skirt, armUp, armDn };
}
