// 蓬溪中学 · 时光影集 v33「童年奇遇」：初代神奇宝贝（皮卡丘、妙蛙种子、小火龙、杰尼龟）与经典精灵球 3D 雕塑工厂
// 严格 0 新增 WebGL 纹理：全部复用 childhood-mascots.js 的 vertexColors 共享材质与 loft/loftZ/loftBone/SculptBatch 工具
// 统一面向 +Z、脚底精准落于 y=0。
import * as T from 'three';
import {
  buildPikachuSculpt,
  loft,
  loftZ,
  loftBone,
  SculptBatch,
  makeSoftFootShadow,
} from './childhood-mascots.js?v=34';

// 4 处蓬溪中学标志地标神奇宝贝配置（四级台地实测 0 碰撞、0 悬空、0 挡道）
export const POKEMON_LANDMARKS = [
  {
    id: 'poke_pikachu',
    species: 'pikachu',
    name: '皮卡丘',
    title: '电系小伙伴 · 配经典精灵球',
    place: '学苑路正门 · 德才广场',
    x: 118.2,
    z: -35.8,
    yaw: -2.42,
    hasBall: true,
    ballOffset: [0.62, 0.22],
    lines: [
      '「皮卡～皮卡丘！它竖起黑尖大耳朵朝你眨眼，脚边放着一颗经典红白精灵球！」',
      '「不管过了多少年，回到学苑路 289 号德才广场，皮卡丘都在风帆校门里迎着老校友呢。」',
      '「皮卡皮！（好像在问你：等会儿要不要一起过斑马线，去对面零食有鸣逛逛？）」',
    ],
    followLine: '皮卡丘“皮卡！”一声蹦到你身旁，甩着闪电尾巴陪你逛蓬中～',
    photoQuote: '学苑路 289 号德才广场上，皮卡丘和红白精灵球一起朝镜头挥手。',
  },
  {
    id: 'poke_charmander',
    species: 'charmander',
    name: '小火龙',
    title: '火系御三家 · 门店活力迎宾',
    place: '街对面 · 零食有鸣旗舰店门前',
    x: 194.2,
    z: -51.8,
    yaw: -1.42,
    hasBall: false,
    lines: [
      '「小火龙热情地高举左手朝你打招呼，尾巴尖的小火苗在学苑路的晚风里一跳一跳的！」',
      '「每次放学走过斑马线来零食有鸣挑膨化薯片和冰饮时，它都会在门口亮起暖洋洋的小火苗。」',
      '「愿你心里那簇热烈的火苗，走出蓬中多少年都一直亮晶晶的！」',
    ],
    followLine: '小火龙晃着暖洋洋的火焰尾巴，迈开小短腿兴高采烈跟在你身边～',
    photoQuote: '学苑路对面零食有鸣门前，尾巴尖跳着暖光的小火龙向你挥手致意。',
  },
  {
    id: 'poke_bulbasaur',
    species: 'bulbasaur',
    name: '妙蛙种子',
    title: '草系御三家 · 班级小菜园管家',
    place: '怀昔园南 · 班级小菜园旁',
    x: -112.4,
    z: -43.0,
    yaw: 1.18,
    hasBall: false,
    lines: [
      '「种子～种子！妙蛙种子晃了晃背上圆滚滚的绿花苞，正认真照看着蓬中班级小菜园呢。」',
      '「它最喜欢闻凤凰山清晨的草木香，也常偷偷关心你在花箱里种下的向日葵和小番茄！」',
      '「慢一点也没关系，像背上的种子一样，好好晒太阳总会开花的。」',
    ],
    followLine: '妙蛙种子踏着稳稳的四只小爪，背着翠绿花苞一路慢悠悠跟着你～',
    photoQuote: '怀昔园班级小菜园的晨光里，遇见了背着翠绿花苞的妙蛙种子。',
  },
  {
    id: 'poke_squirtle',
    species: 'squirtle',
    name: '杰尼龟',
    title: '水系御三家 · 跪象池畔小队长',
    place: '怀昔园 · 跪象池岸边',
    x: -116.8,
    z: -49.2,
    yaw: 1.18,
    hasBall: false,
    lines: [
      '「杰尼～杰尼！杰尼龟圆溜溜的大眼睛正望着跪象池里的红白锦鲤，尾巴卷得像朵小浪花！」',
      '「夏天的怀昔园最凉快，站在状元桥边吹一会儿风，所有烦恼都会被池水带走。」',
      '「等会儿要不要一起去正门德才广场拍大合影？它会一直为你加油的！」',
    ],
    followLine: '杰尼龟甩着卷卷的小蓝尾，迈着轻快的小步子陪你沿着书案路漫步～',
    photoQuote: '怀昔园跪象池水岸边，圆润爱笑的杰尼龟留下一张清凉合影。',
  },
];

