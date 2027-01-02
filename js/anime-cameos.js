// 蓬溪中学 · 时光影集 v34 热门动漫主角校园彩蛋模块（21 位四级台地主干道巡游 + 樱木花道室外篮球场实战 + 越前龙马田径场南红区网球实战）
// 严格 0 新增 WebGL 纹理：全部复用 childhood-mascots.js 的 vertexColors 共享材质与 loft/loftZ/loftBone 雕塑合批工艺
// 造型比例、服装与标志道具对照豆包「热门动漫主角素材收集」设定图制作（皮卡丘已由 childhood-mascots.js 实现，此处补齐其余 15 位主角）
// 统一面向 +Z、脚底精准落于 y=0，受「童年奇遇」开关统一控制。
import * as T from 'three';
import {
  mascotMat,
  loft,
  loftZ,
  loftBone,
  SculptBatch,
  makeSoftFootShadow,
} from './childhood-mascots.js?v=44';

const glowMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.25,
  metalness: 0.1,
  emissive: 0x3A5878,
  emissiveIntensity: 0.55,
});

const SKIN = 0xFAD3B2;
const SKIN_TAN = 0xF0BA92;
const INK = 0x1A181F;
const WHITE = 0xFAF8F3;

// ============================================================================
// 通用精雕人形骨架工厂（脚底严落 y=0，面向 +Z，仅 6 个合批 Mesh 零纹理）
// ============================================================================
function buildAnimeHumanoid(id, cfg, builders = {}) {
  const root = new T.Group();
  root.name = `anime_${id}`;
  const height = cfg.height || 1.54;
  const scaleY = height / 1.50;
  const scaleX = (cfg.widthScale || 1.0) * scaleY;

  root.add(makeSoftFootShadow(0.32 * scaleX));

  const rig = new T.Group();
  rig.scale.set(scaleX, scaleY, scaleX);
  root.add(rig);

  // 髋部基准高度 y = 0.66（腿长 0.66，脚底精确 y = 0.000）
  const torsoPivot = new T.Group();
  torsoPivot.position.set(0, 0.66, 0);
  rig.add(torsoPivot);

  const headPivot = new T.Group();
  headPivot.position.set(0, cfg.headY || 0.56, 0);
  torsoPivot.add(headPivot);

  // 1) 躯干与特色服饰（披风/羽织/木箱/球衣号码等）
  const bt = new SculptBatch();
  const topCol = cfg.top || 0xD9382E;
  const topSh = cfg.topSh || topCol;
  const skinCol = cfg.skin || SKIN;
  const wMul = cfg.torsoW || 1.0;

  if (builders.torso) {
    builders.torso(bt, cfg, torsoPivot);
  } else {
    bt.addGrad(
      loft([
        [-0.03, 0.145 * wMul, 0.105],
        [ 0.04, 0.142 * wMul, 0.104],
        [ 0.18, 0.132 * wMul, 0.098],
        [ 0.36, 0.156 * wMul, 0.108],
        [ 0.48, 0.162 * wMul, 0.100],
        [ 0.53, 0.096,        0.074],
      ], 20, 0.84),
      topSh, topCol, -0.03, 0.53
    );
    // 脖子
    bt.add(loft([[0.50, 0.056, 0.054], [0.60, 0.052, 0.050]], 14), skinCol);
  }
  if (builders.torsoExtra) builders.torsoExtra(bt, cfg, torsoPivot);
  bt.mount(torsoPivot);

  // 可动披风/长下摆（若有）
  let capePivot = null;
  if (builders.cape) {
    capePivot = new T.Group();
    capePivot.position.set(0, 0.49, -0.095);
    torsoPivot.add(capePivot);
    const bc = new SculptBatch();
    builders.cape(bc, cfg);
    bc.mount(capePivot);
  }

  // 2) 头部与高度辨识度发型/头饰/面容
  const bh = new SculptBatch();
  const headScale = cfg.headScale || 1.0;
  if (builders.head) {
    builders.head(bh, cfg, headPivot);
  } else {
    // 标准动漫圆润脸型
    bh.add(
      loft([
        [0.00, 0.052 * headScale, 0.056 * headScale, 0, 0.015],
        [0.04, 0.108 * headScale, 0.108 * headScale, 0, 0.012],
        [0.10, 0.134 * headScale, 0.132 * headScale, 0, 0.006],
        [0.17, 0.140 * headScale, 0.138 * headScale, 0, 0.000],
        [0.24, 0.130 * headScale, 0.128 * headScale, 0, -0.004],
        [0.29, 0.082 * headScale, 0.082 * headScale, 0, -0.006],
        [0.31, 0.025 * headScale, 0.025 * headScale, 0, -0.006],
      ], 24, 0.92),
      skinCol
    );
    // 双耳
    for (const s of [-1, 1]) {
      bh.oval(skinCol, s * 0.136 * headScale, 0.135 * headScale, -0.005, 0.024 * headScale, 0.036 * headScale, 0.020 * headScale, 0, 0, 0, 10);
    }
    // 动漫大眼与清晰眉毛微笑嘴
    const eyeCol = cfg.eyeColor || INK;
    const ey = 0.145 * headScale;
    const ez = 0.126 * headScale;
    for (const s of [-1, 1]) {
      bh.oval(WHITE, s * 0.052 * headScale, ey, ez, 0.028 * headScale, 0.026 * headScale, 0.012, 0, s * 0.24, 0, 12);
      bh.oval(eyeCol, s * 0.052 * headScale, ey, ez + 0.006, 0.019 * headScale, 0.021 * headScale, 0.010, 0, s * 0.24, 0, 12);
      bh.oval(WHITE, s * 0.046 * headScale, ey + 0.008 * headScale, ez + 0.012, 0.007 * headScale, 0.007 * headScale, 0.005, 0, s * 0.24, 0, 8);
      // 眉毛
      bh.tube(cfg.browColor || cfg.hair || INK, [
        [s * 0.024 * headScale, ey + 0.034 * headScale, ez + 0.006],
        [s * 0.052 * headScale, ey + 0.042 * headScale, ez + 0.003],
        [s * 0.080 * headScale, ey + 0.034 * headScale, ez - 0.006],
      ], 0.0055 * headScale, 5, 6);
    }
    // 微笑嘴
    bh.tube(0x8C3D35, [
      [-0.026 * headScale, 0.072 * headScale, 0.128 * headScale],
      [ 0.000,             0.064 * headScale, 0.133 * headScale],
      [ 0.026 * headScale, 0.072 * headScale, 0.128 * headScale],
    ], 0.0048 * headScale, 5, 8);
    if (builders.hair) builders.hair(bh, cfg, headScale);
  }
  bh.mount(headPivot);

  // 3) 双臂（左臂 +X，右臂 -X；支持短袖/长袖/无袖/手套/护腕/决斗盘）
  const buildArm = (s) => {
    const piv = new T.Group();
    piv.position.set(s * (0.185 * wMul), 0.455, 0);
    torsoPivot.add(piv);
    const ba = new SculptBatch();
    const slType = cfg.sleeveType || 'short';
    const slCol = cfg.sleeveColor !== undefined ? cfg.sleeveColor : topCol;
    const armColUp = slType === 'none' ? skinCol : slCol;
    const armColLo = slType === 'long' ? slCol : skinCol;
    const gloveCol = cfg.gloveColor || null;
    const wristCol = cfg.wristColor || null;

    // 上臂
    ba.add(
      loft([
        [-0.22, 0.046, 0.048],
        [-0.12, 0.054, 0.056],
        [ 0.00, 0.056, 0.056],
        [ 0.04, 0.040, 0.040],
      ], 12, 0.90),
      armColUp
    );
    // 前臂
    ba.add(
      loft([
        [-0.44, 0.036, 0.038],
        [-0.32, 0.042, 0.044],
        [-0.20, 0.046, 0.048],
      ], 12, 0.90),
      armColLo
    );
    if (wristCol) {
      ba.add(loft([[-0.43, 0.044, 0.045], [-0.36, 0.045, 0.046]], 12, 0.90), wristCol);
    }
    if (cfg.cuffTrim && slType === 'long') {
      ba.add(loft([[-0.44, 0.045, 0.046], [-0.40, 0.046, 0.047]], 12, 0.90), cfg.cuffTrim);
    }
    // 手掌
    const handCol = (s < 0 && cfg.rightHandColor) ? cfg.rightHandColor : (gloveCol || skinCol);
    if (gloveCol && cfg.longGlove) {
      ba.add(loft([[-0.44, 0.044, 0.045], [-0.33, 0.048, 0.049]], 12, 0.90), gloveCol);
    }
    ba.oval(handCol, 0, -0.475, 0.008, 0.042, 0.052, 0.042, 0, 0, 0, 10);

    if (builders.armExtra) builders.armExtra(ba, s, cfg);
    ba.mount(piv);
    return piv;
  };
  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // 4) 双腿与鞋袜（piv 在 y = 0.66，所以鞋底精确在 -0.66，使整人脚底严谨落于 y = 0！）
  const buildLeg = (s) => {
    const piv = new T.Group();
    piv.position.set(s * 0.088, 0.66, 0);
    rig.add(piv);
    const bl = new SculptBatch();
    const pantsCol = cfg.pants || 0x2B4878;
    const isShort = Boolean(cfg.shorts);
    const widePants = Boolean(cfg.widePants);
    const pw = widePants ? 1.35 : 1.0;

    if (isShort) {
      const sBot = cfg.shortsBottom || -0.32;
      bl.add(
        loft([
          [sBot,  0.074 * pw, 0.076 * pw],
          [-0.14, 0.078 * pw, 0.080 * pw],
          [ 0.03, 0.080 * pw, 0.080 * pw],
        ], 14, 0.86),
        pantsCol
      );
      if (cfg.shortsTrim) {
        bl.add(loft([[sBot - 0.025, 0.079 * pw, 0.081 * pw], [sBot + 0.015, 0.079 * pw, 0.081 * pw]], 14, 0.86), cfg.shortsTrim);
      }
      // 露出的小腿
      bl.add(
        loft([
          [-0.59, 0.045, 0.047],
          [-0.45, 0.052, 0.055],
          [sBot + 0.02, 0.058, 0.060],
        ], 14, 0.90),
        skinCol
      );
    } else {
      const pBot = cfg.bootTop || -0.58;
      bl.add(
        loft([
          [pBot,  0.060 * pw, 0.064 * pw],
          [-0.36, 0.068 * pw, 0.072 * pw],
          [-0.16, 0.076 * pw, 0.078 * pw],
          [ 0.03, 0.080 * pw, 0.080 * pw],
        ], 14, 0.86),
        pantsCol
      );
    }

    // 袜子或绑腿或高筒靴筒
    if (cfg.sockColor) {
      bl.add(loft([[-0.59, 0.049, 0.051], [cfg.sockTop || -0.47, 0.052, 0.054]], 12, 0.90), cfg.sockColor);
    }
    if (cfg.bootTop) {
      bl.add(loft([[-0.60, 0.056, 0.059], [cfg.bootTop + 0.02, 0.062, 0.065]], 14, 0.88), cfg.shoeColor || 0x22242A);
      if (cfg.bootTrim) {
        bl.add(loft([[cfg.bootTop - 0.01, 0.066, 0.069], [cfg.bootTop + 0.025, 0.066, 0.069]], 14, 0.88), cfg.bootTrim);
      }
    }

    // 鞋子 / 草鞋 / 赤脚（精确底部 -0.660）
    if (cfg.barefoot) {
      bl.add(
        loft([
          [-0.660, 0.050, 0.092, 0, 0.026],
          [-0.632, 0.052, 0.096, 0, 0.026],
          [-0.596, 0.046, 0.062, 0, 0.004],
        ], 14, 0.82),
        skinCol
      );
    } else if (cfg.sandal) {
      // 草鞋/拖鞋：鞋底 + 脚面 + 夹脚人字带
      bl.add(loft([[-0.660, 0.056, 0.104, 0, 0.026], [-0.640, 0.058, 0.106, 0, 0.026]], 14, 0.78), cfg.soleColor || 0xC89C56);
      bl.add(loft([[-0.640, 0.048, 0.088, 0, 0.024], [-0.605, 0.046, 0.058, 0, 0.004]], 14, 0.82), skinCol);
      bl.tube(INK, [[-0.044, -0.628, 0.022], [0, -0.616, 0.078], [0.044, -0.628, 0.022]], 0.009, 6, 8);
    } else {
      const shoeCol = cfg.shoeColor || 0x262830;
      const soleCol = cfg.soleColor || WHITE;
      bl.add(loft([[-0.660, 0.058, 0.108, 0, 0.030], [-0.636, 0.061, 0.112, 0, 0.030]], 16, 0.74), soleCol);
      bl.add(loft([[-0.638, 0.059, 0.108, 0, 0.030], [-0.606, 0.056, 0.092, 0, 0.018], [-0.580, 0.052, 0.062, 0, 0.002]], 16, 0.78), shoeCol);
      if (cfg.shoeAccent) {
        bl.oval(cfg.shoeAccent, 0, -0.620, 0.105, 0.042, 0.014, 0.026, 0, 0, 0, 10);
      }
    }

    if (builders.legExtra) builders.legExtra(bl, s, cfg);
    bl.mount(piv);
    return piv;
  };
  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  return {
    root,
    parts: { rig, torsoPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg, capePivot },
    update(t, mode = 'walk', phase = 0) {
      if (mode === 'run') {
        const sw = Math.sin(t * 9.6 + phase);
        leftLeg.rotation.x = sw * 0.72;
        rightLeg.rotation.x = -sw * 0.72;
        leftArm.rotation.x = -sw * 0.78;
        rightArm.rotation.x = sw * 0.78;
        leftArm.rotation.z = 0.14;
        rightArm.rotation.z = -0.14;
        torsoPivot.rotation.x = 0.16;
        rig.position.y = Math.abs(Math.cos(t * 9.6 + phase)) * 0.045;
        headPivot.rotation.x = -0.10;
        headPivot.rotation.y = Math.sin(t * 2.4 + phase) * 0.06;
        if (capePivot) capePivot.rotation.x = 0.36 + Math.sin(t * 8 + phase) * 0.10;
      } else if (mode === 'walk') {
        const spd = cfg.walkFreq || 6.4;
        const sw = Math.sin(t * spd + phase);
        leftLeg.rotation.x = sw * 0.50;
        rightLeg.rotation.x = -sw * 0.50;
        leftArm.rotation.x = -sw * 0.44;
        rightArm.rotation.x = sw * 0.44;
        leftArm.rotation.z = 0.08;
        rightArm.rotation.z = -0.08;
        torsoPivot.rotation.x = 0.04;
        torsoPivot.rotation.y = sw * 0.06;
        rig.position.y = Math.abs(Math.cos(t * spd + phase)) * 0.028;
        headPivot.rotation.x = 0;
        headPivot.rotation.y = Math.sin(t * 1.3 + phase) * 0.08;
        if (capePivot) capePivot.rotation.x = 0.14 + Math.abs(sw) * 0.10;
      } else {
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = Math.sin(t * 1.8 + phase) * 0.06;
        rightArm.rotation.x = -Math.sin(t * 1.8 + phase) * 0.06;
        leftArm.rotation.z = 0.10;
        rightArm.rotation.z = -0.10;
        torsoPivot.rotation.set(0, 0, 0);
        rig.position.y = Math.max(0, Math.sin(t * 2.0 + phase) * 0.008);
        headPivot.rotation.y = Math.sin(t * 0.9 + phase) * 0.12;
        if (capePivot) capePivot.rotation.x = 0.05 + Math.sin(t * 2.0 + phase) * 0.03;
      }
    },
  };
}

// 辅助：通用贴合短发帽
function addHairCap(bh, col, s = 1.0) {
  bh.add(
    loft([
      [0.09 * s, 0.132 * s, 0.126 * s, 0, -0.022 * s],
      [0.16 * s, 0.150 * s, 0.146 * s, 0, -0.015 * s],
      [0.24 * s, 0.146 * s, 0.144 * s, 0, -0.008 * s],
      [0.30 * s, 0.112 * s, 0.110 * s, 0, -0.006 * s],
      [0.33 * s, 0.048 * s, 0.048 * s, 0, -0.006 * s],
    ], 22, 0.90),
    col
  );
}

// ============================================================================
// 一、15 位热门动漫主角 3D 雕塑工厂（皮卡丘已由 childhood-mascots.js 实现）
// ============================================================================

