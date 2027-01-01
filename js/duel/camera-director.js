// 蓬溪中学 · 决斗观战模式 电影级 8 视角镜头导演系统
// 1.自动电影镜头 2.正面全景 3.左方特写 4.右方特写 5.体育场高空俯视 6.环绕擂台 7.自由拖动 8.终极慢动作
// 严格遵守安全边界：不穿擂台台面、不穿角色身体、不撞看台/围墙/建筑

import * as T from 'three';

export const CAMERA_MODES = [
  { id: 'auto',     label: '自动电影' },
  { id: 'wide',     label: '正面全景' },
  { id: 'left',     label: '左方特写' },
  { id: 'right',    label: '右方特写' },
  { id: 'overhead', label: '体育场俯视' },
  { id: 'orbit',    label: '环绕擂台' },
  { id: 'free',     label: '自由拖动' },
  { id: 'slowmo',   label: '终极慢镜' },
];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class DuelCameraDirector {
  constructor(camera, stage, interactionEl) {
    this.camera = camera;
    this.stage = stage;
    this.modeIdx = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.curPos = new T.Vector3(0, 26, 54);
    this.curTarget = new T.Vector3(0, 3.0, 0);
    this.desiredPos = new T.Vector3(0, 10, 34);
    this.desiredTarget = new T.Vector3(0, 3.0, 0);

    // 入场从校园上空平滑俯冲至体育场
    this.flyInT = 0;
    this.flyInDur = 1.45;

    // 自由拖动轨道参数（硬夹持安全范围：俯仰 8°~78°、半径 18~64m，杜绝穿入擂台和建筑）
    this.freeYaw = 0.0;
    this.freePitch = 0.28;
    this.freeDist = 35;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this._bindFreeControls(interactionEl);
  }

  get mode() {
    return CAMERA_MODES[this.modeIdx];
  }

  setModeByIndex(idx) {
    this.modeIdx = ((idx % CAMERA_MODES.length) + CAMERA_MODES.length) % CAMERA_MODES.length;
    return this.mode;
  }

  cycleMode() {
    return this.setModeByIndex(this.modeIdx + 1);
  }

  startFlyIn() {
    this.flyInT = 0;
    this.curPos.set(-18, 42, 68);
    this.curTarget.set(0, 2.5, 0);
  }

  _bindFreeControls(el) {
    if (!el) return;
    this._el = el;

    this._onDown = (e) => {
      if (e.target.closest('button, select, input, .duel-deck, .duel-top, .duel-fab')) return;
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      // 用户主动拖拽画面时自动切到「自由拖动」视角
      if (this.mode.id !== 'free') {
        this.modeIdx = CAMERA_MODES.findIndex((m) => m.id === 'free');
        if (this.onModeAutoChange) this.onModeAutoChange(this.mode);
      }
    };
    this._onMove = (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.freeYaw -= dx * 0.0065;
      this.freePitch = clamp(this.freePitch + dy * 0.0055, 0.14, 1.32);
    };
    this._onUp = () => { this.dragging = false; };
    this._onWheel = (e) => {
      if (e.target.closest('.duel-deck')) return;
      e.preventDefault();
      if (this.mode.id !== 'free') {
        this.modeIdx = CAMERA_MODES.findIndex((m) => m.id === 'free');
        if (this.onModeAutoChange) this.onModeAutoChange(this.mode);
      }
      this.freeDist = clamp(this.freeDist + e.deltaY * 0.025, 19.5, 62);
    };

    el.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    el.addEventListener('wheel', this._onWheel, { passive: false });
  }

  _clampSafeCamera(pos) {
    // 1. 绝不穿透擂台台面（y >= 2.2）
    if (pos.y < 2.2) pos.y = 2.2;
    // 2. 不穿入角色核心交战球（半径至少离中圈中心 12.5m，或在上方 y >= 10m）
    const horiz = Math.hypot(pos.x, pos.z);
    if (horiz < 12.5 && pos.y < 10.5) {
      const k = 12.5 / Math.max(0.01, horiz);
      pos.x *= k;
      pos.z *= k;
    }
    // 3. 看台位于局部 -Z 方向约 z = -54m 处，限制 z >= -36m 防穿入体育场看台
    if (pos.z < -36) pos.z = -36;
    if (pos.z > 68) pos.z = 68;
    if (Math.abs(pos.x) > 54) pos.x = Math.sign(pos.x) * 54;
    return pos;
  }

  update(dt, elapsed, battleState) {
    const modeId = this.mode.id;
    const L = this.stage.actors[0]?.pivot?.position || new T.Vector3(-7.6, 0, 0);
    const R = this.stage.actors[1]?.pivot?.position || new T.Vector3(7.6, 0, 0);
    const focus = battleState.focus || new T.Vector3(0, 3.0, 0);
    const phaseNum = battleState.phaseNum || 0;

    // 计算理想目标机位与注视点
    if (modeId === 'wide') {
      this.desiredPos.set(0, 10.5, 36.5);
      this.desiredTarget.set(0, 3.0, 0);
    } else if (modeId === 'left') {
      this.desiredPos.set(L.x + 7.5, L.y + 4.4, L.z + 13.5);
      this.desiredTarget.set(L.x, L.y + 3.1, L.z);
    } else if (modeId === 'right') {
      this.desiredPos.set(R.x - 7.5, R.y + 4.4, R.z + 13.5);
      this.desiredTarget.set(R.x, R.y + 3.1, R.z);
    } else if (modeId === 'overhead') {
      const sw = Math.sin(elapsed * 0.18) * 6;
      this.desiredPos.set(sw, 44.0, 26.0);
      this.desiredTarget.set(0, 1.5, 0);
    } else if (modeId === 'orbit') {
      const ang = elapsed * 0.36;
      const dist = 33.5;
      this.desiredPos.set(Math.sin(ang) * dist, 12.2 + Math.sin(elapsed * 0.5) * 2.2, Math.cos(ang) * dist);
      this.desiredTarget.set(0, 3.2, 0);
    } else if (modeId === 'free') {
      const r = this.freeDist;
      const cp = Math.cos(this.freePitch);
      this.desiredPos.set(
        Math.sin(this.freeYaw) * r * cp,
        Math.sin(this.freePitch) * r + 2.5,
        Math.cos(this.freeYaw) * r * cp,
      );
      this.desiredTarget.set(0, 3.1, 0);
    } else if (modeId === 'slowmo') {
      const ang = elapsed * 0.48;
      this.desiredPos.set(Math.sin(ang) * 24.5, 7.6 + Math.cos(elapsed * 0.7) * 1.4, Math.cos(ang) * 24.5);
      this.desiredTarget.copy(focus);
    } else {
      // 自动电影镜头：按七阶段智能切换与运镜
      if (phaseNum === 0) {
        // 选角待机：微幅呼吸环视
        const ang = this.reduced ? 0 : Math.sin(elapsed * 0.32) * 0.18;
        this.desiredPos.set(Math.sin(ang) * 35.5, 10.6, Math.cos(ang) * 35.5);
        this.desiredTarget.set(0, 3.0, 0);
      } else if (phaseNum === 1) {
        // 登场特写
        const side = battleState.activeSide === 1 ? R : L;
        const sign = battleState.activeSide === 1 ? -1 : 1;
        this.desiredPos.set(side.x + sign * 8.5, 6.4, 16.5);
        this.desiredTarget.set(side.x, 3.2, side.z);
      } else if (phaseNum === 2) {
        // 试探：缓慢推进半环绕
        const ang = Math.sin(elapsed * 0.45) * 0.36;
        this.desiredPos.set(Math.sin(ang) * 31.0, 9.2, Math.cos(ang) * 31.0);
        this.desiredTarget.set(0, 3.1, 0);
      } else if (phaseNum === 3) {
        // 近战：低角度动感跟随
        const ang = Math.sin(elapsed * 0.6) * 0.32;
        this.desiredPos.set(focus.x * 0.55 + Math.sin(ang) * 23.0, 6.4, Math.cos(ang) * 23.0);
        this.desiredTarget.set(focus.x * 0.7, Math.max(2.6, focus.y), focus.z * 0.5);
      } else if (phaseNum === 4) {
        // 远程对攻：宏大双人全景
        const ang = Math.sin(elapsed * 0.35) * 0.22;
        this.desiredPos.set(Math.sin(ang) * 36.0, 11.4, Math.cos(ang) * 36.0);
        this.desiredTarget.set(0, 3.4, 0);
      } else if (phaseNum === 5) {
        // 空中交战：仰角跟随升空
        const ang = Math.sin(elapsed * 0.5) * 0.42;
        this.desiredPos.set(Math.sin(ang) * 28.5, 13.5, Math.cos(ang) * 28.5);
        this.desiredTarget.set(focus.x * 0.6, Math.max(5.5, focus.y), focus.z * 0.4);
      } else if (phaseNum === 6) {
        // 终极对轰：环绕电影镜头聚焦碰撞核心
        const ang = elapsed * 0.52;
        this.desiredPos.set(Math.sin(ang) * 29.0, 9.6 + Math.sin(elapsed * 0.9) * 1.6, Math.cos(ang) * 29.0);
        this.desiredTarget.copy(focus);
      } else {
        // 第七阶段平局：渐拉远到体育场壮丽全景，清楚展现蓬溪中学周边校园建筑
        this.desiredPos.set(-8, 22.0, 48.0);
        this.desiredTarget.set(0, 3.0, 0);
      }
    }

    this._clampSafeCamera(this.desiredPos);

    // 入场平滑俯冲 + 平时阻尼平滑插值
    if (this.flyInT < this.flyInDur) {
      this.flyInT = Math.min(this.flyInDur, this.flyInT + Math.max(dt, 0.016));
      const u = this.flyInT / this.flyInDur;
      const easeOut = 1 - Math.pow(1 - u, 3);
      this.curPos.lerpVectors(new T.Vector3(-18, 42, 68), this.desiredPos, easeOut);
      this.curTarget.lerp(this.desiredTarget, 0.16);
    } else {
      const alpha = modeId === 'free' ? 0.28 : clamp((dt || 0.016) * 4.2, 0.05, 0.26);
      this.curPos.lerp(this.desiredPos, alpha);
      this.curTarget.lerp(this.desiredTarget, alpha);
    }

    // 柔和防眩晕微震动（严禁剧烈晃动）
    const shake = this.reduced ? 0 : Math.min(0.28, battleState.shake || 0);
    const sx = shake ? Math.sin(elapsed * 37) * shake * 0.35 : 0;
    const sy = shake ? Math.cos(elapsed * 43) * shake * 0.25 : 0;

    this.camera.fov = 2 * Math.atan(Math.max(0.26, 0.39 / Math.max(0.45, this.camera.aspect))) * (180 / Math.PI);
    this.camera.position.set(this.curPos.x + sx, this.curPos.y + sy, this.curPos.z);
    this.camera.lookAt(this.curTarget.x, this.curTarget.y, this.curTarget.z);
    this.camera.updateProjectionMatrix();
  }

  // 终极慢动作模式或自动电影镜头终极碰撞高潮时的时间倍率建议
  getCinematicTimeScale(battleState) {
    if (this.mode.id === 'slowmo') return 0.45;
    if (this.mode.id === 'auto' && battleState.slowMoHint) return 0.65;
    return 1.0;
  }

  dispose() {
    if (this._el) {
      this._el.removeEventListener('pointerdown', this._onDown);
      this._el.removeEventListener('wheel', this._onWheel);
    }
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
  }
}
