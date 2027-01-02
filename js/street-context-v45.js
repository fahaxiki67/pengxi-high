// 蓬溪中学 · 时光影集 v45 学苑路周边街区、蓬溪城东天际线剪影与校园生活烟火气微景（严格 0 新增 WebGL 纹理，全部 InstancedMesh/纯色共享材质合批）
import * as THREE from 'three';

const _m4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3();
const _euler = new THREE.Euler();
const _col = new THREE.Color();

function addInstancedBoxes(parent, items, matOpts = {}) {
  if (!items.length) return null;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, ...matOpts });
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  mesh.castShadow = Boolean(matOpts.castShadow);
  mesh.receiveShadow = matOpts.receiveShadow !== false;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _pos.set(it.x, it.y, it.z);
    _euler.set(it.rx || 0, it.ry || 0, it.rz || 0);
    _quat.setFromEuler(_euler);
    _scl.set(it.w, it.h, it.d);
    _m4.compose(_pos, _quat, _scl);
    mesh.setMatrixAt(i, _m4);
    _col.setHex(it.color != null ? it.color : 0xD8D2C6);
    mesh.setColorAt(i, _col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  parent.add(mesh);
  return mesh;
}

function addInstancedCyls(parent, items, matOpts = {}, seg = 8) {
  if (!items.length) return null;
  const geo = new THREE.CylinderGeometry(0.5, 0.5, 1, seg);
  const mat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, ...matOpts });
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _pos.set(it.x, it.y, it.z);
    _euler.set(it.rx || 0, it.ry || 0, it.rz || 0);
    _quat.setFromEuler(_euler);
    _scl.set(it.r * 2, it.h, it.r * 2);
    _m4.compose(_pos, _quat, _scl);
    mesh.setMatrixAt(i, _m4);
    _col.setHex(it.color != null ? it.color : 0x8A9498);
    mesh.setColorAt(i, _col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  parent.add(mesh);
  return mesh;
}

