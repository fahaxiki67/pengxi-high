// 蓬溪中学 · 决斗观战模式 72 秒七阶段自动战斗编导系统
// 阶段：1.双方登场(8s) -> 2.相互试探(7s) -> 3.近距离交锋(12s) -> 4.远距离攻击(14s) -> 5.空中交战(12s) -> 6.终极绝招对决(14s) -> 7.平局与循环(5s)
// 每轮自动随机重排招式组合、先手方与攻防节奏，永远不分胜负、无限流畅循环

import * as T from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };

function pickSkill(r, role, preferType = null, fallbackIdx = 0) {
  const list = r.skills || [];
  if (preferType) {
    const exact = list.find((s) => s.type === preferType);
    if (exact) return exact;
  }
  const byRole = list.filter((s) => s.role === role);
  if (byRole.length) return byRole[fallbackIdx % byRole.length];
  return list[Math.min(fallbackIdx, Math.max(0, list.length - 1))] || { name: r.moves?.[0] || '绝招', type: 'slash', role };
}

export class DuelBattleController {
  constructor(stage, vfx, skillSys) {
    this.stage = stage;
    this.vfx = vfx;
    this.skillSys = skillSys;

    this.playing = false;
    this.paused = false;
    this.autoLoop = true;
    this.speed = 1.0; // 支持 0.5 / 1 / 2 倍速
    this.elapsed = 0;
    this.clock = 0;
    this.roundNum = 1;
    this.manualTrial = null; // { side, skill, duration, elapsed }
    this.schedule = [];
    this.totalDuration = 72;
    this.lastPhaseId = '';
  }

