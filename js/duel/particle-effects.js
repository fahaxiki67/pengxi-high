// 蓬溪中学 · 决斗观战模式 真实专属 3D 绝招粒子与特效引擎
// 严格 0 新增 WebGL 纹理：全部采用 InstancedMesh + 固定对象池，零每帧几何/材质新建，退出彻底释放
// 支持 11 大专属可辨识真实绝招视觉：
//   1. lightning（多段锯齿分叉高压闪电链 + 目标电弧笼）
//   2. flame / rainbow_fire（连珠翻滚火球喷流 + 七彩圣火凤羽）
//   3. water / water_twin（双门/单门螺旋高压加农水炮 + 泡沫水花）
//   4. ice（极光冰蓝急冻光线 + 破地 8 根尖锐冰晶尖刺 + 暴风雪花）
//   5. leaf / vine / solar（24 片高速旋切飞叶快刀 / 双条波浪翠绿藤鞭 / 翠金螺旋日光束）
//   6. plates_judgment（阿尔宙斯 16 块彩色创世石板法阵 + 审判光柱）
//   7. greysword（暴龙飓风剑三层炽焰月牙巨刃波）
//   8. fire_ice_helix（奥米加兽左剑炽焰 × 右炮极寒双螺旋交织洪流）
//   9. psychic（超梦 7 层空间扭曲紫粉念力波纹环 + 暗影念力球阵）
//  10. holy_arrow（天女兽发光黄金光弓与实体神圣光箭）
//  11. holy_fist（天使兽巨型金色圣光重拳投影）

import * as T from 'three';
import { disposeObjectTree } from './performance-manager.js?v=44';

const MAX_SPARKS = 260;
const MAX_RINGS = 12;
const MAX_METEORS = 14;
const MAX_AFTERIMAGES = 10;

// 专属绝招对象池容量
const LIGHTNING_SEGS = 64;     // 每侧 64 段 3D 发光闪电柱（3 条主链 + 分叉 + 电弧笼）
const FLAME_BALLS = 32;        // 每侧 32 颗连珠翻滚火球
const LEAF_COUNT = 26;         // 每侧 26 片高速旋切飞叶 / 凤羽
const VINE_SEGS = 28;          // 每侧 2 条 × 14 段扭动藤鞭
const ICE_SPIKES = 8;          // 每侧 8 根破地冰棱刺
const PSYCHIC_RINGS = 7;       // 每侧 7 层推进空间扭曲念力环
const HELIX_NODES = 36;        // 每侧 36 节冰火双螺旋节点
const WATER_RINGS = 14;        // 每侧 14 个螺旋水炮压涡环

const ARCEUS_PLATE_COLORS = [
  0xff5533, 0x38bdf8, 0x4ade80, 0xfacc15,
  0x7dd3fc, 0xf97316, 0xa855f7, 0xd97706,
  0x93c5fd, 0xf472b6, 0x84cc16, 0xb45309,
  0x6366f1, 0x2563eb, 0x475569, 0xe2e8f0,
];

const RAINBOW_FIRE_COLORS = [
  0xff453a, 0xff8c1a, 0xffe042, 0x34d399, 0x38bdf8, 0xa855f7, 0xff6eb4,
];

const _dummy = new T.Object3D();
const _vA = new T.Vector3();
const _vB = new T.Vector3();
const _vC = new T.Vector3();
const _vD = new T.Vector3();
const _dir = new T.Vector3();
const _sideV = new T.Vector3();
const _perpV = new T.Vector3();
const _up = new T.Vector3(0, 1, 0);
const _quat = new T.Quaternion();
const _col = new T.Color();
const _col2 = new T.Color();

function makeBasicMat(color, opacity = 1, additive = true) {
  return new T.MeshBasicMaterial({
    color,
    transparent: opacity < 1 || additive,
    opacity,
    depthWrite: !additive && opacity >= 1,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    toneMapped: false,
    side: T.DoubleSide,
  });
}

// 将单个单位高度圆柱实例对齐到线段 a -> b
function placeSegmentInstance(mesh, idx, a, b, radius, colorObj) {
  const len = a.distanceTo(b);
  if (len < 1e-4) {
    _dummy.position.set(0, -100, 0);
    _dummy.scale.setScalar(0.0001);
    _dummy.updateMatrix();
    mesh.setMatrixAt(idx, _dummy.matrix);
    return;
  }
  _vC.copy(a).add(b).multiplyScalar(0.5);
  _dir.copy(b).sub(a).normalize();
  _quat.setFromUnitVectors(_up, _dir);
  _dummy.position.copy(_vC);
  _dummy.quaternion.copy(_quat);
  _dummy.scale.set(radius, len, radius);
  _dummy.updateMatrix();
  mesh.setMatrixAt(idx, _dummy.matrix);
  if (colorObj) mesh.setColorAt(idx, colorObj);
}

