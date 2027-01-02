// 蓬溪中学 · 决斗观战模式 72 秒七阶段自动战斗编导系统（五级神兽/普通兽分级 + 真实专属绝招演出）
// 规则：
//   - 同级对决（SSS=SSS / SS=SS / S=S / A=A / B=B）→ 势均力敌、平手收场
//   - 跨级对决（高阶位打低阶位）→ 强者破防压制，弱者触发霸体护盾格挡，终极对轰击穿击败弱者！
//   - 点击任意角色技能按钮（含终极绝招）→ 立即单人实景演示该角色的真实专属 3D 绝招攻击！

import * as T from 'three';
import { evaluateMatchup, getPowerTier } from './roster.js?v=42';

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
    this.speed = 1.0;
    this.elapsed = 0;
    this.clock = 0;
    this.roundNum = 1;
    this.manualTrial = null; // { mode: 'skill' | 'clash', side, skill, dur, t }
    this.schedule = [];
    this.totalDuration = 72;
    this.lastPhaseId = '';
    this.matchup = null;
    this.hp = [100, 100];
  }

  refreshMatchup() {
    const L = this.stage.actors[0]?.f?.r;
    const R = this.stage.actors[1]?.f?.r;
    if (!L || !R) {
      this.matchup = null;
      return null;
    }
    this.matchup = evaluateMatchup(L, R);
    return this.matchup;
  }

  buildRoundSchedule() {
    const L = this.stage.actors[0]?.f?.r;
    const R = this.stage.actors[1]?.f?.r;
    if (!L || !R) return;

    const m = this.refreshMatchup();
    const isWin = m && m.outcome === 'win';
    const first = isWin ? m.winner : (this.roundNum === 1 ? 0 : (Math.random() < 0.5 ? 0 : 1));
    const second = 1 - first;
    const zSign = Math.random() < 0.5 ? 1 : -1;

    const rosterBySide = [L, R];
    const sAt = (side, role, prefer, idx) => pickSkill(rosterBySide[side], role, prefer, idx);

    const ultL = pickSkill(L, 'ultimate', 'ultimate', 0);
    const ultR = pickSkill(R, 'ultimate', 'ultimate', 0);

    const gap = m ? m.gap : 0;
    const strongHitDmg = gap >= 2 ? 15 : 12;
    const weakHitDmg = gap >= 2 ? 2 : 6;
    const drawHitDmg = 9;

    const makeSkillSeg = (id, phaseNum, phaseName, dur, side, skill, opts = {}) => {
      const defSide = 1 - side;
      const pDiff = getPowerTier(rosterBySide[side]) - getPowerTier(rosterBySide[defSide]);
      const dmg = pDiff > 0 ? strongHitDmg : (pDiff < 0 ? weakHitDmg : drawHitDmg);
      return {
        id,
        phaseNum,
        phaseName,
        dur,
        kind: 'skill',
        side,
        skill,
        guard: pDiff < 0 ? true : (pDiff > 0 ? false : Boolean(opts.guard)),
        powerDiff: pDiff,
        airborne: Boolean(opts.airborne),
        zOffset: opts.zOffset || 0,
        dmg,
      };
    };

    const seqSides = isWin
      ? [first, second, first, first, second, first, first, second, first]
      : [first, second, first, second, first, second, first, second, first];

    const segs = [
      { id: 'intro', phaseNum: 1, phaseName: '第一阶段 · 跨次元降临', dur: 8.0, kind: 'intro' },
      { id: 'probe', phaseNum: 2, phaseName: '第二阶段 · 气势试探', dur: 7.0, kind: 'probe' },
      makeSkillSeg('melee1', 3, '第三阶段 · 近距离交锋', 4.0, seqSides[0], sAt(seqSides[0], 'melee', null, this.roundNum), { guard: true, zOffset: 0.9 * zSign }),
      makeSkillSeg('melee2', 3, '第三阶段 · 近距离交锋', 4.0, seqSides[1], sAt(seqSides[1], 'melee', null, this.roundNum + 1), { guard: false, zOffset: -1.1 * zSign }),
      makeSkillSeg('melee3', 3, '第三阶段 · 近距离交锋', 4.0, seqSides[2], sAt(seqSides[2], 'melee', 'teleport', this.roundNum + 2), { guard: true, zOffset: 0.6 * zSign }),
      makeSkillSeg('range1', 4, '第四阶段 · 远程专属绝招对攻', 4.8, seqSides[3], sAt(seqSides[3], 'ranged', 'beam', this.roundNum), { guard: true, zOffset: 0 }),
      makeSkillSeg('range2', 4, '第四阶段 · 远程专属绝招对攻', 4.8, seqSides[4], sAt(seqSides[4], 'ranged', 'skyfall', this.roundNum + 1), { guard: true, zOffset: 0 }),
      makeSkillSeg('range3', 4, '第四阶段 · 远程专属绝招对攻', 4.4, seqSides[5], sAt(seqSides[5], 'ranged', 'orb', this.roundNum + 2), { guard: false, zOffset: 0.5 * zSign }),
      makeSkillSeg('air1', 5, '第五阶段 · 苍穹立体交战', 4.2, seqSides[6], sAt(seqSides[6], 'melee', 'combo', this.roundNum), { airborne: true, guard: false, zOffset: 1.2 * zSign }),
      makeSkillSeg('air2', 5, '第五阶段 · 苍穹立体交战', 4.2, seqSides[7], sAt(seqSides[7], 'ranged', 'beam', this.roundNum + 1), { airborne: true, guard: true, zOffset: -1.0 * zSign }),
      makeSkillSeg('air3', 5, '第五阶段 · 苍穹立体交战', 3.6, seqSides[8], sAt(seqSides[8], 'defense', 'shockwave', 0), { airborne: true, guard: false, zOffset: 0 }),
      { id: 'ultimate', phaseNum: 6, phaseName: '第六阶段 · 终极绝招对决', dur: 14.0, kind: 'ultimate', ultL, ultR },
      { id: 'result', phaseNum: 7, phaseName: isWin ? '第七阶段 · 胜负已分' : '第七阶段 · 势均力敌', dur: 5.0, kind: 'result' },
    ];

    let hpL = 100;
    let hpR = 100;
    let tAcc = 0;
    for (const s of segs) {
      s.tStart = tAcc;
      s.tEnd = tAcc + s.dur;
      s.hpStart = [hpL, hpR];
      if (s.kind === 'skill') {
        if (s.side === 0) hpR = Math.max(isWin && m.loser === 1 ? 18 : 34, hpR - s.dmg);
        else hpL = Math.max(isWin && m.loser === 0 ? 18 : 34, hpL - s.dmg);
      } else if (s.kind === 'ultimate') {
        if (isWin) {
          if (m.winner === 0) {
            hpR = 0;
            hpL = Math.max(gap >= 2 ? 90 : 72, hpL - (gap >= 2 ? 2 : 8));
          } else {
            hpL = 0;
            hpR = Math.max(gap >= 2 ? 90 : 72, hpR - (gap >= 2 ? 2 : 8));
          }
        } else {
          hpL = Math.max(22, hpL - 18);
          hpR = Math.max(22, hpR - 18);
        }
      }
      s.hpEnd = [hpL, hpR];
      tAcc += s.dur;
    }

    this.schedule = segs;
    this.totalDuration = tAcc;
    this.hp = [100, 100];
  }

  start() {
    this.buildRoundSchedule();
    this.playing = true;
    this.paused = false;
    this.clock = 0;
    this.hp = [100, 100];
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
    this.hp = [100, 100];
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

  // 点击单方招式（含终极绝招）：真实单独演示该角色专属绝招攻击！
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
      mode: 'skill',
      side,
      skill,
      isUlt,
      dur: isUlt ? 5.6 : 4.6,
      t: 0,
    };
  }

  // 一键演示双方终极绝招对轰
  triggerUltimateClash() {
    if (!this.stage.actors[0]?.f || !this.stage.actors[1]?.f) return;
    if (!this.playing) {
      this.buildRoundSchedule();
      this.playing = true;
    }
    this.paused = false;
    this.vfx.reset();
    this.skillSys.resetTriggerMemory();
    this.manualTrial = {
      mode: 'clash',
      side: 2,
      skill: { name: '终极绝招对轰', type: 'ultimate' },
      isUlt: true,
      dur: 11.5,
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
        hp: [100, 100],
        matchup: null,
      };
    }

    const m = this.matchup || this.refreshMatchup();

    if (!this.playing) {
      this._poseIdleStandoff(L, R, dt, 0.25);
      this.vfx.update(dt);
      this.hp = [100, 100];
      return {
        phaseNum: 0,
        phaseId: 'pick',
        captionSub: m ? `分级战力预判 · ${m.summary}` : '蓬溪中学 · 跨次元巅峰对决',
        captionMain: `${L.f.r.name}  VS  ${R.f.r.name}`,
        progress: 0,
        activeSide: null,
        activeSkillName: null,
        energy: 0.22,
        focus: new T.Vector3(0, 3.0, 0),
        shake: 0,
        slowMoHint: false,
        hp: [100, 100],
        matchup: m,
      };
    }

    // 手动试演模式（单人专属绝招演示 或 双方终极对轰演示）
    if (this.manualTrial) {
      const tr = this.manualTrial;
      tr.t += dt;
      const u = clamp(tr.t / tr.dur);
      const ultL = pickSkill(L.f.r, 'ultimate', 'ultimate', 0);
      const ultR = pickSkill(R.f.r, 'ultimate', 'ultimate', 0);

      let res;
      let captionSub;
      let captionMain;
      let activeSide;
      let activeSkillName;

      if (tr.mode === 'clash') {
        res = this.skillSys.executeUltimateClash({
          u,
          elapsed: this.elapsed,
          dt,
          winner: m?.outcome === 'win' ? m.winner : -1,
          gap: m?.gap || 0,
          ultL,
          ultR,
          seqId: 'trial_clash',
        });
        const hitTag = m?.outcome === 'win' && u > 0.74
          ? ` · ${m.winner === 0 ? L.f.r.name : R.f.r.name}击穿防线！`
          : '';
        captionSub = this.paused ? '已暂停 · 终极绝招对轰' : `终极绝招对轰演示 · ${m?.badge || ''}`;
        captionMain = `${ultL.name}  ×  ${ultR.name}${hitTag}`;
        activeSide = 2;
        activeSkillName = 'ultimate';
      } else {
        const atkR = tr.side === 0 ? L.f.r : R.f.r;
        const defR = tr.side === 0 ? R.f.r : L.f.r;
        const powerDiff = getPowerTier(atkR) - getPowerTier(defR);
        res = this.skillSys.executeSkill({
          side: tr.side,
          skill: tr.skill,
          u,
          elapsed: this.elapsed,
          dt,
          airborne: false,
          defenderGuard: tr.skill.type === 'beam' || tr.skill.type === 'skyfall',
          powerDiff,
          seqId: `trial_${tr.side}_${tr.skill.name}`,
        });
        const trialHitTag = u > 0.45
          ? (powerDiff > 0 ? ' · 跨阶破防命中！' : (powerDiff < 0 ? ' · 被强者护盾格挡！' : ' · 实景绝招爆发！'))
          : '';
        captionSub = this.paused
          ? '已暂停 · 真实绝招演示'
          : `${tr.isUlt ? '终极绝招实景演示' : '招牌技能演示'} · ${tr.skill.desc || m?.badge || ''}`;
        captionMain = `${atkR.name} · ${tr.skill.name}${trialHitTag}`;
        activeSide = tr.side;
        activeSkillName = tr.skill.name;
      }

      this.vfx.update(dt);
      if (tr.t >= tr.dur) {
        this.manualTrial = null;
        this.clock = 8.0;
        this.skillSys.resetTriggerMemory();
      }
      return {
        phaseNum: tr.isUlt ? 6 : 3,
        phaseId: tr.mode === 'clash' ? 'ultimate' : 'trial',
        captionSub,
        captionMain,
        progress: u,
        activeSide,
        activeSkillName,
        energy: res.energy || 0.6,
        focus: res.focus || new T.Vector3(0, 3, 0),
        clashPos: res.clashPos || null,
        shake: res.shake || 0,
        slowMoHint: Boolean(res.slowMoHint),
        hp: [...this.hp],
        matchup: m,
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
    let captionSub = this.paused ? `已暂停 · ${seg.phaseName}` : `第 ${this.roundNum} 轮 · ${seg.phaseName}`;
    let activeSide = null;
    let activeSkillName = null;

    const hpS = seg.hpStart || [100, 100];
    const hpE = seg.hpEnd || hpS;
    const hitAlpha = seg.kind === 'ultimate'
      ? smooth(clamp((u - 0.68) / 0.16))
      : seg.kind === 'skill'
        ? smooth(clamp((u - 0.44) / 0.22))
        : 1;
    this.hp = [
      Math.round(hpS[0] + (hpE[0] - hpS[0]) * hitAlpha),
      Math.round(hpS[1] + (hpE[1] - hpS[1]) * hitAlpha),
    ];

    if (seg.kind === 'intro') {
      res = this._runIntro(L, R, u, dt);
      captionMain = u < 0.5 ? `${L.f.r.name} 降临擂台！` : `${R.f.r.name} 降临擂台！`;
      activeSide = u < 0.5 ? 0 : 1;
    } else if (seg.kind === 'probe') {
      res = this._runProbe(L, R, u, dt);
      captionMain = `${L.f.r.name} 与 ${R.f.r.name} 蓄势对峙`;
      if (m) captionSub = `第 ${this.roundNum} 轮 · ${m.summary}`;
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
        powerDiff: seg.powerDiff || 0,
        seqId: `r${this.roundNum}_${seg.id}`,
      });
      const who = seg.side === 0 ? L.f.r : R.f.r;
      const hitSuffix = u > 0.46
        ? (seg.powerDiff > 0 ? ' · 压制命中！' : (seg.powerDiff < 0 ? ' · 被强者格挡！' : ''))
        : '';
      captionMain = `${who.name} · ${seg.skill.name}${hitSuffix}`;
      activeSide = seg.side;
      activeSkillName = seg.skill.name;
    } else if (seg.kind === 'ultimate') {
      const winnerSide = m?.outcome === 'win' ? m.winner : -1;
      res = this.skillSys.executeUltimateClash({
        u,
        elapsed: this.elapsed,
        dt,
        winner: winnerSide,
        gap: m?.gap || 0,
        ultL: seg.ultL,
        ultR: seg.ultR,
        seqId: `r${this.roundNum}_ult`,
      });
      if (winnerSide >= 0 && u > 0.72) {
        const wName = winnerSide === 0 ? L.f.r.name : R.f.r.name;
        const lName = winnerSide === 0 ? R.f.r.name : L.f.r.name;
        captionMain = `${wName} 绝招击穿防线 · 击败 ${lName}！`;
      } else {
        captionMain = `${seg.ultL.name}  ×  ${seg.ultR.name}`;
      }
      activeSide = 2;
      activeSkillName = 'ultimate';
    } else if (seg.kind === 'result') {
      if (m && m.outcome === 'win') {
        res = this._runVictoryPose(L, R, m.winner, u, dt);
        const wR = m.winner === 0 ? L.f.r : R.f.r;
        const lR = m.loser === 0 ? L.f.r : R.f.r;
        captionSub = `第 ${this.roundNum} 轮 · 胜负已分 · ${m.summary}`;
        captionMain = `🏆 ${wR.name} 胜利！击败 ${lR.name}`;
        activeSide = m.winner;
      } else {
        this._poseIdleStandoff(L, R, dt, 0.35);
        captionSub = `第 ${this.roundNum} 轮 · ${m?.summary || '同级实力相当'}`;
        captionMain = '⚖️ 势均力敌 · 平手收场';
        res = { energy: 0.35 * (1 - u), focus: new T.Vector3(0, 3.2, 0), shake: 0 };
      }
    }

    this.vfx.update(dt);
    return {
      phaseNum: seg.phaseNum,
      phaseId: seg.id,
      captionSub,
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
      hp: [...this.hp],
      matchup: m,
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

  _runVictoryPose(L, R, winnerSide, u, dt) {
    const winA = this.stage.actors[winnerSide];
    const loseA = this.stage.actors[1 - winnerSide];
    const winDir = winnerSide === 0 ? -1 : 1;

    const wx = winDir * 4.2;
    const wy = (winA.f.r.hoverHeight || 0) + 0.35 + Math.sin(this.elapsed * 3.0) * 0.14;
    const lx = -winDir * 12.6;
    const ly = 0.02;

    winA.pivot.position.set(wx, wy, 0);
    winA.pivot.rotation.set(0, winnerSide === 0 ? Math.PI * 0.42 : -Math.PI * 0.42, 0);
    winA.pivot.scale.setScalar(1.04);

    loseA.pivot.position.set(lx, ly, 0.8);
    loseA.pivot.rotation.set(-0.42, winnerSide === 0 ? -Math.PI * 0.5 : Math.PI * 0.5, -winDir * 0.62);
    loseA.pivot.scale.setScalar(0.96);

    winA.f.update(this.elapsed, 'charge', dt);
    loseA.f.update(this.elapsed + 0.8, 'hit', dt);

    const pillarW = Math.sin(Math.PI * clamp(u * 1.15)) * 0.34;
    this.vfx.setPillar(winnerSide, winA.pivot.position, winA.colorHex, pillarW, this.elapsed);
    this.skillSys._syncGroundAuras(L, R, this.elapsed, 0.65 * (1 - u * 0.4));
    loseA.auraRing.material.opacity = 0.08;
    loseA.auraRing.scale.setScalar(1.5);

    return {
      energy: 0.72 * (1 - u * 0.35),
      focus: new T.Vector3(wx * 0.65, 3.2, 0),
      shake: 0,
    };
  }

  _runIntro(L, R, u, dt) {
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
