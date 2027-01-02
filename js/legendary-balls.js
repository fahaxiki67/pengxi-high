// 蓬溪中学 400 米标准田径场 · 五大传说精灵球（大师球 / 高级球×2 / 超级球×2）固定点位与点击释放神兽系统
// 固定位置（均贴合操场 GROUND_Y = 0.55，避开球门、升旗方阵、决斗裁判与施工车队）：
//   1. 北半圆区 (100.0, 31.5)：大师球 (Master Ball) → 点击释放【超梦 Mewtwo】
//   2. 东侧中线 (130.0, 88.0)：高级球 (Ultra Ball)  → 点击释放【急冻鸟 Articuno】
//   3. 南半圆区 (118.0, 141.5)：超级球 (Great Ball) → 点击释放【凤王 Ho-Oh】
//   4. 西南边线 (76.0, 118.0)：超级球 (Great Ball)  → 点击释放【火焰鸟 Moltres】
//   5. 西北边线 (76.0, 58.0)：高级球 (Ultra Ball)   → 点击释放【闪电鸟 Zapdos】
// 严格 0 新增 WebGL 纹理：全部使用顶点色放样雕塑（SculptBatch / loft / loftBone）与共享纯色材质；
// 联动街对面「蓬溪综合医院 · 神奇宝贝治疗中心」：释放/演示招牌技会消耗体力，可送至对面医院 1F 乔伊护士满血复活。
import * as T from 'three';
import {
  loft,
  loftBone,
  SculptBatch,
  makeSoftFootShadow,
} from './childhood-mascots.js?v=45';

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
  {
    id: 'great_moltres',
    ballType: 'great',
    ballName: '超级球',
    ballBadge: '🔵 超级球',
    species: 'moltres',
    pokemonName: '火焰鸟',
    title: '火焰宝可梦 · 关都三圣鸟',
    moveName: '大字爆炎',
    x: 76.0,
    z: 118.0,
    yaw: Math.PI * 0.42, // 操场西南绿茵边线，距西中线裁判 30m，朝东北面向中场
    beamColor: 0xFF5A1F,
    ringColor: 0xFFD447,
    accentHex: '#DC2626',
    desc: '蓝红超级球中跃动着炽热圣炎，释放后【火焰鸟】燃起熊熊烈焰双翼与燃烧长尾腾空盘旋！',
    releaseLine: '🔵 超级球迸发赤金火浪！烈焰羽翼映红跑道——传说圣鸟【火焰鸟】展翼降临！',
    recallLine: '🔵 炽热火光收敛，【火焰鸟】安然返回超级球休养生息。',
    moveLine: '🔥 火焰鸟振翅卷起【大字爆炎】！漫天烈焰火星映照西南操场（消耗 23% 体力）',
  },
  {
    id: 'ultra_zapdos',
    ballType: 'ultra',
    ballName: '高级球',
    ballBadge: '🟡 高级球',
    species: 'zapdos',
    pokemonName: '闪电鸟',
    title: '电击宝可梦 · 关都三圣鸟',
    moveName: '打雷风暴',
    x: 76.0,
    z: 58.0,
    yaw: Math.PI * 0.58, // 操场西北绿茵边线，与西南火焰鸟完美对称，距裁判 30m，朝东南面向中场
    beamColor: 0xFFD428,
    ringColor: 0xFEF08A,
    accentHex: '#CA8A04',
    desc: '黑金高级球中蓄满万钧雷电，释放后【闪电鸟】展开黄黑锯齿尖翼、周身电弧噼啪作响！',
    releaseLine: '🟡 高级球炸裂万道雷光！高压电弧划破北半场——传说圣鸟【闪电鸟】振翅降临！',
    recallLine: '🟡 璀璨雷芒收敛，【闪电鸟】安然回到高级球蓄电休整。',
    moveLine: '⚡ 闪电鸟怒展雷翼轰出【打雷风暴】！金色高压闪电照亮操场上空（消耗 23% 体力）',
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
// 二、超梦 Mewtwo（对照官方 HOME 3D / 可动手办正侧背三视图精雕，零纹理，高约 2.45m）
// ============================================================================
function buildMewtwoSculpt() {
  const root = new T.Group();
  root.name = 'legendary_mewtwo';
  root.add(makeSoftFootShadow(0.78));

  const rig = new T.Group();
  rig.position.y = 0.42; // 凌空悬浮威严感
  root.add(rig);

  const PALE = 0xE7E1EE;
  const PALE_HI = 0xF4F0F9;
  const PALE_SH = 0xC4B8D4;
  const PURP = 0x8F53C4;
  const PURP_DK = 0x622F96;
  const EYE = 0x8E24AA;
  const BROW = 0xB6A6C9;
  const WHITE = 0xFFFFFF;

  const bodyB = new SculptBatch();

  // 1. 纤瘦流线型上半身 + 蜂腰 + 立体胸骨双瓣轮廓
  const torso = loft([
    [0.92, 0.21, 0.17, 0, 0],
    [1.08, 0.17, 0.14, 0, 0.02],
    [1.26, 0.135, 0.12, 0, 0.03],
    [1.48, 0.24, 0.17, 0, 0.04],
    [1.64, 0.25, 0.16, 0, 0.03],
    [1.75, 0.11, 0.10, 0, 0.01],
  ], 22, 0.9);
  bodyB.addGrad(torso, PALE_SH, PALE, 0.92, 1.75);

  // 经典凸起胸甲（类似手办分件的立体胸骨与双侧胸肌轮廓）
  const sternum = new T.SphereGeometry(0.22, 16, 12);
  sternum.scale(1.16, 0.86, 0.68);
  sternum.translate(0, 1.54, 0.11);
  bodyB.addGrad(sternum, PALE, PALE_HI, 1.38, 1.70);
  for (const s of [-1, 1]) {
    const clav = new T.SphereGeometry(0.08, 10, 8);
    clav.scale(1.55, 0.62, 0.72);
    clav.rotateZ(-s * 0.24);
    clav.translate(s * 0.15, 1.66, 0.11);
    bodyB.add(clav, PALE_HI);
  }

  // 标志性紫罗兰色光滑饱满下腹与骨盆（与粗壮紫尾连成一体）
  const belly = new T.SphereGeometry(0.26, 18, 14);
  belly.scale(1.02, 1.12, 0.96);
  belly.translate(0, 0.86, 0.01);
  bodyB.addGrad(belly, PURP_DK, PURP, 0.58, 1.14);

  // 2. 流线猫科头颅 + 双圆钝直立角耳 + 压低威严眉棱 + 狭长紫瞳 + 粗壮弓形后颈导管
  const head = new T.SphereGeometry(0.205, 18, 14);
  head.scale(0.88, 1.04, 1.14);
  head.translate(0, 1.96, 0.05);
  bodyB.addGrad(head, PALE_SH, PALE_HI, 1.76, 2.16);

  // 下颌与微微前突的猫科吻部
  const snout = new T.SphereGeometry(0.105, 12, 10);
  snout.scale(1.02, 0.68, 1.24);
  snout.translate(0, 1.88, 0.22);
  bodyB.add(snout, PALE);

  for (const s of [-1, 1]) {
    // 顶部圆钝微外斜的双角耳（根部平滑衔接颅骨）
    const ear = loftBone([
      [s * 0.11, 2.08, 0.03, 0.068, 0.072],
      [s * 0.145, 2.20, 0.00, 0.050, 0.054],
      [s * 0.165, 2.29, -0.02, 0.034, 0.036],
    ], 10);
    bodyB.addGrad(ear, PALE, PALE_HI, 2.08, 2.30);

    // 压低威严眉骨
    const brow = new T.BoxGeometry(0.105, 0.028, 0.055);
    brow.rotateZ(s * 0.26);
    brow.translate(s * 0.088, 1.995, 0.232);
    bodyB.add(brow, BROW);

    // 锐利超能力狭长双眸（斜挑眼白 + 深紫虹膜 + 亮点）
    const eyeW = new T.SphereGeometry(0.052, 10, 8);
    eyeW.scale(1.32, 0.56, 0.42);
    eyeW.rotateZ(s * 0.25);
    eyeW.translate(s * 0.090, 1.96, 0.236);
    bodyB.add(eyeW, WHITE);
    const pupil = new T.SphereGeometry(0.030, 10, 8);
    pupil.scale(0.86, 0.88, 0.48);
    pupil.translate(s * 0.088, 1.96, 0.254);
    bodyB.add(pupil, EYE);

    // 极具辨识度的强壮倒卵形猫科大腿 + 纤细反曲小腿 + 清晰三球趾脚掌（二前趾一后踵趾）
    const thigh = new T.SphereGeometry(0.175, 16, 12);
    thigh.scale(0.92, 1.48, 1.04);
    thigh.rotateX(-0.18);
    thigh.rotateZ(s * 0.14);
    thigh.translate(s * 0.21, 0.68, 0.05);
    bodyB.addGrad(thigh, PALE_SH, PALE, 0.44, 0.92);

    const shin = loftBone([
      [s * 0.22, 0.48, 0.04, 0.088, 0.092],
      [s * 0.21, 0.30, -0.04, 0.058, 0.062],
      [s * 0.195, 0.12, 0.02, 0.052, 0.056],
      [s * 0.19, 0.05, 0.07, 0.068, 0.052],
    ], 12);
    bodyB.add(shin, PALE);

    // 两根饱满前大圆趾 + 一根后踵圆趾
    for (const tx of [-0.042, 0.042]) {
      const toe = new T.SphereGeometry(0.046, 10, 8);
      toe.scale(0.84, 0.68, 1.75);
      toe.translate(s * 0.19 + tx, 0.04, 0.16);
      bodyB.add(toe, PALE);
    }
    const heel = new T.SphereGeometry(0.042, 8, 6);
    heel.scale(0.85, 0.68, 1.35);
    heel.translate(s * 0.19, 0.05, -0.04);
    bodyB.add(heel, PALE_SH);
  }

  // 标志性粗壮弯曲后颈神经管（从后脑勺饱满弓起平滑接进背脊中央！）
  const tube = loftBone([
    [0, 1.94, -0.13, 0.058, 0.058],
    [0, 1.88, -0.27, 0.054, 0.054],
    [0, 1.72, -0.31, 0.052, 0.052],
    [0, 1.56, -0.21, 0.054, 0.054],
    [0, 1.48, -0.09, 0.060, 0.060],
  ], 12);
  bodyB.addGrad(tube, PALE_SH, PALE, 1.48, 1.96);
  bodyB.mount(rig);

  // 3. 独立动画关节：左臂（蓄势微张三球指）、右臂（前伸施法三球指）与巨型 S 形高卷紫长尾
  const leftArm = new T.Group();
  leftArm.position.set(-0.27, 1.62, 0.04);
  const laB = new SculptBatch();
  laB.add(loftBone([
    [0, 0, 0, 0.068, 0.068],
    [-0.17, -0.18, 0.06, 0.052, 0.052],
    [-0.28, -0.34, 0.22, 0.056, 0.054],
  ], 10), PALE);
  // 标志性三根圆头球指
  const lFingers = [[-0.35, -0.36, 0.29], [-0.28, -0.40, 0.31], [-0.22, -0.34, 0.29]];
  for (const [fx, fy, fz] of lFingers) {
    const fShaft = loftBone([[-0.28, -0.34, 0.22, 0.024, 0.024], [fx, fy, fz, 0.022, 0.022]], 6);
    laB.add(fShaft, PALE);
    const tip = new T.SphereGeometry(0.036, 8, 6);
    tip.translate(fx, fy, fz);
    laB.add(tip, PALE_HI);
  }
  laB.mount(leftArm);
  rig.add(leftArm);

  const rightArm = new T.Group();
  rightArm.position.set(0.27, 1.62, 0.04);
  const raB = new SculptBatch();
  raB.add(loftBone([
    [0, 0, 0, 0.068, 0.068],
    [0.16, -0.05, 0.22, 0.052, 0.052],
    [0.14, 0.02, 0.46, 0.058, 0.056],
  ], 10), PALE);
  const rFingers = [[0.06, 0.06, 0.55], [0.14, 0.08, 0.57], [0.22, 0.03, 0.55]];
  for (const [fx, fy, fz] of rFingers) {
    const fShaft = loftBone([[0.14, 0.02, 0.46, 0.024, 0.024], [fx, fy, fz, 0.022, 0.022]], 6);
    raB.add(fShaft, PALE);
    const tip = new T.SphereGeometry(0.038, 8, 6);
    tip.translate(fx, fy, fz);
    raB.add(tip, PALE_HI);
  }
  raB.mount(rightArm);
  rig.add(rightArm);

  // 右手掌心浮动的超能力紫粉光球 + 交叉双能量光环
  const psyOrbGrp = new T.Group();
  psyOrbGrp.position.set(0.14, 0.06, 0.78);
  const psyMat = makeStdMat(0xE066FF, { emissive: 0xB832FF, emissiveIntensity: 1.4, transparent: true, opacity: 0.90, roughness: 0.12 });
  const psyCore = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), psyMat);
  const psyRing = new T.Mesh(new T.TorusGeometry(0.26, 0.022, 8, 24), makeStdMat(0xF5B8FF, { emissive: 0xD966FF, emissiveIntensity: 1.15 }));
  const psyRing2 = new T.Mesh(new T.TorusGeometry(0.32, 0.015, 8, 24), makeStdMat(0xC084FC, { emissive: 0x9333EA, emissiveIntensity: 1.0 }));
  psyRing2.rotation.x = Math.PI / 2;
  psyOrbGrp.add(psyCore, psyRing, psyRing2);
  rightArm.add(psyOrbGrp);

  // 标志性粗壮大弧度 S 形紫长尾（对照图 10/11 手办背面实拍：基部粗壮浑圆，向后下方垂落再大弧高高卷翘！）
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.76, -0.10);
  const tB = new SculptBatch();
  tB.addGrad(loftBone([
    [0.00, 0.00, 0.00, 0.165, 0.160],
    [0.10, -0.20, -0.34, 0.142, 0.138],
    [0.34, -0.22, -0.74, 0.118, 0.115],
    [0.62, 0.08, -0.96, 0.098, 0.098],
    [0.68, 0.56, -0.84, 0.085, 0.085],
    [0.44, 0.94, -0.62, 0.078, 0.078],
    [0.24, 1.04, -0.46, 0.094, 0.094],
  ], 14), PURP_DK, PURP, -0.25, 1.08);
  tB.mount(tailGrp);
  rig.add(tailGrp);

  return {
    root,
    update(t, boost = 0) {
      rig.position.y = 0.44 + Math.sin(t * 2.1) * 0.14;
      tailGrp.rotation.y = Math.sin(t * 1.9) * 0.20;
      tailGrp.rotation.x = Math.cos(t * 1.5) * 0.07;
      leftArm.rotation.z = Math.sin(t * 1.7) * 0.08;
      rightArm.rotation.x = -0.06 + Math.sin(t * 2.4) * 0.06;
      psyRing.rotation.x = t * (2.6 + boost * 4);
      psyRing.rotation.y = t * (1.8 + boost * 3);
      psyRing2.rotation.y = -t * (2.2 + boost * 3.5);
      const s = 1 + Math.sin(t * 5.2) * 0.12 + boost * 0.65;
      psyOrbGrp.scale.setScalar(s);
    },
  };
}