// ============================================================================
// 1. 经典红白精灵球（Poké Ball，直径约 0.34m，脚底 y=0）
// ============================================================================
export function buildPokeballSculpt(radius = 0.17) {
  const root = new T.Group();
  root.name = 'pokemon_pokeball';

  const RED = 0xDC2A2A;
  const RED_DARK = 0xB81E20;
  const WHITE = 0xF4F6F9;
  const WHITE_SH = 0xD8DFE8;
  const BAND = 0x22252B;
  const RING = 0x16181D;
  const BTN = 0xFFFFFF;
  const BTN_RIM = 0xCED6E0;

  root.add(makeSoftFootShadow(radius * 1.15));
  const rig = new T.Group();
  rig.position.y = radius;
  root.add(rig);

  const b = new SculptBatch();
  // 上半球（鲜红）
  const topGeo = new T.SphereGeometry(radius, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.465);
  b.addGrad(topGeo, RED_DARK, RED, 0, radius);
  // 下半球（洁白）
  const botGeo = new T.SphereGeometry(radius, 24, 14, 0, Math.PI * 2, Math.PI * 0.535, Math.PI * 0.465);
  b.addGrad(botGeo, WHITE_SH, WHITE, -radius, 0);
  // 中间黑色凹槽赤道带（略微内收 0.965*r 形成立体缝隙感）
  const bandGeo = new T.CylinderGeometry(radius * 0.975, radius * 0.975, radius * 0.22, 26);
  b.add(bandGeo, BAND);
  // 正面黑色圆形外框凸起
  const bezel = new T.CylinderGeometry(radius * 0.33, radius * 0.35, radius * 0.16, 22);
  bezel.rotateX(Math.PI / 2);
  bezel.translate(0, 0, radius * 0.93);
  b.add(bezel, RING);
  // 白色按钮外圈
  const btnOuter = new T.CylinderGeometry(radius * 0.22, radius * 0.23, radius * 0.14, 20);
  btnOuter.rotateX(Math.PI / 2);
  btnOuter.translate(0, 0, radius * 0.97);
  b.add(btnOuter, BTN_RIM);
  // 白色按钮内芯
  const btnInner = new T.CylinderGeometry(radius * 0.14, radius * 0.145, radius * 0.12, 18);
  btnInner.rotateX(Math.PI / 2);
  btnInner.translate(0, 0, radius * 1.005);
  b.add(btnInner, BTN);

  b.mount(rig);

  return {
    root,
    update(t) {
      // 偶尔轻轻左右摇晃一下，还原精灵球经典神韵
      const cycle = t % 5.6;
      if (cycle < 1.1) {
        rig.rotation.z = Math.sin(cycle * Math.PI * 3.6) * 0.14 * (1 - cycle / 1.1);
      } else {
        rig.rotation.z = 0;
      }
    },
  };
}

