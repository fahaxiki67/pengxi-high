// 蓬溪中学 400 米标准田径场 · 三大传说精灵球（大师球 / 高级球 / 超级球）固定点位与点击释放神兽系统
// 固定位置（均贴合操场 GROUND_Y = 0.55，避开球门、升旗方阵、决斗裁判与施工车队）：
//   1. 北半圆区 (100.0, 31.5)：大师球 (Master Ball) → 点击释放【超梦 Mewtwo】
//   2. 东侧中线 (138.0, 88.0)：高级球 (Ultra Ball)  → 点击释放【急冻鸟 Articuno】
//   3. 南半圆区 (100.0, 144.5)：超级球 (Great Ball) → 点击释放【凤王 Ho-Oh】
// 严格 0 新增 WebGL 纹理：全部使用顶点色放样雕塑（SculptBatch / loft / loftBone）与共享纯色材质；
// 联动街对面「蓬溪综合医院 · 神奇宝贝治疗中心」：释放/演示招牌技会消耗体力，可送至对面医院 1F 乔伊护士满血复活。
import * as T from 'three';
import {
  loft,
  loftBone,
  SculptBatch,
  makeSoftFootShadow,
} from './childhood-mascots.js?v=34';

export const LEGENDARY_STORAGE_KEY = 'pengxi_legendary_balls_v1';

export const PLAYGROUND_POKEBALL_SPOTS = [
  {
    id: 'master_mewtwo',
    ballType: 'master',
    ballName: '大师球',
    ballBadge: '🟣 大师球',
    species: 'mewtwo',
    pokemonName: '超梦',
    title: '基因宝可梦 · 超能力传说',
    moveName: '精神击破',
    x: 100.0,
    z: 31.5,
    yaw: 0, // 朝南面向中场
    beamColor: 0xB84DFF,
    ringColor: 0xD78BFF,
    accentHex: '#9333EA',
    desc: '紫色大师球中沉睡着传说的超能力宝可梦【超梦】，释放后凌空悬浮并凝聚紫粉精神强念光球！',
    releaseLine: '🟣 大师球轰然开启！超能力风暴席卷北半场——传说宝可梦【超梦】凌空降临！',
    recallLine: '🟣 一道紫红光束收回，【超梦】安然返回大师球休息。',
    moveLine: '⚡ 超梦双掌凝聚紫光施展【精神击破】！超能力冲击波震撼操场（消耗 22% 体力）',
  },
  {
    id: 'ultra_articuno',
    ballType: 'ultra',
    ballName: '高级球',
    ballBadge: '🟡 高级球',
    species: 'articuno',
    pokemonName: '急冻鸟',
    title: '冰冻宝可梦 · 关都三圣鸟',
    moveName: '急冻光线',
    x: 130.0,
    z: 88.0,
    yaw: -Math.PI / 2, // 朝西面向主席台与中场
    beamColor: 0x38BDF8,
    ringColor: 0xBAE6FD,
    accentHex: '#0284C7',
    desc: '黑金高级球中静候着优雅高贵的【急冻鸟】，释放后展开冰晶双翼与飘逸极光长尾羽！',
    releaseLine: '🟡 高级球迸发冰蓝星辉！漫天冰晶绽放——【急冻鸟】展翼盘旋在蓬中操场东侧！',
    recallLine: '🟡 冰蓝流光收敛，【急冻鸟】优雅回到高级球中。',
    moveLine: '❄️ 急冻鸟振翅洒下【急冻光线】！晶莹雪花环绕操场飞舞（消耗 20% 体力）',
  },
  {
    id: 'great_hooh',
    ballType: 'great',
    ballName: '超级球',
    ballBadge: '🔵 超级球',
    species: 'hooh',
    pokemonName: '凤王',
    title: '虹色宝可梦 · 城都传说圣鸟',
    moveName: '神圣之火',
    x: 118.0,
    z: 141.5,
    yaw: -Math.PI * 0.88, // 避开南半圆网球场 18m，朝西北面向中场与凤凰山
    beamColor: 0xFF7B29,
    ringColor: 0xFDE047,
    accentHex: '#EA580C',
    desc: '蓝红超级球中蕴藏七彩虹光，释放后【凤王】张开红白翠绿圣翼、尾羽如烈焰般耀眼！',
    releaseLine: '🔵 超级球绽放七彩虹霞！圣羽映照凤凰山——传说圣鸟【凤王】振翅腾空！',
    recallLine: '🔵 七彩霞光化作一道金芒，【凤王】归入超级球休养生息。',
    moveLine: '🔥 凤王翱翔长鸣释放【神圣之火】！七彩星屑洒满南半场（消耗 24% 体力）',
  },
];

function makeStdMat(hex, opts = {}) {
  return new T.MeshStandardMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.45,
    metalness: opts.metalness ?? 0.14,
    emissive: opts.emissive ? new T.Color(opts.emissive) : new T.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
    side: opts.side ?? T.FrontSide,
  });
}

