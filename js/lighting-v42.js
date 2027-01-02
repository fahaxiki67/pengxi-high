// 蓬溪中学 · v42 电影感官光影、漫步防遮挡相机、接地影、夜景暖光晕池、22:00 逐栋熄灯与凤凰山晨雾模块
// 严格 +0 新增 WebGL 纹理（全部贴片均使用纯数学 ShaderMaterial），+0 新增实时 PointLight
import * as THREE from 'three';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _sunVec = new THREE.Vector3();
const _lightRight = new THREE.Vector3();
const _lightUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _tmpTarget = new THREE.Vector3();

/**
 * 1. 电影级四时段光影矩阵（统一单向日影，拉开受光暖金与背光青冷立体反差）
 */
export function computeLightingV42({
  simMin,
  weatherMode,
  gradDuskOn,
  isMobile,
  lightningFlash = 0,
  sk,
}) {
  const isRain = weatherMode === 'rain';
  const isBlossom = weatherMode === 'blossom';
  const isAutumn = weatherMode === 'autumn';
  const isSnow = weatherMode === 'snow';
  const isNight = simMin >= 1140 || simMin < 430;

  const morningK = clamp01(1 - Math.abs(simMin - 445) / 55); // 06:30–08:20 晨光入校
  const dusk = clamp01((simMin - 1100) / 65);
  const nightK = clamp01((simMin - 1145) / 55);
  const eveningGoldK = clamp01(1 - Math.abs(simMin - 1035) / 80); // 16:00–18:35 放学黄金时刻（17:00 最立体）
  const golden = Math.max(eveningGoldK, morningK * 0.72);

  // 太阳轨线：统一天空光晕、平行光阴影、水面高光、树冠 SSS 方向
  // 07:20 低斜东阳，12:00 高明朗顶光，17:00 低斜西阳暖金长影
  const sunAng = clamp01((simMin - 420) / 720) * Math.PI;
  const elevBase = isNight ? 96 : Math.max(30, Math.sin(sunAng) * 208 + 28);
  const sunRelX = Math.cos(sunAng) * 285;
  const sunRelY = elevBase;
  const sunRelZ = 152 - Math.sin(sunAng) * 24;

  // 天顶 / 地平线色调
  const zDay = isRain ? 0x3D4E60 : (isSnow ? 0x7E98B2 : (isAutumn ? 0x366BAE : (isBlossom ? 0x5898DA : 0x3F80CC)));
  const hDay = isRain ? 0x8799A8 : (isSnow ? 0xD2E0EC : (isAutumn ? 0xEED8B4 : (isBlossom ? 0xF0E2DE : 0xD2E5F6)));

  const zenith = new THREE.Color(zDay);
  const horizon = new THREE.Color(hDay);

  // 晨光清透微暖
  if (morningK > 0.02 && !isRain && !isNight) {
    zenith.lerp(_cA.setHex(0x5282B8), morningK * 0.35);
    horizon.lerp(_cB.setHex(0xF6DEC2), morningK * 0.56);
  }
  // 放学黄金时刻：远景天际泛暖、近景阴影清爽不整屏变橘
  if (eveningGoldK > 0.02 && !isRain && !isNight) {
    zenith.lerp(_cA.setHex(0x324E7E), Math.min(0.68, eveningGoldK * 0.62));
    horizon.lerp(_cB.setHex(0xF3B078), Math.min(0.76, eveningGoldK * 0.72));
  }
  // 深夜深邃蓝灰，告别发白死灰
  if (nightK > 0.01) {
    zenith.lerp(_cA.setHex(0x091122), nightK);
    horizon.lerp(_cB.setHex(0x162540), nightK);
  }
  if (lightningFlash > 0.01) {
    zenith.lerp(_cA.setHex(0xF2F7FF), lightningFlash * 0.42);
    horizon.lerp(_cB.setHex(0xF2F7FF), lightningFlash * 0.48);
  }

  // 主光与背光反差（适度压低 hemiLight，突出受光暖金 vs 背光清冷）
  let sunHex = 0xFFF4E2;
  if (nightK > 0.65) sunHex = 0x8EB4E8;
  else if (eveningGoldK > 0.22 && !isRain) sunHex = 0xFFB672;
  else if (morningK > 0.28 && !isRain) sunHex = 0xFFE3BC;
  else if (isAutumn) sunHex = 0xFFEEC8;

  const baseSunMul = isRain ? 0.48 : (isSnow ? 0.96 : (eveningGoldK > 0.25 ? 1.46 : (morningK > 0.25 ? 1.38 : 1.34)));
  let sunIntensity = (sk ? sk.sun : 1.1) * baseSunMul + (nightK > 0.5 && !isRain ? 0.16 * nightK : 0) + lightningFlash * 1.15;

  let hemiSkyHex = nightK > 0.5 ? 0x243A5E : (isRain ? 0x94A9BC : (eveningGoldK > 0.25 ? 0xB8D0EC : (morningK > 0.25 ? 0xC6DFF8 : 0xD4E8FF)));
  let hemiGndHex = nightK > 0.5 ? 0x1A2330 : (isSnow ? 0xCEDCE8 : (eveningGoldK > 0.25 ? 0x8E8A82 : 0xA8A08E));
  let hemiIntensity = (
    isNight ? 0.34
      : (isRain ? 0.56
        : (isSnow ? 0.78
          : (eveningGoldK > 0.25 ? (isMobile ? 0.60 : 0.52)
            : (morningK > 0.25 ? (isMobile ? 0.64 : 0.56)
              : (isMobile ? 0.66 : 0.58)))))
  ) + lightningFlash * 0.62;

  let envIntensity = (0.62 - nightK * 0.38) * (isRain ? 0.68 : 1.0);
  let sunColHex = eveningGoldK > 0.22 ? 0xFFB672 : (morningK > 0.28 ? 0xFFE3BC : 0xFFF4DA);

  if (gradDuskOn) {
    zenith.setHex(0x3D4172);
    horizon.setHex(0xF4A87E);
    sunHex = 0xFFB068;
    sunColHex = 0xFFCC90;
    sunIntensity = 1.52;
    hemiSkyHex = 0xD8B4DE;
    hemiGndHex = 0x8D706B;
    hemiIntensity = isMobile ? 0.62 : 0.55;
    envIntensity = 0.54;
  }

  let phaseName = 'day_noon';
  if (gradDuskOn) phaseName = 'grad_dusk';
  else if (nightK > 0.5) phaseName = 'night';
  else if (morningK > 0.3) phaseName = 'morning_0720';
  else if (eveningGoldK > 0.25) phaseName = 'golden_1700';

  return {
    phaseName,
    isNight,
    dusk,
    nightK,
    morningK,
    eveningGoldK,
    golden,
    sunRelX,
    sunRelY,
    sunRelZ,
    zenith,
    horizon,
    sunHex,
    sunColHex,
    sunIntensity,
    hemiSkyHex,
    hemiGndHex,
    hemiIntensity,
    envIntensity,
  };
}

