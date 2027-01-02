// 蓬溪中学 · 决斗观战模式 数据驱动角色注册与五级神兽/普通兽分级系统
// 分级梯队（26 位全员参战，严守 0 新增 WebGL 纹理）：
//   ★5 SSS 创世神兽 / 超究极神级：阿尔宙斯、奥米加兽、奥米加兽 Alter-S、奥米加兽·慈悲形态（4位）
//   ★4 SS  传说神兽（操场三精灵球精雕模型直连参战）：超梦、急冻鸟、凤王（3位）
//   ★3 S   精英主力（完全体 / 最终三阶）：喷火龙、水箭龟、妙蛙花、天女兽、祖顿兽（5位）
//   ★2 A   进阶王牌（成熟期 / 二阶）：天使兽、迪路兽、皮卡丘·精模、皮卡丘（4位）
//   ★1 B   普通兽类（初始一阶 / 成长期）：小火龙、妙蛙种子、杰尼龟、亚古兽等（10位）

import { POKEMON_LANDMARKS, buildPokemonSculpt } from '../pokemon-cast.js?v=43';
import { DIGIMON_PAIRS, buildDigimonPartner } from '../digimon-cast.js?v=43';
import { buildLegendarySculpt } from '../legendary-balls.js?v=43';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DuelAnimationController } from './animation-controller.js?v=43';
import { disposeObjectTree } from './performance-manager.js?v=43';

export const palette = {
  spark: 0xffd23f,
  fire: 0xff5a2c,
  ice: 0x45c8ff,
  leaf: 0x4ade80,
  rose: 0xff6eb4,
  wind: 0xb89cff,
  gold: 0xffd25a,
  blue: 0x3ee2ff,
  psychic: 0xc058ff,
  rainbow: 0xff7b29,
};

export const TIER_DEFS = [
  {
    tier: 5,
    code: 'SSS',
    name: '创世神兽 · 超究极',
    group: 'SSS 创世神兽 · 超究极',
    category: '神兽',
    short: 'SSS 创世神兽',
    badgeClass: 'tier-sss',
    color: '#ffd866',
    desc: '屹立次元顶端的创世传说与超究极皇家骑士，同级势均力敌、对下全面压制',
  },
  {
    tier: 4,
    code: 'SS',
    name: '传说神兽',
    group: 'SS 传说神兽 · 操场五神兽',
    category: '神兽',
    short: 'SS 传说神兽',
    badgeClass: 'tier-ss',
    color: '#d28bff',
    desc: '栖息在蓬溪中学操场大师球/高级球/超级球中的五大传说神兽（超梦、急冻鸟、凤王、火焰鸟、闪电鸟）',
  },
  {
    tier: 3,
    code: 'S',
    name: '精英主力兽',
    group: 'S 精英主力 · 完全体/最终三阶',
    category: '精英兽',
    short: 'S 精英主力',
    badgeClass: 'tier-s',
    color: '#45d8ff',
    desc: '进化至完全体或御三家最终三阶的主力战将，绝招威力震撼全场',
  },
  {
    tier: 2,
    code: 'A',
    name: '进阶王牌兽',
    group: 'A 进阶王牌 · 成熟期/二阶',
    category: '进阶兽',
    short: 'A 进阶王牌',
    badgeClass: 'tier-a',
    color: '#57eb88',
    desc: '身经百战的成熟期数码宝贝与二阶王牌搭档，攻守兼备、迅捷凌厉',
  },
  {
    tier: 1,
    code: 'B',
    name: '普通兽类',
    group: 'B 普通兽类 · 成长期/初始一阶',
    category: '普通兽',
    short: 'B 普通兽类',
    badgeClass: 'tier-b',
    color: '#cbd5e1',
    desc: '陪伴校园漫步的初始一阶宝可梦与成长期数码伙伴，元气满满的经典招式',
  },
];

export const TIER_MAP = Object.fromEntries(TIER_DEFS.map((t) => [t.tier, t]));

