// 蓬溪中学 · 决斗观战模式 10 大通用技能执行器
// 支持：1.高速突进 2.瞬间移动 3.近战挥击 4.连续攻击 5.能量弹 6.大范围光束 7.天降能量 8.能量护盾 9.环形冲击波 10.双方终极能量对轰
// 所有发射坐标优先从真实 3D 模型骨骼/武器节点（J_sword_l, J_gun, Bust, Head 等）实时采样

import * as T from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const pulse = (u, a, b, c, d) => smooth((u - a) / Math.max(1e-4, b - a)) * (1 - smooth((u - c) / Math.max(1e-4, d - c)));

const _emitPos = new T.Vector3();
const _emitPos2 = new T.Vector3();
const _tgtPos = new T.Vector3();
const _midPos = new T.Vector3();
const _vA = new T.Vector3();
const _vB = new T.Vector3();

export class DuelSkillSystem {
  constructor(stage, vfx) {
    this.stage = stage;
    this.vfx = vfx;
    this.lastEventKey = '';
  }

  resetTriggerMemory() {
    this.lastEventKey = '';
  }

  _triggerOnce(key, fn) {
    if (this.lastEventKey === key) return;
    this.lastEventKey = key;
    fn();
  }

  // 计算双方默认站位与面朝对手方向（左方 dir=-1 在 -X 面朝 +X；右方 dir=+1 在 +X 面朝 -X）
  _faceOpponent(actor, targetX, targetZ, leanX = 0, rollZ = 0) {
    const p = actor.pivot.position;
    const yaw = Math.atan2(targetX - p.x, targetZ - p.z);
    actor.pivot.rotation.set(leanX, yaw, rollZ);
  }

  _getEmitter(actor, slot, fallbackXOff = 1.4, fallbackYRatio = 0.56, out = _emitPos) {
    if (actor.f && typeof actor.f.getEmitterWorldPos === 'function') {
      return actor.f.getEmitterWorldPos(slot, new T.Vector3(0, (actor.f.height || 5) * fallbackYRatio, fallbackXOff), out);
    }
    const p = actor.pivot.position;
    return out.set(p.x - actor.dir * fallbackXOff, p.y + 3.0, p.z);
  }