// 01. 蒙奇·D·路飞（海贼王）
export function buildLuffySculpt() {
  return buildAnimeHumanoid('luffy', {
    height: 1.56,
    hair: 0x19181E,
    skin: SKIN,
    top: 0xD62A2A,
    topSh: 0xB41E1E,
    sleeveType: 'short',
    shorts: true,
    pants: 0x2F66B4,
    shortsBottom: -0.34,
    shortsTrim: 0xF7F5EE,
    sandal: true,
    soleColor: 0xD8AE62,
  }, {
    torso(bt) {
      // 裸露健康肤色胸腹 + 胸口标志性大 X 疤痕
      bt.add(
        loft([
          [-0.03, 0.140, 0.100],
          [ 0.14, 0.132, 0.096],
          [ 0.36, 0.152, 0.104],
          [ 0.48, 0.156, 0.096],
          [ 0.53, 0.090, 0.070],
        ], 18, 0.86),
        SKIN
      );
      bt.add(loft([[0.50, 0.056, 0.054], [0.60, 0.052, 0.050]], 14), SKIN);
      // 胸口 X 疤痕
      bt.tube(0xB86A58, [[-0.048, 0.39, 0.106], [0.048, 0.27, 0.104]], 0.011, 6, 8);
      bt.tube(0xB86A58, [[ 0.048, 0.39, 0.106], [-0.048, 0.27, 0.104]], 0.011, 6, 8);
      // 敞开的红色长袖/七分袖海贼开衫（左右前襟 + 完整后背 + 黄纽扣）
      bt.add(
        loft([
          [-0.02, 0.158, 0.096, 0, -0.024],
          [ 0.20, 0.152, 0.092, 0, -0.022],
          [ 0.46, 0.168, 0.096, 0, -0.018],
          [ 0.52, 0.115, 0.078, 0, -0.014],
        ], 18, 0.84),
        0xD62A2A
      );
      for (const s of [-1, 1]) {
        bt.oval(0xD62A2A, s * 0.108, 0.26, 0.068, 0.058, 0.23, 0.044, 0, 0, 0, 12);
      }
      for (const by of [0.38, 0.28, 0.18]) {
        bt.oval(0xF5C838, 0.074, by, 0.108, 0.013, 0.013, 0.008, 0, 0, 0, 8);
      }
      // 明黄色宽腰带 + 左侧飘垂布带
      bt.add(loft([[-0.03, 0.160, 0.118], [0.065, 0.158, 0.116]], 18, 0.84), 0xF5C42E);
      bt.add(loft([[-0.22, 0.045, 0.026, -0.135, 0.062], [0.02, 0.052, 0.030, -0.130, 0.060]], 12, 0.78), 0xE8B222);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x19181E, s);
      // 额前与四周黑色蓬松短发尖
      for (let i = 0; i < 8; i++) {
        const a = -0.9 + (i / 7) * 1.8;
        bh.cone(0x19181E, Math.sin(a) * 0.125, 0.21, Math.cos(a) * 0.120, 0.028, 0.095, 0.45 * Math.cos(a), 0, -0.45 * Math.sin(a), 6);
      }
      // 左眼下方标志性缝合小刀疤
      bh.tube(0x8C3D35, [[-0.076, 0.112, 0.128], [-0.044, 0.106, 0.135]], 0.0038, 5, 6);
      // 标志金黄大草帽（宽檐+饱满帽顶+醒目鲜红帽带！）
      bh.add(
        loft([
          [0.245, 0.305, 0.305, 0, -0.012],
          [0.268, 0.305, 0.305, 0, -0.012],
          [0.278, 0.168, 0.168, 0, -0.012],
          [0.350, 0.158, 0.158, 0, -0.012],
          [0.415, 0.115, 0.115, 0, -0.012],
          [0.438, 0.045, 0.045, 0, -0.012],
        ], 26, 0.96),
        0xF2CA4E
      );
      // 鲜红帽带
      bh.add(loft([[0.275, 0.174, 0.174, 0, -0.012], [0.320, 0.170, 0.170, 0, -0.012]], 24, 0.96), 0xD62424);
    },
  });
}

// 02. 漩涡鸣人（火影忍者 · 少年经典橙蓝装）
export function buildNarutoSculpt() {
  return buildAnimeHumanoid('naruto', {
    height: 1.50,
    hair: 0xF7D038,
    eyeColor: 0x2682D8,
    top: 0xF27C24,
    topSh: 0xD66216,
    sleeveType: 'long',
    pants: 0xF27C24,
    shoeColor: 0x233856,
    soleColor: 0x1A263A,
  }, {
    torsoExtra(bt) {
      // 肩胸深蓝拼接区
      bt.add(loft([[0.36, 0.162, 0.114], [0.49, 0.168, 0.106], [0.53, 0.104, 0.080]], 18, 0.84), 0x243F63);
      // 标志纯白厚毛立领
      bt.add(loft([[0.48, 0.125, 0.106], [0.56, 0.128, 0.108], [0.59, 0.102, 0.088]], 18, 0.88), WHITE);
      // 正中银灰拉链与腰底深蓝边
      bt.oval(0xD2D6DE, 0, 0.24, 0.110, 0.014, 0.24, 0.010, 0, 0, 0, 8);
      bt.add(loft([[-0.03, 0.154, 0.114], [0.025, 0.154, 0.114]], 18, 0.84), 0x243F63);
      // 背后漩涡一族红白圆纹
      bt.oval(WHITE, 0, 0.30, -0.108, 0.068, 0.068, 0.012, 0, 0, 0, 14);
      bt.oval(0xD63028, 0, 0.30, -0.114, 0.046, 0.046, 0.010, 0, 0, 0, 12);
    },
    legExtra(bl, s) {
      // 右大腿白色绷带与黑色忍具包
      if (s < 0) {
        bl.add(loft([[-0.28, 0.082, 0.084], [-0.14, 0.084, 0.086]], 14, 0.88), WHITE);
        bl.oval(0x222630, -0.092, -0.21, 0.00, 0.028, 0.068, 0.044, 0, 0, 0, 10);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0xF7D038, s);
      // 标志炸刺金发（12 簇向外放射尖刺）
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = 0.135;
        const h = (i % 2 === 0) ? 0.135 : 0.105;
        bh.cone(0xF7D038, Math.sin(a) * r, 0.275, Math.cos(a) * r - 0.01, 0.042, h, Math.cos(a) * 0.65, 0, -Math.sin(a) * 0.65, 6);
      }
      // 顶心冲天金刺
      bh.cone(0xFBE05A, 0, 0.36, -0.01, 0.048, 0.13, -0.12, 0, 0, 6);
      // 木叶护额（深蓝布带 + 正前银金属牌）
      bh.add(loft([[0.190, 0.149, 0.147, 0, -0.004], [0.242, 0.149, 0.147, 0, -0.004]], 24, 0.92), 0x24426B);
      bh.oval(0xD4DCE6, 0, 0.216, 0.146, 0.072, 0.025, 0.014, 0, 0, 0, 12);
      // 双颊各 3 道标志小胡须
      for (const sd of [-1, 1]) {
        for (const dy of [-0.018, 0, 0.018]) {
          bh.tube(0x8C5838, [
            [sd * 0.068, 0.105 + dy, 0.126],
            [sd * 0.108, 0.102 + dy, 0.108],
          ], 0.0036, 4, 5);
        }
      }
    },
  });
}

// 03. 江户川柯南（名侦探柯南）
export function buildConanSculpt() {
  return buildAnimeHumanoid('conan', {
    height: 1.18,
    headScale: 1.14,
    hair: 0x3A271C,
    eyeColor: 0x28569C,
    top: 0x2352A8,
    topSh: 0x1A3E82,
    sleeveType: 'long',
    shorts: true,
    pants: 0x6E7886,
    shortsBottom: -0.30,
    sockColor: WHITE,
    sockTop: -0.49,
    shoeColor: 0xD82E2E,
    shoeAccent: WHITE,
    soleColor: WHITE,
    walkFreq: 7.4,
  }, {
    torsoExtra(bt) {
      // 白衬衫 V 领
      bt.oval(WHITE, 0, 0.45, 0.105, 0.062, 0.095, 0.026, 0, 0, 0, 12);
      // 标志大红变声蝴蝶结领结！
      for (const s of [-1, 1]) {
        bt.oval(0xE22424, s * 0.056, 0.48, 0.126, 0.058, 0.036, 0.022, 0, 0, s * 0.24, 12);
      }
      bt.oval(0xB81818, 0, 0.48, 0.136, 0.020, 0.022, 0.018, 0, 0, 0, 10);
      // 西装双排白纽扣
      for (const by of [0.24, 0.12]) {
        for (const s of [-1, 1]) bt.oval(WHITE, s * 0.036, by, 0.112, 0.012, 0.012, 0.008, 0, 0, 0, 8);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x3A271C, s);
      // 尖锐斜刘海 + 标志脑后翘起双呆毛！
      bh.cone(0x3A271C, -0.05, 0.21 * s, 0.125 * s, 0.036, 0.105, 0.52, 0, 0.25, 6);
      bh.cone(0x3A271C,  0.04, 0.22 * s, 0.126 * s, 0.034, 0.095, 0.52, 0, -0.22, 6);
      bh.cone(0x3A271C,  0.02, 0.34 * s, -0.14 * s, 0.036, 0.145, -0.82, 0, -0.18, 6);
      bh.cone(0x3A271C, -0.03, 0.31 * s, -0.15 * s, 0.030, 0.115, -0.95, 0,  0.24, 6);
      // 标志大圆无度数侦探眼镜！
      for (const sd of [-1, 1]) {
        const g = new T.TorusGeometry(0.048 * s, 0.0055, 6, 18);
        bh.add(g, INK, sd * 0.056 * s, 0.145 * s, 0.140 * s, 0, sd * 0.20, 0);
      }
      bh.tube(INK, [[-0.012 * s, 0.148 * s, 0.146 * s], [0.012 * s, 0.148 * s, 0.146 * s]], 0.005, 5, 4);
    },
  });
}

// 04. 樱木花道（灌篮高手 · 湘北 10 号，北区篮球场专属！）
export function buildSakuragiSculpt() {
  const guy = buildAnimeHumanoid('sakuragi', {
    height: 1.78,
    widthScale: 0.98,
    torsoW: 1.08,
    hair: 0xD92424,
    browColor: 0x221614,
    skin: SKIN_TAN,
    top: 0xCE2024,
    topSh: 0xA8161A,
    sleeveType: 'none',
    shorts: true,
    pants: 0xCE2024,
    shortsBottom: -0.34,
    shortsTrim: WHITE,
    sockColor: WHITE,
    sockTop: -0.50,
    shoeColor: 0x1D1E24,
    shoeAccent: 0xD62626,
    soleColor: WHITE,
  }, {
    torsoExtra(bt) {
      // 湘北球衣领口与袖口经典白黑滚边
      bt.add(loft([[0.48, 0.120, 0.098], [0.52, 0.106, 0.088]], 18, 0.88), WHITE);
      for (const s of [-1, 1]) {
        bt.oval(WHITE, s * 0.158, 0.415, 0, 0.018, 0.092, 0.086, 0, 0, 0, 12);
      }
      // 球衣胸前 & 背后标志「10」号（纯几何高对比黑白浮雕，0 纹理近远清晰！）
      const addNum10 = (zSide, zOff) => {
        const z = zSide * zOff;
        // 胸前/背后「SHOHOKU」黑条纹示意
        if (zSide > 0) {
          bt.oval(0x16161A, 0, 0.345, z, 0.096, 0.022, 0.008, 0, 0, 0, 10);
          bt.oval(WHITE,    0, 0.345, z - 0.002 * zSide, 0.102, 0.027, 0.006, 0, 0, 0, 10);
        }
        // 数字 "1"（左）
        bt.oval(WHITE,    -0.036 * zSide, 0.21, z - 0.002 * zSide, 0.018, 0.072, 0.007, 0, 0, 0, 8);
        bt.oval(0x16161A, -0.036 * zSide, 0.21, z + 0.002 * zSide, 0.012, 0.064, 0.007, 0, 0, 0, 8);
        // 数字 "0"（右，白框+黑环+红芯）
        const t0 = new T.TorusGeometry(0.044, 0.015, 6, 14).scale(0.76, 1.38, 0.45);
        bt.add(t0, WHITE, 0.032 * zSide, 0.21, z - 0.001 * zSide);
        const t1 = new T.TorusGeometry(0.044, 0.010, 6, 14).scale(0.76, 1.38, 0.50);
        bt.add(t1, 0x16161A, 0.032 * zSide, 0.21, z + 0.003 * zSide);
      };
      addNum10( 1, 0.112);
      addNum10(-1, 0.110);
      // 球裤腰间白黑滚边
      bt.add(loft([[-0.03, 0.158, 0.116], [0.015, 0.158, 0.116]], 18, 0.84), WHITE);
    },
    hair(bh, cfg, s) {
      // 樱木花道经典火红飞机头/短卷红发（前额高耸蓬松卷簇 + 两侧利落短红发！）
      addHairCap(bh, 0xD92424, s);
      // 前额高耸醒目大红飞机头蓬松卷簇
      bh.oval(0xE82A2A,  0.00, 0.305 * s, 0.065 * s, 0.145 * s, 0.072 * s, 0.125 * s, -0.18, 0, 0, 14);
      bh.oval(0xD92424, -0.06, 0.320 * s, 0.095 * s, 0.088 * s, 0.054 * s, 0.092 * s, -0.22, 0, 0.22, 12);
      bh.oval(0xEC3232,  0.06, 0.325 * s, 0.092 * s, 0.084 * s, 0.052 * s, 0.088 * s, -0.22, 0, -0.20, 12);
      // 垂在额前的一缕标志卷红刘海
      bh.cone(0xC81C1C, -0.02, 0.225 * s, 0.148 * s, 0.024, 0.078, 0.72, 0, 0.18, 6);
    },
  });

  // 樱木专属实战篮球动作驱动（运球突破 / 急停起跳投篮 / 篮下抢板欢呼）
  guy.poseBasketball = (t, state, jumpY = 0) => {
    const { rig, torsoPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg } = guy.parts;
    if (state === 'dribble') {
      const sw = Math.sin(t * 9.0);
      const bounce = Math.abs(Math.sin(t * 6.6));
      rig.position.y = Math.abs(Math.cos(t * 9.0)) * 0.035;
      torsoPivot.rotation.set(0.24, -0.16, 0);
      headPivot.rotation.set(-0.18, 0.14, 0);
      leftLeg.rotation.x = sw * 0.62;
      rightLeg.rotation.x = -sw * 0.62;
      // 右手规律拍球、左手侧护球
      rightArm.rotation.set(-0.92 + bounce * 0.38, 0, -0.22);
      leftArm.rotation.set(-0.55, 0, 0.56);
    } else if (state === 'shoot') {
      // 经典干拔跳投动作：双脚微屈腾空，双臂高举过头顶押腕出手！
      rig.position.y = jumpY;
      torsoPivot.rotation.set(-0.08, 0, 0);
      headPivot.rotation.set(-0.22, 0, 0);
      leftLeg.rotation.x = 0.22;
      rightLeg.rotation.x = -0.18;
      rightArm.rotation.set(-2.68, 0, -0.16);
      leftArm.rotation.set(-2.45, 0, 0.22);
    } else {
      // 抢板/冲刺跑位
      const sw = Math.sin(t * 10.2);
      rig.position.y = jumpY + Math.abs(Math.cos(t * 10.2)) * 0.04;
      torsoPivot.rotation.set(0.16, 0, 0);
      headPivot.rotation.set(-0.12, 0, 0);
      leftLeg.rotation.x = sw * 0.70;
      rightLeg.rotation.x = -sw * 0.70;
      leftArm.rotation.x = -sw * 0.68;
      rightArm.rotation.x = sw * 0.68;
      leftArm.rotation.z = 0.16;
      rightArm.rotation.z = -0.16;
    }
  };
  return guy;
}

// 05. 孙悟空（龙珠）
export function buildGokuSculpt() {
  return buildAnimeHumanoid('goku', {
    height: 1.66,
    torsoW: 1.06,
    hair: 0x16171C,
    skin: SKIN_TAN,
    top: 0xF06818,
    topSh: 0xD2520E,
    sleeveType: 'short',
    sleeveColor: 0x1E3F8A,
    wristColor: 0x1E3F8A,
    widePants: true,
    pants: 0xF06818,
    bootTop: -0.44,
    shoeColor: 0x1E3F8A,
    bootTrim: 0xD82C26,
    soleColor: 0xE6B838,
  }, {
    torsoExtra(bt) {
      // 深蓝内衫圆领 + 左胸白色「悟」圆徽
      bt.add(loft([[0.42, 0.132, 0.106], [0.52, 0.108, 0.088]], 16, 0.88), 0x1E3F8A);
      bt.oval(WHITE, 0.072, 0.34, 0.112, 0.036, 0.036, 0.008, 0, 0, 0, 12);
      bt.oval(INK,   0.072, 0.34, 0.118, 0.020, 0.020, 0.006, 0, 0, 0, 10);
      // 背后大圆徽
      bt.oval(WHITE, 0, 0.32, -0.110, 0.068, 0.068, 0.010, 0, 0, 0, 14);
      bt.oval(INK,   0, 0.32, -0.116, 0.038, 0.038, 0.008, 0, 0, 0, 10);
      // 深蓝武道腰带与左侧飘带
      bt.add(loft([[-0.03, 0.162, 0.120], [0.055, 0.160, 0.118]], 18, 0.84), 0x1E3F8A);
      bt.add(loft([[-0.22, 0.030, 0.020, -0.11, 0.09], [0.02, 0.034, 0.022, -0.09, 0.09]], 10), 0x1E3F8A);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x16171C, s);
      // 孙悟空经典标志性不对称超大黑炸发！
      const spikes = [
        // 右侧 3 大簇斜甩刺
        [ 0.17, 0.31, -0.01, 0.055, 0.22, -0.10, 0, -1.05],
        [ 0.18, 0.22, -0.02, 0.050, 0.19, -0.06, 0, -1.32],
        [ 0.14, 0.14, -0.04, 0.042, 0.15, -0.10, 0, -1.52],
        // 左侧 4 大簇高挑外甩刺
        [-0.16, 0.34,  0.00, 0.056, 0.24, -0.08, 0,  0.96],
        [-0.18, 0.24, -0.01, 0.052, 0.21, -0.06, 0,  1.26],
        [-0.15, 0.15, -0.03, 0.044, 0.16, -0.08, 0,  1.48],
        // 头顶冲天簇 + 额前 3 缕刘海
        [ 0.03, 0.39, -0.02, 0.052, 0.20, -0.14, 0, -0.22],
        [-0.06, 0.38, -0.03, 0.048, 0.18, -0.18, 0,  0.34],
        [ 0.00, 0.21,  0.13, 0.024, 0.085, 0.65, 0,  0.08],
        [-0.05, 0.22,  0.12, 0.022, 0.080, 0.58, 0,  0.28],
      ];
      for (const [x, y, z, r, h, rx, ry, rz] of spikes) {
        bh.cone(0x16171C, x * s, y * s, z * s, r * s, h * s, rx, ry, rz, 6);
      }
    },
  });
}