export const QUICK_MATCHUP_PRESETS = [
  {
    id: 'preset_sss_draw',
    label: '⚡ 创世巅峰（SSS 平手）',
    desc: '阿尔宙斯 创世石板审判 × 奥米加兽 冰火全部删除',
    left: 'arceus',
    right: 'omegamon',
  },
  {
    id: 'preset_ss_myth',
    label: '🔮 神兽激斗（SS 对决）',
    desc: '超梦 精神击破 × 凤王 七彩神圣之火',
    left: 'mewtwo',
    right: 'hooh',
  },
  {
    id: 'preset_ice_fire_birds',
    label: '🔥 冰火圣鸟（SS 对决）',
    desc: '急冻鸟 绝对零度冰封 × 火焰鸟 大字爆炎焚天',
    left: 'articuno',
    right: 'moltres',
  },
  {
    id: 'preset_zap_ice_birds',
    label: '⚡ 雷冰圣鸟（SS 对决）',
    desc: '闪电鸟 雷鸣风暴万钧神雷 × 急冻鸟 绝对零度冰封',
    left: 'zapdos',
    right: 'articuno',
  },
  {
    id: 'preset_ss_vs_s',
    label: '❄️ 圣鸟压制（SS 压 S）',
    desc: '火焰鸟 大字爆炎 压制 喷火龙 爆烈燃烧',
    left: 'moltres',
    right: 'charizard',
  },
  {
    id: 'preset_s_starters',
    label: '💧 水草经典（S 同级）',
    desc: '水箭龟 双门加农水炮 × 妙蛙花 飞叶日光束',
    left: 'blastoise',
    right: 'venusaur',
  },
  {
    id: 'preset_a_vs_b',
    label: '⚡ 雷鸣压制（A 压 B）',
    desc: '皮卡丘 十万伏特高压闪电 压制 小火龙 喷射火焰',
    left: 'pikachu_3d',
    right: 'charmander',
  },
];