// ============================================================================
// 2. 妙蛙种子（Bulbasaur，约 0.74m 高）：薄荷蓝绿四足体 + 深青斑块 + 红眸小尖牙 + 6瓣棱纹绿花苞
// ============================================================================
export function buildBulbasaurSculpt() {
  const root = new T.Group();
  root.name = 'pokemon_bulbasaur';

  const SKIN = 0x72C9A8;
  const SKIN_SH = 0x57AD8E;
  const SPOT = 0x22685B;
  const BULB = 0x3D9E36;
  const BULB_SH = 0x266F24;
  const BULB_HI = 0x56B847;
  const EYE_RED = 0xCF2E46;
  const EYE_DARK = 0x6E1220;
  const MOUTH_PINK = 0xE67E8A;
  const WHITE = 0xFFFFFF;
  const INK = 0x1B1F22;

  root.add(makeSoftFootShadow(0.46));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();

  // 1) 圆实四足躯干（沿 Z 轴放样，前宽厚、后微收圆臀）
  const torso = loftZ([
    [-0.36, 0.08, 0.07, 0, 0.30, 0.85],
    [-0.30, 0.21, 0.17, 0, 0.31, 0.86],
    [-0.16, 0.265, 0.21, 0, 0.32, 0.86],
    [ 0.02, 0.275, 0.215, 0, 0.32, 0.86],
    [ 0.18, 0.260, 0.205, 0, 0.325, 0.86],
    [ 0.28, 0.210, 0.170, 0, 0.33, 0.88],
  ], 24, 0.86);
  b.addGrad(torso, SKIN_SH, SKIN, 0.12, 0.54);

  // 2) 标志性背上大绿蒜头花苞（6 瓣凹凸棱纹 + 顶端收尖，向后仰 ~28°）
  const bulbGeo = loft([
    [0.00, 0.16, 0.16],
    [0.06, 0.27, 0.27],
    [0.16, 0.32, 0.32],
    [0.28, 0.29, 0.29],
    [0.39, 0.20, 0.20],
    [0.48, 0.095, 0.095],
    [0.54, 0.022, 0.022],
  ], 30, 1.0, (c, s, j) => {
    // 6 瓣纵棱起伏，底部平滑、中上部明显
    const a = Math.atan2(s, c);
    const rib = Math.cos(a * 6);
    const k = j === 0 ? 0 : j === 6 ? 0.008 : 0.024;
    return rib * k * 0.45;
  });
  // 同时让 X/Z 半径也随 6 瓣鼓出
  const bPos = bulbGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const px = bPos.getX(i), py = bPos.getY(i), pz = bPos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 0.01) {
      const ang = Math.atan2(px, pz);
      const lobe = 1 + 0.085 * Math.cos(ang * 6) * Math.sin(Math.min(1, py / 0.50) * Math.PI);
      bPos.setX(i, px * lobe);
      bPos.setZ(i, pz * lobe);
    }
  }
  bulbGeo.computeVertexNormals();
  bulbGeo.rotateX(-0.48);
  bulbGeo.translate(0, 0.37, -0.15);
  b.addGrad(bulbGeo, BULB_SH, BULB_HI, 0.34, 0.84);
  // 花苞顶部两片微翘小尖瓣
  for (const s of [-1, 1]) {
    const tip = new T.ConeGeometry(0.036, 0.09, 8);
    tip.rotateZ(s * 0.22);
    tip.rotateX(-0.48);
    tip.translate(s * 0.026, 0.83, -0.39);
    b.add(tip, BULB);
  }

  // 3) 4 条粗壮四足小腿（牢牢踩在 y=0）+ 每脚 3 颗雪白尖爪
  const legDefs = [
    [-0.19,  0.16, 0.095, 0.088],
    [ 0.19,  0.16, 0.095, 0.088],
    [-0.19, -0.20, 0.105, 0.095],
    [ 0.19, -0.20, 0.105, 0.095],
  ];
  for (const [lx, lz, rx, rz] of legDefs) {
    const leg = loft([
      [0.000, rx * 1.02, rz * 1.08, lx, lz + 0.015],
      [0.045, rx * 1.00, rz * 1.04, lx, lz + 0.010],
      [0.145, rx * 0.94, rz * 0.96, lx, lz],
      [0.245, rx * 1.05, rz * 1.05, lx * 0.96, lz],
    ], 16, 0.86);
    b.addGrad(leg, SKIN_SH, SKIN, 0, 0.25);
    // 3 颗小尖白爪
    for (const c of [-1, 0, 1]) {
      const claw = new T.ConeGeometry(0.017, 0.048, 7);
      claw.rotateX(Math.PI * 0.44);
      claw.rotateY(c * 0.26);
      claw.translate(lx + c * 0.036, 0.020, lz + rz + 0.025);
      b.add(claw, WHITE);
    }
  }

  // 4) 躯干与大腿深青色多边形斑纹
  const bodySpots = [
    [-0.255, 0.34, -0.02, 0.024, 0.055, 0.072, 0, 0.15, 0.25],
    [ 0.255, 0.34, -0.04, 0.024, 0.055, 0.068, 0, -0.15, -0.25],
    [-0.245, 0.22, -0.20, 0.022, 0.048, 0.058, 0.1, 0.2, 0.18],
    [ 0.245, 0.22, -0.20, 0.022, 0.048, 0.058, 0.1, -0.2, -0.18],
    [-0.240, 0.17,  0.16, 0.020, 0.038, 0.044, 0, 0.2, 0.1],
    [ 0.240, 0.17,  0.16, 0.020, 0.038, 0.044, 0, -0.2, -0.1],
  ];
  for (const [sx, sy, sz, rx, ry, rz, ax, ay, az] of bodySpots) {
    const sp = new T.SphereGeometry(1, 10, 8);
    sp.scale(rx, ry, rz);
    sp.rotateX(ax); sp.rotateY(ay); sp.rotateZ(az);
    sp.translate(sx, sy, sz);
    b.add(sp, SPOT);
  }

  b.mount(bodyRig);

  // 5) 独立头部组（微呼吸点头动画）
  const headRig = new T.Group();
  headRig.position.set(0, 0.35, 0.23);
  bodyRig.add(headRig);

  const hb = new SculptBatch();
  // 宽圆蛙形头颅（顶宽、颊圆、吻部略微前收平缓）
  const headGeo = loftZ([
    [-0.14, 0.185, 0.165, 0, 0.010, 0.84],
    [-0.04, 0.245, 0.195, 0, 0.015, 0.82],
    [ 0.08, 0.255, 0.188, 0, 0.012, 0.80],
    [ 0.19, 0.218, 0.155, 0, -0.005, 0.80],
    [ 0.27, 0.148, 0.105, 0, -0.024, 0.82],
    [ 0.31, 0.068, 0.052, 0, -0.032, 0.86],
  ], 26, 0.82);
  hb.addGrad(headGeo, SKIN_SH, SKIN, -0.17, 0.22);

  // 左右短三角形小尖耳
  for (const s of [-1, 1]) {
    const ear = new T.ConeGeometry(0.068, 0.135, 10);
    ear.scale(0.95, 1.0, 0.72);
    ear.rotateZ(-s * 0.28);
    ear.rotateX(-0.18);
    ear.translate(s * 0.165, 0.205, 0.01);
    hb.add(ear, SKIN);
  }

  // 额头标志性深青色菱形斑块 + 侧额小斑
  const foreSpot = new T.SphereGeometry(1, 10, 8);
  foreSpot.scale(0.052, 0.058, 0.022);
  foreSpot.rotateX(-0.42);
  foreSpot.translate(-0.01, 0.125, 0.225);
  hb.add(foreSpot, SPOT);
  const sideSpot = new T.SphereGeometry(1, 8, 6);
  sideSpot.scale(0.028, 0.034, 0.018);
  sideSpot.rotateX(-0.35);
  sideSpot.translate(0.085, 0.155, 0.178);
  hb.add(sideSpot, SPOT);

  // 标志性三角形红眸大眼（白巩膜 + 亮红虹膜 + 暗红竖瞳 + 白高光，正面清晰饱满外显）
  for (const s of [-1, 1]) {
    const sclera = new T.SphereGeometry(1, 14, 10);
    sclera.scale(0.072, 0.062, 0.032);
    sclera.rotateY(s * 0.40);
    sclera.rotateZ(-s * 0.14);
    sclera.translate(s * 0.144, 0.044, 0.224);
    hb.add(sclera, WHITE);

    const iris = new T.SphereGeometry(1, 14, 10);
    iris.scale(0.048, 0.056, 0.028);
    iris.rotateY(s * 0.40);
    iris.rotateZ(-s * 0.12);
    iris.translate(s * 0.142, 0.042, 0.240);
    hb.add(iris, EYE_RED);

    const pupil = new T.SphereGeometry(1, 10, 8);
    pupil.scale(0.017, 0.038, 0.022);
    pupil.rotateY(s * 0.40);
    pupil.translate(s * 0.140, 0.042, 0.254);
    hb.add(pupil, EYE_DARK);

    const glint = new T.SphereGeometry(0.014, 8, 6);
    glint.translate(s * 0.128, 0.064, 0.264);
    hb.add(glint, WHITE);
  }

  // 两颗小鼻孔
  for (const s of [-1, 1]) {
    const nos = new T.SphereGeometry(0.008, 6, 6);
    nos.translate(s * 0.028, -0.014, 0.308);
    hb.add(nos, INK);
  }

  // 宽大微笑粉口 + 两颗可爱白小尖牙
  const mouth = new T.SphereGeometry(1, 14, 10);
  mouth.scale(0.126, 0.034, 0.036);
  mouth.translate(0, -0.066, 0.266);
  hb.add(mouth, MOUTH_PINK);
  for (const s of [-1, 1]) {
    const fang = new T.ConeGeometry(0.014, 0.030, 6);
    fang.rotateX(Math.PI);
    fang.translate(s * 0.072, -0.056, 0.294);
    hb.add(fang, WHITE);
  }

  hb.mount(headRig);

  return {
    root,
    update(t) {
      headRig.rotation.x = 0.045 * Math.sin(t * 2.1);
      headRig.rotation.y = 0.12 * Math.sin(t * 0.9);
      bodyRig.position.y = 0.008 * Math.sin(t * 2.1);
    },
  };
}