// ============================================================================
// 一、三款标志性特制精灵球（大师球 / 高级球 / 超级球，带开合上盖铰链 + 展示底座）
// ============================================================================
function buildSpecialPokeball(ballType, radius = 0.56, ringColor = 0xFFFFFF) {
  const root = new T.Group();
  root.name = `playground_ball_${ballType}`;

  const pickTargets = [];
  const addPick = (obj) => {
    obj.traverse((o) => { if (o.isMesh) pickTargets.push(o); });
  };

  // 稳固银白展示基座 + 发光主题色召唤法阵光环（贴地 y = 0）
  const baseMat = makeStdMat(0xEAEFF5, { roughness: 0.35, metalness: 0.45 });
  const rimMat = makeStdMat(0x2D3542, { roughness: 0.42, metalness: 0.45 });
  const ringMat = makeStdMat(ringColor, { emissive: ringColor, emissiveIntensity: 0.72, roughness: 0.25 });

  const ped = new T.Mesh(new T.CylinderGeometry(radius * 1.24, radius * 1.46, 0.16, 26), baseMat);
  ped.position.y = 0.08;
  ped.receiveShadow = true;
  root.add(ped);
  const pedRim = new T.Mesh(new T.CylinderGeometry(radius * 1.28, radius * 1.28, 0.05, 26), rimMat);
  pedRim.position.y = 0.16;
  root.add(pedRim);
  const halo = new T.Mesh(new T.TorusGeometry(radius * 1.62, 0.042, 8, 32), ringMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.045;
  root.add(halo);

  // 球体整体挂点（球心位于 y = 0.18 + radius）
  const ballRoot = new T.Group();
  ballRoot.position.y = 0.18 + radius;
  root.add(ballRoot);

  // 1. 下半球（洁白 + 黑色赤道底座）
  const botBatch = new SculptBatch();
  const botGeo = new T.SphereGeometry(radius, 26, 14, 0, Math.PI * 2, Math.PI * 0.525, Math.PI * 0.475);
  botBatch.addGrad(botGeo, 0xD7DFE8, 0xF9FBFD, -radius, 0);
  const bandGeo = new T.CylinderGeometry(radius * 0.965, radius * 0.965, radius * 0.16, 28);
  botBatch.add(bandGeo, 0x1D2026);
  // 内部微光核（开盖瞬间闪耀）
  const coreGeo = new T.SphereGeometry(radius * 0.80, 16, 12);
  botBatch.add(coreGeo, 0x2A2F3A);
  botBatch.mount(ballRoot);

  // 正面按钮
  const btnRim = new T.Mesh(new T.CylinderGeometry(radius * 0.28, radius * 0.30, radius * 0.16, 22), rimMat);
  btnRim.rotation.x = Math.PI / 2;
  btnRim.position.set(0, 0, radius * 0.91);
  ballRoot.add(btnRim);

  const btnCoreMat = makeStdMat(0xFFFFFF, { emissive: ringColor, emissiveIntensity: 0.45, roughness: 0.2 });
  const btnCore = new T.Mesh(new T.CylinderGeometry(radius * 0.16, radius * 0.16, radius * 0.14, 18), btnCoreMat);
  btnCore.rotation.x = Math.PI / 2;
  btnCore.position.set(0, 0, radius * 0.96);
  ballRoot.add(btnCore);

  // 2. 可向后翻开的上半球铰链（铰链轴在后侧 z = -radius * 0.95）
  const lidPivot = new T.Group();
  lidPivot.position.set(0, 0, -radius * 0.95);
  ballRoot.add(lidPivot);
  const lidBody = new T.Group();
  lidBody.position.set(0, 0, radius * 0.95);
  lidPivot.add(lidBody);

  const topBatch = new SculptBatch();
  const topGeo = new T.SphereGeometry(radius, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.475);

  if (ballType === 'master') {
    // 大师球：皇家深紫上半球 + 两侧立体粉紫鼓包 + 正面清晰白色「M」浮雕！
    topBatch.addGrad(topGeo, 0x5B2D90, 0x7A42B8, 0, radius);
    for (const s of [-1, 1]) {
      const bump = new T.SphereGeometry(radius * 0.31, 16, 12);
      bump.scale(0.95, 0.85, 1.05);
      bump.translate(s * radius * 0.64, radius * 0.56, radius * 0.24);
      topBatch.add(bump, 0xD94B9A);
    }
    // 清晰白色「M」字标（4 根立体短条紧贴前上球面）
    const mBars = [
      [-0.17, 0.46, 0.84, 0.055, 0.29, 0.05, 0, 0.14],
      [ 0.17, 0.46, 0.84, 0.055, 0.29, 0.05, 0, -0.14],
      [-0.085, 0.50, 0.86, 0.052, 0.22, 0.05, 0, -0.58],
      [ 0.085, 0.50, 0.86, 0.052, 0.22, 0.05, 0, 0.58],
    ];
    for (const [mx, my, mz, mw, mh, md, rx, rz] of mBars) {
      const g = new T.BoxGeometry(mw * radius, mh * radius, md * radius);
      g.rotateZ(rz);
      g.rotateX(-0.46 + rx);
      g.translate(mx * radius, my * radius, mz * radius);
      topBatch.add(g, 0xFFFFFF);
    }
  } else if (ballType === 'ultra') {
    // 高级球：炭黑上半球 + 顶部标志性醒目亮金黄色「H」形立体宽带！
    topBatch.addGrad(topGeo, 0x22262E, 0x353B45, 0, radius);
    // 左右两条前后贯通的亮金拱带（模拟高级球双侧纵条）
    for (const s of [-1, 1]) {
      const arc = new T.TorusGeometry(radius * 0.94, radius * 0.085, 10, 26, Math.PI * 0.82);
      arc.rotateY(Math.PI / 2);
      arc.rotateX(Math.PI * 0.09);
      arc.translate(s * radius * 0.34, 0.02, 0);
      topBatch.add(arc, 0xF5C21B);
    }
    // 顶部横向宽金带连接形成完整「H」形
    const cross = new T.BoxGeometry(radius * 0.72, radius * 0.12, radius * 0.24);
    cross.translate(0, radius * 0.96, 0);
    topBatch.add(cross, 0xF5C21B);
  } else {
    // 超级球：鲜明钴蓝上半球 + 两侧经典猩红斜向立体翼块！
    topBatch.addGrad(topGeo, 0x1D5FB8, 0x2B7DE0, 0, radius);
    for (const s of [-1, 1]) {
      const stripe = new T.BoxGeometry(radius * 0.22, radius * 0.56, radius * 0.22);
      stripe.rotateZ(-s * 0.56);
      stripe.rotateX(-0.44);
      stripe.translate(s * radius * 0.56, radius * 0.52, radius * 0.44);
      topBatch.add(stripe, 0xE62E2D);
      const stripeBack = new T.BoxGeometry(radius * 0.20, radius * 0.46, radius * 0.20);
      stripeBack.rotateZ(-s * 0.52);
      stripeBack.rotateX(0.42);
      stripeBack.translate(s * radius * 0.56, radius * 0.52, -radius * 0.38);
      topBatch.add(stripeBack, 0xE62E2D);
    }
  }
  topBatch.mount(lidBody);

  // 透明大点击热区球（点击极其顺手，桌面手机不点偏）
  const hitSphere = new T.Mesh(
    new T.SphereGeometry(radius * 1.42, 12, 10),
    makeStdMat(0xffffff, { transparent: true, opacity: 0.001 })
  );
  hitSphere.position.y = 0.18 + radius;
  root.add(hitSphere);

  addPick(root);

  return {
    root,
    ballRoot,
    lidPivot,
    halo,
    ringMat,
    btnCoreMat,
    pickTargets,
  };
}

// ============================================================================
// 二、超梦 Mewtwo（3D 零纹理精雕，高约 2.35m，凌空悬浮 + 紫粉超能力光球）
// ============================================================================
function buildMewtwoSculpt() {
  const root = new T.Group();
  root.name = 'legendary_mewtwo';
  root.add(makeSoftFootShadow(0.75));

  const rig = new T.Group();
  rig.position.y = 0.38; // 凌空悬浮威严感
  root.add(rig);

  const PALE = 0xE6E0EC;
  const PALE_SH = 0xC8BED4;
  const PURP = 0x844BB8;
  const PURP_DK = 0x623092;
  const EYE = 0x9C27B0;
  const WHITE = 0xFFFFFF;

  const bodyB = new SculptBatch();

  // 1. 流线型人形胸腹与窄腰（loft 放样）
  const torso = loft([
    [0.88, 0.22, 0.18, 0, 0],
    [1.06, 0.20, 0.16, 0, 0.02],
    [1.24, 0.15, 0.13, 0, 0.03],
    [1.48, 0.28, 0.19, 0, 0.04],
    [1.64, 0.27, 0.18, 0, 0.03],
    [1.74, 0.13, 0.12, 0, 0.01],
  ], 22, 0.9);
  bodyB.addGrad(torso, PALE_SH, PALE, 0.88, 1.74);

  // 胸甲凸起（经典猫科超梦胸骨轮廓）
  const chest = new T.SphereGeometry(0.24, 16, 12);
  chest.scale(1.12, 0.82, 0.72);
  chest.translate(0, 1.54, 0.12);
  bodyB.add(chest, PALE);

  // 标志性紫色下腹与骨盆
  const pelvis = new T.SphereGeometry(0.25, 16, 12);
  pelvis.scale(1.06, 1.02, 0.92);
  pelvis.translate(0, 0.88, -0.02);
  bodyB.addGrad(pelvis, PURP_DK, PURP, 0.65, 1.12);

  // 2. 头部 + 双角耳 + 锐利紫瞳 + 经典后颈神经管
  const head = new T.SphereGeometry(0.21, 18, 14);
  head.scale(0.92, 1.05, 1.12);
  head.translate(0, 1.94, 0.05);
  bodyB.addGrad(head, PALE_SH, PALE, 1.74, 2.15);

  // 吻部微突
  const snout = new T.SphereGeometry(0.11, 12, 10);
  snout.scale(1.05, 0.72, 1.18);
  snout.translate(0, 1.87, 0.21);
  bodyB.add(snout, PALE);

  for (const s of [-1, 1]) {
    // 双短钝角状头耳
    const ear = new T.CylinderGeometry(0.036, 0.068, 0.22, 10);
    ear.rotateZ(-s * 0.26);
    ear.rotateX(-0.14);
    ear.translate(s * 0.13, 2.16, 0.01);
    bodyB.add(ear, PALE);

    // 锐利超能力眼眸（斜挑眼白 + 紫瞳）
    const eyeW = new T.SphereGeometry(0.048, 10, 8);
    eyeW.scale(1.25, 0.62, 0.45);
    eyeW.rotateZ(s * 0.24);
    eyeW.translate(s * 0.088, 1.95, 0.235);
    bodyB.add(eyeW, WHITE);
    const pupil = new T.SphereGeometry(0.028, 10, 8);
    pupil.scale(0.85, 0.85, 0.5);
    pupil.translate(s * 0.086, 1.95, 0.252);
    bodyB.add(pupil, EYE);

    // 健壮大腿 + 细小腿 + 三趾悬浮脚爪
    const thigh = loftBone([
      [s * 0.17, 0.86, 0.02, 0.145, 0.155],
      [s * 0.22, 0.62, 0.10, 0.15, 0.16],
      [s * 0.20, 0.44, 0.05, 0.085, 0.09],
      [s * 0.19, 0.20, -0.02, 0.065, 0.068],
      [s * 0.18, 0.06, 0.06, 0.072, 0.055],
    ], 12);
    bodyB.add(thigh, PALE);
    for (const tz of [-0.04, 0.04]) {
      const toe = new T.SphereGeometry(0.048, 8, 6);
      toe.scale(0.85, 0.68, 1.55);
      toe.translate(s * (0.18 + tz * 0.8), 0.04, 0.14);
      bodyB.add(toe, PALE_SH);
    }
  }

  // 标志性后脑勺连接上背部的神经导管
  const tube = loftBone([
    [0, 1.92, -0.14, 0.048, 0.048],
    [0, 1.82, -0.26, 0.046, 0.046],
    [0, 1.66, -0.24, 0.046, 0.046],
    [0, 1.54, -0.12, 0.052, 0.052],
  ], 10);
  bodyB.add(tube, PALE_SH);
  bodyB.mount(rig);

  // 3. 独立动画关节：左臂、右臂（前伸施法）与标志性粗壮紫长尾
  const leftArm = new T.Group();
  leftArm.position.set(-0.29, 1.62, 0.04);
  const laB = new SculptBatch();
  laB.add(loftBone([
    [0, 0, 0, 0.068, 0.068],
    [-0.18, -0.18, 0.10, 0.056, 0.056],
    [-0.26, -0.32, 0.28, 0.052, 0.052],
  ], 10), PALE);
  for (let f = -1; f <= 1; f++) {
    const tip = new T.SphereGeometry(0.036, 8, 6);
    tip.translate(-0.26 + f * 0.042, -0.35, 0.34);
    laB.add(tip, PALE);
  }
  laB.mount(leftArm);
  rig.add(leftArm);

  const rightArm = new T.Group();
  rightArm.position.set(0.29, 1.62, 0.04);
  const raB = new SculptBatch();
  raB.add(loftBone([
    [0, 0, 0, 0.068, 0.068],
    [0.16, -0.06, 0.22, 0.056, 0.056],
    [0.14, 0.02, 0.46, 0.054, 0.054],
  ], 10), PALE);
  for (let f = -1; f <= 1; f++) {
    const tip = new T.SphereGeometry(0.036, 8, 6);
    tip.translate(0.14 + f * 0.042, 0.02, 0.52);
    raB.add(tip, PALE);
  }
  raB.mount(rightArm);
  rig.add(rightArm);

  // 右手掌心浮动的超能力紫粉光球 + 双环能量轨
  const psyOrbGrp = new T.Group();
  psyOrbGrp.position.set(0.14, 0.04, 0.72);
  const psyMat = makeStdMat(0xE066FF, { emissive: 0xB832FF, emissiveIntensity: 1.35, transparent: true, opacity: 0.88, roughness: 0.12 });
  const psyCore = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), psyMat);
  const psyRing = new T.Mesh(new T.TorusGeometry(0.25, 0.022, 8, 24), makeStdMat(0xF5B8FF, { emissive: 0xD966FF, emissiveIntensity: 1.1 }));
  psyOrbGrp.add(psyCore, psyRing);
  rightArm.add(psyOrbGrp);

  // 标志性粗壮流线紫色长尾
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.82, -0.14);
  const tB = new SculptBatch();
  tB.addGrad(loftBone([
    [0, 0, 0, 0.135, 0.135],
    [0.06, -0.18, -0.42, 0.115, 0.115],
    [0.24, -0.12, -0.82, 0.095, 0.095],
    [0.44, 0.18, -1.04, 0.082, 0.082],
    [0.36, 0.54, -0.96, 0.072, 0.072],
    [0.24, 0.76, -0.86, 0.088, 0.088],
  ], 12), PURP_DK, PURP, -0.25, 0.80);
  tB.mount(tailGrp);
  rig.add(tailGrp);

  return {
    root,
    update(t, boost = 0) {
      rig.position.y = 0.42 + Math.sin(t * 2.1) * 0.14;
      tailGrp.rotation.y = Math.sin(t * 1.9) * 0.22;
      tailGrp.rotation.x = Math.cos(t * 1.5) * 0.08;
      leftArm.rotation.z = Math.sin(t * 1.7) * 0.08;
      rightArm.rotation.x = -0.06 + Math.sin(t * 2.4) * 0.06;
      psyRing.rotation.x = t * (2.6 + boost * 4);
      psyRing.rotation.y = t * (1.8 + boost * 3);
      const s = 1 + Math.sin(t * 5.2) * 0.12 + boost * 0.65;
      psyOrbGrp.scale.setScalar(s);
    },
  };
}