// 操场五大传说神兽（SS 级，直接复用 js/legendary-balls.js 的 0 纹理精雕模型）
const LEGENDARY_DUEL_ENTRIES = [
  {
    id: 'mewtwo',
    name: '超梦',
    subtitle: '基因神兽 · 超能力传说',
    group: 'SS 传说神兽 · 操场五神兽',
    faction: 'pokemon',
    powerTier: 4,
    tierCode: 'SS',
    tierCategory: '传说神兽',
    tierLabel: 'SS 传说神兽 · 大师球',
    powerScore: 8950,
    make: buildLegendarySculpt,
    canFly: true,
    targetHeight: 5.5,
    maxWidth: 6.4,
    hoverHeight: 0.48,
    element: 'psychic',
    energyColor: '#c058ff',
    accentColor: '#f0abfc',
    moves: ['暗影球', '精神强念', '精神击破·次元裂爆'],
    skills: [
      { name: '精神冲击', type: 'dash', fxStyle: 'psychic', role: 'melee', desc: '裹挟紫粉念力波高速突袭' },
      { name: '暗影球', type: 'orb', fxStyle: 'psychic', role: 'ranged', desc: '双掌凝聚高密度暗紫念力球轰出' },
      { name: '精神强念', type: 'beam', fxStyle: 'psychic', role: 'ranged', desc: '释放多重紫粉空间扭曲波纹环震击目标' },
      { name: '精神击破·次元裂爆', type: 'ultimate', fxStyle: 'psychic', role: 'ultimate', desc: '展开高维超能法阵与空间裂环，引发毁灭念力大爆破' },
    ],
  },
  {
    id: 'articuno',
    name: '急冻鸟',
    subtitle: '冰冻神兽 · 关都三圣鸟',
    group: 'SS 传说神兽 · 操场五神兽',
    faction: 'pokemon',
    powerTier: 4,
    tierCode: 'SS',
    tierCategory: '传说神兽',
    tierLabel: 'SS 传说神兽 · 高级球',
    powerScore: 8800,
    make: buildLegendarySculpt,
    canFly: true,
    targetHeight: 5.6,
    maxWidth: 8.4,
    hoverHeight: 0.55,
    element: 'ice',
    energyColor: '#38bdf8',
    accentColor: '#e0f2fe',
    moves: ['冰砾突袭', '急冻光线', '绝对零度·极光冰封'],
    skills: [
      { name: '冰砾突袭', type: 'dash', fxStyle: 'ice', role: 'melee', desc: '双翼裹挟尖锐冰砾高速俯冲' },
      { name: '急冻光线', type: 'beam', fxStyle: 'ice', role: 'ranged', desc: '喷射折线极光冰蓝射线，命中冻结拔地冰刺' },
      { name: '暴风雪', type: 'skyfall', fxStyle: 'ice', role: 'ranged', desc: '振翅卷起漫天冰晶雪花风暴覆盖擂台' },
      { name: '绝对零度·极光冰封', type: 'ultimate', fxStyle: 'ice', role: 'ultimate', desc: '释放贯穿全场的极寒急冻洪流与八根巨型冰棱尖刺' },
    ],
  },
  {
    id: 'hooh',
    name: '凤王',
    subtitle: '虹色神兽 · 城都圣鸟',
    group: 'SS 传说神兽 · 操场五神兽',
    faction: 'pokemon',
    powerTier: 4,
    tierCode: 'SS',
    tierCategory: '传说神兽',
    tierLabel: 'SS 传说神兽 · 超级球',
    powerScore: 8900,
    make: buildLegendarySculpt,
    canFly: true,
    targetHeight: 5.8,
    maxWidth: 8.6,
    hoverHeight: 0.62,
    element: 'rainbow',
    energyColor: '#ff7b29',
    accentColor: '#fde047',
    moves: ['圣炎俯冲', '虹羽天降', '神圣之火·七彩炼狱'],
    skills: [
      { name: '圣炎俯冲', type: 'dash', fxStyle: 'rainbow_fire', role: 'melee', desc: '沐浴七彩圣焰高速扑击对手' },
      { name: '虹羽天降', type: 'skyfall', fxStyle: 'rainbow_fire', role: 'ranged', desc: '双翼洒落漫天发光七彩凤羽与圣火' },
      { name: '神圣之火', type: 'beam', fxStyle: 'rainbow_fire', role: 'ranged', desc: '释放红金七彩连珠凤凰圣火喷流' },
      { name: '神圣之火·七彩炼狱', type: 'ultimate', fxStyle: 'rainbow_fire', role: 'ultimate', desc: '七彩凤凰羽翼遮天，倾泻绚烂毁灭的虹色圣火洪流' },
    ],
  },
  {
    id: 'moltres',
    name: '火焰鸟',
    subtitle: '火焰神兽 · 关都三圣鸟',
    group: 'SS 传说神兽 · 操场五神兽',
    faction: 'pokemon',
    powerTier: 4,
    tierCode: 'SS',
    tierCategory: '传说神兽',
    tierLabel: 'SS 传说神兽 · 超级球',
    powerScore: 8850,
    make: buildLegendarySculpt,
    canFly: true,
    targetHeight: 5.6,
    maxWidth: 8.4,
    hoverHeight: 0.56,
    element: 'fire',
    energyColor: '#ff5a1f',
    accentColor: '#ffe042',
    moves: ['烈焰俯冲', '火焰旋涡', '大字爆炎·焚天凤翼'],
    skills: [
      { name: '烈焰俯冲', type: 'dash', fxStyle: 'flame', role: 'melee', desc: '展开燃烧双翼裹挟赤焰俯冲撞击' },
      { name: '热风烈焰', type: 'beam', fxStyle: 'flame', role: 'ranged', desc: '振翅倾泻连珠翻滚的灼热圣火流' },
      { name: '火焰旋涡', type: 'skyfall', fxStyle: 'flame', role: 'ranged', desc: '引燃高空降下漫天烈焰流星雨' },
      { name: '大字爆炎·焚天凤翼', type: 'ultimate', fxStyle: 'flame', role: 'ultimate', desc: '烈焰双翼燃至极盛，轰出焚天灭地的大字爆炎火球洪流' },
    ],
  },
  {
    id: 'zapdos',
    name: '闪电鸟',
    subtitle: '电击神兽 · 关都三圣鸟',
    group: 'SS 传说神兽 · 操场五神兽',
    faction: 'pokemon',
    powerTier: 4,
    tierCode: 'SS',
    tierCategory: '传说神兽',
    tierLabel: 'SS 传说神兽 · 高级球',
    powerScore: 8880,
    make: buildLegendarySculpt,
    canFly: true,
    targetHeight: 5.6,
    maxWidth: 8.4,
    hoverHeight: 0.56,
    element: 'spark',
    energyColor: '#ffd428',
    accentColor: '#38bdf8',
    moves: ['钻啄突袭', '打雷天降', '雷鸣风暴·万钧神雷'],
    skills: [
      { name: '钻啄突袭', type: 'dash', fxStyle: 'lightning', role: 'melee', desc: '裹挟高压金电高速俯冲钻击' },
      { name: '放电冲击', type: 'beam', fxStyle: 'lightning', role: 'ranged', desc: '黄黑雷翼怒展，劈出多道锯齿分叉高压闪电链' },
      { name: '打雷天降', type: 'skyfall', fxStyle: 'lightning', role: 'ranged', desc: '引动乌云从高空劈下粗壮金色落地巨雷' },
      { name: '雷鸣风暴·万钧神雷', type: 'ultimate', fxStyle: 'lightning', role: 'ultimate', desc: '关都雷神全力爆发，狂劈贯穿全场的万钧高压雷电洪流' },
    ],
  },
];

