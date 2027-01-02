// 蓬溪中学 · 时光影集 v33 童年奇遇（16位数码宝贝 + 4位神奇宝贝 + 精灵球）、怀昔园班级小菜园与写实校园萌宠 3D 场景引擎
// 严格 0 新增 WebGL 纹理、冷启 0 角色构建开销（按需惰性单例复用）、100% 受「童年奇遇」总开关控制
import * as T from 'three';
import { createWanderers } from './companions.js?v=44';
import { DIGIMON_PAIRS, buildDigimonPair } from './digimon-cast.js?v=44';
import { POKEMON_LANDMARKS, buildPokemonSculpt, buildPokeballSculpt } from './pokemon-cast.js?v=44';

// 学苑路正门 · 德才广场「全员 20 位 + 精灵球」毕业大合影舞台（背后正对风帆门楼与红砂岩校名碑，朝向 -X 西侧广场景深）
const EGG_CX = 128.4;
const EGG_CZ = -47.5;
const EGG_FACE_YAW = -Math.PI / 2;

const EGG_DIGIMON_ORDER = [
  'pair_matt', 'pair_izzy', 'pair_sora', 'pair_tai',
  'pair_mimi', 'pair_joe',  'pair_tk',   'pair_kari',
];

// 怀昔园南侧开阔草坪「班级小菜园」（6 盆原木花箱，Tier 3 Y_AUX = 9.00，严避红砂岩墙、状元桥、跪象池与书案路）
export const GARDEN_POS = { x: -115.6, z: -43.0 };

export const GARDEN_CROPS = [
  { id: 'sunflower', name: '向日葵', emoji: '🌻', flowerHex: 0xF4B92E, centerHex: 0x6B3D1E, leafHex: 0x4F8A45 },
  { id: 'tomato',    name: '小番茄', emoji: '🍅', flowerHex: 0xE24432, centerHex: 0xF7D154, leafHex: 0x478242 },
  { id: 'potato',    name: '小土豆', emoji: '🥔', flowerHex: 0xD9AE73, centerHex: 0xF2E5C9, leafHex: 0x5A8D4C },
  { id: 'strawberry',name: '红草莓', emoji: '🍓', flowerHex: 0xE83D58, centerHex: 0xFFF3D4, leafHex: 0x4A8546 },
  { id: 'bokchoy',   name: '小青菜', emoji: '🥬', flowerHex: 0x76B852, centerHex: 0xC6E59A, leafHex: 0x3F7C3E },
  { id: 'succulent', name: '小多肉', emoji: '🪴', flowerHex: 0x6EA88F, centerHex: 0xD48A94, leafHex: 0x548E76 },
];