// ============================================================================
// 三、急冻鸟 Articuno（3D 零纹理精雕，翼展 4.4m，冰晶巨翼 + 飘逸极光长尾）
// ============================================================================
function buildArticunoSculpt() {
  const root = new T.Group();
  root.name = 'legendary_articuno';
  root.add(makeSoftFootShadow(1.05));

  const rig = new T.Group();
  rig.position.y = 1.65; // 悬停展翅高度
  root.add(rig);

  const ICE_BLUE = 0x58B4F5;
  const ICE_DEEP = 0x246FC2;
  const ICE_PALE = 0xBCE4FF;
  const CHEST_W = 0xE6F4FF;
  const BEAK = 0x7A8FA8;
  const EYE_RED = 0xB81D34;

  const bodyB = new SculptBatch();

  // 流线鸟身 + 优雅曲颈
  const torso = loftBone([
    [0, 0.04, -0.52, 0.16, 0.15],
    [0, 0.02, -0.15, 0.28, 0.26],
    [0, 0.08, 0.24, 0.30, 0.29],
    [0, 0.28, 0.44, 0.18, 0.18],
    [0, 0.56, 0.48, 0.13, 0.13],
    [0, 0.78, 0.54, 0.16, 0.15],
  ], 16);
  bodyB.addGrad(torso, ICE_DEEP, ICE_BLUE, -0.25, 0.90);

  // 标志性洁白蓬松菱形胸羽盾
  const chest = new T.SphereGeometry(0.28, 16, 12);
  chest.scale(0.95, 1.25, 0.62);
  chest.translate(0, 0.14, 0.44);
  bodyB.add(chest, CHEST_W);

  // 头顶三瓣挺立的深钴蓝王冠羽簇！
  const crests = [
    [0, 1.06, 0.52, 0.06, 0.38, 0.09, -0.22, 0],
    [-0.09, 1.00, 0.48, 0.052, 0.30, 0.08, -0.18, 0.34],
    [ 0.09, 1.00, 0.48, 0.052, 0.30, 0.08, -0.18, -0.34],
  ];
  for (const [cx, cy, cz, rx, h, rz, rotX, rotZ] of crests) {
    const c = new T.ConeGeometry(rx, h, 8);
    c.scale(1, 1, rz / rx);
    c.rotateX(rotX);
    c.rotateZ(rotZ);
    c.translate(cx, cy, cz);
    bodyB.add(c, ICE_DEEP);
  }

  // 优雅鸟喙 + 猩红双目 + 收拢爪足
  const beak = new T.ConeGeometry(0.055, 0.22, 8);
  beak.rotateX(Math.PI * 0.56);
  beak.translate(0, 0.75, 0.74);
  bodyB.add(beak, BEAK);

  for (const s of [-1, 1]) {
    const eye = new T.SphereGeometry(0.036, 10, 8);
    eye.translate(s * 0.11, 0.81, 0.63);
    bodyB.add(eye, EYE_RED);
    const claw = loftBone([
      [s * 0.14, -0.18, 0.02, 0.036, 0.036],
      [s * 0.15, -0.38, 0.12, 0.030, 0.030],
    ], 8);
    bodyB.add(claw, BEAK);
  }
  bodyB.mount(rig);

  // 左右多层冰晶巨翅（独立振翅关节！）
  const buildIceWing = (side) => {
    const wg = new T.Group();
    wg.position.set(side * 0.24, 0.24, 0.08);
    const wb = new SculptBatch();
    // 主翼臂与覆羽
    wb.add(loftBone([
      [0, 0, 0, 0.10, 0.07],
      [side * 0.72, 0.24, 0.08, 0.11, 0.06],
      [side * 1.48, 0.36, -0.04, 0.08, 0.045],
      [side * 2.08, 0.24, -0.18, 0.04, 0.03],
    ], 10), ICE_BLUE);
    // 7 枚交错冰晶长飞羽
    for (let i = 0; i < 7; i++) {
      const fLen = 0.75 + Math.sin((i / 6) * Math.PI) * 0.62;
      const fx = side * (0.34 + i * 0.27);
      const fy = 0.12 + Math.sin((i / 6) * Math.PI) * 0.20;
      const fz = -0.26 - i * 0.07;
      const feather = new T.BoxGeometry(0.24, 0.045, fLen);
      feather.rotateY(side * (-0.18 - i * 0.06));
      feather.rotateZ(side * (0.14 - i * 0.04));
      feather.translate(fx, fy, fz);
      wb.add(feather, i % 2 === 0 ? ICE_PALE : ICE_BLUE);
    }
    wb.mount(wg);
    return wg;
  };
  const leftWing = buildIceWing(-1);
  const rightWing = buildIceWing(1);
  rig.add(leftWing, rightWing);

  // 超长飘逸丝带冰蓝尾羽（4 段级联关节如极光丝带般柔美摆动！）
  const tailSegs = [];
  let parentNode = rig;
  for (let i = 0; i < 4; i++) {
    const seg = new T.Group();
    seg.position.set(0, i === 0 ? 0.02 : -0.08, i === 0 ? -0.52 : -0.68);
    const w = 0.26 - i * 0.045;
    const sb = new SculptBatch();
    const strip = new T.BoxGeometry(w, 0.045, 0.76);
    strip.translate(0, 0, -0.34);
    sb.add(strip, i % 2 === 0 ? ICE_BLUE : ICE_PALE);
    sb.mount(seg);
    parentNode.add(seg);
    tailSegs.push(seg);
    parentNode = seg;
  }

  // 环绕飘转的 6 片半透明冰晶棱片
  const crystals = new T.Group();
  rig.add(crystals);
  const cryMat = makeStdMat(0xBCEBFF, { emissive: 0x5CC8FF, emissiveIntensity: 0.75, transparent: true, opacity: 0.78, roughness: 0.15 });
  const cryList = [];
  for (let i = 0; i < 6; i++) {
    const cm = new T.Mesh(new T.OctahedronGeometry(0.11, 0), cryMat);
    crystals.add(cm);
    cryList.push({ mesh: cm, a: (i / 6) * Math.PI * 2, r: 1.15 + (i % 2) * 0.35, yOff: (i % 3 - 1) * 0.32 });
  }

  return {
    root,
    update(t, boost = 0) {
      const flapSpd = 3.2 + boost * 2.5;
      const flap = Math.sin(t * flapSpd) * (0.42 + boost * 0.16);
      rig.position.y = 1.72 + Math.cos(t * flapSpd) * 0.18;
      leftWing.rotation.z = -flap + 0.12;
      rightWing.rotation.z = flap - 0.12;
      tailSegs.forEach((seg, idx) => {
        seg.rotation.x = -0.14 + Math.sin(t * 2.6 - idx * 0.75) * 0.22;
        seg.rotation.y = Math.cos(t * 1.9 - idx * 0.6) * 0.12;
      });
      cryList.forEach((c) => {
        const ang = c.a + t * (1.2 + boost * 2.2);
        c.mesh.position.set(Math.cos(ang) * c.r, c.yOff + Math.sin(t * 2.4 + c.a) * 0.18, Math.sin(ang) * c.r);
        c.mesh.rotation.y = t * 2.5;
        c.mesh.rotation.x = t * 1.8;
      });
    },
  };
}