const BUILTIN_KITS = {
  pikachu:    { element: 'spark', powerTier: 2, tierCode: 'A', tierCategory: '进阶王牌兽', tierLabel: 'A 进阶王牌 · 校园伙伴', powerScore: 4100, moves: ['电光一闪', '打雷天降', '十万伏特'], skills: [
    { name: '电光一闪', type: 'dash', fxStyle: 'lightning', role: 'melee' },
    { name: '铁尾连击', type: 'combo', fxStyle: 'lightning', role: 'melee' },
    { name: '打雷天降', type: 'skyfall', fxStyle: 'lightning', role: 'ranged' },
    { name: '十万伏特', type: 'ultimate', fxStyle: 'lightning', role: 'ultimate' },
  ] },
  charmander: { element: 'fire', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 初始一阶', powerScore: 2100, moves: ['火焰爪', '火花', '喷射火焰'], skills: [
    { name: '火焰爪', type: 'slash', fxStyle: 'greysword', role: 'melee' },
    { name: '火花连射', type: 'beam', fxStyle: 'flame', role: 'ranged' },
    { name: '火焰旋涡', type: 'shockwave', fxStyle: 'flame', role: 'melee' },
    { name: '喷射火焰', type: 'ultimate', fxStyle: 'flame', role: 'ultimate' },
  ] },
  bulbasaur:  { element: 'leaf', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 初始一阶', powerScore: 2100, moves: ['藤鞭', '飞叶快刀', '日光束'], skills: [
    { name: '藤鞭突击', type: 'slash', fxStyle: 'vine', role: 'melee' },
    { name: '飞叶快刀', type: 'orb', fxStyle: 'leaf', role: 'ranged' },
    { name: '青草护盾', type: 'shield', fxStyle: 'leaf', role: 'defense' },
    { name: '日光束', type: 'ultimate', fxStyle: 'solar', role: 'ultimate' },
  ] },
  squirtle:   { element: 'ice', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 初始一阶', powerScore: 2100, moves: ['水流喷射', '水之波动', '高压水炮'], skills: [
    { name: '水流喷射', type: 'dash', fxStyle: 'water', role: 'melee' },
    { name: '水之波动', type: 'orb', fxStyle: 'water', role: 'ranged' },
    { name: '缩入壳中', type: 'shield', fxStyle: 'water', role: 'defense' },
    { name: '高压水炮', type: 'ultimate', fxStyle: 'water', role: 'ultimate' },
  ] },
  agumon:     { element: 'fire', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2150, moves: ['锐爪突击', '小型火焰', '爆裂火柱'], skills: [
    { name: '锐爪突击', type: 'slash', fxStyle: 'greysword', role: 'melee' },
    { name: '小型火焰', type: 'beam', fxStyle: 'flame', role: 'ranged' },
    { name: '烈焰冲击波', type: 'shockwave', fxStyle: 'flame', role: 'melee' },
    { name: '爆裂火柱', type: 'ultimate', fxStyle: 'flame', role: 'ultimate' },
  ] },
  gabumon:    { element: 'ice', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2150, moves: ['独角突击', '爆炎火焰弹', '冰蓝风暴'], skills: [
    { name: '独角突击', type: 'dash', fxStyle: 'ice', role: 'melee' },
    { name: '爆炎火焰弹', type: 'orb', fxStyle: 'ice', role: 'ranged' },
    { name: '霜狼光束', type: 'beam', fxStyle: 'ice', role: 'ranged' },
    { name: '冰蓝风暴', type: 'ultimate', fxStyle: 'ice', role: 'ultimate' },
  ] },
  biyomon:    { element: 'rose', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2050, moves: ['飞翼拍击', '魔法火焰', '绯羽旋风'], canFly: true, skills: [
    { name: '飞翼拍击', type: 'dash', fxStyle: 'rainbow_fire', role: 'melee' },
    { name: '魔法火焰', type: 'beam', fxStyle: 'flame', role: 'ranged' },
    { name: '火羽天降', type: 'skyfall', fxStyle: 'rainbow_fire', role: 'ranged' },
    { name: '绯羽旋风', type: 'ultimate', fxStyle: 'rainbow_fire', role: 'ultimate' },
  ] },
  tentomon:   { element: 'spark', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2050, moves: ['甲壳冲刺', '飞翼闪电', '雷光风暴'], canFly: true, skills: [
    { name: '甲壳冲刺', type: 'dash', fxStyle: 'lightning', role: 'melee' },
    { name: '飞翼闪电', type: 'beam', fxStyle: 'lightning', role: 'ranged' },
    { name: '雷电天降', type: 'skyfall', fxStyle: 'lightning', role: 'ranged' },
    { name: '雷光风暴', type: 'ultimate', fxStyle: 'lightning', role: 'ultimate' },
  ] },
  palmon:     { element: 'leaf', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2050, moves: ['蔓藤突袭', '毒蔓缠绕', '花叶风暴'], skills: [
    { name: '蔓藤突袭', type: 'slash', fxStyle: 'vine', role: 'melee' },
    { name: '毒蔓缠绕', type: 'orb', fxStyle: 'leaf', role: 'ranged' },
    { name: '花叶风暴', type: 'ultimate', fxStyle: 'leaf', role: 'ultimate' },
  ] },
  gomamon:    { element: 'ice', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2050, moves: ['滑行冲撞', '鱼群大暴走', '深海涌流'], skills: [
    { name: '滑行冲撞', type: 'dash', fxStyle: 'water', role: 'melee' },
    { name: '鱼群大暴走', type: 'skyfall', fxStyle: 'water', role: 'ranged' },
    { name: '深海涌流', type: 'ultimate', fxStyle: 'water', role: 'ultimate' },
  ] },
  patamon:    { element: 'wind', powerTier: 1, tierCode: 'B', tierCategory: '普通兽类', tierLabel: 'B 普通兽类 · 成长期', powerScore: 2050, moves: ['羽翼突击', '空气炮', '风之漩涡'], canFly: true, skills: [
    { name: '羽翼突击', type: 'dash', fxStyle: 'psychic', role: 'melee' },
    { name: '空气炮', type: 'orb', fxStyle: 'psychic', role: 'ranged' },
    { name: '圣风天降', type: 'skyfall', fxStyle: 'plates_judgment', role: 'ranged' },
    { name: '风之漩涡', type: 'ultimate', fxStyle: 'psychic', role: 'ultimate' },
  ] },
  gatomon:    { element: 'rose', powerTier: 2, tierCode: 'A', tierCategory: '进阶王牌兽', tierLabel: 'A 进阶王牌 · 成熟期', powerScore: 4150, moves: ['猫猫拳', '猫眼光束', '星光连击'], skills: [
    { name: '猫猫拳', type: 'combo', fxStyle: 'holy_fist', role: 'melee' },
    { name: '猫眼光束', type: 'beam', fxStyle: 'psychic', role: 'ranged' },
    { name: '神圣瞬步', type: 'teleport', fxStyle: 'psychic', role: 'melee' },
    { name: '星光连击', type: 'ultimate', fxStyle: 'holy_fist', role: 'ultimate' },
  ] },
};