// ============================================================================
// 3. 小火龙（Charmander，约 0.86m 高）：暖橘双足恐龙体 + 奶黄圆肚 + 招手左爪 + 发光摇曳火焰尾
// ============================================================================
export function buildCharmanderSculpt() {
  const root = new T.Group();
  root.name = 'pokemon_charmander';

  const ORANGE = 0xF07E2C;
  const ORANGE_SH = 0xD4621C;
  const BELLY = 0xF9E5A6;
  const BELLY_SH = 0xE5CA84;
  const EYE_TEAL = 0x1E7B6C;
  const MOUTH_RED = 0xC84654;
  const TONGUE = 0xF08B92;
  const FLAME_OUT = 0xEA3B14;
  const FLAME_MID = 0xFF8C1A;
  const FLAME_IN = 0xFFE84A;
  const WHITE = 0xFFFFFF;
  const INK = 0x191B1E;

  root.add(makeSoftFootShadow(0.42));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();

  // 1) 圆润梨形躯干（含自然收腰与颈部过渡）
  const torso = loft([
    [0.145, 0.170, 0.165, 0, -0.02],
    [0.235, 0.205, 0.195, 0, -0.005],
    [0.345, 0.195, 0.185, 0,  0.005],
    [0.455, 0.155, 0.150, 0,  0.008],
    [0.545, 0.115, 0.112, 0,  0.006],
    [0.605, 0.095, 0.095, 0,  0.005],
  ], 24, 0.90);
  b.addGrad(torso, ORANGE_SH, ORANGE, 0.14, 0.60);

  // 奶黄色圆润大肚皮贴面
  const belly = loft([
    [0.165, 0.112, 0.055, 0, 0.125],
    [0.245, 0.152, 0.068, 0, 0.148],
    [0.345, 0.145, 0.065, 0, 0.144],
    [0.445, 0.105, 0.050, 0, 0.122],
    [0.515, 0.055, 0.032, 0, 0.095],
  ], 20, 0.90);
  b.addGrad(belly, BELLY_SH, BELLY, 0.16, 0.52);

  // 2) 圆润大腿 + 平底橙色脚掌 + 3 颗雪白尖爪
  for (const s of [-1, 1]) {
    const thigh = new T.SphereGeometry(1, 14, 10);
    thigh.scale(0.095, 0.115, 0.105);
    thigh.translate(s * 0.145, 0.175, 0.01);
    b.addGrad(thigh, ORANGE_SH, ORANGE, 0.06, 0.29);

    const shin = loft([
      [0.025, 0.065, 0.075, s * 0.152, 0.025],
      [0.110, 0.076, 0.082, s * 0.150, 0.018],
    ], 14, 0.88);
    b.addGrad(shin, ORANGE_SH, ORANGE, 0.02, 0.12);

    const foot = loft([
      [0.000, 0.072, 0.118, s * 0.155, 0.058],
      [0.032, 0.070, 0.112, s * 0.155, 0.054],
      [0.058, 0.056, 0.086, s * 0.154, 0.044],
    ], 16, 0.86);
    b.addGrad(foot, ORANGE_SH, ORANGE, 0, 0.06);

    for (const c of [-1, 0, 1]) {
      const claw = new T.ConeGeometry(0.015, 0.045, 7);
      claw.rotateX(Math.PI * 0.45);
      claw.rotateY(c * 0.22);
      claw.translate(s * 0.155 + c * 0.032, 0.016, 0.176);
      b.add(claw, WHITE);
    }
  }

  // 3) 右臂自然舒展外抬
  const rArm = loftBone([
    [-0.145, 0.475, 0.025, 0.052, 0.050],
    [-0.225, 0.440, 0.055, 0.044, 0.042],
    [-0.305, 0.398, 0.082, 0.036, 0.034],
    [-0.352, 0.378, 0.098, 0.026, 0.024],
  ], 12);
  b.addGrad(rArm, ORANGE_SH, ORANGE, 0.35, 0.50);
  for (const f of [-1, 0, 1]) {
    const fg = new T.ConeGeometry(0.011, 0.032, 6);
    fg.rotateZ(Math.PI * 0.62);
    fg.translate(-0.362, 0.372 + f * 0.014, 0.104 + f * 0.008);
    b.add(fg, ORANGE);
  }

  // 4) 修长渐细恐龙尾（向右后方优雅舒展）+ 奶黄尾底
  const tailPts = [
    [0.00, 0.215, -0.135, 0.112, 0.105],
    [0.05, 0.165, -0.255, 0.086, 0.082],
    [0.14, 0.125, -0.375, 0.062, 0.060],
    [0.26, 0.115, -0.465, 0.044, 0.042],
    [0.37, 0.145, -0.505, 0.030, 0.028],
    [0.44, 0.205, -0.515, 0.020, 0.020],
  ];
  b.addGrad(loftBone(tailPts, 14), ORANGE_SH, ORANGE, 0.08, 0.26);
  const tailUnder = loftBone([
    [0.00, 0.145, -0.140, 0.068, 0.032],
    [0.05, 0.108, -0.255, 0.052, 0.026],
    [0.14, 0.082, -0.375, 0.036, 0.020],
    [0.26, 0.084, -0.460, 0.024, 0.014],
  ], 10);
  b.add(tailUnder, BELLY);

  b.mount(bodyRig);

  // 5) 独立左臂挥手组（热情高举挥手！）
  const waveArm = new T.Group();
  waveArm.position.set(0.145, 0.480, 0.025);
  bodyRig.add(waveArm);
  const ab = new SculptBatch();
  ab.addGrad(
    loftBone([
      [0.000, 0.000, 0.000, 0.052, 0.050],
      [0.088, 0.058, 0.040, 0.043, 0.041],
      [0.168, 0.120, 0.072, 0.035, 0.033],
      [0.212, 0.156, 0.086, 0.025, 0.023],
    ], 12),
    ORANGE_SH, ORANGE, -0.02, 0.18
  );
  for (const f of [-1, 0, 1]) {
    const fg = new T.ConeGeometry(0.011, 0.034, 6);
    fg.rotateZ(-0.68);
    fg.translate(0.226 + f * 0.006, 0.168 + f * 0.014, 0.092 + f * 0.006);
    ab.add(fg, ORANGE);
  }
  ab.mount(waveArm);

  // 6) 独立头部组（圆润光滑恐龙脑壳 + 柔和短圆吻 + 翠绿大眼 + 开心开口笑）
  const headRig = new T.Group();
  headRig.position.set(0, 0.675, 0.015);
  bodyRig.add(headRig);
  const hb = new SculptBatch();

  const headGeo = loftZ([
    [-0.145, 0.085, 0.095, 0,  0.035, 0.88],
    [-0.080, 0.138, 0.148, 0,  0.042, 0.88],
    [ 0.010, 0.148, 0.152, 0,  0.038, 0.88],
    [ 0.105, 0.134, 0.126, 0,  0.012, 0.86],
    [ 0.185, 0.105, 0.085, 0, -0.015, 0.86],
    [ 0.238, 0.062, 0.052, 0, -0.022, 0.88],
  ], 24, 0.88);
  hb.addGrad(headGeo, ORANGE_SH, ORANGE, -0.09, 0.20);

  // 翠绿垂直椭圆大眼（正面清晰饱满，白巩膜 + 翠绿虹膜 + 黑色瞳孔 + 亮白高光）
  for (const s of [-1, 1]) {
    const eyeW = new T.SphereGeometry(1, 14, 10);
    eyeW.scale(0.040, 0.062, 0.028);
    eyeW.rotateY(s * 0.36);
    eyeW.translate(s * 0.088, 0.058, 0.144);
    hb.add(eyeW, WHITE);

    const iris = new T.SphereGeometry(1, 14, 10);
    iris.scale(0.032, 0.052, 0.025);
    iris.rotateY(s * 0.36);
    iris.translate(s * 0.086, 0.056, 0.155);
    hb.add(iris, EYE_TEAL);

    const pupil = new T.SphereGeometry(1, 10, 8);
    pupil.scale(0.020, 0.035, 0.020);
    pupil.rotateY(s * 0.36);
    pupil.translate(s * 0.084, 0.057, 0.166);
    hb.add(pupil, INK);

    const glint = new T.SphereGeometry(0.013, 8, 6);
    glint.translate(s * 0.074, 0.080, 0.176);
    hb.add(glint, WHITE);
  }

  // 小鼻孔 + 热情大笑张口（深红口腔 + 粉舌 + 2 颗小白尖牙）
  for (const s of [-1, 1]) {
    const nos = new T.SphereGeometry(0.007, 6, 6);
    nos.translate(s * 0.024, 0.006, 0.238);
    hb.add(nos, INK);
  }
  const mouthIn = new T.SphereGeometry(1, 14, 10);
  mouthIn.scale(0.092, 0.048, 0.048);
  mouthIn.translate(0, -0.044, 0.192);
  hb.add(mouthIn, MOUTH_RED);

  const tongue = new T.SphereGeometry(1, 12, 8);
  tongue.scale(0.064, 0.022, 0.040);
  tongue.translate(0, -0.064, 0.208);
  hb.add(tongue, TONGUE);

  for (const s of [-1, 1]) {
    const fang = new T.ConeGeometry(0.011, 0.025, 6);
    fang.rotateX(Math.PI);
    fang.translate(s * 0.056, -0.020, 0.224);
    hb.add(fang, WHITE);
  }

  hb.mount(headRig);

  // 7) 尾尖三层发光火焰（独立动画摇曳！）
  const flameRig = new T.Group();
  flameRig.position.set(0.45, 0.215, -0.515);
  bodyRig.add(flameRig);
  const fb = new SculptBatch();
  const outerF = loft([
    [0.00, 0.035, 0.035],
    [0.05, 0.082, 0.074, 0.008, 0],
    [0.12, 0.072, 0.064, 0.015, 0],
    [0.19, 0.040, 0.036, 0.005, 0],
    [0.24, 0.008, 0.008, -0.006, 0],
  ], 14, 0.92);
  fb.addGrad(outerF, FLAME_OUT, FLAME_MID, 0.0, 0.24);
  const innerF = loft([
    [0.01, 0.024, 0.024],
    [0.05, 0.050, 0.046],
    [0.11, 0.038, 0.034],
    [0.16, 0.008, 0.008],
  ], 12, 0.92);
  fb.add(innerF, FLAME_IN);
  const flameMesh = fb.mount(flameRig, false);
  // 火焰微自发光，傍晚和夜晚也能看见温暖火苗！
  flameMesh.material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.35,
    emissive: new T.Color(0xFF6A10),
    emissiveIntensity: 0.55,
  });

  return {
    root,
    update(t) {
      waveArm.rotation.z = 0.22 * Math.sin(t * 3.8);
      headRig.rotation.y = 0.14 * Math.sin(t * 1.1);
      headRig.rotation.x = 0.04 * Math.sin(t * 2.2);
      const flick = 0.92 + 0.14 * Math.sin(t * 11.5) + 0.06 * Math.cos(t * 17.3);
      flameRig.scale.set(0.95 + 0.08 * Math.sin(t * 9), flick, 0.95 + 0.08 * Math.cos(t * 8));
      flameRig.rotation.z = 0.12 * Math.sin(t * 6.5);
    },
  };
}

