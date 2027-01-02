// 蓬溪中学 · 体育场跨次元决斗擂台（科技金属圆形台面、双阵营发光区、动态能量环、防护罩与动态光效）
// 严格以足球场中圈为局部原点 (0, 0, 0)，底面严实贴合草坪，无悬空无穿模

import * as T from 'three';
import { disposeObjectTree } from './performance-manager.js?v=43';

const TAU = Math.PI * 2;

function createCanvasTexture(size, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 1000, size / 1000);
  drawFn(ctx);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function drawDeckTexture(g) {
  // 1. 深蓝灰金属科技基底
  const bg = g.createRadialGradient(0, 0, 24, 0, 0, 505);
  bg.addColorStop(0, '#2a3e5e');
  bg.addColorStop(0.55, '#192942');
  bg.addColorStop(0.88, '#0e1a2e');
  bg.addColorStop(1, '#07101f');
  g.fillStyle = bg;
  g.fillRect(-500, -500, 1000, 1000);

  // 2. 精密科技六边形与径向网格
  g.strokeStyle = 'rgba(130, 195, 255, 0.12)';
  g.lineWidth = 1.2;
  for (let r = 90; r <= 430; r += 68) {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  for (let i = 0; i < 48; i++) {
    g.save();
    g.rotate((i * TAU) / 48);
    g.fillStyle = i % 4 === 0 ? 'rgba(160, 224, 255, 0.28)' : 'rgba(115, 175, 230, 0.12)';
    g.fillRect(72, -0.7, 396, i % 4 === 0 ? 1.8 : 1.0);
    g.fillStyle = i % 2 === 0 ? '#d8f6ff' : '#7ac8ff';
    g.fillRect(442, -1.2, i % 4 === 0 ? 22 : 10, 2.4);
    g.restore();
  }

  const arc = (x, r, w, color, a0 = 0, len = TAU) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, 0, r, a0, a0 + len);
    g.stroke();
  };

  // 3. 外圈分段能量灯带（左金蓝 / 右青橙对称科技分段）
  for (let j = 0; j < 16; j++) {
    const isRight = j < 4 || j >= 12;
    const col = isRight ? '#4be2ff' : '#ffd86b';
    arc(0, 474, 10, col, (j * TAU) / 16 + 0.018, TAU / 16 - 0.036);
    arc(0, 434, 2.5, 'rgba(182, 220, 255, 0.55)', (j * TAU) / 16 + 0.05, TAU / 16 - 0.1);
  }

  // 4. 左右双阵营发光能量区（左侧创世金光 / 右侧圣骑苍蓝）
  for (const [sign, col, inner] of [[-1, '#ffd45e', '#fff4c8'], [1, '#4ce2ff', '#d4f8ff']]) {
    const cx = sign * 215;
    const halo = g.createRadialGradient(cx, 0, 8, cx, 0, 178);
    halo.addColorStop(0, col + '66');
    halo.addColorStop(0.55, col + '22');
    halo.addColorStop(1, col + '00');
    g.fillStyle = halo;
    g.fillRect(cx - 180, -180, 360, 360);

    arc(cx, 148, 2.6, col);
    arc(cx, 120, 1.5, inner + 'aa');
    arc(cx, 78, 1.4, col + 'aa');
    for (let i = 0; i < 6; i++) {
      arc(cx, 134, 7, col, (i * TAU) / 6 + 0.09, 0.84);
    }
  }

  // 5. 中央赛道分隔能源线
  g.strokeStyle = 'rgba(255, 224, 148, 0.38)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -420);
  g.lineTo(0, -68);
  g.moveTo(0, 68);
  g.lineTo(0, 420);
  g.stroke();

  // 6. 中央发光 VS 徽章
  const vsHalo = g.createRadialGradient(0, 0, 5, 0, 0, 74);
  vsHalo.addColorStop(0, 'rgba(255, 232, 162, 0.55)');
  vsHalo.addColorStop(0.65, 'rgba(98, 210, 255, 0.22)');
  vsHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = vsHalo;
  g.fillRect(-75, -75, 150, 150);

  arc(0, 56, 3.6, '#ffd275');
  arc(0, 64, 1.4, '#e6f8ff');
  g.fillStyle = '#fff5d1';
  g.textAlign = 'center';
  g.font = 'italic 900 42px "PingFang SC", sans-serif';
  g.shadowColor = '#ffbe44';
  g.shadowBlur = 14;
  g.fillText('VS', 0, 15);
  g.shadowBlur = 0;

  // 7. 保留「蓬溪中学」中文字样与校史铭文
  g.fillStyle = '#fff0c4';
  g.font = 'bold 34px "PingFang SC", "Songti SC", serif';
  g.shadowColor = 'rgba(90, 200, 255, 0.55)';
  g.shadowBlur = 8;
  g.fillText('蓬  溪  中  学', 0, 316);
  g.shadowBlur = 0;
  g.fillStyle = '#b9e7ff';
  g.font = 'bold 13px sans-serif';
  g.fillText('PENGXI HIGH SCHOOL  •  CROSS-DIMENSION ARENA  •  1924', 0, 344);
}