export function installStreetAndCampusLifeV45(ctx) {
  const {
    campus,
    getGroundY,
    isWalkBlocked,
    buildingDoors = [],
    Y_PLAZA = 2.35,
    Y_AUX = 9.00,
    Y_LIFE = 14.20,
    GROUND_Y = 0.55,
  } = ctx;

  const root = new THREE.Group();
  root.name = 'streetContextV45';
  root.userData.noBatch = true;
  campus.add(root);

  const solidBoxes = [];
  const glassBoxes = [];
  const nightGlowBoxes = [];
  const skylineBoxes = [];
  const cylItems = [];
  const laundryBoxes = [];
  const groundProps = []; // 记录地面新增物体中心用于门斗净空与零侵入体检

  const pushGroundProp = (name, x, z, radius = 1.2) => {
    groundProps.push({ name, x, z, radius });
  };

  // =========================================================================
  // 一、学苑路生活配套设施：公交站台（南北两处安全退让区）+ 沿街铁艺栏杆 + 斑马线提示立牌
  // =========================================================================
  const busStops = [
    { name: '蓬溪中学公交站(北)', x: 192.6, z: -77.5, ry: -Math.PI / 2 },
    { name: '蓬溪中学公交站(南)', x: 160.6, z: 24.5,  ry: Math.PI / 2 },
  ];
  for (const bs of busStops) {
    const gy = getGroundY(bs.x, bs.z);
    const cos = Math.cos(bs.ry), sin = Math.sin(bs.ry);
    const toW = (lx, ly, lz) => ({
      x: bs.x + lx * cos + lz * sin,
      y: gy + ly,
      z: bs.z - lx * sin + lz * cos,
    });
    // 站台青灰地基石阶
    const pBase = toW(0, 0.08, 0);
    solidBoxes.push({ ...pBase, w: 6.4, h: 0.16, d: 2.1, ry: bs.ry, color: 0xD2CCC0 });
    // 候车棚顶部青黛雨棚
    const pRoof = toW(0, 2.72, 0.08);
    solidBoxes.push({ ...pRoof, w: 6.2, h: 0.16, d: 2.15, ry: bs.ry, color: 0x264B52 });
    // 3 根青黛钢柱
    for (const lx of [-2.75, 0, 2.75]) {
      const pCol = toW(lx, 1.38, -0.78);
      solidBoxes.push({ ...pCol, w: 0.14, h: 2.6, d: 0.14, ry: bs.ry, color: 0x264B52 });
    }
    // 透明候车玻璃背板 + 线路灯箱框
    const pGlass = toW(0, 1.48, -0.76);
    glassBoxes.push({ ...pGlass, w: 5.3, h: 1.95, d: 0.08, ry: bs.ry, color: 0xA8CCD4 });
    const pSign = toW(2.0, 1.55, -0.68);
    solidBoxes.push({ ...pSign, w: 1.05, h: 1.35, d: 0.10, ry: bs.ry, color: 0xF5F1E8 });
    nightGlowBoxes.push({ ...toW(2.0, 1.55, -0.61), w: 0.92, h: 1.16, d: 0.04, ry: bs.ry, color: 0xFFE6A8 });
    // 木条候车长凳
    const pBench = toW(-0.7, 0.48, -0.30);
    solidBoxes.push({ ...pBench, w: 3.0, h: 0.10, d: 0.48, ry: bs.ry, color: 0x9C6B49 });
    for (const bx of [-1.8, 0.4]) {
      solidBoxes.push({ ...toW(bx, 0.24, -0.30), w: 0.10, h: 0.44, d: 0.42, ry: bs.ry, color: 0x39454B });
    }
    // 2 位低模月假等车同学微景（带背包）
    for (const [idx, lx] of [[-1.35], [0.05]].entries()) {
      const shirt = idx === 0 ? 0x457396 : 0xEFECE4;
      solidBoxes.push({ ...toW(lx, 0.45, 0.02), w: 0.30, h: 0.52, d: 0.24, ry: bs.ry, color: 0x263242 });
      solidBoxes.push({ ...toW(lx, 0.94, -0.04), w: 0.36, h: 0.52, d: 0.22, ry: bs.ry, color: shirt });
      solidBoxes.push({ ...toW(lx, 1.34, -0.04), w: 0.24, h: 0.24, d: 0.24, ry: bs.ry, color: 0xF0C9A6 });
      solidBoxes.push({ ...toW(lx, 1.44, -0.04), w: 0.26, h: 0.10, d: 0.26, ry: bs.ry, color: 0x231E1C });
    }
    pushGroundProp(bs.name, bs.x, bs.z, 3.0);
  }

  // 沿街铁艺防护栏（学苑路西侧与东侧安全路缘，精准避开校门/斑马线/零食有鸣/医院大门）
  const fenceSegs = [
    { x: 162.8, z0: -116, z1: -66 },
    { x: 162.8, z0: -26,  z1: 16 },
    { x: 162.8, z0: 32,   z1: 120 },
    { x: 194.2, z0: -116, z1: -84 },
    { x: 194.2, z0: 22,   z1: 120 },
  ];
  for (const seg of fenceSegs) {
    const len = seg.z1 - seg.z0;
    const midZ = (seg.z0 + seg.z1) * 0.5;
    const gy = getGroundY(seg.x, midZ);
    // 顶部与底部双横杆
    solidBoxes.push({ x: seg.x, y: gy + 0.92, z: midZ, w: 0.08, h: 0.07, d: len, color: 0x3D4C52 });
    solidBoxes.push({ x: seg.x, y: gy + 0.26, z: midZ, w: 0.08, h: 0.06, d: len, color: 0x3D4C52 });
    const count = Math.max(2, Math.floor(len / 3.8));
    for (let i = 0; i <= count; i++) {
      const pz = seg.z0 + (len * i) / count;
      solidBoxes.push({ x: seg.x, y: gy + 0.52, z: pz, w: 0.10, h: 1.04, d: 0.10, color: 0x2F3D42 });
    }
  }

  // 斑马线礼让提示立牌（安全路缘）
  for (const [sx, sz] of [[163.2, -62.5], [163.2, -29.5], [193.6, -67.2], [193.6, -27.5]]) {
    const gy = getGroundY(sx, sz);
    cylItems.push({ x: sx, y: gy + 1.35, z: sz, r: 0.05, h: 2.7, color: 0x6F7D82 });
    solidBoxes.push({ x: sx, y: gy + 2.55, z: sz, w: 0.10, h: 0.68, d: 0.68, color: 0x1E5A8A });
    solidBoxes.push({ x: sx + (sx > 180 ? -0.06 : 0.06), y: gy + 2.55, z: sz, w: 0.03, h: 0.44, d: 0.44, color: 0xF5F1E8 });
  }

  // =========================================================================
  // 二、学苑路东侧街对面过渡街区与中性通用临街小铺（零食有鸣北 & 综合医院南延伸）
  // =========================================================================
  const shopDefs = [
    // 零食有鸣北延伸（z: -124 .. -72）
    { x: 211, z: -84,  w: 19, h: 9.2,  d: 18, wall: 0xEAE3D5, fascia: 0x2B5B64, win: 0x6E8FA0 }, // 校园书店
    { x: 211, z: -104, w: 19, h: 8.6,  d: 18, wall: 0xE5DDD0, fascia: 0x3D6A8A, win: 0x6A899C }, // 文具画材铺
    { x: 211, z: -124, w: 19, h: 10.4, d: 18, wall: 0xECE5D8, fascia: 0xB85D3B, win: 0x7691A0 }, // 早餐面馆
    // 综合医院南延伸（z: 26 .. 148）
    { x: 211, z: 32,   w: 19, h: 9.4,  d: 20, wall: 0xECE6DA, fascia: 0xB86A3E, win: 0x6E8B9B }, // 校园复印/打印店
    { x: 211, z: 54,   w: 19, h: 10.8, d: 20, wall: 0xE4DDD2, fascia: 0x457359, win: 0x6A899A }, // 鲜果饮品铺
    { x: 211, z: 76,   w: 19, h: 9.0,  d: 20, wall: 0xEAE2D6, fascia: 0x355C6E, win: 0x6F8EA0 }, // 社区百货
    { x: 211, z: 99,   w: 19, h: 11.4, d: 22, wall: 0xE2DBD0, fascia: 0xA85842, win: 0x6B8898 }, // 川味小餐馆
    { x: 211, z: 124,  w: 19, h: 12.2, d: 24, wall: 0xE8E1D5, fascia: 0x2F525E, win: 0x6C899A }, // 居民临街楼
    { x: 211, z: 150,  w: 19, h: 10.0, d: 22, wall: 0xE5DED2, fascia: 0x62735E, win: 0x6A8696 }, // 街角便民铺
  ];
  // 铺装东侧街区底板与人行道（无缝衔接学苑路东缘）
  solidBoxes.push({ x: 210, y: GROUND_Y - 0.14, z: -104, w: 30, h: 0.24, d: 64, color: 0xDCD5C8 });
  solidBoxes.push({ x: 210, y: GROUND_Y - 0.14, z: 92,   w: 30, h: 0.24, d: 152, color: 0xDCD5C8 });

  for (const sh of shopDefs) {
    // 建筑主体 + 女儿墙檐口
    solidBoxes.push({ x: sh.x, y: GROUND_Y + sh.h * 0.5, z: sh.z, w: sh.w, h: sh.h, d: sh.d, color: sh.wall });
    solidBoxes.push({ x: sh.x, y: GROUND_Y + sh.h + 0.22, z: sh.z, w: sh.w + 0.4, h: 0.44, d: sh.d + 0.4, color: 0xD2CBBF });
    // 一层朝西门头中性色带（面向学苑路 x = sh.x - sh.w/2）
    const fx = sh.x - sh.w * 0.5 - 0.18;
    solidBoxes.push({ x: fx, y: GROUND_Y + 3.45, z: sh.z, w: 0.36, h: 1.05, d: sh.d - 1.2, color: sh.fascia });
    // 一层挑檐雨棚 + 玻璃橱窗 + 夜间暖黄橱窗光晕
    solidBoxes.push({ x: fx - 0.45, y: GROUND_Y + 2.86, z: sh.z, w: 1.15, h: 0.14, d: sh.d - 1.0, color: 0xC9C2B6 });
    glassBoxes.push({ x: fx + 0.10, y: GROUND_Y + 1.45, z: sh.z, w: 0.12, h: 2.55, d: sh.d - 2.6, color: sh.win });
    nightGlowBoxes.push({ x: fx + 0.02, y: GROUND_Y + 1.45, z: sh.z, w: 0.08, h: 2.35, d: sh.d - 3.2, color: 0xFFD990 });
    // 贴地夜间柔和橱窗微反光池
    nightGlowBoxes.push({ x: fx - 1.4, y: GROUND_Y + 0.03, z: sh.z, w: 2.6, h: 0.02, d: sh.d - 3.8, color: 0xFFE3A3 });
    // 二/三层条状窗带
    const floors = sh.h >= 10.5 ? [5.4, 8.3] : [5.5];
    for (const fy of floors) {
      glassBoxes.push({ x: fx + 0.12, y: GROUND_Y + fy, z: sh.z, w: 0.10, h: 1.35, d: sh.d - 3.2, color: sh.win });
    }
  }

  // =========================================================================
  // 三、柔和城东与文星路南侧川中县城住宅剪影群 + 远山青绿延续带（治好“白海孤岛感”）
  // =========================================================================
  let seed = 45019;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const skyPalette = [0xC9D2D5, 0xD2CFC7, 0xC5CED3, 0xD6CCC2, 0xBFC9CE];
  // 东侧蓬溪城东剪影（x: 248..325, z: -190..215）
  for (let row = 0; row < 2; row++) {
    const bx = 256 + row * 38;
    for (let bz = -182; bz <= 206; bz += 26) {
      const h = 14 + rand() * 22 + row * 6;
      const w = 16 + rand() * 10;
      const d = 14 + rand() * 8;
      const col = skyPalette[Math.floor(rand() * skyPalette.length)];
      skylineBoxes.push({ x: bx + (rand() - 0.5) * 8, y: GROUND_Y + h * 0.5 - 0.5, z: bz + (rand() - 0.5) * 6, w, h, d, color: col });
    }
  }
  // 文星路南侧城景延续剪影（z: 224..268, x: -200..255）
  for (let bx = -190; bx <= 246; bx += 28) {
    const h = 12 + rand() * 18;
    const w = 16 + rand() * 9;
    const d = 14 + rand() * 7;
    const col = skyPalette[Math.floor(rand() * skyPalette.length)];
    skylineBoxes.push({ x: bx + (rand() - 0.5) * 6, y: GROUND_Y + h * 0.5 - 0.5, z: 234 + rand() * 24, w, h, d, color: col });
  }
  // 远景地面基色延续与东北/东南远山绿丘（消除低机位白海断边）
  const farGround = new THREE.Mesh(
    new THREE.PlaneGeometry(920, 820),
    new THREE.MeshLambertMaterial({ color: 0xD3DACB })
  );
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.set(45, GROUND_Y - 0.45, 20);
  farGround.receiveShadow = false;
  root.add(farGround);

  const hillGeo = new THREE.ConeGeometry(1, 1, 7);
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x8CA88B, transparent: true, opacity: 0.78 });
  const hillDefs = [
    [290, -230, 95, 34, 75],
    [355, -140, 88, 30, 92],
    [360, 40,   84, 26, 98],
    [340, 210,  96, 28, 86],
    [160, 295,  110, 26, 70],
    [-40, 305,  120, 28, 74],
    [-230, 290, 115, 32, 82],
  ];
  const hillInst = new THREE.InstancedMesh(hillGeo, hillMat, hillDefs.length);
  hillDefs.forEach(([hx, hz, rx, hy, rz], i) => {
    _pos.set(hx, GROUND_Y + hy * 0.42, hz);
    _quat.identity();
    _scl.set(rx, hy, rz);
    _m4.compose(_pos, _quat, _scl);
    hillInst.setMatrixAt(i, _m4);
  });
  hillInst.instanceMatrix.needsUpdate = true;
  root.add(hillInst);

  // =========================================================================
  // 四、五类有温度的蓬中校园生活烟火气微景（严格避让碰撞与 13 处门斗，0 新增纹理）
  // =========================================================================

  // 1) 三苑宿舍朝南/朝东阳台合批晾晒蓝白校服、T 恤与被褥（晴晾雨收！）
  const dormDefs = [
    { x: -232, z: -102, w: 44, d: 15.5, ry: 0.20 },        // 文凰居
    { x: -244, z: -12,  w: 82, d: 16.5, ry: Math.PI / 2 }, // 栖梧居
    { x: -216, z: 73,   w: 66, d: 16.5, ry: 0.22 },        // 文凤居
  ];
  const laundryPalette = [
    0x3B72A3, // 蓬中蓝白校服蓝
    0xF5F2EB, // 白衬衫/T恤
    0xE6C48B, // 暖米被褥
    0x5B8C7A, // 青绿运动衣
    0xD47B6A, // 暖橘被单
  ];
  for (const dm of dormDefs) {
    const cos = Math.cos(dm.ry), sin = Math.sin(dm.ry);
    const toDormW = (lx, ly, lz) => ({
      x: dm.x + lx * cos + lz * sin,
      y: Y_LIFE + ly,
      z: dm.z - lx * sin + lz * cos,
    });
    const bays = Math.max(4, Math.floor((dm.w - 6) / 7.5));
    for (let b = 0; b < bays; b++) {
      const bx = -dm.w / 2 + 5 + b * ((dm.w - 10) / Math.max(1, bays - 1));
      for (let fl = 1; fl < 6; fl++) {
        const fy = fl * 3.18 + 1.55;
        // 晾衣杆 + 校服/T恤/被褥错落晾晒（每层随机错位，呈现真实烟火气）
        const rodP = toDormW(bx, fy + 0.34, dm.d / 2 + 1.62);
        laundryBoxes.push({ ...rodP, w: 3.3, h: 0.05, d: 0.05, ry: dm.ry, color: 0x8A9399 });
        const clothCount = ((b + fl) % 3 === 0) ? 3 : 2;
        for (let c = 0; c < clothCount; c++) {
          const ox = (c - (clothCount - 1) * 0.5) * 0.96;
          const isQuilt = (b + fl + c) % 5 === 2;
          const col = laundryPalette[(b * 3 + fl + c) % laundryPalette.length];
          const cp = toDormW(bx + ox, fy - (isQuilt ? 0.14 : 0.06), dm.d / 2 + 1.66);
          laundryBoxes.push({
            ...cp,
            w: isQuilt ? 0.92 : 0.56,
            h: isQuilt ? 1.02 : 0.74,
            d: isQuilt ? 0.14 : 0.08,
            ry: dm.ry,
            color: col,
          });
        }
      }
    }
  }
  const laundryGroup = new THREE.Group();
  laundryGroup.name = 'dormLaundryV45';
  addInstancedBoxes(laundryGroup, laundryBoxes, { castShadow: false });
  root.add(laundryGroup);

  // 2) 文昌楼前安全绿地侧 & 德才广场北绿带边：校园宣传橱窗 / 校训光荣榜展栏
  const boardSpots = [
    { name: '文昌北侧校训展栏', x: 29.0, z: -63.0, ry: Math.PI / 2 },
    { name: '文昌南侧光荣榜橱窗', x: 29.0, z: -13.0, ry: Math.PI / 2 },
    { name: '德才广场北宣传橱窗', x: 96.0, z: -61.5, ry: 0 },
  ];
  for (const bd of boardSpots) {
    if (isWalkBlocked && isWalkBlocked(bd.x, bd.z, 0.3)) continue;
    const gy = getGroundY(bd.x, bd.z);
    const cos = Math.cos(bd.ry), sin = Math.sin(bd.ry);
    const toB = (lx, ly, lz) => ({ x: bd.x + lx * cos + lz * sin, y: gy + ly, z: bd.z - lx * sin + lz * cos });
    solidBoxes.push({ ...toB(-1.85, 1.25, 0), w: 0.14, h: 2.5, d: 0.14, ry: bd.ry, color: 0x1F4A52 });
    solidBoxes.push({ ...toB(1.85,  1.25, 0), w: 0.14, h: 2.5, d: 0.14, ry: bd.ry, color: 0x1F4A52 });
    solidBoxes.push({ ...toB(0, 2.56, 0),     w: 4.3,  h: 0.18, d: 0.72, ry: bd.ry, color: 0xB84A32 });
    solidBoxes.push({ ...toB(0, 1.52, 0),     w: 3.6,  h: 1.48, d: 0.18, ry: bd.ry, color: 0x1F4A52 });
    solidBoxes.push({ ...toB(0, 1.52, 0.10),  w: 3.3,  h: 1.26, d: 0.04, ry: bd.ry, color: 0xFCF9F2 });
    solidBoxes.push({ ...toB(-0.95, 1.56, 0.13), w: 0.85, h: 0.85, d: 0.02, ry: bd.ry, color: 0xB84A32 });
    solidBoxes.push({ ...toB(0.15,  1.56, 0.13), w: 0.85, h: 0.85, d: 0.02, ry: bd.ry, color: 0x2F6670 });
    solidBoxes.push({ ...toB(1.15,  1.56, 0.13), w: 0.65, h: 0.85, d: 0.02, ry: bd.ry, color: 0xD9A952 });
    pushGroundProp(bd.name, bd.x, bd.z, 2.0);
  }

  // 3) 篮球场与操场安全缓冲带：户外乒乓球台 × 2、单双杠、简易饮水台与休息条凳
  const pingPongSpots = [
    { name: '室外乒乓球台1', x: -120.5, z: 68.5 },
    { name: '室外乒乓球台2', x: -115.0, z: 68.5 },
  ];
  for (const pp of pingPongSpots) {
    const gy = getGroundY(pp.x, pp.z);
    // 蓝色台面 + 白色边线 + 球网 + 支架
    solidBoxes.push({ x: pp.x, y: gy + 0.76, z: pp.z, w: 1.54, h: 0.07, d: 2.74, color: 0x275D8A });
    solidBoxes.push({ x: pp.x, y: gy + 0.86, z: pp.z, w: 1.62, h: 0.15, d: 0.03, color: 0xF5F1E8 });
    solidBoxes.push({ x: pp.x, y: gy + 0.38, z: pp.z - 0.85, w: 1.1, h: 0.72, d: 0.12, color: 0x455359 });
    solidBoxes.push({ x: pp.x, y: gy + 0.38, z: pp.z + 0.85, w: 1.1, h: 0.72, d: 0.12, color: 0x455359 });
    pushGroundProp(pp.name, pp.x, pp.z, 1.5);
  }
  // 单双杠健身小品（篮球场北西安全缓冲区）
  {
    const gx = -126.5, gz = 69.0, gy = getGroundY(gx, gz);
    cylItems.push({ x: gx - 1.1, y: gy + 1.15, z: gz, r: 0.055, h: 2.3, color: 0xC4563E });
    cylItems.push({ x: gx + 1.1, y: gy + 1.15, z: gz, r: 0.055, h: 2.3, color: 0xC4563E });
    solidBoxes.push({ x: gx, y: gy + 2.25, z: gz, w: 2.25, h: 0.07, d: 0.07, color: 0xDCE2E6 });
    // 双杠
    for (const dx of [-1.2, 1.2]) {
      for (const dz of [2.4, 3.05]) {
        cylItems.push({ x: gx + dx, y: gy + 0.72, z: gz + dz, r: 0.045, h: 1.44, color: 0x265963 });
      }
    }
    solidBoxes.push({ x: gx, y: gy + 1.44, z: gz + 2.4,  w: 2.8, h: 0.07, d: 0.07, color: 0xE6DFD3 });
    solidBoxes.push({ x: gx, y: gy + 1.44, z: gz + 3.05, w: 2.8, h: 0.07, d: 0.07, color: 0xE6DFD3 });
    pushGroundProp('球场单双杠区', gx, gz + 1.4, 1.8);
  }
  // 操场边休息条凳与简易饮水台（田径场北看台安全退让外沿）
  {
    const bx = 46.0, bz = 35.5, gy = getGroundY(bx, bz);
    solidBoxes.push({ x: bx, y: gy + 0.48, z: bz, w: 2.6, h: 0.10, d: 0.52, color: 0x9C6B49 });
    solidBoxes.push({ x: bx - 1.0, y: gy + 0.24, z: bz, w: 0.12, h: 0.46, d: 0.46, color: 0x354348 });
    solidBoxes.push({ x: bx + 1.0, y: gy + 0.24, z: bz, w: 0.12, h: 0.46, d: 0.46, color: 0x354348 });
    // 简易饮水台
    solidBoxes.push({ x: bx + 2.6, y: gy + 0.52, z: bz, w: 0.68, h: 1.04, d: 0.56, color: 0xD8D4CC });
    solidBoxes.push({ x: bx + 2.6, y: gy + 1.08, z: bz, w: 0.60, h: 0.08, d: 0.48, color: 0x7A94A0 });
    pushGroundProp('操场饮水休憩点', bx + 1.2, bz, 1.8);
  }

  // 4) 怀昔园状元桥旁石板坪：青石圆桌石凳 + 临水木质赏鱼栏杆
  const stoneTables = [
    { name: '怀昔园青石桌凳(南1)', x: -104.5, z: -48.5 },
    { name: '怀昔园青石桌凳(南2)', x: -103.5, z: -42.5 },
  ];
  for (const st of stoneTables) {
    const gy = getGroundY(st.x, st.z);
    cylItems.push({ x: st.x, y: gy + 0.36, z: st.z, r: 0.24, h: 0.72, color: 0x8F989A });
    cylItems.push({ x: st.x, y: gy + 0.75, z: st.z, r: 0.72, h: 0.10, color: 0xA8B0B2 });
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      cylItems.push({ x: st.x + Math.cos(ang) * 1.12, y: gy + 0.23, z: st.z + Math.sin(ang) * 1.12, r: 0.23, h: 0.46, color: 0x99A1A3 });
    }
    pushGroundProp(st.name, st.x, st.z, 1.4);
  }
  // 怀昔园东池畔临水赏鱼木栏杆（避开状元桥中轴）
  for (const zRange of [[-67.5, -60.5], [-52.5, -45.5]]) {
    const len = zRange[1] - zRange[0];
    const mz = (zRange[0] + zRange[1]) * 0.5;
    const rx = -114.2;
    const gy = Y_AUX;
    solidBoxes.push({ x: rx, y: gy + 0.86, z: mz, w: 0.12, h: 0.08, d: len, color: 0x7A4E36 });
    solidBoxes.push({ x: rx, y: gy + 0.44, z: mz, w: 0.08, h: 0.06, d: len, color: 0x7A4E36 });
    for (let i = 0; i <= 3; i++) {
      solidBoxes.push({ x: rx, y: gy + 0.45, z: zRange[0] + (len * i) / 3, w: 0.12, h: 0.90, d: 0.12, color: 0x69422D });
    }
  }

  // 5) 教学区细节：自行车棚停车架导轨横梁层次
  for (const [rx, rz, len] of [[32.0, -76.5, 11.0], [-91.0, -18.5, 9.5]]) {
    const gy = getGroundY(rx, rz);
    solidBoxes.push({ x: rx, y: gy + 0.22, z: rz, w: 0.08, h: 0.08, d: len, color: 0x5E6C70 });
    for (let z = rz - len * 0.45; z <= rz + len * 0.45; z += 1.2) {
      solidBoxes.push({ x: rx, y: gy + 0.16, z, w: 0.42, h: 0.30, d: 0.05, color: 0x758489 });
    }
  }

  // 合批挂载全部 InstancedMesh（零新增纹理！）
  addInstancedBoxes(root, solidBoxes, { castShadow: false });
  addInstancedCyls(root, cylItems, {});
  addInstancedBoxes(root, glassBoxes, { transparent: true, opacity: 0.56, castShadow: false });
  const nightGlowMesh = addInstancedBoxes(root, nightGlowBoxes, {
    emissive: new THREE.Color(0xFFBE55),
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.72,
    castShadow: false,
  });
  if (nightGlowMesh) nightGlowMesh.visible = false;

  const skylineMesh = addInstancedBoxes(root, skylineBoxes, {
    transparent: true,
    opacity: 0.76,
    castShadow: false,
  });

  function update(weatherMode = 'sunny', isNight = false) {
    // 晴晾雨收：雷雨或冬雪自动收起三苑宿舍阳台晾晒校服与被褥，切回晴/春/秋 100% 恢复！
    const showLaundry = (weatherMode !== 'rain' && weatherMode !== 'snow');
    laundryGroup.visible = showLaundry;
    if (nightGlowMesh) nightGlowMesh.visible = Boolean(isNight);
    if (skylineMesh && skylineMesh.material) {
      skylineMesh.material.color.setHex(isNight ? 0x263544 : 0xFFFFFF);
    }
  }

  function audit() {
    let minDoorDist = 999;
    const doorViolations = [];
    for (const p of groundProps) {
      for (const dr of buildingDoors) {
        const d = Math.hypot(p.x - dr.x, p.z - dr.z);
        if (d < minDoorDist) minDoorDist = d;
        if (d < 4.5) doorViolations.push({ prop: p.name, door: dr.name, dist: Number(d.toFixed(2)) });
      }
    }
    return {
      totalGroundProps: groundProps.length,
      shopCount: shopDefs.length,
      skylineCount: skylineBoxes.length,
      laundryPieceCount: laundryBoxes.length,
      laundryVisible: laundryGroup.visible,
      nightGlowVisible: Boolean(nightGlowMesh && nightGlowMesh.visible),
      minDoorDist: Number(minDoorDist.toFixed(2)),
      doorViolations,
      extraTextures: 0,
    };
  }

  return {
    root,
    laundryGroup,
    update,
    audit,
  };
}
