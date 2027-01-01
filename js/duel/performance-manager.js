// 蓬溪中学 · 决斗观战模式 性能与画质管理器
// 支持手机端低/中/高三档画质、DPR 限制、粒子池预算控制与实时 FPS/内存统计

const STORAGE_QUALITY_KEY = 'pengxi_duel_quality_v1';

export const QUALITY_PRESETS = {
  low: {
    id: 'low',
    label: '省电',
    maxDpr: 1.0,
    particleScale: 0.45,
    enableDome: false,
    enableDynamicLights: false,
    enableAfterimages: false,
    floorTexSize: 1024,
  },
  medium: {
    id: 'medium',
    label: '均衡',
    maxDpr: 1.4,
    particleScale: 0.75,
    enableDome: true,
    enableDynamicLights: true,
    enableAfterimages: true,
    floorTexSize: 1024,
  },
  high: {
    id: 'high',
    label: '极致',
    maxDpr: 2.0,
    particleScale: 1.0,
    enableDome: true,
    enableDynamicLights: true,
    enableAfterimages: true,
    floorTexSize: 2048,
  },
};

export function detectDefaultQuality() {
  try {
    const saved = localStorage.getItem(STORAGE_QUALITY_KEY);
    if (saved && QUALITY_PRESETS[saved]) return saved;
  } catch (_) {}
  const isTouch = matchMedia('(pointer: coarse)').matches || window.innerWidth <= 860;
  const mem = navigator.deviceMemory || 8;
  if (isTouch && mem <= 4) return 'low';
  if (isTouch) return 'medium';
  return 'high';
}

export class DuelPerformanceManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.savedDpr = renderer.getPixelRatio();
    this.qualityId = detectDefaultQuality();
    this.preset = QUALITY_PRESETS[this.qualityId];
    this.frames = 0;
    this.accum = 0;
    this.fps = 60;
    this.fpsHistory = [];
    this.listeners = new Set();
  }

  setQuality(id) {
    if (!QUALITY_PRESETS[id]) return this.preset;
    this.qualityId = id;
    this.preset = QUALITY_PRESETS[id];
    try { localStorage.setItem(STORAGE_QUALITY_KEY, id); } catch (_) {}
    this.applyRendererDpr();
    for (const fn of this.listeners) fn(this.preset);
    return this.preset;
  }

  cycleQuality() {
    const order = ['low', 'medium', 'high'];
    const next = order[(order.indexOf(this.qualityId) + 1) % order.length];
    return this.setQuality(next);
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  applyRendererDpr() {
    const nativeDpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(Math.min(nativeDpr, this.preset.maxDpr));
  }

  enter() {
    this.savedDpr = this.renderer.getPixelRatio();
    this.frames = 0;
    this.accum = 0;
    this.fpsHistory.length = 0;
    this.applyRendererDpr();
  }

  exit() {
    this.renderer.setPixelRatio(this.savedDpr);
  }

  tick(dt) {
    if (dt <= 0) return;
    this.frames++;
    this.accum += dt;
    if (this.accum >= 0.5) {
      this.fps = Math.round(this.frames / this.accum);
      this.fpsHistory.push(this.fps);
      if (this.fpsHistory.length > 60) this.fpsHistory.shift();
      this.frames = 0;
      this.accum = 0;
    }
  }

  getStats() {
    const info = this.renderer.info;
    const avgFps = this.fpsHistory.length
      ? Math.round(this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length)
      : this.fps;
    const heapMB = performance.memory
      ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1))
      : null;
    return {
      quality: this.qualityId,
      qualityLabel: this.preset.label,
      fps: this.fps,
      avgFps,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      heapMB,
    };
  }
}

export function disposeObjectTree(root, keepSharedMaterials = false) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const skeletons = new Set();

  root.traverse((node) => {
    if (!node.isMesh && !node.isLine && !node.isSprite && !node.isPoints) return;
    if (node.geometry) geometries.add(node.geometry);
    if (node.skeleton) skeletons.add(node.skeleton);
    if (!keepSharedMaterials && node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        materials.add(m);
        for (const v of Object.values(m)) {
          if (v && v.isTexture) textures.add(v);
        }
      }
    }
  });

  for (const s of skeletons) {
    if (typeof s.dispose === 'function') s.dispose();
  }
  for (const g of geometries) g.dispose();
  for (const t of textures) t.dispose();
  for (const m of materials) m.dispose();
}