// 06. 犬夜叉（犬夜叉）
export function buildInuyashaSculpt() {
  return buildAnimeHumanoid('inuyasha', {
    height: 1.60,
    hair: 0xECEFF6,
    eyeColor: 0xD49B26,
    top: 0xCE2428,
    topSh: 0xA81A1E,
    sleeveType: 'long',
    cuffTrim: 0x1A1B20,
    widePants: true,
    pants: 0xCE2428,
    barefoot: true,
  }, {
    torsoExtra(bt) {
      // 火鼠裘交领白边 + 白色系腰带
      bt.tube(WHITE, [[-0.07, 0.51, 0.095], [0.02, 0.34, 0.114], [0.07, 0.51, 0.095]], 0.015, 6, 10);
      bt.add(loft([[0.01, 0.160, 0.118], [0.055, 0.158, 0.116]], 18, 0.86), WHITE);
      // 宽大火鼠裘下摆
      bt.add(loft([[-0.16, 0.215, 0.148], [0.02, 0.165, 0.120]], 18, 0.84), 0xCE2428);
      // 颈间标志性深紫言灵念珠串！
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        bt.oval(0x4E3268, Math.sin(a) * 0.092, 0.505, Math.cos(a) * 0.088, 0.020, 0.020, 0.020, 0, 0, 0, 8);
      }
      // 左侧腰佩铁碎牙银鞘长刀
      bt.tube(0x8E94A2, [[-0.17, 0.08, 0.16], [-0.19, -0.02, -0.18], [-0.21, -0.14, -0.58]], 0.024, 8, 10);
      bt.oval(0xF2D478, -0.168, 0.09, 0.18, 0.036, 0.036, 0.014, 0, 0, 0, 8);
    },
    cape(bc) {
      // 飘逸银白长发披肩垂至腰下！
      bc.add(
        loft([
          [-0.58, 0.165, 0.038, 0, -0.035],
          [-0.32, 0.195, 0.052, 0, -0.024],
          [-0.04, 0.175, 0.058, 0, -0.012],
          [ 0.16, 0.142, 0.056, 0,  0.005],
        ], 18, 0.86),
        0xECEFF6
      );
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0xECEFF6, s);
      // 两侧垂颊银白长鬓发
      for (const sd of [-1, 1]) {
        bh.oval(0xECEFF6, sd * 0.132 * s, 0.06 * s, 0.045 * s, 0.036 * s, 0.145 * s, 0.044 * s, 0, 0, sd * -0.08, 10);
        // 标志性头顶雪白尖三角犬耳（内耳浅粉！）
        bh.cone(WHITE, sd * 0.098 * s, 0.345 * s, 0.012 * s, 0.048 * s, 0.118 * s, 0.06, 0, sd * -0.22, 8);
        bh.cone(0xF0A8B0, sd * 0.098 * s, 0.340 * s, 0.032 * s, 0.026 * s, 0.072 * s, 0.06, 0, sd * -0.22, 6);
      }
      // 银白前刘海
      bh.cone(0xECEFF6, -0.035, 0.21 * s, 0.13 * s, 0.028, 0.09, 0.45, 0, 0.15, 6);
      bh.cone(0xECEFF6,  0.040, 0.21 * s, 0.13 * s, 0.026, 0.085, 0.45, 0, -0.18, 6);
    },
  });
}

// 07. 灶门炭治郎（鬼灭之刃 · 黑绿市松格羽织 + 背木箱 + 日轮刀）
export function buildTanjiroSculpt() {
  const CHECK_G = 0x26A876;
  const CHECK_K = 0x16191D;
  return buildAnimeHumanoid('tanjiro', {
    height: 1.54,
    hair: 0x3A161A,
    eyeColor: 0x7A242E,
    top: 0x1C1E24,
    topSh: 0x14161A,
    sleeveType: 'long',
    sleeveColor: CHECK_G,
    pants: 0x1C1E24,
    sockColor: WHITE,
    sockTop: -0.38,
    sandal: true,
    soleColor: 0xC8A464,
  }, {
    torsoExtra(bt) {
      // 白腰带 + 金纽扣鬼杀队立领
      bt.add(loft([[0.00, 0.156, 0.114], [0.055, 0.156, 0.114]], 18, 0.86), WHITE);
      bt.add(loft([[0.48, 0.092, 0.082], [0.55, 0.088, 0.078]], 16, 0.88), 0x1C1E24);
      // 标志黑绿方格市松纹羽织（左右前片，立体方块交错着色，辨识度极高！）
      for (const s of [-1, 1]) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 2; c++) {
            const isG = (r + c + (s > 0 ? 1 : 0)) % 2 === 0;
            const g = new T.BoxGeometry(0.058, 0.108, 0.028);
            bt.add(g, isG ? CHECK_G : CHECK_K, s * (0.072 + c * 0.056), 0.41 - r * 0.106, 0.104 - c * 0.018);
          }
        }
      }
      // 背后祢豆子棕色木箱（炭治郎灵魂标志！木板+黑铁包角+肩背带）
      bt.add(new T.BoxGeometry(0.28, 0.56, 0.22), 0x7A4B2A, 0, 0.30, -0.225);
      // 木箱横铁箍与黑包边
      for (const by of [0.06, 0.30, 0.54]) {
        bt.add(new T.BoxGeometry(0.295, 0.032, 0.235), 0x24262B, 0, by, -0.225);
      }
      // 棕红背带过双肩
      for (const s of [-1, 1]) {
        bt.tube(0x523424, [[s * 0.11, 0.52, -0.12], [s * 0.12, 0.50, 0.08], [s * 0.12, 0.12, 0.11]], 0.015, 6, 8);
      }
      // 左腰佩黑鞘日轮刀
      bt.tube(0x181A20, [[-0.17, 0.06, 0.14], [-0.20, -0.04, -0.22], [-0.22, -0.16, -0.58]], 0.020, 8, 8);
    },
    armExtra(ba, s) {
      // 羽织宽袖上也叠加黑绿方格块，侧面看一眼即认！
      for (let r = 0; r < 3; r++) {
        const isG = (r + (s > 0 ? 1 : 0)) % 2 === 0;
        ba.add(new T.BoxGeometry(0.116, 0.095, 0.116), isG ? CHECK_K : CHECK_G, 0, -0.08 - r * 0.095, 0);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x3A161A, s);
      // 酒红微卷向外张开的碎发尖
      for (let i = 0; i < 9; i++) {
        const a = -1.6 + (i / 8) * 3.2;
        bh.cone(i % 2 ? 0x5E1C24 : 0x2A1014, Math.sin(a) * 0.135, 0.24, Math.cos(a) * 0.125 - 0.01, 0.036, 0.11, Math.cos(a) * 0.48, 0, -Math.sin(a) * 0.48, 6);
      }
      // 额头左侧暗红斑纹
      bh.oval(0xA42C36, -0.056 * s, 0.210 * s, 0.128 * s, 0.032, 0.022, 0.010, 0, -0.22, 0.15, 8);
      // 双耳招牌白底红日花札耳饰！
      for (const sd of [-1, 1]) {
        bh.add(new T.BoxGeometry(0.010, 0.068, 0.034), WHITE, sd * 0.145 * s, 0.082 * s, 0.004);
        bh.oval(0xD82A2A, sd * 0.150 * s, 0.094 * s, 0.004, 0.006, 0.012, 0.012, 0, 0, 0, 8);
      }
    },
  });
}

