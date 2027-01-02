// 蓬溪中学 · 决斗观战模式 数据驱动角色注册系统
// 保留原校园 12 只角色 + 统一加载 assets/duel/roster.json 中的 GLB 角色（阿尔宙斯、奥米加兽及后续扩展角色）

import { POKEMON_LANDMARKS, buildPokemonSculpt } from '../pokemon-cast.js?v=34';
import { DIGIMON_PAIRS, buildDigimonPartner } from '../digimon-cast.js?v=34';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DuelAnimationController } from './animation-controller.js?v=36';
import { disposeObjectTree } from './performance-manager.js?v=36';

export const palette = {
  spark: 0xffd23f,
  fire: 0xff5a2c,
  ice: 0x45c8ff,
  leaf: 0x57eb88,
  rose: 0xff6eb4,
  wind: 0xb89cff,
  gold: 0xffd25a,
  blue: 0x3ee2ff,
};

const BUILTIN_KITS = {
  pikachu:    { element: 'spark', powerTier: 3, tierLabel: '二阶王牌 · 校园伙伴', moves: ['电光一闪', '电球', '十万伏特'], skills: [
    { name: '电光一闪', type: 'dash', role: 'melee' }, { name: '铁尾连击', type: 'combo', role: 'melee' },
    { name: '电球', type: 'orb', role: 'ranged' }, { name: '打雷天降', type: 'skyfall', role: 'ranged' },
    { name: '十万伏特', type: 'ultimate', role: 'ultimate' },
  ] },
  charmander: { element: 'fire', powerTier: 2, tierLabel: '初始一阶 · 校园伙伴', moves: ['火焰爪', '火花', '喷射火焰'], skills: [
    { name: '火焰爪', type: 'slash', role: 'melee' }, { name: '火花连射', type: 'orb', role: 'ranged' },
    { name: '火焰旋涡', type: 'shockwave', role: 'melee' }, { name: '喷射火焰', type: 'ultimate', role: 'ultimate' },
  ] },
  bulbasaur:  { element: 'leaf', powerTier: 2, tierLabel: '初始一阶 · 校园伙伴', moves: ['藤鞭', '飞叶快刀', '日光束'], skills: [
    { name: '藤鞭突击', type: 'dash', role: 'melee' }, { name: '飞叶快刀', type: 'orb', role: 'ranged' },
    { name: '青草护盾', type: 'shield', role: 'defense' }, { name: '日光束', type: 'ultimate', role: 'ultimate' },
  ] },
  squirtle:   { element: 'ice', powerTier: 2, tierLabel: '初始一阶 · 校园伙伴', moves: ['水流喷射', '水之波动', '水炮'], skills: [
    { name: '水流喷射', type: 'dash', role: 'melee' }, { name: '水之波动', type: 'orb', role: 'ranged' },
    { name: '缩入壳中', type: 'shield', role: 'defense' }, { name: '高压水炮', type: 'ultimate', role: 'ultimate' },
  ] },
  agumon:     { element: 'fire', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['锐爪突击', '小型火焰', '爆裂火柱'], skills: [
    { name: '锐爪突击', type: 'slash', role: 'melee' }, { name: '小型火焰', type: 'orb', role: 'ranged' },
    { name: '烈焰冲击波', type: 'shockwave', role: 'melee' }, { name: '爆裂火柱', type: 'ultimate', role: 'ultimate' },
  ] },
  gabumon:    { element: 'ice', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['独角突击', '小型火焰弹', '冰蓝风暴'], skills: [
    { name: '独角突击', type: 'dash', role: 'melee' }, { name: '小型火焰弹', type: 'orb', role: 'ranged' },
    { name: '霜狼光束', type: 'beam', role: 'ranged' }, { name: '冰蓝风暴', type: 'ultimate', role: 'ultimate' },
  ] },
  biyomon:    { element: 'rose', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['飞翼拍击', '魔法火焰', '绯羽旋风'], canFly: true, skills: [
    { name: '飞翼拍击', type: 'dash', role: 'melee' }, { name: '魔法火焰', type: 'orb', role: 'ranged' },
    { name: '火羽天降', type: 'skyfall', role: 'ranged' }, { name: '绯羽旋风', type: 'ultimate', role: 'ultimate' },
  ] },
  tentomon:   { element: 'spark', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['甲壳冲刺', '飞翼闪电', '雷光风暴'], canFly: true, skills: [
    { name: '甲壳冲刺', type: 'dash', role: 'melee' }, { name: '飞翼闪电', type: 'beam', role: 'ranged' },
    { name: '雷电天降', type: 'skyfall', role: 'ranged' }, { name: '雷光风暴', type: 'ultimate', role: 'ultimate' },
  ] },
  palmon:     { element: 'leaf', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['蔓藤突袭', '毒蔓缠绕', '花叶风暴'], skills: [
    { name: '蔓藤突袭', type: 'slash', role: 'melee' }, { name: '毒蔓缠绕', type: 'orb', role: 'ranged' },
    { name: '花叶风暴', type: 'ultimate', role: 'ultimate' },
  ] },
  gomamon:    { element: 'ice', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['滑行冲撞', '鱼群大暴走', '深海涌流'], skills: [
    { name: '滑行冲撞', type: 'dash', role: 'melee' }, { name: '鱼群大暴走', type: 'skyfall', role: 'ranged' },
    { name: '深海涌流', type: 'ultimate', role: 'ultimate' },
  ] },
  patamon:    { element: 'wind', powerTier: 2, tierLabel: '成长期 · 数码伙伴', moves: ['羽翼突击', '空气炮', '风之漩涡'], canFly: true, skills: [
    { name: '羽翼突击', type: 'dash', role: 'melee' }, { name: '空气炮', type: 'orb', role: 'ranged' },
    { name: '圣风天降', type: 'skyfall', role: 'ranged' }, { name: '风之漩涡', type: 'ultimate', role: 'ultimate' },
  ] },
  gatomon:    { element: 'rose', powerTier: 3, tierLabel: '成熟期 · 圣兽型', moves: ['猫猫拳', '猫眼光束', '星光连击'], skills: [
    { name: '猫猫拳', type: 'combo', role: 'melee' }, { name: '猫眼光束', type: 'beam', role: 'ranged' },
    { name: '神圣瞬步', type: 'teleport', role: 'melee' }, { name: '星光连击', type: 'ultimate', role: 'ultimate' },
  ] },
};