/**
 * 2. 漫步阴影相机动态收紧 + 纹素对齐防抖（Texel Snapping）
 * 全景：±310m（620m）；漫步：±68m（136m）并沿光源正交平面按世界纹素步长对齐
 */
export function updateWalkShadowSnapped(sunLight, walkWorldPos, sunRelX, sunRelY, sunRelZ, frustumHalf = 68) {
  const mapSize = sunLight.shadow.mapSize.x || 1024;
  const worldUnitsPerTexel = (frustumHalf * 2) / mapSize;

  _sunVec.set(sunRelX, sunRelY, sunRelZ).normalize();
  if (Math.abs(_sunVec.y) > 0.98) {
    _lightRight.set(1, 0, 0);
  } else {
    _lightRight.crossVectors(_worldUp, _sunVec).normalize();
  }
  _lightUp.crossVectors(_sunVec, _lightRight).normalize();

  const u = Math.floor(walkWorldPos.dot(_lightRight) / worldUnitsPerTexel) * worldUnitsPerTexel;
  const v = Math.floor(walkWorldPos.dot(_lightUp) / worldUnitsPerTexel) * worldUnitsPerTexel;
  const w = walkWorldPos.dot(_sunVec);

  _tmpTarget.set(0, 0, 0)
    .addScaledVector(_lightRight, u)
    .addScaledVector(_lightUp, v)
    .addScaledVector(_sunVec, w);

  sunLight.target.position.copy(_tmpTarget);
  sunLight.target.updateMatrixWorld();
  const dist = 210;
  sunLight.position.copy(_tmpTarget).addScaledVector(_sunVec, dist);

  return { frustumHalf, span: frustumHalf * 2, texelStep: Number(worldUnitsPerTexel.toFixed(4)) };
}