function sortRosterByTier(list) {
  list.sort((a, b) => {
    const td = getPowerTier(b) - getPowerTier(a);
    if (td !== 0) return td;
    const sd = (Number(b.powerScore) || 0) - (Number(a.powerScore) || 0);
    if (sd !== 0) return sd;
    return (b.file ? 1 : 0) - (a.file ? 1 : 0);
  });
  return list;
}

export const roster = sortRosterByTier([
  ...LEGENDARY_DUEL_ENTRIES,
  ...POKEMON_LANDMARKS.map(({ species: id, name }) => {
    const kit = BUILTIN_KITS[id];
    const tDef = TIER_MAP[kit?.powerTier || 1] || TIER_MAP[1];
    return {
      id,
      name,
      subtitle: kit?.tierLabel || tDef.short,
      group: tDef.group,
      faction: 'pokemon',
      powerTier: kit?.powerTier || 1,
      tierCode: kit?.tierCode || tDef.code,
      tierCategory: kit?.tierCategory || tDef.category,
      tierLabel: kit?.tierLabel || tDef.short,
      powerScore: kit?.powerScore || 2000,
      make: buildPokemonSculpt,
      canFly: Boolean(kit?.canFly),
      targetHeight: 4.5,
      maxWidth: 6.5,
      hoverHeight: 0,
      element: kit.element,
      moves: kit.moves,
      skills: kit.skills,
    };
  }),
  ...DIGIMON_PAIRS.map(({ monId: id, monName: name }) => {
    const kit = BUILTIN_KITS[id];
    const tDef = TIER_MAP[kit?.powerTier || 1] || TIER_MAP[1];
    return {
      id,
      name,
      subtitle: kit?.tierLabel || tDef.short,
      group: tDef.group,
      faction: 'digimon',
      powerTier: kit?.powerTier || 1,
      tierCode: kit?.tierCode || tDef.code,
      tierCategory: kit?.tierCategory || tDef.category,
      tierLabel: kit?.tierLabel || tDef.short,
      powerScore: kit?.powerScore || 2000,
      make: buildDigimonPartner,
      canFly: Boolean(kit?.canFly),
      targetHeight: 4.5,
      maxWidth: 6.5,
      hoverHeight: 0,
      element: kit.element,
      moves: kit.moves,
      skills: kit.skills,
    };
  }),
]);