export const roster = [
  ...POKEMON_LANDMARKS.map(({ species: id, name }) => ({
    id,
    name,
    subtitle: BUILTIN_KITS[id]?.tierLabel || '校园伙伴 · 神奇宝贝',
    group: '神奇宝贝 · 校园伙伴',
    faction: 'pokemon',
    powerTier: BUILTIN_KITS[id]?.powerTier || 2,
    tierLabel: BUILTIN_KITS[id]?.tierLabel || '初始一阶 · 校园伙伴',
    make: buildPokemonSculpt,
    canFly: Boolean(BUILTIN_KITS[id]?.canFly),
    targetHeight: 4.5,
    maxWidth: 6.5,
    hoverHeight: 0,
    element: BUILTIN_KITS[id].element,
    moves: BUILTIN_KITS[id].moves,
    skills: BUILTIN_KITS[id].skills,
  })),
  ...DIGIMON_PAIRS.map(({ monId: id, monName: name }) => ({
    id,
    name,
    subtitle: BUILTIN_KITS[id]?.tierLabel || '校园伙伴 · 数码宝贝',
    group: '数码宝贝 · 校园伙伴',
    faction: 'digimon',
    powerTier: BUILTIN_KITS[id]?.powerTier || 2,
    tierLabel: BUILTIN_KITS[id]?.tierLabel || '成长期 · 数码伙伴',
    make: buildDigimonPartner,
    canFly: Boolean(BUILTIN_KITS[id]?.canFly),
    targetHeight: 4.5,
    maxWidth: 6.5,
    hoverHeight: 0,
    element: BUILTIN_KITS[id].element,
    moves: BUILTIN_KITS[id].moves,
    skills: BUILTIN_KITS[id].skills,
  })),
];