/**
 * 3. 漫步第三人称相机防树冠/挡墙遮挡（Camera Spring Arm）
 */
export function createWalkCameraSpringArm({ canopyObstructions, isWalkBlocked, getGroundY }) {
  let smoothBack = 6.0;
  let lastState = { active: false, rawDist: 6.0, finalDist: 6.0, hitKind: 'none', treeSpheres: 0 };

  function segmentHitsSphere(ax, ay, az, bx, by, bz, cx, cy, cz, r) {
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const lenSq = abx * abx + aby * aby + abz * abz;
    if (lenSq < 1e-5) return false;
    const t = clamp01(((cx - ax) * abx + (cy - ay) * aby + (cz - az) * abz) / lenSq);
    const px = ax + abx * t - cx;
    const py = ay + aby * t - cy;
    const pz = az + abz * t - cz;
    return (px * px + py * py + pz * pz) < r * r;
  }

  function resolve({
    walkPos,
    walkCurY,
    walkJumpY,
    camYaw,
    desiredBack,
    desiredCamY,
    inStore,
    inHospital,
    dt,
  }) {
    const headX = walkPos.x;
    const headY = walkCurY + 1.55 + walkJumpY;
    const headZ = walkPos.z;
    const bdx = -Math.sin(camYaw);
    const bdz = -Math.cos(camYaw);

    const isWallHit = (cx, cz, cy) => {
      if (isWalkBlocked(cx, cz, 0.36, walkCurY)) return true;
      if (!inStore && cx >= 195.0 && cx <= 220.5 && cz >= -66.5 && cz <= -29.5) return true;
      if (!inHospital && cx >= 195.0 && cx <= 222.5 && cz >= -25.5 && cz <= 15.5) return true;
      // 防止镜头钻进陡峭挡墙或高台山坡内部
      if (typeof getGroundY === 'function') {
        const gy = getGroundY(cx, cz);
        if (gy > cy - 0.55) return true;
      }
      return false;
    };

    // 预筛主角周边 14m 内可能遮挡视线的树冠球（极快 O(k)）
    const nearbyCanopies = [];
    for (let i = 0; i < canopyObstructions.length; i++) {
      const sp = canopyObstructions[i];
      const dx = sp.x - headX;
      const dz = sp.z - headZ;
      const maxR = desiredBack + sp.r + 2.0;
      if (dx * dx + dz * dz <= maxR * maxR) {
        nearbyCanopies.push(sp);
      }
    }

    const isCanopyHit = (cx, cy, cz, checkSeg = true) => {
      for (let i = 0; i < nearbyCanopies.length; i++) {
        const sp = nearbyCanopies[i];
        const effR = sp.r * 0.96 + 0.45;
        // 点在树冠球内或贴脸 <= 0.45m
        const ddx = cx - sp.x, ddy = cy - sp.y, ddz = cz - sp.z;
        if (ddx * ddx + ddy * ddy + ddz * ddz < effR * effR) return true;
        // 视线中段穿过茂密树冠
        if (checkSeg && segmentHitsSphere(headX, headY, headZ, cx, cy, cz, sp.x, sp.y, sp.z, sp.r * 0.86)) return true;
      }
      return false;
    };

    let targetBack = desiredBack;
    let targetCamY = desiredCamY;
    let hitKind = 'none';

    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const d = desiredBack * t;
      const px = headX + bdx * d;
      const pz = headZ + bdz * d;
      const py = THREE.MathUtils.lerp(headY + 0.35, desiredCamY, t);
      if (isWallHit(px, pz, py)) {
        targetBack = Math.max(1.6, desiredBack * Math.max(0.24, (i - 1) / steps) - 0.25);
        hitKind = 'wall';
        break;
      }
      if (isCanopyHit(px, py, pz, false)) {
        targetBack = Math.max(1.6, desiredBack * Math.max(0.24, (i - 1) / steps) - 0.35);
        hitKind = 'canopy';
        break;
      }
    }

    // 二次校验最终落点是否贴脸钻叶，若是则轻压高度到树冠下缘并前推
    const testX = headX + bdx * targetBack;
    const testZ = headZ + bdz * targetBack;
    if (isCanopyHit(testX, targetCamY, testZ, true)) {
      const lowY = Math.max(walkCurY + 1.85 + walkJumpY * 0.7, Math.min(targetCamY, walkCurY + 2.35 + walkJumpY * 0.7));
      if (!isCanopyHit(testX, lowY, testZ, true)) {
        targetCamY = lowY;
        if (hitKind === 'none') hitKind = 'canopy_duck';
      } else {
        targetBack = Math.min(targetBack, 1.85);
        targetCamY = lowY;
        hitKind = 'canopy_close';
      }
    }

    // 拉近快（零滞后不糊脸）、拉远柔和（防闪烁）
    const k = targetBack < smoothBack ? Math.min(1, dt * 18 + 0.45) : Math.min(1, dt * 6.5);
    if (!Number.isFinite(smoothBack) || smoothBack > desiredBack + 2) smoothBack = targetBack;
    smoothBack += (targetBack - smoothBack) * k;
    const finalBack = Math.max(1.6, Math.min(desiredBack, smoothBack));

    // 若拉近触发，同步平滑收低一点相机高度保持自然构图
    const pullRatio = desiredBack > 0.1 ? finalBack / desiredBack : 1;
    const finalCamY = THREE.MathUtils.lerp(Math.max(walkCurY + 1.85, targetCamY - 0.65), targetCamY, clamp01((pullRatio - 0.28) / 0.72));

    lastState = {
      active: hitKind !== 'none' || finalBack < desiredBack - 0.15,
      rawDist: Number(desiredBack.toFixed(2)),
      finalDist: Number(finalBack.toFixed(2)),
      hitKind,
      treeSpheres: canopyObstructions.length,
    };

    return {
      camX: walkPos.x + bdx * finalBack,
      camY: finalCamY,
      camZ: walkPos.z + bdz * finalBack,
      finalBack,
      hitKind,
    };
  }

  return {
    resolve,
    reset(val = 6.0) { smoothBack = val; },
    getState: () => ({ ...lastState }),
  };
}

