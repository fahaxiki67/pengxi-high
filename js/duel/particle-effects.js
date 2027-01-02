// 蓬溪中学 · 决斗观战模式 高性能粒子与特效系统
// 全部采用 InstancedMesh + 固定对象池，零每帧几何/材质新建，退出时彻底释放

import * as T from 'three';
import { disposeObjectTree } from './performance-manager.js?v=36';

const MAX_SPARKS = 220;
const MAX_RINGS = 10;
const MAX_METEORS = 12;
const MAX_AFTERIMAGES = 10;

const _dummy = new T.Object3D();
const _vA = new T.Vector3();
const _vB = new T.Vector3();
const _dir = new T.Vector3();
const _up = new T.Vector3(0, 1, 0);
const _quat = new T.Quaternion();
const _col = new T.Color();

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
    // 左右双通道：能量弹、贯穿光束、蓄力核心、旋转发射阵环、拖尾发光精灵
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

      const beamCore = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 1, 14, 1, true), makeBasicMat(0xffffff, 0.95, true));
      const beamOuter = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 1, 14, 1, true), makeBasicMat(0x45d8ff, 0.38, true));
      const beamGroup = new T.Group();
      beamGroup.add(beamCore, beamOuter);
      beamGroup.visible = false;
      g.add(beamGroup);

      const chargeRing = new T.Mesh(new T.RingGeometry(0.82, 1.0, 40), makeBasicMat(0xffffff, 0.85, true));
      const chargeGlow = new T.Sprite(new T.SpriteMaterial({
        map: this.glowTex, color: 0xffffff, transparent: true, opacity: 0.75,
        depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      }));
      const chargeGroup = new T.Group();
      chargeGroup.add(chargeRing, chargeGlow);
      chargeGroup.visible = false;
      g.add(chargeGroup);

      return { g, orbGroup, orbCore, orbShell, orbFlare, beamGroup, beamCore, beamOuter, chargeGroup, chargeRing, chargeGlow };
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
    // 双方能量防护盾 + 登场传送光柱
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
      ch.chargeGroup.visible = false;
    }
    for (const m of this.meteors) m.group.visible = false;
    for (const s of this.shields) s.group.visible = false;
    for (const p of this.pillars) p.group.visible = false;
    for (const sl of this.slashes) sl.visible = false;
    this.clash.group.visible = false;
  }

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
    // 更新粒子池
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

    // 更新冲击波池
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

    // 更新残影池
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