// ============================================================================
// 四、凤王 Ho-Oh（3D 零纹理精雕，翼展 5.0m，绯红洁白翠绿翼尖 + 金色圣冠流苏尾）
// ============================================================================
function buildHoOhSculpt() {
  const root = new T.Group();
  root.name = 'legendary_hooh';
  root.add(makeSoftFootShadow(1.18));

  const rig = new T.Group();
  rig.position.y = 1.95; // 更高更宏伟的凌空圣鸟姿态
  root.add(rig);

  const CRIMSON = 0xD93228;
  const CRIMSON_DK = 0xA81D1A;
  const WHITE = 0xFAF8F3;
  const EMERALD = 0x2DB866;
  const GOLD = 0xF7C631;
  const GOLD_BRIGHT = 0xFFE46B;
  const DARK_EYE = 0x1A2422;

  const bodyB = new SculptBatch();

  // 宏伟绯红脊背与修长天鹅颈
  const torso = loftBone([
    [0, 0.04, -0.62, 0.20, 0.18],
    [0, 0.02, -0.14, 0.34, 0.32],
    [0, 0.10, 0.30, 0.34, 0.32],
    [0, 0.42, 0.56, 0.16, 0.16],
    [0, 0.78, 0.52, 0.13, 0.13],
    [0, 1.06, 0.64, 0.17, 0.16],
  ], 18);
  bodyB.addGrad(torso, CRIMSON_DK, CRIMSON, -0.25, 1.15);

  // 洁白胸腹羽毛
  const belly = new T.SphereGeometry(0.32, 16, 12);
  belly.scale(0.96, 0.85, 1.28);
  belly.translate(0, -0.08, 0.12);
  bodyB.add(belly, WHITE);

  // 标志性翡翠绿颈环！
  const collar = new T.TorusGeometry(0.18, 0.055, 8, 18);
  collar.rotateX(Math.PI / 2 - 0.3);
  collar.translate(0, 0.42, 0.56);
  bodyB.add(collar, EMERALD);

  // 头顶标志性四簇火焰金皇冠！
  for (let i = 0; i < 4; i++) {
    const cr = new T.ConeGeometry(0.055 - i * 0.006, 0.44 - i * 0.05, 8);
    cr.rotateX(-0.35 - i * 0.22);
    cr.translate(0, 1.32 - i * 0.04, 0.62 - i * 0.08);
    bodyB.add(cr, i % 2 === 0 ? GOLD_BRIGHT : GOLD);
  }

  // 亮金钩喙 + 深翠绿眼圈 + 红金眼眸
  const beak = new T.ConeGeometry(0.068, 0.30, 8);
  beak.rotateX(Math.PI * 0.55);
  beak.translate(0, 1.03, 0.90);
  bodyB.add(beak, GOLD);

  for (const s of [-1, 1]) {
    const mask = new T.SphereGeometry(0.052, 10, 8);
    mask.scale(0.75, 0.72, 1.35);
    mask.translate(s * 0.12, 1.08, 0.72);
    bodyB.add(mask, DARK_EYE);
    const eye = new T.SphereGeometry(0.028, 8, 6);
    eye.translate(s * 0.135, 1.09, 0.75);
    bodyB.add(eye, 0xFF3D2E);
    // 健壮金色双爪
    const leg = loftBone([
      [s * 0.16, -0.22, -0.02, 0.045, 0.045],
      [s * 0.18, -0.46, 0.10, 0.036, 0.036],
    ], 8);
    bodyB.add(leg, GOLD);
  }
  bodyB.mount(rig);

  // 宏伟三色层次圣翼（内绯红 + 中洁白 + 外缘标志性翠绿长飞羽！）
  const buildPhoenixWing = (side) => {
    const wg = new T.Group();
    wg.position.set(side * 0.28, 0.28, 0.08);
    const wb = new SculptBatch();
    // 绯红宽大主翼骨
    wb.add(loftBone([
      [0, 0, 0, 0.12, 0.08],
      [side * 0.78, 0.30, 0.10, 0.14, 0.07],
      [side * 1.62, 0.48, -0.04, 0.11, 0.055],
      [side * 2.28, 0.38, -0.22, 0.05, 0.035],
    ], 10), CRIMSON);

    // 8 层宏伟阶梯状羽片（绯红内层 → 洁白中层 → 翠绿翼尖！）
    for (let i = 0; i < 8; i++) {
      const fLen = 0.88 + Math.sin((i / 7) * Math.PI) * 0.72;
      const fx = side * (0.36 + i * 0.28);
      const fy = 0.18 + Math.sin((i / 7) * Math.PI) * 0.26;
      const fz = -0.32 - i * 0.08;
      // 前半绯红/白羽身
      const inner = new T.BoxGeometry(0.28, 0.05, fLen * 0.65);
      inner.rotateY(side * (-0.16 - i * 0.05));
      inner.rotateZ(side * (0.12 - i * 0.03));
      inner.translate(fx, fy, fz + fLen * 0.18);
      wb.add(inner, i < 4 ? CRIMSON : WHITE);
      // 标志性翡翠绿羽尖飞羽！
      const tip = new T.BoxGeometry(0.24, 0.045, fLen * 0.42);
      tip.rotateY(side * (-0.16 - i * 0.05));
      tip.rotateZ(side * (0.12 - i * 0.03));
      tip.translate(fx + side * 0.04, fy - 0.02, fz - fLen * 0.34);
      wb.add(tip, EMERALD);
    }
    wb.mount(wg);
    return wg;
  };
  const leftWing = buildPhoenixWing(-1);
  const rightWing = buildPhoenixWing(1);
  rig.add(leftWing, rightWing);

  // 耀眼金色流苏扇形尾羽（7 根金色长羽如烈焰盛开）
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.04, -0.62);
  const tb = new SculptBatch();
  for (let i = -3; i <= 3; i++) {
    const spread = i * 0.19;
    const len = 1.55 - Math.abs(i) * 0.14;
    const plume = new T.BoxGeometry(0.16, 0.045, len);
    plume.rotateY(spread);
    plume.rotateX(-0.14 + Math.abs(i) * 0.03);
    plume.translate(Math.sin(spread) * len * 0.52, -0.05, -Math.cos(spread) * len * 0.52);
    tb.add(plume, Math.abs(i) % 2 === 0 ? GOLD_BRIGHT : GOLD);
  }
  tb.mount(tailGrp);
  rig.add(tailGrp);

  // 环绕上升的七彩圣光星屑（金/红/绿/青/紫）
  const sparksGrp = new T.Group();
  rig.add(sparksGrp);
  const rainbowHex = [0xFFD43B, 0xFF5A36, 0x38D979, 0x45C4FF, 0xC47AFF];
  const sparkList = [];
  for (let i = 0; i < 10; i++) {
    const sm = new T.Mesh(
      new T.OctahedronGeometry(0.085, 0),
      makeStdMat(rainbowHex[i % rainbowHex.length], { emissive: rainbowHex[i % rainbowHex.length], emissiveIntensity: 1.1 })
    );
    sparksGrp.add(sm);
    sparkList.push({ mesh: sm, a: (i / 10) * Math.PI * 2, r: 1.25 + (i % 3) * 0.32, h: (i % 5) * 0.35 });
  }

  return {
    root,
    update(t, boost = 0) {
      const flapSpd = 2.6 + boost * 2.2;
      const flap = Math.sin(t * flapSpd) * (0.46 + boost * 0.15);
      rig.position.y = 2.02 + Math.cos(t * flapSpd) * 0.22;
      leftWing.rotation.z = -flap + 0.14;
      rightWing.rotation.z = flap - 0.14;
      tailGrp.rotation.x = -0.08 + Math.sin(t * 2.2) * 0.14;
      sparkList.forEach((sp, idx) => {
        const ang = sp.a + t * (1.05 + boost * 1.8);
        const y = ((sp.h + t * 0.65) % 1.8) - 0.8;
        sp.mesh.position.set(Math.cos(ang) * sp.r, y, Math.sin(ang) * sp.r);
        sp.mesh.rotation.y = t * 3 + idx;
      });
    },
  };
}

