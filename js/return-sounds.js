// 蓬溪中学 · 校园柔和环境音与浇水清音（零音频文件依赖，WebAudio 合成，跟随全站静音）
export function createCampusSounds(isMutedFn = () => false) {
  let ctx = null;
  let enabled = false;
  let layer = '';
  let source = null;
  let master = null;
  let timer = null;
  let noise = null;

  function stop() {
    clearTimeout(timer);
    timer = null;
    if (master && ctx) {
      try {
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setTargetAtTime(0, t, 0.04);
        if (source) source.stop(t + 0.22);
        const old = master;
        setTimeout(() => { try { old.disconnect(); } catch (_) {} }, 280);
      } catch (_) {}
    }
    layer = '';
    master = null;
    source = null;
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
    if (!noise && ctx) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  async function setEnabled(on) {
    enabled = Boolean(on);
    if (!enabled) { stop(); return false; }
    await ensureCtx();
    return true;
  }

  async function toggle() {
    return setEnabled(!enabled);
  }

  function playWaterDrop() {
    if (isMutedFn()) return;
    ensureCtx().then((ac) => {
      if (!ac) return;
      const t = ac.currentTime;
      [0, 0.11, 0.22].forEach((off, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        const base = 520 + idx * 140;
        osc.frequency.setValueAtTime(base, t + off);
        osc.frequency.exponentialRampToValueAtTime(base * 1.65, t + off + 0.09);
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.linearRampToValueAtTime(0.08, t + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.13);
        osc.connect(g).connect(ac.destination);
        osc.start(t + off);
        osc.stop(t + off + 0.15);
      });
    }).catch(() => {});
  }

  function playStep(isSprint = false) {
    if (!enabled || document.hidden || isMutedFn() || !ctx) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const base = isSprint ? 118 : 96;
      osc.frequency.setValueAtTime(base + Math.random() * 18, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.055);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(isSprint ? 0.032 : 0.022, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    } catch (_) {}
  }

  function update(x, z, weather) {
    if (!enabled || document.hidden || isMutedFn()) {
      if (master) stop();
      return;
    }
    if (!ctx || !noise) return;
    // 室外篮球场 (-92, 100) / 400m 田径场 (100, 88) / 怀昔园跪象池 (-134, -58)
    const kind = weather === 'rain'
      ? 'rain'
      : (Math.hypot(x + 92, z - 100) < 44 || Math.hypot(x - 100, z - 88) < 62)
        ? 'court'
        : Math.hypot(x + 134, z + 58) < 42
          ? 'water'
          : weather === 'sunny'
            ? 'summer'
            : 'wind';
    if (kind === layer) return;
    stop();
    layer = kind;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.setTargetAtTime(0.14, ctx.currentTime, 0.3);
    source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = { rain: 3400, water: 820, court: 190, summer: 320, wind: 400 }[kind];
    source.connect(filter).connect(master);
    source.start();

    function pulse() {
      if (!master || !source || !ctx) return;
      const t = ctx.currentTime;
      const hit = ctx.createGain();
      const node = kind === 'court' ? ctx.createOscillator() : ctx.createBiquadFilter();
      if (kind === 'court') {
        node.frequency.setValueAtTime(146, t);
        node.frequency.exponentialRampToValueAtTime(58, t + 0.09);
        node.start(t);
        node.stop(t + 0.21);
      } else {
        node.type = 'bandpass';
        node.Q.value = kind === 'summer' ? 22 : 3;
        node.frequency.value = kind === 'summer' ? 4050 : 1250 + Math.random() * 400;
        source.connect(node);
      }
      node.connect(hit).connect(master);
      hit.gain.value = 0;
      if (kind === 'summer') {
        for (let i = 0; i < 24; i++) {
          hit.gain.setTargetAtTime(0.32, t + i * 0.045, 0.006);
          hit.gain.setTargetAtTime(0.01, t + i * 0.045 + 0.021, 0.006);
        }
      } else {
        hit.gain.linearRampToValueAtTime(0.46, t + (kind === 'court' ? 0.009 : 0.38));
        hit.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'court' ? 0.18 : 1.55));
      }
      const srcRef = source;
      setTimeout(() => {
        try {
          if (kind !== 'court' && srcRef) srcRef.disconnect(node);
          node.disconnect();
          hit.disconnect();
        } catch (_) {}
      }, 1900);
      timer = setTimeout(pulse, kind === 'court' ? 620 + Math.random() * 340 : 2300 + Math.random() * 2500);
    }
    if (['court', 'summer', 'water'].includes(kind)) pulse();
  }

  return {
    stop,
    toggle,
    setEnabled,
    update,
    playWaterDrop,
    playStep,
    get enabled() { return enabled; },
  };
}