const assetsBase = new URL('../../assets/duel/', import.meta.url);
let extrasLoaded = false;

export async function extras() {
  if (extrasLoaded) return roster;
  const response = await fetch(new URL('roster.json?v=43', assetsBase), { cache: 'no-cache' });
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

    const pTier = Number(r.powerTier) || 3;
    const tDef = TIER_MAP[pTier] || TIER_MAP[3];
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
      group: r.group || tDef.group,
      faction: r.faction || (r.group.includes('神奇') ? 'pokemon' : 'digimon'),
      powerTier: pTier,
      tierCode: r.tierCode || tDef.code,
      tierCategory: r.tierCategory || tDef.category,
      tierLabel: r.tierLabel || tDef.short,
      powerScore: Number(r.powerScore) || (pTier * 2000),
      targetHeight: Number(r.targetHeight) || 5.8,
      maxWidth: Number(r.maxWidth) || 7.8,
      hoverHeight: Number(r.hoverHeight) || 0,
      canFly: r.canFly !== false,
      skills: normalizedSkills,
    });
  }

  roster.push(...valid);
  sortRosterByTier(roster);
  extrasLoaded = true;
  return roster;
}

export function getPowerTier(r) {
  return Number(r?.powerTier) || 1;
}

export function getTierDef(r) {
  return TIER_MAP[getPowerTier(r)] || TIER_MAP[1];
}