// ============================================================================
// 五、操场三精灵球主系统（含释放/回收光柱、爆发星屑、2D轻标与医院体力联动）
// ============================================================================
export class PlaygroundPokeballsSystem {
  constructor(opts = {}) {
    this.campus = opts.campus;
    this.camera = opts.camera;
    this.canvas = opts.canvas;
    this.badgeLayerEl = opts.badgeLayerEl || null;
    this.getGroundY = opts.getGroundY || (() => 0.55);
    this.isMuted = opts.isMuted || (() => false);
    this.onToast = opts.onToast || (() => {});
    this.onStateChange = opts.onStateChange || (() => {});
    this.onGuideToHospital = opts.onGuideToHospital || (() => {});

    this.root = new T.Group();
    this.root.name = 'playgroundPokeballsSystem';
    this.root.userData.noBatch = true;
    this.campus.add(this.root);

    this.pickables = [];
    this.entries = [];
    this.audioCtx = null;
    this.clock = 0;
    this._projV = new T.Vector3();
    this._worldV = new T.Vector3();

    const saved = this._loadState();

    // 共享释放星屑几何
    const starGeo = new T.OctahedronGeometry(0.11, 0);

    for (const spot of PLAYGROUND_POKEBALL_SPOTS) {
      const gy = this.getGroundY(spot.x, spot.z);
      const grp = new T.Group();
      grp.name = `spot_${spot.id}`;
      grp.position.set(spot.x, gy, spot.z);
      grp.rotation.y = spot.yaw;
      this.root.add(grp);

      // 1. 特制精灵球
      const ball = buildSpecialPokeball(spot.ballType, 0.56, spot.ringColor);
      grp.add(ball.root);
      ball.pickTargets.forEach((m) => {
        m.userData.pokeballId = spot.id;
        this.pickables.push(m);
      });

      // 2. 神兽容器（位于球前上方一点，释放时从球心跃出放大！）
      const monAnchor = new T.Group();
      monAnchor.position.set(0, 0.72, 1.45);
      monAnchor.visible = false;
      monAnchor.scale.setScalar(0.01);
      grp.add(monAnchor);

      let monSculpt = null;
      if (spot.species === 'mewtwo') monSculpt = buildMewtwoSculpt();
      else if (spot.species === 'articuno') monSculpt = buildArticunoSculpt();
      else monSculpt = buildHoOhSculpt();
      monAnchor.add(monSculpt.root);
      monSculpt.root.traverse((o) => {
        if (o.isMesh) {
          o.userData.pokeballId = spot.id;
          this.pickables.push(o);
        }
      });

      // 3. 释放光柱 + 环状冲击波 + 16 颗星屑粒子（0 新增纹理！）
      const beamMat = makeStdMat(spot.beamColor, {
        emissive: spot.beamColor,
        emissiveIntensity: 1.5,
        transparent: true,
        opacity: 0,
        roughness: 0.1,
      });
      const beamMesh = new T.Mesh(new T.CylinderGeometry(0.42, 0.95, 5.2, 18, 1, true), beamMat);
      beamMesh.position.set(0, 2.6, 0.72);
      beamMesh.visible = false;
      grp.add(beamMesh);

      const waveMat = makeStdMat(spot.ringColor, {
        emissive: spot.beamColor,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0,
      });
      const waveMesh = new T.Mesh(new T.TorusGeometry(0.65, 0.08, 8, 28), waveMat);
      waveMesh.rotation.x = Math.PI / 2;
      waveMesh.position.set(0, 0.45, 0.72);
      waveMesh.visible = false;
      grp.add(waveMesh);

      const burstGrp = new T.Group();
      burstGrp.position.set(0, 0.75, 0.5);
      burstGrp.visible = false;
      grp.add(burstGrp);
      const burstMat = makeStdMat(spot.ringColor, { emissive: spot.beamColor, emissiveIntensity: 1.3 });
      const burstParticles = [];
      for (let i = 0; i < 16; i++) {
        const pm = new T.Mesh(starGeo, burstMat);
        burstGrp.add(pm);
        const theta = (i / 16) * Math.PI * 2;
        const speed = 1.8 + (i % 3) * 0.75;
        const vy = 1.6 + (i % 4) * 0.65;
        burstParticles.push({ mesh: pm, vx: Math.cos(theta) * speed, vy, vz: Math.sin(theta) * speed });
      }

      // 4. 轻量化 2D 头顶标签（可直接点击释放/收回，0 新增 WebGL 纹理）
      let badgeEl = null;
      if (this.badgeLayerEl) {
        badgeEl = document.createElement('button');
        badgeEl.type = 'button';
        badgeEl.className = `pokeball-badge-chip ball-${spot.ballType}`;
        badgeEl.dataset.pokeballId = spot.id;
        badgeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleRelease(spot.id);
        });
        this.badgeLayerEl.appendChild(badgeEl);
      }

