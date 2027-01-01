// 蓬溪中学 · 3D 四级台地校园跑酷金币收集与 3 种奇趣块爆裂掉落引擎
// 设计约束：首次进自由漫游惰性创建，冷启/导览/全景 0 内存/0 纹理/0 三角面增量；漫步态 5 个 InstancedMesh、<= 5 DrawCalls、<= 2,400 面、0 新增纹理
import * as THREE from 'three';
import { PARKOUR_ITEMS, PARKOUR_ITEM_MAP, PARKOUR_ROADS } from './parkour-data.js?v=34';

const STORAGE_KEY = 'pengxi_parkour_v1';
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();

const COIN_COLOR_NORMAL = new THREE.Color('#f6c945');
const COIN_COLOR_BIG = new THREE.Color('#ff921c');
const CUBE_GOLD = new THREE.Color('#f4b938');
const CUBE_TRIM = new THREE.Color('#fff1ba');
const PRISM_JADE = new THREE.Color('#2eb87e');
const PRISM_WARM = new THREE.Color('#ff8c3a');
const STAR_PURPLE = new THREE.Color('#7f4cc2');
const STAR_GOLD = new THREE.Color('#f7d05c');
const WHITE_PAGE = new THREE.Color('#fcf8ee');

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

function setMat(im, idx, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, color = null) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  _s.set(sx, sy, sz);
  _m4.compose(_p, _q, _s);
  im.setMatrixAt(idx, _m4);
  if (color) im.setColorAt(idx, color);
}

function closestSeg2D(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const l2 = vx * vx + vz * vz;
  if (l2 < 1e-8) return { t: 0, dist: Math.hypot(px - ax, pz - az) };
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  return { t, dist: Math.hypot(px - (ax + vx * t), pz - (az + vz * t)) };
}

export class PengxiParkourSystem {
  constructor(ctx) {
    // ctx: { isBlocked, groundYAt, isMuted, onHudUpdate, onItemCollected, onComboChange }
    this.isBlocked = ctx.isBlocked;
    this.groundYAt = ctx.groundYAt;
    this.isMuted = ctx.isMuted || (() => false);
    this.onHudUpdate = ctx.onHudUpdate || (() => {});
    this.onItemCollected = ctx.onItemCollected || (() => {});
    this.onComboChange = ctx.onComboChange || (() => {});
    this.onCoinCollected = ctx.onCoinCollected || (() => {});

    this.group = new THREE.Group();
    this.group.name = 'pengxiParkourSystem';
    this.group.userData.noBatch = true;
    this.group.visible = false;

    this.elapsed = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.prevFoot = null;
    this.audioCtx = null;
    this.hasEnteredWalkOnce = false;

    this.state = this._loadState();
    this.roads = this._buildRoadSamplers();
    this._initMeshes();

    this.coinGroups = [];
    this.specialBlocks = [];
    this.burstParticles = [];
    this.activeDrops = [];

    this.spawnAll();
    this._syncInstances();
  }

  _loadState() {
    const fallback = { coins: 0, bestCombo: 0, collected: {} };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      const collected = {};
      if (parsed.collected && typeof parsed.collected === 'object') {
        for (const [k, v] of Object.entries(parsed.collected)) {
          if (PARKOUR_ITEM_MAP.has(k) && v && typeof v === 'object') {
            collected[k] = {
              count: Math.max(1, Number(v.count) || 1),
              firstRoad: String(v.firstRoad || '德才广场中轴大道'),
              firstAt: Number(v.firstAt) || Date.now(),
            };
          }
        }
      }
      return {
        coins: Math.max(0, Number(parsed.coins) || 0),
        bestCombo: Math.max(0, Number(parsed.bestCombo) || 0),
        collected,
      };
    } catch (_) {
      return fallback;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  resetProgress() {
    this.state = { coins: 0, bestCombo: 0, collected: {} };
    this.combo = 0;
    this.comboTimer = 0;
    this._saveState();
    this.onComboChange(0);
    this.onHudUpdate(this.getHudStats(), false);
  }

  getHudStats() {
    return {
      coins: this.state.coins,
      bestCombo: this.state.bestCombo,
      collectedCount: Object.keys(this.state.collected).length,
      totalItems: PARKOUR_ITEMS.length,
      combo: this.combo,
    };
  }

  addCoins(amount) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (!n) return this.state.coins;
    this.state.coins += n;
    this._saveState();
    this.onHudUpdate(this.getHudStats(), true);
    return this.state.coins;
  }

