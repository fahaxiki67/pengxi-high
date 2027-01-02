// 蓬溪中学 · 决斗观战模式 真实专属绝招攻击执行系统
// 按每个角色的 fxStyle 真实还原：
//   - 十万伏特/打雷天降/雷神重锤（多段锯齿分叉高压闪电链）
//   - 喷射火焰/爆烈燃烧（翻滚连珠真火球流）
//   - 双门加农水炮/高压水炮（双肩炮口同步螺旋水炮 + 水花泡沫）
//   - 急冻光线/绝对零度/暴风雪（冰蓝极光束 + 破地 8 根尖锐冰刺）
//   - 飞叶快刀/藤鞭/日光束（26 片旋切叶刃 / 双条抽击藤蔓 / 翠金螺旋日光柱）
//   - 阿尔宙斯 16 块彩色创世石板法阵 + 制裁光柱
//   - 奥米加兽 暴龙飓风剑月牙火刃 + 冰火双螺旋「全部删除」
//   - 超梦 7 层空间扭曲念力环 + 暗影念力球阵
//   - 凤王 七彩流光神圣之火 + 漫天七彩凤羽
//   - 天女兽 神圣光弓与金色光箭实体
//   - 天使兽 巨型金色圣光重拳投影

import * as T from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const pulse = (u, a, b, c, d) => smooth((u - a) / Math.max(1e-4, b - a)) * (1 - smooth((u - c) / Math.max(1e-4, d - c)));

const _emitPos = new T.Vector3();
const _emitPos2 = new T.Vector3();
const _twinA = new T.Vector3();
const _twinB = new T.Vector3();
const _tgtPos = new T.Vector3();
const _midPos = new T.Vector3();
const _skyTop = new T.Vector3();
const _vA = new T.Vector3();
const _vB = new T.Vector3();