/**
 * 4. 全校 0 纹理接地接触阴影 + 夜景地面暖光晕池 + 校名夜间洗墙 + 22:00 逐栋熄灯 + 凤凰山晨雾带
 */
export function installLightingAndAtmosphereV42({
  campus,
  getGroundY,
  lampSpots = [],
  carSpots = [],
  benchSpots = [],
  signWashTargets = [],
  teachingBatches = [[], [], []],
  dormWinMats = [],
  isMobile = false,
}) {
  const root = new THREE.Group();
  root.name = 'pengxiLightingV42Root';
  root.userData.noBatch = true;
  campus.add(root);

  const dm = new THREE.Object3D();

  // ---------------- A. 全校 0 纹理接地接触阴影（InstancedMesh + 纯数学柔边 Shader） ----------------
  const contactUniforms = {
    uOpacity: { value: 0.42 },
  };
  const contactMat = new THREE.ShaderMaterial({
    uniforms: contactUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          mvPos = instanceMatrix * mvPos;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float a = pow(1.0 - r2, 1.9) * uOpacity;
        gl_FragColor = vec4(0.05, 0.07, 0.11, a);
      }
    `,
  });

  const contactEntries = [];
  const pushShadow = (x, z, sx, sz, ry = 0, yOff = 0.04) => {
    const gy = getGroundY(x, z);
    contactEntries.push({ x, y: gy + yOff, z, sx, sz, ry });
  };

  // 停放车辆底盘接触阴影
  carSpots.forEach(([x, z, ry]) => pushShadow(x, z, 2.55, 5.15, ry, 0.04));
  // 路灯杆脚接地阴影
  lampSpots.forEach(([x, z]) => pushShadow(x, z, 1.55, 1.55, 0, 0.04));
  // 校园长椅接地阴影
  benchSpots.forEach(([x, z, ry]) => pushShadow(x, z, 2.6, 1.3, ry, 0.04));
  // 重点小品/树池/建筑墙根柔和接地阴影
  const baseShadowAnchors = [
    [155.8, -66.5, 4.4, 17.0, 0],     // 正门校名石碑
    [151.4, -27.5, 11.0, 15.2, 0],    // 门房
    [76.0, -79.4, 10.6, 4.8, 0],      // 勤政楼门廊
    [15.5, -38.0, 10.0, 22.0, 0],     // 文昌楼门厅梯脚
    [-139.5, -62.2, 12.2, 6.8, 0],    // 怀昔园书案留印
    [-151.2, -58.5, 7.6, 7.6, 0],     // 怀昔园八角亭
    [-146.0, -130.0, 16.0, 5.2, 0],   // 沁馨苑正门墙根
    [-4.0, 128.0, 18.0, 6.0, 0],      // 波浪体育馆前墙根
    [197.0, -48.0, 6.2, 22.0, 0],     // 零食有鸣门前墙根
    [197.0, -5.0, 6.2, 24.0, 0],      // 综合医院门前墙根
    [52, -14.8, 2.2, 2.2, 0], [72, -14.8, 2.2, 2.2, 0], [120, -14.8, 2.2, 2.2, 0], [142, -14.8, 2.2, 2.2, 0],
    [151.6, -61, 2.4, 2.4, 0], [151.6, -66.5, 2.4, 2.4, 0], [151.6, -72, 2.4, 2.4, 0],
  ];
  baseShadowAnchors.forEach(([x, z, sx, sz, ry]) => pushShadow(x, z, sx, sz, ry, 0.04));

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  planeGeo.rotateX(-Math.PI / 2);

  const contactIM = new THREE.InstancedMesh(planeGeo, contactMat, Math.max(1, contactEntries.length));
  contactEntries.forEach((e, idx) => {
    dm.position.set(e.x, e.y, e.z);
    dm.rotation.set(0, e.ry, 0);
    dm.scale.set(e.sx, 1, e.sz);
    dm.updateMatrix();
    contactIM.setMatrixAt(idx, dm.matrix);
  });
  contactIM.instanceMatrix.needsUpdate = true;
  contactIM.renderOrder = 2;
  root.add(contactIM);

  // ---------------- B. 夜景地面暖黄光晕池（+0 新增光源，+0 新增纹理） ----------------
  const poolUniforms = {
    uIntensity: { value: 0 },
    uTime: { value: 0 },
  };
  const poolMat = new THREE.ShaderMaterial({
    uniforms: poolUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(1.0, 0.78, 0.42);
        #endif
        vec4 mvPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          mvPos = instanceMatrix * mvPos;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vColor;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float core = exp(-r2 * 4.2);
        float halo = pow(1.0 - r2, 2.2) * 0.42;
        float breath = 0.96 + 0.04 * sin(uTime * 1.4);
        float a = (core * 0.56 + halo) * uIntensity * breath;
        gl_FragColor = vec4(vColor * a, a);
      }
    `,
  });

  const poolEntries = [];
  const pushPool = (x, z, rad, hex = 0xFFC86E, yOff = 0.07) => {
    const gy = getGroundY(x, z);
    poolEntries.push({ x, y: gy + yOff, z, rad, hex });
  };
  // 全部校园路灯脚下暖光池
  lampSpots.forEach(([x, z]) => pushPool(x, z, 11.5, 0xFFCB74));
  // 重点建筑入口、广场、石梯与商业街地面暖光池
  const keyNightPools = [
    [142, -45, 16.5, 0xFFD282],   // 正门风帆门楼广场
    [118, -45, 15.0, 0xFFC972],   // 德才广场中轴
    [157.5, -66.5, 12.5, 0xFFD07A], // 正门校名石碑前
    [76, -74, 15.5, 0xFFD388],    // 勤政楼正门前坪
    [28, -38, 16.0, 0xFFD07E],    // 文昌大楼下段大石梯脚
    [14, -38, 15.5, 0xFFD68C],    // 文昌大楼门厅入口前坪
    [16, -66, 12.0, 0xFFC870],    // 跪象路东段北
    [16, 10, 12.0, 0xFFC870],     // 跪象路东段南
    [-95, -55, 13.0, 0xFFCB76],   // 怀昔园状元桥书案路口
    [-146, -122, 16.0, 0xFFD58C], // 沁馨苑食堂门前
    [-212, -32, 13.5, 0xFFD180],  // 三苑宿舍大道北
    [-212, 16, 13.5, 0xFFD180],   // 三苑宿舍大道南
    [194, -48, 17.5, 0xFFE09E],   // 零食有鸣橱窗前（明亮暖白）
    [194, -4, 17.5, 0xD8F2FF],    // 蓬溪综合医院门口（清润暖白医护光）
    [166, -24, 12.0, 0xFFC668],   // 学苑路西侧路灯
    [166, -70, 12.0, 0xFFC668],   // 学苑路西侧北段
    [190, -24, 12.0, 0xFFC668],   // 学苑路东侧路灯
    [190, -70, 12.0, 0xFFC668],   // 学苑路东侧北段
  ];
  keyNightPools.forEach(([x, z, r, c]) => pushPool(x, z, r, c));

  const poolIM = new THREE.InstancedMesh(planeGeo, poolMat, Math.max(1, poolEntries.length));
  const tmpC = new THREE.Color();
  poolEntries.forEach((e, idx) => {
    dm.position.set(e.x, e.y, e.z);
    dm.rotation.set(0, 0, 0);
    dm.scale.set(e.rad * 2, 1, e.rad * 2);
    dm.updateMatrix();
    poolIM.setMatrixAt(idx, dm.matrix);
    poolIM.setColorAt(idx, tmpC.setHex(e.hex));
  });
  poolIM.instanceMatrix.needsUpdate = true;
  if (poolIM.instanceColor) poolIM.instanceColor.needsUpdate = true;
  poolIM.visible = false;
  poolIM.renderOrder = 3;
  root.add(poolIM);

  // ---------------- C. 重点校名与拱门夜间洗墙柔光条（+0 纹理，解决夜晚红字糊暗背景） ----------------
  const washUniforms = { uIntensity: { value: 0 } };
  const washMat = new THREE.ShaderMaterial({
    uniforms: washUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float gx = exp(-p.x * p.x * 2.4);
        float gy = exp(-p.y * p.y * 3.8);
        float a = gx * gy * uIntensity;
        gl_FragColor = vec4(vec3(1.0, 0.90, 0.72) * a, a);
      }
    `,
  });

  const washStrips = [];
  signWashTargets.forEach((item) => {
    if (!item || !item.mesh) return;
    if (item.mode === 'emissive' && item.mesh.material && item.mesh.material.isMeshStandardMaterial) {
      if (!item.mesh.material.emissiveMap && item.mesh.material.map) {
        item.mesh.material.emissiveMap = item.mesh.material.map;
      }
      item.mesh.material.emissive = new THREE.Color(item.emissiveHex || 0xFFE6B5);
      item.mesh.material.emissiveIntensity = 0;
      item.mesh.material.needsUpdate = true;
    } else if (item.mode === 'wash' && item.mesh.parent) {
      // 给拱门红字、金字、楼顶标语背后叠一层极克制的暖白背光洗墙光带
      const g = new THREE.PlaneGeometry(item.w || 22, item.h || 3.4);
      const strip = new THREE.Mesh(g, washMat);
      strip.position.copy(item.mesh.position);
      strip.rotation.copy(item.mesh.rotation);
      const off = item.backOffset || [0, 0, 0];
      strip.position.x += off[0];
      strip.position.y += off[1];
      strip.position.z += off[2];
      strip.visible = false;
      item.mesh.parent.add(strip);
      washStrips.push(strip);
    }
  });

  // ---------------- D. 凤凰山腰与怀昔园水面清晨薄雾飘带（+0 新增纹理，随高空拉远自动淡出） ----------------
  const mistUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color(0xE8F1FA) },
  };
  const mistMat = new THREE.ShaderMaterial({
    uniforms: mistUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+vec2(1.,1.)), f.x), f.y);
      }
      void main() {
        vec2 uv = vUv;
        float w1 = n(vec2(uv.x * 4.5 + uTime * 0.045, uv.y * 2.4));
        float w2 = n(vec2(uv.x * 9.0 - uTime * 0.03, uv.y * 4.8 + 3.1));
        float cloud = smoothstep(0.28, 0.84, w1 * 0.65 + w2 * 0.35);
        float edgeX = smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x);
        float edgeY = smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.52, uv.y);
        float a = cloud * edgeX * edgeY * uOpacity;
        if (a < 0.005) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  const mistGroup = new THREE.Group();
  mistGroup.name = 'pengxiMorningMistV42';
  const mistBands = [
    // 凤凰山主峰腰部与前坡薄雾飘带
    { x: 46, y: 21.5, z: -124, w: 158, h: 17, ry: 0.16 },
    { x: -34, y: 22.5, z: -136, w: 172, h: 18, ry: -0.10 },
    { x: -145, y: 24.5, z: -158, w: 152, h: 16, ry: 0.18 },
    // 怀昔园跪象池低空水面轻雾（极轻透）
    { x: -136, y: 11.4, z: -56, w: 40, h: 5.5, ry: 0.45 },
    { x: -134, y: 11.0, z: -58, w: 36, h: 4.8, ry: -0.65 },
  ];
  mistBands.forEach((b, idx) => {
    if (isMobile && idx === 4) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), mistMat);
    m.position.set(b.x, b.y, b.z);
    m.rotation.y = b.ry;
    mistGroup.add(m);
  });
  mistGroup.visible = false;
  root.add(mistGroup);

  // ---------------- E. 22:00 教学楼分 3 批逐栋熄灯 + 三苑宿舍接力状态 ----------------
  const fadeState = {
    simMin: 600,
    batch1: 0,
    batch2: 0,
    batch3: 0,
    litBatches: 0,
    dormLevel: 0,
    mistOpacity: 0,
    groundPoolsVisible: false,
    poolIntensity: 0,
  };

  function update({
    nowSec,
    simMin,
    simDay,
    weatherMode,
    nightK,
    morningK,
    cameraHeight = 40,
  }) {
    const isRain = weatherMode === 'rain';
    const isSnow = weatherMode === 'snow';
    const isNight = simMin >= 1140 || simMin < 430;
    const glow = isNight ? clamp01((simMin - 1100) / 55) : 0;

    // 1. 接地接触阴影：晴天清晰，雨夜柔化防死黑
    contactUniforms.uOpacity.value = isNight ? 0.14 : (isRain ? 0.18 : (isSnow ? 0.28 : 0.42));

    // 2. 夜景地面暖光晕池（18:30–23:00 及雷雨昏暗天点亮）
    const poolK = Math.max(glow * 0.88, isRain ? (isNight ? 0.72 : 0.34) : 0);
    poolUniforms.uIntensity.value = poolK;
    poolUniforms.uTime.value = nowSec;
    poolIM.visible = poolK > 0.02;

    // 3. 重点校名夜间洗墙提亮
    const washK = Math.max(glow * 0.46, isRain && isNight ? 0.42 : 0);
    washUniforms.uIntensity.value = washK;
    washStrips.forEach((s) => { s.visible = washK > 0.02; });
    signWashTargets.forEach((item) => {
      if (!item || !item.mesh) return;
      if (item.mode === 'emissive' && item.mesh.material) {
        item.mesh.material.emissiveIntensity = glow * 0.56 + (isRain && !isNight ? 0.14 : 0);
      } else if (item.mode === 'wash' && item.mesh.material && item.mesh.material.color) {
        // 夜间把暗红/古金校名贴片轻微提亮，配合柔光带让红字清晰可读
        const lift = 1.0 + glow * (item.nightBoost ?? 0.45);
        item.mesh.material.color.setRGB(lift, lift, lift);
      }
    });

    // 4. 教学楼 21:45–22:25 分 3 批逐栋熄灯 + 三苑宿舍保持通明至 23:00
    const satScale = simDay === 6 ? 0.25 : 1.0;
    const dayRain = isRain && !isNight ? 0.24 : 0;
    // 21:45 (1305) → 21:58 (1318) 批次 1（明谦/文杰/逸夫辅楼）熄灯
    const k1 = 1 - clamp01((simMin - 1305) / 13);
    // 22:00 (1320) → 22:12 (1332) 批次 2（文昌 A/B/C + 勤政楼）熄灯
    const k2 = 1 - clamp01((simMin - 1320) / 12);
    // 22:14 (1334) → 22:25 (1345) 批次 3（文昌 D/E + 门厅）熄灯
    const k3 = 1 - clamp01((simMin - 1334) / 11);

    const dutyFloor = 0.06; // 保留极少值班/走廊微光
    const b1 = glow * (dutyFloor + (0.86 - dutyFloor) * k1) * satScale + dayRain;
    const b2 = glow * (dutyFloor + (0.90 - dutyFloor) * k2) * satScale + dayRain;
    const b3 = glow * (dutyFloor + (0.92 - dutyFloor) * k3) * satScale + dayRain;

    const batchLevels = [b1, b2, b3];
    for (let bi = 0; bi < 3; bi++) {
      const mats = teachingBatches[bi] || [];
      const lv = batchLevels[bi];
      for (let i = 0; i < mats.length; i++) mats[i].emissiveIntensity = lv;
    }

    // 三苑宿舍：19:00–23:00（1380）全程温暖通明，教学楼熄灯后更显生活区接力氛围
    const dormLv = glow * 0.94 + (isRain && !isNight ? 0.16 : 0);
    for (let i = 0; i < dormWinMats.length; i++) dormWinMats[i].emissiveIntensity = dormLv;

    // 5. 凤凰山清晨薄雾（06:30–08:15，即 390–495min）与雷雨低空山岚，随相机高度拉远淡出
    const earlyMorningMist = (simMin >= 390 && simMin <= 495)
      ? clamp01(1 - Math.abs(simMin - 440) / 56)
      : 0;
    const rainMist = isRain ? (isNight ? 0.24 : 0.46) : 0;
    const heightFade = 1 - clamp01((cameraHeight - 135) / 145);
    const mistOp = Math.max(earlyMorningMist * 0.56, rainMist * 0.34) * (0.34 + 0.66 * heightFade);
    mistUniforms.uTime.value = nowSec;
    mistUniforms.uOpacity.value = mistOp;
    mistUniforms.uColor.value.setHex(isRain ? (isNight ? 0x35465E : 0xBCCAD6) : 0xFBF6EE);
    mistGroup.visible = mistOp > 0.015;

    fadeState.simMin = Math.round(simMin);
    fadeState.batch1 = Number(b1.toFixed(3));
    fadeState.batch2 = Number(b2.toFixed(3));
    fadeState.batch3 = Number(b3.toFixed(3));
    fadeState.litBatches = batchLevels.filter((v) => v >= 0.35).length;
    fadeState.dormLevel = Number(dormLv.toFixed(3));
    fadeState.mistOpacity = Number(mistOp.toFixed(3));
    fadeState.groundPoolsVisible = poolIM.visible;
    fadeState.poolIntensity = Number(poolK.toFixed(3));
  }

  return {
    update,
    getNightFadeState: () => ({ ...fadeState }),
    getCounts: () => ({
      contactShadows: contactEntries.length,
      groundLightPools: poolEntries.length,
      washStrips: washStrips.length,
      mistBands: mistGroup.children.length,
      teachingBatchCounts: teachingBatches.map((a) => a.length),
      extraTextures: 0,
      extraPointLights: 0,
    }),
  };
}