  spendCoins(amount) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (!n || this.state.coins < n) return false;
    this.state.coins -= n;
    this._saveState();
    this.onHudUpdate(this.getHudStats(), true);
    return true;
  }

  _buildRoadSamplers() {
    const out = [];
    for (const meta of PARKOUR_ROADS) {
      const pts = meta.points || [];
      if (pts.length < 2) continue;
      const segs = [];
      let totalLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1];
        const bx = pts[i + 1][0], bz = pts[i + 1][1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.2) continue;
        segs.push({ ax, az, bx, bz, len, s0: totalLen, tx: (bx - ax) / len, tz: (bz - az) / len });
        totalLen += len;
      }
      if (totalLen < 20) continue;
      out.push({
        id: meta.id,
        name: meta.name,
        width: meta.width || 6.0,
        totalLen,
        segs,
        sampleAt(s) {
          const clamped = Math.max(0, Math.min(totalLen, s));
          for (let i = 0; i < segs.length; i++) {
            const sg = segs[i];
            if (clamped <= sg.s0 + sg.len || i === segs.length - 1) {
              const u = Math.max(0, Math.min(1, (clamped - sg.s0) / sg.len));
              return {
                x: sg.ax + (sg.bx - sg.ax) * u,
                z: sg.az + (sg.bz - sg.az) * u,
                tx: sg.tx,
                tz: sg.tz,
                nx: -sg.tz,
                nz: sg.tx,
              };
            }
          }
          const last = segs[segs.length - 1];
          return { x: last.bx, z: last.bz, tx: last.tx, tz: last.tz, nx: -last.tz, nz: last.tx };
        },
      });
    }
    return out;
  }

  _initMeshes() {
    // 严格 5 个共享低面数纯色 InstancedMesh（0 新增纹理、<= 5 DrawCalls、<= 2,400 面）
    const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.10, 8, 1);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.68,
      emissive: new THREE.Color('#6b4300'),
      emissiveIntensity: 0.32,
    });
    this.coinIM = new THREE.InstancedMesh(coinGeo, coinMat, 72);
    this.coinIM.name = 'pengxiParkourCoinIM';
    this.coinIM.frustumCulled = false;
    this.coinIM.count = 0;
    this.group.add(this.coinIM);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.25,
      emissive: new THREE.Color('#2d1f0a'),
      emissiveIntensity: 0.18,
    });
    this.boxIM = new THREE.InstancedMesh(boxGeo, boxMat, 72);
    this.boxIM.name = 'pengxiParkourBoxIM';
    this.boxIM.frustumCulled = false;
    this.boxIM.count = 0;
    this.group.add(this.boxIM);

    const octaGeo = new THREE.OctahedronGeometry(0.46, 0);
    const octaMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.35,
      emissive: new THREE.Color('#1f2622'),
      emissiveIntensity: 0.24,
    });
    this.octaIM = new THREE.InstancedMesh(octaGeo, octaMat, 112);
    this.octaIM.name = 'pengxiParkourOctaIM';
    this.octaIM.frustumCulled = false;
    this.octaIM.count = 0;
    this.group.add(this.octaIM);

    const bowlGeo = new THREE.CylinderGeometry(0.42, 0.26, 0.38, 8, 1);
    const bowlMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.12,
    });
    this.bowlIM = new THREE.InstancedMesh(bowlGeo, bowlMat, 24);
    this.bowlIM.name = 'pengxiParkourBowlIM';
    this.bowlIM.frustumCulled = false;
    this.bowlIM.count = 0;
    this.group.add(this.bowlIM);

    const ringGeo = new THREE.RingGeometry(0.68, 0.94, 12);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    this.ringIM = new THREE.InstancedMesh(ringGeo, ringMat, 28);
    this.ringIM.name = 'pengxiParkourRingIM';
    this.ringIM.frustumCulled = false;
    this.ringIM.count = 0;
    this.group.add(this.ringIM);

    for (const im of [this.coinIM, this.boxIM, this.octaIM, this.bowlIM, this.ringIM]) {
      setMat(im, 0, 0, -999, 0, 0.001, 0.001, 0.001, 0, 0, 0, COIN_COLOR_NORMAL);
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.count = 0;
    }
  }

  isLegalXZ(x, z) {
    if (x < -256 || x > 180 || z < -150 || z > 198) return false;
    if (this.isBlocked && this.isBlocked(x, z, 0.72)) return false;
    return true;
  }

  _groundY(x, z) {
    return this.groundYAt ? this.groundYAt(x, z) : 2.35;
  }

  _pickBlockKind(seed = null) {
    const kinds = ['cube', 'prism', 'star'];
    if (seed !== null) return kinds[seed % 3];
    return kinds[Math.floor(Math.random() * 3)];
  }

  _buildArcOnRoad(road, startS, dir, kind, opts = {}) {
    let offsets = [];
    let step = 3.2;
    let snakeAmp = 0;
    if (kind === 'A') {
      const cnt = opts.count || 5;
      offsets = Array.from({ length: cnt }, () => 0.95);
      step = 3.2;
      snakeAmp = Math.min(0.65, Math.max(0.20, (road.width - 3.4) * 0.14));
    } else if (kind === 'B') {
      // 二段跳 3.5m 抛物线
      offsets = [1.25, 2.40, 3.50, 2.40, 1.25];
      step = 3.2;
    } else {
      // 三段跳前空翻 5.2m 云端桥
      offsets = [1.35, 2.55, 3.90, 5.20, 3.90, 2.55, 1.35];
      step = 3.3;
    }

    const totalArc = (offsets.length - 1) * step;
    const endS = startS + dir * totalArc;
    if (startS < 3 || endS < 3 || startS > road.totalLen - 3 || endS > road.totalLen - 3) return null;

    const lateralSign = Math.random() < 0.5 ? 1 : -1;
    const pts = [];
    for (let i = 0; i < offsets.length; i++) {
      const s = startS + dir * i * step;
      const sm = road.sampleAt(s);
      const lat = snakeAmp ? Math.sin((i / Math.max(1, offsets.length - 1)) * Math.PI) * snakeAmp * lateralSign : 0;
      const x = sm.x + sm.nx * lat;
      const z = sm.z + sm.nz * lat;
      if (!this.isLegalXZ(x, z)) return null;
      const groundY = this._groundY(x, z);
      pts.push({ x, z, groundY, offsetY: offsets[i], y: groundY + offsets[i] });
    }

    const mid = pts[Math.floor(pts.length / 2)];
    const coins = [];
    let embeddedBlock = null;
    const wantBlock = opts.forceBlock !== undefined ? opts.forceBlock : (kind === 'C' && Math.random() < 0.72);

    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      const isApex = (kind === 'C' && i === 3);
      if (isApex && wantBlock) {
        embeddedBlock = {
          id: 'blk_' + Math.random().toString(36).slice(2, 9),
          roadId: road.id,
          roadName: road.name,
          kind: opts.blockKind || this._pickBlockKind(),
          x: pt.x,
          y: pt.y,
          z: pt.z,
          groundY: pt.groundY,
          offsetY: pt.offsetY,
          collected: false,
          respawnAt: 0,
        };
        continue;
      }
      const isBig = isApex && !wantBlock;
      coins.push({
        x: pt.x,
        y: pt.y,
        z: pt.z,
        groundY: pt.groundY,
        offsetY: pt.offsetY,
        value: isBig ? 5 : 1,
        big: isBig,
        collected: false,
        magnetT: 0,
        magnetFrom: null,
        phase: i * 0.45,
      });
    }

    return {
      id: 'grp_' + Math.random().toString(36).slice(2, 9),
      roadId: road.id,
      roadName: road.name,
      kind,
      centerXZ: { x: mid.x, z: mid.z },
      coins,
      embeddedBlock,
      respawnAt: 0,
    };
  }

  _trySpawnRandomGroup(kind, avoidPos = null, minDist = 0, maxDist = 9999, preferredRoadId = null, opts = {}) {
    if (!this.roads.length) return null;
    for (let attempt = 0; attempt < 28; attempt++) {
      const road = (preferredRoadId && attempt < 16)
        ? (this.roads.find((r) => r.id === preferredRoadId) || this.roads[Math.floor(Math.random() * this.roads.length)])
        : this.roads[Math.floor(Math.random() * this.roads.length)];
      const needLen = kind === 'C' ? 24 : 16;
      if (road.totalLen < needLen + 6) continue;
      const startS = 3 + Math.random() * Math.max(1, road.totalLen - needLen - 6);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const grp = this._buildArcOnRoad(road, startS, dir, kind, opts);
      if (!grp) continue;
      if (avoidPos) {
        const d = Math.hypot(grp.centerXZ.x - avoidPos.x, grp.centerXZ.z - avoidPos.z);
        if (d < minDist || d > maxDist) continue;
      }
      let tooClose = false;
      for (const ex of this.coinGroups) {
        if (Math.hypot(ex.centerXZ.x - grp.centerXZ.x, ex.centerXZ.z - grp.centerXZ.z) < 22) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      return grp;
    }
    return null;
  }

  _trySpawnStandaloneBlock(blockKind, offsetY, avoidPos = null, minDist = 0, maxDist = 9999, preferredRoadId = null) {
    if (!this.roads.length) return null;
    for (let attempt = 0; attempt < 28; attempt++) {
      const road = (preferredRoadId && attempt < 16)
        ? (this.roads.find((r) => r.id === preferredRoadId) || this.roads[Math.floor(Math.random() * this.roads.length)])
        : this.roads[Math.floor(Math.random() * this.roads.length)];
      const s = 4 + Math.random() * Math.max(1, road.totalLen - 8);
      const sm = road.sampleAt(s);
      const lat = (Math.random() - 0.5) * Math.min(1.4, Math.max(0.2, road.width - 3.6));
      const x = sm.x + sm.nx * lat;
      const z = sm.z + sm.nz * lat;
      if (!this.isLegalXZ(x, z)) continue;
      if (avoidPos) {
        const d = Math.hypot(x - avoidPos.x, z - avoidPos.z);
        if (d < minDist || d > maxDist) continue;
      }
      let tooClose = false;
      for (const b of this.specialBlocks) {
        if (!b.collected && Math.hypot(b.x - x, b.z - z) < 20) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      const groundY = this._groundY(x, z);
      return {
        id: 'blk_' + Math.random().toString(36).slice(2, 9),
        roadId: road.id,
        roadName: road.name,
        kind: blockKind,
        x,
        y: groundY + offsetY,
        z,
        groundY,
        offsetY,
        collected: false,
        respawnAt: 0,
      };
    }
    return null;
  }

  spawnAll(anchorPos = null, anchorYaw = null) {
    this.coinGroups = [];
    this.specialBlocks = [];
    this.burstParticles = [];
    this.activeDrops = [];

    // 8 条蓬中白名单校道各 1 组（3 贴地 A + 3 二段跳 3.5m B + 2 三段跳 5.2m 云端桥 C），总面数稳控 <= 2,400 面
    const plan = [
      { kind: 'A', road: 'road_plaza_axis' },
      { kind: 'B', road: 'road_north_ring' },
      { kind: 'C', road: 'road_shuan_avenue', forceBlock: true, blockKind: 'star' },
      { kind: 'B', road: 'road_qinxin_slope' },
      { kind: 'A', road: 'road_dorm_west' },
      { kind: 'B', road: 'road_gym_avenue' },
      { kind: 'C', road: 'road_track_west', forceBlock: false },
      { kind: 'A', road: 'road_track_east' },
    ];

    for (const item of plan) {
      const grp = this._trySpawnRandomGroup(item.kind, null, 0, 9999, item.road, {
        forceBlock: item.forceBlock,
        blockKind: item.blockKind,
      });
      if (grp) {
        this.coinGroups.push(grp);
        if (grp.embeddedBlock) {
          grp.embeddedBlock.groupId = grp.id;
          this.specialBlocks.push(grp.embeddedBlock);
        }
      }
    }

    const standaloneSpecs = [
      { kind: 'cube', offsetY: 1.35, road: 'road_plaza_axis' },
      { kind: 'prism', offsetY: 1.35, road: 'road_qinxin_slope' },
      { kind: 'star', offsetY: 2.85, road: 'road_gym_avenue' },
      { kind: 'cube', offsetY: 1.35, road: 'road_north_ring' },
      { kind: 'prism', offsetY: 1.35, road: 'road_track_east' },
      { kind: 'star', offsetY: 2.85, road: 'road_dorm_west' },
    ];
    for (const sp of standaloneSpecs) {
      if (this.specialBlocks.length >= 7) break;
      const blk = this._trySpawnStandaloneBlock(sp.kind, sp.offsetY, null, 0, 9999, sp.road);
      if (blk) this.specialBlocks.push(blk);
    }

    if (anchorPos) {
      this.ensureNearby(anchorPos, anchorYaw !== null ? anchorYaw : -Math.PI / 2);
    }
    this._syncInstances();
  }

  // 进入漫游或切换传送点时，确保前方 10~46m 视野内必有至少 1 组金币与 1 个奇趣块
  ensureNearby(pos, yaw = -Math.PI / 2) {
    if (!pos || !this.roads.length) return;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);

    const hasNearCoins = this.coinGroups.some((g) => {
      if (!g.coins.some((c) => !c.collected)) return false;
      const dx = g.centerXZ.x - pos.x, dz = g.centerXZ.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 6 || d > 48) return false;
      const dot = (dx * fx + dz * fz) / Math.max(0.001, d);
      return dot > 0.2 || d < 26;
    });

    const hasNearBlock = this.specialBlocks.some((b) => {
      if (b.collected) return false;
      const dx = b.x - pos.x, dz = b.z - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 5 || d > 48) return false;
      const dot = (dx * fx + dz * fz) / Math.max(0.001, d);
      return dot > 0.15 || d < 26;
    });

    if (hasNearCoins && hasNearBlock) return;

    let bestRoad = null, bestS = 0, bestScore = Infinity, bestDir = 1;
    const lookX = pos.x + fx * 18, lookZ = pos.z + fz * 18;
    for (const road of this.roads) {
      for (let s = 4; s <= road.totalLen - 16; s += 3) {
        const sm = road.sampleAt(s);
        const dPlayer = Math.hypot(sm.x - pos.x, sm.z - pos.z);
        if (dPlayer < 7 || dPlayer > 46) continue;
        const dLook = Math.hypot(sm.x - lookX, sm.z - lookZ);
        const dir = (sm.tx * fx + sm.tz * fz) >= 0 ? 1 : -1;
        const endS = s + dir * 13;
        if (endS < 3 || endS > road.totalLen - 3) continue;
        if (dLook < bestScore && this.isLegalXZ(sm.x, sm.z)) {
          bestScore = dLook;
          bestRoad = road;
          bestS = s;
          bestDir = dir;
        }
      }
    }
    if (!bestRoad) return;

    if (!hasNearCoins) {
      const arc = this._buildArcOnRoad(bestRoad, bestS, bestDir, 'B', { forceBlock: false })
        || this._buildArcOnRoad(bestRoad, bestS, bestDir, 'A', { count: 5, forceBlock: false });
      if (arc) {
        let farIdx = 0, farDist = -1;
        this.coinGroups.forEach((g, idx) => {
          const d = Math.hypot(g.centerXZ.x - pos.x, g.centerXZ.z - pos.z);
          if (d > farDist) { farDist = d; farIdx = idx; }
        });
        if (this.coinGroups.length >= 8) this.coinGroups[farIdx] = arc;
        else this.coinGroups.push(arc);
      }
    }

    if (!hasNearBlock) {
      const candS = [bestS + bestDir * 17, bestS - bestDir * 8, bestS + bestDir * 6, bestS];
      for (const cs of candS) {
        if (cs < 3 || cs > bestRoad.totalLen - 3) continue;
        const sm = bestRoad.sampleAt(cs);
        if (!this.isLegalXZ(sm.x, sm.z)) continue;
        const groundY = this._groundY(sm.x, sm.z);
        const newBlk = {
          id: 'blk_' + Math.random().toString(36).slice(2, 9),
          roadId: bestRoad.id,
          roadName: bestRoad.name,
          kind: this._pickBlockKind(),
          x: sm.x,
          y: groundY + 1.35,
          z: sm.z,
          groundY,
          offsetY: 1.35,
          collected: false,
          respawnAt: 0,
        };
        let farIdx = 0, farDist = -1;
        this.specialBlocks.forEach((b, idx) => {
          const d = Math.hypot(b.x - pos.x, b.z - pos.z);
          if (d > farDist) { farDist = d; farIdx = idx; }
        });
        if (this.specialBlocks.length >= 7) this.specialBlocks[farIdx] = newBlk;
        else this.specialBlocks.push(newBlk);
        break;
      }
    }

    this._syncInstances();
  }

  findNearestSpecial(pos) {
    let best = null, bestD = Infinity;
    for (const b of this.specialBlocks) {
      if (b.collected) continue;
      const d = Math.hypot(b.x - pos.x, b.z - pos.z);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (!best) {
      this.spawnAll(pos, -Math.PI / 2);
      best = this.specialBlocks.find((b) => !b.collected) || null;
    }
    if (!best) return null;
    const road = this.roads.find((r) => r.id === best.roadId);
    let landX = best.x, landZ = best.z;
    if (road) {
      let bestS = 0, minD = Infinity;
      for (let s = 0; s <= road.totalLen; s += 2) {
        const sm = road.sampleAt(s);
        const d = Math.hypot(sm.x - best.x, sm.z - best.z);
        if (d < minD) { minD = d; bestS = s; }
      }
      for (const delta of [-9, 9, -6, 6, -4, 4]) {
        const sm = road.sampleAt(bestS + delta);
        if (this.isLegalXZ(sm.x, sm.z) && Math.hypot(sm.x - best.x, sm.z - best.z) >= 4) {
          landX = sm.x;
          landZ = sm.z;
          break;
        }
      }
    }
    const lookYaw = Math.atan2(best.x - landX, best.z - landZ);
    return { block: best, x: landX, z: landZ, yaw: lookYaw };
  }

  setVisible(visible, walkPos = null, walkYaw = -Math.PI / 2) {
    const v = Boolean(visible);
    if (this.group.visible !== v) {
      this.group.visible = v;
      if (v) {
        this.prevFoot = null;
        if (!this.hasEnteredWalkOnce && walkPos) {
          this.hasEnteredWalkOnce = true;
          this.ensureNearby(walkPos, walkYaw);
        }
        this._syncInstances();
      } else {
        this.prevFoot = null;
        if (this.combo > 0) {
          this.combo = 0;
          this.comboTimer = 0;
          this.onComboChange(0);
        }
      }
    }
  }

  _ensureAudio() {
    if (this.isMuted()) return null;
    try {
      if (!this.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.audioCtx = new AC();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
      return this.audioCtx;
    } catch (_) {
      return null;
    }
  }

  _playTone(freq, dur, gainPeak = 0.11, type = 'sine', delay = 0) {
    const ctx = this._ensureAudio();
    if (!ctx || this.isMuted()) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
    } catch (_) {}
  }

  _playCoinSound(combo, big = false) {
    const f = PENTATONIC[Math.min(PENTATONIC.length - 1, Math.max(0, (combo - 1) % PENTATONIC.length))];
    this._playTone(f, big ? 0.20 : 0.12, big ? 0.13 : 0.09, 'sine', 0);
    if (big) this._playTone(f * 1.5, 0.18, 0.08, 'triangle', 0.05);
  }

  _playBlockBreakSound() {
    this._playTone(659.25, 0.14, 0.11, 'triangle', 0);
    this._playTone(987.77, 0.20, 0.12, 'sine', 0.06);
  }

  _playCollectSound(isNew) {
    this._playTone(523.25, 0.16, 0.09, 'sine', 0);
    this._playTone(659.25, 0.18, 0.10, 'sine', 0.065);
    this._playTone(783.99, 0.24, 0.11, 'sine', 0.13);
    if (isNew) this._playTone(1046.5, 0.30, 0.11, 'sine', 0.20);
  }

  _pickItemForBlock(block) {
    const catByKind = { cube: 'history', prism: 'daily', star: 'landmark' };
    const cat = catByKind[block.kind] || 'history';
    const pool = PARKOUR_ITEMS.filter((it) => it.cat === cat);
    const uncollected = pool.filter((it) => !this.state.collected[it.id]);
    if (uncollected.length && Math.random() < 0.85) {
      const roadMatch = uncollected.filter((it) => (it.preferRoads || []).includes(block.roadId));
      const pickFrom = roadMatch.length ? roadMatch : uncollected;
      return pickFrom[Math.floor(Math.random() * pickFrom.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)] || PARKOUR_ITEMS[0];
  }

  _breakBlock(block) {
    block.collected = true;
    block.respawnAt = this.elapsed + 14;
    this._playBlockBreakSound();

    const palette = block.kind === 'cube'
      ? [CUBE_GOLD, CUBE_TRIM, COIN_COLOR_BIG]
      : block.kind === 'prism'
        ? [PRISM_JADE, PRISM_WARM, CUBE_TRIM]
        : [STAR_PURPLE, STAR_GOLD, WHITE_PAGE];

    // 12 星屑爆裂粒子
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 2.4 + Math.random() * 2.8;
      this.burstParticles.push({
        x: block.x,
        y: block.y,
        z: block.z,
        vx: Math.cos(ang) * spd,
        vy: 2.8 + Math.random() * 3.0,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.62 + Math.random() * 0.22,
        color: palette[i % palette.length],
        spin: (Math.random() - 0.5) * 12,
      });
    }

    const item = this._pickItemForBlock(block);
    const dropGround = this._groundY(block.x, block.z);
    const randAng = Math.random() * Math.PI * 2;
    this.activeDrops.push({
      item,
      roadName: block.roadName,
      sx: block.x,
      sy: block.y,
      sz: block.z,
      lx: block.x + Math.cos(randAng) * 1.0,
      ly: dropGround + 0.38,
      lz: block.z + Math.sin(randAng) * 1.0,
      x: block.x,
      y: block.y,
      z: block.z,
      age: 0,
      spin: 0,
    });
  }

  _collectItem(item, roadName) {
    const prev = this.state.collected[item.id];
    const isNew = !prev;
    let bonusCoins = 0;
    if (isNew) {
      this.state.collected[item.id] = {
        count: 1,
        firstRoad: String(roadName || '德才广场中轴大道'),
        firstAt: Date.now(),
      };
      bonusCoins = 5;
      this.state.coins += bonusCoins;
    } else {
      prev.count = (prev.count || 1) + 1;
      bonusCoins = 10;
      this.state.coins += bonusCoins;
    }
    this._saveState();
    this._playCollectSound(isNew);
    this.onHudUpdate(this.getHudStats(), true);
    this.onItemCollected({
      item,
      isNew,
      bonusCoins,
      count: this.state.collected[item.id].count,
      roadName: String(roadName || '德才广场中轴大道'),
      totalCollected: Object.keys(this.state.collected).length,
      totalItems: PARKOUR_ITEMS.length,
    });
  }

  _collectCoin(coin) {
    coin.collected = true;
    this.state.coins += coin.value;
    this.combo += 1;
    this.comboTimer = 2.6;
    if (this.combo > this.state.bestCombo) this.state.bestCombo = this.combo;
    this._saveState();
    this._playCoinSound(this.combo, coin.big);
    this.onComboChange(this.combo);
    this.onHudUpdate(this.getHudStats(), true);
    this.onCoinCollected({ value: coin.value, totalCoins: this.state.coins, big: Boolean(coin.big) });
  }

  // 4× 极速防穿隧扫掠碰撞 + 轻磁吸 + 粒子与 3D 掉落更新
  update(dt, walkPos, walkJumpY = 0) {
    if (!this.group.visible) return;
    dt = Math.min(0.08, Math.max(0.001, dt));
    this.elapsed += dt;

    const footX = walkPos.x;
    const footZ = walkPos.z;
    const footY = this._groundY(footX, footZ) + (walkJumpY || 0);
    const chestY = footY + 0.96;

    if (!this.prevFoot) {
      this.prevFoot = { x: footX, y: footY, z: footZ };
    }

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
        this.onComboChange(0);
      }
    }

    const ax = this.prevFoot.x, ay = this.prevFoot.y, az = this.prevFoot.z;
    const bx = footX, by = footY, bz = footZ;

    for (const grp of this.coinGroups) {
      let allDone = true;
      for (const c of grp.coins) {
        if (c.collected) continue;
        allDone = false;

        if (c.magnetT > 0) {
          c.magnetT += dt / 0.14;
          const u = Math.min(1, c.magnetT);
          c.x = c.magnetFrom.x + (footX - c.magnetFrom.x) * u;
          c.y = c.magnetFrom.y + (chestY - c.magnetFrom.y) * u;
          c.z = c.magnetFrom.z + (footZ - c.magnetFrom.z) * u;
          if (u >= 1) this._collectCoin(c);
          continue;
        }

        const seg = closestSeg2D(c.x, c.z, ax, az, bx, bz);
        const fyt = ay + (by - ay) * seg.t;
        const inVert = c.y >= fyt - 0.35 && c.y <= fyt + 2.45;
        if (seg.dist <= 1.75 && inVert) {
          this._collectCoin(c);
        } else if (seg.dist <= 3.0 && c.y >= fyt - 0.55 && c.y <= fyt + 2.85) {
          c.magnetT = 0.01;
          c.magnetFrom = { x: c.x, y: c.y, z: c.z };
        }
      }

      if (allDone) {
        if (!grp.respawnAt) {
          grp.respawnAt = this.elapsed + 14;
        } else if (this.elapsed >= grp.respawnAt) {
          const fresh = this._trySpawnRandomGroup(grp.kind, { x: footX, z: footZ }, 28, 180);
          if (fresh) {
            grp.roadId = fresh.roadId;
            grp.roadName = fresh.roadName;
            grp.centerXZ = fresh.centerXZ;
            grp.coins = fresh.coins;
            grp.respawnAt = 0;
            if (fresh.embeddedBlock && this.specialBlocks.length < 7) {
              fresh.embeddedBlock.groupId = grp.id;
              this.specialBlocks.push(fresh.embeddedBlock);
            }
          } else {
            grp.respawnAt = this.elapsed + 5;
          }
        }
      }
    }

    for (let i = 0; i < this.specialBlocks.length; i++) {
      const blk = this.specialBlocks[i];
      if (!blk.collected) {
        const seg = closestSeg2D(blk.x, blk.z, ax, az, bx, bz);
        const fyt = ay + (by - ay) * seg.t;
        const inVert = blk.y >= fyt - 0.45 && blk.y <= fyt + 2.65;
        if (seg.dist <= 2.05 && inVert) this._breakBlock(blk);
      } else if (blk.respawnAt && this.elapsed >= blk.respawnAt) {
        const nextOff = Math.random() < 0.5 ? 1.35 : (Math.random() < 0.78 ? 2.85 : 4.2);
        const fresh = this._trySpawnStandaloneBlock(this._pickBlockKind(), nextOff, { x: footX, z: footZ }, 26, 180);
        if (fresh) this.specialBlocks[i] = fresh;
        else blk.respawnAt = this.elapsed + 5;
      }
    }

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const pt = this.burstParticles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) { this.burstParticles.splice(i, 1); continue; }
      pt.vy -= 14.0 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
    }

    for (let i = this.activeDrops.length - 1; i >= 0; i--) {
      const d = this.activeDrops[i];
      d.age += dt;
      d.spin += dt * 5.2;
      if (d.age <= 0.55) {
        const u = d.age / 0.55;
        if (u < 0.72) {
          const p = u / 0.72;
          d.x = d.sx + (d.lx - d.sx) * p;
          d.z = d.sz + (d.lz - d.sz) * p;
          const base = d.sy + (d.ly - d.sy) * p;
          d.y = base + Math.sin(p * Math.PI) * 1.25;
        } else {
          const b = (u - 0.72) / 0.28;
          d.x = d.lx;
          d.z = d.lz;
          d.y = d.ly + Math.sin(b * Math.PI) * 0.32;
        }
      } else if (d.age < 1.15) {
        const u = (d.age - 0.55) / 0.60;
        const ease = u * u * (3 - 2 * u);
        const mx = (d.lx + footX) * 0.5;
        const mz = (d.lz + footZ) * 0.5;
        const my = Math.max(d.ly, chestY) + 1.05;
        const inv = 1 - ease;
        d.x = inv * inv * d.lx + 2 * inv * ease * mx + ease * ease * footX;
        d.y = inv * inv * d.ly + 2 * inv * ease * my + ease * ease * chestY;
        d.z = inv * inv * d.lz + 2 * inv * ease * mz + ease * ease * footZ;
      } else {
        this._collectItem(d.item, d.roadName);
        this.activeDrops.splice(i, 1);
      }
    }

    this.prevFoot.x = footX;
    this.prevFoot.y = footY;
    this.prevFoot.z = footZ;

    this._syncInstances();
  }

  _syncInstances() {
    const t = this.elapsed;
    let cIdx = 0, bIdx = 0, oIdx = 0, wIdx = 0, rIdx = 0;

    for (const grp of this.coinGroups) {
      for (const c of grp.coins) {
        if (c.collected || cIdx >= this.coinIM.instanceMatrix.count) continue;
        const bob = c.magnetT > 0 ? 0 : Math.sin(t * 3.1 + c.phase) * 0.10;
        const sc = c.big ? 1.35 : 1.0;
        setMat(this.coinIM, cIdx++, c.x, c.y + bob, c.z, sc, sc, sc, 0, t * 2.8 + c.phase, 0, c.big ? COIN_COLOR_BIG : COIN_COLOR_NORMAL);
      }
    }

    for (const blk of this.specialBlocks) {
      if (blk.collected) continue;
      const bob = Math.sin(t * 2.4 + blk.x * 0.08) * 0.15;
      const py = blk.y + bob;
      const ry = t * 1.45;
      if (blk.kind === 'cube') {
        if (bIdx + 3 <= this.boxIM.instanceMatrix.count) {
          setMat(this.boxIM, bIdx++, blk.x, py, blk.z, 0.82, 0.82, 0.82, 0.42, ry, 0.36, CUBE_GOLD);
          setMat(this.boxIM, bIdx++, blk.x, py, blk.z, 0.90, 0.18, 0.90, 0.42, ry, 0.36, CUBE_TRIM);
          setMat(this.boxIM, bIdx++, blk.x, py, blk.z, 0.18, 0.90, 0.90, 0.42, ry, 0.36, CUBE_TRIM);
        }
        if (rIdx + 2 <= this.ringIM.instanceMatrix.count) {
          setMat(this.ringIM, rIdx++, blk.x, py, blk.z, 0.98, 1.0, 0.98, 0.45, ry * 0.8, -0.32, CUBE_TRIM);
          setMat(this.ringIM, rIdx++, blk.x, blk.groundY + 0.05, blk.z, 0.65, 1.0, 0.65, 0, 0, 0, CUBE_GOLD);
        }
      } else if (blk.kind === 'prism') {
        if (oIdx + 1 <= this.octaIM.instanceMatrix.count) {
          setMat(this.octaIM, oIdx++, blk.x, py, blk.z, 0.92, 1.42, 0.92, 0, ry * 1.25, 0, PRISM_JADE);
        }
        if (rIdx + 2 <= this.ringIM.instanceMatrix.count) {
          setMat(this.ringIM, rIdx++, blk.x, py, blk.z, 0.95, 1.0, 0.95, 0.14, -ry, 0.14, PRISM_WARM);
          setMat(this.ringIM, rIdx++, blk.x, blk.groundY + 0.05, blk.z, 0.65, 1.0, 0.65, 0, 0, 0, PRISM_JADE);
        }
      } else {
        if (oIdx + 2 <= this.octaIM.instanceMatrix.count) {
          setMat(this.octaIM, oIdx++, blk.x, py, blk.z, 1.06, 1.06, 1.06, 0.28, ry * 1.1, 0.22, STAR_PURPLE);
          setMat(this.octaIM, oIdx++, blk.x, py, blk.z, 1.02, 1.02, 1.02, Math.PI * 0.25 + 0.28, ry * 1.1 + Math.PI * 0.25, 0.22, STAR_GOLD);
        }
        if (rIdx + 2 <= this.ringIM.instanceMatrix.count) {
          setMat(this.ringIM, rIdx++, blk.x, py, blk.z, 1.02, 1.0, 1.02, -0.42, ry, 0.34, STAR_GOLD);
          setMat(this.ringIM, rIdx++, blk.x, blk.groundY + 0.05, blk.z, 0.65, 1.0, 0.65, 0, 0, 0, STAR_PURPLE);
        }
      }
    }

    for (const pt of this.burstParticles) {
      if (oIdx >= this.octaIM.instanceMatrix.count) break;
      const remain = Math.max(0.05, 1 - pt.life / pt.maxLife);
      const sc = 0.25 * remain;
      setMat(this.octaIM, oIdx++, pt.x, pt.y, pt.z, sc, sc, sc, pt.life * pt.spin, pt.life * 6, 0, pt.color);
    }

    // 4 套 3D 掉落道具（book / bag / bowl / badge）
    for (const d of this.activeDrops) {
      const it = d.item;
      const colMain = _c.set(it.colorHex || '#b84a39').clone();
      const colAcc = _c.set(it.accentHex || '#f5d27a').clone();
      const ry = d.spin;
      const sc = d.age > 0.90 ? Math.max(0.35, 1 - (d.age - 0.90) / 0.30) : 1.0;

      if (it.modelType === 'book') {
        if (bIdx + 3 <= this.boxIM.instanceMatrix.count) {
          setMat(this.boxIM, bIdx++, d.x, d.y, d.z, 0.50 * sc, 0.66 * sc, 0.14 * sc, 0.2, ry, 0.1, colMain);
          setMat(this.boxIM, bIdx++, d.x, d.y, d.z, 0.46 * sc, 0.61 * sc, 0.17 * sc, 0.2, ry, 0.1, WHITE_PAGE);
          setMat(this.boxIM, bIdx++, d.x, d.y + 0.07 * sc, d.z, 0.32 * sc, 0.12 * sc, 0.18 * sc, 0.2, ry, 0.1, colAcc);
        }
      } else if (it.modelType === 'bag') {
        if (bIdx + 3 <= this.boxIM.instanceMatrix.count) {
          setMat(this.boxIM, bIdx++, d.x, d.y, d.z, 0.52 * sc, 0.62 * sc, 0.30 * sc, 0.1, ry, 0, colMain);
          setMat(this.boxIM, bIdx++, d.x + Math.sin(ry) * 0.14 * sc, d.y - 0.09 * sc, d.z + Math.cos(ry) * 0.14 * sc, 0.38 * sc, 0.28 * sc, 0.12 * sc, 0.1, ry, 0, colAcc);
          setMat(this.boxIM, bIdx++, d.x, d.y + 0.34 * sc, d.z, 0.22 * sc, 0.09 * sc, 0.09 * sc, 0.1, ry, 0, colAcc);
        }
      } else if (it.modelType === 'bowl') {
        if (wIdx + 2 <= this.bowlIM.instanceMatrix.count) {
          setMat(this.bowlIM, wIdx++, d.x, d.y, d.z, 0.86 * sc, 0.80 * sc, 0.86 * sc, 0, ry, 0, colMain);
          setMat(this.bowlIM, wIdx++, d.x, d.y + 0.13 * sc, d.z, 0.76 * sc, 0.13 * sc, 0.76 * sc, 0, ry, 0, colAcc);
        }
        if (oIdx + 2 <= this.octaIM.instanceMatrix.count) {
          const s1 = (d.age * 1.8) % 0.6;
          const s2 = (d.age * 1.8 + 0.3) % 0.6;
          setMat(this.octaIM, oIdx++, d.x - 0.09, d.y + 0.32 + s1 * 0.5, d.z, 0.16 * sc, 0.16 * sc, 0.16 * sc, 0, ry, 0, WHITE_PAGE);
          setMat(this.octaIM, oIdx++, d.x + 0.10, d.y + 0.34 + s2 * 0.5, d.z, 0.14 * sc, 0.14 * sc, 0.14 * sc, 0, -ry, 0, WHITE_PAGE);
        }
      } else {
        if (bIdx + 2 <= this.boxIM.instanceMatrix.count) {
          setMat(this.boxIM, bIdx++, d.x, d.y, d.z, 0.60 * sc, 0.40 * sc, 0.07 * sc, 0.15, ry, 0, colMain);
          setMat(this.boxIM, bIdx++, d.x, d.y + 0.08 * sc, d.z, 0.62 * sc, 0.11 * sc, 0.08 * sc, 0.15, ry, 0, colAcc);
        }
      }
    }

    this.coinIM.count = cIdx;
    this.boxIM.count = bIdx;
    this.octaIM.count = oIdx;
    this.bowlIM.count = wIdx;
    this.ringIM.count = rIdx;

    for (const im of [this.coinIM, this.boxIM, this.octaIM, this.bowlIM, this.ringIM]) {
      if (im.count > 0) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }
  }

  audit() {
    let activeCoins = 0, activeBlocks = 0, blockedHits = 0, groundMismatch = 0;
    const checkPt = (x, y, z, offsetY) => {
      if (!this.isLegalXZ(x, z)) blockedHits++;
      if (Math.abs((this._groundY(x, z) + offsetY) - y) > 0.08) groundMismatch++;
    };
    for (const grp of this.coinGroups) {
      for (const c of grp.coins) {
        if (c.collected || c.magnetT > 0) continue;
        activeCoins++;
        checkPt(c.x, c.y, c.z, c.offsetY);
      }
    }
    for (const blk of this.specialBlocks) {
      if (blk.collected) continue;
      activeBlocks++;
      checkPt(blk.x, blk.y, blk.z, blk.offsetY);
    }
    const triPerIM = (im) => {
      const idx = im.geometry.index;
      const one = idx ? (idx.count / 3) : (im.geometry.attributes.position.count / 3);
      return Math.round(one * im.count);
    };
    const imList = [this.coinIM, this.boxIM, this.octaIM, this.bowlIM, this.ringIM];
    const drawCallsWhenVisible = imList.filter((im) => im.count > 0).length;
    const trianglesWhenVisible = imList.reduce((acc, im) => acc + triPerIM(im), 0);
    const texturesUsed = imList.reduce((acc, im) => {
      const m = im.material;
      if (!m) return acc;
      const maps = [m.map, m.emissiveMap, m.roughnessMap, m.metalnessMap, m.normalMap, m.bumpMap, m.alphaMap];
      return acc + maps.filter(Boolean).length;
    }, 0);

    return {
      visible: this.group.visible,
      roadsLoaded: this.roads.length,
      coinGroupsCount: this.coinGroups.length,
      activeCoins,
      activeBlocks,
      blockedHits,
      groundMismatch,
      drawCallsWhenVisible,
      trianglesWhenVisible,
      texturesUsed,
      itemsTotal: PARKOUR_ITEMS.length,
      passed: (
        this.roads.length === 8 &&
        activeCoins >= 30 &&
        activeBlocks >= 5 &&
        blockedHits === 0 &&
        groundMismatch === 0 &&
        drawCallsWhenVisible <= 5 &&
        trianglesWhenVisible <= 2400 &&
        texturesUsed === 0
      ),
    };
  }
}