const assetsBase = new URL('../../assets/duel/', import.meta.url);
let extrasLoaded = false;

export async function extras() {
  if (extrasLoaded) return roster;
  const response = await fetch(new URL('roster.json?v=38', assetsBase), { cache: 'no-cache' });
  if (!response.ok) throw new Error('无法读取角色配置 assets/duel/roster.json');
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('roster.json 顶层必须为数组');

  const valid = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    if (!/^[a-z0-9_-]+$/.test(r.id) || !r.name || !r.group) {
      throw new Error(`角色配置缺少合法 id/name/group: ${JSON.stringify(r)}`);
    }
    if (!Object.hasOwn(palette, r.element)) {
      throw new Error(`角色 ${r.id} 的 element 不在配色表中: ${r.element}`);
    }
    if (!Array.isArray(r.moves) || r.moves.length < 3) {
      throw new Error(`角色 ${r.id} 至少需要 3 条代表招式 moves`);
    }
    if (!/^[A-Za-z0-9_-]+\.glb$/.test(r.file)) {
      throw new Error(`角色 ${r.id} 的 GLB 文件名不合法: ${r.file}`);
    }
    if ([...roster, ...valid].some((v) => v.id === r.id)) continue;

    const normalizedSkills = Array.isArray(r.skills) && r.skills.length >= 3
      ? r.skills
      : [
          { name: r.moves[0], type: 'slash', role: 'melee', emitter: 'melee' },
          { name: r.moves[1], type: 'beam', role: 'ranged', emitter: 'ranged' },
          { name: r.moves[2], type: 'ultimate', role: 'ultimate', emitter: 'ultimate' },
        ];
    valid.push({
      ...r,
      subtitle: r.subtitle || r.group,
      faction: r.faction || (r.group.includes('神奇') ? 'pokemon' : 'digimon'),
      powerTier: Number(r.powerTier) || 3,
      tierLabel: r.tierLabel || r.group,
      targetHeight: Number(r.targetHeight) || 5.8,
      maxWidth: Number(r.maxWidth) || 7.8,
      hoverHeight: Number(r.hoverHeight) || 0,
      canFly: r.canFly !== false,
      skills: normalizedSkills,
    });
  }

  // 把高精 GLB 主角置于列表最前，方便玩家首选
  roster.unshift(...valid);
  extrasLoaded = true;
  return roster;
}

export function getPowerTier(r) {
  return Number(r?.powerTier) || 2;
}

export function getTierShortLabel(r) {
  const tier = getPowerTier(r);
  const label = r?.tierLabel || (
    tier >= 5 ? '神级·超究极体' :
    tier === 4 ? '完全体·最终三阶' :
    tier === 3 ? '成熟期·二阶王牌' : '成长期·初始一阶'
  );
  return `★${tier} ${label.split(' · ')[0]}`;
}

// 统一战力强弱判定：
// - Tier 5（阿尔宙斯 / 奥米加兽系）互打 = 平手；打其他全部阶位 = 压制击败
// - Tier 4（完全体：天女兽/祖顿兽；最终三阶：喷火龙/水箭龟/妙蛙花）同级平手，打低阶胜
// - Tier 3（成熟期：天使兽/迪路兽；二阶王牌：皮卡丘）同级平手，打成长期/一阶胜
// - Tier 2（成长期数码宝贝 / 初始一阶宝可梦）同级平手
export function evaluateMatchup(L, R) {
  const tL = getPowerTier(L);
  const tR = getPowerTier(R);
  const diff = tL - tR;
  if (diff === 0) {
    return {
      outcome: 'draw',
      winner: -1,
      loser: -1,
      gap: 0,
      tL,
      tR,
      badge: `同级对决 ★${tL} = ★${tR} · 平手`,
      summary: `${L?.name || '左方'} 与 ${R?.name || '右方'} 同属 ★${tL} 阶位 · 势均力敌`,
    };
  }
  const winner = diff > 0 ? 0 : 1;
  const loser = 1 - winner;
  const gap = Math.abs(diff);
  const wR = winner === 0 ? L : R;
  const lR = loser === 0 ? L : R;
  const wShort = getTierShortLabel(wR);
  const lShort = getTierShortLabel(lR);
  return {
    outcome: 'win',
    winner,
    loser,
    gap,
    tL,
    tR,
    badge: winner === 0 ? `左方压制 ★${tL} > ★${tR}` : `右方压制 ★${tR} > ★${tL}`,
    summary: gap >= 2
      ? `${wR?.name || ''}（${wShort}）实力碾压 ${lR?.name || ''}（${lShort}）`
      : `${wR?.name || ''}（${wShort}）阶位占优 · 击败 ${lR?.name || ''}（${lShort}）`,
  };
}