// 08. 哆啦A梦（哆啦A梦 · 圆滚滚蓝白猫型机器人专属雕塑，0 新增纹理）
export function buildDoraemonSculpt() {
  const root = new T.Group();
  root.name = 'anime_doraemon';
  const BLUE = 0x1690DC;
  const BLUE_SH = 0x0E74B8;
  const RED = 0xE22A2A;
  const GOLD = 0xF7CE32;

  root.add(makeSoftFootShadow(0.36));
  const rig = new T.Group();
  rig.scale.setScalar(1.26 / 1.15); // 真实约 1.26m 高度
  root.add(rig);

  // 躯干+圆大头（坐落于腿上方）
  const body = new T.Group();
  rig.add(body);
  const bb = new SculptBatch();

  // 圆滚滚蓝肚皮身体（y = 0.14 .. 0.62）
  bb.addGrad(
    loft([
      [0.12, 0.175, 0.168],
      [0.24, 0.232, 0.222],
      [0.38, 0.240, 0.228],
      [0.52, 0.218, 0.208],
      [0.61, 0.185, 0.178],
    ], 26, 0.94),
    BLUE_SH, BLUE, 0.12, 0.61
  );
  // 雪白圆肚皮 + 四次元半圆百宝袋（加黑弧边线）
  bb.oval(WHITE, 0, 0.365, 0.175, 0.180, 0.195, 0.082, 0, 0, 0, 20);
  bb.oval(WHITE, 0, 0.310, 0.238, 0.132, 0.095, 0.032, 0, 0, 0, 16);
  bb.tube(INK, [[-0.128, 0.352, 0.242], [0, 0.352, 0.258], [0.128, 0.352, 0.242]], 0.006, 6, 10);
  bb.tube(INK, [[-0.125, 0.348, 0.240], [-0.08, 0.245, 0.246], [0, 0.222, 0.248], [0.08, 0.245, 0.246], [0.125, 0.348, 0.240]], 0.006, 6, 14);

  // 鲜红项圈 + 金色圆铃铛！
  bb.add(loft([[0.585, 0.198, 0.190], [0.635, 0.198, 0.190]], 24, 0.94), RED);
  bb.oval(GOLD, 0, 0.580, 0.208, 0.046, 0.046, 0.044, 0, 0, 0, 14);
  bb.tube(INK, [[-0.042, 0.582, 0.242], [0.042, 0.582, 0.242]], 0.005, 5, 6);
  bb.oval(INK, 0, 0.562, 0.248, 0.011, 0.011, 0.008, 0, 0, 0, 8);

  // 背后标志小红圆尾
  bb.oval(RED, 0, 0.23, -0.240, 0.040, 0.040, 0.040, 0, 0, 0, 12);
  bb.mount(body);

  // 标志超大天蓝圆头（y = 0.62 .. 1.15）
  const headPivot = new T.Group();
  headPivot.position.set(0, 0.62, 0);
  body.add(headPivot);
  {
    const bh = new SculptBatch();
    bh.addGrad(new T.SphereGeometry(0.275, 26, 20).scale(1.04, 0.98, 1.00), BLUE_SH, BLUE, -0.26, 0.26, 0, 0.26, 0);
    // 雪白大脸面罩（外露圆润）
    bh.oval(WHITE, 0, 0.225, 0.105, 0.238, 0.212, 0.195, 0, 0, 0, 24);
    // 一对紧紧挨着的竖椭圆大白眼 + 黑瞳 + 白高光
    for (const s of [-1, 1]) {
      bh.oval(INK,   s * 0.052, 0.345, 0.258, 0.056, 0.072, 0.022, -0.14, s * 0.14, 0, 16);
      bh.oval(WHITE, s * 0.052, 0.345, 0.263, 0.050, 0.066, 0.022, -0.14, s * 0.14, 0, 16);
      bh.oval(INK,   s * 0.036, 0.345, 0.281, 0.018, 0.026, 0.012, -0.14, s * 0.10, 0, 12);
      bh.oval(WHITE, s * 0.032, 0.354, 0.290, 0.007, 0.009, 0.006, -0.14, s * 0.10, 0, 8);
    }
    // 鲜红圆鼻头 + 鼻下竖线 + 灿烂弧形大笑红嘴！
    bh.oval(RED, 0, 0.278, 0.296, 0.042, 0.040, 0.038, 0, 0, 0, 14);
    bh.oval(WHITE, -0.012, 0.290, 0.326, 0.012, 0.010, 0.008, 0, 0, 0, 8);
    bh.tube(INK, [[0, 0.244, 0.300], [0, 0.148, 0.288]], 0.0065, 6, 8);
    // 微笑大嘴弧线
    bh.tube(INK, [[-0.145, 0.195, 0.250], [-0.075, 0.148, 0.284], [0, 0.136, 0.290], [0.075, 0.148, 0.284], [0.145, 0.195, 0.250]], 0.007, 6, 14);
    // 开心张嘴红舌内腔
    bh.oval(0xD83834, 0, 0.145, 0.274, 0.095, 0.044, 0.022, 0, 0, 0, 14);
    // 左右各 3 根标志黑胡须！
    for (const s of [-1, 1]) {
      bh.tube(INK, [[s * 0.078, 0.248, 0.276], [s * 0.215, 0.272, 0.210]], 0.0055, 5, 6);
      bh.tube(INK, [[s * 0.082, 0.222, 0.280], [s * 0.225, 0.224, 0.212]], 0.0055, 5, 6);
      bh.tube(INK, [[s * 0.078, 0.196, 0.274], [s * 0.215, 0.175, 0.206]], 0.0055, 5, 6);
    }
    bh.mount(headPivot);
  }

  // 短粗蓝手臂 + 雪白大圆球手
  const makeArm = (s) => {
    const piv = new T.Group();
    piv.position.set(s * 0.215, 0.525, 0);
    body.add(piv);
    const ba = new SculptBatch();
    ba.tube(BLUE, [[0, 0, 0], [s * 0.10, -0.09, 0.02], [s * 0.16, -0.17, 0.04]], 0.056, 12, 8);
    ba.oval(WHITE, s * 0.185, -0.205, 0.050, 0.068, 0.068, 0.068, 0, 0, 0, 14);
    ba.mount(piv);
    return piv;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // 短蓝腿 + 标志扁圆雪白大脚丫（脚底严落 y = 0）
  const makeLeg = (s) => {
    const piv = new T.Group();
    piv.position.set(s * 0.108, 0.16, 0);
    rig.add(piv);
    const bl = new SculptBatch();
    bl.add(loft([[-0.10, 0.072, 0.075], [0.02, 0.082, 0.082]], 14, 0.90), BLUE);
    bl.add(
      loft([
        [-0.160, 0.095, 0.132, 0, 0.026],
        [-0.125, 0.102, 0.140, 0, 0.028],
        [-0.085, 0.086, 0.118, 0, 0.018],
      ], 18, 0.86),
      WHITE
    );
    bl.mount(piv);
    return piv;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  return {
    root,
    parts: { rig, body, headPivot, leftArm, rightArm, leftLeg, rightLeg },
    update(t, mode = 'walk', phase = 0) {
      if (mode === 'walk') {
        const sw = Math.sin(t * 6.0 + phase);
        leftLeg.rotation.x = sw * 0.42;
        rightLeg.rotation.x = -sw * 0.42;
        leftArm.rotation.x = -sw * 0.45;
        rightArm.rotation.x = sw * 0.45;
        body.rotation.z = sw * 0.06;
        rig.position.y = Math.abs(Math.cos(t * 6.0 + phase)) * 0.025;
        headPivot.rotation.y = Math.sin(t * 1.4 + phase) * 0.10;
      } else {
        body.rotation.z = 0;
        rig.position.y = Math.max(0, Math.sin(t * 2.4 + phase) * 0.012);
        headPivot.rotation.y = Math.sin(t * 1.0 + phase) * 0.12;
      }
    },
  };
}

// 10. 埼玉（一拳超人）
export function buildSaitamaSculpt() {
  return buildAnimeHumanoid('saitama', {
    height: 1.68,
    skin: SKIN,
    top: 0xF5D234,
    topSh: 0xDFB822,
    sleeveType: 'long',
    gloveColor: 0xD82624,
    longGlove: true,
    pants: 0xF5D234,
    bootTop: -0.40,
    shoeColor: 0xD82624,
    soleColor: 0x9C1A18,
    walkFreq: 5.8,
  }, {
    torsoExtra(bt) {
      // 胸口黑色拉链竖线 + 双肩黑色披风圆扣
      bt.oval(0x2A282E, 0, 0.34, 0.108, 0.010, 0.16, 0.008, 0, 0, 0, 8);
      for (const s of [-1, 1]) {
        bt.oval(0x22242A, s * 0.122, 0.465, 0.088, 0.026, 0.026, 0.016, 0, 0, 0, 10);
      }
      // 黑腰带 + 闪亮金色椭圆大腰扣
      bt.add(loft([[-0.03, 0.156, 0.116], [0.045, 0.156, 0.116]], 18, 0.84), 0x1E2026);
      bt.oval(0xF6CA38, 0, 0.01, 0.122, 0.044, 0.034, 0.016, 0, 0, 0, 12);
    },
    cape(bc) {
      // 标志飘逸纯白英雄长披风（垂到小腿肚！）
      bc.add(
        loft([
          [-0.92, 0.285, 0.022, 0, -0.095],
          [-0.55, 0.265, 0.026, 0, -0.062],
          [-0.18, 0.230, 0.032, 0, -0.032],
          [ 0.02, 0.190, 0.042, 0, -0.005],
        ], 18, 0.86),
        WHITE
      );
    },
    head(bh) {
      // 埼玉灵魂圆润反光大光头 + 标志逗趣极简五官！
      bh.add(
        loft([
          [0.00, 0.056, 0.058, 0, 0.012],
          [0.05, 0.112, 0.110, 0, 0.008],
          [0.12, 0.136, 0.134, 0, 0.002],
          [0.20, 0.140, 0.138, 0, -0.002],
          [0.28, 0.122, 0.120, 0, -0.005],
          [0.33, 0.068, 0.068, 0, -0.005],
          [0.35, 0.018, 0.018, 0, -0.005],
        ], 26, 0.94),
        SKIN
      );
      // 头顶经典反光高光斑！
      bh.oval(0xFFF6EC, -0.042, 0.285, 0.095, 0.034, 0.022, 0.012, -0.45, -0.32, 0.28, 10);
      for (const s of [-1, 1]) {
        bh.oval(SKIN, s * 0.136, 0.145, -0.005, 0.022, 0.036, 0.018, 0, 0, 0, 10);
        // 埼玉标志极简豆豆眼与淡然平眉
        bh.oval(WHITE, s * 0.052, 0.155, 0.128, 0.028, 0.018, 0.010, 0, s * 0.22, 0, 10);
        bh.oval(INK,   s * 0.052, 0.155, 0.135, 0.012, 0.012, 0.008, 0, s * 0.22, 0, 10);
        bh.tube(INK, [[s * 0.026, 0.184, 0.132], [s * 0.078, 0.184, 0.120]], 0.0042, 4, 4);
      }
      // 淡然一字小嘴
      bh.tube(0x8C4B42, [[-0.024, 0.078, 0.130], [0.024, 0.078, 0.130]], 0.0042, 4, 4);
    },
  });
}

// 11. 武藤游戏 · 暗游戏（游戏王）
export function buildYugiSculpt() {
  return buildAnimeHumanoid('yugi', {
    height: 1.52,
    hair: 0x181620,
    eyeColor: 0x9C32A8,
    top: 0x1D1E26,
    topSh: 0x15161D,
    sleeveType: 'none',
    wristColor: 0x22242E,
    pants: 0x262936,
    shoeColor: 0x1E2028,
    soleColor: 0x3C404E,
  }, {
    torsoExtra(bt) {
      // 颈圈 + 标志银链与胸前金色倒三角【千年积木】！
      bt.add(loft([[0.52, 0.072, 0.068], [0.565, 0.072, 0.068]], 14, 0.90), 0x22242E);
      bt.tube(0xD8DEE8, [[-0.055, 0.51, 0.065], [-0.045, 0.34, 0.118], [0, 0.26, 0.124], [0.045, 0.34, 0.118], [0.055, 0.51, 0.065]], 0.009, 6, 12);
      // 千年积木倒立金字塔
      bt.cone(0xF6C632, 0, 0.215, 0.132, 0.058, 0.092, Math.PI, Math.PI * 0.25, 0, 4);
      // 铆钉黑腰带
      bt.add(loft([[-0.03, 0.156, 0.116], [0.04, 0.156, 0.116]], 18, 0.84), 0x181920);
      bt.oval(0xD4DCE6, 0.03, 0.01, 0.120, 0.032, 0.026, 0.012, 0, 0, 0, 8);
    },
    armExtra(ba, s) {
      // 左臂标志银蓝【决斗盘 Duel Disk】！
      if (s > 0) {
        ba.add(new T.BoxGeometry(0.055, 0.08, 0.30), 0xDCE2EE, 0.058, -0.34, 0.06);
        ba.add(new T.BoxGeometry(0.042, 0.06, 0.24), 0x2B72D6, 0.072, -0.34, 0.06);
      }
    },
    cape(bc) {
      // 潇洒披在双肩的深蓝白里高校长外套！
      bc.add(
        loft([
          [-0.62, 0.285, 0.045, 0, -0.085],
          [-0.32, 0.260, 0.052, 0, -0.055],
          [ 0.02, 0.225, 0.065, 0, -0.015],
        ], 18, 0.84),
        0x222C64
      );
      // 外套前翘白里尖领
      for (const s of [-1, 1]) {
        bc.cone(WHITE, s * 0.16, 0.06, 0.03, 0.045, 0.16, 0.25, 0, s * -0.45, 5);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x181620, s);
      // 标志三色海星冲天大尖刺发（黑底 + 鲜艳玫红尖边 + 额前金黄倒垂刘海！）
      const starSpikes = [
        [ 0.00, 0.44, -0.02, 0.068, 0.28, -0.08, 0,  0.00],
        [-0.17, 0.38, -0.02, 0.064, 0.26, -0.05, 0,  0.72],
        [ 0.17, 0.38, -0.02, 0.064, 0.26, -0.05, 0, -0.72],
        [-0.22, 0.24, -0.02, 0.058, 0.23, -0.05, 0,  1.24],
        [ 0.22, 0.24, -0.02, 0.058, 0.23, -0.05, 0, -1.24],
      ];
      for (const [x, y, z, r, h, rx, ry, rz] of starSpikes) {
        // 外层玫红描边刺稍大靠后一点，内层纯黑刺居前，正面背面都能看到经典黑红双色！
        bh.cone(0xE81C6E, x * s, y * s, (z - 0.015) * s, (r * 1.14) * s, (h * 1.06) * s, rx, ry, rz, 6);
        bh.cone(0x181620, x * s, y * s, (z + 0.012) * s, (r * 0.90) * s, (h * 0.94) * s, rx, ry, rz, 6);
      }
      // 标志额前金黄闪电尖刘海！
      bh.cone(0xF6D242, -0.075 * s, 0.155 * s, 0.132 * s, 0.032, 0.17, 0.22, 0,  0.26, 5);
      bh.cone(0xF6D242,  0.075 * s, 0.155 * s, 0.132 * s, 0.032, 0.17, 0.22, 0, -0.26, 5);
      bh.cone(0xF6D242,  0.000,     0.225 * s, 0.145 * s, 0.038, 0.11, 0.52, 0,  0.00, 5);
    },
  });
}

// 12. 野原新之助（蜡笔小新 · 标志粗眉土豆脸 + 红T恤黄短裤）
export function buildShinchanSculpt() {
  return buildAnimeHumanoid('shinchan', {
    height: 1.04,
    headScale: 1.32,
    headY: 0.52,
    hair: 0x1A181C,
    top: 0xE62E2E,
    topSh: 0xC82020,
    sleeveType: 'short',
    shorts: true,
    pants: 0xF7D838,
    shortsBottom: -0.28,
    sockColor: WHITE,
    sockTop: -0.50,
    shoeColor: 0xF7D232,
    soleColor: WHITE,
    walkFreq: 8.2,
  }, {
    head(bh, cfg) {
      const s = cfg.headScale || 1.0;
      // 标志饱满土豆轮廓大圆脸（下颊微微圆鼓，超还原小新！）
      bh.add(
        loft([
          [0.00 * s, 0.075 * s, 0.068 * s, 0, 0.014 * s],
          [0.06 * s, 0.145 * s, 0.130 * s, 0.012 * s, 0.018 * s], // 鼓鼓脸蛋
          [0.14 * s, 0.140 * s, 0.128 * s, 0.006 * s, 0.012 * s],
          [0.22 * s, 0.130 * s, 0.124 * s, 0, 0.002 * s],
          [0.28 * s, 0.088 * s, 0.088 * s, 0, -0.004 * s],
          [0.30 * s, 0.030 * s, 0.030 * s, 0, -0.004 * s],
        ], 24, 0.92),
        SKIN
      );
      // 大大招风圆耳
      for (const sd of [-1, 1]) {
        bh.oval(SKIN, sd * 0.142 * s, 0.135 * s, -0.005, 0.032 * s, 0.044 * s, 0.022 * s, 0, 0, 0, 10);
      }
      // 黑色贴头圆平头帽
      bh.add(
        loft([
          [0.16 * s, 0.136 * s, 0.126 * s, 0, -0.014 * s],
          [0.23 * s, 0.138 * s, 0.132 * s, 0, -0.010 * s],
          [0.29 * s, 0.106 * s, 0.106 * s, 0, -0.008 * s],
          [0.32 * s, 0.044 * s, 0.044 * s, 0, -0.008 * s],
        ], 22, 0.92),
        0x1A181C
      );
      // 小新灵魂：超粗两条弯弯大黑浓眉 + 睁圆大黑豆眼 + 粉红红晕 + 惊讶/咧笑小圆嘴！
      for (const sd of [-1, 1]) {
        bh.tube(0x161418, [
          [sd * 0.018 * s, 0.186 * s, 0.126 * s],
          [sd * 0.056 * s, 0.212 * s, 0.124 * s],
          [sd * 0.098 * s, 0.186 * s, 0.108 * s],
        ], 0.0165 * s, 7, 8);
        bh.oval(INK,   sd * 0.052 * s, 0.142 * s, 0.126 * s, 0.026 * s, 0.026 * s, 0.012, 0, sd * 0.20, 0, 12);
        bh.oval(WHITE, sd * 0.052 * s, 0.142 * s, 0.135 * s, 0.011 * s, 0.011 * s, 0.006, 0, sd * 0.20, 0, 8);
        bh.oval(0xF59696, sd * 0.102 * s, 0.096 * s, 0.114 * s, 0.026 * s, 0.018 * s, 0.010, 0, sd * 0.42, 0, 10);
      }
      // 招牌红彤彤小圆嘴
      bh.oval(0xC83838, 0.018 * s, 0.064 * s, 0.132 * s, 0.024 * s, 0.030 * s, 0.014, 0, 0, 0, 10);
    },
  });
}

// 13. 刘昴星（中华小当家 · 逛一食堂门口大道！）
export function buildMaoxingSculpt() {
  return buildAnimeHumanoid('maoxing', {
    height: 1.48,
    hair: 0x1A2228,
    eyeColor: 0x22526E,
    top: WHITE,
    topSh: 0xE6E4DC,
    sleeveType: 'short',
    sleeveColor: 0xDC2828,
    widePants: true,
    pants: WHITE,
    shoeColor: 0x1E2026,
    soleColor: WHITE,
  }, {
    torsoExtra(bt) {
      // 经典中式黑盘扣（4 排）+ 鲜红立领滚边 + 鲜红宽腰带
      for (const py of [0.42, 0.34, 0.26, 0.18]) {
        bt.tube(0x1E2026, [[-0.052, py, 0.112], [0.052, py, 0.112]], 0.0085, 6, 6);
      }
      bt.add(loft([[0.48, 0.100, 0.088], [0.55, 0.094, 0.084]], 16, 0.88), 0xDC2828);
      bt.add(loft([[-0.03, 0.162, 0.120], [0.065, 0.160, 0.118]], 18, 0.86), 0xDC2828);
      // 鲜红镶边衣襟
      for (const s of [-1, 1]) {
        bt.oval(0xDC2828, s * 0.145, 0.26, 0.04, 0.034, 0.22, 0.085, 0, 0, 0, 10);
      }
    },
    armExtra(ba, s) {
      // 左臂标志【特级厨师】绿底金边大圆徽章！
      if (s > 0) {
        ba.oval(0xF6CA38, 0.058, -0.09, 0.010, 0.014, 0.050, 0.050, 0, 0, 0, 12);
        ba.oval(0x289A58, 0.064, -0.09, 0.010, 0.010, 0.040, 0.040, 0, 0, 0, 12);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x1A2228, s);
      // 鲜红厨师头巾 + 脑后双红飘带！
      bh.add(loft([[0.21 * s, 0.152 * s, 0.150 * s, 0, -0.008], [0.30 * s, 0.135 * s, 0.135 * s, 0, -0.008], [0.33 * s, 0.070 * s, 0.070 * s, 0, -0.008]], 22, 0.92), 0xE02626);
      // 脑后两条飘扬红头巾尾
      for (const sd of [-1, 1]) {
        bh.tube(0xE02626, [[sd * 0.04, 0.22 * s, -0.14 * s], [sd * 0.10, 0.12 * s, -0.22 * s], [sd * 0.12, -0.02 * s, -0.25 * s]], 0.024, 7, 8);
      }
      // 额前灵动黑碎刘海
      for (const ox of [-0.05, 0.0, 0.05]) {
        bh.cone(0x1A2228, ox, 0.20 * s, 0.13 * s, 0.024, 0.08, 0.55, 0, -ox * 2, 6);
      }
    },
  });
}

// 14. 星马豪（四驱兄弟 · 脚边跟着冲锋战神 Magnum Saber 四驱车一起飞奔！）
export function buildGoSeibaSculpt() {
  const guy = buildAnimeHumanoid('go_seiba', {
    height: 1.36,
    headScale: 1.12,
    hair: 0x1E3CE0,
    eyeColor: 0x204CE0,
    top: 0xF7D82E,
    topSh: 0xDFB81C,
    sleeveType: 'short',
    sleeveColor: WHITE,
    gloveColor: 0x2254E0,
    shorts: true,
    pants: 0x26A854,
    shortsBottom: -0.32,
    sockColor: WHITE,
    sockTop: -0.50,
    shoeColor: 0x2254E0,
    shoeAccent: 0xF7D82E,
    soleColor: WHITE,
  }, {
    torsoExtra(bt) {
      // 明黄小马甲拉链黑条 + 两侧口袋
      bt.oval(0x32343A, 0, 0.24, 0.110, 0.012, 0.22, 0.008, 0, 0, 0, 8);
      for (const s of [-1, 1]) {
        bt.oval(0xE0BE20, s * 0.088, 0.12, 0.104, 0.044, 0.048, 0.022, 0, 0, 0, 8);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x1E3CE0, s);
      // 招牌向右侧高高炸起的亮蓝冲天发刺！
      const blueSpikes = [
        [-0.14, 0.34, 0.00, 0.056, 0.22, -0.06, 0,  0.88],
        [-0.17, 0.25, -0.02, 0.050, 0.19, -0.06, 0,  1.18],
        [-0.07, 0.38, 0.01, 0.052, 0.20, -0.10, 0,  0.48],
        [ 0.04, 0.36, -0.01, 0.048, 0.16, -0.12, 0, -0.18],
        [ 0.01, 0.20, 0.13, 0.026, 0.085, 0.58, 0, -0.10],
      ];
      for (const [x, y, z, r, h, rx, ry, rz] of blueSpikes) {
        bh.cone(0x1E3CE0, x * s, y * s, z * s, r * s, h * s, rx, ry, rz, 6);
      }
      // 额头招牌【红带银框蓝镜护目镜】！
      bh.add(loft([[0.205 * s, 0.148 * s, 0.146 * s, 0, -0.004], [0.252 * s, 0.148 * s, 0.146 * s, 0, -0.004]], 22, 0.92), 0xB82222);
      for (const sd of [-1, 1]) {
        bh.add(new T.BoxGeometry(0.086 * s, 0.058 * s, 0.036 * s), 0xE6ECF4, sd * 0.056 * s, 0.232 * s, 0.138 * s, 0, sd * 0.26, 0);
        bh.add(new T.BoxGeometry(0.064 * s, 0.040 * s, 0.016 * s), 0x62B8F8, sd * 0.056 * s, 0.232 * s, 0.152 * s, 0, sd * 0.26, 0);
      }
    },
  });

  // 专属迷你四驱车【冲锋战神 Magnum Saber】挂在星马豪正前方 0.92m 贴地高速飞驰！
  const carPivot = new T.Group();
  carPivot.position.set(0.16, 0, 0.92);
  guy.root.add(carPivot);
  {
    const bc = new SculptBatch();
    // 冲锋战神流线纯白车身
    bc.add(
      loftZ([
        [-0.22, 0.125, 0.042, 0, 0.072, 0.72],
        [-0.08, 0.135, 0.058, 0, 0.082, 0.70],
        [ 0.06, 0.120, 0.050, 0, 0.076, 0.72],
        [ 0.20, 0.115, 0.030, 0, 0.056, 0.78],
        [ 0.25, 0.070, 0.018, 0, 0.048, 0.85],
      ], 16, 0.75),
      WHITE
    );
    // 深黑驾驶舱罩 + 亮蓝前翼/大尾翼 + 鲜红火焰条纹！
    bc.oval(0x1C202C, 0, 0.126, -0.02, 0.052, 0.034, 0.095, 0, 0, 0, 10);
    bc.add(new T.BoxGeometry(0.26, 0.020, 0.08), 0x1E4CE0, 0, 0.145, -0.20); // 蓝色尾翼
    for (const s of [-1, 1]) {
      bc.add(new T.BoxGeometry(0.052, 0.042, 0.16), 0x1E4CE0, s * 0.115, 0.065, 0.10); // 蓝色前翼
      bc.add(new T.BoxGeometry(0.024, 0.024, 0.24), 0xE22A2A, s * 0.068, 0.098, 0.02); // 红色条纹
      // 4 只黑色大轮毂 + 亮绿轮心
      for (const wz of [-0.14, 0.14]) {
        const w = new T.CylinderGeometry(0.048, 0.048, 0.038, 12);
        w.rotateZ(Math.PI / 2);
        bc.add(w, 0x1A1C22, s * 0.138, 0.048, wz);
        const h = new T.CylinderGeometry(0.024, 0.024, 0.042, 10);
        h.rotateZ(Math.PI / 2);
        bc.add(h, 0x26C868, s * 0.138, 0.048, wz);
      }
      // 前导轮
      bc.oval(0xF6D238, s * 0.155, 0.050, 0.23, 0.024, 0.010, 0.024, 0, 0, 0, 8);
    }
    bc.mount(carPivot);
  }

  const origUpdate = guy.update;
  guy.update = (t, mode = 'run', phase = 0) => {
    origUpdate(t, mode === 'walk' ? 'run' : mode, phase);
    // 冲锋战神贴地高速疾驰微震与轻微摆尾！
    carPivot.position.x = 0.14 + Math.sin(t * 4.5 + phase) * 0.10;
    carPivot.position.y = Math.abs(Math.sin(t * 28.0 + phase)) * 0.008;
    carPivot.rotation.y = Math.cos(t * 4.5 + phase) * 0.08;
  };
  return guy;
}

// 15. 初代奥特曼（奥特曼 · 银红流线巨人 + 发光黄眼 + 胸口蓝光彩色计时器）
export function buildUltramanSculpt() {
  const SILVER = 0xD2D8E0;
  const SILVER_SH = 0xAAB2BE;
  const RED = 0xC82428;
  const EYE_GLOW = 0xFFF29A;
  const TIMER_BLUE = 0x38D4FF;

  const guy = buildAnimeHumanoid('ultraman', {
    height: 1.84,
    widthScale: 0.94,
    torsoW: 1.06,
    top: SILVER,
    topSh: SILVER_SH,
    sleeveType: 'long',
    sleeveColor: SILVER,
    gloveColor: SILVER,
    pants: SILVER,
    shoeColor: RED,
    soleColor: 0x981A1E,
    walkFreq: 5.2,
  }, {
    torsoExtra(bt, cfg, torsoPivot) {
      // 初代奥特曼经典鲜红胸肩/肋侧/裤衩花纹！
      bt.add(loft([[0.36, 0.166, 0.114], [0.49, 0.172, 0.106], [0.53, 0.106, 0.082]], 20, 0.84), RED);
      // 胸口倒三角银底衬 + 两侧红条
      bt.oval(SILVER, 0, 0.36, 0.110, 0.082, 0.072, 0.022, 0, 0, 0, 14);
      // 腹腰红环与经典红短裤区
      bt.add(loft([[-0.03, 0.154, 0.114], [0.10, 0.146, 0.108]], 18, 0.84), RED);
      // 背部红纹与银色背脊鳍
      bt.oval(RED, 0, 0.28, -0.106, 0.115, 0.14, 0.020, 0, 0, 0, 12);
      bt.add(new T.BoxGeometry(0.024, 0.34, 0.045), SILVER, 0, 0.29, -0.118);

      // 胸口发光天蓝色【彩色计时器】（单独挂发光材质，0 纹理！）
      const timerBatch = new SculptBatch();
      timerBatch.oval(TIMER_BLUE, 0, 0.355, 0.128, 0.032, 0.032, 0.018, 0, 0, 0, 14);
      const timerMesh = timerBatch.mount(torsoPivot, false);
      timerMesh.material = glowMat;
    },
    armExtra(ba) {
      // 上臂与小臂外侧标志红条纹
      ba.add(loft([[-0.22, 0.052, 0.054], [-0.04, 0.060, 0.062]], 12, 0.90), RED);
    },
    legExtra(bl) {
      // 大腿前外侧红花纹 + 小腿红靴带
      bl.add(loft([[-0.24, 0.076, 0.080], [-0.02, 0.084, 0.084]], 14, 0.86), RED);
    },
    head(bh, cfg, headPivot) {
      // 初代奥特曼经典流线银色头颅（略尖下巴）
      bh.addGrad(
        loft([
          [0.00, 0.044, 0.052, 0, 0.016],
          [0.05, 0.092, 0.104, 0, 0.014],
          [0.13, 0.120, 0.132, 0, 0.004],
          [0.21, 0.126, 0.138, 0, -0.004],
          [0.28, 0.106, 0.120, 0, -0.010],
          [0.32, 0.054, 0.072, 0, -0.012],
        ], 24, 0.90),
        SILVER_SH, SILVER, 0.00, 0.32
      );
      // 头顶正中标志性银色鸡冠头鳍！
      bh.add(
        loftZ([
          [-0.145, 0.014, 0.040, 0, 0.24, 0.72],
          [-0.060, 0.018, 0.052, 0, 0.33, 0.70],
          [ 0.040, 0.018, 0.046, 0, 0.32, 0.70],
          [ 0.115, 0.012, 0.026, 0, 0.26, 0.76],
        ], 14, 0.72),
        SILVER
      );
      // 双侧耳凸
      for (const s of [-1, 1]) {
        bh.add(new T.BoxGeometry(0.024, 0.088, 0.044), SILVER_SH, s * 0.124, 0.145, -0.010);
      }
      // 发光乳黄大咸蛋椭圆双眸（单独挂发光材质，0 纹理！）
      const eyeBatch = new SculptBatch();
      for (const s of [-1, 1]) {
        eyeBatch.oval(EYE_GLOW, s * 0.054, 0.165, 0.122, 0.040, 0.028, 0.020, -0.08, s * 0.36, s * 0.22, 14);
      }
      const eyeMesh = eyeBatch.mount(headPivot, false);
      eyeMesh.material = glowMat;
    },
  });
  return guy;
}

// 16. 爱德华·艾尔利克（钢之炼金术师 · 金发呆毛麻花辫 + 猩红长风衣背黑十字蛇炼金纹）
export function buildEdwardSculpt() {
  const COAT_RED = 0xCC2428;
  const COAT_SH = 0xA61A1E;
  return buildAnimeHumanoid('edward', {
    height: 1.48,
    hair: 0xF5D248,
    eyeColor: 0xC89626,
    top: 0x1A1B20,
    topSh: 0x121318,
    sleeveType: 'long',
    sleeveColor: COAT_RED,
    gloveColor: 0xE6EEF6,
    rightHandColor: 0xC6CED8, // 右手机械铠隐现冷银色
    pants: 0x1B1D24,
    bootTop: -0.46,
    shoeColor: 0x1A181E,
    soleColor: 0x8E2022,
  }, {
    torsoExtra(bt) {
      // 黑立领白边内搭 + 棕腰带
      bt.add(loft([[0.48, 0.095, 0.084], [0.55, 0.090, 0.080]], 16, 0.88), 0x1A1B20);
      bt.oval(WHITE, 0, 0.28, 0.106, 0.014, 0.22, 0.008, 0, 0, 0, 8);
      bt.add(loft([[0.00, 0.154, 0.114], [0.055, 0.154, 0.114]], 18, 0.84), 0x8E5632);
      // 猩红连帽长风衣前襟（左右两片敞开，下垂至膝下！）
      for (const s of [-1, 1]) {
        bt.add(
          loft([
            [-0.44, 0.068, 0.032, s * 0.125, 0.055],
            [-0.14, 0.066, 0.036, s * 0.118, 0.062],
            [ 0.22, 0.066, 0.044, s * 0.115, 0.064],
            [ 0.48, 0.072, 0.048, s * 0.110, 0.052],
          ], 14, 0.80),
          COAT_RED
        );
      }
      // 肩背红连帽兜领
      bt.add(loft([[0.44, 0.180, 0.132, 0, -0.02], [0.53, 0.165, 0.122, 0, -0.02]], 18, 0.86), COAT_SH);
    },
    cape(bc) {
      // 猩红长风衣后摆 + 标志【黑色十字蛇炼金纹】！
      bc.add(
        loft([
          [-0.90, 0.235, 0.032, 0, -0.055],
          [-0.50, 0.215, 0.038, 0, -0.040],
          [-0.14, 0.195, 0.044, 0, -0.022],
          [ 0.04, 0.178, 0.048, 0, -0.004],
        ], 18, 0.84),
        COAT_RED
      );
      // 背面黑色十字架与盘蛇炼金符号
      bc.add(new T.BoxGeometry(0.032, 0.34, 0.016), INK, 0, -0.26, -0.072);
      bc.add(new T.BoxGeometry(0.20, 0.032, 0.016), INK, 0, -0.18, -0.068);
      bc.tube(INK, [[-0.045, -0.14, -0.076], [0.050, -0.24, -0.078], [-0.045, -0.34, -0.080], [0.040, -0.42, -0.082]], 0.014, 6, 10);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0xF5D248, s);
      // 金黄中分垂颊刘海
      for (const sd of [-1, 1]) {
        bh.cone(0xF5D248, sd * 0.088 * s, 0.13 * s, 0.115 * s, 0.032, 0.16, 0.26, 0, sd * -0.14, 6);
      }
      // 爱德华灵魂：头顶冲天一撮长金呆毛！
      bh.tube(0xF5D248, [[0, 0.30 * s, 0.02 * s], [0.02, 0.42 * s, 0.04 * s], [0.08, 0.44 * s, 0.01 * s]], 0.013, 6, 8);
      // 背后金色麻花辫！
      for (let i = 0; i < 4; i++) {
        bh.oval(0xECC434, 0, (0.14 - i * 0.075) * s, (-0.155 - i * 0.012) * s, 0.034, 0.042, 0.032, 0, 0, 0, 8);
      }
      bh.cone(0xF5D248, 0, -0.18 * s, -0.205 * s, 0.030, 0.085, -0.22, 0, 0, 6);
    },
  });
}

// 17. 越前龙马（网球王子 · 青学白帽白蓝红网球服 + 左手持红黑球拍，操场北半区专属打网球！）
export function buildRyomaSculpt() {
  const guy = buildAnimeHumanoid('ryoma', {
    height: 1.44,
    hair: 0x18342A,
    eyeColor: 0xB88228,
    top: WHITE,
    topSh: 0xE8EAE6,
    sleeveType: 'short',
    sleeveColor: WHITE,
    shorts: true,
    pants: 0x203256,
    shortsBottom: -0.32,
    sockColor: WHITE,
    sockTop: -0.50,
    shoeColor: WHITE,
    shoeAccent: 0x203256,
    soleColor: 0x203256,
  }, {
    torsoExtra(bt) {
      // 青学招牌深蓝红条翻领 + 胸口深蓝校徽线条
      bt.add(loft([[0.47, 0.118, 0.098], [0.53, 0.105, 0.088]], 18, 0.88), 0x1F448C);
      bt.add(loft([[0.495, 0.122, 0.102], [0.515, 0.118, 0.098]], 18, 0.88), 0xD42A2E);
      bt.oval(0x1F448C, 0.068, 0.35, 0.110, 0.042, 0.016, 0.008, 0, 0, 0, 8);
      bt.oval(0xD42A2E, 0.068, 0.375, 0.110, 0.018, 0.018, 0.008, 0, 0, 0, 8);
    },
    armExtra(ba, s) {
      // 双袖口青学深蓝红条滚边
      ba.add(loft([[-0.22, 0.052, 0.054], [-0.18, 0.054, 0.056]], 12, 0.90), 0x1F448C);
      ba.add(loft([[-0.205, 0.055, 0.057], [-0.192, 0.055, 0.057]], 12, 0.90), 0xD42A2E);
      // 龙马标志左手（s > 0）紧握经典红黑网球拍（微上扬挥拍姿态）！
      if (s > 0) {
        ba.tube(0x1B1D22, [[0, -0.46, 0.02], [0, -0.46, 0.16], [0, -0.44, 0.30]], 0.016, 8, 8);
        ba.tube(0xD42628, [[0, -0.44, 0.30], [-0.045, -0.42, 0.40]], 0.011, 6, 4);
        ba.tube(0xD42628, [[0, -0.44, 0.30], [ 0.045, -0.42, 0.40]], 0.011, 6, 4);
        const frame = new T.TorusGeometry(0.145, 0.015, 7, 20).scale(0.82, 1.18, 0.65);
        ba.add(frame, 0xD42628, 0, -0.40, 0.54, Math.PI * 0.46, 0, 0);
        const inner = new T.TorusGeometry(0.132, 0.008, 6, 18).scale(0.82, 1.18, 0.65);
        ba.add(inner, 0x1A1C22, 0, -0.40, 0.54, Math.PI * 0.46, 0, 0);
        const face = new T.CylinderGeometry(0.115, 0.115, 0.005, 14).scale(0.82, 1, 1.16);
        ba.add(face, 0xEEF2F6, 0, -0.40, 0.54, -Math.PI * 0.04, 0, 0);
      }
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x18342A, s);
      // 墨绿微翘鬓角与额前碎刘海
      for (const ox of [-0.07, -0.02, 0.04, 0.08]) {
        bh.cone(0x18342A, ox, 0.19 * s, 0.122 * s, 0.022, 0.075, 0.45, 0, -ox * 2.2, 6);
      }
      // 龙马灵魂：纯白网球鸭舌帽 + 正前深蓝框红条小标！
      bh.add(
        loft([
          [0.205 * s, 0.156 * s, 0.156 * s, 0, -0.006 * s],
          [0.275 * s, 0.148 * s, 0.148 * s, 0, -0.006 * s],
          [0.330 * s, 0.108 * s, 0.108 * s, 0, -0.006 * s],
          [0.352 * s, 0.042 * s, 0.042 * s, 0, -0.006 * s],
        ], 24, 0.94),
        WHITE
      );
      // 前伸纯白微弧鸭舌帽檐
      bh.oval(WHITE, 0, 0.215 * s, 0.158 * s, 0.128 * s, 0.015 * s, 0.108 * s, 0.08, 0, 0, 16);
      // 正前经典蓝框白底红杠 F/R 小标
      bh.add(new T.BoxGeometry(0.044, 0.046, 0.012), 0x1E3A78, 0, 0.272 * s, 0.152 * s);
      bh.add(new T.BoxGeometry(0.032, 0.034, 0.014), WHITE,    0, 0.272 * s, 0.154 * s);
      bh.add(new T.BoxGeometry(0.022, 0.009, 0.016), 0xD82828, 0, 0.280 * s, 0.156 * s);
      bh.add(new T.BoxGeometry(0.022, 0.009, 0.016), 0x1E3A78, 0, 0.264 * s, 0.156 * s);
    },
  });

  // 龙马专属网球实战动作（左手将：准备垫步 / 抛球起跳外旋发球 / 左手正手大挥拍 / 反手切球）
  guy.poseTennis = (t, state, swingU = 0, jumpY = 0) => {
    const { rig, torsoPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg } = guy.parts;
    if (state === 'serve') {
      // 抛球起跳外旋发球：右手上抛、左手持拍高举过顶大力下劈扣发！
      rig.position.y = jumpY;
      const whip = Math.sin(Math.min(1, swingU) * Math.PI);
      torsoPivot.rotation.set(-0.14 + swingU * 0.32, 0.28 - swingU * 0.65, 0);
      headPivot.rotation.set(-0.24 + swingU * 0.18, 0, 0);
      leftLeg.rotation.x = 0.24;
      rightLeg.rotation.x = -0.22;
      leftArm.rotation.set(-2.65 + swingU * 1.95, 0, 0.28 + whip * 0.25);
      rightArm.rotation.set(-1.85 + swingU * 1.30, 0, -0.22);
    } else if (state === 'forehand') {
      // 左手正手强力抽击！
      const sw = Math.sin(Math.min(1, swingU) * Math.PI);
      rig.position.y = 0.02 + sw * 0.04;
      torsoPivot.rotation.set(0.16, 0.45 - swingU * 0.95, 0);
      headPivot.rotation.set(-0.10, -torsoPivot.rotation.y * 0.7, 0);
      leftLeg.rotation.x = -0.34;
      rightLeg.rotation.x = 0.32;
      leftArm.rotation.set(-0.45 - swingU * 1.35, 0, 0.75 - swingU * 0.45);
      rightArm.rotation.set(-0.55, 0, -0.45);
    } else if (state === 'backhand') {
      // 左手潇洒反手抽击！
      const sw = Math.sin(Math.min(1, swingU) * Math.PI);
      rig.position.y = 0.02 + sw * 0.04;
      torsoPivot.rotation.set(0.16, -0.42 + swingU * 0.92, 0);
      headPivot.rotation.set(-0.10, -torsoPivot.rotation.y * 0.7, 0);
      leftLeg.rotation.x = 0.30;
      rightLeg.rotation.x = -0.32;
      leftArm.rotation.set(-0.60 - swingU * 1.10, 0, -0.32 + swingU * 1.05);
      rightArm.rotation.set(-0.48, 0, -0.28);
    } else {
      // 灵活碎步移动迎球
      const sw = Math.sin(t * 10.5);
      rig.position.y = Math.abs(Math.cos(t * 10.5)) * 0.036;
      torsoPivot.rotation.set(0.18, sw * 0.12, 0);
      headPivot.rotation.set(-0.12, 0, 0);
      leftLeg.rotation.x = sw * 0.56;
      rightLeg.rotation.x = -sw * 0.56;
      leftArm.rotation.set(-0.78, 0, 0.36);
      rightArm.rotation.set(-0.68, 0, -0.32);
    }
  };
  return guy;
}