  // 生成一轮 72 秒的七阶段随机变阵剧本（确保双方戏份均衡、每轮出招和攻防方向都有新鲜感）
  buildRoundSchedule() {
    const L = this.stage.actors[0]?.f?.r;
    const R = this.stage.actors[1]?.f?.r;
    if (!L || !R) return;

    const first = this.roundNum === 1 ? 0 : (Math.random() < 0.5 ? 0 : 1);
    const second = 1 - first;
    const zSign = Math.random() < 0.5 ? 1 : -1;

    const meleeA = pickSkill(first === 0 ? L : R, 'melee', null, this.roundNum);
    const meleeB = pickSkill(second === 0 ? L : R, 'melee', null, this.roundNum + 1);
    const meleeC = pickSkill(first === 0 ? L : R, 'melee', 'teleport', this.roundNum + 2);

    const rangedA = pickSkill(second === 0 ? L : R, 'ranged', 'beam', this.roundNum);
    const rangedB = pickSkill(first === 0 ? L : R, 'ranged', 'skyfall', this.roundNum + 1);
    const rangedC = pickSkill(second === 0 ? L : R, 'ranged', 'orb', this.roundNum + 2);

    const airA = pickSkill(first === 0 ? L : R, 'melee', 'combo', this.roundNum);
    const airB = pickSkill(second === 0 ? L : R, 'ranged', 'beam', this.roundNum + 1);
    const airC = pickSkill(first === 0 ? L : R, 'defense', 'shockwave', 0);

    const ultL = pickSkill(L, 'ultimate', 'ultimate', 0);
    const ultR = pickSkill(R, 'ultimate', 'ultimate', 0);

    this.schedule = [
      // 一、双方登场（0~8s）
      { id: 'intro', phaseNum: 1, phaseName: '第一阶段 · 跨次元降临', dur: 8.0, kind: 'intro' },
      // 二、相互试探（8~15s）
      { id: 'probe', phaseNum: 2, phaseName: '第二阶段 · 气势试探', dur: 7.0, kind: 'probe' },
      // 三、近距离交锋（15~27s）
      { id: 'melee1', phaseNum: 3, phaseName: '第三阶段 · 近距离交锋', dur: 4.0, kind: 'skill', side: first, skill: meleeA, guard: true, zOffset: 0.9 * zSign },
      { id: 'melee2', phaseNum: 3, phaseName: '第三阶段 · 近距离交锋', dur: 4.0, kind: 'skill', side: second, skill: meleeB, guard: false, zOffset: -1.1 * zSign },
      { id: 'melee3', phaseNum: 3, phaseName: '第三阶段 · 近距离交锋', dur: 4.0, kind: 'skill', side: first, skill: meleeC, guard: true, zOffset: 0.6 * zSign },
      // 四、远距离攻击（27~41s）
      { id: 'range1', phaseNum: 4, phaseName: '第四阶段 · 远程高能对攻', dur: 4.8, kind: 'skill', side: second, skill: rangedA, guard: true, zOffset: 0 },
      { id: 'range2', phaseNum: 4, phaseName: '第四阶段 · 远程高能对攻', dur: 4.8, kind: 'skill', side: first, skill: rangedB, guard: true, zOffset: 0 },
      { id: 'range3', phaseNum: 4, phaseName: '第四阶段 · 远程高能对攻', dur: 4.4, kind: 'skill', side: second, skill: rangedC, guard: false, zOffset: 0.5 * zSign },
      // 五、空中交战（41~53s）
      { id: 'air1', phaseNum: 5, phaseName: '第五阶段 · 苍穹立体交战', dur: 4.2, kind: 'skill', side: first, skill: airA, airborne: true, guard: false, zOffset: 1.2 * zSign },
      { id: 'air2', phaseNum: 5, phaseName: '第五阶段 · 苍穹立体交战', dur: 4.2, kind: 'skill', side: second, skill: airB, airborne: true, guard: true, zOffset: -1.0 * zSign },
      { id: 'air3', phaseNum: 5, phaseName: '第五阶段 · 苍穹立体交战', dur: 3.6, kind: 'skill', side: first, skill: airC, airborne: true, guard: false, zOffset: 0 },
      // 六、终极绝招对决（53~67s）
      { id: 'ultimate', phaseNum: 6, phaseName: '第六阶段 · 终极绝招对决', dur: 14.0, kind: 'ultimate', ultL, ultR },
      // 七、平局与循环（67~72s）
      { id: 'draw', phaseNum: 7, phaseName: '第七阶段 · 势均力敌', dur: 5.0, kind: 'draw' },
    ];
    this.totalDuration = this.schedule.reduce((sum, s) => sum + s.dur, 0);
  }

  start() {
    this.buildRoundSchedule();
    this.playing = true;
    this.paused = false;
    this.clock = 0;
    this.manualTrial = null;
    this.vfx.reset();
    this.skillSys.resetTriggerMemory();
  }

  restart() {
    this.roundNum = 1;
    this.start();
  }

  stopToPreview() {
    this.playing = false;
    this.paused = false;
    this.clock = 0;
    this.manualTrial = null;
    this.vfx.reset();
    this.skillSys.resetTriggerMemory();
  }

  togglePause() {
    if (!this.playing) return false;
    this.paused = !this.paused;
    return this.paused;
  }

  setSpeed(mult) {
    this.speed = mult;
  }

  triggerSkillTrial(side, skill) {
    if (!this.stage.actors[0]?.f || !this.stage.actors[1]?.f) return;
    if (!this.playing) {
      this.buildRoundSchedule();
      this.playing = true;
    }
    this.paused = false;
    this.vfx.reset();
    this.skillSys.resetTriggerMemory();
    const isUlt = skill.type === 'ultimate' || skill.role === 'ultimate';
    this.manualTrial = {
      side,
      skill,
      isUlt,
      dur: isUlt ? 11.0 : 4.6,
      t: 0,
    };
  }