export function getColorHex(r) {
  if (r.energyColor && /^#[0-9a-f]{6}$/i.test(r.energyColor)) {
    return parseInt(r.energyColor.slice(1), 16);
  }
  return palette[r.element] || 0x45d8ff;
}

export function getAccentHex(r) {
  if (r.accentColor && /^#[0-9a-f]{6}$/i.test(r.accentColor)) {
    return parseInt(r.accentColor.slice(1), 16);
  }
  return 0xffffff;
}

function resolveEmitterNode(root, candidates) {
  if (!candidates || !candidates.length) return null;
  for (const name of candidates) {
    const found = root.getObjectByName(name);
    if (found) return found;
  }
  return null;
}

async function loadGlbModel(r) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(new URL(r.file, assetsBase).href);
  const rawScene = gltf.scene;

  const oriented = new T.Group();
  oriented.name = `oriented_${r.id}`;
  oriented.rotation.set(
    T.MathUtils.degToRad(Number(r.pitch) || 0),
    T.MathUtils.degToRad(Number(r.yaw) || 0),
    T.MathUtils.degToRad(Number(r.roll) || 0),
  );
  oriented.add(rawScene);

  // 确保材质在 sRGB 与明亮体育场光照下表现清晰饱满、不黑屏
  // 同时修复喷火龙尾尖火焰等原生灰度遮罩材质，还原橙红/金黄自发光真火
  rawScene.traverse((n) => {
    if (!n.isMesh) return;
    n.frustumCulled = false;
    const meshName = String(n.name || '');
    const mats = Array.isArray(n.material) ? n.material : [n.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.map) m.map.colorSpace = T.SRGBColorSpace;
      const matName = String(m.name || '');
      const isFireCore = /FireCore/i.test(meshName) || /FireCore/i.test(matName) || (r.id === 'charizard' && matName === 'Material #15');
      const isFireOuter = /FireA?Sten/i.test(meshName) || /FireA?Sten/i.test(matName) || (r.id === 'charizard' && matName === 'Material #16');
      if (isFireCore || isFireOuter) {
        if (m.color) m.color.setHex(isFireCore ? 0xfff08a : 0xff5a18);
        if (m.emissive) {
          m.emissive.setHex(isFireCore ? 0xffb830 : 0xff4510);
          m.emissiveMap = m.map || null;
          m.emissiveIntensity = isFireCore ? 1.9 : 1.6;
        }
        m.transparent = true;
        m.opacity = isFireCore ? 0.96 : 0.92;
        m.blending = T.AdditiveBlending;
        m.depthWrite = false;
        m.side = T.DoubleSide;
      } else {
        if (m.roughness !== undefined && m.roughness > 0.85) m.roughness = 0.68;
        if (m.metalness !== undefined && m.metalness > 0.85) m.metalness = 0.45;
        if (m.transparent && m.opacity < 0.08) m.opacity = 1;
      }
      m.needsUpdate = true;
    }
  });

  const animCtrl = new DuelAnimationController(rawScene, gltf.animations || [], r, null);
  // 若带动画，先采样一帧 idle 姿势，确保包围盒计算基于真实站立姿态而非 T-pose！
  if (animCtrl.mixer) {
    animCtrl.update(0, 'idle', 0.25);
  }
  oriented.updateMatrixWorld(true);

  const bounds = new T.Box3().setFromObject(oriented, true);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  if (!(size.y > 0 && Number.isFinite(size.y))) {
    throw new Error(`模型 ${r.file} 包围盒尺寸无效`);
  }

  const targetH = r.targetHeight || 5.8;
  const maxW = r.maxWidth || 7.8;
  const scale = Math.min(targetH / size.y, maxW / Math.max(size.x, size.z, 1e-4));

  oriented.position.set(-center.x, -bounds.min.y, -center.z);
  const body = new T.Group();
  body.name = `fighter_${r.id}`;
  body.add(oriented);
  body.scale.setScalar(scale);
  body.updateMatrixWorld(true);

  // 绑定真实骨骼/武器发射点节点
  const emitterCfg = r.emitters || {};
  const emitterNodes = {
    melee: resolveEmitterNode(rawScene, emitterCfg.melee),
    ranged: resolveEmitterNode(rawScene, emitterCfg.ranged),
    sky: resolveEmitterNode(rawScene, emitterCfg.sky),
    ultimate: resolveEmitterNode(rawScene, emitterCfg.ultimate),
  };

  return {
    body,
    rawRoot: rawScene,
    animCtrl,
    emitterNodes,
    height: size.y * scale,
    radius: Math.max(size.x, size.z) * scale * 0.5,
    isExternalGlb: true,
    r,
    getEmitterWorldPos(slot, fallbackOffset, out = new T.Vector3()) {
      const node = emitterNodes[slot] || emitterNodes.ranged || emitterNodes.melee;
      if (node) {
        body.updateMatrixWorld(true);
        node.getWorldPosition(out);
        return out;
      }
      body.updateMatrixWorld(true);
      out.copy(fallbackOffset || new T.Vector3(0, this.height * 0.58, 0));
      return out.applyMatrix4(body.matrixWorld);
    },
    update(elapsed, state, dt) {
      animCtrl.update(elapsed, state, dt);
    },
    dispose() {
      animCtrl.dispose();
      disposeObjectTree(body, false);
    },
  };
}

