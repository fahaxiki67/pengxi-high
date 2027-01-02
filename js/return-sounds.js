// 蓬溪中学 · v42 立体空间声景与分材质脚步声引擎（纯 WebAudio 合成、0 外部音频文件依赖）
// 1. StereoPanner 方位与距离衰减混音（6 大蓬中声区：怀昔园三叠飞瀑/鸟鸣、田径与篮球场拍球/哨声、文昌早读与整点电铃、凤凰山林涛山雀、学苑路远车流、雨打树叶）
// 2. 室内外声学切换（进零食有鸣或双层医院室内平滑切换 620Hz 低通隔音包裹感，出室外丝滑恢复）
// 3. 分材质脚步声（石阶/广场硬脆、草坡沙沙、雷雨踩水轻溅）+ 克制交互微音效（快门轻音、切四季风铃）
// 4. 严格服从全站静音锁与切后台自动静音，绝不自动复响

const ZONES = [
  { id: 'waterfall', x: -146, z: -53, radius: 52, filterType: 'bandpass', freq: 780,  Q: 0.7, maxGain: 0.12 },
  { id: 'sports',    x: 24,   z: 96,  radius: 120,filterType: 'lowpass',  freq: 260,  Q: 0.8, maxGain: 0.08 },
  { id: 'teaching',  x: -10,  z: -38, radius: 66, filterType: 'bandpass', freq: 540,  Q: 1.4, maxGain: 0.075 },
  { id: 'mountain',  x: 54,   z: -152,radius: 135,filterType: 'bandpass', freq: 420,  Q: 0.9, maxGain: 0.085 },
  { id: 'road',      x: 178,  z: -42, radius: 72, filterType: 'lowpass',  freq: 175,  Q: 0.7, maxGain: 0.075 },
  { id: 'rain',      x: 0,    z: 0,   radius: 999,filterType: 'highpass', freq: 1100, Q: 0.5, maxGain: 0.12 },
];