  step(rawDt) {
    const dt = this.paused ? 0 : rawDt * this.speed;
    this.elapsed += dt;
    this.vfx.hideTransient();
    if (this.stage.floorPulseRing) this.stage.floorPulseRing.visible = false;

    const L = this.stage.actors[0];
    const R = this.stage.actors[1];
    if (!L.f || !R.f) {
      this.vfx.update(dt);
      return {
        phaseNum: 0,
        phaseId: 'loading',
        captionSub: '蓬溪中学 · 体育场决斗擂台',
        captionMain: '正在载入跨次元参战阵容…',
        progress: 0,
        activeSide: null,
        activeSkillName: null,
        energy: 0,
        focus: new T.Vector3(0, 3, 0),
        shake: 0,
        slowMoHint: false,
      };
    }

    // 选角待机预览状态
    if (!this.playing) {
      this._poseIdleStandoff(L, R, dt, 0.25);
      this.vfx.update(dt);
      return {
        phaseNum: 0,
        phaseId: 'pick',
        captionSub: '蓬溪中学 · 跨次元巅峰对决',
        captionMain: `${L.f.r.name}  VS  ${R.f.r.name}`,
        progress: 0,
        activeSide: null,
        activeSkillName: null,
        energy: 0.22,
        focus: new T.Vector3(0, 3.0, 0),
        shake: 0,
        slowMoHint: false,
      };
    }

    // 单招单独试演模式
    if (this.manualTrial) {
      const tr = this.manualTrial;
      tr.t += dt;
      const u = clamp(tr.t / tr.dur);
      let res;
      if (tr.isUlt) {
        res = this.skillSys.executeUltimateClash({ u, elapsed: this.elapsed, dt, seqId: 'trial_ult' });
      } else {
        res = this.skillSys.executeSkill({
          side: tr.side,
          skill: tr.skill,
          u,
          elapsed: this.elapsed,
          dt,
          airborne: false,
          defenderGuard: tr.skill.type === 'beam' || tr.skill.type === 'skyfall',
          seqId: `trial_${tr.side}_${tr.skill.name}`,
        });
      }
      this.vfx.update(dt);
      const who = this.stage.actors[tr.side].f.r;
      if (tr.t >= tr.dur) {
        this.manualTrial = null;
        this.clock = 8.0; // 试演完直接无缝接续到试探/交锋节奏
        this.skillSys.resetTriggerMemory();
      }
      return {
        phaseNum: tr.isUlt ? 6 : 3,
        phaseId: tr.isUlt ? 'ultimate' : 'trial',
        captionSub: this.paused ? '已暂停 · 招式试演' : '招式单独试演',
        captionMain: tr.isUlt
          ? `${L.f.r.moves[2]}  ×  ${R.f.r.moves[2]}`
          : `${who.name} · ${tr.skill.name}`,
        progress: u,
        activeSide: tr.isUlt ? 2 : tr.side,
        activeSkillName: tr.skill.name,
        energy: res.energy || 0.5,
        focus: res.focus || new T.Vector3(0, 3, 0),
        clashPos: res.clashPos || null,
        shake: res.shake || 0,
        slowMoHint: Boolean(res.slowMoHint),
      };
    }

    // 正常七阶段自动战斗时间轴
    this.clock += dt;
    if (this.clock >= this.totalDuration) {
      if (this.autoLoop) {
        this.roundNum++;
        this.clock = 0;
        this.buildRoundSchedule();
        this.skillSys.resetTriggerMemory();
      } else {
        this.clock = this.totalDuration - 0.01;
        this.paused = true;
      }
    }

    let acc = 0;
    let seg = this.schedule[this.schedule.length - 1];
    let localT = 0;
    for (const s of this.schedule) {
      if (this.clock < acc + s.dur) {
        seg = s;
        localT = this.clock - acc;
        break;
      }
      acc += s.dur;
    }
    const u = clamp(localT / Math.max(0.01, seg.dur));
    let res = { energy: 0.2, focus: new T.Vector3(0, 3, 0), shake: 0, clashPos: null, slowMoHint: false };
    let captionMain = `${L.f.r.name}  VS  ${R.f.r.name}`;
    let activeSide = null;
    let activeSkillName = null;

    if (seg.kind === 'intro') {
      res = this._runIntro(L, R, u, dt);
      captionMain = u < 0.5 ? `${L.f.r.name} 降临擂台！` : `${R.f.r.name} 降临擂台！`;
      activeSide = u < 0.5 ? 0 : 1;
    } else if (seg.kind === 'probe') {
      res = this._runProbe(L, R, u, dt);
      captionMain = `${L.f.r.name} 与 ${R.f.r.name} 蓄势对峙`;
    } else if (seg.kind === 'skill') {
      res = this.skillSys.executeSkill({
        side: seg.side,
        skill: seg.skill,
        u,
        elapsed: this.elapsed,
        dt,
        airborne: Boolean(seg.airborne),
        zOffset: seg.zOffset || 0,
        defenderGuard: Boolean(seg.guard),
        seqId: `r${this.roundNum}_${seg.id}`,
      });
      const who = seg.side === 0 ? L.f.r : R.f.r;
      captionMain = `${who.name} · ${seg.skill.name}`;
      activeSide = seg.side;
      activeSkillName = seg.skill.name;
    } else if (seg.kind === 'ultimate') {
      res = this.skillSys.executeUltimateClash({ u, elapsed: this.elapsed, dt, seqId: `r${this.roundNum}_ult` });
      captionMain = `${seg.ultL.name}  ×  ${seg.ultR.name}`;
      activeSide = 2;
      activeSkillName = 'ultimate';
    } else if (seg.kind === 'draw') {
      this._poseIdleStandoff(L, R, dt, 0.35);
      captionMain = '势均力敌 · 不分胜负';
      res = { energy: 0.35 * (1 - u), focus: new T.Vector3(0, 3.2, 0), shake: 0 };
    }

    this.vfx.update(dt);
    return {
      phaseNum: seg.phaseNum,
      phaseId: seg.id,
      captionSub: this.paused ? `已暂停 · ${seg.phaseName}` : `第 ${this.roundNum} 轮 · ${seg.phaseName}`,
      captionMain,
      progress: clamp(this.clock / Math.max(1, this.totalDuration)),
      clockSec: this.clock,
      totalSec: this.totalDuration,
      activeSide,
      activeSkillName,
      energy: res.energy || 0,
      focus: res.focus || new T.Vector3(0, 3, 0),
      clashPos: res.clashPos || null,
      shake: res.shake || 0,
      slowMoHint: Boolean(res.slowMoHint),
    };
  }