function loadBuiltinModel(r) {
  const built = r.make(r.id);
  const root = built.root;
  root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(root, true);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  if (!(size.y > 0 && Number.isFinite(size.y))) {
    throw new Error(`内置模型 ${r.id} 尺寸无效`);
  }

  root.position.sub(center);
  root.position.y += size.y / 2;
  root.traverse((n) => {
    if (n.isMesh && n.material && n.material.transparent && !n.material.depthWrite) {
      n.visible = false;
    }
  });

  const scale = Math.min((r.targetHeight || 4.6) / size.y, (r.maxWidth || 6.6) / Math.max(size.x, size.z, 1e-4));
  const body = new T.Group();
  body.name = `fighter_${r.id}`;
  body.add(root);
  body.scale.setScalar(scale);

  const animCtrl = new DuelAnimationController(root, [], r, built.update);
  const scaledHeight = size.y * scale;
  const scaledRadius = Math.max(size.x, size.z) * scale * 0.5;

  return {
    body,
    rawRoot: root,
    animCtrl,
    emitterNodes: {},
    height: scaledHeight,
    radius: scaledRadius,
    isExternalGlb: false,
    r,
    getEmitterWorldPos(_slot, fallbackOffset, out = new T.Vector3()) {
      body.updateMatrixWorld(true);
      out.set(0, scaledHeight * 0.58, scaledRadius * 0.85);
      if (fallbackOffset) out.add(fallbackOffset);
      return body.localToWorld(out);
    },
    update(elapsed, state, dt) {
      animCtrl.update(elapsed, state, dt);
    },
    dispose() {
      animCtrl.dispose();
      // 校园雕塑共用共享材质，仅释放几何体与透明材质，避免破坏校园原场景
      disposeObjectTree(body, true);
    },
  };
}

export async function fighter(r) {
  if (r.make) return loadBuiltinModel(r);
  return loadGlbModel(r);
}