      const prev = saved[spot.id] || {};
      const entry = {
        spot,
        grp,
        ball,
        monAnchor,
        monSculpt,
        beamMesh,
        beamMat,
        waveMesh,
        waveMat,
        burstGrp,
        burstParticles,
        badgeEl,
        released: false, // 默认装在球里，等用户点击弹出！
        releaseProg: 0,
        fxTimer: 0,
        moveBoostTimer: 0,
        hp: typeof prev.hp === 'number' ? Math.max(10, Math.min(100, prev.hp)) : 100,
      };
      this.entries.push(entry);
      this._syncBadgeText(entry);
    }
  }

  _loadState() {
    try {
      return JSON.parse(localStorage.getItem(LEGENDARY_STORAGE_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  _saveState() {
    const out = {};
    for (const e of this.entries) {
      out[e.spot.id] = { hp: e.hp };
    }
    try {
      localStorage.setItem(LEGENDARY_STORAGE_KEY, JSON.stringify(out));
    } catch (_) {}
  }

  _playNotes(notes, type = 'triangle', gainVal = 0.11) {
    if (this.isMuted()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const now = this.audioCtx.currentTime;
      notes.forEach(([freq, dur, delay]) => {
        const osc = this.audioCtx.createOscillator();
        const g = this.audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + delay);
        g.gain.setValueAtTime(0.0001, now + delay);
        g.gain.linearRampToValueAtTime(gainVal, now + delay + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g).connect(this.audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.03);
      });
    } catch (_) {}
  }

  _syncBadgeText(entry) {
    if (!entry.badgeEl) return;
    const { spot, released, hp } = entry;
    const hpTag = hp < 100 ? ` · HP ${hp}%` : '';
    entry.badgeEl.innerHTML = released
      ? `<span>✨ ${spot.pokemonName}已释放${hpTag}</span><small>点击收回</small>`
      : `<span>${spot.ballBadge} · 点击释放${spot.pokemonName}</span>`;
    entry.badgeEl.classList.toggle('released', released);
    entry.badgeEl.classList.toggle('injured', hp < 75);
  }

  getEntry(id) {
    return this.entries.find((e) => e.spot.id === id) || null;
  }

  toggleRelease(id, forceState = null) {
    const entry = this.getEntry(id);
    if (!entry) return false;
    const next = forceState === null ? !entry.released : Boolean(forceState);
    if (next === entry.released) return next;
    entry.released = next;
    entry.fxTimer = 1.15;
    entry.beamMesh.visible = true;
    entry.waveMesh.visible = true;
    entry.burstGrp.visible = true;
    if (next) {
      entry.monAnchor.visible = true;
      this._playNotes([
        [392.0, 0.09, 0.0],
        [587.33, 0.10, 0.07],
        [880.0, 0.14, 0.15],
        [1174.66, 0.28, 0.24],
      ], 'triangle', 0.12);
      this.onToast(entry.spot.releaseLine, 3800);
    } else {
      this._playNotes([
        [880.0, 0.10, 0.0],
        [587.33, 0.12, 0.08],
        [392.0, 0.20, 0.16],
      ], 'sine', 0.10);
      this.onToast(entry.spot.recallLine, 2600);
    }
    this._syncBadgeText(entry);
    this.onStateChange();
    return next;
  }

  performSignatureMove(id) {
    const entry = this.getEntry(id);
    if (!entry) return false;
    if (!entry.released) this.toggleRelease(id, true);
    entry.moveBoostTimer = 2.6;
    entry.fxTimer = 1.25;
    entry.beamMesh.visible = true;
    entry.waveMesh.visible = true;
    entry.burstGrp.visible = true;
    const cost = entry.spot.species === 'hooh' ? 24 : (entry.spot.species === 'mewtwo' ? 22 : 20);
    entry.hp = Math.max(18, entry.hp - cost);
    this._saveState();
    this._playNotes([
      [523.25, 0.10, 0.0],
      [783.99, 0.12, 0.08],
      [1046.5, 0.14, 0.16],
      [1567.98, 0.32, 0.25],
    ], 'sawtooth', 0.07);
    this.onToast(entry.spot.moveLine + (entry.hp <= 60 ? ' · 可去对面医院 1F 找乔伊护士治疗！' : ''), 4200);
    this._syncBadgeText(entry);
    this.onStateChange();
    return true;
  }

  // 医院联动：一键模拟轻伤（方便用户体验宝可梦治疗中心）或全部满血恢复！
  simulateBattleFatigue() {
    const hps = [42, 56, 48];
    this.entries.forEach((e, i) => {
      e.hp = hps[i % hps.length];
      this._syncBadgeText(e);
    });
    this._saveState();
    this.onStateChange();
  }

  healAllPokemon() {
    this.entries.forEach((e) => {
      e.hp = 100;
      this._syncBadgeText(e);
    });
    this._saveState();
    this.onStateChange();
  }

  getPokemonStatusList() {
    return this.entries.map((e) => ({
      id: e.spot.id,
      ballName: e.spot.ballName,
      ballBadge: e.spot.ballBadge,
      pokemonName: e.spot.pokemonName,
      title: e.spot.title,
      released: e.released,
      hp: e.hp,
      accentHex: e.spot.accentHex,
    }));
  }

  // 预留给后续豆包素材到位后的高精度模型热插拔接口
  swapSpeciesModel(id, customModel) {
    const entry = this.getEntry(id);
    if (!entry || !customModel) return false;
    entry.monAnchor.clear();
    entry.monAnchor.add(customModel);
    customModel.traverse((o) => {
      if (o.isMesh) {
        o.userData.pokeballId = id;
        this.pickables.push(o);
      }
    });
    entry.monSculpt = { root: customModel, update() {} };
    return true;
  }

  getNearestBall(walkPos, maxDist = 11.5) {
    let best = null;
    let bestD = maxDist;
    for (const e of this.entries) {
      const d = Math.hypot(walkPos.x - e.spot.x, walkPos.z - e.spot.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best ? { entry: best, dist: bestD } : null;
  }

  update(dt, walkOn, cleanHud = false) {
    this.clock += dt;
    const w = this.canvas ? this.canvas.clientWidth : 0;
    const h = this.canvas ? this.canvas.clientHeight : 0;

    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];

      // 1. 球体待机呼吸微晃 + 开合盖平滑插值
      const wantProg = e.released ? 1 : 0;
      e.releaseProg += (wantProg - e.releaseProg) * Math.min(1, dt * 5.2);
      if (Math.abs(wantProg - e.releaseProg) < 0.004) e.releaseProg = wantProg;

      e.ball.lidPivot.rotation.x = -e.releaseProg * 1.18;
      e.ball.halo.rotation.z = this.clock * (e.released ? 1.8 : 0.75) + i;
      e.ball.btnCoreMat.emissiveIntensity = 0.45 + 0.55 * Math.abs(Math.sin(this.clock * (e.released ? 4.5 : 2.2) + i));

      if (!e.released) {
        const cycle = (this.clock + i * 1.7) % 4.6;
        if (cycle < 1.1) {
          e.ball.ballRoot.rotation.z = Math.sin(cycle * Math.PI * 4) * 0.14 * (1 - cycle / 1.1);
        } else {
          e.ball.ballRoot.rotation.z = 0;
        }
      } else {
        e.ball.ballRoot.rotation.z *= 0.85;
      }

      // 2. 神兽跃出放大与悬停动画
      if (e.releaseProg > 0.02) {
        e.monAnchor.visible = true;
        const sc = 0.06 + 0.94 * (1 - Math.pow(1 - e.releaseProg, 3));
        e.monAnchor.scale.setScalar(sc);
        e.monAnchor.position.set(0, 0.25 + e.releaseProg * 0.48, 0.25 + e.releaseProg * 1.35);
        if (e.moveBoostTimer > 0) e.moveBoostTimer = Math.max(0, e.moveBoostTimer - dt);
        const boost = e.moveBoostTimer > 0 ? Math.min(1, e.moveBoostTimer) : 0;
        if (e.monSculpt && typeof e.monSculpt.update === 'function') {
          e.monSculpt.update(this.clock + i * 1.3, boost);
        }
      } else {
        e.monAnchor.visible = false;
      }

      // 3. 释放光柱、冲击波与星屑爆发粒子
      if (e.fxTimer > 0) {
        e.fxTimer = Math.max(0, e.fxTimer - dt);
        const p = 1 - e.fxTimer / 1.15;
        const fade = Math.sin(Math.min(1, p) * Math.PI);
        e.beamMat.opacity = fade * 0.62;
        e.beamMesh.scale.set(0.75 + p * 0.85, 1, 0.75 + p * 0.85);
        e.waveMat.opacity = Math.max(0, (1 - p) * 0.85);
        e.waveMesh.scale.setScalar(0.8 + p * 4.2);
        e.burstParticles.forEach((bp) => {
          const t2 = p * 1.1;
          bp.mesh.position.set(bp.vx * t2, Math.max(0, bp.vy * t2 - 1.4 * t2 * t2), bp.vz * t2);
          bp.mesh.scale.setScalar(Math.max(0.01, (1 - p) * 1.15));
          bp.mesh.rotation.y += dt * 6;
        });
        if (e.fxTimer <= 0) {
          e.beamMesh.visible = false;
          e.waveMesh.visible = false;
          e.burstGrp.visible = false;
        }
      }

      // 4. 2D 悬浮胶囊投影（在纯净视角自动隐藏；距离适中时显示，方便桌面/手机直接点）
      if (e.badgeEl) {
        if (cleanHud || !w || !h) {
          e.badgeEl.style.display = 'none';
          continue;
        }
        this._worldV.set(e.spot.x, this.getGroundY(e.spot.x, e.spot.z) + (e.released ? 4.35 : 1.95), e.spot.z);
        this._worldV.applyMatrix4(this.campus.matrixWorld);
        const camDist = this.camera.position.distanceTo(this._worldV);
        const maxShowDist = walkOn ? 78 : 260;
        if (camDist > maxShowDist) {
          e.badgeEl.style.display = 'none';
          continue;
        }
        this._projV.copy(this._worldV).project(this.camera);
        if (this._projV.z > 1 || this._projV.z < -1) {
          e.badgeEl.style.display = 'none';
          continue;
        }
        const sx = (this._projV.x * 0.5 + 0.5) * w;
        const sy = (-this._projV.y * 0.5 + 0.5) * h;
        if (sx < 24 || sx > w - 24 || sy < 44 || sy > h - 24) {
          e.badgeEl.style.display = 'none';
          continue;
        }
        e.badgeEl.style.display = 'inline-flex';
        e.badgeEl.style.left = `${sx.toFixed(1)}px`;
        e.badgeEl.style.top = `${sy.toFixed(1)}px`;
      }
    }
  }

  getDebugSnapshot() {
    return {
      spots: this.entries.map((e) => ({
        id: e.spot.id,
        ballType: e.spot.ballType,
        ballName: e.spot.ballName,
        pokemonName: e.spot.pokemonName,
        x: e.spot.x,
        z: e.spot.z,
        released: e.released,
        releaseProg: Number(e.releaseProg.toFixed(3)),
        hp: e.hp,
        monVisible: Boolean(e.monAnchor.visible),
      })),
    };
  }
}