export function createCampusSounds(isMutedFn = () => false) {
  let ctx = null;
  let enabled = false;
  let running = false;
  let noiseBuf = null;
  let masterGain = null;
  let indoorFilter = null;
  let eventTimer = null;
  let lastBellSlot = -1;

  const channels = new Map();
  const state = {
    enabled: false,
    running: false,
    muted: false,
    indoor: false,
    lowpassHz: 18000,
    weather: 'sunny',
    surface: 'stone',
    activeZones: [],
    panValues: {},
    bellCount: 0,
    stepCount: 0,
    fxCount: 0,
  };

  function isMutedNow() {
    const m = Boolean(isMutedFn && isMutedFn());
    state.muted = m;
    return m;
  }

  function classifySurface(x, z, weather) {
    if (weather === 'rain') return 'water';
    // 草坪/凤凰山坡/田径场中央草坪/怀昔园草地
    if (z < -112) return 'grass';
    if (x > 66 && x < 134 && z > 36 && z < 140) return 'grass';
    if (x < -104 && x > -154 && z > -76 && z < -34) return 'grass';
    if (x < -160 && z < -130) return 'grass';
    return 'stone';
  }

  function computePan(px, pz, yaw, sx, sz) {
    const dx = sx - px;
    const dz = sz - pz;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.5) return 0;
    // 主角面朝 (sin(yaw), cos(yaw))，右方向为 (-cos(yaw), sin(yaw))
    const rx = -Math.cos(yaw);
    const rz = Math.sin(yaw);
    const rightDot = (dx * rx + dz * rz) / dist;
    return Math.max(-0.85, Math.min(0.85, rightDot * 0.85));
  }

  function stop() {
    clearTimeout(eventTimer);
    eventTimer = null;
    running = false;
    state.running = false;
    state.activeZones = [];
    if (masterGain && ctx) {
      try {
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0, t, 0.04);
      } catch (_) {}
    }
    const oldChannels = [...channels.values()];
    channels.clear();
    const oldMaster = masterGain;
    const oldFilter = indoorFilter;
    masterGain = null;
    indoorFilter = null;
    setTimeout(() => {
      oldChannels.forEach((ch) => {
        try { ch.src.stop(); } catch (_) {}
        try { ch.src.disconnect(); ch.filter.disconnect(); ch.gain.disconnect(); if (ch.panner) ch.panner.disconnect(); } catch (_) {}
      });
      try { if (oldFilter) oldFilter.disconnect(); } catch (_) {}
      try { if (oldMaster) oldMaster.disconnect(); } catch (_) {}
    }, 240);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });

  async function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (_) {}
    }
    if (!noiseBuf && ctx) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const a = noiseBuf.getChannelData(0);
      // 柔和粉噪滤波近似，避免刺耳白噪
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < a.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        a[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.05) * 1.4));
      }
    }
    return ctx;
  }

  function startGraph() {
    if (!ctx || !noiseBuf || running) return;
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    indoorFilter = ctx.createBiquadFilter();
    indoorFilter.type = 'lowpass';
    indoorFilter.frequency.value = state.indoor ? 620 : 18000;
    indoorFilter.Q.value = 0.7;

    indoorFilter.connect(masterGain).connect(ctx.destination);
    masterGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.25);

    for (const z of ZONES) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      src.playbackRate.value = 0.92 + Math.random() * 0.16;

      const filter = ctx.createBiquadFilter();
      filter.type = z.filterType;
      filter.frequency.value = z.freq;
      filter.Q.value = z.Q;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      if (panner) {
        src.connect(filter).connect(gain).connect(panner).connect(indoorFilter);
      } else {
        src.connect(filter).connect(gain).connect(indoorFilter);
      }
      src.start(0, Math.random() * 2.0);
      channels.set(z.id, { zone: z, src, filter, gain, panner, weight: 0 });
    }
    running = true;
    state.running = true;
    scheduleAmbientPulse();
  }

  function connectDest(node, pan = 0) {
    if (!ctx) return;
    const target = indoorFilter || ctx.destination;
    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(p).connect(target);
      return p;
    }
    node.connect(target);
    return null;
  }

  function playBirdChirp(pan = 0, vol = 0.035) {
    if (!ctx || isMutedNow() || document.hidden) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 2400 + Math.random() * 950;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.32, t + 0.06);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    const p = connectDest(g, pan);
    osc.start(t);
    osc.stop(t + 0.18);
    setTimeout(() => { try { osc.disconnect(); g.disconnect(); if (p) p.disconnect(); } catch (_) {} }, 300);
  }

  function playBounceAndWhistle(pan = 0, vol = 0.05) {
    if (!ctx || isMutedNow() || document.hidden) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, t);
    osc.frequency.exponentialRampToValueAtTime(56, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g);
    const p = connectDest(g, pan);
    osc.start(t);
    osc.stop(t + 0.16);
    setTimeout(() => { try { osc.disconnect(); g.disconnect(); if (p) p.disconnect(); } catch (_) {} }, 260);
  }

  function playSchoolBell(pan = 0) {
    if (!ctx || isMutedNow() || document.hidden) return;
    state.bellCount++;
    const t = ctx.currentTime;
    [0, 0.28, 0.56].forEach((off, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 2 ? 988 : 784, t + off);
      g.gain.setValueAtTime(0.0001, t + off);
      g.gain.linearRampToValueAtTime(0.042, t + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.36);
      osc.connect(g);
      const p = connectDest(g, pan);
      osc.start(t + off);
      osc.stop(t + off + 0.38);
      setTimeout(() => { try { osc.disconnect(); g.disconnect(); if (p) p.disconnect(); } catch (_) {} }, 1200);
    });
  }

  function scheduleAmbientPulse() {
    if (!running || !ctx) return;
    const wf = channels.get('waterfall');
    const sp = channels.get('sports');
    const mt = channels.get('mountain');
    if (wf && wf.weight > 0.22 && state.weather !== 'rain') {
      playBirdChirp(state.panValues.waterfall || 0, 0.028 * wf.weight);
    } else if (mt && mt.weight > 0.25 && state.weather !== 'rain') {
      playBirdChirp(state.panValues.mountain || 0, 0.024 * mt.weight);
    }
    if (sp && sp.weight > 0.25 && state.weather !== 'rain' && state.weather !== 'snow') {
      playBounceAndWhistle(state.panValues.sports || 0, 0.048 * sp.weight);
    }
    eventTimer = setTimeout(scheduleAmbientPulse, 1400 + Math.random() * 1900);
  }

  async function setEnabled(on) {
    enabled = Boolean(on);
    state.enabled = enabled;
    if (!enabled) { stop(); return false; }
    await ensureCtx();
    return true;
  }

  async function toggle() {
    return setEnabled(!enabled);
  }

  function playWaterDrop() {
    if (isMutedNow()) return;
    ensureCtx().then((ac) => {
      if (!ac || isMutedNow()) return;
      state.fxCount++;
      const t = ac.currentTime;
      [0, 0.11, 0.22].forEach((off, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        const base = 520 + idx * 140;
        osc.frequency.setValueAtTime(base, t + off);
        osc.frequency.exponentialRampToValueAtTime(base * 1.65, t + off + 0.09);
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.linearRampToValueAtTime(0.075, t + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.13);
        osc.connect(g).connect(ac.destination);
        osc.start(t + off);
        osc.stop(t + off + 0.15);
      });
    }).catch(() => {});
  }

  // 分材质脚步声（stone 硬脆 / grass 沙沙 / water 踩水轻溅）
  function playStep(isSprint = false, surface = null) {
    const surf = surface || state.surface || 'stone';
    state.surface = surf;
    if (!enabled || document.hidden || isMutedNow() || !ctx) return;
    try {
      state.stepCount++;
      const t = ctx.currentTime;
      if (surf === 'stone') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const base = isSprint ? 132 : 108;
        osc.frequency.setValueAtTime(base + Math.random() * 20, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.045);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(isSprint ? 0.032 : 0.022, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        osc.connect(g);
        connectDest(g, 0);
        osc.start(t);
        osc.stop(t + 0.065);
      } else if (noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = surf === 'water' ? 1850 + Math.random() * 350 : 950 + Math.random() * 220;
        flt.Q.value = surf === 'water' ? 1.6 : 1.1;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(surf === 'water' ? 0.045 : 0.026, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (surf === 'water' ? 0.11 : 0.08));
        src.connect(flt).connect(g);
        connectDest(g, 0);
        src.start(t, Math.random() * 1.5, 0.13);
      }
    } catch (_) {}
  }

  // 克制拍照快门轻音（严守静音锁）
  function playShutter() {
    if (isMutedNow() || document.hidden) return;
    ensureCtx().then((ac) => {
      if (!ac || isMutedNow() || !noiseBuf) return;
      state.fxCount++;
      const t = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ac.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 1800;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
      src.connect(flt).connect(g).connect(ac.destination);
      src.start(t, 0.1, 0.06);
    }).catch(() => {});
  }

  // 切四季清透风铃轻音（严守静音锁）
  function playSeasonChime() {
    if (isMutedNow() || document.hidden) return;
    ensureCtx().then((ac) => {
      if (!ac || isMutedNow()) return;
      state.fxCount++;
      const t = ac.currentTime;
      [1046.5, 1318.5, 1568.0].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.055);
        g.gain.setValueAtTime(0.0001, t + i * 0.055);
        g.gain.linearRampToValueAtTime(0.032, t + i * 0.055 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.32);
        osc.connect(g).connect(ac.destination);
        osc.start(t + i * 0.055);
        osc.stop(t + i * 0.055 + 0.35);
      });
    }).catch(() => {});
  }

  function setIndoorMode(inIndoor) {
    const next = Boolean(inIndoor);
    state.indoor = next;
    state.lowpassHz = next ? 620 : 18000;
    if (indoorFilter && ctx) {
      try {
        indoorFilter.frequency.setTargetAtTime(state.lowpassHz, ctx.currentTime, 0.14);
      } catch (_) {}
    }
  }

  function update(x, z, weather = 'sunny', opts = {}) {
    const yaw = opts.yaw ?? 0;
    const isIndoor = Boolean(opts.isIndoor);
    const simMin = opts.simMin ?? 600;
    state.weather = weather;
    state.surface = classifySurface(x, z, weather);
    setIndoorMode(isIndoor);

    const muted = isMutedNow();
    if (!enabled || document.hidden || muted) {
      if (running) stop();
      return;
    }
    if (!ctx || !noiseBuf) return;
    if (!running) startGraph();

    const t = ctx.currentTime;
    const active = [];
    for (const [id, ch] of channels.entries()) {
      const zn = ch.zone;
      let w = 0;
      let pan = 0;
      if (id === 'rain') {
        w = weather === 'rain' ? 1.0 : 0.0;
      } else {
        const d = Math.hypot(x - zn.x, z - zn.z);
        w = Math.max(0, 1 - d / zn.radius);
        w = w * w * (3 - 2 * w);
        if (id === 'waterfall' && weather === 'snow') w *= 0.15;
        if (id === 'sports' && (weather === 'rain' || weather === 'snow')) w *= 0.2;
        if (id === 'teaching') {
          const morningRead = simMin >= 450 && simMin <= 520;
          w *= morningRead ? 1.0 : 0.35;
        }
        pan = computePan(x, z, yaw, zn.x, zn.z);
      }
      ch.weight = w;
      state.panValues[id] = Number(pan.toFixed(2));
      if (w > 0.08) active.push(id);
      try {
        ch.gain.gain.setTargetAtTime(Math.max(0.0001, w * zn.maxGain), t, 0.22);
        if (ch.panner) ch.panner.pan.setTargetAtTime(pan, t, 0.18);
      } catch (_) {}
    }
    state.activeZones = active;

    // 校园整点/课间清脆电铃（每 60 模拟分钟、文昌楼附近且非深夜）
    const bellSlot = Math.floor(simMin / 60);
    if (bellSlot !== lastBellSlot && simMin >= 480 && simMin <= 1320) {
      if (lastBellSlot >= 0) {
        const td = Math.hypot(x + 10, z + 38);
        if (td < 95) playSchoolBell(state.panValues.teaching || 0);
      }
      lastBellSlot = bellSlot;
    }
  }

  return {
    stop,
    toggle,
    setEnabled,
    setIndoorMode,
    update,
    playWaterDrop,
    playStep,
    playShutter,
    playSeasonChime,
    getState: () => ({
      ...state,
      muted: isMutedNow(),
      panValues: { ...state.panValues },
      activeZones: [...state.activeZones],
    }),
    get enabled() { return enabled; },
  };
}