  // 执行单个技能动作片段，返回特效强度与相机关注信息
  // powerDiff = 攻击方阶位 - 防守方阶位（>0 强者破防压制，<0 弱者被霸体护盾格挡，0 势均力敌）
  executeSkill({
    side,
    skill,
    u,
    elapsed,
    dt,
    airborne = false,
    zOffset = 0,
    defenderGuard = false,
    powerDiff = 0,
    seqId = '',
  }) {
    const atk = this.stage.actors[side];
    const def = this.stage.actors[1 - side];
    if (!atk.f || !def.f) return { energy: 0, focus: null, shake: 0 };

    // 强弱实战判定：强者攻弱者必破防击飞；弱者攻强者触发强者护盾霸体格挡
    const effectiveGuard = powerDiff > 0 ? false : (powerDiff < 0 ? true : Boolean(defenderGuard));
    const impactMult = powerDiff > 0
      ? (1.32 + Math.min(0.48, (powerDiff - 1) * 0.24))
      : (powerDiff < 0 ? (powerDiff <= -2 ? 0.22 : 0.45) : 1.0);
    const guardRecoilScale = powerDiff < 0 ? (powerDiff <= -2 ? 0.28 : 0.55) : 1.0;

    const dir = atk.dir; // -1 左方, +1 右方
    const baseHoverA = (atk.f.r.hoverHeight || 0) + (airborne ? 4.4 : 0);
    const baseHoverD = (def.f.r.hoverHeight || 0) + (airborne ? 4.4 : 0);
    const atkCol = atk.colorHex;
    const defCol = def.colorHex;
    const type = skill?.type || 'slash';

    let ax = dir * 7.4;
    let ay = baseHoverA;
    let az = zOffset;
    let dx = -dir * 7.4;
    let dy = baseHoverD;
    let dz = -zOffset * 0.5;
    let aState = 'idle';
    let dState = 'idle';
    let aLean = 0;
    let dLean = 0;
    let energy = 0;
    let shake = 0;
    let focusPos = _midPos.set(0, 3.0 + (airborne ? 3.5 : 0), 0);

    // 蓄力与基础节奏
    const chargeW = pulse(u, 0.0, 0.16, 0.24, 0.34);

    if (type === 'dash' || type === 'slash' || type === 'combo') {
      const rush = pulse(u, 0.22, 0.44, 0.62, 0.86);
      const comboHits = type === 'combo' ? Math.sin(u * Math.PI * 6) * 0.65 * pulse(u, 0.34, 0.40, 0.66, 0.74) : 0;
      const recoil = pulse(u, 0.44, 0.54, 0.68, 0.90);

      ax = dir * (7.4 - rush * 10.6) + comboHits * dir;
      ay = baseHoverA + Math.sin(Math.PI * clamp((u - 0.22) / 0.56)) * (airborne ? 1.4 : 2.1);
      az = zOffset + Math.sin(u * Math.PI * 2) * (type === 'combo' ? 1.6 : 0.8);

      dx = -dir * (7.4 + recoil * (effectiveGuard ? 1.2 * guardRecoilScale : 2.8 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.12 * guardRecoilScale : recoil * 1.15 * impactMult);
      aLean = -0.14 * chargeW + 0.24 * rush;
      dLean = effectiveGuard ? 0.06 * recoil * guardRecoilScale : -0.28 * recoil * Math.min(1.45, impactMult);
      aState = u < 0.22 ? 'charge' : u < 0.70 ? (type === 'combo' ? 'combo' : 'melee') : 'move';
      dState = recoil > 0.12 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(chargeW * 0.7, rush * (powerDiff > 0 ? 1.0 : 0.9));

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, aLean);
      this._faceOpponent(def, ax, az, dLean);

      const emit = this._getEmitter(atk, skill.emitter || 'melee', 1.4, 0.55, _emitPos);
      if (chargeW > 0.05) this.vfx.setCharge(side, emit, atkCol, chargeW, elapsed);

      if (rush > 0.2 && Math.floor(elapsed * 18) % 2 === 0 && dt > 0) {
        this.vfx.spawnAfterimage(atk.pivot.position, atkCol, atk.f.height);
      }

      const slashW = pulse(u, 0.36, 0.44, 0.58, 0.70);
      if (slashW > 0.02) {
        this.vfx.setSlash(side, emit, atkCol, slashW * (powerDiff > 0 ? 1.22 : 1.0), (u - 0.36) * 7.5 * -dir, atk.pivot.rotation.y);
      }
      if (effectiveGuard && recoil > 0.06) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, recoil * (powerDiff < 0 ? 1.32 : 1.0)), elapsed);
      }

      if (u >= 0.45 && u < 0.55) {
        this._triggerOnce(`${seqId}_hit1`, () => {
          _tgtPos.set(dx, dy + (def.f.height || 5) * 0.52, dz);
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, Math.round(28 * Math.max(0.7, impactMult)), 12, 0.75, 1.15 * Math.min(1.35, Math.max(0.8, impactMult)));
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 7.5 * Math.min(1.38, Math.max(0.75, impactMult)), 0.58, true);
        });
        shake = 0.28 * Math.min(1.45, Math.max(0.35, impactMult));
      }
      if (type === 'combo' && u >= 0.60 && u < 0.68) {
        this._triggerOnce(`${seqId}_hit2`, () => {
          _tgtPos.set(dx, dy + (def.f.height || 5) * 0.55, dz);
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, Math.round(32 * Math.max(0.7, impactMult)), 13, 0.7, 1.25 * Math.min(1.35, Math.max(0.8, impactMult)));
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 8.8 * Math.min(1.35, Math.max(0.75, impactMult)), 0.55, true);
        });
        shake = 0.34 * Math.min(1.45, Math.max(0.35, impactMult));
      }
      focusPos.set((ax + dx) * 0.5, (ay + dy) * 0.5 + 2.8, (az + dz) * 0.5);
    } else if (type === 'teleport') {
      // 瞬间移动绕后/闪击
      const vanish = pulse(u, 0.16, 0.24, 0.32, 0.38);
      const strike = pulse(u, 0.38, 0.46, 0.68, 0.88);
      const recoil = pulse(u, 0.48, 0.56, 0.70, 0.90);

      if (u < 0.28) {
        ax = dir * 7.6;
        az = zOffset;
      } else if (u < 0.76) {
        ax = -dir * 3.8;
        az = (dir < 0 ? 3.2 : -3.2);
      } else {
        ax = dir * (7.6 * smooth((u - 0.76) / 0.24) - 3.8 * (1 - smooth((u - 0.76) / 0.24)));
        az = zOffset * smooth((u - 0.76) / 0.24);
      }
      ay = baseHoverA + strike * 1.4;
      dx = -dir * (7.2 + recoil * (effectiveGuard ? 0.9 * guardRecoilScale : 2.3 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.1 * guardRecoilScale : recoil * 0.95 * impactMult);
      aState = u < 0.34 ? 'charge' : u < 0.72 ? 'melee' : 'move';
      dState = recoil > 0.15 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(vanish, strike);

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      atk.pivot.scale.setScalar(1 - vanish * 0.55);
      this._faceOpponent(atk, dx, dz, strike * 0.22);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.05 * recoil : -recoil * 0.26 * Math.min(1.4, impactMult));

      if (effectiveGuard && recoil > 0.06) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.3, recoil * 1.25), elapsed);
      }
      if (u >= 0.24 && u < 0.34) {
        this._triggerOnce(`${seqId}_tp1`, () => {
          this.vfx.spawnAfterimage(atk.pivot.position, atkCol, atk.f.height);
          this.vfx.spawnBurst(_vA.set(dir * 7.6, ay + 2.6, zOffset), atkCol, 22, 9, 0.5, 1.0, 0);
        });
      }
      if (u >= 0.46 && u < 0.56) {
        this._triggerOnce(`${seqId}_tp2`, () => {
          _tgtPos.set(dx, dy + 2.8, dz);
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, 34, 13, 0.7, 1.2);
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 8.2 * Math.min(1.35, Math.max(0.75, impactMult)), 0.6, true);
        });
        shake = 0.30 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      const emit = this._getEmitter(atk, 'melee', 1.4, 0.55, _emitPos);
      if (strike > 0.1) this.vfx.setSlash(side, emit, atkCol, strike, u * 9 * -dir, atk.pivot.rotation.y);
      focusPos.set((ax + dx) * 0.5, (ay + dy) * 0.5 + 2.8, (az + dz) * 0.5);
    } else if (type === 'orb') {
      // 高能能量弹
      const backStep = pulse(u, 0.05, 0.24, 0.65, 0.90);
      const flight = clamp((u - 0.30) / 0.36);
      const recoil = pulse(u, 0.64, 0.72, 0.80, 0.96);

      ax = dir * (7.6 + backStep * 2.4);
      ay = baseHoverA + backStep * 0.85;
      dx = -dir * (7.6 + recoil * (effectiveGuard ? 0.9 * guardRecoilScale : 2.3 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.1 * guardRecoilScale : recoil * 0.82 * impactMult);
      aState = u < 0.30 ? 'charge' : u < 0.72 ? 'ranged' : 'idle';
      dState = recoil > 0.1 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(chargeW, pulse(u, 0.26, 0.36, 0.64, 0.76));

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, -0.1 * chargeW);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.05 * recoil : -0.22 * recoil * Math.min(1.4, impactMult));

      const emit = this._getEmitter(atk, skill.emitter || 'ranged', 1.5, 0.56, _emitPos);
      _tgtPos.set(dx, dy + (def.f.height || 5) * 0.52, dz);
      if (chargeW > 0.04) this.vfx.setCharge(side, emit, atkCol, chargeW, elapsed);

      if (u >= 0.24 && u <= 0.70) {
        const arc = Math.sin(flight * Math.PI) * 1.65;
        _midPos.lerpVectors(emit, _tgtPos, smooth(flight));
        _midPos.y += arc;
        const orbScale = (u < 0.30 ? (0.4 + chargeW * 0.9) : (1.25 * (1 - clamp((u - 0.66) / 0.06)))) * (powerDiff > 0 ? 1.24 : 1.0);
        this.vfx.setOrb(side, _midPos, atkCol, orbScale, elapsed);
        if (dt > 0 && Math.random() < 0.65) {
          this.vfx.spawnBurst(_midPos, atkCol, 3, 3.2, 0.35, 0.55, 0);
        }
      }
      if (effectiveGuard && u >= 0.56 && u <= 0.86) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, pulse(u, 0.56, 0.64, 0.76, 0.86) * (powerDiff < 0 ? 1.3 : 1.0)), elapsed);
      }
      if (u >= 0.64 && u < 0.72) {
        this._triggerOnce(`${seqId}_orbHit`, () => {
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, Math.round(34 * Math.max(0.7, impactMult)), 13, 0.8, 1.25);
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 8.8 * Math.min(1.35, Math.max(0.75, impactMult)), 0.65, false);
        });
        shake = 0.28 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      focusPos.set(_midPos.x * 0.5, Math.max(2.8, _midPos.y * 0.7), 0);
    } else if (type === 'beam') {
      // 大范围贯穿光束
      const brace = pulse(u, 0.04, 0.26, 0.76, 0.94);
      const beamOn = pulse(u, 0.28, 0.36, 0.74, 0.84);
      const recoil = pulse(u, 0.38, 0.48, 0.78, 0.94);

      ax = dir * (8.6 + brace * 2.2);
      ay = baseHoverA + brace * 0.6;
      dx = -dir * (7.8 + recoil * (effectiveGuard ? 1.1 * guardRecoilScale : 2.8 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.1 * guardRecoilScale : recoil * 0.68 * impactMult);
      aState = u < 0.28 ? 'charge' : u < 0.82 ? 'ranged' : 'idle';
      dState = recoil > 0.1 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(chargeW, beamOn);

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, -0.08 * brace);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.05 * recoil : -0.22 * recoil * Math.min(1.4, impactMult));

      const emit = this._getEmitter(atk, skill.emitter || 'ranged', 1.6, 0.58, _emitPos);
      _tgtPos.set(dx, dy + (def.f.height || 5) * 0.54, dz);
      if (chargeW > 0.04 || beamOn > 0.04) this.vfx.setCharge(side, emit, atkCol, Math.max(chargeW, beamOn * 0.85), elapsed);

      if (beamOn > 0.02) {
        const reach = smooth(clamp((u - 0.28) / 0.14));
        _midPos.lerpVectors(emit, _tgtPos, reach);
        const beamRadius = (0.55 + beamOn * 0.75) * (powerDiff > 0 ? 1.25 : (powerDiff < 0 ? 0.82 : 1.0));
        this.vfx.setBeam(side, emit, _midPos, atkCol, beamRadius, beamOn);
        this.vfx.setOrb(side, _midPos, atkCol, beamOn * 1.15, elapsed);
        if (dt > 0 && reach > 0.85 && Math.random() < 0.55) {
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, 5, 9, 0.45, 0.8);
        }
      }
      if (effectiveGuard && recoil > 0.05) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, recoil * (powerDiff < 0 ? 1.3 : 1.0)), elapsed);
      }
      if (u >= 0.42 && u < 0.50) {
        this._triggerOnce(`${seqId}_beamHit`, () => {
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 9.5 * Math.min(1.35, Math.max(0.75, impactMult)), 0.72, true);
        });
        shake = 0.26 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      focusPos.set(0, 3.2 + (airborne ? 3.2 : 0), 0);
    } else if (type === 'skyfall') {
      // 天空落下的能量攻击（制裁光砾 / 光羽星雨）
      const ascend = pulse(u, 0.04, 0.24, 0.74, 0.94);
      const rainP = clamp((u - 0.24) / 0.58);
      const recoil = pulse(u, 0.42, 0.56, 0.76, 0.94);

      ax = dir * 8.4;
      ay = baseHoverA + ascend * 3.4;
      dx = -dir * (7.2 + Math.sin(u * Math.PI * 3) * (effectiveGuard ? 0.6 : 1.8 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.08 : recoil * 0.72 * impactMult);
      aState = u < 0.26 ? 'charge' : u < 0.82 ? 'special' : 'idle';
      dState = recoil > 0.1 ? (effectiveGuard ? 'guard' : 'hit') : 'move';
      energy = Math.max(ascend * 0.8, pulse(u, 0.24, 0.36, 0.74, 0.86));

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, -0.18 * ascend);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.04 * recoil : -0.18 * recoil * Math.min(1.4, impactMult));

      const emit = this._getEmitter(atk, skill.emitter || 'sky', 0.4, 0.82, _emitPos);
      if (ascend > 0.05) this.vfx.setCharge(side, emit, atkCol, ascend, elapsed);
      _tgtPos.set(dx, 0.1, dz);
      this.vfx.setSkyfall(_tgtPos, atkCol, rainP, elapsed);

      if (effectiveGuard && recoil > 0.05) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, recoil * (powerDiff < 0 ? 1.3 : 1.0)), elapsed);
      }
      if (u >= 0.46 && u < 0.54) {
        this._triggerOnce(`${seqId}_sky1`, () => {
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 10.5 * Math.min(1.35, Math.max(0.75, impactMult)), 0.75, false);
          this.vfx.spawnBurst(_vA.set(dx, 1.5, dz), effectiveGuard ? defCol : atkCol, 28, 11, 0.75, 1.15);
        });
        shake = 0.25 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      if (u >= 0.64 && u < 0.72) {
        this._triggerOnce(`${seqId}_sky2`, () => {
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 11.2 * Math.min(1.35, Math.max(0.75, impactMult)), 0.75, false);
          this.vfx.spawnBurst(_vA.set(dx, 1.8, dz), effectiveGuard ? defCol : atkCol, 32, 12, 0.75, 1.2);
        });
        shake = 0.28 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      focusPos.set(dx * 0.45, 4.2, 0);
    } else if (type === 'shield' || type === 'shockwave') {
      // 能量防护盾 / 环形冲击波震退
      const swell = pulse(u, 0.06, 0.30, 0.66, 0.90);
      const waveOut = pulse(u, 0.36, 0.46, 0.66, 0.84);
      ax = dir * 6.4;
      ay = baseHoverA + swell * 0.8;
      dx = -dir * (6.4 + waveOut * (effectiveGuard ? 1.1 * guardRecoilScale : 3.6 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.1 : waveOut * 0.95 * impactMult);
      aState = u < 0.35 ? 'guard' : 'special';
      dState = waveOut > 0.15 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(swell, waveOut);

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, 0);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.05 * waveOut : -0.24 * waveOut);

      this.vfx.setShield(side, atk.pivot.position, atkCol, swell, elapsed);
      if (effectiveGuard && waveOut > 0.06) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, waveOut * 1.2, elapsed);
      }
      if (u >= 0.38 && u < 0.48) {
        this._triggerOnce(`${seqId}_wave`, () => {
          this.vfx.spawnShockwave(_vA.set(ax, ay + 0.15, az), atkCol, 13.5, 0.82, false);
          this.vfx.spawnBurst(_vA.set(ax, ay + 2.6, az), atkCol, 30, 14, 0.75, 1.1);
        });
        shake = 0.26 * Math.min(1.35, Math.max(0.4, impactMult));
      }
      focusPos.set(0, 3.2, 0);
    }

    if (type !== 'teleport') atk.pivot.scale.setScalar(1);
    def.pivot.scale.setScalar(1);

    atk.f.update(elapsed + side * 1.1, aState, dt);
    def.f.update(elapsed + (1 - side) * 1.1, dState, dt);
    this._syncGroundAuras(atk, def, elapsed, energy);

    return { energy, focus: focusPos.clone(), shake, clashPos: null, blocked: effectiveGuard && powerDiff < 0 };
  }

  // 第六阶段：双方终极绝招对轰
  // - winner === -1（平级）：碰撞球左右拉锯居中，最终爆散平手
  // - winner === 0 或 1（强弱分明）：强者光束压制推动碰撞球一路压向弱者并击穿爆炸，弱者重创倒飞！
  executeUltimateClash({ u, elapsed, dt, winner = -1, gap = 0, seqId = 'ult' }) {
    const L = this.stage.actors[0];
    const R = this.stage.actors[1];
    if (!L.f || !R.f) return { energy: 0, focus: null, shake: 0 };

    const isDecisive = winner === 0 || winner === 1;
    const chargeW = pulse(u, 0.0, 0.22, 0.28, 0.36);
    const beamOn = pulse(u, 0.26, 0.34, 0.78, 0.86);
    const clashOn = pulse(u, 0.34, 0.40, 0.76, 0.84);
    const burstW = pulse(u, 0.76, 0.82, 0.86, 0.96);
    const retreat = smooth(clamp((u - 0.78) / 0.18));

    // 平手局双方同时后撤稳住；胜负局胜者霸气稳立、败者被彻底击飞倒伏！
    const winSign = winner === 0 ? 1 : -1; // 左胜推向 +X(右方)，右胜推向 -X(左方)
    const lx = isDecisive
      ? (winner === 0 ? -11.0 + retreat * 1.6 : -11.2 - retreat * 3.8)
      : -(11.2 + retreat * 2.2);
    const rx = isDecisive
      ? (winner === 1 ? 11.0 - retreat * 1.6 : 11.2 + retreat * 3.8)
      : (11.2 + retreat * 2.2);
    const liftBase = (1 - retreat) * 1.45 * smooth(clamp(u / 0.22));
    const ly = isDecisive && winner === 1
      ? Math.max(0.05, (L.f.r.hoverHeight || 0) * (1 - retreat) + liftBase * (1 - retreat))
      : (L.f.r.hoverHeight || 0) + (isDecisive && winner === 0 ? 0.55 * retreat : 0) + liftBase;
    const ry = isDecisive && winner === 0
      ? Math.max(0.05, (R.f.r.hoverHeight || 0) * (1 - retreat) + liftBase * (1 - retreat))
      : (R.f.r.hoverHeight || 0) + (isDecisive && winner === 1 ? 0.55 * retreat : 0) + liftBase;

    L.pivot.position.set(lx, ly, 0);
    R.pivot.position.set(rx, ry, 0);
    L.pivot.scale.setScalar(1);
    R.pivot.scale.setScalar(1);

    const lLean = isDecisive && winner === 1 ? (-0.14 * chargeW - 0.52 * retreat) : (-0.14 * chargeW - (isDecisive ? 0.04 : 0.22) * retreat);
    const rLean = isDecisive && winner === 0 ? (-0.14 * chargeW - 0.52 * retreat) : (-0.14 * chargeW - (isDecisive ? 0.04 : 0.22) * retreat);
    const lRoll = isDecisive && winner === 1 ? 0.42 * retreat : 0;
    const rRoll = isDecisive && winner === 0 ? -0.42 * retreat : 0;
    this._faceOpponent(L, rx, 0, lLean, lRoll);
    this._faceOpponent(R, lx, 0, rLean, rRoll);

    const stL = u < 0.28 ? 'charge' : u < 0.80 ? 'special' : (isDecisive && winner === 0 ? 'charge' : 'hit');
    const stR = u < 0.28 ? 'charge' : u < 0.80 ? 'special' : (isDecisive && winner === 1 ? 'charge' : 'hit');
    L.f.update(elapsed, stL, dt);
    R.f.update(elapsed + 1.4, stR, dt);

    const emitL = this._getEmitter(L, 'ultimate', 1.8, 0.56, _emitPos);
    const emitR = this._getEmitter(R, 'ultimate', 1.8, 0.56, _emitPos2);

    // 碰撞点轨迹：平手局居中拉锯；胜负局强者把碰撞球一路推压到弱者身前并彻底击穿！
    const tugPhase = clamp((u - 0.36) / 0.40);
    let clashX = Math.sin(tugPhase * Math.PI * 3.0) * 2.6 * clashOn;
    if (isDecisive) {
      const pushRate = gap >= 2 ? 0.22 : 0.34;
      const pushProg = smooth(clamp((tugPhase - pushRate) / (1 - pushRate)));
      const wobble = Math.sin(tugPhase * Math.PI * 4.0) * (1 - pushProg) * 1.4;
      clashX = (wobble + winSign * pushProg * 9.8) * clashOn;
    }
    const clashY = (emitL.y + emitR.y) * 0.5 + Math.sin(elapsed * 4.5) * 0.25;
    const clashPos = _midPos.set(clashX, clashY, 0);

    if (chargeW > 0.02 || beamOn > 0.02) {
      const cw = Math.max(chargeW, beamOn * 0.9);
      this.vfx.setCharge(0, emitL, L.colorHex, cw * (isDecisive && winner === 0 ? 1.25 : 1.0), elapsed);
      this.vfx.setCharge(1, emitR, R.colorHex, cw * (isDecisive && winner === 1 ? 1.25 : 1.0), elapsed);
    }

    if (beamOn > 0.02) {
      const grow = smooth(clamp((u - 0.26) / 0.10));
      const endL = _vA.lerpVectors(emitL, clashPos, grow);
      const endR = _vB.lerpVectors(emitR, clashPos, grow);
      const radL = 0.95 * beamOn * (isDecisive ? (winner === 0 ? 1.32 : 0.62) : 1.0);
      const radR = 0.95 * beamOn * (isDecisive ? (winner === 1 ? 1.32 : 0.62) : 1.0);
      this.vfx.setBeam(0, emitL, endL, L.colorHex, radL, beamOn);
      this.vfx.setBeam(1, emitR, endR, R.colorHex, radR, beamOn);
    }

    if (clashOn > 0.02) {
      const coreColA = isDecisive ? (winner === 0 ? L.colorHex : R.colorHex) : L.colorHex;
      const coreColB = isDecisive ? (winner === 0 ? L.accentHex : R.accentHex) : R.colorHex;
      this.vfx.setClashCore(clashPos, coreColA, coreColB, 1.35 * clashOn + burstW * 1.6, elapsed);
      if (dt > 0 && Math.random() < 0.75) {
        this.vfx.spawnBurst(clashPos, Math.random() < 0.65 ? coreColA : R.colorHex, 8, 14, 0.55, 1.0, -1.5);
      }
    }

    const boomX = isDecisive ? winSign * 10.6 : 0;
    const boomCol = isDecisive ? (winner === 0 ? L.colorHex : R.colorHex) : 0xffe296;

    if (u >= 0.38 && u < 0.44) {
      this._triggerOnce(`${seqId}_c1`, () => {
        this.vfx.spawnShockwave(_vA.set(clashPos.x, 0.12, 0), 0xffe49e, 14, 0.9, false);
        this.vfx.spawnShockwave(clashPos, L.colorHex, 9.5, 0.7, true);
      });
    }
    if (u >= 0.58 && u < 0.64) {
      this._triggerOnce(`${seqId}_c2`, () => {
        this.vfx.spawnShockwave(_vA.set(clashPos.x, 0.12, 0), boomCol, 15.5, 0.85, false);
      });
    }
    if (u >= 0.77 && u < 0.83) {
      this._triggerOnce(`${seqId}_boom`, () => {
        this.vfx.spawnShockwave(_vA.set(boomX, 0.14, 0), 0xffffff, 19.5, 1.2, false);
        this.vfx.spawnShockwave(_vA.set(boomX, clashY, 0), boomCol, 14.5, 1.0, true);
        this.vfx.spawnBurst(_vA.set(boomX, clashY, 0), boomCol, 44, 19, 1.05, 1.45, -2);
        this.vfx.spawnBurst(_vA.set(boomX, clashY, 0), isDecisive ? 0xffffff : R.colorHex, 32, 17, 1.0, 1.3, -2);
      });
    }

    // 同步擂台地面大光环扩张
    if (this.stage.floorPulseRing) {
      const k = clamp((u - 0.76) / 0.20);
      this.stage.floorPulseRing.visible = k > 0 && k < 1;
      this.stage.floorPulseRing.scale.setScalar(1 + k * 16.5);
      this.stage.floorPulseRing.material.opacity = (1 - k) * 0.88;
    }

    this._syncGroundAuras(L, R, elapsed, Math.max(chargeW, beamOn, clashOn));
    return {
      energy: Math.max(chargeW * 0.75, beamOn, clashOn, burstW),
      focus: clashPos.clone(),
      clashPos: clashPos.clone(),
      shake: clashOn * 0.18 + burstW * (isDecisive ? 0.42 : 0.32),
      slowMoHint: u >= 0.36 && u <= 0.82,
    };
  }

  _syncGroundAuras(a0, a1, elapsed, energy) {
    for (const a of [a0, a1]) {
      const p = a.pivot.position;
      a.shadow.position.set(p.x, 0.025, p.z);
      a.shadow.material.opacity = clamp(0.82 - p.y * 0.11, 0.12, 0.82);
      a.shadow.scale.setScalar(clamp(1 - p.y * 0.06, 0.45, 1.1));
      a.auraRing.position.set(p.x, 0.045, p.z);
      a.auraRing.scale.setScalar(2.3 + energy * 1.35 + Math.sin(elapsed * 4 + a.index) * 0.16);
      a.auraRing.material.opacity = clamp(0.28 + energy * 0.55 - p.y * 0.04, 0.08, 0.88);
    }
  }
}