export class DuelSkillSystem {
  constructor(stage, vfx, sfx = null) {
    this.stage = stage;
    this.vfx = vfx;
    this.sfx = sfx;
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

  _resolveFxStyle(actor, skill) {
    if (skill?.fxStyle) return skill.fxStyle;
    const el = actor?.f?.r?.element || 'blue';
    if (el === 'spark') return 'lightning';
    if (el === 'fire') return 'flame';
    if (el === 'ice') return 'ice';
    if (el === 'leaf') return 'leaf';
    if (el === 'psychic') return 'psychic';
    if (el === 'rainbow') return 'rainbow_fire';
    return 'beam';
  }

  // 在任意 start -> end 通道上按 fxStyle 绘制对应角色的真实专属攻击特效（单招与终极对轰共用！）
  _renderSignatureChannel({
    side,
    actor,
    fxStyle,
    startPos,
    endPos,
    u,
    beamOn,
    reach,
    elapsed,
    dt,
    powerScale = 1.0,
    isUltimate = false,
  }) {
    const atkCol = actor.colorHex;
    const accentCol = actor.accentHex || 0xffffff;
    const curEnd = _vA.lerpVectors(startPos, endPos, reach);

    if (fxStyle === 'lightning') {
      this.vfx.setLightning(side, startPos, curEnd, atkCol, beamOn * powerScale, elapsed, false);
      if (dt > 0 && reach > 0.7 && Math.random() < 0.65) {
        this.vfx.spawnBurst(curEnd, 0xfff59d, 5, 11, 0.35, 0.75, 0);
      }
    } else if (fxStyle === 'flame') {
      this.vfx.setFlameStream(side, startPos, curEnd, beamOn * powerScale * (isUltimate ? 1.25 : 1.0), elapsed, false);
      if (dt > 0 && Math.random() < 0.65) {
        this.vfx.spawnBurst(curEnd, 0xff7b1c, 6, 10, 0.45, 0.85, 2.5);
      }
    } else if (fxStyle === 'rainbow_fire') {
      this.vfx.setFlameStream(side, startPos, curEnd, beamOn * powerScale * (isUltimate ? 1.28 : 1.05), elapsed, true);
      this.vfx.setLeafOrFeathers(side, startPos, endPos, beamOn * 1.1, elapsed, true);
      if (dt > 0 && Math.random() < 0.6) {
        this.vfx.spawnBurst(curEnd, 0xfde047, 6, 11, 0.55, 0.9, 1.5);
      }
    } else if (fxStyle === 'water_twin' || fxStyle === 'water') {
      const twin = fxStyle === 'water_twin';
      const sA = twin ? this._getEmitter(actor, 'twinA', 1.3, 0.62, _twinA) : startPos;
      const sB = twin ? this._getEmitter(actor, 'twinB', 1.3, 0.62, _twinB) : null;
      this.vfx.setWaterJet(side, sA, sB, curEnd, atkCol, beamOn * powerScale, elapsed, twin);
      if (dt > 0 && reach > 0.75 && Math.random() < 0.7) {
        this.vfx.spawnBurst(curEnd, 0xe0f7ff, 7, 10, 0.45, 0.75, -5.5);
      }
    } else if (fxStyle === 'ice') {
      this.vfx.setLightning(side, startPos, curEnd, 0x7dd3fc, beamOn * powerScale * 0.95, elapsed, false);
      this.vfx.setBeam(side, startPos, curEnd, 0x38bdf8, 0.42 * beamOn * powerScale, beamOn * 0.78);
      if (reach > 0.65) {
        this.vfx.setIceSpikes(side, endPos, beamOn * (isUltimate ? 1.25 : 1.0), elapsed);
      }
      if (dt > 0 && Math.random() < 0.6) {
        this.vfx.spawnBurst(curEnd, 0xe0f7ff, 5, 8, 0.55, 0.72, -1.8);
      }
    } else if (fxStyle === 'leaf') {
      this.vfx.setLeafOrFeathers(side, startPos, curEnd, beamOn * powerScale * 1.12, elapsed, false);
      if (isUltimate) {
        this.vfx.setBeam(side, startPos, curEnd, 0x4ade80, 0.68 * beamOn * powerScale, beamOn * 0.8);
      }
    } else if (fxStyle === 'vine') {
      this.vfx.setVines(side, startPos, curEnd, beamOn * powerScale, elapsed);
    } else if (fxStyle === 'solar') {
      this.vfx.setBeam(side, startPos, curEnd, 0xfde047, (0.72 + beamOn * 0.45) * powerScale, beamOn);
      this.vfx.setLeafOrFeathers(side, startPos, curEnd, beamOn * 0.95, elapsed, false);
    } else if (fxStyle === 'plates_judgment') {
      this.vfx.setArceusPlates(side, actor.pivot.position, endPos, Math.max(beamOn, 0.65), elapsed);
      this.vfx.setBeam(side, startPos, curEnd, 0xffd866, (0.78 + beamOn * 0.42) * powerScale, beamOn);
      if (isUltimate || u > 0.42) {
        this.vfx.setSkyfall(endPos, 0xffd866, clamp((u - 0.25) / 0.56), elapsed);
      }
    } else if (fxStyle === 'fire_ice_helix') {
      const sA = this._getEmitter(actor, 'twinA', 1.4, 0.58, _twinA);
      const sB = this._getEmitter(actor, 'twinB', 1.4, 0.58, _twinB);
      this.vfx.setFireIceHelix(side, sA, sB, curEnd, 0xff6228, 0x3ee2ff, beamOn * powerScale, elapsed);
      if (reach > 0.72) {
        this.vfx.setIceSpikes(side, endPos, beamOn * 0.88, elapsed);
      }
    } else if (fxStyle === 'greysword') {
      const waveProg = clamp((u - 0.28) / 0.42);
      this.vfx.setGreySwordWave(side, startPos, endPos, atkCol, accentCol, smooth(waveProg), beamOn * powerScale);
      if (isUltimate) {
        this.vfx.setFlameStream(side, startPos, curEnd, beamOn * powerScale, elapsed, false);
      }
    } else if (fxStyle === 'psychic') {
      this.vfx.setPsychicWaves(side, startPos, curEnd, atkCol, accentCol, beamOn * powerScale, elapsed);
      this.vfx.setOrb(side, curEnd, atkCol, beamOn * 1.15 * powerScale, elapsed);
    } else if (fxStyle === 'holy_arrow') {
      const flight = smooth(clamp((u - 0.28) / 0.34));
      this.vfx.setHolyArrow(side, startPos, endPos, atkCol, accentCol, flight, beamOn * powerScale);
      if (flight > 0.25) {
        this.vfx.setBeam(side, startPos, curEnd, atkCol, 0.32 * beamOn, beamOn * 0.58);
      }
    } else if (fxStyle === 'holy_fist') {
      const flight = smooth(clamp((u - 0.26) / 0.38));
      this.vfx.setHolyFist(side, startPos, endPos, atkCol, flight, beamOn * powerScale, elapsed);
    } else {
      this.vfx.setBeam(side, startPos, curEnd, atkCol, (0.55 + beamOn * 0.65) * powerScale, beamOn);
    }
  }

  // 执行单个技能动作片段（支持 11 大专属绝招实时演示 + 强弱破防/霸体护盾格挡）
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

    const effectiveGuard = powerDiff > 0 ? false : (powerDiff < 0 ? true : Boolean(defenderGuard));
    const impactMult = powerDiff > 0
      ? (1.32 + Math.min(0.48, (powerDiff - 1) * 0.24))
      : (powerDiff < 0 ? (powerDiff <= -2 ? 0.22 : 0.45) : 1.0);
    const guardRecoilScale = powerDiff < 0 ? (powerDiff <= -2 ? 0.28 : 0.55) : 1.0;

    const dir = atk.dir;
    const baseHoverA = (atk.f.r.hoverHeight || 0) + (airborne ? 4.4 : 0);
    const baseHoverD = (def.f.r.hoverHeight || 0) + (airborne ? 4.4 : 0);
    const atkCol = atk.colorHex;
    const defCol = def.colorHex;
    const type = skill?.type || 'slash';
    const fxStyle = this._resolveFxStyle(atk, skill);
    const isSoloUlt = type === 'ultimate';

    let ax = dir * 7.8;
    let ay = baseHoverA;
    let az = zOffset;
    let dx = -dir * 7.8;
    let dy = baseHoverD;
    let dz = -zOffset * 0.5;
    let aState = 'idle';
    let dState = 'idle';
    let energy = 0;
    let shake = 0;
    let focusPos = _midPos.set(0, 3.0 + (airborne ? 3.5 : 0), 0);

    const chargeW = pulse(u, 0.0, 0.18, 0.24, 0.34);

    if (isSoloUlt || type === 'beam' || fxStyle === 'holy_arrow' || fxStyle === 'holy_fist' || fxStyle === 'vine') {
      // 专属绝招直轰演示（喷射火焰 / 十万伏特 / 双门加农水炮 / 急冻光线 / 创世审判 / 冰火全部删除 / 神圣弓箭 / 天堂之拳 / 精神击破 / 藤鞭）
      const brace = pulse(u, 0.04, 0.24, 0.78, 0.94);
      const beamOn = pulse(u, 0.24, 0.32, 0.76, 0.88);
      const recoil = pulse(u, 0.40, 0.52, 0.78, 0.95);

      ax = dir * (isSoloUlt ? 9.6 : 8.4) + dir * brace * 1.4;
      ay = baseHoverA + brace * (isSoloUlt ? 1.25 : 0.65);
      dx = -dir * ((isSoloUlt ? 8.8 : 7.8) + recoil * (effectiveGuard ? 1.1 * guardRecoilScale : (isSoloUlt ? 4.2 : 2.9) * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.1 * guardRecoilScale : recoil * (isSoloUlt ? 1.15 : 0.72) * impactMult);
      aState = u < 0.26 ? 'charge' : u < 0.84 ? (isSoloUlt ? 'special' : 'ranged') : 'idle';
      dState = recoil > 0.1 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(chargeW, beamOn);

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, -0.1 * brace);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.05 * recoil : -0.26 * recoil * Math.min(1.45, impactMult));

      const emit = this._getEmitter(atk, skill.emitter || (isSoloUlt ? 'ultimate' : 'ranged'), 1.6, 0.58, _emitPos);
      _tgtPos.set(dx, dy + (def.f.height || 5) * 0.54, dz);

      if (chargeW > 0.04 || beamOn > 0.04) {
        this.vfx.setCharge(side, emit, atkCol, Math.max(chargeW, beamOn * 0.85), elapsed);
      }
      if (fxStyle === 'plates_judgment' && u < 0.9) {
        this.vfx.setArceusPlates(side, atk.pivot.position, _tgtPos, Math.max(chargeW, beamOn), elapsed);
      }

      if (beamOn > 0.02) {
        const reach = smooth(clamp((u - 0.24) / 0.16));
        const powerScale = (isSoloUlt ? 1.28 : 1.0) * (powerDiff > 0 ? 1.2 : (powerDiff < 0 ? 0.84 : 1.0));
        this._renderSignatureChannel({
          side,
          actor: atk,
          fxStyle,
          startPos: emit,
          endPos: _tgtPos,
          u,
          beamOn,
          reach,
          elapsed,
          dt,
          powerScale,
          isUltimate: isSoloUlt,
        });
      }

      if (effectiveGuard && recoil > 0.05) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.38, recoil * (powerDiff < 0 ? 1.32 : 1.0)), elapsed);
      }

      if (u >= 0.25 && u < 0.32) {
        this._triggerOnce(`${seqId}_cast`, () => {
          this.sfx?.play(fxStyle, `${seqId}_cast`);
        });
      }
      if (u >= 0.44 && u < 0.52) {
        this._triggerOnce(`${seqId}_hit`, () => {
          const hitCol = effectiveGuard ? defCol : atkCol;
          this.vfx.spawnShockwave(_tgtPos, hitCol, (isSoloUlt ? 13.5 : 9.8) * Math.min(1.38, Math.max(0.75, impactMult)), 0.78, true);
          this.vfx.spawnShockwave(_vB.set(dx, 0.12, dz), hitCol, isSoloUlt ? 14.5 : 9.5, 0.8, false);
          this.vfx.spawnBurst(_tgtPos, hitCol, isSoloUlt ? 46 : 30, 14, 0.82, 1.25);
          if (isSoloUlt) this.sfx?.play('boom', `${seqId}_hit`);
        });
        shake = (isSoloUlt ? 0.38 : 0.26) * Math.min(1.45, Math.max(0.35, impactMult));
      }
      focusPos.set((ax + dx) * 0.25, 3.3 + (airborne ? 3.2 : 0), 0);
    } else if (type === 'dash' || type === 'slash' || type === 'combo') {
      const rush = pulse(u, 0.22, 0.44, 0.62, 0.86);
      const comboHits = type === 'combo' ? Math.sin(u * Math.PI * 6) * 0.65 * pulse(u, 0.34, 0.40, 0.66, 0.74) : 0;
      const recoil = pulse(u, 0.44, 0.54, 0.68, 0.90);

      ax = dir * (7.4 - rush * 10.2) + comboHits * dir;
      ay = baseHoverA + Math.sin(Math.PI * clamp((u - 0.22) / 0.56)) * (airborne ? 1.4 : 2.1);
      az = zOffset + Math.sin(u * Math.PI * 2) * (type === 'combo' ? 1.6 : 0.8);

      dx = -dir * (7.4 + recoil * (effectiveGuard ? 1.2 * guardRecoilScale : 2.9 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.12 * guardRecoilScale : recoil * 1.15 * impactMult);
      aState = u < 0.22 ? 'charge' : u < 0.70 ? (type === 'combo' ? 'combo' : 'melee') : 'move';
      dState = recoil > 0.12 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(chargeW * 0.7, rush * (powerDiff > 0 ? 1.0 : 0.9));

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, -0.14 * chargeW + 0.24 * rush);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.06 * recoil * guardRecoilScale : -0.28 * recoil * Math.min(1.45, impactMult));

      const emit = this._getEmitter(atk, skill.emitter || 'melee', 1.4, 0.55, _emitPos);
      _tgtPos.set(dx, dy + (def.f.height || 5) * 0.52, dz);
      if (chargeW > 0.05) this.vfx.setCharge(side, emit, atkCol, chargeW, elapsed);

      if (rush > 0.2 && Math.floor(elapsed * 18) % 2 === 0 && dt > 0) {
        this.vfx.spawnAfterimage(atk.pivot.position, atkCol, atk.f.height);
      }

      const slashW = pulse(u, 0.34, 0.44, 0.62, 0.74);
      if (slashW > 0.02) {
        if (fxStyle === 'greysword') {
          this.vfx.setGreySwordWave(side, emit, _tgtPos, atkCol, atk.accentHex, smooth(clamp((u - 0.34) / 0.34)), slashW * 1.15);
        } else if (fxStyle === 'lightning') {
          this.vfx.setLightning(side, emit, _tgtPos, atkCol, slashW, elapsed, false);
        } else if (fxStyle === 'psychic') {
          this.vfx.setPsychicWaves(side, emit, _tgtPos, atkCol, atk.accentHex, slashW, elapsed);
        } else if (fxStyle === 'ice') {
          this.vfx.setIceSpikes(side, _tgtPos, slashW * 0.9, elapsed);
        } else if (fxStyle === 'rainbow_fire') {
          this.vfx.setLeafOrFeathers(side, emit, _tgtPos, slashW, elapsed, true);
        }
        this.vfx.setSlash(side, emit, atkCol, slashW * (powerDiff > 0 ? 1.22 : 1.0), (u - 0.36) * 7.5 * -dir, atk.pivot.rotation.y);
      }
      if (effectiveGuard && recoil > 0.06) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, recoil * (powerDiff < 0 ? 1.32 : 1.0)), elapsed);
      }

      if (u >= 0.44 && u < 0.54) {
        this._triggerOnce(`${seqId}_hit1`, () => {
          this.sfx?.play(fxStyle, `${seqId}_hit1`);
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, Math.round(30 * Math.max(0.7, impactMult)), 12, 0.75, 1.18);
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 8.2 * Math.min(1.38, Math.max(0.75, impactMult)), 0.58, true);
        });
        shake = 0.28 * Math.min(1.45, Math.max(0.35, impactMult));
      }
      if (type === 'combo' && u >= 0.60 && u < 0.68) {
        this._triggerOnce(`${seqId}_hit2`, () => {
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, Math.round(34 * Math.max(0.7, impactMult)), 13, 0.7, 1.25);
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 9.2 * Math.min(1.35, Math.max(0.75, impactMult)), 0.55, true);
        });
        shake = 0.34 * Math.min(1.45, Math.max(0.35, impactMult));
      }
      focusPos.set((ax + dx) * 0.5, (ay + dy) * 0.5 + 2.8, (az + dz) * 0.5);
    } else if (type === 'teleport') {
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
          this.sfx?.play(fxStyle, `${seqId}_tp2`);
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
      const backStep = pulse(u, 0.05, 0.24, 0.65, 0.90);
      const flight = clamp((u - 0.26) / 0.40);
      const recoil = pulse(u, 0.62, 0.72, 0.80, 0.96);

      ax = dir * (7.6 + backStep * 2.4);
      ay = baseHoverA + backStep * 0.85;
      dx = -dir * (7.6 + recoil * (effectiveGuard ? 0.9 * guardRecoilScale : 2.5 * impactMult));
      dy = baseHoverD + (effectiveGuard ? 0.1 * guardRecoilScale : recoil * 0.82 * impactMult);
      aState = u < 0.28 ? 'charge' : u < 0.74 ? 'ranged' : 'idle';
      dState = recoil > 0.1 ? (effectiveGuard ? 'guard' : 'hit') : 'idle';
      energy = Math.max(chargeW, pulse(u, 0.24, 0.36, 0.66, 0.78));

      atk.pivot.position.set(ax, ay, az);
      def.pivot.position.set(dx, dy, dz);
      this._faceOpponent(atk, dx, dz, -0.1 * chargeW);
      this._faceOpponent(def, ax, az, effectiveGuard ? 0.05 * recoil : -0.22 * recoil * Math.min(1.4, impactMult));

      const emit = this._getEmitter(atk, skill.emitter || 'ranged', 1.5, 0.56, _emitPos);
      _tgtPos.set(dx, dy + (def.f.height || 5) * 0.52, dz);
      if (chargeW > 0.04) this.vfx.setCharge(side, emit, atkCol, chargeW, elapsed);

      if (u >= 0.24 && u <= 0.76) {
        if (fxStyle === 'leaf') {
          this.vfx.setLeafOrFeathers(side, emit, _tgtPos, pulse(u, 0.24, 0.34, 0.66, 0.76) * 1.15, elapsed, false);
        } else if (fxStyle === 'psychic') {
          this.vfx.setPsychicWaves(side, emit, _tgtPos, atkCol, atk.accentHex, pulse(u, 0.24, 0.34, 0.66, 0.76), elapsed);
        } else {
          const arc = Math.sin(flight * Math.PI) * 1.65;
          _midPos.lerpVectors(emit, _tgtPos, smooth(flight));
          _midPos.y += arc;
          const orbScale = (u < 0.28 ? (0.4 + chargeW * 0.9) : (1.28 * (1 - clamp((u - 0.66) / 0.08)))) * (powerDiff > 0 ? 1.24 : 1.0);
          this.vfx.setOrb(side, _midPos, atkCol, orbScale, elapsed);
          if (dt > 0 && Math.random() < 0.65) {
            this.vfx.spawnBurst(_midPos, atkCol, 4, 3.6, 0.35, 0.58, 0);
          }
        }
      }
      if (effectiveGuard && u >= 0.56 && u <= 0.86) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, pulse(u, 0.56, 0.64, 0.76, 0.86) * (powerDiff < 0 ? 1.3 : 1.0)), elapsed);
      }
      if (u >= 0.62 && u < 0.70) {
        this._triggerOnce(`${seqId}_orbHit`, () => {
          this.sfx?.play(fxStyle, `${seqId}_orbHit`);
          this.vfx.spawnBurst(_tgtPos, effectiveGuard ? defCol : atkCol, Math.round(34 * Math.max(0.7, impactMult)), 13, 0.8, 1.25);
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 8.8 * Math.min(1.35, Math.max(0.75, impactMult)), 0.65, false);
        });
        shake = 0.28 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      focusPos.set(0, 3.2, 0);
    } else if (type === 'skyfall') {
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

      if (fxStyle === 'plates_judgment') {
        this.vfx.setArceusPlates(side, atk.pivot.position, _tgtPos, ascend, elapsed);
      }
      if (fxStyle === 'lightning' && rainP > 0.08 && rainP < 0.95) {
        // 打雷天降：粗壮锯齿闪电柱从 20m 高空直劈对手！
        _skyTop.set(dx, 20.5, dz);
        this.vfx.setLightning(side, _skyTop, _vB.set(dx, 0.6, dz), atkCol, pulse(u, 0.26, 0.36, 0.74, 0.86) * 1.25, elapsed, true);
      } else if (fxStyle === 'rainbow_fire') {
        this.vfx.setLeafOrFeathers(side, _skyTop.set(dx, 14, dz), _tgtPos, ascend * 1.25, elapsed, true);
        this.vfx.setSkyfall(_tgtPos, 0xff8c24, rainP, elapsed);
      } else if (fxStyle === 'ice') {
        this.vfx.setSkyfall(_tgtPos, 0x7dd3fc, rainP, elapsed);
        if (rainP > 0.25) this.vfx.setIceSpikes(side, _tgtPos, pulse(u, 0.36, 0.48, 0.78, 0.92), elapsed);
      } else {
        this.vfx.setSkyfall(_tgtPos, atkCol, rainP, elapsed);
      }

      if (effectiveGuard && recoil > 0.05) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, Math.min(1.35, recoil * (powerDiff < 0 ? 1.3 : 1.0)), elapsed);
      }
      if (u >= 0.44 && u < 0.52) {
        this._triggerOnce(`${seqId}_sky1`, () => {
          this.sfx?.play(fxStyle, `${seqId}_sky1`);
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 10.5 * Math.min(1.35, Math.max(0.75, impactMult)), 0.75, false);
          this.vfx.spawnBurst(_vA.set(dx, 1.5, dz), effectiveGuard ? defCol : atkCol, 30, 11, 0.75, 1.18);
        });
        shake = 0.28 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      if (u >= 0.64 && u < 0.72) {
        this._triggerOnce(`${seqId}_sky2`, () => {
          this.vfx.spawnShockwave(_tgtPos, effectiveGuard ? defCol : atkCol, 11.5 * Math.min(1.35, Math.max(0.75, impactMult)), 0.75, false);
          this.vfx.spawnBurst(_vA.set(dx, 1.8, dz), effectiveGuard ? defCol : atkCol, 32, 12, 0.75, 1.2);
        });
        shake = 0.30 * Math.min(1.4, Math.max(0.35, impactMult));
      }
      focusPos.set(dx * 0.45, 4.2, 0);
    } else if (type === 'shield' || type === 'shockwave') {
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
      if (fxStyle === 'plates_shield') {
        this.vfx.setArceusPlates(side, atk.pivot.position, def.pivot.position, swell, elapsed);
      } else if (fxStyle === 'leaf') {
        this.vfx.setLeafOrFeathers(side, atk.pivot.position, def.pivot.position, waveOut * 1.1, elapsed, false);
      }
      if (effectiveGuard && waveOut > 0.06) {
        this.vfx.setShield(1 - side, def.pivot.position, defCol, waveOut * 1.2, elapsed);
      }
      if (u >= 0.38 && u < 0.48) {
        this._triggerOnce(`${seqId}_wave`, () => {
          this.sfx?.play(fxStyle, `${seqId}_wave`);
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

  // 第六阶段：双方真实专属终极绝招对轰！
  // 双方各自施展本命专属视觉（如 阿尔宙斯16块创世石板 × 奥米加兽冰火双螺旋 / 皮卡丘高压闪电 × 喷火龙连珠真火 / 水箭龟双门水炮 × 妙蛙花日光飞叶）
  executeUltimateClash({ u, elapsed, dt, winner = -1, gap = 0, ultL = null, ultR = null, seqId = 'ult' }) {
    const L = this.stage.actors[0];
    const R = this.stage.actors[1];
    if (!L.f || !R.f) return { energy: 0, focus: null, shake: 0 };

    const isDecisive = winner === 0 || winner === 1;
    const chargeW = pulse(u, 0.0, 0.22, 0.28, 0.36);
    const beamOn = pulse(u, 0.26, 0.34, 0.78, 0.86);
    const clashOn = pulse(u, 0.34, 0.40, 0.76, 0.84);
    const burstW = pulse(u, 0.76, 0.82, 0.86, 0.96);
    const retreat = smooth(clamp((u - 0.78) / 0.18));

    const winSign = winner === 0 ? 1 : -1;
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

    const fxL = this._resolveFxStyle(L, ultL || L.f.r.skills?.find((s) => s.type === 'ultimate'));
    const fxR = this._resolveFxStyle(R, ultR || R.f.r.skills?.find((s) => s.type === 'ultimate'));

    if (chargeW > 0.02 || beamOn > 0.02) {
      const cw = Math.max(chargeW, beamOn * 0.9);
      this.vfx.setCharge(0, emitL, L.colorHex, cw * (isDecisive && winner === 0 ? 1.25 : 1.0), elapsed);
      this.vfx.setCharge(1, emitR, R.colorHex, cw * (isDecisive && winner === 1 ? 1.25 : 1.0), elapsed);
      if (fxL === 'plates_judgment') this.vfx.setArceusPlates(0, L.pivot.position, clashPos, cw, elapsed);
      if (fxR === 'plates_judgment') this.vfx.setArceusPlates(1, R.pivot.position, clashPos, cw, elapsed);
    }

    if (beamOn > 0.02) {
      const grow = smooth(clamp((u - 0.26) / 0.10));
      const scaleL = isDecisive ? (winner === 0 ? 1.32 : 0.72) : 1.05;
      const scaleR = isDecisive ? (winner === 1 ? 1.32 : 0.72) : 1.05;
      this._renderSignatureChannel({
        side: 0, actor: L, fxStyle: fxL, startPos: emitL, endPos: clashPos,
        u, beamOn, reach: grow, elapsed, dt, powerScale: scaleL, isUltimate: true,
      });
      this._renderSignatureChannel({
        side: 1, actor: R, fxStyle: fxR, startPos: emitR, endPos: clashPos,
        u, beamOn, reach: grow, elapsed, dt, powerScale: scaleR, isUltimate: true,
      });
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

    if (u >= 0.27 && u < 0.33) {
      this._triggerOnce(`${seqId}_cast`, () => {
        this.sfx?.play(fxL, `${seqId}_cast`);
      });
    }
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
        this.sfx?.play('boom', `${seqId}_boom`);
        this.vfx.spawnShockwave(_vA.set(boomX, 0.14, 0), 0xffffff, 19.5, 1.2, false);
        this.vfx.spawnShockwave(_vA.set(boomX, clashY, 0), boomCol, 14.5, 1.0, true);
        this.vfx.spawnBurst(_vA.set(boomX, clashY, 0), boomCol, 48, 19, 1.05, 1.45, -2);
        this.vfx.spawnBurst(_vA.set(boomX, clashY, 0), isDecisive ? 0xffffff : R.colorHex, 34, 17, 1.0, 1.3, -2);
      });
    }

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