// 18. 宇智波佐助（火影忍者 · 与鸣人并肩走在操场东主道）
export function buildSasukeSculpt() {
  return buildAnimeHumanoid('sasuke', {
    height: 1.52,
    hair: 0x161A26,
    eyeColor: 0x1A1822,
    top: 0x1C315E,
    topSh: 0x142448,
    sleeveType: 'short',
    wristColor: 0xF2F4F8,
    shorts: true,
    pants: 0xF2F4F8,
    shortsBottom: -0.32,
    shoeColor: 0x1D2D4D,
    soleColor: 0x141E34,
  }, {
    torsoExtra(bt) {
      // 佐助招牌高领藏青短袖 + 背后红白【宇智波团扇族徽】！
      bt.add(loft([[0.48, 0.112, 0.098], [0.58, 0.112, 0.098]], 18, 0.88), 0x1C315E);
      bt.oval(0xD82A2A, 0, 0.33, -0.112, 0.056, 0.044, 0.010, 0, 0, 0, 12);
      bt.oval(WHITE,    0, 0.28, -0.112, 0.052, 0.036, 0.010, 0, 0, 0, 12);
      bt.oval(WHITE,    0, 0.23, -0.112, 0.014, 0.036, 0.010, 0, 0, 0, 8);
      // 胸前迷你团扇纹
      bt.oval(0xD82A2A, 0, 0.35, 0.110, 0.022, 0.018, 0.008, 0, 0, 0, 10);
      bt.oval(WHITE,    0, 0.33, 0.110, 0.020, 0.014, 0.008, 0, 0, 0, 10);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x161A26, s);
      // 佐助标志脑后翘刺鸭尾发 + 两侧修饰长鬓角！
      for (const sd of [-1, 1]) {
        bh.cone(0x161A26, sd * 0.115 * s, 0.10 * s, 0.095 * s, 0.028, 0.15, 0.15, 0, sd * -0.10, 6);
      }
      for (let i = 0; i < 6; i++) {
        const a = -0.8 + (i / 5) * 1.6;
        bh.cone(0x161A26, Math.sin(a) * 0.11, 0.26 + (i % 2) * 0.04, -0.145, 0.042, 0.16, -0.85, 0, -Math.sin(a) * 0.45, 6);
      }
      // 木叶深蓝护额 + 银额牌
      bh.add(loft([[0.195, 0.149, 0.147, 0, -0.004], [0.244, 0.149, 0.147, 0, -0.004]], 24, 0.92), 0x1F365E);
      bh.oval(0xD4DCE6, 0, 0.220, 0.146, 0.072, 0.024, 0.014, 0, 0, 0, 12);
    },
  });
}

// 19. 日暮戈薇（犬夜叉 · 翠绿水手服，与犬夜叉并肩走在西林荫道）
export function buildKagomeSculpt() {
  const GREEN = 0x2F7C4B;
  return buildAnimeHumanoid('kagome', {
    height: 1.52,
    widthScale: 0.94,
    hair: 0x1A1B22,
    eyeColor: 0x4E3224,
    top: WHITE,
    topSh: 0xECEAE4,
    sleeveType: 'long',
    sleeveColor: WHITE,
    cuffTrim: GREEN,
    shorts: true,
    pants: GREEN,
    shortsBottom: -0.22,
    sockColor: WHITE,
    sockTop: -0.34,
    shoeColor: 0x5E3422,
    soleColor: 0x3A2014,
  }, {
    torsoExtra(bt) {
      // 翠绿水手披肩领 + 白边 + 鲜红大领结！
      bt.add(loft([[0.43, 0.172, 0.118], [0.51, 0.148, 0.104]], 20, 0.86), GREEN);
      bt.oval(0xD82A2A, 0, 0.39, 0.118, 0.044, 0.032, 0.020, 0, 0, 0, 10);
      for (const s of [-1, 1]) {
        bt.cone(0xD82A2A, s * 0.028, 0.31, 0.120, 0.024, 0.11, 0, 0, s * -0.18, 6);
      }
      // 标志翠绿百褶水手短裙！
      bt.add(
        loft([
          [-0.25, 0.235, 0.205],
          [-0.12, 0.195, 0.165],
          [ 0.02, 0.155, 0.118],
        ], 22, 0.86),
        GREEN
      );
    },
    cape(bc) {
      // 乌黑齐腰飘逸长直发！
      bc.add(
        loft([
          [-0.50, 0.165, 0.036, 0, -0.028],
          [-0.22, 0.175, 0.046, 0, -0.020],
          [ 0.12, 0.148, 0.052, 0,  0.002],
        ], 18, 0.88),
        0x1A1B22
      );
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x1A1B22, s);
      for (const ox of [-0.06, -0.01, 0.04, 0.08]) {
        bh.cone(0x1A1B22, ox, 0.20 * s, 0.126 * s, 0.024, 0.082, 0.42, 0, -ox * 1.6, 6);
      }
      for (const sd of [-1, 1]) {
        bh.oval(0x1A1B22, sd * 0.132 * s, 0.07 * s, 0.040 * s, 0.030 * s, 0.125 * s, 0.038 * s, 0, 0, sd * -0.06, 10);
      }
    },
  });
}