  _poseIdleStandoff(L, R, dt, energy = 0.25) {
    const hoverL = (L.f.r.hoverHeight || 0) + Math.sin(this.elapsed * 2.2) * 0.14;
    const hoverR = (R.f.r.hoverHeight || 0) + Math.cos(this.elapsed * 2.0) * 0.12;
    L.pivot.position.set(-7.6, hoverL, 0);
    R.pivot.position.set(7.6, hoverR, 0);
    L.pivot.rotation.set(0, Math.PI * 0.5, 0);
    R.pivot.rotation.set(0, -Math.PI * 0.5, 0);
    L.pivot.scale.setScalar(1);
    R.pivot.scale.setScalar(1);
    L.f.update(this.elapsed, 'idle', dt);
    R.f.update(this.elapsed + 1.2, 'idle', dt);
    this.skillSys._syncGroundAuras(L, R, this.elapsed, energy);
  }

  _runIntro(L, R, u, dt) {
    // 左方 0~0.55 光柱降临，右方 0.35~0.92 光柱降临
    const lIn = smooth(clamp((u - 0.06) / 0.42));
    const rIn = smooth(clamp((u - 0.36) / 0.42));
    const lPillar = Math.sin(Math.PI * clamp(u / 0.58));
    const rPillar = Math.sin(Math.PI * clamp((u - 0.30) / 0.58));

    const ly = (L.f.r.hoverHeight || 0) + (1 - lIn) * 9.5;
    const ry = (R.f.r.hoverHeight || 0) + (1 - rIn) * 9.5;
    L.pivot.position.set(-7.8, ly, 0);
    R.pivot.position.set(7.8, ry, 0);
    L.pivot.rotation.set(0, Math.PI * 0.5, 0);
    R.pivot.rotation.set(0, -Math.PI * 0.5, 0);
    L.pivot.scale.setScalar(Math.max(0.05, lIn));
    R.pivot.scale.setScalar(Math.max(0.05, rIn));

    this.vfx.setPillar(0, L.pivot.position, L.colorHex, lPillar, this.elapsed);
    this.vfx.setPillar(1, R.pivot.position, R.colorHex, rPillar, this.elapsed);

    if (u >= 0.44 && u < 0.50) {
      this.skillSys._triggerOnce(`r${this.roundNum}_introL`, () => {
        this.vfx.spawnShockwave(new T.Vector3(-7.8, 0.1, 0), L.colorHex, 7.2, 0.75, false);
        this.vfx.spawnBurst(new T.Vector3(-7.8, 1.4, 0), L.colorHex, 24, 9, 0.7, 1.0);
      });
    }
    if (u >= 0.74 && u < 0.80) {
      this.skillSys._triggerOnce(`r${this.roundNum}_introR`, () => {
        this.vfx.spawnShockwave(new T.Vector3(7.8, 0.1, 0), R.colorHex, 7.2, 0.75, false);
        this.vfx.spawnBurst(new T.Vector3(7.8, 1.4, 0), R.colorHex, 24, 9, 0.7, 1.0);
      });
    }

    L.f.update(this.elapsed, lIn > 0.8 ? 'charge' : 'idle', dt);
    R.f.update(this.elapsed + 1.2, rIn > 0.8 ? 'charge' : 'idle', dt);
    this.skillSys._syncGroundAuras(L, R, this.elapsed, Math.max(lPillar, rPillar));
    return {
      energy: Math.max(lPillar, rPillar) * 0.85,
      focus: new T.Vector3(u < 0.48 ? -7.2 : 7.2, 3.2, 0),
      shake: 0,
    };
  }

