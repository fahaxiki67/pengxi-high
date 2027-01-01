// 蓬溪中学 · 决斗观战模式 骨骼与程序动画控制器
// 1) 对自带骨骼动画的 GLB 使用 AnimationMixer + 智能去根位移锁定（避免角色跑出擂台或穿地）
// 2) 对无动画轨道但有完整骨骼的模型（如阿尔宙斯）提供实时骨骼级程序动画（呼吸/腾跃/昂首蓄力/冲击/受击）
// 3) 兼容原有 12 只校园雕塑模型的内置 update()

import * as T from 'three';

const STATE_FALLBACKS = {
  idle: ['idle', 'bn01', 'wait', 'stand'],
  move: ['move', 'br01', 'run', 'walk', 'idle'],
  charge: ['charge', 'bv01', 'win', 'special02', 'special', 'idle'],
  melee: ['melee', 'attack01', 'ba01', 'attack', 'special01', 'idle'],
  combo: ['combo', 'attack02', 'ba02', 'attack01', 'ba01', 'attack', 'idle'],
  ranged: ['ranged', 'special02', 'bs02', 'special01', 'bs01', 'attack02', 'attack', 'idle'],
  special: ['special', 'special01', 'bs01', 'special02', 'bs02', 'attack', 'idle'],
  guard: ['guard', 'bg01', 'defend', 'block', 'idle'],
  hit: ['hit', 'damage', 'bd01', 'bd02', 'idle'],
};

function stripRootMotionClip(clip) {
  const cloned = clip.clone();
  for (const track of cloned.tracks) {
    if (!track.name.endsWith('.position')) continue;
    if (!/(^|\.)(J_center|J_root|root|hip|hips|pelvis|center|armature)/i.test(track.name)) continue;
    const vals = track.values;
    if (vals.length < 3) continue;
    const x0 = vals[0];
    const z0 = vals[2];
    for (let i = 0; i < vals.length; i += 3) {
      vals[i] = x0;
      vals[i + 2] = z0;
    }
  }
  return cloned;
}

function captureRestRotations(root, names) {
  const map = new Map();
  for (const name of names) {
    const bone = root.getObjectByName(name);
    if (bone) {
      map.set(name, {
        node: bone,
        rx: bone.rotation.x,
        ry: bone.rotation.y,
        rz: bone.rotation.z,
        py: bone.position.y,
      });
    }
  }
  return map;
}

export class DuelAnimationController {
  constructor(root, gltfAnimations = [], config = {}, legacyUpdater = null) {
    this.root = root;
    this.config = config;
    this.legacyUpdater = legacyUpdater;
    this.mixer = null;
    this.actions = new Map();
    this.currentAction = null;
    this.currentState = 'idle';
    this.rigBones = null;

    if (gltfAnimations && gltfAnimations.length > 0) {
      this.mixer = new T.AnimationMixer(root);
      const processed = gltfAnimations.map((clip) => {
        const cleaned = config.stripRootMotion !== false ? stripRootMotionClip(clip) : clip;
        return { name: clip.name.toLowerCase(), action: this.mixer.clipAction(cleaned) };
      });

      const explicitMap = config.animations || {};
      for (const state of Object.keys(STATE_FALLBACKS)) {
        const wanted = explicitMap[state];
        let matched = null;
        if (wanted) {
          const key = String(wanted).toLowerCase();
          matched = processed.find((p) => p.name === key) || processed.find((p) => p.name.includes(key));
        }
        if (!matched) {
          for (const alias of STATE_FALLBACKS[state]) {
            matched = processed.find((p) => p.name === alias || p.name.endsWith('_' + alias) || p.name.includes(alias));
            if (matched) break;
          }
        }
        if (matched) this.actions.set(state, matched.action);
      }

      if (!this.actions.has('idle') && processed.length) {
        this.actions.set('idle', processed[0].action);
      }
      const first = this.actions.get('idle');
      if (first) {
        first.reset().play();
        this.currentAction = first;
      }
    } else if (config.proceduralRig === 'arceus') {
      this.rigBones = captureRestRotations(root, [
        'Hip', 'Hip2', 'Bust', 'Head',
        'Shellneck1', 'Shellneck2', 'Shellneck3', 'Shellneck4',
        'Feelerhead1', 'Feelerhead2', 'Feelerhead3', 'FeelerC',
        'ArmL', 'ArmR', 'LegL', 'LegR', 'Tail1', 'Tail2', 'Tail3',
      ]);
    }
  }