// 20. 灶门祢豆子（鬼灭之刃 · 粉红和服+深棕羽织+口衔翠绿竹筒，与炭治郎同行）
export function buildNezukoSculpt() {
  const PINK = 0xF0A6B8;
  const HAORI = 0x322220;
  return buildAnimeHumanoid('nezuko', {
    height: 1.44,
    widthScale: 0.94,
    hair: 0x1C1718,
    eyeColor: 0xDC6C8E,
    top: PINK,
    topSh: 0xDC8AA0,
    sleeveType: 'long',
    sleeveColor: HAORI,
    shorts: false,
    pants: PINK,
    sockColor: WHITE,
    sockTop: -0.42,
    sandal: true,
    soleColor: 0xC8A464,
  }, {
    torsoExtra(bt) {
      // 粉红长和服裙身 + 招牌红白格腰带 + 深棕黑长羽织前襟！
      bt.add(loft([[-0.46, 0.195, 0.158], [-0.14, 0.175, 0.136], [0.04, 0.156, 0.118]], 20, 0.86), PINK);
      // 红白棋盘腰带（居中高腰）
      bt.add(loft([[0.06, 0.165, 0.125], [0.20, 0.162, 0.122]], 18, 0.86), 0xCE2828);
      for (const ox of [-0.07, 0.0, 0.07]) {
        bt.add(new T.BoxGeometry(0.038, 0.055, 0.020), WHITE, ox, 0.155, 0.124);
        bt.add(new T.BoxGeometry(0.038, 0.055, 0.020), WHITE, ox + 0.035, 0.095, 0.124);
      }
      // 黄绿细腰绳
      bt.add(loft([[0.12, 0.170, 0.132], [0.145, 0.170, 0.132]], 18, 0.86), 0xD8D246);
      // 深棕黑长羽织左右前片
      for (const s of [-1, 1]) {
        bt.add(loft([[-0.38, 0.068, 0.038, s * 0.125, 0.042], [0.46, 0.072, 0.048, s * 0.112, 0.046]], 14, 0.80), HAORI);
      }
    },
    cape(bc) {
      // 深棕黑羽织后摆 + 黑长发橙红发尾！
      bc.add(loft([[-0.76, 0.225, 0.032, 0, -0.055], [0.02, 0.185, 0.048, 0, -0.008]], 18, 0.84), HAORI);
      bc.add(loft([[-0.36, 0.155, 0.038, 0, -0.070], [0.14, 0.142, 0.048, 0, -0.012]], 16, 0.86), 0x1C1718);
      bc.add(loft([[-0.52, 0.150, 0.034, 0, -0.078], [-0.35, 0.156, 0.038, 0, -0.070]], 16, 0.86), 0xE66424);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x1C1718, s);
      // 头顶左侧标志粉红丝带蝴蝶结
      bh.oval(0xF29EB4, -0.088 * s, 0.285 * s, 0.068 * s, 0.045, 0.024, 0.024, 0, 0, 0.32, 10);
      // 祢豆子灵魂：口中横衔翠绿竹筒 + 鲜红系带！
      const bamboo = new T.CylinderGeometry(0.022, 0.022, 0.145, 12);
      bamboo.rotateZ(Math.PI / 2);
      bh.add(bamboo, 0x4EA844, 0, 0.074 * s, 0.142 * s);
      bh.tube(0xD82C2C, [[-0.072, 0.074 * s, 0.140 * s], [-0.135, 0.088 * s, 0.04], [0, 0.10 * s, -0.14], [0.135, 0.088 * s, 0.04], [0.072, 0.074 * s, 0.140 * s]], 0.006, 5, 14);
    },
  });
}

// 21. 野比大雄（哆啦A梦 · 明黄白领衫+蓝短裤+圆眼镜，与哆啦A梦同行林荫道）
export function buildNobitaSculpt() {
  return buildAnimeHumanoid('nobita', {
    height: 1.34,
    headScale: 1.12,
    hair: 0x1C1A1E,
    top: 0xF5D234,
    topSh: 0xDFB822,
    sleeveType: 'short',
    shorts: true,
    pants: 0x264886,
    shortsBottom: -0.30,
    sockColor: WHITE,
    sockTop: -0.49,
    shoeColor: 0x3A98DE,
    soleColor: WHITE,
  }, {
    torsoExtra(bt) {
      // 招牌纯白圆润小翻领
      bt.add(loft([[0.48, 0.125, 0.104], [0.54, 0.102, 0.088]], 18, 0.88), WHITE);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x1C1A1E, s);
      // 大雄招牌超大圆黑框眼镜！
      for (const sd of [-1, 1]) {
        const g = new T.TorusGeometry(0.050 * s, 0.006, 6, 18);
        bh.add(g, INK, sd * 0.056 * s, 0.145 * s, 0.140 * s, 0, sd * 0.18, 0);
      }
      bh.tube(INK, [[-0.010 * s, 0.148 * s, 0.146 * s], [0.010 * s, 0.148 * s, 0.146 * s]], 0.0055, 5, 4);
    },
  });
}

// 22. 小智（神奇宝贝 · 红白绿宝可梦帽+蓝白夹克+绿背包，西主道呼应门卫皮卡丘）
export function buildAshSculpt() {
  return buildAnimeHumanoid('ash', {
    height: 1.46,
    hair: 0x181A20,
    top: 0x2454A6,
    topSh: 0x1A3E82,
    sleeveType: 'short',
    sleeveColor: WHITE,
    gloveColor: 0x269A4C,
    pants: 0x5E82B4,
    shoeColor: 0xD82A2A,
    shoeAccent: WHITE,
    soleColor: WHITE,
  }, {
    torsoExtra(bt) {
      // 黑色内搭竖条 + 白领白肩边 + 金胸袋扣 + 背后鲜绿旅行背包！
      bt.oval(0x1C2028, 0, 0.28, 0.108, 0.046, 0.22, 0.012, 0, 0, 0, 10);
      bt.add(loft([[0.47, 0.130, 0.105], [0.54, 0.112, 0.092]], 18, 0.88), WHITE);
      bt.add(new T.BoxGeometry(0.26, 0.36, 0.15), 0x28964A, 0, 0.28, -0.175);
      bt.add(new T.BoxGeometry(0.24, 0.10, 0.16), 0xF2CA38, 0, 0.38, -0.180);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0x181A20, s);
      // 两侧黑炸鬓角 + 双颊 Z 字小闪电纹
      for (const sd of [-1, 1]) {
        bh.cone(0x181A20, sd * 0.135 * s, 0.15 * s, 0.05 * s, 0.028, 0.085, 0, 0, sd * -0.75, 6);
        bh.tube(0x8A5638, [[sd * 0.075, 0.105, 0.122], [sd * 0.098, 0.100, 0.112]], 0.004, 4, 4);
      }
      // 招牌红白绿宝可梦棒球帽！
      bh.add(loft([[0.205 * s, 0.158 * s, 0.158 * s, 0, -0.006], [0.280 * s, 0.148 * s, 0.148 * s, 0, -0.006], [0.345 * s, 0.095 * s, 0.095 * s, 0, -0.006]], 24, 0.94), 0xDC2626);
      // 正前白面片 + 翠绿折线标 + 鲜红帽檐
      bh.oval(WHITE, 0, 0.268 * s, 0.138 * s, 0.092 * s, 0.052 * s, 0.032 * s, -0.12, 0, 0, 12);
      bh.tube(0x229C4C, [[-0.042, 0.258 * s, 0.162 * s], [0, 0.288 * s, 0.166 * s], [0.042, 0.258 * s, 0.162 * s]], 0.009, 5, 6);
      bh.oval(0xDC2626, 0, 0.212 * s, 0.158 * s, 0.130 * s, 0.016 * s, 0.112 * s, 0.08, 0, 0, 16);
    },
  });
}

// 23. 星马烈（四驱兄弟 · 鲜红炸发+红白衣+脚边音速战神 Sonic Saber，与星马豪双车同飙！）
export function buildRetsuSculpt() {
  const guy = buildAnimeHumanoid('retsu', {
    height: 1.42,
    headScale: 1.10,
    hair: 0xD82424,
    eyeColor: 0x8E2622,
    top: WHITE,
    topSh: 0xE6E8EC,
    sleeveType: 'long',
    sleeveColor: 0xDC2828,
    shorts: true,
    pants: 0x20242E,
    shortsBottom: -0.32,
    sockColor: WHITE,
    sockTop: -0.46,
    shoeColor: 0xDC2828,
    shoeAccent: WHITE,
    soleColor: WHITE,
  }, {
    torsoExtra(bt) {
      // 红火纹胸饰 + 红立领
      bt.add(loft([[0.48, 0.115, 0.098], [0.54, 0.104, 0.088]], 16, 0.88), 0xDC2828);
      bt.oval(0xDC2828, 0, 0.22, 0.110, 0.11, 0.036, 0.012, 0, 0, 0, 10);
    },
    hair(bh, cfg, s) {
      addHairCap(bh, 0xD82424, s);
      // 标志冲天鲜红炸刺发！
      for (const [x, y, z, r, h, rx, ry, rz] of [
        [ 0.15, 0.34, 0.00, 0.056, 0.22, -0.06, 0, -0.88],
        [ 0.18, 0.25, -0.02, 0.050, 0.19, -0.06, 0, -1.18],
        [ 0.06, 0.38, 0.01, 0.052, 0.20, -0.10, 0, -0.42],
        [-0.06, 0.36, -0.01, 0.048, 0.17, -0.12, 0,  0.25],
      ]) {
        bh.cone(0xD82424, x * s, y * s, z * s, r * s, h * s, rx, ry, rz, 6);
      }
      // 额头银框绿镜护目镜
      bh.add(loft([[0.205 * s, 0.148 * s, 0.146 * s, 0, -0.004], [0.252 * s, 0.148 * s, 0.146 * s, 0, -0.004]], 22, 0.92), 0x268846);
      for (const sd of [-1, 1]) {
        bh.add(new T.BoxGeometry(0.086 * s, 0.058 * s, 0.036 * s), 0xE6ECF4, sd * 0.056 * s, 0.232 * s, 0.138 * s, 0, sd * 0.26, 0);
        bh.add(new T.BoxGeometry(0.064 * s, 0.040 * s, 0.016 * s), 0x48D882, sd * 0.056 * s, 0.232 * s, 0.152 * s, 0, sd * 0.26, 0);
      }
    },
  });

  // 专属红白绿【音速战神 Sonic Saber】四驱车贴地疾驰！
  const carPivot = new T.Group();
  carPivot.position.set(-0.16, 0, 0.92);
  guy.root.add(carPivot);
  {
    const bc = new SculptBatch();
    bc.add(
      loftZ([
        [-0.22, 0.125, 0.042, 0, 0.072, 0.72],
        [-0.08, 0.135, 0.058, 0, 0.082, 0.70],
        [ 0.06, 0.120, 0.050, 0, 0.076, 0.72],
        [ 0.20, 0.115, 0.030, 0, 0.056, 0.78],
        [ 0.25, 0.070, 0.018, 0, 0.048, 0.85],
      ], 16, 0.75),
      WHITE
    );
    bc.oval(0x1C202C, 0, 0.126, -0.02, 0.052, 0.034, 0.095, 0, 0, 0, 10);
    bc.add(new T.BoxGeometry(0.26, 0.022, 0.08), 0xDC2626, 0, 0.148, -0.20); // 鲜红大尾翼
    for (const s of [-1, 1]) {
      bc.add(new T.BoxGeometry(0.052, 0.042, 0.16), 0xDC2626, s * 0.115, 0.065, 0.10);
      bc.add(new T.BoxGeometry(0.024, 0.024, 0.24), 0x24A858, s * 0.068, 0.098, 0.02); // 绿色条纹
      for (const wz of [-0.14, 0.14]) {
        const w = new T.CylinderGeometry(0.048, 0.048, 0.038, 12);
        w.rotateZ(Math.PI / 2);
        bc.add(w, 0x1A1C22, s * 0.138, 0.048, wz);
        const h = new T.CylinderGeometry(0.024, 0.024, 0.042, 10);
        h.rotateZ(Math.PI / 2);
        bc.add(h, 0xF5D234, s * 0.138, 0.048, wz);
      }
    }
    bc.mount(carPivot);
  }

  const origUpdate = guy.update;
  guy.update = (t, mode = 'run', phase = 0) => {
    origUpdate(t, mode === 'walk' ? 'run' : mode, phase);
    carPivot.position.x = -0.14 + Math.sin(t * 4.5 + phase) * 0.10;
    carPivot.position.y = Math.abs(Math.sin(t * 28.0 + phase)) * 0.008;
    carPivot.rotation.y = Math.cos(t * 4.5 + phase) * 0.08;
  };
  return guy;
}

// 24. 阿尔冯斯·艾尔利克（钢之炼金术师 · 2.06m 威猛银蓝全身重甲，与爱德华并肩漫步）
export function buildAlphonseSculpt() {
  const ARMOR = 0x8E9AA8;
  const ARMOR_HI = 0xB4C0CE;
  const ARMOR_DK = 0x56606E;
  return buildAnimeHumanoid('alphonse', {
    height: 2.06,
    widthScale: 1.18,
    torsoW: 1.24,
    top: ARMOR,
    topSh: ARMOR_DK,
    sleeveType: 'long',
    sleeveColor: ARMOR,
    gloveColor: ARMOR_DK,
    widePants: true,
    pants: ARMOR,
    bootTop: -0.36,
    shoeColor: ARMOR_DK,
    soleColor: 0x363C46,
    walkFreq: 4.8,
  }, {
    torsoExtra(bt) {
      // 厚重宽阔重甲胸盾 + 超大铆钉双肩甲 + 腰间招牌纯白布垂摆！
      bt.oval(ARMOR_HI, 0, 0.34, 0.06, 0.21, 0.17, 0.13, 0, 0, 0, 14);
      for (const s of [-1, 1]) {
        bt.oval(ARMOR_HI, s * 0.245, 0.45, 0, 0.115, 0.105, 0.115, 0, 0, s * -0.25, 14);
      }
      // 腰间垂落纯白宽布兜裆布
      bt.add(new T.BoxGeometry(0.18, 0.34, 0.032), WHITE, 0, -0.14, 0.118);
      bt.add(new T.BoxGeometry(0.18, 0.34, 0.032), WHITE, 0, -0.14, -0.118);
    },
    head(bh, cfg, headPivot) {
      // 阿尔冯斯招牌骑士铁盔（高脊头顶 + 护颊铁片 + 纯白飘逸头盔长缨 + 暗红微光双眸！）
      bh.addGrad(
        loft([
          [0.00, 0.095, 0.098],
          [0.08, 0.125, 0.128],
          [0.18, 0.130, 0.132],
          [0.27, 0.108, 0.114],
          [0.33, 0.052, 0.064],
        ], 20, 0.80),
        ARMOR_DK, ARMOR_HI, 0.00, 0.33
      );
      // 盔顶高脊与两侧角翼
      bh.add(new T.BoxGeometry(0.026, 0.10, 0.22), ARMOR_HI, 0, 0.32, -0.01);
      // 头盔后顶飘逸纯白长缨！
      bh.tube(WHITE, [[0, 0.34, -0.04], [0, 0.26, -0.18], [0, 0.02, -0.24]], 0.032, 8, 10);
      // 深黑面罩眼缝 + 两点微红暖光小眼
      bh.add(new T.BoxGeometry(0.14, 0.042, 0.032), 0x121418, 0, 0.155, 0.122);
      const eyeB = new SculptBatch();
      for (const s of [-1, 1]) eyeB.oval(0xFF8872, s * 0.042, 0.155, 0.138, 0.014, 0.010, 0.008, 0, 0, 0, 8);
      const em = eyeB.mount(headPivot, false);
      em.material = glowMat;
    },
  });
}