export function createPengxiReturnScene(ctx, state) {
  const { campus, camera, getGroundY, isBlocked, getWalkPos, getWalkYaw, isWalkOn, setWalkPose, getWeather } = ctx;

  const root = new T.Group();
  root.name = 'pengxiReturnScene';
  root.userData.noBatch = true;
  campus.add(root);

  const childhoodRoot = new T.Group();
  childhoodRoot.name = 'pengxiChildhoodRoot';
  childhoodRoot.userData.noBatch = true;
  root.add(childhoodRoot);

  const propsRoot = new T.Group();
  propsRoot.name = 'pengxiCampusPropsRoot';
  propsRoot.userData.noBatch = true;
  root.add(propsRoot);

  // 共享基础几何与顶点色/单色材质（0 新增纹理）
  const sharedShapes = [
    new T.BoxGeometry(1, 1, 1),
    new T.SphereGeometry(0.5, 10, 7),
    new T.ConeGeometry(0.5, 1, 8),
  ];
  const sharedMat = new T.MeshStandardMaterial({ roughness: 0.82, metalness: 0.02 });
  const snowMat = new T.MeshStandardMaterial({ color: 0xF4F7FA, roughness: 0.72, metalness: 0.02 });
  const dummy = new T.Object3D();
  const tmpColor = new T.Color();

  function addBatched(parent, buildFn) {
    const lists = [[], [], []];
    const pushKind = (k) => (hex, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz);
      dummy.updateMatrix();
      lists[k].push([dummy.matrix.clone(), hex]);
    };
    buildFn(pushKind(0), pushKind(1), pushKind(2));
    lists.forEach((arr, k) => {
      if (!arr.length) return;
      const im = new T.InstancedMesh(sharedShapes[k], sharedMat, arr.length);
      arr.forEach(([m, hex], idx) => {
        im.setMatrixAt(idx, m);
        im.setColorAt(idx, tmpColor.setHex(hex));
      });
      im.receiveShadow = true;
      parent.add(im);
    });
  }

  // ==========================================================================
  // 1. 写实校园萌宠（沁馨苑食堂橘猫 + 怀昔园状元桥大黄狗，严格 0 新增纹理）
  // ==========================================================================
  const pets = [];
  function buildAnimalMesh(parent, furHex, kind) {
    const dog = kind === 'dog';
    const cream = 0xFFF1CC;
    const ink = 0x312737;
    const head = new T.Group();
    head.position.set(0, 0.55, 0.13);
    parent.add(head);
    addBatched(parent, (box, ball) => {
      ball(furHex, 0, 0.27, 0, 0.52, 0.50, 0.52);
      ball(cream, 0, 0.255, 0.135, 0.37, 0.38, 0.32);
      for (const s of [-1, 1]) {
        ball(furHex, s * 0.23, 0.24, 0.045, 0.15, 0.25, 0.18, s * 0.4);
        ball(cream, s * 0.15, 0.09, 0.17, 0.21, 0.17, 0.24);
      }
      ball(furHex, 0.24, 0.31, -0.19, 0.14, 0.46, 0.14, -0.57);
      ball(cream, 0.36, 0.51, -0.19, 0.145, 0.156, 0.145);
    });
    addBatched(head, (box, ball, cone) => {
      ball(furHex, 0, 0, 0, 0.66, 0.55, 0.56);
      for (const s of [-1, 1]) {
        if (dog) {
          ball(0x875333, s * 0.30, 0.05, -0.02, 0.19, 0.38, 0.25, 0.22 * s);
        } else {
          cone(furHex, 0.205 * s, 0.241, 0, 0.23, 0.28, 0.21, -s * 0.35);
          cone(0xEB9870, 0.20 * s, 0.237, 0.044, 0.13, 0.175, 0.16, -s * 0.35);
        }
        ball(ink, 0.128 * s, 0.006, 0.263, 0.067, 0.092, 0.047);
        ball(0xFFFFFF, 0.128 * s - 0.007, 0.027, 0.287, 0.022, 0.024, 0.014);
        ball(0xEC906B, s * 0.198, -0.055, 0.22, 0.093, 0.04, 0.03);
        ball(cream, 0.05 * s, -0.082, 0.249, 0.15, 0.112, 0.09);
      }
      ball(ink, 0, -0.05, 0.30, 0.056, 0.042, 0.035);
    });
    return head;
  }

  function registerPet(id, name, x, z, yaw, furHex, kind) {
    const g = new T.Group();
    g.name = `pengxi_pet_${id}`;
    g.position.set(x, getGroundY(x, z), z);
    g.rotation.y = yaw;
    const head = buildAnimalMesh(g, furHex, kind);
    propsRoot.add(g);
    pets.push({ id, name, homeX: x, homeZ: z, homeYaw: yaw, kind, g, head });
  }
  // 沁馨苑高台食堂旁橘猫 & 怀昔园状元桥旁大黄狗
  registerPet('canteen_cat', '沁馨苑橘猫', -140.2, -118.6, 0.45, 0xEF993F, 'cat');
  registerPet('huaixi_dog', '怀昔园大黄狗', -114.6, -52.2, 1.05, 0xE8B169, 'dog');

  // ==========================================================================
  // 2. 怀昔园南侧「班级小菜园」（6 盆原木花箱，支持 4 阶可视成长 + 冬雪覆盖）
  // ==========================================================================
  const gardenGroup = new T.Group();
  gardenGroup.name = 'pengxiClassGarden';
  gardenGroup.position.set(GARDEN_POS.x, getGroundY(GARDEN_POS.x, GARDEN_POS.z), GARDEN_POS.z);
  propsRoot.add(gardenGroup);

  const gardenSnowGroup = new T.Group();
  gardenSnowGroup.visible = false;
  gardenGroup.add(gardenSnowGroup);

  const gardenPlotsGroup = new T.Group();
  gardenGroup.add(gardenPlotsGroup);

  // 6 盆原木花箱（2 排 × 3 列，宽 4.2m × 深 2.6m，严守零阻塞书案路）
  const PLOT_OFFSETS = [
    [-1.35, -0.75], [0, -0.75], [1.35, -0.75],
    [-1.35,  0.75], [0,  0.75], [1.35,  0.75],
  ];
  addBatched(gardenGroup, (box) => {
    // 浅石板垫脚小径
    box(0xD5CFC3, 0, 0.03, 0, 4.4, 0.06, 2.75);
    for (const [ox, oz] of PLOT_OFFSETS) {
      // 原木花箱围板 + 泥土
      box(0x8C623D, ox, 0.20, oz, 1.04, 0.34, 0.88);
      box(0x704B2D, ox, 0.38, oz, 1.10, 0.06, 0.94);
      box(0x523B29, ox, 0.34, oz, 0.94, 0.08, 0.78);
    }
    // 迷你木牌支架
    box(0x7A5334, -2.02, 0.56, 0, 0.08, 1.10, 0.08);
    box(0xF2E8D5, -2.02, 0.98, 0.04, 0.58, 0.34, 0.06);
  });
  // 独立冬雪盖层（不混入全校 355 冬雪基线）
  for (const [ox, oz] of PLOT_OFFSETS) {
    const cap = new T.Mesh(sharedShapes[0], snowMat);
    cap.scale.set(1.06, 0.07, 0.90);
    cap.position.set(ox, 0.42, oz);
    gardenSnowGroup.add(cap);
  }

  function clearGroup(g) {
    g.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    g.clear();
  }

  function rebuildGarden() {
    clearGroup(gardenPlotsGroup);
    const plots = Array.isArray(state.gardenPlots) ? state.gardenPlots : [];
    addBatched(gardenPlotsGroup, (box, ball, cone) => {
      for (let i = 0; i < PLOT_OFFSETS.length; i++) {
        const [ox, oz] = PLOT_OFFSETS[i];
        const slot = plots[i];
        if (!slot || !slot.cropId) continue;
        const crop = GARDEN_CROPS.find((c) => c.id === slot.cropId) || GARDEN_CROPS[0];
        const stage = Math.max(0, Math.min(3, Number(slot.stage) || 0));
        const h = 0.14 + stage * 0.17;
        // 3 株错落分布
        const offsets = [[-0.24, -0.12], [0.22, -0.10], [0.0, 0.18]];
        for (const [dx, dz] of offsets) {
          const px = ox + dx;
          const pz = oz + dz;
          // 嫩茎
          box(0x467E3E, px, 0.36 + h * 0.45, pz, 0.045, h, 0.045);
          // 叶片（随阶段舒展）
          const leafS = 0.12 + stage * 0.055;
          ball(crop.leafHex, px - 0.08, 0.36 + h * 0.55, pz, leafS, leafS * 0.55, leafS * 0.8);
          ball(crop.leafHex, px + 0.08, 0.36 + h * 0.62, pz, leafS, leafS * 0.55, leafS * 0.8);
          if (stage >= 2) {
            // 含苞待放
            const budS = stage >= 3 ? 0.16 : 0.095;
            if (crop.id === 'bokchoy' || crop.id === 'succulent') {
              cone(crop.flowerHex, px, 0.36 + h + 0.04, pz, budS * 1.4, budS * 1.2, budS * 1.4);
            } else {
              ball(crop.flowerHex, px, 0.36 + h + 0.05, pz, budS, budS, budS);
              if (stage >= 3) {
                ball(crop.centerHex, px, 0.36 + h + 0.07, pz + budS * 0.35, budS * 0.48, budS * 0.48, budS * 0.36);
              }
            }
          }
        }
      }
    });
  }
  rebuildGarden();

  // ==========================================================================
  // 3. 童年奇遇：8 组精雕数码宝贝 + 4 位精雕神奇宝贝 + 经典精灵球（严格惰性构建 +0 纹理）
  // ==========================================================================
  const digimonPool = new Map(); // pairId -> built
  const pokemonPool = new Map(); // pokeId -> { group, rig, anim, ball? }
  const wanderList = createWanderers();
  const entries = [];

  DIGIMON_PAIRS.forEach((meta, idx) => {
    const w = wanderList[idx % wanderList.length];
    entries.push({
      id: meta.id,
      kind: 'digimon',
      meta,
      zone: w.zone,
      wander: w,
      x: w.x,
      z: w.z,
      yaw: w.yaw,
      lineIdx: 0,
      built: null,
    });
  });

  POKEMON_LANDMARKS.forEach((meta) => {
    entries.push({
      id: meta.id,
      kind: 'pokemon',
      meta,
      zone: meta.place,
      wander: null,
      x: meta.x,
      z: meta.z,
      yaw: meta.yaw,
      lineIdx: 0,
      built: null,
    });
  });

  let fantasyOn = state.fantasy !== false;
  let builtEver = false;
  let following = null; // { entry, mainPos, subPos, mainYaw, subYaw, phase, moving }
  let photoState = null; // { entry, camPos, lookPos, prevPos, prevYaw }
  let eggModal = false;
  let eggView = 'wide'; // 'wide' | 'close'
  let eggBall = null;

  function ensureDigimon(entry) {
    if (entry.built) return entry.built;
    let built = digimonPool.get(entry.id);
    if (!built) {
      built = buildDigimonPair(entry.id);
      built.group.visible = false;
      childhoodRoot.add(built.group);
      digimonPool.set(entry.id, built);
    }
    entry.built = built;
    return built;
  }

  function ensurePokemon(entry) {
    if (entry.built) return entry.built;
    let built = pokemonPool.get(entry.id);
    if (!built) {
      const wrap = new T.Group();
      wrap.name = `poke_wrap_${entry.id}`;
      const sculpt = buildPokemonSculpt(entry.meta.species);
      wrap.add(sculpt.root);
      let ball = null;
      if (entry.meta.hasBall) {
        ball = buildPokeballSculpt(0.17);
        const [bx, bz] = entry.meta.ballOffset || [0.62, 0.22];
        ball.root.position.set(bx, 0, bz);
        wrap.add(ball.root);
      }
      wrap.visible = false;
      childhoodRoot.add(wrap);
      built = { group: wrap, sculpt, ball };
      pokemonPool.set(entry.id, built);
    }
    entry.built = built;
    return built;
  }

  function ensureAllBuilt() {
    entries.forEach((u) => {
      if (u.kind === 'digimon') ensureDigimon(u);
      else ensurePokemon(u);
    });
    if (!eggBall) {
      eggBall = buildPokeballSculpt(0.19);
      eggBall.root.visible = false;
      childhoodRoot.add(eggBall.root);
    }
    builtEver = true;
  }

  function setFantasy(on) {
    fantasyOn = Boolean(on);
    state.fantasy = fantasyOn;
    if (!fantasyOn) {
      stopFollow();
      exitPhotoMode();
      exitEggModal();
      entries.forEach((u) => { if (u.built) u.built.group.visible = false; });
      if (eggBall) eggBall.root.visible = false;
      childhoodRoot.visible = false;
    } else {
      childhoodRoot.visible = true;
    }
  }
  childhoodRoot.visible = fantasyOn;

  function placeEntryAtHome(u, tSec) {
    if (u.kind === 'digimon') {
      const b = ensureDigimon(u);
      b.group.visible = true;
      const w = u.wander;
      const ky = getGroundY(w.x, w.z);
      const my = getGroundY(w.px, w.pz);
      b.group.position.set(0, 0, 0);
      b.group.rotation.set(0, 0, 0);
      b.kid.root.position.set(w.x, ky, w.z);
      b.kid.root.rotation.y = w.yaw;
      b.mon.root.position.set(w.px, my, w.pz);
      b.mon.root.rotation.y = w.yaw;
      u.x = w.x;
      u.z = w.z;
      u.yaw = w.yaw;
      const kidMode = w.wave > 0.3 ? 'wave' : (w.walk > 0.25 ? 'walk' : 'idle');
      if (b.kid.update) b.kid.update(tSec, kidMode);
      if (b.mon.update) b.mon.update(tSec + 0.5);
    } else {
      const b = ensurePokemon(u);
      b.group.visible = true;
      const gy = getGroundY(u.meta.x, u.meta.z);
      b.group.position.set(u.meta.x, gy, u.meta.z);
      b.group.rotation.y = u.meta.yaw;
      if (b.ball) {
        const [bx, bz] = u.meta.ballOffset || [0.62, 0.22];
        b.ball.root.position.set(bx, 0, bz);
        b.ball.root.visible = true;
        if (b.ball.update) b.ball.update(tSec);
      }
      u.x = u.meta.x;
      u.z = u.meta.z;
      u.yaw = u.meta.yaw;
      const wp = getWalkPos();
      const d = Math.hypot(wp.x - u.x, wp.z - u.z);
      if (d < 6.0 && d > 0.4) {
        b.group.rotation.y = Math.atan2(wp.x - u.x, wp.z - u.z);
      }
      if (b.sculpt.update) b.sculpt.update(tSec);
    }
  }

  // ==========================================================================
  // 4. 简短同行跟逛（顺蓬中四级台地起伏 + 实时防撞墙避障）
  // ==========================================================================
  function startFollow(id) {
    if (!fantasyOn) return false;
    const u = entries.find((e) => e.id === id);
    if (!u) return false;
    if (eggModal) exitEggModal();
    if (photoState) exitPhotoMode();
    if (u.kind === 'digimon') ensureDigimon(u);
    else ensurePokemon(u);
    following = {
      entry: u,
      mainPos: new T.Vector3(u.x, getGroundY(u.x, u.z), u.z),
      subPos: new T.Vector3(u.x + 0.85, getGroundY(u.x + 0.85, u.z), u.z + 0.3),
      mainYaw: u.yaw,
      subYaw: u.yaw,
      phase: 0,
      moving: 0,
    };
    return true;
  }

  function stopFollow() {
    following = null;
  }

  function updateFollow(dt, tSec) {
    if (!following) return;
    const u = following.entry;
    const wp = getWalkPos();
    const wy = getWalkYaw();
    // 跟随目标位于玩家后侧偏右/偏左，避免挡镜头也避免贴脸穿模
    const bx = -Math.sin(wy);
    const bz = -Math.cos(wy);
    const rx = Math.cos(wy);
    const rz = -Math.sin(wy);
    const tgtX = wp.x + bx * 2.15 + rx * 0.95;
    const tgtZ = wp.z + bz * 2.15 + rz * 0.95;
    const dx = tgtX - following.mainPos.x;
    const dz = tgtZ - following.mainPos.z;
    const dist = Math.hypot(dx, dz);

    let moved = 0;
    if (dist > 14.0) {
      // 玩家远距传送时自动闪现跟上
      if (!isBlocked(tgtX, tgtZ, 0.45)) {
        following.mainPos.set(tgtX, getGroundY(tgtX, tgtZ), tgtZ);
      }
    } else if (dist > 0.45) {
      const spd = Math.min(8.5, Math.max(2.2, dist * 2.4));
      const step = Math.min(dist, spd * dt);
      const nx = following.mainPos.x + (dx / dist) * step;
      const nz = following.mainPos.z + (dz / dist) * step;
      const curY = getGroundY(following.mainPos.x, following.mainPos.z);
      const nxtY = getGroundY(nx, nz);
      if (!isBlocked(nx, nz, 0.35) && Math.abs(nxtY - curY) < 0.9) {
        following.mainPos.set(nx, nxtY, nz);
        moved = step;
      } else if (!isBlocked(tgtX, tgtZ, 0.45) && dist > 4.2) {
        following.mainPos.set(tgtX, getGroundY(tgtX, tgtZ), tgtZ);
      }
      const targetYaw = Math.atan2(dx, dz);
      const diff = Math.atan2(Math.sin(targetYaw - following.mainYaw), Math.cos(targetYaw - following.mainYaw));
      following.mainYaw += diff * Math.min(1, dt * 10);
    } else {
      const faceYaw = Math.atan2(wp.x - following.mainPos.x, wp.z - following.mainPos.z);
      const diff = Math.atan2(Math.sin(faceYaw - following.mainYaw), Math.cos(faceYaw - following.mainYaw));
      following.mainYaw += diff * Math.min(1, dt * 6);
    }

    following.moving += ((moved > 0.004 ? 1 : 0) - following.moving) * Math.min(1, dt * 10);
    following.phase += moved * 5.2;
    u.x = following.mainPos.x;
    u.z = following.mainPos.z;
    u.yaw = following.mainYaw;

    if (u.kind === 'digimon') {
      const b = ensureDigimon(u);
      b.group.visible = true;
      b.kid.root.position.copy(following.mainPos);
      b.kid.root.rotation.y = following.mainYaw;
      // 伴兽紧贴后方另一侧
      const stX = wp.x + bx * 2.45 - rx * 0.85;
      const stZ = wp.z + bz * 2.45 - rz * 0.85;
      const sdx = stX - following.subPos.x;
      const sdz = stZ - following.subPos.z;
      const sdist = Math.hypot(sdx, sdz);
      if (sdist > 14.0 && !isBlocked(stX, stZ, 0.4)) {
        following.subPos.set(stX, getGroundY(stX, stZ), stZ);
      } else if (sdist > 0.4) {
        const sstep = Math.min(sdist, Math.min(8.8, Math.max(2.3, sdist * 2.5)) * dt);
        const snx = following.subPos.x + (sdx / sdist) * sstep;
        const snz = following.subPos.z + (sdz / sdist) * sstep;
        if (!isBlocked(snx, snz, 0.3)) {
          following.subPos.set(snx, getGroundY(snx, snz), snz);
        }
        const syaw = Math.atan2(sdx, sdz);
        const sdiff = Math.atan2(Math.sin(syaw - following.subYaw), Math.cos(syaw - following.subYaw));
        following.subYaw += sdiff * Math.min(1, dt * 10);
      } else {
        following.subYaw = following.mainYaw;
      }
      b.mon.root.position.copy(following.subPos);
      b.mon.root.rotation.y = following.subYaw;
      const kidMode = following.moving > 0.25 ? 'walk' : 'wave';
      if (b.kid.update) b.kid.update(tSec, kidMode);
      if (b.mon.update) b.mon.update(tSec + 0.5);
    } else {
      const b = ensurePokemon(u);
      b.group.visible = true;
      b.group.position.copy(following.mainPos);
      b.group.rotation.y = following.mainYaw;
      if (b.ball) b.ball.root.visible = false;
      if (b.sculpt.update) b.sculpt.update(tSec);
    }
  }

  // ==========================================================================
  // 5. 单组合影模式（主角与伙伴并肩微笑望向镜头）
  // ==========================================================================
  function enterPhotoMode(id) {
    if (!fantasyOn) return null;
    const u = entries.find((e) => e.id === id);
    if (!u) return null;
    if (eggModal) exitEggModal();
    if (u.kind === 'digimon') ensureDigimon(u);
    else ensurePokemon(u);

    const wp = getWalkPos();
    const prevPos = wp.clone();
    const prevYaw = getWalkYaw();

    // 以伙伴当前点位为合照基准，寻找无遮挡朝向
    const cx = u.x;
    const cz = u.z;
    const cy = getGroundY(cx, cz);
    const faceYaw = Math.atan2(wp.x - cx, wp.z - cz);
    const fx = Math.sin(faceYaw);
    const fz = Math.cos(faceYaw);
    const rx = Math.cos(faceYaw);
    const rz = -Math.sin(faceYaw);

    // 主角站右侧与伙伴并肩看镜头
    const px = cx + rx * 1.12;
    const pz = cz + rz * 1.12;
    if (!isBlocked(px, pz, 0.3)) {
      setWalkPose(px, pz, faceYaw, -0.05);
    }
    const camDist = window.innerWidth <= 860 ? 5.2 : 4.2;
    const camPos = new T.Vector3(cx + fx * camDist + rx * 0.35, cy + 1.52, cz + fz * camDist + rz * 0.35);
    const lookPos = new T.Vector3(cx + rx * 0.35, cy + 1.02, cz + rz * 0.35);

    photoState = { entry: u, cx, cz, cy, faceYaw, fx, fz, rx, rz, camPos, lookPos, prevPos, prevYaw };
    return photoState;
  }

  function exitPhotoMode() {
    if (!photoState) return;
    const st = photoState;
    photoState = null;
    setWalkPose(st.prevPos.x, st.prevPos.z, st.prevYaw, -0.16);
  }

  // ==========================================================================
  // 6. 隐藏彩蛋：学苑路正门 · 德才广场「全员 20 位 + 精灵球」毕业大合影
  // ==========================================================================
  function enterEggModal() {
    if (!fantasyOn) setFantasy(true);
    if (photoState) exitPhotoMode();
    if (following) stopFollow();
    ensureAllBuilt();
    eggModal = true;
    eggView = 'wide';
    return true;
  }

  function exitEggModal() {
    if (!eggModal) return;
    eggModal = false;
    if (eggBall) eggBall.root.visible = false;
  }

  function toggleEggView() {
    eggView = eggView === 'wide' ? 'close' : 'wide';
    return eggView;
  }

  function layoutEggFullCast(tSec) {
    const baseY = getGroundY(EGG_CX, EGG_CZ);
    // 后排 8 位孩子 + 中排 8 只数码宝贝（沿 Z 展开 z = -53.8 .. -41.2，背对学苑路正门风帆拱肋与红砂岩校名碑）
    EGG_DIGIMON_ORDER.forEach((pairId, idx) => {
      const u = entries.find((e) => e.id === pairId);
      if (!u) return;
      const b = ensureDigimon(u);
      b.group.visible = true;
      b.group.position.set(0, 0, 0);
      b.group.rotation.set(0, 0, 0);
      const frac = (idx - 3.5) / 3.5; // -1 .. +1
      const zKid = EGG_CZ + frac * 5.6;
      const xKid = EGG_CX + 1.15 - Math.abs(frac) * 0.45; // 微弧半月形站位，更有大合影层次
      const zMon = zKid + (idx < 4 ? 0.25 : -0.25);
      const xMon = xKid - 1.12;
      b.kid.root.position.set(xKid, getGroundY(xKid, zKid), zKid);
      b.kid.root.rotation.y = EGG_FACE_YAW;
      b.mon.root.position.set(xMon, getGroundY(xMon, zMon), zMon);
      b.mon.root.rotation.y = EGG_FACE_YAW;
      if (b.kid.update) b.kid.update(tSec + idx * 0.2, 'wave');
      if (b.mon.update) b.mon.update(tSec + idx * 0.25);
    });

    // 前排 4 位神奇宝贝 + 中央经典红白精灵球（错落可爱蹲站，绝不挡住后排数码宝贝与孩子）
    const pokeSlots = [
      { id: 'poke_bulbasaur',  x: EGG_CX - 1.55, z: EGG_CZ - 3.35 },
      { id: 'poke_pikachu',    x: EGG_CX - 1.75, z: EGG_CZ - 0.95 },
      { id: 'poke_charmander', x: EGG_CX - 1.75, z: EGG_CZ + 0.95 },
      { id: 'poke_squirtle',   x: EGG_CX - 1.55, z: EGG_CZ + 3.50 },
    ];
    pokeSlots.forEach((sl, idx) => {
      const u = entries.find((e) => e.id === sl.id);
      if (!u) return;
      const b = ensurePokemon(u);
      b.group.visible = true;
      b.group.position.set(sl.x, getGroundY(sl.x, sl.z), sl.z);
      b.group.rotation.y = EGG_FACE_YAW;
      if (b.ball) b.ball.root.visible = false;
      if (b.sculpt.update) b.sculpt.update(tSec + idx * 0.3);
    });

    if (eggBall) {
      eggBall.root.visible = true;
      eggBall.root.position.set(EGG_CX - 2.15, baseY, EGG_CZ);
      eggBall.root.rotation.y = EGG_FACE_YAW + Math.sin(tSec * 1.4) * 0.16;
      if (eggBall.update) eggBall.update(tSec);
    }
  }

  function applyCameraOverride(cam, lookVec) {
    if (eggModal) {
      const baseY = getGroundY(EGG_CX, EGG_CZ);
      const isNarrow = window.innerWidth <= 860 || (cam.aspect && cam.aspect < 0.85);
      if (eggView === 'wide') {
        const dist = isNarrow ? 25.2 : 13.8;
        cam.position.set(EGG_CX - dist, baseY + (isNarrow ? 3.55 : 2.35), EGG_CZ);
        lookVec.set(EGG_CX + 0.6, baseY + (isNarrow ? 1.05 : 1.25), EGG_CZ);
      } else {
        const dist = isNarrow ? 14.5 : 8.6;
        cam.position.set(EGG_CX - dist, baseY + (isNarrow ? 2.05 : 1.85), EGG_CZ);
        lookVec.set(EGG_CX + 0.4, baseY + 1.12, EGG_CZ);
      }
      return true;
    }
    if (photoState) {
      cam.position.copy(photoState.camPos);
      lookVec.copy(photoState.lookPos);
      return true;
    }
    return false;
  }

  // ==========================================================================
  // 7. 主更新循环
  // ==========================================================================
  function update(dt, nowSec) {
    const weather = getWeather();
    const isSnow = weather === 'snow';
    const isRain = weather === 'rain';
    const wp = getWalkPos();
    const walking = isWalkOn();

    // 菜园冬雪覆顶开关
    gardenSnowGroup.visible = isSnow;

    // 校园 2 只写实萌宠更新（走近迎人，雨天原地避雨）
    for (let i = 0; i < pets.length; i++) {
      const p = pets[i];
      const dx = wp.x - p.homeX;
      const dz = wp.z - p.homeZ;
      const d = Math.hypot(dx, dz);
      const reach = walking && !isRain && d < 6.0 ? Math.min(1.45, Math.max(0, d - 1.35)) : 0;
      let tx = p.homeX + (dx * reach) / (d || 1);
      let tz = p.homeZ + (dz * reach) / (d || 1);
      if (isBlocked(tx, tz, 0.3)) {
        tx = p.homeX;
        tz = p.homeZ;
      }
      const moving = Math.hypot(tx - p.g.position.x, tz - p.g.position.z) > 0.05;
      p.g.position.x += (tx - p.g.position.x) * Math.min(1, dt * 3.2);
      p.g.position.z += (tz - p.g.position.z) * Math.min(1, dt * 3.2);
      p.g.position.y = getGroundY(p.g.position.x, p.g.position.z) + (moving ? 0.036 * Math.abs(Math.sin(9 * nowSec)) : 0);
      const targetYaw = walking && d < 6.0 ? Math.atan2(dx, dz) : p.homeYaw;
      const diff = Math.atan2(Math.sin(targetYaw - p.g.rotation.y), Math.cos(targetYaw - p.g.rotation.y));
      p.g.rotation.y += diff * Math.min(1, dt * 3.5);
      p.head.rotation.set(
        0.045 * Math.sin(nowSec * 2.0 + i),
        0.22 * Math.sin(nowSec * 0.85 + i),
        0.068 * Math.cos(nowSec * 1.4 + i)
      );
    }

    // 童年奇遇：冷启非漫步态且未触发过彩蛋时严格 0 构建，不占用冷启内存！
    if (!fantasyOn) {
      childhoodRoot.visible = false;
      return;
    }
    childhoodRoot.visible = true;

    if (!walking && !eggModal) {
      if (builtEver) {
        entries.forEach((u) => { if (u.built) u.built.group.visible = false; });
        if (eggBall) eggBall.root.visible = false;
      }
      return;
    }

    // 进入漫步态或大合影彩蛋时按需构建
    if (eggModal) {
      layoutEggFullCast(nowSec);
      return;
    }

    if (eggBall) eggBall.root.visible = false;

    // 步进 8 组数码宝贝环线漫步（非同行、非合影者）
    for (let i = 0; i < entries.length; i++) {
      const u = entries[i];
      if (following && following.entry === u) continue;
      if (photoState && photoState.entry === u) {
        // 合影定格朝向镜头挥手
        if (u.kind === 'digimon') {
          const b = ensureDigimon(u);
          b.group.visible = true;
          b.kid.root.position.set(photoState.cx, photoState.cy, photoState.cz);
          b.kid.root.rotation.y = photoState.faceYaw;
          const mx = photoState.cx - photoState.rx * 0.88;
          const mz = photoState.cz - photoState.rz * 0.88;
          b.mon.root.position.set(mx, getGroundY(mx, mz), mz);
          b.mon.root.rotation.y = photoState.faceYaw;
          if (b.kid.update) b.kid.update(nowSec, 'wave');
          if (b.mon.update) b.mon.update(nowSec + 0.5);
        } else {
          const b = ensurePokemon(u);
          b.group.visible = true;
          b.group.position.set(photoState.cx, photoState.cy, photoState.cz);
          b.group.rotation.y = photoState.faceYaw;
          if (b.sculpt.update) b.sculpt.update(nowSec);
        }
        continue;
      }
      if (u.kind === 'digimon' && u.wander) {
        u.wander.step(dt, wp);
      }
      // 距离玩家 95m 内按需构建并显示（既确保进场秒见又控绘制开销）
      const dist = Math.hypot(wp.x - (u.wander ? u.wander.x : u.meta.x), wp.z - (u.wander ? u.wander.z : u.meta.z));
      if (dist < 98 || u.built) {
        placeEntryAtHome(u, nowSec);
      }
    }

    if (following) {
      updateFollow(dt, nowSec);
    }
  }

  function getNearby(pos) {
    if (!fantasyOn) {
      return {
        entry: null,
        dist: Infinity,
        nearEgg: false,
        nearGarden: Math.hypot(pos.x - GARDEN_POS.x, pos.z - GARDEN_POS.z) < 5.8,
        following: null,
        photoActive: false,
        eggModal: false,
      };
    }
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < entries.length; i++) {
      const u = entries[i];
      const d = Math.hypot(pos.x - u.x, pos.z - u.z);
      if (d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    const nearEgg = Math.hypot(pos.x - EGG_CX, pos.z - EGG_CZ) < 11.5;
    const nearGarden = Math.hypot(pos.x - GARDEN_POS.x, pos.z - GARDEN_POS.z) < 5.8;
    return {
      entry: bestDist <= 5.4 ? best : null,
      dist: bestDist,
      nearEgg,
      nearGarden,
      following: following ? following.entry : null,
      photoActive: Boolean(photoState),
      eggModal,
    };
  }

  function getStats() {
    let visibleCount = 0;
    if (childhoodRoot.visible) {
      entries.forEach((u) => { if (u.built && u.built.group.visible) visibleCount++; });
    }
    return {
      fantasyOn,
      builtDigimon: digimonPool.size,
      builtPokemon: pokemonPool.size,
      visibleGroups: visibleCount,
      followingId: following ? following.entry.id : null,
      photoId: photoState ? photoState.entry.id : null,
      eggModal,
      eggView,
      petCount: pets.length,
      gardenPlots: (state.gardenPlots || []).filter((p) => p && p.cropId).length,
      eggCenter: [EGG_CX, EGG_CZ],
      gardenCenter: [GARDEN_POS.x, GARDEN_POS.z],
      entries: entries.map((u) => ({ id: u.id, kind: u.kind, zone: u.zone, x: Number(u.x.toFixed(2)), z: Number(u.z.toFixed(2)) })),
    };
  }

  return {
    update,
    getEntries: () => entries,
    getNearby,
    startFollow,
    stopFollow,
    enterPhotoMode,
    exitPhotoMode,
    enterEggModal,
    exitEggModal,
    toggleEggView,
    isCameraLocked: () => Boolean(eggModal || photoState),
    applyCameraOverride,
    rebuildGarden,
    setFantasy,
    ensureAllBuilt,
    getStats,
  };
}