// ============================================================================
// 三、急冻鸟 Articuno（对照官方 HOME 3D / 四视图精雕，零纹理，翼展 4.8m + 飘逸长缎带尾）
// ============================================================================
function buildArticunoSculpt() {
  const root = new T.Group();
  root.name = 'legendary_articuno';
  root.add(makeSoftFootShadow(1.08));

  const rig = new T.Group();
  rig.position.y = 1.72; // 悬停展翅高度
  root.add(rig);

  const ICE_BLUE = 0x5AB6F5;
  const ICE_MID = 0x3D94E0;
  const ICE_DEEP = 0x1D5EB8;
  const ICE_PALE = 0xC4E8FF;
  const CHEST_W = 0xEEF7FF;
  const BEAK = 0x7A8FA8;
  const LEG = 0x6D829E;
  const EYE_RED = 0xC61A36;

  const bodyB = new SculptBatch();

  // 流线鸟身 + 优雅修长曲颈
  const torso = loftBone([
    [0, 0.02, -0.56, 0.15, 0.14],
    [0, 0.00, -0.16, 0.28, 0.26],
    [0, 0.08, 0.24, 0.31, 0.30],
    [0, 0.30, 0.44, 0.17, 0.17],
    [0, 0.58, 0.48, 0.125, 0.125],
    [0, 0.80, 0.55, 0.155, 0.15],
  ], 18);
  bodyB.addGrad(torso, ICE_DEEP, ICE_BLUE, -0.25, 0.92);

  // 标志性倒水滴菱形立体蓬松雪白绒毛胸甲（主盾+左右柔和绒毛簇）
  const chest = new T.SphereGeometry(0.28, 18, 14);
  chest.scale(0.96, 1.32, 0.64);
  chest.translate(0, 0.14, 0.44);
  bodyB.addGrad(chest, ICE_PALE, CHEST_W, -0.20, 0.48);
  const chestTip = new T.ConeGeometry(0.18, 0.34, 12);
  chestTip.rotateX(Math.PI);
  chestTip.scale(1.15, 1, 0.55);
  chestTip.translate(0, -0.22, 0.38);
  bodyB.add(chestTip, CHEST_W);

  // 标志性三叉菱形皇冠深宝蓝头冠（中羽最高，左右对称外展微后掠）
  const crests = [
    [0, 1.09, 0.50, 0.058, 0.44, 0.10, -0.28, 0],
    [-0.105, 1.02, 0.47, 0.050, 0.34, 0.085, -0.22, 0.38],
    [ 0.105, 1.02, 0.47, 0.050, 0.34, 0.085, -0.22, -0.38],
  ];
  for (const [cx, cy, cz, rx, h, rz, rotX, rotZ] of crests) {
    const c = new T.OctahedronGeometry(rx, 0);
    c.scale(1.0, h / (rx * 2), rz / rx);
    c.rotateX(rotX);
    c.rotateZ(rotZ);
    c.translate(cx, cy, cz);
    bodyB.add(c, ICE_DEEP);
  }

  // 短悍精巧浅灰蓝勾喙 + 猩红锐目 + 细长猛禽双腿三前趾一后趾
  const beak = new T.ConeGeometry(0.054, 0.21, 8);
  beak.rotateX(Math.PI * 0.58);
  beak.translate(0, 0.77, 0.74);
  bodyB.add(beak, BEAK);

  for (const s of [-1, 1]) {
    const eye = new T.SphereGeometry(0.036, 10, 8);
    eye.scale(0.85, 0.85, 1.15);
    eye.translate(s * 0.112, 0.83, 0.635);
    bodyB.add(eye, EYE_RED);
    const hl = new T.SphereGeometry(0.012, 6, 6);
    hl.translate(s * 0.125, 0.84, 0.658);
    bodyB.add(hl, 0xFFFFFF);

    // 猛禽细腿 + 三前趾一后趾爪
    const leg = loftBone([
      [s * 0.14, -0.16, 0.02, 0.038, 0.038],
      [s * 0.16, -0.38, -0.02, 0.026, 0.026],
      [s * 0.15, -0.52, 0.09, 0.028, 0.028],
    ], 8);
    bodyB.add(leg, LEG);
    for (const tz of [-0.045, 0, 0.045]) {
      const toe = new T.ConeGeometry(0.016, 0.12, 6);
      toe.rotateX(Math.PI * 0.62);
      toe.rotateZ(tz * 3.5);
      toe.translate(s * 0.15 + tz, -0.56, 0.15);
      bodyB.add(toe, LEG);
    }
    const backToe = new T.ConeGeometry(0.016, 0.09, 6);
    backToe.rotateX(-Math.PI * 0.65);
    backToe.translate(s * 0.15, -0.55, 0.03);
    bodyB.add(backToe, LEG);
  }
  bodyB.mount(rig);

  // 左右宽大冰晶多层巨翼（前缘深海蓝立体翼骨 + 9 根尖锐修长交错冰晶主飞羽！）
  const buildIceWing = (side) => {
    const wg = new T.Group();
    wg.position.set(side * 0.24, 0.24, 0.08);
    const wb = new SculptBatch();
    // 前缘深海蓝冰晶翼骨脊
    wb.addGrad(loftBone([
      [0, 0, 0, 0.11, 0.075],
      [side * 0.78, 0.28, 0.10, 0.115, 0.065],
      [side * 1.62, 0.44, -0.02, 0.085, 0.048],
      [side * 2.28, 0.30, -0.18, 0.042, 0.030],
    ], 10), ICE_DEEP, ICE_BLUE, -0.1, 0.55);

    // 9 枚层次分明的冰晶尖锐飞羽（菱形尖端，彻底告别笨重方条！）
    for (let i = 0; i < 9; i++) {
      const ratio = i / 8;
      const fLen = 0.78 + Math.sin(ratio * Math.PI * 0.92 + 0.12) * 0.78;
      const fx = side * (0.28 + i * 0.245);
      const fy = 0.14 + Math.sin(ratio * Math.PI) * 0.24;
      const fz = -0.24 - i * 0.055;
      // 菱形冰晶刃羽
      const feather = new T.OctahedronGeometry(0.14, 0);
      feather.scale(1.02, 0.22, fLen / 0.28);
      feather.rotateY(side * (-0.18 - i * 0.048));
      feather.rotateZ(side * (0.14 - i * 0.032));
      feather.translate(fx, fy, fz - fLen * 0.24);
      wb.addGrad(feather, i % 2 === 0 ? ICE_PALE : ICE_BLUE, ICE_MID, fy - 0.1, fy + 0.25);
    }
    wb.mount(wg);
    return wg;
  };
  const leftWing = buildIceWing(-1);
  const rightWing = buildIceWing(1);
  rig.add(leftWing, rightWing);

  // 标志性超长飘逸极光丝带冰蓝尾羽（6 段级联宽丝带，自然下垂后优美回旋飘舞！）
  const tailSegs = [];
  let parentNode = rig;
  for (let i = 0; i < 6; i++) {
    const seg = new T.Group();
    seg.position.set(0, i === 0 ? 0.00 : -0.05, i === 0 ? -0.54 : -0.58);
    const w = 0.30 - i * 0.032;
    const sb = new SculptBatch();
    // 带圆弧厚度的立体绸带节段 + 尾端优雅菱形尖梢
    const strip = i === 5
      ? new T.ConeGeometry(w * 0.56, 0.74, 8)
      : new T.BoxGeometry(w, 0.042, 0.64);
    if (i === 5) {
      strip.scale(1.0, 1.0, 0.24);
      strip.rotateX(-Math.PI / 2);
      strip.translate(0, 0, -0.34);
    } else {
      strip.translate(0, 0, -0.30);
    }
    sb.add(strip, i % 2 === 0 ? ICE_MID : ICE_BLUE);
    // 两侧浅冰蓝高光丝边
    if (i < 5) {
      for (const s of [-1, 1]) {
        const edge = new T.BoxGeometry(0.032, 0.048, 0.64);
        edge.translate(s * (w * 0.48), 0, -0.30);
        sb.add(edge, ICE_PALE);
      }
    }
    sb.mount(seg);
    parentNode.add(seg);
    tailSegs.push(seg);
    parentNode = seg;
  }

  // 环绕飘转的 6 片半透明冰晶棱片
  const crystals = new T.Group();
  rig.add(crystals);
  const cryMat = makeStdMat(0xBCEBFF, { emissive: 0x5CC8FF, emissiveIntensity: 0.78, transparent: true, opacity: 0.80, roughness: 0.14 });
  const cryList = [];
  for (let i = 0; i < 6; i++) {
    const cm = new T.Mesh(new T.OctahedronGeometry(0.11, 0), cryMat);
    crystals.add(cm);
    cryList.push({ mesh: cm, a: (i / 6) * Math.PI * 2, r: 1.22 + (i % 2) * 0.35, yOff: (i % 3 - 1) * 0.32 });
  }

  return {
    root,
    update(t, boost = 0) {
      const flapSpd = 3.1 + boost * 2.4;
      const flap = Math.sin(t * flapSpd) * (0.42 + boost * 0.16);
      rig.position.y = 1.76 + Math.cos(t * flapSpd) * 0.18;
      leftWing.rotation.z = -flap + 0.12;
      rightWing.rotation.z = flap - 0.12;
      // 极光缎带尾自然 S 形优雅回卷飘动
      tailSegs.forEach((seg, idx) => {
        const baseCurve = idx < 2 ? -0.22 : (idx < 4 ? 0.14 : 0.28);
        seg.rotation.x = baseCurve + Math.sin(t * 2.5 - idx * 0.62) * 0.18;
        seg.rotation.y = (idx >= 2 ? 0.14 : 0.04) + Math.cos(t * 1.8 - idx * 0.55) * 0.14;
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
// 四、凤王 Ho-Oh（对照官方 HOME 3D / 拼装模型头部&脚爪尾羽特写精雕，零纹理，翼展 5.4m）
// ============================================================================
function buildHoOhSculpt() {
  const root = new T.Group();
  root.name = 'legendary_hooh';
  root.add(makeSoftFootShadow(1.22));

  const rig = new T.Group();
  rig.position.y = 2.02; // 宏伟凌空圣鸟姿态
  root.add(rig);

  const CRIMSON = 0xE23824;
  const CRIMSON_DK = 0xAE1E16;
  const WHITE = 0xFAF8F3;
  const EMERALD = 0x26B964;
  const EMERALD_DK = 0x168046;
  const GOLD = 0xF8C529;
  const GOLD_BRIGHT = 0xFFE65C;
  const DARK_EYE = 0x18201E;
  const CLAW_DARK = 0x4E5258;
  const UNDER_TAIL = 0x3F6175;

  const bodyB = new SculptBatch();

  // 宏伟朱红躯干与优雅 S 形修长天鹅颈（对照图 01/15/17）
  const torso = loftBone([
    [0, 0.04, -0.66, 0.19, 0.18],
    [0, 0.02, -0.16, 0.35, 0.32],
    [0, 0.12, 0.30, 0.35, 0.33],
    [0, 0.44, 0.56, 0.165, 0.165],
    [0, 0.78, 0.48, 0.13, 0.13],
    [0, 1.04, 0.58, 0.14, 0.14],
    [0, 1.16, 0.68, 0.175, 0.165],
  ], 18);
  bodyB.addGrad(torso, CRIMSON_DK, CRIMSON, -0.25, 1.24);

  // 饱满洁白胸腹羽毛（对照图 02/18）
  const belly = new T.SphereGeometry(0.34, 18, 14);
  belly.scale(0.98, 0.88, 1.32);
  belly.translate(0, -0.09, 0.10);
  bodyB.add(belly, WHITE);

  // 标志性翡翠绿颈环（带底部洁白羽缘细节！）
  const collar = new T.TorusGeometry(0.185, 0.056, 10, 20);
  collar.rotateX(Math.PI / 2 - 0.34);
  collar.translate(0, 0.46, 0.55);
  bodyB.add(collar, EMERALD);
  const collarTrim = new T.TorusGeometry(0.195, 0.024, 8, 18);
  collarTrim.rotateX(Math.PI / 2 - 0.34);
  collarTrim.translate(0, 0.40, 0.57);
  bodyB.add(collarTrim, WHITE);

  // 标志性 5 瓣扇形向上向外怒展的鲜金黄鸡冠状圣羽冠（对照图 17 头部特写！）
  for (let i = 0; i < 5; i++) {
    const cr = new T.ConeGeometry(0.056 - i * 0.005, 0.46 - Math.abs(i - 1.5) * 0.045, 8);
    cr.scale(0.65, 1.0, 1.35);
    cr.rotateX(-0.18 - i * 0.25);
    cr.translate(0, 1.44 - i * 0.045, 0.72 - i * 0.085);
    bodyB.add(cr, i % 2 === 0 ? GOLD_BRIGHT : GOLD);
  }

  // 细长醒目的亮金黄锥形鸟喙 + 深黑眼圈配亮红锐利瞳孔
  const beak = new T.ConeGeometry(0.068, 0.36, 10);
  beak.rotateX(Math.PI * 0.54);
  beak.translate(0, 1.12, 0.96);
  bodyB.addGrad(beak, GOLD, GOLD_BRIGHT, 1.05, 1.20);

  for (const s of [-1, 1]) {
    // 标志性深墨黑眼罩轮廓 + 鲜红双目 + 高光点
    const mask = new T.SphereGeometry(0.058, 10, 8);
    mask.scale(0.72, 0.76, 1.48);
    mask.translate(s * 0.125, 1.18, 0.75);
    bodyB.add(mask, DARK_EYE);
    const eye = new T.SphereGeometry(0.032, 8, 6);
    eye.translate(s * 0.145, 1.19, 0.78);
    bodyB.add(eye, 0xFF3326);
    const hl = new T.SphereGeometry(0.011, 6, 6);
    hl.translate(s * 0.158, 1.20, 0.80);
    bodyB.add(hl, WHITE);

    // 健壮深灰褐猛禽双腿 + 4 趾锋利鸟爪（对照图 18 脚爪特写！）
    const leg = loftBone([
      [s * 0.17, -0.22, -0.02, 0.052, 0.052],
      [s * 0.19, -0.44, -0.06, 0.038, 0.038],
      [s * 0.18, -0.58, 0.08, 0.040, 0.040],
    ], 8);
    bodyB.add(leg, CLAW_DARK);
    for (const tx of [-0.052, 0, 0.052]) {
      const toe = new T.ConeGeometry(0.022, 0.16, 6);
      toe.rotateX(Math.PI * 0.64);
      toe.rotateZ(tx * 2.8);
      toe.translate(s * 0.18 + tx, -0.63, 0.16);
      bodyB.add(toe, CLAW_DARK);
    }
    const backClaw = new T.ConeGeometry(0.020, 0.11, 6);
    backClaw.rotateX(-Math.PI * 0.62);
    backClaw.translate(s * 0.18, -0.61, 0.01);
    bodyB.add(backClaw, CLAW_DARK);
  }

  // 尾羽根部深青灰蓝小尾覆羽（对照图 02/05）
  for (const s of [-1, 1]) {
    const tuft = new T.SphereGeometry(0.11, 10, 8);
    tuft.scale(1.1, 0.65, 1.55);
    tuft.translate(s * 0.11, -0.06, -0.64);
    bodyB.add(tuft, UNDER_TAIL);
  }
  bodyB.mount(rig);

  // 宏伟三色层次圣翼（对照图 01/02/05/06：朱红肩翼 + 洁白弧形中覆羽带 + 10 根分叉舒展翠绿长飞羽！）
  const buildPhoenixWing = (side) => {
    const wg = new T.Group();
    wg.position.set(side * 0.28, 0.28, 0.08);
    const wb = new SculptBatch();
    // 饱满绯红主翼骨
    wb.addGrad(loftBone([
      [0, 0, 0, 0.13, 0.085],
      [side * 0.84, 0.34, 0.10, 0.145, 0.072],
      [side * 1.72, 0.56, -0.02, 0.115, 0.056],
      [side * 2.46, 0.46, -0.20, 0.052, 0.036],
    ], 10), CRIMSON_DK, CRIMSON, 0, 0.62);

    // 10 根清晰分叉阶梯状三色圣羽（每根独立成形：绯红内段 → 洁白中段 → 鲜翠绿尖梢！）
    for (let i = 0; i < 10; i++) {
      const ratio = i / 9;
      const fLen = 0.86 + Math.sin(ratio * Math.PI * 0.90 + 0.15) * 0.82;
      const fx = side * (0.28 + i * 0.245);
      const fy = 0.18 + Math.sin(ratio * Math.PI) * 0.30;
      const fz = -0.24 - i * 0.062;
      const rotY = side * (-0.14 - i * 0.052);
      const rotZ = side * (0.14 - i * 0.028);

      // 1) 朱红主翼内段
      const redSeg = new T.BoxGeometry(0.24, 0.054, fLen * 0.46);
      redSeg.rotateY(rotY);
      redSeg.rotateZ(rotZ);
      redSeg.translate(fx, fy, fz + fLen * 0.22);
      wb.add(redSeg, CRIMSON);

      // 2) 洁白中覆羽过渡段
      const whtSeg = new T.BoxGeometry(0.21, 0.048, fLen * 0.26);
      whtSeg.rotateY(rotY);
      whtSeg.rotateZ(rotZ);
      whtSeg.translate(fx + side * 0.02, fy - 0.01, fz - fLen * 0.12);
      wb.add(whtSeg, WHITE);

      // 3) 标志性鲜翠绿尖锐初级飞羽梢！
      const grnTip = new T.OctahedronGeometry(0.115, 0);
      grnTip.scale(0.95, 0.24, (fLen * 0.44) / 0.23);
      grnTip.rotateY(rotY);
      grnTip.rotateZ(rotZ);
      grnTip.translate(fx + side * 0.045, fy - 0.025, fz - fLen * 0.42);
      wb.addGrad(grnTip, EMERALD_DK, EMERALD, fy - 0.1, fy + 0.12);
    }
    wb.mount(wg);
    return wg;
  };
  const leftWing = buildPhoenixWing(-1);
  const rightWing = buildPhoenixWing(1);
  rig.add(leftWing, rightWing);

  // 耀眼金色华丽扇形尾羽（7 根饱满金黄菱形宽尾羽如烈焰盛开，对照图 02/05/18）
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.02, -0.66);
  const tb = new SculptBatch();
  for (let i = -3; i <= 3; i++) {
    const spread = i * 0.20;
    const len = 1.68 - Math.abs(i) * 0.15;
    const plume = new T.OctahedronGeometry(0.12, 0);
    plume.scale(0.92, 0.22, len / 0.24);
    plume.rotateY(spread);
    plume.rotateX(-0.14 + Math.abs(i) * 0.025);
    plume.translate(Math.sin(spread) * len * 0.50, -0.06, -Math.cos(spread) * len * 0.50);
    tb.addGrad(plume, GOLD, GOLD_BRIGHT, -0.15, 0.12);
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
      new T.OctahedronGeometry(0.088, 0),
      makeStdMat(rainbowHex[i % rainbowHex.length], { emissive: rainbowHex[i % rainbowHex.length], emissiveIntensity: 1.15 })
    );
    sparksGrp.add(sm);
    sparkList.push({ mesh: sm, a: (i / 10) * Math.PI * 2, r: 1.32 + (i % 3) * 0.34, h: (i % 5) * 0.35 });
  }

  return {
    root,
    update(t, boost = 0) {
      const flapSpd = 2.6 + boost * 2.2;
      const flap = Math.sin(t * flapSpd) * (0.46 + boost * 0.15);
      rig.position.y = 2.08 + Math.cos(t * flapSpd) * 0.22;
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
// 四之二、火焰鸟 Moltres（对照官方造型精雕：暖金流线鸟身 + 熊熊烈焰头冠/双翼/长尾，零纹理）
// ============================================================================
function buildMoltresSculpt() {
  const root = new T.Group();
  root.name = 'legendary_moltres';
  root.add(makeSoftFootShadow(1.12));

  const rig = new T.Group();
  rig.position.y = 1.88;
  root.add(rig);

  const GOLD_BODY = 0xF5B942;
  const GOLD_HI = 0xFFE38A;
  const GOLD_SH = 0xD98B24;
  const BEAK = 0xE66424;
  const FLAME_RED = 0xE82E12;
  const FLAME_ORG = 0xFF7B1C;
  const FLAME_YEL = 0xFFF06A;
  const EYE_DK = 0x1A110E;

  const bodyB = new SculptBatch();

  // 1. 优雅修长暖金流线身躯（前胸饱满、后尾收尖）
  const torso = loftBone([
    [0, 0.22, -0.78, 0.14, 0.13],
    [0, 0.34, -0.36, 0.28, 0.25],
    [0, 0.44,  0.12, 0.34, 0.30],
    [0, 0.56,  0.52, 0.26, 0.24],
    [0, 0.86,  0.76, 0.14, 0.15],
    [0, 1.18,  0.88, 0.13, 0.14],
  ], 18);
  bodyB.addGrad(torso, GOLD_SH, GOLD_HI, 0.18, 1.24);

  // 头部与犀利长直尖喙
  const head = new T.SphereGeometry(0.19, 16, 12);
  head.scale(0.92, 0.96, 1.18);
  head.translate(0, 1.28, 0.94);
  bodyB.addGrad(head, GOLD_BODY, GOLD_HI, 1.12, 1.46);

  const beak = new T.ConeGeometry(0.068, 0.48, 10);
  beak.rotateX(Math.PI * 0.54);
  beak.translate(0, 1.25, 1.28);
  bodyB.add(beak, BEAK);

  // 锐利双目（黑框 + 暖红瞳）
  for (const s of [-1, 1]) {
    const eyeBg = new T.SphereGeometry(0.048, 10, 8);
    eyeBg.scale(0.55, 0.9, 1.15);
    eyeBg.translate(s * 0.145, 1.32, 1.03);
    bodyB.add(eyeBg, EYE_DK);
    const pupil = new T.SphereGeometry(0.025, 8, 6);
    pupil.translate(s * 0.158, 1.325, 1.06);
    bodyB.add(pupil, FLAME_YEL);
  }

  // 修长橙红双腿与猛禽四趾爪
  for (const s of [-1, 1]) {
    const leg = loftBone([
      [s * 0.18, 0.22, -0.05, 0.065, 0.07],
      [s * 0.20, -0.10, -0.16, 0.042, 0.044],
      [s * 0.21, -0.44, -0.04, 0.032, 0.034],
    ], 10);
    bodyB.add(leg, BEAK);
    for (const [tx, tz] of [[-0.08, 0.16], [0, 0.20], [0.08, 0.16], [0, -0.13]]) {
      const toe = new T.ConeGeometry(0.022, 0.16, 6);
      toe.rotateX(tz > 0 ? Math.PI * 0.42 : -Math.PI * 0.42);
      toe.translate(s * 0.21 + tx, -0.48, -0.04 + tz * 0.6);
      bodyB.add(toe, BEAK);
    }
  }
  bodyB.mount(rig);

  // 2. 燃烧的火焰头冠（多层自发光炽焰舌向后飘扬）
  const flameRedMat = makeStdMat(FLAME_RED, { emissive: FLAME_RED, emissiveIntensity: 1.35, roughness: 0.2 });
  const flameOrgMat = makeStdMat(FLAME_ORG, { emissive: FLAME_ORG, emissiveIntensity: 1.45, roughness: 0.18 });
  const flameYelMat = makeStdMat(FLAME_YEL, { emissive: FLAME_YEL, emissiveIntensity: 1.6, roughness: 0.15 });

  const crestGrp = new T.Group();
  crestGrp.position.set(0, 1.42, 0.86);
  rig.add(crestGrp);
  const crestSpecs = [
    [0, 0.20, -0.12, 0.13, 0.56, -0.68, 0, flameRedMat],
    [-0.08, 0.16, -0.24, 0.11, 0.48, -0.88, 0.22, flameOrgMat],
    [0.08, 0.16, -0.24, 0.11, 0.48, -0.88, -0.22, flameOrgMat],
    [0, 0.14, -0.04, 0.08, 0.36, -0.52, 0, flameYelMat],
  ];
  for (const [cx, cy, cz, cr, ch, rx, rz, mat] of crestSpecs) {
    const f = new T.Mesh(new T.ConeGeometry(cr, ch, 8), mat);
    f.position.set(cx, cy, cz);
    f.rotation.set(rx, 0, rz);
    crestGrp.add(f);
  }

  // 3. 宏伟燃烧烈焰双翼（每侧 2.55m 翼展，金骨 + 10 簇红橙金三层燃烧翼焰）
  function buildFlameWing(sideSign) {
    const wPivot = new T.Group();
    wPivot.position.set(sideSign * 0.28, 0.58, 0.14);

    // 金色翼骨基部
    const boneB = new SculptBatch();
    const spar = loftBone([
      [0, 0, 0, 0.11, 0.09],
      [sideSign * 0.72, 0.22, 0.08, 0.09, 0.07],
      [sideSign * 1.55, 0.36, -0.04, 0.07, 0.05],
      [sideSign * 2.25, 0.26, -0.22, 0.045, 0.035],
    ], 10);
    boneB.addGrad(spar, GOLD_SH, GOLD_HI, -0.1, 0.5);
    boneB.mount(wPivot);

    // 10 簇分层烈焰飞羽（内金黄、中炽橙、外赤红）
    const flameFeathers = [];
    for (let i = 0; i < 10; i++) {
      const frac = i / 9;
      const fx = sideSign * (0.34 + frac * 2.05);
      const fy = 0.16 + Math.sin(frac * Math.PI) * 0.26;
      const fz = 0.02 - frac * 0.24 - (i % 2) * 0.14;
      const len = 0.68 + Math.sin(frac * Math.PI * 0.85) * 0.58;
      const rad = 0.14 + (1 - Math.abs(frac - 0.5)) * 0.09;

      const fWrap = new T.Group();
      fWrap.position.set(fx, fy, fz);
      fWrap.rotation.set(-0.92 - frac * 0.22, sideSign * (0.14 + frac * 0.18), -sideSign * (0.32 + frac * 0.38));

      const outer = new T.Mesh(new T.ConeGeometry(rad, len * 1.15, 7), i % 3 === 0 ? flameRedMat : flameOrgMat);
      outer.position.y = len * 0.55;
      const inner = new T.Mesh(new T.ConeGeometry(rad * 0.58, len * 0.72, 6), flameYelMat);
      inner.position.y = len * 0.36;
      fWrap.add(outer, inner);
      wPivot.add(fWrap);
      flameFeathers.push({ wrap: fWrap, baseX: fWrap.rotation.x, phase: i * 0.65 });
    }
    return { pivot: wPivot, flameFeathers };
  }

  const leftWing = buildFlameWing(-1);
  const rightWing = buildFlameWing(1);
  rig.add(leftWing.pivot, rightWing.pivot);

  // 4. 熊熊燃烧的飘逸火焰长尾（4 段摆动火羽）
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.24, -0.78);
  rig.add(tailGrp);
  const tailSegs = [];
  let prevTail = tailGrp;
  for (let i = 0; i < 4; i++) {
    const seg = new T.Group();
    seg.position.set(0, i === 0 ? 0 : 0.04, i === 0 ? 0 : -0.44);
    const r = 0.19 - i * 0.025;
    const h = 0.68 - i * 0.06;
    const mOut = new T.Mesh(new T.ConeGeometry(r, h, 8), i % 2 === 0 ? flameRedMat : flameOrgMat);
    mOut.rotation.x = -Math.PI * 0.54;
    mOut.position.z = -h * 0.42;
    const mIn = new T.Mesh(new T.ConeGeometry(r * 0.56, h * 0.68, 6), flameYelMat);
    mIn.rotation.x = -Math.PI * 0.54;
    mIn.position.z = -h * 0.34;
    seg.add(mOut, mIn);
    prevTail.add(seg);
    tailSegs.push(seg);
    prevTail = seg;
  }

  // 5. 周身盘旋升腾的 10 颗炽焰火星
  const sparksGrp = new T.Group();
  rig.add(sparksGrp);
  const emberColors = [FLAME_YEL, FLAME_ORG, FLAME_RED];
  const sparkList = [];
  for (let i = 0; i < 10; i++) {
    const sm = new T.Mesh(
      new T.OctahedronGeometry(0.092, 0),
      makeStdMat(emberColors[i % emberColors.length], { emissive: emberColors[i % emberColors.length], emissiveIntensity: 1.45 })
    );
    sparksGrp.add(sm);
    sparkList.push({ mesh: sm, a: (i / 10) * Math.PI * 2, r: 1.25 + (i % 3) * 0.36, h: (i % 5) * 0.35 });
  }

  return {
    root,
    update(t, boost = 0) {
      const flapSpd = 2.85 + boost * 2.4;
      const flap = Math.sin(t * flapSpd) * (0.45 + boost * 0.16);
      rig.position.y = 1.92 + Math.cos(t * flapSpd) * 0.20;
      leftWing.pivot.rotation.z = -flap + 0.14;
      rightWing.pivot.rotation.z = flap - 0.14;
      crestGrp.scale.setScalar(1 + Math.sin(t * 9.5) * 0.08 + boost * 0.26);
      for (const f of leftWing.flameFeathers) {
        f.wrap.rotation.x = f.baseX + Math.sin(t * 7.5 + f.phase) * (0.09 + boost * 0.1);
      }
      for (const f of rightWing.flameFeathers) {
        f.wrap.rotation.x = f.baseX + Math.sin(t * 7.5 + f.phase + 1.2) * (0.09 + boost * 0.1);
      }
      tailSegs.forEach((seg, idx) => {
        seg.rotation.x = 0.06 + Math.sin(t * 4.2 - idx * 0.65) * (0.14 + boost * 0.08);
        seg.rotation.y = Math.cos(t * 3.1 - idx * 0.55) * 0.16;
      });
      sparkList.forEach((sp, idx) => {
        const ang = sp.a + t * (1.25 + boost * 2.1);
        const y = ((sp.h + t * (0.85 + boost * 0.7)) % 2.1) - 0.75;
        sp.mesh.position.set(Math.cos(ang) * sp.r, y, Math.sin(ang) * sp.r);
        sp.mesh.rotation.y = t * 4 + idx;
      });
    },
  };
}

// ============================================================================
// 四之三、闪电鸟 Zapdos（对照官方造型精雕：尖刺金黄羽体 + 黄黑锯齿闪电双翼 + 周身电弧，零纹理）
// ============================================================================
function buildZapdosSculpt() {
  const root = new T.Group();
  root.name = 'legendary_zapdos';
  root.add(makeSoftFootShadow(1.12));

  const rig = new T.Group();
  rig.position.y = 1.92;
  root.add(rig);

  const ZAP_YEL = 0xFFD428;
  const ZAP_HI = 0xFFF27A;
  const ZAP_SH = 0xE09F10;
  const ZAP_BLK = 0x1E2128;
  const BEAK = 0xD68A38;
  const EYE_BG = 0x14161B;
  const BOLT_W = 0xFFFDE0;

  const bodyB = new SculptBatch();

  // 1. 紧凑矫健的流线金黄鸟身
  const torso = loftBone([
    [0, 0.24, -0.74, 0.16, 0.15],
    [0, 0.36, -0.30, 0.32, 0.28],
    [0, 0.48,  0.18, 0.38, 0.34],
    [0, 0.64,  0.56, 0.28, 0.26],
    [0, 0.90,  0.74, 0.18, 0.18],
  ], 18);
  bodyB.addGrad(torso, ZAP_SH, ZAP_HI, 0.20, 0.98);

  // 标志性胸颈一圈炸开的锯齿状金黄尖刺领羽
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const spike = new T.ConeGeometry(0.085, 0.42, 5);
    spike.rotateX(Math.PI * 0.56);
    spike.rotateZ(ang);
    spike.translate(Math.cos(ang) * 0.30, 0.56 + Math.sin(ang) * 0.24, 0.36);
    bodyB.add(spike, i % 2 === 0 ? ZAP_YEL : ZAP_HI);
  }

  // 2. 锋利头颅 + 5 根怒竖闪电尖冠 + 细长直喙 + 黑色眼圈锐目
  const head = new T.SphereGeometry(0.21, 16, 12);
  head.scale(0.95, 0.94, 1.12);
  head.translate(0, 1.06, 0.80);
  bodyB.addGrad(head, ZAP_YEL, ZAP_HI, 0.88, 1.24);

  const crestSpecs = [
    [0, 1.26, 0.72, 0.09, 0.58, -0.62, 0],
    [-0.12, 1.22, 0.68, 0.08, 0.50, -0.78, 0.36],
    [ 0.12, 1.22, 0.68, 0.08, 0.50, -0.78, -0.36],
    [-0.16, 1.10, 0.62, 0.075, 0.44, -1.05, 0.55],
    [ 0.16, 1.10, 0.62, 0.075, 0.44, -1.05, -0.55],
  ];
  for (const [cx, cy, cz, cr, ch, rx, rz] of crestSpecs) {
    const c = new T.ConeGeometry(cr, ch, 5);
    c.rotateX(rx);
    c.rotateZ(rz);
    c.translate(cx, cy, cz);
    bodyB.add(c, ZAP_YEL);
  }

  const beak = new T.ConeGeometry(0.062, 0.56, 10);
  beak.rotateX(Math.PI * 0.52);
  beak.translate(0, 1.03, 1.18);
  bodyB.add(beak, BEAK);

  for (const s of [-1, 1]) {
    const eyeMask = new T.SphereGeometry(0.066, 10, 8);
    eyeMask.scale(0.55, 0.72, 1.35);
    eyeMask.translate(s * 0.165, 1.10, 0.89);
    bodyB.add(eyeMask, EYE_BG);
    const eyeWhite = new T.SphereGeometry(0.036, 8, 6);
    eyeWhite.scale(0.6, 0.75, 1.1);
    eyeWhite.translate(s * 0.18, 1.105, 0.92);
    bodyB.add(eyeWhite, 0xFFFFFF);
    const pupil = new T.SphereGeometry(0.018, 8, 6);
    pupil.translate(s * 0.192, 1.105, 0.94);
    bodyB.add(pupil, EYE_BG);
  }

  // 3. 猛禽长腿与四趾利爪
  for (const s of [-1, 1]) {
    const leg = loftBone([
      [s * 0.20, 0.22, -0.02, 0.07, 0.075],
      [s * 0.22, -0.12, -0.12, 0.044, 0.046],
      [s * 0.23, -0.44,  0.02, 0.034, 0.036],
    ], 10);
    bodyB.add(leg, BEAK);
    for (const [tx, tz] of [[-0.09, 0.17], [0, 0.21], [0.09, 0.17], [0, -0.13]]) {
      const toe = new T.ConeGeometry(0.024, 0.17, 6);
      toe.rotateX(tz > 0 ? Math.PI * 0.42 : -Math.PI * 0.42);
      toe.translate(s * 0.23 + tx, -0.48, 0.02 + tz * 0.6);
      bodyB.add(toe, BEAK);
    }
  }
  bodyB.mount(rig);

  // 4. 极具辨识度的黄黑双层锯齿闪电双翼（每侧翼展 2.65m）
  function buildZapWing(sideSign) {
    const wPivot = new T.Group();
    wPivot.position.set(sideSign * 0.30, 0.56, 0.14);

    const wBatch = new SculptBatch();
    // 翼骨主脊
    const spar = loftBone([
      [0, 0, 0, 0.12, 0.10],
      [sideSign * 0.78, 0.24, 0.06, 0.10, 0.08],
      [sideSign * 1.68, 0.42, -0.06, 0.08, 0.06],
      [sideSign * 2.48, 0.22, -0.24, 0.05, 0.04],
    ], 10);
    wBatch.addGrad(spar, ZAP_SH, ZAP_HI, -0.1, 0.5);

    // 上层 7 根锐利锯齿金黄主飞羽 + 下层 6 根交错炭黑副飞羽
    for (let i = 0; i < 7; i++) {
      const frac = i / 6;
      const fx = sideSign * (0.42 + frac * 2.12);
      const fy = 0.20 + Math.sin(frac * Math.PI * 0.85) * 0.26;
      const fz = -0.02 - frac * 0.22;
      const len = 0.92 + Math.sin(frac * Math.PI * 0.9) * 0.66;
      const rad = 0.15 + (1 - Math.abs(frac - 0.5)) * 0.08;

      const yelFeather = new T.ConeGeometry(rad, len, 4);
      yelFeather.scale(1.15, 1.0, 0.36);
      yelFeather.rotateX(-1.12 - frac * 0.18);
      yelFeather.rotateZ(-sideSign * (0.42 + frac * 0.46));
      yelFeather.translate(fx, fy - 0.08, fz - len * 0.28);
      wBatch.addGrad(yelFeather, ZAP_YEL, ZAP_HI, fy - 0.6, fy + 0.5);

      if (i < 6) {
        const blkFeather = new T.ConeGeometry(rad * 0.92, len * 0.92, 4);
        blkFeather.scale(1.08, 1.0, 0.32);
        blkFeather.rotateX(-1.24 - frac * 0.16);
        blkFeather.rotateZ(-sideSign * (0.34 + frac * 0.44));
        blkFeather.translate(fx - sideSign * 0.08, fy - 0.16, fz - len * 0.34 - 0.10);
        wBatch.add(blkFeather, ZAP_BLK);
      }
    }
    wBatch.mount(wPivot);
    return wPivot;
  }

  const leftWing = buildZapWing(-1);
  const rightWing = buildZapWing(1);
  rig.add(leftWing, rightWing);

  // 5. 尖刺放射状黄黑尾羽
  const tailGrp = new T.Group();
  tailGrp.position.set(0, 0.26, -0.74);
  rig.add(tailGrp);
  const tailB = new SculptBatch();
  const tailSpecs = [
    [0, 0.08, -0.52, 0.13, 1.15, -1.42, 0, ZAP_YEL],
    [-0.22, 0.04, -0.46, 0.11, 0.98, -1.36, 0.34, ZAP_YEL],
    [ 0.22, 0.04, -0.46, 0.11, 0.98, -1.36, -0.34, ZAP_YEL],
    [-0.12, -0.04, -0.44, 0.10, 0.92, -1.52, 0.18, ZAP_BLK],
    [ 0.12, -0.04, -0.44, 0.10, 0.92, -1.52, -0.18, ZAP_BLK],
  ];
  for (const [tx, ty, tz, tr, th, rx, rz, col] of tailSpecs) {
    const tf = new T.ConeGeometry(tr, th, 4);
    tf.scale(1.1, 1.0, 0.35);
    tf.rotateX(rx);
    tf.rotateZ(rz);
    tf.translate(tx, ty, tz);
    tailB.add(tf, col);
  }
  tailB.mount(tailGrp);

  // 6. 周身跃动的 10 道金白闪电电弧折条（自发光高频闪烁）
  const arcsGrp = new T.Group();
  rig.add(arcsGrp);
  const arcYelMat = makeStdMat(ZAP_YEL, { emissive: ZAP_YEL, emissiveIntensity: 1.7, roughness: 0.15 });
  const arcWhtMat = makeStdMat(BOLT_W, { emissive: 0xFFE866, emissiveIntensity: 1.9, roughness: 0.12 });
  const arcList = [];
  for (let i = 0; i < 10; i++) {
    const seg = new T.Mesh(new T.BoxGeometry(0.045, 0.42 + (i % 3) * 0.14, 0.045), i % 3 === 0 ? arcWhtMat : arcYelMat);
    arcsGrp.add(seg);
    arcList.push({ mesh: seg, a: (i / 10) * Math.PI * 2, r: 1.32 + (i % 3) * 0.34, yOff: ((i % 5) - 2) * 0.28 });
  }

  return {
    root,
    update(t, boost = 0) {
      const flapSpd = 3.2 + boost * 2.6;
      const flap = Math.sin(t * flapSpd) * (0.44 + boost * 0.16);
      rig.position.y = 1.94 + Math.cos(t * flapSpd) * 0.18;
      leftWing.rotation.z = -flap + 0.15;
      rightWing.rotation.z = flap - 0.15;
      tailGrp.rotation.x = -0.05 + Math.sin(t * 3.6) * 0.12;
      const tick = Math.floor(t * (14 + boost * 14));
      arcList.forEach((ar, idx) => {
        const ang = ar.a + t * (1.8 + boost * 2.4);
        const jitter = Math.sin(tick * 3.7 + idx * 5.3) * 0.22;
        ar.mesh.position.set(Math.cos(ang) * (ar.r + jitter), ar.yOff + Math.cos(t * 6 + idx) * 0.22, Math.sin(ang) * (ar.r + jitter));
        ar.mesh.rotation.set(tick * 0.9 + idx, ang, Math.sin(tick + idx) * 1.2);
        ar.mesh.scale.setScalar(0.85 + boost * 0.75 + (idx % 2) * 0.25);
      });
    },
  };
}

// ============================================================================
// 四之续、供体育场跨次元决斗场复用的传说五神兽雕塑构建接口（0 新增纹理）
// ============================================================================
export function buildLegendarySculpt(species) {
  const built = species === 'mewtwo'
    ? buildMewtwoSculpt()
    : species === 'articuno'
      ? buildArticunoSculpt()
      : species === 'moltres'
        ? buildMoltresSculpt()
        : species === 'zapdos'
          ? buildZapdosSculpt()
          : buildHoOhSculpt();
  return {
    root: built.root,
    update(t, stateOrBoost = 0) {
      const boost = typeof stateOrBoost === 'number'
        ? stateOrBoost
        : (stateOrBoost === 'attack' || stateOrBoost === 'charge' ? 0.96 : stateOrBoost === 'hit' ? 0.45 : 0.12);
      built.update(t, boost);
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
      else if (spot.species === 'moltres') monSculpt = buildMoltresSculpt();
      else if (spot.species === 'zapdos') monSculpt = buildZapdosSculpt();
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
    const cost = entry.spot.species === 'hooh' ? 24 : (entry.spot.species === 'moltres' || entry.spot.species === 'zapdos' ? 23 : (entry.spot.species === 'mewtwo' ? 22 : 20));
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
    const hps = [42, 56, 48, 52, 46];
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