// ============================================================================
// 二、蓬溪中学四级台地校园彩蛋目录与巡游配置（21 位主干道漫步 + 樱木室外篮球场 + 越前龙马网球场）
//    连同蓬中已有 16 位数码宝贝与 4 位神奇宝贝，全校共 43 位童年动漫角色齐聚凤凰山下！
// ============================================================================
export const ANIME_CAMEO_ROSTER = [
  // 1) Tier 1 正门德才广场 · 勤政楼前大道（Y_PLAZA = 2.35，进正门即偶遇！）
  {
    id: 'luffy', name: '蒙奇·D·路飞', series: '海贼王', role: 'walker', place: '正门德才广场南道',
    builder: buildLuffySculpt, route: [[124.0, -30.5], [90.0, -30.5]], speed: 1.85, initT: 0.22,
    lines: [
      '「嘻嘻嘻！压了压草帽——这座背靠凤凰山的学校真宽敞，我要当蓬中探险王！」',
      '「刚才闻到山顶沁馨苑食堂飘来肉香味了，走，一起顺着石梯冲上去干饭！」',
    ],
  },
  {
    id: 'doraemon', name: '哆啦A梦', series: '哆啦A梦', role: 'walker', place: '正门德才广场',
    builder: buildDoraemonSculpt, route: [[92.0, -33.2], [122.0, -33.2]], speed: 1.48, initT: 0.60,
    lines: [
      '「摸了摸四次元口袋——要借竹蜻蜓飞上凤凰山顶看看蓬溪全城，还是去对面零食有鸣找铜锣烧？」',
      '「哪怕时光机不能真的倒流，在 3D 校园里随时也能推开任意门回蓬中看看呀！」',
    ],
  },
  {
    id: 'nobita', name: '野比大雄', series: '哆啦A梦', role: 'walker', place: '正门德才广场',
    builder: buildNobitaSculpt, route: [[92.0, -34.4], [122.0, -34.4]], speed: 1.48, initT: 0.56,
    lines: [
      '「哆啦A梦等等我！蓬溪中学这个四级台地大石梯爬起来好有成就感呀！」',
      '「听说怀昔园状元桥风景特别好，午休去那儿吹吹风肯定不会迟到吧？」',
    ],
  },
  {
    id: 'shinchan', name: '野原新之助', series: '蜡笔小新', role: 'walker', place: '勤政楼东坪广场',
    builder: buildShinchanSculpt, route: [[56.0, -56.0], [82.0, -56.0]], speed: 1.75, initT: 0.35,
    lines: [
      '「喔喔～学苑路对面那家零食有鸣有动感超人小饼干吗？大姐姐要不要一起去逛？」',
      '「动感光波哔哔哔！今天也要在凤凰山下开开心心逛校园哦～」',
    ],
  },

  // 2) Tier 2 跪象路东段 · 文昌大楼前主干道（Y_MID = 5.40）
  {
    id: 'naruto', name: '漩涡鸣人', series: '火影忍者', role: 'walker', place: '文昌大楼前跪象路',
    builder: buildNarutoSculpt, route: [[16.4, -14.0], [16.4, 34.0]], speed: 2.15, initT: 0.25,
    lines: [
      '「这就是蓬溪中学吗！顺着文昌大石梯一路火影跑冲上去，感觉浑身都是查克拉的说！」',
      '「记住按一下步速切到 3× 火影档，和我一起沿着跪象路冲刺吧！」',
    ],
  },
  {
    id: 'sasuke', name: '宇智波佐助', series: '火影忍者', role: 'walker', place: '文昌大楼前跪象路',
    builder: buildSasukeSculpt, route: [[18.6, -14.0], [18.6, 34.0]], speed: 2.15, initT: 0.29,
    lines: [
      '「哼，吊车尾跑那么快小心早读点名迟到。不过文昌楼前的林荫道确实安静。」',
      '「傍晚黄昏的凤凰山轮廓，倒很适合一个人静静看一会儿。」',
    ],
  },
  {
    id: 'conan', name: '江户川柯南', series: '名侦探柯南', role: 'walker', place: '跪象路东段北',
    builder: buildConanSculpt, route: [[17.5, -100.0], [17.5, -62.0]], speed: 1.60, initT: 0.45,
    lines: [
      '「推了推眼镜——从 1014 年北宋学宫到 1924 年西街老校，勤政楼校史馆里藏着百年真相！」',
      '「真相只有一个！校园里还藏着 18 件跑酷纪念物和 10 位向导，你能全找齐吗？」',
    ],
  },
  {
    id: 'goku', name: '孙悟空', series: '龙珠', role: 'walker', place: '体育馆西文体路',
    builder: buildGokuSculpt, route: [[-40.5, 66.0], [-40.5, 102.0]], speed: 2.05, initT: 0.42,
    lines: [
      '「嘿！我是悟空！这四级台地斜坡练体能真不错，楼上篮球场和下边 400 米操场都超热闹！」',
      '「练完一圈肚子好饿呀，沁馨苑食堂今晚有大碗面吗？」',
    ],
  },
  {
    id: 'ultraman', name: '初代奥特曼', series: '奥特曼', role: 'walker', place: '体育馆西文体路',
    builder: buildUltramanSculpt, route: [[-42.8, 102.0], [-42.8, 66.0]], speed: 1.65, initT: 0.20,
    lines: [
      '「胸前指示灯闪着清澈蓝光——守护凤凰山下的宁静校园，愿每位蓬中学子心怀微光！」',
      '「马鞍波浪体育馆的银白屋顶，在阳光下像宇宙飞船一样闪耀。」',
    ],
  },

  // 3) Tier 2 跪象路北环 90m 笔直大道（Y_MID = 5.40，双四驱车飙车绝佳直道！）
  {
    id: 'go_seiba', name: '星马豪', series: '四驱兄弟', role: 'walker', place: '跪象路北环直道',
    builder: buildGoSeibaSculpt, route: [[-60.0, -110.2], [12.0, -110.2]], speed: 2.75, initT: 0.30, mode: 'run',
    lines: [
      '「冲啊！旋风冲锋龙卷风！跪象路北环这条 90 米大直道简直是天生的四驱车赛道！」',
      '「小烈别拦我，我要一直冲到天象馆门口！」',
    ],
  },
  {
    id: 'retsu', name: '星马烈', series: '四驱兄弟', role: 'walker', place: '跪象路北环直道',
    builder: buildRetsuSculpt, route: [[-60.0, -112.0], [12.0, -112.0]], speed: 2.75, initT: 0.24, mode: 'run',
    lines: [
      '「小豪跑慢点，前方斜坡弯道要稳住！音速战神最擅长弯道贴地过弯了！」',
      '「在凤凰山麓林荫道上追着四驱车奔跑，就是放学后最快乐的时光！」',
    ],
  },
  {
    id: 'saitama', name: '埼玉', series: '一拳超人', role: 'walker', place: '跪象路南西直道',
    builder: buildSaitamaSculpt, route: [[-94.0, 56.5], [-156.0, 56.5]], speed: 1.48, initT: 0.55,
    lines: [
      '「每天 100 个俯卧撑、100 个仰卧起坐，再顺着蓬中四级台地爬坡跑十公里，你也能变强。」',
      '「对了，学苑路对面零食有鸣今天有没有特价大促销？」',
    ],
  },
  {
    id: 'tanjiro', name: '灶门炭治郎', series: '鬼灭之刃', role: 'walker', place: '跪象路南西直道',
    builder: buildTanjiroSculpt, route: [[-156.0, 59.4], [-94.0, 59.4]], speed: 1.78, initT: 0.45,
    lines: [
      '「这里的空气里有淡淡的草木香和粉笔味，是一座非常温柔的校园呢！」',
      '「无论遇到多陡的台阶，调整好呼吸一步一步向上走，一定能到达山顶的！」',
    ],
  },
  {
    id: 'nezuko', name: '灶门祢豆子', series: '鬼灭之刃', role: 'walker', place: '跪象路南西直道',
    builder: buildNezukoSculpt, route: [[-156.0, 60.6], [-94.0, 60.6]], speed: 1.78, initT: 0.41,
    lines: [
      '「唔唔～（祢豆子眨着粉红大眼睛开心地点点头，正陪着哥哥一起散步！）」',
      '「春樱飘花和冬雪夜景的时候，她最喜欢在灯笼暖光下慢慢溜达。」',
    ],
  },

  // 4) Tier 3 书案路与英才路（Y_AUX = 9.00：明谦/文杰/逸夫楼、新综合楼与篮球场西侧）
  {
    id: 'yugi', name: '武藤游戏', series: '游戏王', role: 'walker', place: '书案路南段',
    builder: buildYugiSculpt, route: [[-93.8, 4.0], [-93.8, 48.0]], speed: 1.68, initT: 0.25,
    lines: [
      '「我的回合，抽卡！只要相信羁绊与回忆，这所校园里的每一次重逢都是奇迹！」',
      '「明谦楼和文杰楼之间那座明黄弧面楼梯塔，辨识度简直拉满。」',
    ],
  },
  {
    id: 'edward', name: '爱德华·艾尔利克', series: '钢之炼金术师', role: 'walker', place: '英才路 · 新综合楼前',
    builder: buildEdwardSculpt, route: [[-134.8, 70.0], [-134.8, 126.0]], speed: 1.72, initT: 0.35,
    lines: [
      '「别叫我小豆丁！明谦文杰实验楼里的物理化学课，跟炼金术的等价交换挺像的嘛！」',
      '「阿尔，快看那边四片红绿篮球场，有人正在疯狂打球呢！」',
    ],
  },
  {
    id: 'alphonse', name: '阿尔冯斯·艾尔利克', series: '钢之炼金术师', role: 'walker', place: '英才路 · 新综合楼前',
    builder: buildAlphonseSculpt, route: [[-137.0, 70.0], [-137.0, 126.0]], speed: 1.72, initT: 0.31,
    lines: [
      '「哥哥冷静点～刚才我在沁馨苑食堂门口看到一只超可爱的橘猫呢！」',
      '「2025 年刚投用的新综合楼和三苑公寓真气派，吹着高台晚风好舒服。」',
    ],
  },
  {
    id: 'inuyasha', name: '犬夜叉', series: '犬夜叉', role: 'walker', place: '书案路北段 · 怀昔园旁',
    builder: buildInuyashaSculpt, route: [[-93.8, -104.0], [-93.8, -74.0]], speed: 1.86, initT: 0.42,
    lines: [
      '「切，凤凰山林海里的风味道还真熟悉，害得我都想跳上屋顶看夕阳了！」',
      '「喂戈薇，怀昔园里那座红砖老校门看着挺有年代感的嘛！」',
    ],
  },
  {
    id: 'kagome', name: '日暮戈薇', series: '犬夜叉', role: 'walker', place: '书案路北段 · 怀昔园旁',
    builder: buildKagomeSculpt, route: [[-96.2, -104.0], [-96.2, -74.0]], speed: 1.86, initT: 0.38,
    lines: [
      '「犬夜叉不可以跳上教学楼屋顶啦！坐下——开玩笑的，一起去状元桥看锦鲤吧！」',
      '「穿起绿色水手服走在林荫道上，就像回到自己中学时代的放学傍晚。」',
    ],
  },

  // 5) Tier 4 环溪路高台 · 沁馨苑食堂门口 & 三苑宿舍大道（Y_LIFE = 14.20）
  {
    id: 'maoxing', name: '刘昴星（小当家）', series: '中华小当家', role: 'walker', place: '沁馨苑食堂门前大道',
    builder: buildMaoxingSculpt, route: [[-164.0, -118.5], [-200.0, -118.5]], speed: 1.76, initT: 0.38,
    lines: [
      '「料理是带给人们幸福的东西！全校海拔最高的沁馨苑食堂，飘着让人幸福的川味烟火气！」',
      '「爬完书案路大长坡来一碗热腾腾的回锅肉盖饭，揭开碗盖仿佛都在发光！」',
    ],
  },
  {
    id: 'ash', name: '小智', series: '精灵宝可梦', role: 'walker', place: '环溪路西段 · 三苑宿舍大道',
    builder: buildAshSculpt, route: [[-210.0, -68.0], [-210.0, 26.0]], speed: 1.82, initT: 0.45,
    lines: [
      '「就决定是你了！皮卡丘正守在正门德才广场，妙蛙种子和杰尼龟在怀昔园，小火龙在零食有鸣门口！」',
      '「集齐全部童年奇遇伙伴，再去正门来一场全员大合影吧！」',
    ],
  },

  // 6) 专属球场实战彩蛋：樱木花道（室外篮球场东北片） & 越前龙马（400米田径场南红塑胶D区网球场）！
  {
    id: 'sakuragi', name: '樱木花道', series: '灌篮高手', role: 'bball', place: 'Tier 3 室外红绿篮球场',
    builder: buildSakuragiSculpt,
    lines: [
      '「哈哈哈！天才樱木花道驾到！左手只是辅助，看我在蓬中室外球场来一记百发百中跳投！」',
      '「控制篮板球的人就能控制比赛！下课铃一响，这四片红绿球场就是我们的主场！」',
    ],
  },
  {
    id: 'ryoma', name: '越前龙马', series: '网球王子', role: 'tennis', place: '400米田径场南红区网球场',
    builder: buildRyomaSculpt,
    lines: [
      '「压低帽檐——你还差得远呢！接得住我这记外旋发球吗？」',
      '「这片 400 米大操场的红塑胶半圆区视野真开阔，放学后刚好加练一组底线抽击。」',
    ],
  },
];

// 创建一颗带黑色经典接缝纹路的立体橙红篮球（0 纹理！）
function buildDetailedBasketball() {
  const g = new T.Group();
  const b = new SculptBatch();
  b.oval(0xE86A22, 0, 0, 0, 0.145, 0.145, 0.145, 0, 0, 0, 14);
  const seam1 = new T.TorusGeometry(0.146, 0.007, 5, 20);
  b.add(seam1, INK);
  const seam2 = new T.TorusGeometry(0.146, 0.007, 5, 20);
  b.add(seam2, INK, 0, 0, 0, Math.PI / 2, 0, 0);
  const seam3 = new T.TorusGeometry(0.146, 0.007, 5, 20);
  b.add(seam3, INK, 0, 0, 0, 0, Math.PI / 2, 0);
  b.mount(g, true);
  return g;
}

// 创建 400 米田径场南红塑胶半圆区专属迷你网球场（纯几何合批 0 新增纹理：绿色网球网 + 白色边线 + 青学蓝白自动发球机 + 荧光黄绿网球）
function buildTennisCourtSet() {
  const group = new T.Group();
  group.name = 'anime_tennis_court';
  const b = new SculptBatch();
  // 白色标准网球场地边线（东西长 7.6m，南北宽 4.4m，严丝合缝落入 400m 田径场南红塑胶 D 区内不压跑道、不撞球门！）
  const lineH = 0.014;
  const lineW = 0.065;
  b.add(new T.BoxGeometry(7.6, lineH, lineW), WHITE, 0, lineH / 2, -2.2);
  b.add(new T.BoxGeometry(7.6, lineH, lineW), WHITE, 0, lineH / 2,  2.2);
  b.add(new T.BoxGeometry(lineW, lineH, 4.4), WHITE, -3.8, lineH / 2, 0);
  b.add(new T.BoxGeometry(lineW, lineH, 4.4), WHITE,  3.8, lineH / 2, 0);
  b.add(new T.BoxGeometry(lineW, lineH, 4.4), WHITE, -1.9, lineH / 2, 0);
  b.add(new T.BoxGeometry(lineW, lineH, 4.4), WHITE,  1.9, lineH / 2, 0);
  b.add(new T.BoxGeometry(3.8, lineH, lineW), WHITE, 0, lineH / 2, 0);

  // 居中低矮网球网（x = 0，南北长 4.8m，高 0.94m）
  for (const pz of [-2.42, 2.42]) {
    b.add(new T.CylinderGeometry(0.046, 0.050, 1.00, 8), 0x1E5438, 0, 0.50, pz);
    b.oval(0xD8DCE4, 0, 1.01, pz, 0.052, 0.030, 0.052, 0, 0, 0, 8);
  }
  b.add(new T.BoxGeometry(0.042, 0.090, 4.84), WHITE, 0, 0.90, 0);
  for (let zi = -2.1; zi <= 2.15; zi += 0.30) {
    b.add(new T.BoxGeometry(0.014, 0.82, 0.014), 0x1D4A34, 0, 0.45, zi);
  }
  for (const ny of [0.14, 0.34, 0.54, 0.74]) {
    b.add(new T.BoxGeometry(0.014, 0.014, 4.80), 0x1D4A34, 0, ny, 0);
  }

  // 西端底线青学蓝白自动发球机（x = -3.35，面向东侧龙马吐球！）
  b.add(new T.BoxGeometry(0.54, 0.60, 0.48), 0x224888, -3.35, 0.35, 0);
  b.add(new T.BoxGeometry(0.56, 0.14, 0.50), WHITE,    -3.35, 0.70, 0);
  b.add(new T.BoxGeometry(0.60, 0.12, 0.54), 0x20242A, -3.35, 0.06, 0);
  b.add(new T.CylinderGeometry(0.22, 0.17, 0.24, 10), 0x2C3442, -3.35, 0.86, 0);
  for (const [bx, bz] of [[-0.08, -0.06], [0.06, -0.05], [0, 0.07], [-0.06, 0.05], [0.08, 0.06]]) {
    b.oval(0xD8F236, -3.35 + bx, 0.94, bz, 0.046, 0.046, 0.046, 0, 0, 0, 8);
  }
  const nozzle = new T.CylinderGeometry(0.072, 0.080, 0.20, 10);
  nozzle.rotateZ(Math.PI / 2);
  b.add(nozzle, 0x1B1E24, -3.02, 0.54, 0);

  b.mount(group, true);

  // 荧光黄绿立体网球
  const ball = new T.Group();
  const bb = new SculptBatch();
  bb.oval(0xDDF632, 0, 0, 0, 0.072, 0.072, 0.072, 0, 0, 0, 12);
  bb.add(new T.TorusGeometry(0.073, 0.006, 5, 16), WHITE, 0, 0, 0, 0.4, 0.4, 0);
  const ballMesh = bb.mount(ball, false);
  ballMesh.material = glowMat;
  group.add(ball);

  return { group, ball };
}

// ============================================================================
// 三、蓬溪中学热门动漫主角彩蛋统一管理器
// ============================================================================
export class PengxiAnimeCameos {
  constructor(ctx) {
    this.campus = ctx.campus;
    this.isBlockedFn = ctx.isBlocked || (() => false);
    this.groundYAtFn = ctx.groundYAt || (() => 0.55);
    this.getWeatherFn = ctx.getWeather || (() => 'sunny');
    this.enabled = ctx.initialEnabled !== undefined ? Boolean(ctx.initialEnabled) : true;

    this.rootGroup = new T.Group();
    this.rootGroup.name = 'pengxi_anime_cameos_root';
    this.rootGroup.userData.noBatch = true;
    if (this.campus) this.campus.add(this.rootGroup);

    this.actors = [];
    this.sakuragiActor = null;
    this.sakuragiBall = null;
    this.ryomaActor = null;
    this.tennisCourtSet = null;

    this._buildAll();
    this.setEnabled(this.enabled);
  }

