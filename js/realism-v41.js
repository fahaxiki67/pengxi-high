// 蓬溪中学 · v41 写实画质与校园生态大升级模块（严格 +0 新增 WebGL 纹理）
// 1. 512 镂空分叉枝叶簇真树冠（替换原 128 模糊圆点 + 320 面实心球壳，面数降 80%+ 且真叶缝透光）
// 2. 树冠次表面暖阳透光 SSS + 顶亮底荫微 AO + 微风叶梢轻颤
// 3. 凤凰山坡面川中红砂岩/青苔自动显露 + 四级台地与 15 片草坡多频有机草斑
// 4. 校道/8 条斜坡道/学苑路晴天颗粒接缝 + 雷雨/夜间湿润水洼镜面与灯火微反射
// 5. 凤凰山坡脚与怀昔园水岸湿润景石/苔藓 + 52 丛随风尖叶芦苇/菖蒲（0 纹理 InstancedMesh 合批）
import * as THREE from 'three';

function makeRand(seedInit = 410289) {
  let s = seedInit >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 原地替换 surfLeaf：生成 512×512（手机 256×256）RGBA 透明底镂空真枝叶簇贴图（+0 新增纹理）。
 * 包含发散细枝骨架 + 560+ 尖椭圆分层叶片 + 自然边缘透光孔隙，彻底告别实心圆球/棉花团。
 */
export function buildRealismLeafTexture(isMobile = false) {
  const size = isMobile ? 256 : 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const scale = size / 512;
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, 512, 512);

  const rnd = makeRand(410901);
  const cx = 256, cy = 256;

  function drawLeaf(x, y, len, wid, ang, shade, alpha = 1) {
    const g = Math.max(76, Math.min(255, Math.round(shade * 255)));
    const r = Math.max(66, Math.min(252, Math.round(shade * 246)));
    const b = Math.max(60, Math.min(242, Math.round(shade * 234)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(-len * 0.12, -wid, len, 0);
    ctx.quadraticCurveTo(-len * 0.12, wid, -len, 0);
    ctx.closePath();
    ctx.fill();
    // 叶片中脉微亮线，近景更显清脆叶感
    if (len > 15) {
      ctx.strokeStyle = `rgba(255,255,244,${(0.10 * alpha).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-len * 0.65, 0);
      ctx.lineTo(len * 0.72, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. 中心放射状细枝与二级分叉（深暗木质色调，赋予树冠内部真实骨架）
  const twigTips = [];
  const mainCount = 11;
  ctx.lineCap = 'round';
  for (let i = 0; i < mainCount; i++) {
    const a = (i / mainCount) * Math.PI * 2 + (rnd() - 0.5) * 0.28;
    const len = 132 + rnd() * 68;
    const mx = cx + Math.cos(a) * len * 0.52 + (rnd() - 0.5) * 20;
    const my = cy + Math.sin(a) * len * 0.52 + (rnd() - 0.5) * 20;
    const ex = cx + Math.cos(a) * len;
    const ey = cy + Math.sin(a) * len;

    ctx.strokeStyle = 'rgba(104,96,84,0.92)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();

    twigTips.push({ x: mx, y: my, a, r: len * 0.52 });
    twigTips.push({ x: ex, y: ey, a, r: len });

    // 每条主枝生出 2 条侧生小分叉
    for (const side of [-1, 1]) {
      const sa = a + side * (0.42 + rnd() * 0.34);
      const sl = 48 + rnd() * 54;
      const sx = mx + Math.cos(sa) * sl;
      const sy = my + Math.sin(sa) * sl;
      ctx.strokeStyle = 'rgba(116,108,94,0.86)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      twigTips.push({ x: sx, y: sy, a: sa, r: Math.hypot(sx - cx, sy - cy) });
    }
  }

  // 2. 内层深荫碎叶（衬托层次，同时中心保留零星透光针眼）
  for (let i = 0; i < 165; i++) {
    const t = twigTips[Math.floor(rnd() * twigTips.length)];
    const jitter = 18 + rnd() * 48;
    const ja = rnd() * Math.PI * 2;
    const lx = t.x + Math.cos(ja) * jitter * 0.72;
    const ly = t.y + Math.sin(ja) * jitter * 0.72;
    const dist = Math.hypot(lx - cx, ly - cy);
    if (dist > 226) continue;
    const ang = Math.atan2(ly - cy, lx - cx) + (rnd() - 0.5) * 1.1;
    const len = 13 + rnd() * 14;
    const wid = len * (0.34 + rnd() * 0.14);
    const shade = 0.62 + (dist / 240) * 0.14 + (rnd() - 0.5) * 0.08;
    drawLeaf(lx, ly, len, wid, ang, shade, 0.96);
  }

  // 3. 中层丰盈主叶簇（聚落式分布，自然留出枝间透气缝隙）
  for (let i = 0; i < 255; i++) {
    const t = twigTips[Math.floor(rnd() * twigTips.length)];
    const jitter = 10 + rnd() * 56;
    const ja = rnd() * Math.PI * 2;
    const lx = t.x + Math.cos(ja) * jitter;
    const ly = t.y + Math.sin(ja) * jitter;
    const dist = Math.hypot(lx - cx, ly - cy);
    if (dist > 236) continue;
    const ang = Math.atan2(ly - cy, lx - cx) + (rnd() - 0.5) * 0.95;
    const len = 12 + rnd() * 15;
    const wid = len * (0.32 + rnd() * 0.15);
    const shade = 0.78 + (dist / 245) * 0.16 + (rnd() - 0.5) * 0.09;
    drawLeaf(lx, ly, len, wid, ang, shade, 0.98);
  }

  // 4. 外缘迎光尖叶（形成逼真锯齿树冠剪影与阳光高光碎叶）
  for (let i = 0; i < 165; i++) {
    const a = rnd() * Math.PI * 2;
    const dist = 128 + rnd() * 104;
    // 用 5 瓣有机波浪调制半径，形成自然蓬松外轮廓而非正圆
    const lobe = 0.86 + 0.16 * Math.sin(a * 5.0 + 0.7) + 0.09 * Math.cos(a * 8.0 - 0.4);
    const r = dist * lobe;
    if (r > 240) continue;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const ang = a + (rnd() - 0.5) * 0.85;
    const len = 10 + rnd() * 13;
    const wid = len * (0.30 + rnd() * 0.13);
    const shade = 0.88 + rnd() * 0.12;
    drawLeaf(lx, ly, len, wid, ang, shade, 0.99);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = isMobile ? 2 : 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 重构 leafClusterGeo：以多向交叉微拱形枝叶簇扇面取代 320 面实心二十面体球壳。
 * - 桌面 7 片 × 8 三角面 = 56 面（比原 320 面省 82%）；手机 5 片 × 8 面 = 40 面（省 50%）。
 * - 统一把法线平滑重定向为球心外向法线，消除交叉面片接缝黑影，光照如真树冠般圆润通透。
 * - 顶部保留横向微拱穹顶扇面，保证冬季雪帽 snow-audit.js 射线 100% 稳定命中！
 */
export function buildRealismCanopyGeo(isMobile = false) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  // 添加一张带 2×2 轻微外拱曲面的枝叶扇面，并支持任意局部偏移与旋转
  function pushCurvedCard({ w = 2.08, h = 2.08, arch = 0.24, ox = 0, oy = 0, oz = 0, rx = 0, ry = 0, rz = 0 }) {
    const euler = new THREE.Euler(rx, ry, rz, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(euler);
    const v = new THREE.Vector3();
    const baseIdx = positions.length / 3;
    const seg = 2;

    for (let iy = 0; iy <= seg; iy++) {
      const fy = iy / seg; // 0..1
      const ly = (fy - 0.5) * h;
      for (let ix = 0; ix <= seg; ix++) {
        const fx = ix / seg; // 0..1
        const lx = (fx - 0.5) * w;
        const dx = fx - 0.5;
        const dy = fy - 0.5;
        // 中心向 +Z 微微拱起，边缘自然垂落，形成立体体积感
        const lz = arch * (1 - 2.6 * (dx * dx + dy * dy));
        v.set(lx, ly, lz).applyQuaternion(q);
        v.x += ox;
        v.y += oy;
        v.z += oz;
        positions.push(v.x, v.y, v.z);

        // 球心外向柔和法线（稍微偏上，避免树底全黑并营造蓬松球体积光照）
        const nx = v.x;
        const ny = v.y * 1.15 + 0.22;
        const nz = v.z;
        const nl = Math.hypot(nx, ny, nz) || 1;
        normals.push(nx / nl, ny / nl, nz / nl);
        uvs.push(fx, fy);
      }
    }

    const row = seg + 1;
    for (let iy = 0; iy < seg; iy++) {
      for (let ix = 0; ix < seg; ix++) {
        const a = baseIdx + iy * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  // 1) 冠顶微拱穹顶叶簇（兼顾俯视丰盈度与冬雪审计 100% 射线命中）
  pushCurvedCard({ w: 2.12, h: 2.12, arch: 0.28, oy: 0.28, rx: -Math.PI * 0.5, ry: 0.35 });

  // 2) 中下层环向立交斜叶簇（错落倾角，360° 任意角度无单薄纸片感）
  const ringCount = isMobile ? 4 : 6;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2 + 0.22;
    const tilt = (i % 2 === 0 ? 0.36 : -0.30);
    const radOff = 0.26;
    pushCurvedCard({
      w: 2.14,
      h: 2.02,
      arch: 0.26,
      ox: Math.cos(a) * radOff,
      oy: (i % 2 === 0 ? 0.08 : -0.06),
      oz: Math.sin(a) * radOff,
      rx: tilt,
      ry: a + Math.PI * 0.5,
      rz: (i % 3 - 1) * 0.14,
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}

// 共享气候 Uniforms（每帧轻量更新一次，全部写实材质共享）
const GLSL_NOISE_HELPERS = `
float pxHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float pxNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = pxHash(i);
  float b = pxHash(i + vec2(1.0, 0.0));
  float c = pxHash(i + vec2(0.0, 1.0));
  float d = pxHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
`;

function enhanceMaterial(mat, kind, uniforms, seen) {
  if (!mat || !mat.isMeshStandardMaterial || seen.has(mat)) return false;
  seen.add(mat);

  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  mat.customProgramCacheKey = () => `${prevKey}|px_v41_${kind}`;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    // 1. 顶点着色器：传递世界坐标与世界法线；树冠与芦苇加轻微自然微风叶颤
    let vs = `varying vec3 vPxWorldPos; varying vec3 vPxWorldNorm;
uniform float uPxTime; uniform float uPxWind; uniform vec4 uPxSeason;
` + shader.vertexShader;

    if (kind === 'foliage' || kind === 'reed') {
      vs = vs.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec4 pxW0 = modelMatrix * vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            pxW0 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          #endif
          float swayAmt = ${kind === 'reed' ? 'clamp(position.y, 0.0, 1.5) * 0.14' : 'max(0.0, position.y + 0.35) * 0.045'};
          float phase = pxW0.x * 0.38 + pxW0.z * 0.33 + uPxTime * (1.85 + uPxWind * 2.4);
          transformed.x += sin(phase) * swayAmt * (0.35 + uPxWind * 1.15);
          transformed.z += cos(phase * 0.87) * swayAmt * (0.28 + uPxWind * 0.95);
        }`
      );
    }

    vs = vs.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {
        vec4 pxWp = vec4(transformed, 1.0);
        vec3 pxWn = normal;
        #ifdef USE_INSTANCING
          pxWp = instanceMatrix * pxWp;
          pxWn = mat3(instanceMatrix) * pxWn;
        #endif
        pxWp = modelMatrix * pxWp;
        pxWn = normalize(mat3(modelMatrix) * pxWn);
        vPxWorldPos = pxWp.xyz;
        vPxWorldNorm = pxWn;
      }`
    );
    shader.vertexShader = vs;

    // 2. 片元着色器按材质类别分流注入（零新增纹理，全纯数学写实）
    let fs = `varying vec3 vPxWorldPos; varying vec3 vPxWorldNorm;
uniform float uPxTime; uniform float uPxWind; uniform float uPxNight; uniform float uPxRain;
uniform vec4 uPxSeason; uniform vec3 uPxSunDir; uniform vec3 uPxSunCol; uniform vec3 uPxFogCol;
${GLSL_NOISE_HELPERS}
` + shader.fragmentShader;

    if (kind === 'foliage' || kind === 'reed') {
      // 树冠/芦苇：顶亮底荫微 AO + 迎阳暖绿次表面透光 SSS + 雷雨微湿暗润
      fs = fs.replace(
        '#include <opaque_fragment>',
        `{
          vec3 wN = normalize(vPxWorldNorm);
          float topLight = clamp(wN.y * 0.5 + 0.5, 0.0, 1.0);
          float sunSide = clamp(dot(wN, normalize(uPxSunDir)) * 0.5 + 0.5, 0.0, 1.0);
          float sss = pow(sunSide, 2.0) * (0.42 + 0.58 * topLight) * (1.0 - uPxRain * 0.65) * (1.0 - uPxNight * 0.85);
          // 顶部受光轻透，树肚底荫加深，消除塑料扁平感
          float aoShade = mix(0.76, 1.08, topLight);
          outgoingLight *= aoShade * (1.0 - uPxRain * 0.12);
          outgoingLight += diffuseColor.rgb * uPxSunCol * (0.16 * sss + 0.05 * topLight * (1.0 - uPxNight * 0.75));
        }
        #include <opaque_fragment>`
      );
    } else if (kind === 'hill') {
      // 凤凰山脉与丘陵：多频有机草甸斑驳 + 坡面川中红砂岩/青灰裸岩与深绿湿苔自动显露
      fs = fs.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec2 hp = vPxWorldPos.xz;
          float nLarge = pxNoise(hp * 0.028);
          float nMid   = pxNoise(hp * 0.13 + vec2(17.3, 9.1));
          float nFine  = pxNoise(hp * 0.68);
          // 草甸深浅有机明暗斑驳（彻底告别光滑单色山皮）
          vec3 lush = diffuseColor.rgb * vec3(0.70, 0.94, 0.72);
          vec3 warm = diffuseColor.rgb * vec3(1.16, 1.06, 0.76);
          vec3 meadow = mix(lush, warm, smoothstep(0.26, 0.76, nLarge * 0.60 + nMid * 0.40));
          // 按坡度自动切出川中红砂岩岩层与湿润深青苔（冬雪自动覆霜柔化）
          float slope = 1.0 - clamp(abs(vPxWorldNorm.y), 0.0, 1.0);
          float rockMask = smoothstep(0.11, 0.34, slope + (nMid - 0.46) * 0.18) * (1.0 - uPxSeason.z * 0.58);
          vec3 redSandstone = mix(vec3(0.50, 0.36, 0.27), vec3(0.35, 0.37, 0.33), nMid);
          vec3 mossyRock = mix(redSandstone, vec3(0.22, 0.36, 0.20), smoothstep(0.40, 0.74, nLarge));
          vec3 col = mix(meadow, mossyRock, rockMask * 0.78);
          col *= (0.90 + 0.18 * nFine);
          // 雷雨时山体土石与林地略加深湿润
          col *= (1.0 - uPxRain * 0.18);
          diffuseColor.rgb = col;
        }`
      );
    } else if (kind === 'grass') {
      // 四级台地草坪 & 15 片绿草斜坡护坎：三频有机草斑 + 坡坎微土石纹理 + 雷雨润湿
      fs = fs.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec2 gp = vPxWorldPos.xz;
          float nLarge = pxNoise(gp * 0.052);
          float nMid   = pxNoise(gp * 0.24 + vec2(11.7, 23.4));
          float nFine  = pxNoise(gp * 1.10);
          float grassiness = smoothstep(0.012, 0.09, diffuseColor.g - max(diffuseColor.r, diffuseColor.b) * 0.88);
          vec3 lush = diffuseColor.rgb * vec3(0.76, 0.96, 0.78);
          vec3 sunDry = diffuseColor.rgb * vec3(1.13, 1.04, 0.80);
          vec3 organic = mix(lush, sunDry, smoothstep(0.28, 0.74, nLarge * 0.62 + nMid * 0.38));
          vec3 col = mix(diffuseColor.rgb, organic, grassiness * 0.84);
          // 陡护坡浅露川中暖红砂土与青苔斑
          float slope = 1.0 - clamp(abs(vPxWorldNorm.y), 0.0, 1.0);
          float slopeSoil = smoothstep(0.18, 0.48, slope) * grassiness * (1.0 - uPxSeason.z * 0.62);
          vec3 soilMoss = mix(vec3(0.49, 0.38, 0.28), vec3(0.27, 0.41, 0.24), nMid);
          col = mix(col, soilMoss, slopeSoil * 0.54);
          col *= (0.92 + 0.16 * nFine) * (1.0 - uPxRain * 0.17);
          diffuseColor.rgb = col;
        }`
      );
    } else if (kind === 'road' || kind === 'asphalt' || kind === 'plaza') {
      const isAsphalt = kind === 'asphalt';
      const isPlaza = kind === 'plaza';
      // 校内花岗岩石材主干道/斜坡道/校前广场 + 校外学苑路/文星路沥青：颗粒接缝 + 雷雨/夜间湿润反光与水洼镜面
      fs = fs.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec2 rp = vPxWorldPos.xz;
          float rFine = pxNoise(rp * 2.4);
          float rPatch = pxNoise(rp * 0.16 + vec2(5.2, 13.7));
          float rPuddleN = pxNoise(rp * 0.095 + vec2(21.4, 3.8)) * 0.62 + rPatch * 0.38;
          float wear = 0.91 + 0.14 * rPatch + (rFine - 0.5) * 0.08;
          ${isAsphalt || isPlaza ? `
            // 沥青/花岗岩广场保留原有标线或石板纹，仅叠加自然微磨损
            diffuseColor.rgb *= wear;
          ` : `
            // 校内石材路面隐约大板拼缝与自然色差
            vec2 tile = rp / vec2(3.6, 4.4);
            vec2 edge = abs(fract(tile + 0.5) - 0.5);
            float seam = smoothstep(0.47, 0.498, max(edge.x, edge.y));
            float tileTone = 0.94 + 0.10 * pxHash(floor(tile));
            diffuseColor.rgb *= tileTone * wear * (1.0 - 0.15 * seam);
          `}
          // 冬雪路面微挂残霜
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.84), 0.24 * uPxSeason.z * smoothstep(0.35, 0.78, rPatch));
          // 雷雨湿润变深 + 不规则浅水洼清晰镜面暗区
          float puddle = smoothstep(0.45, 0.66, rPuddleN) * uPxRain;
          diffuseColor.rgb *= (1.0 - 0.36 * uPxRain - 0.22 * puddle);
        }`
      ).replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        {
          vec2 rp2 = vPxWorldPos.xz;
          float rPuddleN2 = pxNoise(rp2 * 0.095 + vec2(21.4, 3.8)) * 0.62 + pxNoise(rp2 * 0.16 + vec2(5.2, 13.7)) * 0.38;
          float wetRough = mix(0.26, 0.06, smoothstep(0.45, 0.66, rPuddleN2));
          roughnessFactor = mix(roughnessFactor, wetRough, max(uPxRain, uPxNight * 0.38));
        }`
      ).replace(
        '#include <opaque_fragment>',
        `{
          vec3 vDir = normalize(vViewPosition);
          float fres = pow(1.0 - clamp(abs(dot(vDir, normal)), 0.0, 1.0), 2.3);
          vec2 rp3 = vPxWorldPos.xz;
          float rPuddleN3 = pxNoise(rp3 * 0.095 + vec2(21.4, 3.8)) * 0.62 + pxNoise(rp3 * 0.16 + vec2(5.2, 13.7)) * 0.38;
          float puddle = smoothstep(0.45, 0.66, rPuddleN3);
          float wetAmt = uPxRain * (0.28 + 0.62 * puddle);
          vec3 wetSky = mix(uPxFogCol * 0.98, vec3(0.24, 0.34, 0.50), uPxNight);
          outgoingLight = mix(outgoingLight, wetSky, clamp(wetAmt * (0.22 + 0.78 * fres), 0.0, 0.76));
          // 夜间与雨夜路灯/教学楼暖黄灯火在湿润水洼路面上的柔和地面光晕反射
          float warmRefl = (uPxNight * 0.28 + uPxRain * (0.14 + 0.36 * uPxNight)) * (0.28 + 0.72 * fres) * (0.35 + 0.65 * puddle);
          outgoingLight += vec3(0.58, 0.40, 0.19) * warmRefl;
        }
        #include <opaque_fragment>`
      );
    }
    shader.fragmentShader = fs;
  };
  mat.needsUpdate = true;
  return true;
}