  hasClip(state) {
    return this.actions.has(state);
  }

  setState(state, fadeSec = 0.16) {
    if (state === this.currentState) return;
    this.currentState = state;
    if (!this.mixer) return;
    const next = this.actions.get(state) || this.actions.get('idle');
    if (next && next !== this.currentAction) {
      if (this.currentAction) this.currentAction.fadeOut(fadeSec);
      next.reset().fadeIn(fadeSec).play();
      this.currentAction = next;
    }
  }

  update(elapsed, state, dt) {
    this.setState(state || 'idle');
    if (this.mixer) {
      this.mixer.update(dt);
    } else if (this.rigBones) {
      this._updateArceusBones(elapsed, state || 'idle');
    } else if (this.legacyUpdater) {
      const legacyState = state === 'melee' || state === 'combo' || state === 'ranged' || state === 'special'
        ? 'attack'
        : (state === 'guard' ? 'charge' : state);
      this.legacyUpdater(elapsed, legacyState, dt);
    }
  }

  _updateArceusBones(t, state) {
    const b = this.rigBones;
    const setRot = (name, dx = 0, dy = 0, dz = 0) => {
      const item = b.get(name);
      if (!item) return;
      item.node.rotation.set(item.rx + dx, item.ry + dy, item.rz + dz);
    };

    const breath = Math.sin(t * 2.6);
    const gallop = Math.sin(t * 7.8);
    let headPitch = breath * 0.06;
    let bustPitch = breath * 0.04;
    let legSwing = breath * 0.08;
    let feelerWave = Math.sin(t * 3.4) * 0.12;

    if (state === 'charge' || state === 'special') {
      headPitch = -0.26 + Math.sin(t * 10) * 0.05;
      bustPitch = -0.18;
      legSwing = -0.28 + Math.sin(t * 6) * 0.12;
      feelerWave = Math.sin(t * 9) * 0.24;
    } else if (state === 'melee' || state === 'combo' || state === 'move') {
      headPitch = 0.22 + gallop * 0.08;
      bustPitch = 0.16;
      legSwing = gallop * 0.36;
      feelerWave = Math.sin(t * 11) * 0.2;
    } else if (state === 'ranged') {
      headPitch = -0.14 + Math.sin(t * 8) * 0.04;
      bustPitch = -0.1;
      legSwing = -0.16;
    } else if (state === 'hit') {
      headPitch = -0.32;
      bustPitch = -0.24;
      legSwing = 0.22;
    } else if (state === 'guard') {
      headPitch = 0.12;
      bustPitch = -0.06;
      legSwing = -0.12;
    }

    setRot('Bust', bustPitch, 0, 0);
    setRot('Head', headPitch, Math.sin(t * 1.4) * 0.06, 0);
    setRot('Shellneck1', headPitch * 0.25, 0, 0);
    setRot('Shellneck2', headPitch * 0.25, 0, 0);
    setRot('ArmL', legSwing, 0, 0.06 * breath);
    setRot('ArmR', -legSwing * 0.85, 0, -0.06 * breath);
    setRot('LegL', -legSwing * 0.75, 0, 0);
    setRot('LegR', legSwing * 0.75, 0, 0);
    setRot('Tail1', 0.12 + feelerWave * 0.6, Math.sin(t * 2.2) * 0.16, 0);
    setRot('Tail2', feelerWave * 0.8, Math.sin(t * 2.6) * 0.18, 0);
    setRot('Feelerhead1', feelerWave * 0.4, 0, 0);
    setRot('Feelerhead2', feelerWave * 0.55, 0, 0);
  }

  dispose() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.root);
    }
    this.actions.clear();
  }
}