  _buildAll() {
    for (let i = 0; i < ANIME_CAMEO_ROSTER.length; i++) {
      const def = ANIME_CAMEO_ROSTER[i];
      const built = def.builder();
      this.rootGroup.add(built.root);

      if (def.role === 'bball') {
        // 蓬溪中学 Tier 3 室外四片红绿篮球场东北片（台面顶 y = Y_AUX + 0.15 = 9.15）
        // 西篮架在 x=-89, dir=+1 -> 篮圈 (-87.46, 12.18, 88.0)；东篮架在 x=-62, dir=-1 -> 篮圈 (-63.54, 12.18, 88.0)
        const courtY = 9.15;
        const rimY = 12.18;
        const cz = 88.0;
        built.root.position.set(-78.5, courtY, cz + 0.6);
        built.root.rotation.y = -Math.PI * 0.5;
        this.sakuragiBall = buildDetailedBasketball();
        this.sakuragiBall.position.set(-79.0, courtY + 0.6, cz + 0.6);
        this.rootGroup.add(this.sakuragiBall);
        this.sakuragiActor = {
          def,
          built,
          courtY,
          rimY,
          cz,
          westRimX: -87.46,
          eastRimX: -63.54,
          attackSide: -1,
          phaseT: 0,
          cycleDur: 6.4,
          startX: -72.0,
          startZ: cz - 2.6,
          shootX: -82.6,
          shootZ: cz + 1.0,
          ballStart: new T.Vector3(),
          rimTarget: new T.Vector3(-87.46, rimY, cz),
          curX: -78.5,
          curZ: cz + 0.6,
          curYaw: -Math.PI * 0.5,
          lineIdx: 0,
        };
        this.actors.push(this.sakuragiActor);
      } else if (def.role === 'tennis') {
        // 蓬溪中学 400 米标准田径场南红塑胶半圆 D 区（中心 x=100.0, z=144.2, 台面顶 y=0.73，避开南足球门 z=133 与南弯道内跑道 z=154.7！）
        const courtY = 0.73;
        const cx = 100.0;
        const cz = 144.2;
        this.tennisCourtSet = buildTennisCourtSet();
        this.tennisCourtSet.group.position.set(cx, courtY, cz);
        this.rootGroup.add(this.tennisCourtSet.group);
        built.root.position.set(cx + 2.75, courtY, cz);
        built.root.rotation.y = -Math.PI * 0.5;
        this.ryomaActor = {
          def,
          built,
          cx,
          cz,
          courtY,
          phaseT: 0,
          rallyIdx: 0,
          cycleDur: 4.2,
          curX: cx + 2.75,
          curZ: cz,
          curYaw: -Math.PI * 0.5,
          lineIdx: 0,
        };
        this.actors.push(this.ryomaActor);
      } else {
        const [p0, p1] = def.route;
        const t0 = def.initT ?? 0.3;
        const x = p0[0] + (p1[0] - p0[0]) * t0;
        const z = p0[1] + (p1[1] - p0[1]) * t0;
        const y = this.groundYAtFn(x, z);
        const yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
        built.root.position.set(x, y, z);
        built.root.rotation.y = yaw;
        this.actors.push({
          def,
          built,
          x,
          z,
          yaw,
          dir: 1,
          p0,
          p1,
          speed: def.speed || 1.75,
          phase: i * 1.13,
          walkMode: def.mode || 'walk',
          lineIdx: 0,
        });
      }
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    this.rootGroup.visible = this.enabled;
    return this.enabled;
  }

  getActor(id) {
    return this.actors.find((a) => a.def.id === id) || null;
  }

  getActorPosition(id) {
    const a = this.getActor(id);
    if (!a) return null;
    const p = a.built.root.position;
    return { x: p.x, y: p.y, z: p.z, yaw: a.built.root.rotation.y, actor: a };
  }

  getNearby(pos, maxDist = 5.4) {
    if (!this.enabled || !pos) return null;
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      if (!a.built.root.visible) continue;
      const p = a.built.root.position;
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      const dy = Math.abs((pos.y ?? p.y) - p.y);
      if (dy < 3.2 && d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    return best && bestDist <= maxDist ? { actor: best, dist: bestDist } : null;
  }

  _updateRyoma(dt, animSec) {
    const ry = this.ryomaActor;
    if (!ry || !this.tennisCourtSet) return;
    const isBadWeather = this.getWeatherFn() === 'rain' || this.getWeatherFn() === 'snow';
    const vis = this.enabled && !isBadWeather;
    ry.built.root.visible = vis;
    this.tennisCourtSet.group.visible = vis;
    if (!vis) return;

    ry.phaseT += dt;
    if (ry.phaseT >= ry.cycleDur) {
      ry.phaseT -= ry.cycleDur;
      ry.rallyIdx = (ry.rallyIdx + 1) % 3;
    }

    const t = ry.phaseT;
    const ball = this.tennisCourtSet.ball;
    const targetZ = ry.rallyIdx === 0 ? -1.15 : (ry.rallyIdx === 1 ? 1.15 : 0.12);
    const hitX = ry.rallyIdx === 2 ? 3.20 : 2.65;

    if (ry.rallyIdx === 2) {
      if (t < 1.0) {
        const u = t / 1.0;
        const nx = ry.cx + 3.2 + (hitX - 3.2) * u;
        const nz = ry.cz + (targetZ - (ry.curZ - ry.cz)) * Math.min(1, dt * 6);
        ry.curX = nx; ry.curZ = nz;
        ry.curYaw = -Math.PI * 0.5;
        ry.built.root.position.set(nx, ry.courtY, nz);
        ry.built.root.rotation.y = ry.curYaw;
        ry.built.poseTennis(animSec, 'move', 0, 0);
        ball.position.set(hitX - 0.35, 0.92 + Math.abs(Math.sin(t * 7)) * 0.18, targetZ + 0.15);
      } else if (t < 1.95) {
        const u = (t - 1.0) / 0.95;
        const jumpH = Math.sin(u * Math.PI) * 0.42;
        ry.built.root.position.set(ry.cx + hitX, ry.courtY, ry.cz + targetZ);
        ry.built.root.rotation.y = -Math.PI * 0.5;
        ry.built.poseTennis(animSec, 'serve', u, jumpH);
        if (u < 0.52) {
          const toss = u / 0.52;
          ball.position.set(hitX - 0.25, 1.05 + Math.sin(toss * Math.PI * 0.85) * 1.45, targetZ);
        } else {
          const f = (u - 0.52) / 0.48;
          const bx = (hitX - 0.25) + (-2.4 - (hitX - 0.25)) * f;
          const by = 2.15 * (1 - f) + 0.08 * f + Math.sin(f * Math.PI) * 0.45;
          ball.position.set(bx, Math.max(0.08, by), targetZ * (1 - f) - 0.9 * f);
        }
      } else {
        const f = Math.min(1, (t - 1.95) / 1.4);
        const bx = -2.4 - 1.8 * f;
        const by = 0.08 + Math.sin(f * Math.PI) * 1.48;
        const bz = -0.9 - 1.15 * f;
        ball.position.set(bx, by, bz);
        ry.curX += (ry.cx + 3.1 - ry.curX) * Math.min(1, dt * 4);
        ry.curZ += (ry.cz - ry.curZ) * Math.min(1, dt * 4);
        ry.built.root.position.set(ry.curX, ry.courtY, ry.curZ);
        ry.built.root.rotation.y = -Math.PI * 0.5;
        ry.built.poseTennis(animSec, 'move', 0, 0);
      }
      return;
    }

    if (t < 1.55) {
      const u = t / 1.55;
      if (u < 0.72) {
        const f = u / 0.72;
        const bx = -2.95 + (1.85 - (-2.95)) * f;
        const by = 0.54 * (1 - f) + 0.08 * f + Math.sin(f * Math.PI) * 1.48;
        const bz = targetZ * f;
        ball.position.set(bx, by, bz);
      } else {
        const f = (u - 0.72) / 0.28;
        const bx = 1.85 + ((hitX - 0.35) - 1.85) * f;
        const by = 0.08 + Math.sin(f * Math.PI * 0.65) * 0.92;
        ball.position.set(bx, by, targetZ);
      }
      ry.curX += (ry.cx + hitX - ry.curX) * Math.min(1, dt * 6.5);
      ry.curZ += (ry.cz + targetZ - ry.curZ) * Math.min(1, dt * 6.5);
      ry.built.root.position.set(ry.curX, ry.courtY, ry.curZ);
      ry.built.root.rotation.y = -Math.PI * 0.5;
      ry.built.poseTennis(animSec, 'move', 0, 0);
    } else if (t < 2.30) {
      const u = (t - 1.55) / 0.75;
      ry.built.root.position.set(ry.cx + hitX, ry.courtY, ry.cz + targetZ);
      ry.built.root.rotation.y = -Math.PI * 0.5;
      ry.built.poseTennis(animSec, ry.rallyIdx === 0 ? 'forehand' : 'backhand', u, 0);
      if (u < 0.35) {
        ball.position.set(hitX - 0.35, 0.96, targetZ);
      } else {
        const f = (u - 0.35) / 0.65;
        const bx = (hitX - 0.35) + (-0.8 - (hitX - 0.35)) * f;
        const by = 0.96 + Math.sin(f * Math.PI * 0.6) * 0.85;
        const bz = targetZ * (1 - f * 0.75);
        ball.position.set(bx, by, bz);
      }
    } else {
      const f = Math.min(1, (t - 2.30) / 1.55);
      const bx = -0.8 + (-3.95 - (-0.8)) * f;
      const by = f < 0.6 ? (1.42 * (1 - f / 0.6) + 0.08 * (f / 0.6)) : (0.08 + Math.sin(((f - 0.6) / 0.4) * Math.PI) * 0.72);
      const bz = targetZ * 0.25 * (1 - f) - targetZ * 0.45 * f;
      ball.position.set(bx, Math.max(0.08, by), bz);
      ry.curX += (ry.cx + 3.1 - ry.curX) * Math.min(1, dt * 4.5);
      ry.curZ += (ry.cz - ry.curZ) * Math.min(1, dt * 4.5);
      ry.built.root.position.set(ry.curX, ry.courtY, ry.curZ);
      ry.built.root.rotation.y = -Math.PI * 0.5;
      ry.built.poseTennis(animSec, 'move', 0, 0);
    }
  }

  _updateSakuragi(dt, animSec) {
    const sk = this.sakuragiActor;
    if (!sk || !this.sakuragiBall) return;
    const isBadWeather = this.getWeatherFn() === 'rain' || this.getWeatherFn() === 'snow';
    const vis = this.enabled && !isBadWeather;
    sk.built.root.visible = vis;
    this.sakuragiBall.visible = vis;
    if (!vis) return;

    sk.phaseT += dt;
    if (sk.phaseT >= sk.cycleDur) {
      sk.phaseT -= sk.cycleDur;
      sk.attackSide = -sk.attackSide;
      if (sk.attackSide < 0) {
        sk.startX = -71.5; sk.startZ = sk.cz - 2.4;
        sk.shootX = -82.4; sk.shootZ = sk.cz + 1.0;
        sk.rimTarget.set(sk.westRimX, sk.rimY, sk.cz);
      } else {
        sk.startX = -79.5; sk.startZ = sk.cz + 2.4;
        sk.shootX = -68.6; sk.shootZ = sk.cz - 1.0;
        sk.rimTarget.set(sk.eastRimX, sk.rimY, sk.cz);
      }
    }

    const t = sk.phaseT;
    const courtY = sk.courtY;
    const ball = this.sakuragiBall;

    if (t < 2.8) {
      const u = t / 2.8;
      const ease = u * u * (3 - 2 * u);
      const zig = Math.sin(u * Math.PI * 2.0) * 1.15;
      const nx = sk.startX + (sk.shootX - sk.startX) * ease;
      const nz = sk.startZ + (sk.shootZ - sk.startZ) * ease + zig;
      const dx = nx - sk.curX, dz = nz - sk.curZ;
      if (Math.hypot(dx, dz) > 0.002) {
        sk.curYaw = Math.atan2(dx, dz);
      }
      sk.curX = nx;
      sk.curZ = nz;
      sk.built.root.position.set(nx, courtY, nz);
      sk.built.root.rotation.y = sk.curYaw;
      sk.built.poseBasketball(animSec, 'dribble', 0);

      const fwdX = Math.sin(sk.curYaw), fwdZ = Math.cos(sk.curYaw);
      const rightX = -fwdZ, rightZ = fwdX;
      const bounce = Math.abs(Math.sin(animSec * 6.6));
      ball.position.set(
        nx + fwdX * 0.36 + rightX * 0.32,
        courtY + 0.145 + bounce * 0.78,
        nz + fwdZ * 0.36 + rightZ * 0.32
      );
      ball.rotation.x += dt * 7.5;
    } else if (t < 3.65) {
      const u = (t - 2.8) / 0.85;
      const rimYaw = Math.atan2(sk.rimTarget.x - sk.shootX, sk.rimTarget.z - sk.shootZ);
      sk.curYaw = rimYaw;
      sk.curX = sk.shootX;
      sk.curZ = sk.shootZ;
      const jumpH = Math.sin(u * Math.PI) * 0.52;
      sk.built.root.position.set(sk.curX, courtY, sk.curZ);
      sk.built.root.rotation.y = rimYaw;
      sk.built.poseBasketball(animSec, 'shoot', jumpH);

      const fwdX = Math.sin(rimYaw), fwdZ = Math.cos(rimYaw);
      const releaseX = sk.curX + fwdX * 0.24;
      const releaseY = courtY + 1.88 + jumpH;
      const releaseZ = sk.curZ + fwdZ * 0.24;

      if (u < 0.42) {
        ball.position.set(releaseX, releaseY, releaseZ);
        sk.ballStart.set(releaseX, releaseY, releaseZ);
      } else {
        const f = (t - (2.8 + 0.85 * 0.42)) / 0.92;
        const cf = Math.min(1, Math.max(0, f));
        const bx = sk.ballStart.x + (sk.rimTarget.x - sk.ballStart.x) * cf;
        const bz = sk.ballStart.z + (sk.rimTarget.z - sk.ballStart.z) * cf;
        const by = sk.ballStart.y + (sk.rimTarget.y - sk.ballStart.y) * cf + Math.sin(cf * Math.PI) * 1.48;
        ball.position.set(bx, by, bz);
        ball.rotation.x -= dt * 11.0;
      }
    } else if (t < 4.55) {
      const f = (t - (2.8 + 0.85 * 0.42)) / 0.92;
      if (f <= 1.0) {
        const bx = sk.ballStart.x + (sk.rimTarget.x - sk.ballStart.x) * f;
        const bz = sk.ballStart.z + (sk.rimTarget.z - sk.ballStart.z) * f;
        const by = sk.ballStart.y + (sk.rimTarget.y - sk.ballStart.y) * f + Math.sin(f * Math.PI) * 1.48;
        ball.position.set(bx, by, bz);
      } else {
        const dropU = Math.min(1, (t - 4.08) / 0.47);
        const dropY = sk.rimTarget.y - (sk.rimTarget.y - (courtY + 0.145)) * (dropU * dropU);
        ball.position.set(sk.rimTarget.x + (sk.attackSide < 0 ? 0.35 : -0.35) * dropU, Math.max(courtY + 0.145, dropY), sk.rimTarget.z);
      }
      ball.rotation.x -= dt * 9.0;

      const runU = (t - 3.65) / 0.90;
      const rebX = sk.rimTarget.x + (sk.attackSide < 0 ? 1.85 : -1.85);
      const rebZ = sk.rimTarget.z + (sk.attackSide < 0 ? 0.75 : -0.75);
      const nx = sk.shootX + (rebX - sk.shootX) * runU;
      const nz = sk.shootZ + (rebZ - sk.shootZ) * runU;
      sk.curYaw = Math.atan2(rebX - sk.shootX, rebZ - sk.shootZ);
      sk.curX = nx; sk.curZ = nz;
      sk.built.root.position.set(nx, courtY, nz);
      sk.built.root.rotation.y = sk.curYaw;
      sk.built.poseBasketball(animSec, 'run', 0);
    } else {
      const u = (t - 4.55) / (sk.cycleDur - 4.55);
      const nextStartX = sk.attackSide < 0 ? -79.5 : -71.5;
      const nextStartZ = sk.attackSide < 0 ? sk.cz + 2.4 : sk.cz - 2.4;
      const rebX = sk.rimTarget.x + (sk.attackSide < 0 ? 1.85 : -1.85);
      const rebZ = sk.rimTarget.z + (sk.attackSide < 0 ? 0.75 : -0.75);
      const nx = rebX + (nextStartX - rebX) * u;
      const nz = rebZ + (nextStartZ - rebZ) * u;
      const dx = nx - sk.curX, dz = nz - sk.curZ;
      if (Math.hypot(dx, dz) > 0.002) sk.curYaw = Math.atan2(dx, dz);
      sk.curX = nx; sk.curZ = nz;
      sk.built.root.position.set(nx, courtY, nz);
      sk.built.root.rotation.y = sk.curYaw;
      sk.built.poseBasketball(animSec, 'dribble', 0);

      const fwdX = Math.sin(sk.curYaw), fwdZ = Math.cos(sk.curYaw);
      const rightX = -fwdZ, rightZ = fwdX;
      const bounce = Math.abs(Math.sin(animSec * 6.6));
      ball.position.set(
        nx + fwdX * 0.36 + rightX * 0.32,
        courtY + 0.145 + bounce * 0.72,
        nz + fwdZ * 0.36 + rightZ * 0.32
      );
      ball.rotation.x += dt * 7.5;
    }
  }

  update(dt, animSec) {
    if (!this.enabled) return;
    const sdt = Math.min(0.06, Math.max(0, dt));

    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      if (a.def.role === 'bball') {
        this._updateSakuragi(sdt, animSec);
        continue;
      }
      if (a.def.role === 'tennis') {
        this._updateRyoma(sdt, animSec);
        continue;
      }
      const target = a.dir > 0 ? a.p1 : a.p0;
      const dx = target[0] - a.x;
      const dz = target[1] - a.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.35) {
        a.dir = -a.dir;
      } else if (sdt > 0) {
        const step = Math.min(dist, a.speed * sdt);
        const nx = a.x + (dx / dist) * step;
        const nz = a.z + (dz / dist) * step;
        if (this.isBlockedFn(nx, nz, 0.32)) {
          a.dir = -a.dir;
        } else {
          a.x = nx;
          a.z = nz;
          const goalYaw = Math.atan2(dx, dz);
          const diff = Math.atan2(Math.sin(goalYaw - a.yaw), Math.cos(goalYaw - a.yaw));
          a.yaw += diff * Math.min(1, sdt * 8.0);
        }
      }

      const y = this.groundYAtFn(a.x, a.z);
      a.built.root.position.set(a.x, y, a.z);
      a.built.root.rotation.y = a.yaw;
      a.built.update(animSec, a.walkMode, a.phase);
    }
  }

  getSnapshot() {
    return {
      enabled: this.enabled,
      count: this.actors.length,
      actors: this.actors.map((a) => {
        const pos = a.built.root.position;
        return {
          id: a.def.id,
          name: a.def.name,
          series: a.def.series,
          role: a.def.role,
          place: a.def.place,
          visible: a.built.root.visible,
          x: Number(pos.x.toFixed(2)),
          y: Number(pos.y.toFixed(2)),
          z: Number(pos.z.toFixed(2)),
          yaw: Number(a.built.root.rotation.y.toFixed(2)),
          blocked: a.def.role === 'walker' ? this.isBlockedFn(pos.x, pos.z, 0.32) : false,
        };
      }),
    };
  }
}