export function getTierCode(r) {
  return r?.tierCode || getTierDef(r).code;
}

export function getTierShortLabel(r) {
  const def = getTierDef(r);
  const code = getTierCode(r);
  const cat = r?.tierCategory || def.name;
  return `${code} · ${cat}`;
}

// 五级战力强弱判定：
// - Tier 5（SSS 创世神兽/超究极：阿尔宙斯、奥米加兽系）互打 = 平手；打 SS/S/A/B 全部压制击败
// - Tier 4（SS 传说神兽：超梦、急冻鸟、凤王）同级平手，打 S/A/B 压制击败
// - Tier 3（S 精英主力：喷火龙/水箭龟/妙蛙花/天女兽/祖顿兽）同级平手，打 A/B 压制击败
// - Tier 2（A 进阶王牌：天使兽/迪路兽/皮卡丘）同级平手，打 B 普通兽压制击败
// - Tier 1（B 普通兽类：小火龙/妙蛙种子/杰尼龟/亚古兽等）同级平手
export function evaluateMatchup(L, R) {
  const tL = getPowerTier(L);
  const tR = getPowerTier(R);
  const cL = getTierCode(L);
  const cR = getTierCode(R);
  const diff = tL - tR;
  if (diff === 0) {
    return {
      outcome: 'draw',
      winner: -1,
      loser: -1,
      gap: 0,
      tL,
      tR,
      cL,
      cR,
      badge: `同级对决 ${cL} = ${cR} · 平手`,
      summary: `${L?.name || '左方'} 与 ${R?.name || '右方'} 同属 ${cL} 级（${getTierDef(L).name}）· 势均力敌`,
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
    cL,
    cR,
    badge: winner === 0 ? `左方压制 ${cL} > ${cR}` : `右方压制 ${cR} > ${cL}`,
    summary: gap >= 2
      ? `${wR?.name || ''}（${wShort}）跨阶碾压 ${lR?.name || ''}（${lShort}）`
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

  // 绑定真实骨骼/武器发射点节点（含双炮口/双武器 twinA/twinB）
  const emitterCfg = r.emitters || {};
  const emitterNodes = {
    melee: resolveEmitterNode(rawScene, emitterCfg.melee),
    ranged: resolveEmitterNode(rawScene, emitterCfg.ranged),
    sky: resolveEmitterNode(rawScene, emitterCfg.sky),
    ultimate: resolveEmitterNode(rawScene, emitterCfg.ultimate),
    twinA: resolveEmitterNode(rawScene, emitterCfg.twinA),
    twinB: resolveEmitterNode(rawScene, emitterCfg.twinB),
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
    getEmitterWorldPos(slot, _fallbackOffset, out = new T.Vector3()) {
      body.updateMatrixWorld(true);
      const invS = 1 / Math.max(0.05, scale);
      const lat = slot === 'twinA' ? -scaledRadius * 0.36 : (slot === 'twinB' ? scaledRadius * 0.36 : 0);
      out.set(lat * invS, (scaledHeight * 0.56) * invS, (scaledRadius * 0.58) * invS);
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