function drawRuneRingTexture(g) {
  g.strokeStyle = '#9be8ff';
  g.lineWidth = 4;
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    g.beginPath();
    g.arc(0, 0, 445, a + 0.04, a + TAU / 24 - 0.06);
    g.stroke();
  }
  g.strokeStyle = '#ffe08a';
  g.lineWidth = 2.4;
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    g.beginPath();
    g.arc(0, 0, 372, a + 0.08, a + TAU / 12 - 0.12);
    g.stroke();
  }
}

export function createGlowTexture(size = 128) {
  return createCanvasTexture(size, (g) => {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 500);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(-500, -500, 1000, 1000);
  });
}

export class DuelArenaStage {
  constructor(perfManager) {
    this.perf = perfManager;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(36, 1, 0.25, 900);
    this.glowTexture = createGlowTexture(128);

    // 专属舞台高对比光照 + 动态战斗点光
    this.hemiLight = new T.HemisphereLight(0xf6f9ff, 0x5c7eb8, 1.58);
    this.scene.add(this.hemiLight);

    this.keyLight = new T.DirectionalLight(0xfff1d6, 2.25);
    this.keyLight.position.set(-6, 16, 11);
    this.scene.add(this.keyLight);

    this.rimLight = new T.DirectionalLight(0x6bd6ff, 2.45);
    this.rimLight.position.set(4, 10, -14);
    this.scene.add(this.rimLight);

    this.leftLight = new T.PointLight(0xffd25a, 1.2, 26, 1.4);
    this.leftLight.position.set(-7, 4.5, 1.5);
    this.scene.add(this.leftLight);

    this.rightLight = new T.PointLight(0x45d8ff, 1.2, 26, 1.4);
    this.rightLight.position.set(7, 4.5, 1.5);
    this.scene.add(this.rightLight);

    this.clashLight = new T.PointLight(0xffffff, 0, 32, 1.3);
    this.clashLight.position.set(0, 4.0, 0);
    this.scene.add(this.clashLight);

    this.arenaGroup = new T.Group();
    this.arenaGroup.name = 'duel_arena_platform';
    this.scene.add(this.arenaGroup);

    this._buildPlatform();
    this._buildActors();
    this.applyQuality(this.perf.preset);
  }