  _runProbe(L, R, u, dt) {
    // 相互绕步微移、蓄力气场升腾
    const sway = Math.sin(u * Math.PI * 2);
    const charge = smooth(clamp((u - 0.35) / 0.45));
    const lx = -7.6 + Math.sin(u * Math.PI) * 1.1;
    const rx = 7.6 - Math.sin(u * Math.PI) * 1.1;
    const lz = sway * 1.8;
    const rz = -sway * 1.8;

    L.pivot.position.set(lx, (L.f.r.hoverHeight || 0) + Math.sin(this.elapsed * 2.8) * 0.16, lz);
    R.pivot.position.set(rx, (R.f.r.hoverHeight || 0) + Math.cos(this.elapsed * 2.6) * 0.14, rz);
    L.pivot.scale.setScalar(1);
    R.pivot.scale.setScalar(1);
    this.skillSys._faceOpponent(L, rx, rz, -0.06 * charge);
    this.skillSys._faceOpponent(R, lx, lz, -0.06 * charge);

    if (charge > 0.1) {
      const eL = this.skillSys._getEmitter(L, 'ranged', 1.3, 0.55, new T.Vector3());
      const eR = this.skillSys._getEmitter(R, 'ranged', 1.3, 0.55, new T.Vector3());
      this.vfx.setCharge(0, eL, L.colorHex, charge * 0.68, this.elapsed);
      this.vfx.setCharge(1, eR, R.colorHex, charge * 0.68, this.elapsed);
    }

    L.f.update(this.elapsed, charge > 0.4 ? 'charge' : 'move', dt);
    R.f.update(this.elapsed + 1.1, charge > 0.4 ? 'charge' : 'move', dt);
    this.skillSys._syncGroundAuras(L, R, this.elapsed, 0.3 + charge * 0.5);
    return { energy: 0.3 + charge * 0.55, focus: new T.Vector3(0, 3.0, 0), shake: 0 };
  }
}
