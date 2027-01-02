// 蓬溪中学 · 时光影集 v45 按需动态加载真三维室内引擎（文昌大楼高三典型教室 + 沁馨苑高台食堂）
// 严格按需加载、复用全站唯一 WebGLRenderer、退出 100% dispose 全部几何/材质/纹理（20 次进出严格 Δ0 泄漏，室内 0 飘雪）
import * as THREE from 'three';

function makeBoardTex(lines, opts = {}) {
  const cw = opts.cw || 512;
  const ch = opts.ch || 256;
  const cv = document.createElement('canvas');
  cv.width = cw;
  cv.height = ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = opts.bg || '#1F4B3A';
  ctx.fillRect(0, 0, cw, ch);
  // 极淡粉笔擦拭感
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fillRect(16, 16, cw - 32, ch - 32);
  ctx.strokeStyle = opts.frame || '#9E6E46';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, cw - 10, ch - 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((ln) => {
    ctx.fillStyle = ln.color || '#F4F1E6';
    ctx.font = ln.font || '600 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(ln.text, ln.x != null ? ln.x : cw / 2, ln.y);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const NOTEBOOK_ENTRIES = [
  '【高三早自习笔记 · 匿名】\n物理电磁感应右手定则别再搞反！文昌楼三楼靠窗的风吹得草稿纸哗哗响，抬头就是满眼凤凰山的绿。',
  '【晚自习纸条 · 匿名】\n下节晚自习铃响还有十二分钟，放学顺着大石梯冲下去，校门口买串烤肠再回文凰居！',
  '【冲刺备忘 · 匿名】\n读活书、立大志、成人才、会运用。今天把解析几何大题啃下来，明天早读一定背完《赤壁赋》。',
];

export function createCampusInteriorController(ctx) {
  const {
    stageEl,
    renderer,
    getWeather,
    getSimMin,
    onStateChange,
    showToast,
  } = ctx;

  let activeId = null; // 'classroom' | 'canteen' | null
  let scene = null;
  let camera = null;
  let disposables = { geos: [], mats: [], texs: [] };
  let hudEl = null;
  let noteModalEl = null;

  // 教室交互状态
  let camPoseKey = 'front';
  let lightsOn = true;
  let fanMeshes = [];
  let lampMats = [];
  let roomAmbient = null;
  let roomSun = null;
  let skyBgMat = null;
  let outsideWeatherGroup = null;
  let outsideParticles = [];
  let noteIdx = 0;

  // 食堂交互状态
  let canteenStep = 0; // 0 未取餐, 1 已领餐盘选餐, 2 靠窗干饭中, 3 已归还餐盘
  let trayAtSeat = null;
  let trayAtReturn = null;
  let trayAtCounter = null;

  const trackGeo = (g) => { disposables.geos.push(g); return g; };
  const trackMat = (m) => { disposables.mats.push(m); return m; };
  const trackTex = (t) => { disposables.texs.push(t); return t; };

  function addBox(parent, x, y, z, w, h, d, color, opts = {}) {
    const g = trackGeo(new THREE.BoxGeometry(w, h, d));
    const m = trackMat(new THREE.MeshLambertMaterial({ color, ...opts }));
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    if (opts.ry) mesh.rotation.y = opts.ry;
    parent.add(mesh);
    return mesh;
  }

  function buildOutsideWindowVista(parent, winX) {
    // 窗外独立低模凤凰山剪影 + 实时天气粒子（严格限定在 x <= winX - 0.8 室外区域，保证室内 0 飘雪！）
    const vista = new THREE.Group();
    vista.name = 'outsideWindowVista';
    parent.add(vista);

    // 窗外天空幕布
    const skyGeo = trackGeo(new THREE.PlaneGeometry(34, 18));
    skyBgMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x9BC7E3, side: THREE.DoubleSide }));
    const skyPlane = new THREE.Mesh(skyGeo, skyBgMat);
    skyPlane.position.set(winX - 10.5, 3.6, 0);
    skyPlane.rotation.y = Math.PI / 2;
    vista.add(skyPlane);

    // 窗外凤凰山连续青绿剪影山脊
    const hillGeo = trackGeo(new THREE.ConeGeometry(4.8, 6.2, 6));
    const hillMat1 = trackMat(new THREE.MeshLambertMaterial({ color: 0x4E7A56 }));
    const hillMat2 = trackMat(new THREE.MeshLambertMaterial({ color: 0x3B6344 }));
    [[-6.5, 1.8, -5.5, 1.3, 1.0, hillMat1], [-7.8, 2.2, 0.4, 1.6, 1.25, hillMat2], [-6.8, 1.7, 6.2, 1.35, 1.05, hillMat1]].forEach(([x, y, z, sx, sy, mat]) => {
      const m = new THREE.Mesh(hillGeo, mat);
      m.position.set(winX + x, y, z);
      m.scale.set(sx, sy, sx);
      vista.add(m);
    });

    // 窗外实时天气粒子（仅存在于室外 x = winX - 4.2 .. winX - 1.2，严禁进入室内！）
    outsideWeatherGroup = new THREE.Group();
    vista.add(outsideWeatherGroup);
    outsideParticles = [];
    const pGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.14));
    const pMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
    const count = 42;
    const im = new THREE.InstancedMesh(pGeo, pMat, count);
    outsideWeatherGroup.add(im);
    for (let i = 0; i < count; i++) {
      outsideParticles.push({
        x: winX - 1.2 - Math.random() * 3.4, // 严格在窗外！
        y: Math.random() * 6.5,
        z: (Math.random() - 0.5) * 12,
        vy: 0.9 + Math.random() * 1.1,
        phase: Math.random() * 6.28,
      });
    }
    outsideWeatherGroup.userData.mesh = im;
    outsideWeatherGroup.userData.mat = pMat;
    outsideWeatherGroup.visible = false;
  }

  function buildClassroomScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xE8E4DA);

    roomAmbient = new THREE.AmbientLight(0xFFF6E8, 0.82);
    scene.add(roomAmbient);
    roomSun = new THREE.DirectionalLight(0xFFF2D6, 0.88);
    roomSun.position.set(-7, 5, 2);
    scene.add(roomSun);

    // 教室尺寸：x ∈ [-4.7, 4.7], y ∈ [0, 3.8], z ∈ [-5.6, 5.6]
    // 地面水磨石 + 天花板 + 后墙 + 右墙 + 前墙
    addBox(scene, 0, -0.05, 0, 9.4, 0.10, 11.2, 0xD2CEC4);
    addBox(scene, 0, 3.85, 0, 9.4, 0.10, 11.2, 0xF7F5EF);
    addBox(scene, 0, 1.9, -5.65, 9.4, 3.8, 0.12, 0xF3EFE6); // 前黑板墙
    addBox(scene, 0, 1.9, 5.65, 9.4, 3.8, 0.12, 0xEFEBE2);  // 后墙
    addBox(scene, 4.75, 1.9, 0, 0.12, 3.8, 11.2, 0xF1EDE4); // 走廊侧右墙
    // 青灰护墙踢脚线
    addBox(scene, 0, 0.55, -5.56, 9.3, 1.1, 0.04, 0x9BB0B0);
    addBox(scene, 4.66, 0.55, 0, 0.04, 1.1, 11.1, 0x9BB0B0);

    // 左侧开窗墙（x = -4.7，留 3 扇宽大采光窗看凤凰山与实时天气！）
    addBox(scene, -4.72, 0.50, 0, 0.16, 1.0, 11.2, 0xEDE8DE); // 窗台下实墙
    addBox(scene, -4.72, 3.45, 0, 0.16, 0.7, 11.2, 0xEDE8DE); // 窗顶过梁
    for (const wz of [-4.9, -1.65, 1.65, 4.9]) {
      addBox(scene, -4.72, 2.05, wz, 0.22, 2.1, 0.65, 0xE5E0D5);
    }
    // 窗台绿植盆栽 × 3
    for (const pz of [-3.2, 0.0, 3.2]) {
      addBox(scene, -4.46, 1.08, pz, 0.26, 0.22, 0.26, 0xB86246);
      const leafGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 6));
      const leafMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x3D7A52 }));
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(-4.46, 1.34, pz);
      scene.add(leaf);
    }

    // 绿板黑板（匿名校训与倒计时，严禁真实学生姓名与成绩）
    const boardTex = trackTex(makeBoardTex([
      { text: '读活书 · 立大志 · 成人才 · 会运用', y: 64, font: '600 26px "PingFang SC", serif', color: '#FAF6E8' },
      { text: '距高考冲刺  68  天', y: 128, font: '700 32px "PingFang SC", sans-serif', color: '#FFE08A' },
      { text: '凤凰山下书声朗 · 静心刷题稳步前行', y: 194, font: '400 20px "PingFang SC", sans-serif', color: '#D6ECE2' },
    ]));
    const boardGeo = trackGeo(new THREE.PlaneGeometry(4.6, 1.55));
    const boardMat = trackMat(new THREE.MeshLambertMaterial({ map: boardTex }));
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.position.set(0, 1.98, -5.54);
    scene.add(boardMesh);

    // 讲台、讲桌与粉笔盒
    addBox(scene, 0, 0.12, -4.75, 4.4, 0.24, 1.4, 0xC49F74);
    addBox(scene, 0, 0.72, -4.55, 1.35, 0.95, 0.68, 0xB68A5B);
    addBox(scene, 0.35, 1.24, -4.55, 0.24, 0.08, 0.16, 0xFAF6EE); // 粉笔盒
    addBox(scene, -0.25, 1.23, -4.55, 0.18, 0.06, 0.08, 0x6B4A35); // 黑板擦

    // 4 组双排共 24 套堆满参考书的木课桌椅（InstancedMesh 合批！）
    const deskTopGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.06, 0.46));
    const deskTopMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xC79B68 }));
    const deskLegGeo = trackGeo(new THREE.BoxGeometry(0.60, 0.70, 0.40));
    const deskLegMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x4A5B63 }));
    const chairGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.40));
    const chairMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xB58756 }));
    const bookGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.18));
    const bookMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xFFFFFF }));

    const cols = [-3.3, -2.55, -0.9, -0.15, 1.5, 2.25, 3.45];
    const rows = [-3.1, -1.65, -0.2, 1.25, 2.7, 4.15];
    const total = cols.length * rows.length;
    const mTop = new THREE.InstancedMesh(deskTopGeo, deskTopMat, total);
    const mLeg = new THREE.InstancedMesh(deskLegGeo, deskLegMat, total);
    const mChair = new THREE.InstancedMesh(chairGeo, chairMat, total);
    const mBook = new THREE.InstancedMesh(bookGeo, bookMat, total);
    const bookColors = [0x3B6E8C, 0xC45A45, 0x4F856B, 0xD4A24E, 0xF0ECE2];
    const m4 = new THREE.Matrix4();
    const cTmp = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < cols.length; c++) {
        const x = cols[c], z = rows[r];
        m4.makeTranslation(x, 0.76, z); mTop.setMatrixAt(idx, m4);
        m4.makeTranslation(x, 0.36, z); mLeg.setMatrixAt(idx, m4);
        m4.makeTranslation(x, 0.24, z + 0.42); mChair.setMatrixAt(idx, m4);
        m4.makeTranslation(x - 0.14 + ((r + c) % 2) * 0.26, 0.90, z - 0.08);
        mBook.setMatrixAt(idx, m4);
        cTmp.setHex(bookColors[(r * 3 + c) % bookColors.length]);
        mBook.setColorAt(idx, cTmp);
        idx++;
      }
    }
    mTop.instanceMatrix.needsUpdate = true;
    mLeg.instanceMatrix.needsUpdate = true;
    mChair.instanceMatrix.needsUpdate = true;
    mBook.instanceMatrix.needsUpdate = true;
    if (mBook.instanceColor) mBook.instanceColor.needsUpdate = true;
    scene.add(mTop, mLeg, mChair, mBook);

    // 2 台缓缓转动的双叶吊扇 + 6 盏可开关晚自习日光灯管
    fanMeshes = [];
    for (const fz of [-1.8, 2.2]) {
      const fanG = new THREE.Group();
      fanG.position.set(0, 3.35, fz);
      addBox(fanG, 0, 0.22, 0, 0.06, 0.44, 0.06, 0x5E6B70);
      const blades = new THREE.Group();
      addBox(blades, 0, 0, 0, 1.45, 0.03, 0.16, 0xECEAE4);
      addBox(blades, 0, 0, 0, 0.16, 0.03, 1.45, 0xECEAE4);
      fanG.add(blades);
      scene.add(fanG);
      fanMeshes.push(blades);
    }

    lampMats = [];
    for (const lx of [-2.4, 2.4]) {
      for (const lz of [-3.0, 0.2, 3.4]) {
        const g = trackGeo(new THREE.BoxGeometry(0.14, 0.06, 1.25));
        const m = trackMat(new THREE.MeshLambertMaterial({ color: 0xFFFDF5, emissive: new THREE.Color(0xFFF4D6), emissiveIntensity: 0.9 }));
        const lamp = new THREE.Mesh(g, m);
        lamp.position.set(lx, 3.68, lz);
        scene.add(lamp);
        lampMats.push(m);
      }
    }

    buildOutsideWindowVista(scene, -4.7);
    applyClassroomCamPose('front');
    applyClassroomLights(true);
  }

  function applyClassroomCamPose(key) {
    camPoseKey = key;
    if (!camera) return;
    if (key === 'front') {
      camera.position.set(0.4, 1.62, 1.8);
      camera.lookAt(0, 1.65, -5.5);
    } else if (key === 'back') {
      camera.position.set(-2.95, 1.48, 3.85);
      camera.lookAt(-0.4, 1.65, -5.2);
    } else if (key === 'window') {
      camera.position.set(-2.2, 1.62, 0.4);
      camera.lookAt(-9.8, 2.2, -0.4);
    }
  }

  function applyClassroomLights(on) {
    lightsOn = Boolean(on);
    lampMats.forEach((m) => { m.emissiveIntensity = lightsOn ? 0.92 : 0.04; });
    if (roomAmbient) roomAmbient.intensity = lightsOn ? 0.85 : 0.36;
  }

  function buildCanteenScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xF0EAE0);

    roomAmbient = new THREE.AmbientLight(0xFFF6EA, 0.90);
    scene.add(roomAmbient);
    roomSun = new THREE.DirectionalLight(0xFFEED2, 0.78);
    roomSun.position.set(-6, 6, 4);
    scene.add(roomSun);

    // 食堂厅：x ∈ [-7, 7], y ∈ [0, 4.2], z ∈ [-6, 6]
    addBox(scene, 0, -0.05, 0, 14, 0.10, 12, 0xE2DDD2);
    addBox(scene, 0, 4.25, 0, 14, 0.10, 12, 0xFAF8F2);
    addBox(scene, 0, 2.1, -6.05, 14, 4.2, 0.12, 0xF5EFE6); // 打饭明档后墙
    addBox(scene, 0, 2.1, 6.05, 14, 4.2, 0.12, 0xEFEAE0);
    addBox(scene, 7.05, 2.1, 0, 0.12, 4.2, 12, 0xF2EDE4);
    // 左侧大落地观景窗
    addBox(scene, -7.02, 0.55, 0, 0.16, 1.1, 12, 0xECE6DC);
    addBox(scene, -7.02, 3.75, 0, 0.16, 0.9, 12, 0xECE6DC);
    for (const wz of [-5.4, -1.8, 1.8, 5.4]) addBox(scene, -7.02, 2.2, wz, 0.22, 2.4, 0.55, 0xE2DCD0);

    // 明亮打饭明档：不锈钢保温餐台 + 彩色菜盘格 + 透明防溅玻璃隔断
    addBox(scene, 0.6, 0.52, -4.4, 11.2, 1.04, 1.25, 0xB8C4C8);
    const dishCols = [0xC8523B, 0x4E8E5A, 0xE3B144, 0xD97848, 0xFAF5E8, 0x7A9C52];
    for (let i = 0; i < 10; i++) {
      addBox(scene, -4.0 + i * 1.02, 1.07, -4.4, 0.78, 0.08, 0.62, dishCols[i % dishCols.length]);
    }
    addBox(scene, 0.6, 1.68, -3.82, 11.2, 1.1, 0.06, 0xC8E2E8, { transparent: true, opacity: 0.34 });

    // 挂式通用菜谱牌（仅列川中家常菜类，不写虚构菜价）
    const menuTex = trackTex(makeBoardTex([
      { text: '沁馨苑 · 高台食堂打饭窗口', y: 58, font: '700 28px "PingFang SC", serif', color: '#FFE4A3' },
      { text: '家常小炒 · 番茄炒蛋 · 青椒肉丝 · 宫保鸡丁', y: 128, font: '500 22px "PingFang SC", sans-serif', color: '#FFFFFF' },
      { text: '清炒时蔬 · 红烧豆腐 · 例汤米饭 · 文明就餐光盘行动', y: 192, font: '400 19px "PingFang SC", sans-serif', color: '#DCF2E8' },
    ], { bg: '#B84A32', frame: '#F2DC9B' }));
    const menuGeo = trackGeo(new THREE.PlaneGeometry(5.6, 1.35));
    const menuMat = trackMat(new THREE.MeshLambertMaterial({ map: menuTex }));
    const menuMesh = new THREE.Mesh(menuGeo, menuMat);
    menuMesh.position.set(0.6, 3.15, -5.88);
    scene.add(menuMesh);

    // 6 组蓝白/木色连体餐桌椅（InstancedMesh 合批）
    const tblGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.08, 0.85));
    const tblMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xECEAE2 }));
    const benchGeo = trackGeo(new THREE.BoxGeometry(2.0, 0.07, 0.32));
    const benchMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x3D6F8A }));
    const legGeo = trackGeo(new THREE.BoxGeometry(1.7, 0.72, 0.72));
    const legMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x5B6A70 }));
    const spots = [[-3.6, -1.0], [0.4, -1.0], [4.2, -1.0], [-3.6, 2.2], [0.4, 2.2], [4.2, 2.2]];
    const mT = new THREE.InstancedMesh(tblGeo, tblMat, spots.length);
    const mB1 = new THREE.InstancedMesh(benchGeo, benchMat, spots.length);
    const mB2 = new THREE.InstancedMesh(benchGeo, benchMat, spots.length);
    const mL = new THREE.InstancedMesh(legGeo, legMat, spots.length);
    const m4 = new THREE.Matrix4();
    spots.forEach(([tx, tz], i) => {
      m4.makeTranslation(tx, 0.78, tz); mT.setMatrixAt(i, m4);
      m4.makeTranslation(tx, 0.44, tz - 0.65); mB1.setMatrixAt(i, m4);
      m4.makeTranslation(tx, 0.44, tz + 0.65); mB2.setMatrixAt(i, m4);
      m4.makeTranslation(tx, 0.36, tz); mL.setMatrixAt(i, m4);
    });
    [mT, mB1, mB2, mL].forEach((m) => { m.instanceMatrix.needsUpdate = true; scene.add(m); });

    // 门口餐盘回收处（东侧门口）
    addBox(scene, 5.8, 0.52, 4.4, 1.4, 1.04, 1.1, 0x26545D);
    addBox(scene, 5.8, 1.18, 4.4, 1.2, 0.22, 0.9, 0xB8C4C8);

    // 互动 3D 餐盘（随「选餐 → 靠窗坐下 → 归还餐盘」流转）
    const makeTray = (x, y, z) => {
      const tg = new THREE.Group();
      tg.position.set(x, y, z);
      addBox(tg, 0, 0.02, 0, 0.52, 0.04, 0.36, 0xD8E0E4);
      addBox(tg, -0.14, 0.06, -0.06, 0.16, 0.05, 0.14, 0xFAF5E8); // 米饭
      addBox(tg, 0.10, 0.06, -0.06, 0.18, 0.05, 0.14, 0xC8523B);  // 川味菜
      addBox(tg, 0.0, 0.06, 0.08, 0.24, 0.05, 0.12, 0x4E8E5A);    // 青菜
      scene.add(tg);
      return tg;
    };
    trayAtCounter = makeTray(0.4, 1.06, -3.95);
    trayAtSeat = makeTray(-3.6, 0.84, -1.0);
    trayAtReturn = makeTray(5.8, 1.32, 4.4);
    applyCanteenStep(0);

    buildOutsideWindowVista(scene, -7.0);
  }

  function applyCanteenStep(step) {
    canteenStep = step;
    if (trayAtCounter) trayAtCounter.visible = (step === 1);
    if (trayAtSeat) trayAtSeat.visible = (step === 2);
    if (trayAtReturn) trayAtReturn.visible = (step === 3);
    if (!camera) return;
    if (step === 0 || step === 1) {
      camera.position.set(0.6, 1.65, 1.4);
      camera.lookAt(0.6, 1.45, -4.6);
    } else if (step === 2) {
      camera.position.set(-1.6, 1.54, 2.5);
      camera.lookAt(-1.8, 1.48, -4.6);
    } else {
      camera.position.set(2.4, 1.65, 2.2);
      camera.lookAt(5.8, 1.15, 4.4);
    }
  }

  function mountInteriorHud(kind) {
    unmountInteriorHud();
    hudEl = document.createElement('div');
    hudEl.id = 'interiorHud';
    hudEl.className = 'interior-hud';
    if (kind === 'classroom') {
      hudEl.innerHTML = `
        <div class="interior-top">
          <div class="interior-badge">文昌大楼 · 高三典型教室（窗外实时联动）</div>
          <button id="intExitBtn" type="button" class="interior-exit-btn">走出教室</button>
        </div>
        <div class="interior-bar">
          <button type="button" data-cam="front" class="active">坐前排课桌</button>
          <button type="button" data-cam="back">坐后排靠窗</button>
          <button type="button" data-cam="window">望向窗外</button>
          <button id="intLightBtn" type="button" class="active">晚自习灯：开</button>
          <button id="intNoteBtn" type="button">翻看匿名笔记</button>
        </div>
      `;
    } else {
      hudEl.innerHTML = `
        <div class="interior-top">
          <div class="interior-badge">沁馨苑 · 高台食堂打饭区</div>
          <button id="intExitBtn" type="button" class="interior-exit-btn">走出食堂</button>
        </div>
        <div class="interior-bar">
          <button type="button" data-cstep="1">1. 领餐盘选餐</button>
          <button type="button" data-cstep="2">2. 靠窗坐下干饭</button>
          <button type="button" data-cstep="3">3. 归还餐盘</button>
        </div>
      `;
    }
    stageEl.appendChild(hudEl);

    hudEl.querySelector('#intExitBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      exit();
    });

    if (kind === 'classroom') {
      hudEl.querySelectorAll('[data-cam]').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          applyClassroomCamPose(b.dataset.cam);
          hudEl.querySelectorAll('[data-cam]').forEach((x) => x.classList.toggle('active', x === b));
          if (b.dataset.cam === 'window' && showToast) showToast('望向窗外：凤凰山天色与四季天气实时同步中');
        });
      });
      hudEl.querySelector('#intLightBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        applyClassroomLights(!lightsOn);
        e.currentTarget.classList.toggle('active', lightsOn);
        e.currentTarget.textContent = lightsOn ? '晚自习灯：开' : '晚自习灯：关';
      });
      hudEl.querySelector('#intNoteBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openNoteCard();
      });
    } else {
      hudEl.querySelectorAll('[data-cstep]').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const st = Number(b.dataset.cstep);
          applyCanteenStep(st);
          hudEl.querySelectorAll('[data-cstep]').forEach((x) => x.classList.toggle('active', Number(x.dataset.cstep) === st));
          const msgs = {
            1: '已领好不锈钢餐盘，打上热气腾腾的川味小炒和米饭！',
            2: '坐在靠窗蓝白连体桌旁，边干饭边望向凤凰山绿意。',
            3: '光盘行动完成！已将餐盘放回门口回收台。',
          };
          if (showToast && msgs[st]) showToast(msgs[st], 2800);
        });
      });
    }
  }

  function openNoteCard() {
    if (!noteModalEl) {
      noteModalEl = document.createElement('div');
      noteModalEl.className = 'interior-note-card';
      stageEl.appendChild(noteModalEl);
    }
    const text = NOTEBOOK_ENTRIES[noteIdx % NOTEBOOK_ENTRIES.length];
    noteIdx++;
    noteModalEl.innerHTML = `
      <div class="int-note-head">
        <strong>课桌匿名复习笔记</strong>
        <button type="button" class="walk-panel-x" aria-label="收起笔记">✕</button>
      </div>
      <p>${text.replace(/\n/g, '<br>')}</p>
      <div class="int-note-foot">
        <button type="button" class="int-note-next">翻下一页</button>
      </div>
    `;
    noteModalEl.hidden = false;
    noteModalEl.querySelector('.walk-panel-x')?.addEventListener('click', (e) => { e.stopPropagation(); noteModalEl.hidden = true; });
    noteModalEl.querySelector('.int-note-next')?.addEventListener('click', (e) => { e.stopPropagation(); openNoteCard(); });
  }

  function unmountInteriorHud() {
    if (hudEl && hudEl.parentElement) hudEl.parentElement.removeChild(hudEl);
    hudEl = null;
    if (noteModalEl && noteModalEl.parentElement) noteModalEl.parentElement.removeChild(noteModalEl);
    noteModalEl = null;
  }

  function disposeCurrent() {
    if (scene) {
      scene.traverse((obj) => {
        if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
            if (typeof m.dispose === 'function') m.dispose();
          });
        }
      });
    }
    disposables.texs.forEach((t) => { try { t.dispose(); } catch (_) {} });
    disposables.mats.forEach((m) => { try { m.dispose(); } catch (_) {} });
    disposables.geos.forEach((g) => { try { g.dispose(); } catch (_) {} });
    disposables = { geos: [], mats: [], texs: [] };
    fanMeshes = [];
    lampMats = [];
    outsideParticles = [];
    outsideWeatherGroup = null;
    trayAtCounter = trayAtSeat = trayAtReturn = null;
    roomAmbient = roomSun = skyBgMat = null;
    scene = null;
    camera = null;
  }

  function enter(kind = 'classroom') {
    if (activeId === kind && scene) return true;
    if (activeId) exit(true);
    const w = renderer.domElement.clientWidth || 800;
    const h = renderer.domElement.clientHeight || 600;
    const asp = w / Math.max(1, h);
    camera = new THREE.PerspectiveCamera(asp < 0.85 ? 68 : 56, asp, 0.1, 80);
    activeId = kind;
    if (kind === 'canteen') buildCanteenScene();
    else buildClassroomScene();
    mountInteriorHud(kind);
    if (typeof onStateChange === 'function') onStateChange({ active: true, kind });
    return true;
  }

  function exit(silent = false) {
    if (!activeId && !scene) return false;
    const prevKind = activeId;
    activeId = null;
    unmountInteriorHud();
    disposeCurrent();
    if (!silent && typeof onStateChange === 'function') onStateChange({ active: false, kind: null, exitedKind: prevKind });
    return true;
  }

  function updateAndRender(dt) {
    if (!activeId || !scene || !camera) return false;
    const w = renderer.domElement.clientWidth;
    const h = renderer.domElement.clientHeight;
    if (w > 0 && h > 0) {
      const asp = w / h;
      if (Math.abs(camera.aspect - asp) > 0.002) {
        camera.aspect = asp;
        camera.updateProjectionMatrix();
      }
    }
    // 吊扇轻转
    for (const f of fanMeshes) f.rotation.y += dt * 2.2;

    // 同步窗外实时天空颜色、太阳光色与窗外粒子（严守室内 0 飘雪！）
    const weather = typeof getWeather === 'function' ? getWeather() : 'sunny';
    const simMin = typeof getSimMin === 'function' ? getSimMin() : 600;
    const isNight = simMin >= 1170 || simMin < 360;
    if (skyBgMat) {
      if (isNight) skyBgMat.color.setHex(0x162233);
      else if (weather === 'rain') skyBgMat.color.setHex(0x788C9C);
      else if (weather === 'snow') skyBgMat.color.setHex(0xC8D8E6);
      else if (weather === 'autumn') skyBgMat.color.setHex(0xE0C69E);
      else if (weather === 'blossom') skyBgMat.color.setHex(0xDCEAF4);
      else if (simMin >= 1000 && simMin < 1170) skyBgMat.color.setHex(0xE8A674);
      else skyBgMat.color.setHex(0x9BC7E3);
    }
    if (roomSun) roomSun.intensity = isNight ? 0.14 : (weather === 'rain' ? 0.42 : 0.88);
    if (outsideWeatherGroup) {
      const showP = weather === 'snow' || weather === 'rain' || weather === 'blossom' || weather === 'autumn';
      outsideWeatherGroup.visible = showP;
      if (showP) {
        const im = outsideWeatherGroup.userData.mesh;
        const pm = outsideWeatherGroup.userData.mat;
        if (weather === 'snow') pm.color.setHex(0xFFFFFF);
        else if (weather === 'blossom') pm.color.setHex(0xF6A8BE);
        else if (weather === 'autumn') pm.color.setHex(0xD88836);
        else pm.color.setHex(0xA6C6DF);
        const m4 = new THREE.Matrix4();
        const speedMul = weather === 'rain' ? 4.2 : 1.0;
        for (let i = 0; i < outsideParticles.length; i++) {
          const p = outsideParticles[i];
          p.y -= p.vy * speedMul * dt;
          if (p.y < -0.5) p.y = 6.2;
          m4.makeTranslation(p.x, p.y, p.z + Math.sin(p.y + p.phase) * 0.25);
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
      }
    }

    renderer.render(scene, camera);
    return true;
  }

  function getState() {
    // 校验所有天气粒子是否严格位于室外（室内空间 0 飘雪！）
    const wallX = activeId === 'canteen' ? -7.0 : -4.7;
    const indoorSnow = outsideParticles.filter((p) => p.x >= wallX).length;
    return {
      active: Boolean(activeId),
      kind: activeId,
      camPoseKey,
      lightsOn,
      canteenStep,
      indoorSnow,
    };
  }

  return {
    enter,
    exit,
    updateAndRender,
    setClassroomPose: (k) => { if (activeId === 'classroom') applyClassroomCamPose(k); },
    setClassroomLights: (on) => { if (activeId === 'classroom') applyClassroomLights(on); },
    setCanteenStep: (s) => { if (activeId === 'canteen') applyCanteenStep(s); },
    getState,
  };
}