  _buildPlatform() {
    // 实心多级金属基座：底部 y = -1.45 精准严贴草坪 (GROUND_Y)，台面顶精准在 y = 0，无悬空无穿地
    const layers = [
      { y: -1.16, rTop: 17.8, rBot: 18.6, h: 0.58, col: 0x0b1424 },
      { y: -0.78, rTop: 17.5, rBot: 17.7, h: 0.16, col: 0x3ad8ff, emissive: true },
      { y: -0.44, rTop: 16.9, rBot: 17.4, h: 0.52, col: 0x182840 },
      { y: -0.10, rTop: 16.7, rBot: 16.9, h: 0.18, col: 0xf4c36a, emissive: true },
    ];
    for (const l of layers) {
      const mat = new T.MeshStandardMaterial({
        color: l.col,
        roughness: l.emissive ? 0.25 : 0.42,
        metalness: l.emissive ? 0.2 : 0.65,
        emissive: l.emissive ? l.col : 0x000000,
        emissiveIntensity: l.emissive ? 0.72 : 0,
      });
      const cyl = new T.Mesh(new T.CylinderGeometry(l.rTop, l.rBot, l.h, 72), mat);
      cyl.position.y = l.y;
      this.arenaGroup.add(cyl);
    }

    // 圆形科技主地面（精确在 y = 0.002）
    const texSize = this.perf.preset.floorTexSize || 1024;
    const deckTex = createCanvasTexture(texSize, drawDeckTexture);
    deckTex.anisotropy = 4;
    const deckMat = new T.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.36,
      metalness: 0.32,
      emissive: 0x10203a,
      emissiveIntensity: 0.22,
    });
    const deckDisc = new T.Mesh(new T.CircleGeometry(16.5, 96), deckMat);
    deckDisc.rotation.x = -Math.PI / 2;
    deckDisc.position.y = 0.002;
    this.arenaGroup.add(deckDisc);

    // 动态旋转能量纹路与双层光环
    const runeTex = createCanvasTexture(512, drawRuneRingTexture);
    this.runeDisc = new T.Mesh(
      new T.PlaneGeometry(31.5, 31.5),
      new T.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.runeDisc.rotation.x = -Math.PI / 2;
    this.runeDisc.position.y = 0.032;
    this.arenaGroup.add(this.runeDisc);

    // 外圈发光能量灯环 + 8 根科技能量灯柱
    this.edgeRing = new T.Mesh(
      new T.TorusGeometry(16.65, 0.14, 12, 96),
      new T.MeshBasicMaterial({ color: 0x5ee8ff, toneMapped: false }),
    );
    this.edgeRing.rotation.x = Math.PI / 2;
    this.edgeRing.position.y = 0.08;
    this.arenaGroup.add(this.edgeRing);

    this.pillars = [];
    const pillarGeo = new T.CylinderGeometry(0.18, 0.32, 1.35, 8);
    const beaconGeo = new T.OctahedronGeometry(0.28, 0);
    for (let i = 0; i < 8; i++) {
      const ang = (i * TAU) / 8 + Math.PI / 8;
      const px = Math.cos(ang) * 16.55;
      const pz = Math.sin(ang) * 16.55;
      const isLeft = px < 0;
      const col = isLeft ? 0xffd25a : 0x45d8ff;
      const pMesh = new T.Mesh(
        pillarGeo,
        new T.MeshStandardMaterial({ color: 0x1d2e47, metalness: 0.72, roughness: 0.32 }),
      );
      pMesh.position.set(px, 0.55, pz);
      this.arenaGroup.add(pMesh);

      const beacon = new T.Mesh(
        beaconGeo,
        new T.MeshBasicMaterial({ color: col, toneMapped: false }),
      );
      beacon.position.set(px, 1.55, pz);
      this.arenaGroup.add(beacon);
      this.pillars.push({ beacon, baseY: 1.55, phase: i * 0.8 });
    }

    // 半透明能量防护罩（极轻疏朗经纬穹顶，平时清透不挡视线，蓄力与大招对轰时渐亮）
    this.domeGroup = new T.Group();
    const domeGeo = new T.SphereGeometry(16.7, 18, 8, 0, TAU, 0, Math.PI * 0.46);
    this.domeMesh = new T.Mesh(
      domeGeo,
      new T.MeshBasicMaterial({
        color: 0x62e2ff,
        wireframe: true,
        transparent: true,
        opacity: 0.036,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.domeShell = new T.Mesh(
      new T.SphereGeometry(16.62, 24, 10, 0, TAU, 0, Math.PI * 0.46),
      new T.MeshBasicMaterial({
        color: 0x4cc8ff,
        transparent: true,
        opacity: 0.018,
        side: T.BackSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.domeGroup.add(this.domeMesh, this.domeShell);
    this.arenaGroup.add(this.domeGroup);

    // 地面冲击波脉冲环
    this.floorPulseRing = new T.Mesh(
      new T.RingGeometry(0.92, 1.0, 64),
      new T.MeshBasicMaterial({
        color: 0xffe49e,
        transparent: true,
        opacity: 0,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.floorPulseRing.rotation.x = -Math.PI / 2;
    this.floorPulseRing.position.y = 0.055;
    this.arenaGroup.add(this.floorPulseRing);
  }

  _buildActors() {
    this.actors = [-1, 1].map((dir, index) => {
      const pivot = new T.Group();
      pivot.name = index === 0 ? 'duel_actor_left' : 'duel_actor_right';
      pivot.position.set(dir * 7.2, 0, 0);
      pivot.rotation.y = -dir * Math.PI * 0.5;
      this.scene.add(pivot);

      // 脚底软投影
      const shadow = new T.Mesh(
        new T.PlaneGeometry(7.2, 5.2),
        new T.MeshBasicMaterial({
          map: this.glowTexture,
          color: 0x020815,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(dir * 7.2, 0.025, 0);
      this.scene.add(shadow);

      // 脚下阵营能量阵环
      const auraRing = new T.Mesh(
        new T.RingGeometry(0.84, 1.0, 48),
        new T.MeshBasicMaterial({
          color: index === 0 ? 0xffd25a : 0x45d8ff,
          transparent: true,
          opacity: 0.35,
          side: T.DoubleSide,
          depthWrite: false,
          blending: T.AdditiveBlending,
          toneMapped: false,
        }),
      );
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.set(dir * 7.2, 0.042, 0);
      auraRing.scale.setScalar(2.4);
      this.scene.add(auraRing);

      return {
        index,
        dir, // -1 = 左方，+1 = 右方
        pivot,
        shadow,
        auraRing,
        f: null,
        colorHex: index === 0 ? 0xffd25a : 0x45d8ff,
        accentHex: 0xffffff,
      };
    });
  }

  applyQuality(preset) {
    if (this.domeGroup) this.domeGroup.visible = Boolean(preset.enableDome);
    const dyn = Boolean(preset.enableDynamicLights);
    this.leftLight.visible = dyn;
    this.rightLight.visible = dyn;
    this.clashLight.visible = dyn;
  }

  setSideColors(leftHex, rightHex) {
    this.actors[0].colorHex = leftHex;
    this.actors[1].colorHex = rightHex;
    this.actors[0].auraRing.material.color.setHex(leftHex);
    this.actors[1].auraRing.material.color.setHex(rightHex);
    this.leftLight.color.setHex(leftHex);
    this.rightLight.color.setHex(rightHex);
  }

  updateAmbient(elapsed, energyIntensity = 0, clashPos = null, clashColor = 0xfff0c0) {
    this.runeDisc.rotation.z = elapsed * 0.16;
    this.runeDisc.material.opacity = 0.34 + 0.16 * Math.sin(elapsed * 2.2) + energyIntensity * 0.25;
    if (this.domeGroup.visible) {
      this.domeMesh.rotation.y = elapsed * 0.04;
      this.domeMesh.material.opacity = 0.032 + energyIntensity * 0.068;
      this.domeShell.material.opacity = 0.014 + energyIntensity * 0.028;
    }
    for (const p of this.pillars) {
      p.beacon.position.y = p.baseY + Math.sin(elapsed * 2.8 + p.phase) * 0.16;
      p.beacon.rotation.y = elapsed * 1.4 + p.phase;
    }

    if (this.leftLight.visible) {
      const a0 = this.actors[0].pivot.position;
      const a1 = this.actors[1].pivot.position;
      this.leftLight.position.set(a0.x, a0.y + 4.2, a0.z + 1.4);
      this.rightLight.position.set(a1.x, a1.y + 4.2, a1.z + 1.4);
      this.leftLight.intensity = 1.2 + energyIntensity * 2.0;
      this.rightLight.intensity = 1.2 + energyIntensity * 2.0;
    }
    if (this.clashLight.visible) {
      if (clashPos && energyIntensity > 0.02) {
        this.clashLight.position.copy(clashPos);
        this.clashLight.color.setHex(clashColor);
        this.clashLight.intensity = energyIntensity * 6.5;
      } else {
        this.clashLight.intensity = 0;
      }
    }
  }

  dispose() {
    for (const a of this.actors) {
      if (a.f) {
        a.f.dispose();
        a.f = null;
      }
      a.pivot.clear();
    }
    disposeObjectTree(this.scene, false);
    this.glowTexture.dispose();
  }
}