/**
 * 安装蓬溪中学 v41 全量写实着色器与 0 纹理水岸/山岩生态（须在 batchCampus 之后调用）。
 */
export function installCampusRealismV41({
  world,
  campus,
  gardenGroup,
  phoenixHill,
  getTerrainY,
  getHillHeight,
  plantAllowed,
  isMobile = false,
  seasonMats = [],
  skyUniforms,
}) {
  const uniforms = {
    uPxTime: { value: 0 },
    uPxWind: { value: 0.15 },
    uPxNight: { value: 0 },
    uPxRain: { value: 0 },
    uPxSeason: { value: new THREE.Vector4(0, 0, 0, 0) }, // x:spring y:autumn z:snow w:rain
    uPxSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.4).normalize() },
    uPxSunCol: { value: new THREE.Color(0xFFF4DA) },
    uPxFogCol: { value: new THREE.Color(0xD8E9F7) },
  };

  const seen = new Set();
  const stats = {
    foliageMats: 0,
    hillMats: 0,
    grassMats: 0,
    roadMats: 0,
    asphaltMats: 0,
    shoreRocks: 0,
    hillRocks: 0,
    reedBlades: 0,
    reedClusters: 0,
  };

  const applyOne = (mat, kind) => {
    if (!mat || !kind) return;
    if (enhanceMaterial(mat, kind, uniforms, seen)) {
      if (kind === 'foliage' || kind === 'reed') stats.foliageMats++;
      else if (kind === 'hill') stats.hillMats++;
      else if (kind === 'grass') stats.grassMats++;
      else if (kind === 'road' || kind === 'plaza') stats.roadMats++;
      else if (kind === 'asphalt') stats.asphaltMats++;
    }
  };

  // 1. 给季节切换材质数组全部预先注入对应写实着色器
  for (const { mat, kind } of seasonMats) {
    if (Array.isArray(mat)) mat.forEach((m) => applyOne(m, kind));
    else applyOne(mat, kind);
  }

  // 2. 遍历整个场景（含 batchCampus 克隆后的合批网格），按 userData.v41Kind 自动挂载写实着色器
  world.traverse((obj) => {
    if (!obj || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (m && m.userData && m.userData.v41Kind) {
        applyOne(m, m.userData.v41Kind);
      }
    }
  });

  // 3. 怀昔园跪象池水岸写实生态（湿润青苔水岸景石 + 52 丛尖叶水生芦苇/菖蒲，0 纹理合批，避让状元桥与碰撞区）
  const rnd = makeRand(410829);
  const dm = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  const reedMat = new THREE.MeshStandardMaterial({
    color: 0x5C844F,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  reedMat.userData.v41Kind = 'reed';
  applyOne(reedMat, 'reed');

  if (gardenGroup) {
    const wetRockGeo = new THREE.DodecahedronGeometry(0.68, 0);
    const wetRockMat = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.42, // 水线湿石带微润光泽
      metalness: 0.06,
      flatShading: true,
    });
    const mossCapMat = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.92,
      flatShading: true,
    });

    const shoreRockEntries = [];
    const shoreMossEntries = [];
    const reedEntries = [];
    const pondCx = -2.5, pondCz = 2.0, rx = 11.45 * 1.36, rz = 11.45 * 0.74;

    // 沿跪象池椭圆驳岸水线内外布置湿润景石与尖叶芦苇丛（避开东侧状元桥 x≈7.2 附近与西侧大假山）
    const totalSpots = isMobile ? 36 : 52;
    for (let i = 0; i < totalSpots; i++) {
      const a = (i / totalSpots) * Math.PI * 2 + (rnd() - 0.5) * 0.09;
      const sx = pondCx + Math.cos(a) * rx;
      const sz = pondCz + Math.sin(a) * rz;
      // 避开东颈状元桥桥台（x in [4.2..10.2]）、西畔三叠瀑布正下方以及东南观赏水景镜头廊道（防止前景巨丛芦苇遮挡视线）
      if (sx > 3.6 && sx < 10.6 && Math.abs(sz - 2.0) < 7.8) continue;
      if (sx < -10.5 && sz > 1.8 && sz < 6.8) continue;
      const inForegroundSight = sx > -5.5 && sx < 9.5 && sz > 6.2;

      // 每隔两处放一丛湿润岸石（略向池内探出 0.35m，紧贴水面）
      if (i % 2 === 0) {
        const inward = 0.955 + rnd() * 0.04;
        const bx = pondCx + Math.cos(a) * rx * inward;
        const bz = pondCz + Math.sin(a) * rz * inward;
        const sc = 0.52 + rnd() * 0.56;
        shoreRockEntries.push({
          x: bx, y: 0.29 + sc * 0.14, z: bz,
          rx: rnd() * 0.6, ry: rnd() * Math.PI * 2, rz: rnd() * 0.5,
          sx: sc * (1.1 + rnd() * 0.45), sy: sc * (0.48 + rnd() * 0.28), sz: sc * (0.95 + rnd() * 0.4),
          col: rnd() > 0.45 ? 0x52585B : 0x62655F,
        });
        if (rnd() < 0.65) {
          shoreMossEntries.push({
            x: bx, y: 0.36 + sc * 0.28, z: bz,
            rx: 0.1, ry: rnd() * Math.PI * 2, rz: 0.1,
            sx: sc * 0.68, sy: sc * 0.16, sz: sc * 0.62,
            col: rnd() > 0.5 ? 0x456F3A : 0x557E44,
          });
        }
      }

      // 尖叶水生芦苇 / 菖蒲簇（修剪至贴水自然高度 0.42–0.84m，东南观景廊道仅留低矮点缀，绝不遮挡画面）
      if (inForegroundSight && i % 3 !== 0) continue;
      const clusterIn = 0.96 + rnd() * 0.04;
      const cx0 = pondCx + Math.cos(a) * rx * clusterIn;
      const cz0 = pondCz + Math.sin(a) * rz * clusterIn;
      const blades = isMobile ? 4 : 5;
      stats.reedClusters++;
      for (let b = 0; b < blades; b++) {
        const ba = rnd() * Math.PI * 2;
        const br = rnd() * 0.28;
        const bh = (inForegroundSight ? 0.34 : 0.46) + rnd() * (inForegroundSight ? 0.22 : 0.38);
        reedEntries.push({
          x: cx0 + Math.cos(ba) * br,
          y: 0.27,
          z: cz0 + Math.sin(ba) * br,
          rx: (rnd() - 0.5) * 0.36,
          ry: rnd() * Math.PI * 2,
          rz: (rnd() - 0.5) * 0.36,
          sx: 0.052 + rnd() * 0.024,
          sy: bh,
          sz: 0.055,
          col: rnd() > 0.35 ? 0x628D52 : (rnd() > 0.5 ? 0x7AA262 : 0x4F7844),
        });
      }
    }

    if (shoreRockEntries.length) {
      const sRockIM = new THREE.InstancedMesh(wetRockGeo, wetRockMat, shoreRockEntries.length);
      shoreRockEntries.forEach((it, idx) => {
        dm.position.set(it.x, it.y, it.z);
        dm.rotation.set(it.rx, it.ry, it.rz);
        dm.scale.set(it.sx, it.sy, it.sz);
        dm.updateMatrix();
        sRockIM.setMatrixAt(idx, dm.matrix);
        sRockIM.setColorAt(idx, tmpCol.setHex(it.col));
      });
      sRockIM.instanceMatrix.needsUpdate = true;
      if (sRockIM.instanceColor) sRockIM.instanceColor.needsUpdate = true;
      sRockIM.receiveShadow = true;
      sRockIM.castShadow = false;
      gardenGroup.add(sRockIM);
      stats.shoreRocks = shoreRockEntries.length;
    }

    if (shoreMossEntries.length) {
      const sMossIM = new THREE.InstancedMesh(wetRockGeo, mossCapMat, shoreMossEntries.length);
      shoreMossEntries.forEach((it, idx) => {
        dm.position.set(it.x, it.y, it.z);
        dm.rotation.set(it.rx, it.ry, it.rz);
        dm.scale.set(it.sx, it.sy, it.sz);
        dm.updateMatrix();
        sMossIM.setMatrixAt(idx, dm.matrix);
        sMossIM.setColorAt(idx, tmpCol.setHex(it.col));
      });
      sMossIM.instanceMatrix.needsUpdate = true;
      if (sMossIM.instanceColor) sMossIM.instanceColor.needsUpdate = true;
      sMossIM.receiveShadow = true;
      sMossIM.castShadow = false;
      gardenGroup.add(sMossIM);
    }

    if (reedEntries.length) {
      // 剑形尖叶芦苇单叶几何（底宽 0.85 → 顶收尖，原点在根部方便随风摇摆）
      const bladeGeo = new THREE.BufferGeometry();
      const bPos = new Float32Array([
        -0.45, 0.0, 0.0,
         0.45, 0.0, 0.0,
        -0.30, 0.56, 0.08,
         0.30, 0.56, 0.08,
         0.00, 1.00, 0.24,
      ]);
      bladeGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
      bladeGeo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
      bladeGeo.computeVertexNormals();

      const reedIM = new THREE.InstancedMesh(bladeGeo, reedMat, reedEntries.length);
      reedEntries.forEach((it, idx) => {
        dm.position.set(it.x, it.y, it.z);
        dm.rotation.set(it.rx, it.ry, it.rz);
        dm.scale.set(it.sx, it.sy, it.sz);
        dm.updateMatrix();
        reedIM.setMatrixAt(idx, dm.matrix);
        reedIM.setColorAt(idx, tmpCol.setHex(it.col));
      });
      reedIM.instanceMatrix.needsUpdate = true;
      if (reedIM.instanceColor) reedIM.instanceColor.needsUpdate = true;
      reedIM.receiveShadow = true;
      reedIM.castShadow = false;
      gardenGroup.add(reedIM);
      stats.reedBlades = reedEntries.length;
    }
  }

  // 4. 凤凰山坡脚与高台护坡川中红砂岩/青灰裸岩景石与苔藓（0 新增纹理 InstancedMesh 合批）
  if (phoenixHill && typeof getHillHeight === 'function') {
    const hillRockGeo = new THREE.DodecahedronGeometry(0.85, 0);
    const hillRockMat = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.94,
      flatShading: true,
    });
    const hillRocks = [];
    const anchors = [
      // 凤凰山登山石阶两侧 & 勤政楼后坡脚
      [42, -118, 8], [66, -118, 8], [40, -138, 7], [68, -138, 7],
      // 天象馆与文昌A北坡脚
      [-8, -128, 7], [-46, -132, 7],
      // 沁馨苑后山坡脚与西麓丘陵脚
      [-145, -166, 8], [-220, -162, 7], [-278, -60, 7], [-282, 42, 7],
    ];
    const ratio = isMobile ? 0.55 : 1.0;
    for (const [ax, az, cnt] of anchors) {
      const n = Math.max(3, Math.round(cnt * ratio));
      for (let k = 0; k < n; k++) {
        const rx = ax + (rnd() - 0.5) * 24;
        const rz = az + (rnd() - 0.5) * 18;
        if (Math.hypot(rx - 54, rz + 152) < 9.0) continue; // 避开山顶八角亭
        if (Math.abs(rx - 54) < 5.2 && rz > -152 && rz < -102) continue; // 避开登山石阶
        if (typeof plantAllowed === 'function' && !plantAllowed(rx, rz, 0.7)) continue;
        const ry = getHillHeight(rx, rz);
        if (ry < 2.2) continue;
        const sc = 0.65 + rnd() * 1.15;
        hillRocks.push({
          x: rx, y: ry + sc * 0.16 - 0.12, z: rz,
          rx: rnd() * 1.2, ry: rnd() * Math.PI * 2, rz: rnd() * 1.0,
          sx: sc * (1.15 + rnd() * 0.55), sy: sc * (0.55 + rnd() * 0.35), sz: sc * (0.95 + rnd() * 0.48),
          col: rnd() > 0.45 ? 0x8D6E59 : (rnd() > 0.5 ? 0x727774 : 0x62735B), // 川中红砂岩 + 青灰岩 + 苔岩
        });
      }
    }
    if (hillRocks.length) {
      const hRockIM = new THREE.InstancedMesh(hillRockGeo, hillRockMat, hillRocks.length);
      hillRocks.forEach((it, idx) => {
        dm.position.set(it.x, it.y, it.z);
        dm.rotation.set(it.rx, it.ry, it.rz);
        dm.scale.set(it.sx, it.sy, it.sz);
        dm.updateMatrix();
        hRockIM.setMatrixAt(idx, dm.matrix);
        hRockIM.setColorAt(idx, tmpCol.setHex(it.col));
      });
      hRockIM.instanceMatrix.needsUpdate = true;
      if (hRockIM.instanceColor) hRockIM.instanceColor.needsUpdate = true;
      hRockIM.receiveShadow = true;
      hRockIM.castShadow = false;
      phoenixHill.add(hRockIM);
      stats.hillRocks = hillRocks.length;
    }
  }

  return {
    uniforms,
    stats,
    setSeason(season) {
      // 芦苇随四季变色：春夏翠绿、金秋暖黄、冬雪枯苇
      if (season === 'autumn') reedMat.color.setHex(0xC29A48);
      else if (season === 'winter') reedMat.color.setHex(0x9C927E);
      else if (season === 'spring') reedMat.color.setHex(0x6C9A58);
      else reedMat.color.setHex(0x58844C);
    },
    update({ nowSec, weatherMode, nightK, fogCol }) {
      const isSpring = weatherMode === 'blossom' ? 1 : 0;
      const isAutumn = weatherMode === 'autumn' ? 1 : 0;
      const isSnow = weatherMode === 'snow' ? 1 : 0;
      const isRain = weatherMode === 'rain' ? 1 : 0;
      uniforms.uPxTime.value = nowSec;
      uniforms.uPxWind.value = isRain ? 1.0 : (isSnow ? 0.35 : 0.22);
      uniforms.uPxNight.value = nightK;
      uniforms.uPxRain.value = isRain;
      uniforms.uPxSeason.value.set(isSpring, isAutumn, isSnow, isRain);
      if (skyUniforms) {
        uniforms.uPxSunDir.value.copy(skyUniforms.uSunDir.value);
        uniforms.uPxSunCol.value.copy(skyUniforms.uSunCol.value);
      }
      if (fogCol) uniforms.uPxFogCol.value.copy(fogCol);
    },
    getState() {
      return {
        version: 'v41',
        extraTextures: 0,
        ...stats,
        rainUniform: Number(uniforms.uPxRain.value.toFixed(2)),
        nightUniform: Number(uniforms.uPxNight.value.toFixed(2)),
      };
    },
  };
}