// 确定性伪随机（无 GC，按时间帧平滑跳变抖动）
function hashRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export class DuelParticleEffects {
  constructor(stage, perfManager) {
    this.stage = stage;
    this.perf = perfManager;
    this.group = new T.Group();
    this.group.name = 'duel_vfx_root';
    stage.scene.add(this.group);

    this.glowTex = stage.glowTexture;
    this._buildSparkPool();
    this._buildBeamsAndOrbs();
    this._buildSkyfallPool();
    this._buildShieldsAndPillars();
    this._buildSlashArcs();
    this._buildShockwaves();
    this._buildAfterimages();
    this._buildClashCore();
    this._buildSignaturePools();
    this.reset();
  }

  _buildSparkPool() {
    const geo = new T.OctahedronGeometry(0.18, 0);
    const mat = new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    });
    this.sparkMesh = new T.InstancedMesh(geo, mat, MAX_SPARKS);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAX_SPARKS * 3), 3);
    this.group.add(this.sparkMesh);

    this.sparks = Array.from({ length: MAX_SPARKS }, () => ({
      active: false,
      age: 0,
      life: 1,
      pos: new T.Vector3(),
      vel: new T.Vector3(),
      scale: 1,
      gravity: 0,
      color: new T.Color(0xffffff),
    }));
    this.sparkCursor = 0;
  }

  _buildBeamsAndOrbs() {
    this.channels = [0, 1].map(() => {
      const g = new T.Group();
      this.group.add(g);

      const orbCore = new T.Mesh(new T.SphereGeometry(0.85, 20, 14), makeBasicMat(0xffffff, 0.98, true));
      const orbShell = new T.Mesh(new T.SphereGeometry(1.22, 18, 12), makeBasicMat(0x66ddff, 0.42, true));
      const orbFlare = new T.Sprite(new T.SpriteMaterial({
        map: this.glowTex, color: 0xffffff, transparent: true, opacity: 0.85,
        depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      }));
      orbFlare.scale.setScalar(5.5);
      const orbGroup = new T.Group();
      orbGroup.add(orbCore, orbShell, orbFlare);
      orbGroup.visible = false;
      g.add(orbGroup);

      const beamCore = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 1, 14, 1, true), makeBasicMat(0xffffff, 0.94, false));
      const beamOuter = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 1, 14, 1, true), makeBasicMat(0x25a8f0, 0.56, false));
      const beamGroup = new T.Group();
      beamGroup.add(beamCore, beamOuter);
      beamGroup.visible = false;
      g.add(beamGroup);

      // 第二条副光束（供水箭龟双门加农水炮同步发射！）
      const beam2Core = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 1, 12, 1, true), makeBasicMat(0xffffff, 0.94, false));
      const beam2Outer = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 1, 12, 1, true), makeBasicMat(0x0ea5e9, 0.58, false));
      const beam2Group = new T.Group();
      beam2Group.add(beam2Core, beam2Outer);
      beam2Group.visible = false;
      g.add(beam2Group);

      const chargeRing = new T.Mesh(new T.RingGeometry(0.82, 1.0, 40), makeBasicMat(0xffffff, 0.85, true));
      const chargeGlow = new T.Sprite(new T.SpriteMaterial({
        map: this.glowTex, color: 0xffffff, transparent: true, opacity: 0.75,
        depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      }));
      const chargeGroup = new T.Group();
      chargeGroup.add(chargeRing, chargeGlow);
      chargeGroup.visible = false;
      g.add(chargeGroup);

      return {
        g, orbGroup, orbCore, orbShell, orbFlare,
        beamGroup, beamCore, beamOuter,
        beam2Group, beam2Core, beam2Outer,
        chargeGroup, chargeRing, chargeGlow,
      };
    });
  }

  _buildSkyfallPool() {
    this.meteors = [];
    const shaftGeo = new T.CylinderGeometry(0.12, 0.42, 4.2, 10, 1, true);
    const tipGeo = new T.SphereGeometry(0.45, 12, 10);
    for (let i = 0; i < MAX_METEORS; i++) {
      const mGroup = new T.Group();
      const shaft = new T.Mesh(shaftGeo, makeBasicMat(0xffd25a, 0.72, true));
      shaft.position.y = 2.0;
      const tip = new T.Mesh(tipGeo, makeBasicMat(0xffffff, 0.95, true));
      mGroup.add(shaft, tip);
      mGroup.visible = false;
      this.group.add(mGroup);
      this.meteors.push({ group: mGroup, shaft, tip });
    }
  }

  _buildShieldsAndPillars() {
    this.shields = [0, 1].map(() => {
      const sg = new T.Group();
      const shell = new T.Mesh(new T.IcosahedronGeometry(3.2, 2), makeBasicMat(0x55e2ff, 0.22, true));
      const wire = new T.Mesh(
        new T.IcosahedronGeometry(3.26, 1),
        new T.MeshBasicMaterial({
          color: 0xffffff, wireframe: true, transparent: true, opacity: 0.48,
          depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
        }),
      );
      sg.add(shell, wire);
      sg.visible = false;
      this.group.add(sg);
      return { group: sg, shell, wire };
    });

    this.pillars = [0, 1].map(() => {
      const pg = new T.Group();
      const outer = new T.Mesh(new T.CylinderGeometry(2.6, 3.1, 22, 28, 1, true), makeBasicMat(0x55e2ff, 0.32, true));
      outer.position.y = 11;
      const inner = new T.Mesh(new T.CylinderGeometry(1.15, 1.35, 22, 20, 1, true), makeBasicMat(0xffffff, 0.65, true));
      inner.position.y = 11;
      const baseRing = new T.Mesh(new T.RingGeometry(2.2, 3.4, 48), makeBasicMat(0xffffff, 0.8, true));
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.08;
      pg.add(outer, inner, baseRing);
      pg.visible = false;
      this.group.add(pg);
      return { group: pg, outer, inner, baseRing };
    });
  }

  _buildSlashArcs() {
    this.slashes = [0, 1].map(() => {
      const geo = new T.RingGeometry(1.6, 3.3, 28, 1, -Math.PI * 0.45, Math.PI * 0.9);
      const mesh = new T.Mesh(geo, makeBasicMat(0xffffff, 0.85, true));
      mesh.visible = false;
      this.group.add(mesh);
      return mesh;
    });
  }

  _buildShockwaves() {
    const geo = new T.RingGeometry(0.84, 1.0, 48);
    this.shockwaves = Array.from({ length: MAX_RINGS }, () => {
      const mesh = new T.Mesh(geo, makeBasicMat(0xffffff, 0.85, true));
      mesh.visible = false;
      this.group.add(mesh);
      return { mesh, active: false, age: 0, life: 0.8, maxRadius: 8, vertical: false };
    });
  }

  _buildAfterimages() {
    const geo = new T.CapsuleGeometry(0.95, 2.2, 6, 12);
    this.afterimages = Array.from({ length: MAX_AFTERIMAGES }, () => {
      const mesh = new T.Mesh(geo, makeBasicMat(0x55e2ff, 0.4, true));
      mesh.visible = false;
      this.group.add(mesh);
      return { mesh, active: false, age: 0, life: 0.4 };
    });
    this.afterCursor = 0;
  }

  _buildClashCore() {
    const cg = new T.Group();
    const core = new T.Mesh(new T.SphereGeometry(0.92, 24, 18), makeBasicMat(0xfffbe6, 0.92, true));
    const shellL = new T.Mesh(new T.SphereGeometry(1.42, 20, 16), makeBasicMat(0xffd25a, 0.34, true));
    const shellR = new T.Mesh(new T.SphereGeometry(1.78, 20, 16), makeBasicMat(0x45d8ff, 0.28, true));
    const ringA = new T.Mesh(new T.TorusGeometry(2.15, 0.1, 10, 48), makeBasicMat(0xffdf7a, 0.82, true));
    const ringB = new T.Mesh(new T.TorusGeometry(2.65, 0.09, 10, 48), makeBasicMat(0x66e6ff, 0.78, true));
    const flare = new T.Sprite(new T.SpriteMaterial({
      map: this.glowTex, color: 0xffe4a0, transparent: true, opacity: 0.56,
      depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
    }));
    flare.scale.setScalar(6.6);
    cg.add(core, shellL, shellR, ringA, ringB, flare);
    cg.visible = false;
    this.group.add(cg);
    this.clash = { group: cg, core, shellL, shellR, ringA, ringB, flare };
  }

  // 构建 11 大专属绝招零纹理对象池（左右独立双通道，互不干扰）
  _buildSignaturePools() {
    const unitCyl = new T.CylinderGeometry(1, 1, 1, 7, 1, false);
    const ballGeo = new T.DodecahedronGeometry(0.65, 1);
    const leafGeo = new T.OctahedronGeometry(0.55, 0);
    leafGeo.scale(0.85, 0.1, 1.55);
    const spikeGeo = new T.ConeGeometry(0.58, 3.6, 6);
    spikeGeo.translate(0, 1.8, 0);
    const plateGeo = new T.BoxGeometry(0.46, 0.74, 0.10);
    const torusGeo = new T.TorusGeometry(1.0, 0.085, 8, 32);

    this.sig = [0, 1].map(() => {
      // 1) 高压闪电链 / 极光冰线分段柱（白天晴朗背景使用高饱和 NormalBlending 保证金黄电弧不泛白）
      const boltMesh = new T.InstancedMesh(unitCyl, makeBasicMat(0xffffff, 0.95, false), LIGHTNING_SEGS);
      boltMesh.frustumCulled = false;
      boltMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(LIGHTNING_SEGS * 3), 3);
      boltMesh.visible = false;
      this.group.add(boltMesh);

      // 2) 连珠翻滚烈焰 / 虹火球流（高饱和明艳红橙金/七彩虹火，不与蓝天叠加泛白）
      const flameMesh = new T.InstancedMesh(ballGeo, makeBasicMat(0xffffff, 0.92, false), FLAME_BALLS);
      flameMesh.frustumCulled = false;
      flameMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(FLAME_BALLS * 3), 3);
      flameMesh.visible = false;
      this.group.add(flameMesh);

      // 3) 飞叶快刀 / 七彩凤羽
      const leafMesh = new T.InstancedMesh(leafGeo, makeBasicMat(0xffffff, 0.95, false), LEAF_COUNT);
      leafMesh.frustumCulled = false;
      leafMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(LEAF_COUNT * 3), 3);
      leafMesh.visible = false;
      this.group.add(leafMesh);

      // 4) 抽击藤鞭（双条分段青翠实体藤蔓）
      const vineMesh = new T.InstancedMesh(unitCyl, makeBasicMat(0x16a34a, 0.96, false), VINE_SEGS);
      vineMesh.frustumCulled = false;
      vineMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(VINE_SEGS * 3), 3);
      vineMesh.visible = false;
      this.group.add(vineMesh);

      // 5) 破地尖锐冰晶尖刺（急冻鸟 / 加鲁鲁炮命中冰封，清透冰蓝立体感）
      const iceGroup = new T.Group();
      const iceSpikes = [];
      for (let i = 0; i < ICE_SPIKES; i++) {
        const sp = new T.Mesh(spikeGeo, makeBasicMat(i % 2 === 0 ? 0x0ea5e9 : 0x7dd3fc, 0.84, false));
        const wire = new T.Mesh(spikeGeo, new T.MeshBasicMaterial({
          color: 0xffffff, wireframe: true, transparent: true, opacity: 0.55,
          depthWrite: false, toneMapped: false,
        }));
        const wrap = new T.Group();
        wrap.add(sp, wire);
        iceGroup.add(wrap);
        iceSpikes.push({ wrap, sp });
      }
      iceGroup.visible = false;
      this.group.add(iceGroup);

      // 6) 阿尔宙斯 16 块彩色创世石板法阵（高饱和 NormalBlending 实色展示 16 属性原色！）
      const platesGroup = new T.Group();
      const plateMeshes = ARCEUS_PLATE_COLORS.map((hex) => {
        const m = new T.Mesh(plateGeo, makeBasicMat(hex, 0.96, false));
        const rim = new T.Mesh(
          new T.BoxGeometry(0.54, 0.82, 0.05),
          makeBasicMat(0xffd84d, 0.92, false),
        );
        rim.position.z = -0.04;
        m.add(rim);
        platesGroup.add(m);
        return m;
      });
      platesGroup.visible = false;
      this.group.add(platesGroup);

      // 7) 暴龙飓风剑三层炽焰月牙巨刃波
      const swordGroup = new T.Group();
      const crescentGeo = new T.RingGeometry(1.8, 3.6, 26, 1, -Math.PI * 0.42, Math.PI * 0.84);
      const bladeOuter = new T.Mesh(crescentGeo, makeBasicMat(0xf03e12, 0.92, false));
      const bladeMid = new T.Mesh(crescentGeo, makeBasicMat(0xff9f1a, 0.94, false));
      bladeMid.scale.setScalar(0.84);
      const bladeCore = new T.Mesh(crescentGeo, makeBasicMat(0xfff5b0, 0.96, false));
      bladeCore.scale.setScalar(0.68);
      swordGroup.add(bladeOuter, bladeMid, bladeCore);
      swordGroup.visible = false;
      this.group.add(swordGroup);

      // 8) 超梦 7 层空间扭曲念力环 + 6 颗暗影球
      const psyGroup = new T.Group();
      const psyRings = [];
      for (let i = 0; i < PSYCHIC_RINGS; i++) {
        const rm = new T.Mesh(torusGeo, makeBasicMat(i % 2 === 0 ? 0x9333ea : 0xec4899, 0.86, false));
        psyGroup.add(rm);
        psyRings.push(rm);
      }
      const psyOrbs = [];
      const psyOrbGeo = new T.SphereGeometry(0.45, 12, 10);
      for (let i = 0; i < 6; i++) {
        const om = new T.Mesh(psyOrbGeo, makeBasicMat(i % 2 === 0 ? 0x581c87 : 0xd946ef, 0.94, false));
        psyGroup.add(om);
        psyOrbs.push(om);
      }
      psyGroup.visible = false;
      this.group.add(psyGroup);

      // 9) 天女兽实体神圣光箭 + 光弓弧
      const arrowGroup = new T.Group();
      const arrowShaft = new T.Mesh(new T.CylinderGeometry(0.10, 0.10, 4.4, 10), makeBasicMat(0xffd84d, 0.98, false));
      arrowShaft.rotation.x = Math.PI / 2;
      const arrowHead = new T.Mesh(new T.ConeGeometry(0.38, 1.08, 6), makeBasicMat(0xffffff, 0.98, false));
      arrowHead.rotation.x = Math.PI / 2;
      arrowHead.position.z = 2.55;
      const arrowAura = new T.Mesh(new T.CylinderGeometry(0.38, 0.15, 4.6, 12, 1, true), makeBasicMat(0xf472b6, 0.62, false));
      arrowAura.rotation.x = Math.PI / 2;
      const fletchGeo = new T.BoxGeometry(0.80, 0.06, 0.96);
      const fletchA = new T.Mesh(fletchGeo, makeBasicMat(0xffc933, 0.96, false));
      fletchA.position.z = -1.95;
      const fletchB = new T.Mesh(fletchGeo, makeBasicMat(0xf472b6, 0.96, false));
      fletchB.rotation.z = Math.PI / 2;
      fletchB.position.z = -1.95;
      arrowGroup.add(arrowShaft, arrowHead, arrowAura, fletchA, fletchB);
      arrowGroup.visible = false;
      this.group.add(arrowGroup);

      const bowArc = new T.Mesh(
        new T.TorusGeometry(2.1, 0.11, 8, 24, Math.PI * 0.95),
        makeBasicMat(0xffc933, 0.94, false),
      );
      bowArc.visible = false;
      this.group.add(bowArc);

      // 10) 天使兽巨型金色圣光重拳投影
      const fistGroup = new T.Group();
      const palm = new T.Mesh(new T.BoxGeometry(1.8, 1.5, 1.7), makeBasicMat(0xf5b82e, 0.92, false));
      const knuckles = new T.Mesh(new T.BoxGeometry(1.92, 0.56, 0.72), makeBasicMat(0xfff6c2, 0.96, false));
      knuckles.position.set(0, 0.25, 0.82);
      const thumb = new T.Mesh(new T.BoxGeometry(0.55, 0.72, 1.05), makeBasicMat(0xffd866, 0.94, false));
      thumb.position.set(-0.92, -0.35, 0.35);
      const trailCone = new T.Mesh(new T.ConeGeometry(1.55, 4.4, 14, 1, true), makeBasicMat(0xffaa24, 0.55, false));
      trailCone.rotation.x = -Math.PI / 2;
      trailCone.position.z = -2.4;
      const fistRing = new T.Mesh(new T.TorusGeometry(1.85, 0.12, 8, 28), makeBasicMat(0xfff0a0, 0.88, false));
      fistRing.position.z = -0.35;
      fistGroup.add(palm, knuckles, thumb, trailCone, fistRing);
      fistGroup.visible = false;
      this.group.add(fistGroup);

      // 11) 冰火双螺旋 / 螺旋水炮波纹节点池
      const helixMesh = new T.InstancedMesh(ballGeo, makeBasicMat(0xffffff, 0.94, false), HELIX_NODES);
      helixMesh.frustumCulled = false;
      helixMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(HELIX_NODES * 3), 3);
      helixMesh.visible = false;
      this.group.add(helixMesh);

      const waterRingMesh = new T.InstancedMesh(torusGeo, makeBasicMat(0x0ea5e9, 0.82, false), WATER_RINGS);
      waterRingMesh.frustumCulled = false;
      waterRingMesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(WATER_RINGS * 3), 3);
      waterRingMesh.visible = false;
      this.group.add(waterRingMesh);

      return {
        boltMesh,
        flameMesh,
        leafMesh,
        vineMesh,
        iceGroup,
        iceSpikes,
        platesGroup,
        plateMeshes,
        swordGroup,
        bladeOuter,
        bladeMid,
        psyGroup,
        psyRings,
        psyOrbs,
        arrowGroup,
        arrowAura,
        bowArc,
        fistGroup,
        fistRing,
        helixMesh,
        waterRingMesh,
      };
    });
  }

  reset() {
    for (const s of this.sparks) s.active = false;
    for (const w of this.shockwaves) { w.active = false; w.mesh.visible = false; }
    for (const a of this.afterimages) { a.active = false; a.mesh.visible = false; }
    this.hideTransient();
    this._syncSparkMatrices();
  }

  hideTransient() {
    for (const ch of this.channels) {
      ch.orbGroup.visible = false;
      ch.beamGroup.visible = false;
      ch.beam2Group.visible = false;
      ch.chargeGroup.visible = false;
    }
    for (const m of this.meteors) m.group.visible = false;
    for (const s of this.shields) s.group.visible = false;
    for (const p of this.pillars) p.group.visible = false;
    for (const sl of this.slashes) sl.visible = false;
    this.clash.group.visible = false;

    for (const sg of this.sig) {
      sg.boltMesh.visible = false;
      sg.flameMesh.visible = false;
      sg.leafMesh.visible = false;
      sg.vineMesh.visible = false;
      sg.iceGroup.visible = false;
      sg.platesGroup.visible = false;
      sg.swordGroup.visible = false;
      sg.psyGroup.visible = false;
      sg.arrowGroup.visible = false;
      sg.bowArc.visible = false;
      sg.fistGroup.visible = false;
      sg.helixMesh.visible = false;
      sg.waterRingMesh.visible = false;
    }
  }

  // ==================== 专属真实绝招 3D 渲染 API ====================

  // 1. 高压锯齿分叉闪电链（十万伏特 / 打雷天降 / 雷神重锤 / 飞翼闪电）
  setLightning(side, startPos, endPos, colorHex, strength, elapsed, isSkyBolt = false) {
    const sg = this.sig[side];
    sg.boltMesh.visible = strength > 0.02;
    if (!sg.boltMesh.visible) return;

    const frameSeed = Math.floor(elapsed * 26) + side * 73;
    _dir.copy(endPos).sub(startPos);
    const totalLen = Math.max(0.2, _dir.length());
    _dir.normalize();
    _sideV.set(-_dir.z, 0, _dir.x);
    if (_sideV.lengthSq() < 0.01) _sideV.set(1, 0, 0);
    _sideV.normalize();
    _perpV.crossVectors(_dir, _sideV).normalize();

    const mesh = sg.boltMesh;
    let cursor = 0;

    // 3 条主闪电折线（白金核心 + 两条外侧抖动电弧）
    const chains = isSkyBolt ? 4 : 3;
    const stepsPerChain = 10;
    for (let c = 0; c < chains; c++) {
      const jitterAmp = (c === 0 ? 0.65 : 1.25) * Math.min(1.4, totalLen * 0.08);
      const rad = (c === 0 ? 0.16 : 0.095) * (0.7 + strength * 0.65);
      _col.setHex(c === 0 ? 0xffffff : colorHex);
      _vA.copy(startPos);
      for (let s = 1; s <= stepsPerChain && cursor < LIGHTNING_SEGS; s++) {
        const t = s / stepsPerChain;
        _vB.lerpVectors(startPos, endPos, t);
        if (s < stepsPerChain) {
          const j1 = (hashRand(frameSeed + c * 31 + s * 7) - 0.5) * 2 * jitterAmp;
          const j2 = (hashRand(frameSeed + c * 47 + s * 13) - 0.5) * 2 * jitterAmp;
          _vB.addScaledVector(_sideV, j1).addScaledVector(_perpV, j2);
        }
        placeSegmentInstance(mesh, cursor++, _vA, _vB, rad, _col);

        // 随机分叉支电弧
        if (c < 2 && s >= 2 && s <= stepsPerChain - 2 && cursor < LIGHTNING_SEGS && (s + c) % 3 === 0) {
          const bx = (hashRand(frameSeed + s * 19 + c * 5) - 0.5) * 3.2;
          const by = (hashRand(frameSeed + s * 23 + c * 11) - 0.5) * 2.8;
          const bz = (hashRand(frameSeed + s * 29 + c * 17) - 0.5) * 3.2;
          _vD.copy(_vB).add(new T.Vector3(bx, by, bz));
          _col2.setHex(colorHex);
          placeSegmentInstance(mesh, cursor++, _vB, _vD, rad * 0.62, _col2);
        }
        _vA.copy(_vB);
      }
    }

    // 目标周身电弧麻痹网（残余槽位围在 endPos 四周跳跃）
    _col.setHex(colorHex);
    while (cursor < LIGHTNING_SEGS) {
      const ang1 = hashRand(frameSeed + cursor * 11) * Math.PI * 2;
      const ang2 = ang1 + 0.9 + hashRand(frameSeed + cursor * 17) * 0.8;
      const r = 1.35 + hashRand(frameSeed + cursor * 3) * 1.15;
      const y1 = (hashRand(frameSeed + cursor * 5) - 0.45) * 3.4;
      const y2 = y1 + (hashRand(frameSeed + cursor * 7) - 0.5) * 1.8;
      _vA.set(endPos.x + Math.cos(ang1) * r, Math.max(0.2, endPos.y + y1), endPos.z + Math.sin(ang1) * r);
      _vB.set(endPos.x + Math.cos(ang2) * r, Math.max(0.2, endPos.y + y2), endPos.z + Math.sin(ang2) * r);
      placeSegmentInstance(mesh, cursor++, _vA, _vB, 0.075 * strength, cursor % 3 === 0 ? _col2.setHex(0xffffff) : _col);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // 2. 连珠翻滚烈焰 / 七彩凤凰圣火喷射流
  setFlameStream(side, startPos, endPos, strength, elapsed, rainbow = false) {
    const sg = this.sig[side];
    sg.flameMesh.visible = strength > 0.02;
    if (!sg.flameMesh.visible) return;

    const mesh = sg.flameMesh;
    _dir.copy(endPos).sub(startPos).normalize();
    _sideV.set(-_dir.z, 0, _dir.x);
    if (_sideV.lengthSq() < 0.01) _sideV.set(1, 0, 0);
    _sideV.normalize();
    _perpV.crossVectors(_dir, _sideV).normalize();

    for (let i = 0; i < FLAME_BALLS; i++) {
      const frac = ((i / FLAME_BALLS) + elapsed * 2.15) % 1;
      _vA.lerpVectors(startPos, endPos, frac);
      const swirlR = (0.18 + frac * 1.18) * strength;
      const ang = frac * Math.PI * 5.2 + i * 1.7 + elapsed * 8;
      _vA.addScaledVector(_sideV, Math.cos(ang) * swirlR);
      _vA.addScaledVector(_perpV, Math.sin(ang) * swirlR + Math.sin(frac * Math.PI) * 0.45);

      const scale = (0.48 + frac * 1.42) * strength * (0.85 + 0.25 * Math.sin(elapsed * 16 + i));
      _dummy.position.copy(_vA);
      _dummy.rotation.set(elapsed * 4 + i, elapsed * 5 - i, i * 0.7);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      if (rainbow) {
        const cHex = RAINBOW_FIRE_COLORS[(i + Math.floor(elapsed * 6)) % RAINBOW_FIRE_COLORS.length];
        _col.setHex(frac < 0.16 ? 0xfff9cc : cHex);
      } else {
        if (frac < 0.18) _col.setHex(0xfff5b0);
        else if (frac < 0.48) _col.setHex(0xff9a24);
        else if (frac < 0.78) _col.setHex(0xff471a);
        else _col.setHex(0xcc1800);
      }
      mesh.setColorAt(i, _col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // 3. 高压加农水炮（支持水箭龟双炮齐发 + 螺旋水涡环）
  setWaterJet(side, startA, startB, endPos, colorHex, strength, elapsed, twin = false) {
    const ch = this.channels[side];
    const sg = this.sig[side];
    if (strength <= 0.02) return;

    // 主水柱
    this.setBeam(side, startA, endPos, colorHex, 0.58 * strength, strength);

    // 双门齐射：第二道并行水柱
    if (twin && startB) {
      const dist = startB.distanceTo(endPos);
      ch.beam2Group.visible = dist > 0.25;
      if (ch.beam2Group.visible) {
        _vA.copy(startB).add(endPos).multiplyScalar(0.5);
        _dir.copy(endPos).sub(startB).normalize();
        _quat.setFromUnitVectors(_up, _dir);
        ch.beam2Group.position.copy(_vA);
        ch.beam2Group.quaternion.copy(_quat);
        ch.beam2Group.scale.set(0.58 * strength, dist, 0.58 * strength);
        ch.beam2Outer.material.color.setHex(colorHex);
        ch.beam2Outer.material.opacity = strength * 0.48;
        ch.beam2Core.material.opacity = strength * 0.94;
      }
    }

    // 沿水柱高速推进的白色泡沫螺旋水涡环
    sg.waterRingMesh.visible = true;
    const mesh = sg.waterRingMesh;
    const orig = twin && startB ? _vC.copy(startA).add(startB).multiplyScalar(0.5) : startA;
    _dir.copy(endPos).sub(orig).normalize();
    _quat.setFromUnitVectors(new T.Vector3(0, 0, 1), _dir);
    for (let i = 0; i < WATER_RINGS; i++) {
      const frac = ((i / WATER_RINGS) + elapsed * 2.4) % 1;
      _vA.lerpVectors(orig, endPos, frac);
      _dummy.position.copy(_vA);
      _dummy.quaternion.copy(_quat);
      _dummy.rotateZ(elapsed * 8 + i);
      const rScale = (twin ? 1.25 : 0.85) * (0.75 + Math.sin(frac * Math.PI) * 0.65) * strength;
      _dummy.scale.setScalar(rScale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(i % 2 === 0 ? 0x0284c7 : 0x7dd3fc);
      mesh.setColorAt(i, _col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // 4. 急冻光线 + 破地冰棱尖刺（急冻鸟 / 加鲁鲁炮 / 冰蓝风暴）
  setIceSpikes(side, targetPos, strength, elapsed) {
    const sg = this.sig[side];
    sg.iceGroup.visible = strength > 0.05;
    if (!sg.iceGroup.visible) return;
    sg.iceGroup.position.set(targetPos.x, 0.02, targetPos.z);
    for (let i = 0; i < ICE_SPIKES; i++) {
      const item = sg.iceSpikes[i];
      const ang = (i / ICE_SPIKES) * Math.PI * 2 + 0.3;
      const dist = i % 2 === 0 ? 1.45 : 2.35;
      item.wrap.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      item.wrap.rotation.set(Math.sin(ang) * 0.28, ang, -Math.cos(ang) * 0.28);
      const hScale = (0.75 + (i % 3) * 0.34) * Math.min(1.25, strength * 1.15);
      item.wrap.scale.set(0.85 + strength * 0.35, hScale, 0.85 + strength * 0.35);
      item.sp.material.opacity = Math.min(0.88, strength * 0.85);
    }
    sg.iceGroup.rotation.y = Math.sin(elapsed * 1.5) * 0.06;
  }

  // 5A. 高速旋切飞叶快刀 / 七彩凤羽飘散
  setLeafOrFeathers(side, startPos, endPos, strength, elapsed, isRainbowFeather = false) {
    const sg = this.sig[side];
    sg.leafMesh.visible = strength > 0.02;
    if (!sg.leafMesh.visible) return;
    const mesh = sg.leafMesh;
    _dir.copy(endPos).sub(startPos).normalize();
    _sideV.set(-_dir.z, 0, _dir.x);
    if (_sideV.lengthSq() < 0.01) _sideV.set(1, 0, 0);
    _sideV.normalize();

    for (let i = 0; i < LEAF_COUNT; i++) {
      const frac = ((i / LEAF_COUNT) + elapsed * (isRainbowFeather ? 1.15 : 2.05)) % 1;
      if (isRainbowFeather) {
        // 七彩凤羽从高空与轨迹盘旋飘落
        const ang = i * 2.399 + elapsed * 1.8;
        const rad = 1.6 + (i % 5) * 1.35;
        _vA.lerpVectors(startPos, endPos, frac);
        _vA.x += Math.cos(ang) * rad;
        _vA.y = Math.max(0.4, _vA.y + (1 - frac) * 5.2 + Math.sin(elapsed * 3 + i) * 0.8);
        _vA.z += Math.sin(ang) * rad;
      } else {
        // 飞叶快刀三道螺旋弧线高速旋切对手
        _vA.lerpVectors(startPos, endPos, frac);
        const lane = (i % 3) - 1;
        const spread = Math.sin(frac * Math.PI) * 2.4;
        _vA.addScaledVector(_sideV, lane * spread + Math.cos(frac * 8 + i) * 0.45);
        _vA.y += Math.sin(frac * Math.PI) * 1.65 + Math.sin(i * 1.9) * 0.65;
      }
      _dummy.position.copy(_vA);
      _dummy.rotation.set(elapsed * (isRainbowFeather ? 3.5 : 14) + i, elapsed * 11 + i * 0.8, elapsed * 8);
      _dummy.scale.setScalar((isRainbowFeather ? 1.18 : 1.05) * strength);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(
        isRainbowFeather
          ? RAINBOW_FIRE_COLORS[i % RAINBOW_FIRE_COLORS.length]
          : (i % 3 === 0 ? 0x86efac : 0x22c55e),
      );
      mesh.setColorAt(i, _col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // 5B. 双条波浪抽击藤鞭
  setVines(side, startPos, endPos, strength, elapsed) {
    const sg = this.sig[side];
    sg.vineMesh.visible = strength > 0.02;
    if (!sg.vineMesh.visible) return;
    const mesh = sg.vineMesh;
    const segsEach = VINE_SEGS / 2;
    _dir.copy(endPos).sub(startPos).normalize();
    _sideV.set(-_dir.z, 0, _dir.x);
    if (_sideV.lengthSq() < 0.01) _sideV.set(1, 0, 0);
    _sideV.normalize();

    let cursor = 0;
    for (let v = 0; v < 2; v++) {
      const sign = v === 0 ? -1 : 1;
      _vA.copy(startPos).addScaledVector(_sideV, sign * 0.65);
      for (let s = 1; s <= segsEach; s++) {
        const frac = s / segsEach;
        const reach = frac * Math.min(1, strength * 1.18);
        _vB.lerpVectors(startPos, endPos, reach);
        const wave = Math.sin(frac * Math.PI * 2.5 - elapsed * 12 + v * 1.6) * (1 - frac * 0.35) * 1.55;
        _vB.addScaledVector(_sideV, sign * (0.65 * (1 - frac) + 0.9 * Math.sin(frac * Math.PI)) + wave * 0.65);
        _vB.y += Math.sin(frac * Math.PI) * 1.45 + Math.cos(frac * Math.PI * 2 - elapsed * 10) * 0.45;
        _col.setHex(s % 2 === 0 ? 0x22c55e : 0x4ade80);
        placeSegmentInstance(mesh, cursor++, _vA, _vB, 0.14 * (1.15 - frac * 0.45), _col);
        _vA.copy(_vB);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // 6. 阿尔宙斯 16 块彩色创世石板法阵
  setArceusPlates(side, centerPos, targetPos, strength, elapsed) {
    const sg = this.sig[side];
    sg.platesGroup.visible = strength > 0.02;
    if (!sg.platesGroup.visible) return;
    sg.platesGroup.position.set(centerPos.x, centerPos.y + 3.6, centerPos.z);
    sg.platesGroup.lookAt(targetPos.x, centerPos.y + 3.6, targetPos.z);
    const rad = 2.6 + strength * 1.45;
    sg.plateMeshes.forEach((m, i) => {
      const ang = (i / 16) * Math.PI * 2 + elapsed * 1.35 * (side ? -1 : 1);
      m.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, Math.sin(elapsed * 4 + i) * 0.25);
      m.rotation.set(0, 0, ang - Math.PI / 2);
      const sc = 0.7 + strength * 0.55 + Math.sin(elapsed * 8 + i) * 0.08;
      m.scale.setScalar(sc);
      m.material.opacity = Math.min(0.96, strength * 0.96);
    });
  }

  // 7. 暴龙飓风剑三层炽焰月牙巨刃波
  setGreySwordWave(side, startPos, endPos, colorHex, accentHex, progress, strength) {
    const sg = this.sig[side];
    sg.swordGroup.visible = strength > 0.02;
    if (!sg.swordGroup.visible) return;
    _vA.lerpVectors(startPos, endPos, progress);
    sg.swordGroup.position.copy(_vA);
    sg.swordGroup.lookAt(endPos.x, _vA.y, endPos.z);
    sg.swordGroup.rotateY(Math.PI * 0.5);
    sg.swordGroup.rotateZ((side === 0 ? -0.32 : 0.32) + progress * 0.45);
    const sc = (0.75 + progress * 0.85) * strength;
    sg.swordGroup.scale.setScalar(sc);
    sg.bladeOuter.material.color.setHex(accentHex || colorHex);
    sg.bladeMid.material.color.setHex(colorHex);
    sg.bladeOuter.material.opacity = strength * 0.88;
    sg.bladeMid.material.opacity = strength * 0.94;
  }

  // 8. 超梦 7 层空间扭曲念力环 + 暗影念力球阵
  setPsychicWaves(side, startPos, endPos, colorHex, accentHex, strength, elapsed) {
    const sg = this.sig[side];
    sg.psyGroup.visible = strength > 0.02;
    if (!sg.psyGroup.visible) return;
    _dir.copy(endPos).sub(startPos).normalize();
    _quat.setFromUnitVectors(new T.Vector3(0, 0, 1), _dir);

    for (let i = 0; i < PSYCHIC_RINGS; i++) {
      const rm = sg.psyRings[i];
      const frac = ((i / PSYCHIC_RINGS) + elapsed * 1.45) % 1;
      rm.position.lerpVectors(startPos, endPos, frac);
      rm.quaternion.copy(_quat);
      rm.rotateZ(elapsed * 4.5 + i);
      const rScale = (0.55 + frac * 2.35) * strength;
      rm.scale.setScalar(rScale);
      rm.material.color.setHex(i % 2 === 0 ? colorHex : (accentHex || 0xf472b6));
      rm.material.opacity = Math.sin(frac * Math.PI) * 0.85 * strength;
    }

    _sideV.set(-_dir.z, 0, _dir.x);
    if (_sideV.lengthSq() < 0.01) _sideV.set(1, 0, 0);
    _sideV.normalize();
    _perpV.crossVectors(_dir, _sideV).normalize();
    for (let i = 0; i < sg.psyOrbs.length; i++) {
      const om = sg.psyOrbs[i];
      const frac = ((i / sg.psyOrbs.length) + elapsed * 1.2) % 1;
      const ang = elapsed * 5.2 + i * (Math.PI / 3);
      om.position.lerpVectors(startPos, endPos, frac);
      om.position.addScaledVector(_sideV, Math.cos(ang) * 1.45);
      om.position.addScaledVector(_perpV, Math.sin(ang) * 1.45);
      om.scale.setScalar((0.75 + Math.sin(frac * Math.PI) * 0.65) * strength);
    }
  }

  // 9. 天女兽神圣光弓 + 贯穿黄金光箭实体
  setHolyArrow(side, startPos, endPos, colorHex, accentHex, flightProg, strength) {
    const sg = this.sig[side];
    sg.arrowGroup.visible = strength > 0.02;
    sg.bowArc.visible = strength > 0.02 && flightProg < 0.45;
    if (!sg.arrowGroup.visible) return;

    if (sg.bowArc.visible) {
      sg.bowArc.position.copy(startPos);
      sg.bowArc.lookAt(endPos);
      sg.bowArc.rotateY(Math.PI * 0.5);
      sg.bowArc.scale.setScalar(0.85 + strength * 0.45);
      sg.bowArc.material.color.setHex(colorHex);
      sg.bowArc.material.opacity = strength * 0.9;
    }
    _vA.lerpVectors(startPos, endPos, flightProg);
    sg.arrowGroup.position.copy(_vA);
    sg.arrowGroup.lookAt(endPos);
    sg.arrowGroup.scale.setScalar(0.95 + strength * 0.45);
    sg.arrowAura.material.color.setHex(accentHex || 0xff8fd0);
  }

  // 10. 天使兽巨型金色圣光重拳投影
  setHolyFist(side, startPos, endPos, colorHex, flightProg, strength, elapsed) {
    const sg = this.sig[side];
    sg.fistGroup.visible = strength > 0.02;
    if (!sg.fistGroup.visible) return;
    _vA.lerpVectors(startPos, endPos, flightProg);
    sg.fistGroup.position.copy(_vA);
    sg.fistGroup.lookAt(endPos);
    sg.fistRing.rotation.z = elapsed * 10;
    const sc = (0.85 + flightProg * 0.65) * strength;
    sg.fistGroup.scale.setScalar(sc);
  }

  // 11. 奥米加兽「全部删除」冰火双螺旋交织洪流
  setFireIceHelix(side, startA, startB, endPos, colorA, colorB, strength, elapsed) {
    const sg = this.sig[side];
    sg.helixMesh.visible = strength > 0.02;
    if (!sg.helixMesh.visible) return;

    const orig = startB ? _vC.copy(startA).add(startB).multiplyScalar(0.5) : startA;
    // 中央高亮主光束
    this.setBeam(side, orig, endPos, colorA, 0.72 * strength, strength * 0.92);

    _dir.copy(endPos).sub(orig).normalize();
    _sideV.set(-_dir.z, 0, _dir.x);
    if (_sideV.lengthSq() < 0.01) _sideV.set(1, 0, 0);
    _sideV.normalize();
    _perpV.crossVectors(_dir, _sideV).normalize();

    const mesh = sg.helixMesh;
    for (let i = 0; i < HELIX_NODES; i++) {
      const strand = i % 2; // 0 = 暴龙炽焰, 1 = 加鲁鲁冰蓝
      const idxInStrand = Math.floor(i / 2);
      const frac = ((idxInStrand / (HELIX_NODES / 2)) + elapsed * 2.2) % 1;
      const angle = frac * Math.PI * 6.5 + strand * Math.PI - elapsed * 11;
      const r = (0.72 + Math.sin(frac * Math.PI) * 0.62) * strength;
      _vA.lerpVectors(orig, endPos, frac);
      _vA.addScaledVector(_sideV, Math.cos(angle) * r);
      _vA.addScaledVector(_perpV, Math.sin(angle) * r);

      _dummy.position.copy(_vA);
      _dummy.rotation.set(elapsed * 5 + i, elapsed * 6, 0);
      _dummy.scale.setScalar((0.55 + Math.sin(frac * Math.PI) * 0.55) * strength);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _col.setHex(strand === 0 ? colorA : colorB);
      mesh.setColorAt(i, _col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  // ==================== 基础通用粒子与光效 ====================

  spawnBurst(pos, colorHex, count = 18, speed = 8, life = 0.75, scale = 1.0, gravity = -3.0) {
    const budget = Math.max(4, Math.round(count * (this.perf?.preset?.particleScale ?? 1)));
    _col.setHex(colorHex);
    for (let i = 0; i < budget; i++) {
      const s = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
      s.active = true;
      s.age = 0;
      s.life = life * (0.65 + Math.random() * 0.6);
      s.pos.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.4 + Math.random() * 0.8);
      s.vel.set(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd, Math.sin(phi) * Math.sin(theta) * spd);
      s.scale = scale * (0.6 + Math.random() * 0.9);
      s.gravity = gravity;
      s.color.copy(_col);
    }
  }

  spawnShockwave(pos, colorHex, maxRadius = 8.5, life = 0.7, vertical = false) {
    const slot = this.shockwaves.find((w) => !w.active) || this.shockwaves[0];
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.maxRadius = maxRadius;
    slot.vertical = vertical;
    slot.mesh.visible = true;
    slot.mesh.position.copy(pos);
    slot.mesh.rotation.set(vertical ? 0 : -Math.PI / 2, vertical ? Math.PI / 2 : 0, 0);
    slot.mesh.material.color.setHex(colorHex);
    slot.mesh.material.opacity = 0.9;
    slot.mesh.scale.setScalar(0.5);
  }

  spawnAfterimage(pos, colorHex, height = 4.6) {
    if (!this.perf?.preset?.enableAfterimages) return;
    const slot = this.afterimages[this.afterCursor];
    this.afterCursor = (this.afterCursor + 1) % MAX_AFTERIMAGES;
    slot.active = true;
    slot.age = 0;
    slot.life = 0.36;
    slot.mesh.visible = true;
    slot.mesh.position.set(pos.x, pos.y + height * 0.48, pos.z);
    slot.mesh.scale.set(1, Math.max(0.6, height / 4.2), 1);
    slot.mesh.material.color.setHex(colorHex);
    slot.mesh.material.opacity = 0.42;
  }

  setPillar(side, pos, colorHex, strength, elapsed) {
    const p = this.pillars[side];
    p.group.visible = strength > 0.01;
    if (!p.group.visible) return;
    p.group.position.set(pos.x, 0, pos.z);
    p.outer.material.color.setHex(colorHex);
    p.baseRing.material.color.setHex(colorHex);
    p.outer.material.opacity = strength * 0.42;
    p.inner.material.opacity = strength * 0.72;
    p.baseRing.material.opacity = strength * 0.85;
    p.group.scale.set(0.55 + strength * 0.65, 1, 0.55 + strength * 0.65);
    p.outer.rotation.y = elapsed * 2.5 * (side ? -1 : 1);
  }

  setCharge(side, pos, colorHex, strength, elapsed) {
    const ch = this.channels[side];
    ch.chargeGroup.visible = strength > 0.01;
    if (!ch.chargeGroup.visible) return;
    ch.chargeGroup.position.copy(pos);
    ch.chargeGroup.lookAt(0, pos.y, 0);
    ch.chargeRing.material.color.setHex(colorHex);
    ch.chargeRing.material.opacity = strength * 0.88;
    ch.chargeRing.rotation.z = elapsed * 4.5 * (side ? -1 : 1);
    const s = 0.6 + strength * 1.9 + Math.sin(elapsed * 14) * 0.12;
    ch.chargeRing.scale.setScalar(s);
    ch.chargeGlow.material.color.setHex(colorHex);
    ch.chargeGlow.material.opacity = strength * 0.75;
    ch.chargeGlow.scale.setScalar(2.4 + strength * 4.2);
  }

  setOrb(side, pos, colorHex, scale, elapsed) {
    const ch = this.channels[side];
    ch.orbGroup.visible = scale > 0.02;
    if (!ch.orbGroup.visible) return;
    ch.orbGroup.position.copy(pos);
    ch.orbShell.material.color.setHex(colorHex);
    ch.orbFlare.material.color.setHex(colorHex);
    const pulse = 1 + Math.sin(elapsed * 22) * 0.1;
    ch.orbGroup.scale.setScalar(scale * pulse);
  }

  setBeam(side, startPos, endPos, colorHex, radius, opacity) {
    const ch = this.channels[side];
    const dist = startPos.distanceTo(endPos);
    ch.beamGroup.visible = opacity > 0.01 && dist > 0.25;
    if (!ch.beamGroup.visible) return;
    _vA.copy(startPos).add(endPos).multiplyScalar(0.5);
    _dir.copy(endPos).sub(startPos).normalize();
    _quat.setFromUnitVectors(_up, _dir);
    ch.beamGroup.position.copy(_vA);
    ch.beamGroup.quaternion.copy(_quat);
    ch.beamGroup.scale.set(radius, dist, radius);
    ch.beamOuter.material.color.setHex(colorHex);
    ch.beamOuter.material.opacity = opacity * 0.45;
    ch.beamCore.material.opacity = opacity * 0.94;
  }

  setShield(side, pos, colorHex, strength, elapsed) {
    const sh = this.shields[side];
    sh.group.visible = strength > 0.02;
    if (!sh.group.visible) return;
    sh.group.position.set(pos.x, pos.y + 2.8, pos.z);
    sh.group.rotation.y = elapsed * 1.4 * (side ? -1 : 1);
    sh.group.rotation.x = Math.sin(elapsed * 1.8) * 0.2;
    sh.group.scale.setScalar(0.85 + strength * 0.35);
    sh.shell.material.color.setHex(colorHex);
    sh.shell.material.opacity = strength * 0.22;
    sh.wire.material.color.setHex(colorHex);
    sh.wire.material.opacity = strength * 0.56;
  }

  setSlash(side, pos, colorHex, strength, rollAngle, yawAngle) {
    const sl = this.slashes[side];
    sl.visible = strength > 0.02;
    if (!sl.visible) return;
    sl.position.copy(pos);
    sl.rotation.set(0.35, yawAngle, rollAngle);
    sl.material.color.setHex(colorHex);
    sl.material.opacity = strength * 0.9;
    sl.scale.setScalar(0.75 + strength * 1.15);
  }

  setSkyfall(targetCenter, colorHex, progress, elapsed) {
    const activeCount = Math.min(MAX_METEORS, Math.max(5, Math.round(MAX_METEORS * (this.perf?.preset?.particleScale ?? 1))));
    for (let i = 0; i < MAX_METEORS; i++) {
      const m = this.meteors[i];
      if (i >= activeCount || progress <= 0 || progress >= 1) {
        m.group.visible = false;
        continue;
      }
      const delay = (i / activeCount) * 0.42;
      const localP = (progress - delay) / 0.52;
      if (localP <= 0 || localP >= 1) {
        m.group.visible = false;
        continue;
      }
      m.group.visible = true;
      const ang = i * 2.399 + elapsed * 0.12;
      const rad = 1.1 + (i % 4) * 1.45;
      const tx = targetCenter.x + Math.cos(ang) * rad;
      const tz = targetCenter.z + Math.sin(ang) * rad * 0.72;
      const startY = 20.5;
      const curY = startY * (1 - localP) + 0.35 * localP;
      m.group.position.set(tx, curY, tz);
      m.group.rotation.z = (targetCenter.x > 0 ? -0.18 : 0.18);
      m.shaft.material.color.setHex(colorHex);
      m.shaft.material.opacity = (1 - localP * 0.4) * 0.78;
      m.tip.material.opacity = 1 - localP * 0.35;
      const s = 0.8 + Math.sin(localP * Math.PI) * 0.55;
      m.group.scale.setScalar(s);
    }
  }

  setClashCore(pos, leftColor, rightColor, strength, elapsed) {
    const c = this.clash;
    c.group.visible = strength > 0.02;
    if (!c.group.visible) return;
    c.group.position.copy(pos);
    const pulse = 1 + Math.sin(elapsed * 24) * 0.09;
    c.group.scale.setScalar(strength * pulse);
    c.shellL.material.color.setHex(leftColor);
    c.shellR.material.color.setHex(rightColor);
    c.ringA.material.color.setHex(leftColor);
    c.ringB.material.color.setHex(rightColor);
    c.ringA.rotation.set(elapsed * 3.6, elapsed * 2.2, 0);
    c.ringB.rotation.set(-elapsed * 2.8, elapsed * 3.1, elapsed * 1.5);
    c.flare.material.opacity = Math.min(0.56, strength * 0.46);
  }

  update(dt) {
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        continue;
      }
      s.vel.y += s.gravity * dt;
      s.pos.addScaledVector(s.vel, dt);
      if (s.pos.y < 0.08) {
        s.pos.y = 0.08;
        s.vel.y *= -0.35;
      }
    }
    this._syncSparkMatrices();

    for (const w of this.shockwaves) {
      if (!w.active) continue;
      w.age += dt;
      const u = w.age / w.life;
      if (u >= 1) {
        w.active = false;
        w.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - (1 - u) * (1 - u);
      w.mesh.scale.setScalar(0.6 + easeOut * w.maxRadius);
      w.mesh.material.opacity = (1 - u) * 0.88;
    }

    for (const a of this.afterimages) {
      if (!a.active) continue;
      a.age += dt;
      const u = a.age / a.life;
      if (u >= 1) {
        a.active = false;
        a.mesh.visible = false;
        continue;
      }
      a.mesh.material.opacity = (1 - u) * 0.42;
      a.mesh.scale.x = 1 + u * 0.3;
    }
  }

  _syncSparkMatrices() {
    for (let i = 0; i < MAX_SPARKS; i++) {
      const s = this.sparks[i];
      if (!s.active) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const k = 1 - s.age / s.life;
      _dummy.position.copy(s.pos);
      _dummy.rotation.set(s.age * 5, s.age * 4, 0);
      _dummy.scale.setScalar(Math.max(0.01, s.scale * k));
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, _dummy.matrix);
      this.sparkMesh.setColorAt(i, s.color);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    disposeObjectTree(this.group, false);
    this.stage.scene.remove(this.group);
  }
}