// ============================================================================
// 4. 杰尼龟（Squirtle，约 0.76m 高）：天蓝圆头 + 栗棕六角纹背壳 + 粗白壳边 + 奶黄腹甲 + 螺旋卷尾
// ============================================================================
export function buildSquirtleSculpt() {
  const root = new T.Group();
  root.name = 'pokemon_squirtle';

  const BLUE = 0x56AEDB;
  const BLUE_SH = 0x3D8BB8;
  const SHELL = 0xB86230;
  const SHELL_SH = 0x8F451E;
  const SHELL_SEAM = 0x612E12;
  const RIM = 0xF3EEE2;
  const BELLY = 0xF2DB78;
  const BELLY_SH = 0xD7BC56;
  const EYE_BRN = 0x8B3436;
  const MOUTH_PINK = 0xEA7F8C;
  const WHITE = 0xFFFFFF;
  const INK = 0x1A1E24;

  root.add(makeSoftFootShadow(0.42));
  const bodyRig = new T.Group();
  root.add(bodyRig);

  const b = new SculptBatch();

  // 1) 标志性龟壳（后背栗棕圆穹顶 + 粗白滚边环 + 正面奶黄腹甲，严密贴合零穿出）
  const backShell = new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54);
  backShell.scale(0.228, 0.258, 0.178);
  backShell.rotateX(-Math.PI * 0.5);
  backShell.translate(0, 0.345, -0.018);
  b.addGrad(backShell, SHELL_SH, SHELL, 0.10, 0.58);

  // 背壳表面紧贴的六角块微浮雕中心盾块（绝不悬浮穿出）
  const centerPlate = new T.SphereGeometry(1, 10, 8);
  centerPlate.scale(0.088, 0.112, 0.024);
  centerPlate.translate(0, 0.355, -0.184);
  b.add(centerPlate, SHELL_SH);

  // 粗圆乳白壳缘环（环绕龟壳边缘一圈，极具辨识度！）
  const rim = new T.TorusGeometry(0.225, 0.036, 12, 28);
  rim.scale(1.0, 1.14, 0.72);
  rim.translate(0, 0.345, -0.010);
  b.add(rim, RIM);

  // 奶黄色圆润腹甲（前凸）
  const plastron = new T.SphereGeometry(1, 22, 16);
  plastron.scale(0.198, 0.232, 0.118);
  plastron.translate(0, 0.335, 0.048);
  b.addGrad(plastron, BELLY_SH, BELLY, 0.12, 0.55);

  // 腹甲柔和曲面纵横刻线（用贴合椭球弧度的细环带，绝不突出壳外）
  const bellyMid = new T.SphereGeometry(1, 12, 12);
  bellyMid.scale(0.008, 0.205, 0.121);
  bellyMid.translate(0, 0.335, 0.050);
  b.add(bellyMid, SHELL_SEAM);
  for (const [py, sx] of [[0.275, 0.186], [0.395, 0.186]]) {
    const bellyCross = new T.SphereGeometry(1, 16, 8);
    bellyCross.scale(sx, 0.007, 0.115);
    bellyCross.translate(0, py, 0.050);
    b.add(bellyCross, SHELL_SEAM);
  }

  // 2) 短粗天蓝四肢（稳立 y=0，每脚 3 个圆润小趾）
  for (const s of [-1, 1]) {
    // 腿
    const leg = loft([
      [0.000, 0.068, 0.095, s * 0.132, 0.025],
      [0.045, 0.072, 0.092, s * 0.132, 0.018],
      [0.145, 0.082, 0.086, s * 0.128, 0.008],
      [0.215, 0.085, 0.085, s * 0.120, 0.004],
    ], 16, 0.88);
    b.addGrad(leg, BLUE_SH, BLUE, 0, 0.22);
    for (const c of [-1, 0, 1]) {
      const toe = new T.SphereGeometry(0.020, 8, 6);
      toe.scale(0.85, 0.72, 1.35);
      toe.translate(s * 0.132 + c * 0.032, 0.018, 0.118);
      b.add(toe, BLUE);
    }
    // 短胖前臂（微微前伸抱姿）
    const arm = loftBone([
      [s * 0.195, 0.435, 0.035, 0.056, 0.054],
      [s * 0.245, 0.388, 0.095, 0.050, 0.046],
      [s * 0.238, 0.345, 0.152, 0.040, 0.036],
    ], 12);
    b.addGrad(arm, BLUE_SH, BLUE, 0.30, 0.46);
  }

  // 3) 标志性大螺旋卷尾（胖乎乎松鼠卷尾向上翘起）
  const tail = loftBone([
    [0, 0.195, -0.145, 0.072, 0.072],
    [0, 0.190, -0.265, 0.078, 0.078],
    [0, 0.245, -0.355, 0.092, 0.086],
    [0, 0.345, -0.365, 0.096, 0.088],
    [0, 0.405, -0.305, 0.082, 0.076],
    [0, 0.365, -0.255, 0.056, 0.054],
  ], 14);
  b.addGrad(tail, BLUE_SH, BLUE, 0.15, 0.44);

  b.mount(bodyRig);

  // 4) 独立大圆头组（天蓝光滑圆头 + 微笑粉口 + 红褐水灵大眼 + 小眉毛）
  const headRig = new T.Group();
  headRig.position.set(0, 0.615, 0.050);
  bodyRig.add(headRig);
  const hb = new SculptBatch();

  const skull = loftZ([
    [-0.145, 0.105, 0.112, 0,  0.015, 0.92],
    [-0.075, 0.158, 0.155, 0,  0.020, 0.92],
    [ 0.025, 0.165, 0.156, 0,  0.016, 0.90],
    [ 0.125, 0.146, 0.130, 0,  0.002, 0.88],
    [ 0.195, 0.104, 0.088, 0, -0.015, 0.88],
    [ 0.228, 0.054, 0.048, 0, -0.022, 0.90],
  ], 26, 0.90);
  hb.addGrad(skull, BLUE_SH, BLUE, -0.12, 0.18);

  // 红褐水灵大眼 + 白色高光 + 小弯眉（饱满外显，绝不埋进头骨！）
  for (const s of [-1, 1]) {
    const eyeW = new T.SphereGeometry(1, 14, 10);
    eyeW.scale(0.046, 0.064, 0.030);
    eyeW.rotateY(s * 0.26);
    eyeW.translate(s * 0.076, 0.044, 0.172);
    hb.add(eyeW, WHITE);

    const iris = new T.SphereGeometry(1, 14, 10);
    iris.scale(0.036, 0.054, 0.026);
    iris.rotateY(s * 0.26);
    iris.translate(s * 0.074, 0.042, 0.184);
    hb.add(iris, EYE_BRN);

    const pupil = new T.SphereGeometry(1, 10, 8);
    pupil.scale(0.022, 0.036, 0.022);
    pupil.rotateY(s * 0.26);
    pupil.translate(s * 0.072, 0.042, 0.194);
    hb.add(pupil, INK);

    const glint = new T.SphereGeometry(0.014, 8, 6);
    glint.translate(s * 0.062, 0.064, 0.205);
    hb.add(glint, WHITE);

    // 淡小弯眉
    const brow = new T.BoxGeometry(0.034, 0.009, 0.010);
    brow.rotateZ(-s * 0.28);
    brow.translate(s * 0.066, 0.112, 0.176);
    hb.add(brow, INK);
  }

  // 两颗小鼻孔 + 可爱开心粉红笑口
  for (const s of [-1, 1]) {
    const nos = new T.SphereGeometry(0.006, 6, 6);
    nos.translate(s * 0.018, -0.010, 0.228);
    hb.add(nos, INK);
  }
  const smile = new T.SphereGeometry(1, 14, 10);
  smile.scale(0.090, 0.038, 0.038);
  smile.translate(0, -0.050, 0.192);
  hb.add(smile, MOUTH_PINK);

  hb.mount(headRig);

  return {
    root,
    update(t) {
      headRig.rotation.y = 0.15 * Math.sin(t * 1.15);
      headRig.rotation.x = 0.04 * Math.sin(t * 2.4);
      bodyRig.rotation.z = 0.032 * Math.sin(t * 2.4);
    },
  };
}

// 统一按物种构建（含皮卡丘复用）
export function buildPokemonSculpt(species) {
  switch (species) {
    case 'pikachu':    return buildPikachuSculpt();
    case 'bulbasaur':  return buildBulbasaurSculpt();
    case 'charmander': return buildCharmanderSculpt();
    case 'squirtle':   return buildSquirtleSculpt();
    case 'pokeball':   return buildPokeballSculpt();
    default:           return buildPikachuSculpt();
  }
}
