// 蓬溪中学 · 四级台地 8 大开阔片区数码宝贝随机漫步环线（每条环线同级台地零跨崖、零挡向导、零撞墙）
// 伴兽与少年共用路程参数并各自独立采样地面高程，转身仅改变朝向不穿墙。
export const PENGXI_COMPANION_WALKS = [
  {
    name: '德才广场',
    offset: [0.0, 0.84],
    points: [
      [108.0, -54.0], [116.0, -54.0], [122.0, -50.5], [116.0, -47.0],
      [106.0, -47.0], [96.0, -48.5], [96.0, -54.0], [102.0, -55.2],
    ],
    forks: [[0, 4], [1, 3], [5, 7]],
  },
  {
    name: '勤政楼前',
    offset: [0.0, 0.82],
    points: [
      [64.0, -68.0], [72.0, -68.0], [82.0, -68.0], [88.0, -64.5],
      [82.0, -61.5], [72.0, -61.5], [64.0, -62.5], [60.0, -65.5],
    ],
    forks: [[1, 5], [2, 4], [0, 6]],
  },
  {
    name: '文昌石梯东坪',
    offset: [0.80, 0.0],
    points: [
      [42.0, -46.0], [48.0, -46.0], [54.0, -40.0], [52.0, -32.0],
      [44.0, -31.5], [38.0, -35.0], [38.0, -42.0], [40.0, -45.0],
    ],
    forks: [[0, 5], [1, 4], [2, 6]],
  },
  {
    name: '怀昔园书案路',
    offset: [0.78, 0.0],
    points: [
      [-98.5, -66.0], [-98.5, -58.0], [-98.5, -50.0], [-95.5, -48.0],
      [-94.5, -54.0], [-94.5, -62.0], [-95.5, -67.0], [-97.5, -68.0],
    ],
    forks: [[1, 4], [2, 3], [0, 5]],
  },
  {
    name: '明谦文杰楼前',
    offset: [0.78, 0.0],
    points: [
      [-98.5, -24.0], [-98.5, -16.0], [-98.5, -10.5], [-95.0, -10.5],
      [-94.5, -16.0], [-94.5, -24.0], [-95.0, -29.0], [-98.5, -29.0],
    ],
    forks: [[0, 5], [1, 4], [2, 3]],
  },
  {
    name: '沁馨苑高台',
    offset: [0.0, 0.78],
    points: [
      [-152.0, -119.5], [-144.0, -119.5], [-134.0, -119.5], [-128.0, -118.2],
      [-134.0, -117.2], [-144.0, -117.2], [-152.0, -117.2], [-155.0, -118.4],
    ],
    forks: [[0, 6], [1, 5], [2, 4]],
  },
  {
    name: '波浪体育馆前',
    offset: [0.78, 0.0],
    points: [
      [-45.5, 120.0], [-45.5, 128.0], [-45.5, 136.0], [-42.2, 138.0],
      [-41.5, 130.0], [-41.5, 122.0], [-42.2, 118.5], [-45.0, 118.5],
    ],
    forks: [[0, 5], [1, 4], [2, 3]],
  },
  {
    name: '400米田径场',
    offset: [0.80, 0.0],
    points: [
      [60.0, 92.0], [60.0, 102.0], [60.0, 112.0], [64.0, 115.0],
      [66.0, 106.0], [66.0, 96.0], [64.0, 90.0], [61.0, 90.0],
    ],
    forks: [[0, 5], [1, 4], [2, 3]],
  },
];

export function createWanderers(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const zones = PENGXI_COMPANION_WALKS.slice();
  const pairs = [];
  // 保持第 0 组固定落在正门德才广场，进自由漫游一眼就能遇见太一和亚古兽！
  const plazaZone = zones.shift();
  const ordered = [plazaZone];
  while (zones.length) {
    ordered.push(zones.splice(Math.floor(random() * zones.length), 1)[0]);
  }
  for (const zone of ordered) {
    const { points, forks, offset } = zone;
    const n = points.length;
    const links = points.map((_, i) => [(i + n - 1) % n, (i + 1) % n]);
    for (const [a, b] of forks) {
      links[a].push(b);
      links[b].push(a);
    }
    let from = 0;
    let to = zone.name === '德才广场' ? 1 : pick(links[0]);
    let distance = 0;
    let wait = 0;
    let cooldown = 0;
    let pace = 1.08 + 0.44 * random();
    const pair = {
      zone: zone.name,
      x: points[0][0],
      z: points[0][1],
      px: 0,
      pz: 0,
      phase: random() * 6.28,
      yaw: 0,
      walk: 1,
      wave: 0,
      step,
    };
    function step(dt, viewer) {
      const dx = viewer.x - pair.x;
      const dz = viewer.z - pair.z;
      const near = Math.hypot(dx, dz);
      cooldown = Math.max(0, cooldown - dt);
      if (near < 5.5 && !cooldown && wait <= 0) {
        wait = 1.8 + random() * 0.8;
        cooldown = 20 + random() * 12;
      }
      const greet = wait > 0 && near < 7.2 && cooldown > 14;
      wait = Math.max(0, wait - dt);
      const [x, z] = points[from];
      const [bx, bz] = points[to];
      const vx = bx - x;
      const vz = bz - z;
      const len = Math.hypot(vx, vz) || 1;
      const turn = greet && near > 0.5 ? Math.atan2(dx, dz) : Math.atan2(vx, vz);
      const diff = turn - pair.yaw;
      pair.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (dt ? 1 - Math.exp(-9 * dt) : 1);
      const advance = wait > 0 ? 0 : Math.min(len - distance, dt * pace);
      distance += advance;
      pair.phase += advance * 5.6;
      const blend = 1 - Math.exp(-10 * dt);
      pair.walk += ((advance > 0 ? 1 : 0) - pair.walk) * blend;
      pair.wave += ((greet ? 1 : 0) - pair.wave) * blend;
      pair.x = x + (vx * distance) / len;
      pair.z = z + (vz * distance) / len;
      pair.px = pair.x + offset[0];
      pair.pz = pair.z + offset[1];
      if (distance >= len) {
        const prev = from;
        from = to;
        distance = 0;
        const choices = links[from].filter((i) => i !== prev);
        to = pick(choices.length ? choices : links[from]);
        pace = 1.02 + 0.56 * random();
        if (random() < 0.34) wait = 0.7 + random() * 1.8;
      }
    }
    step(0, { x: Infinity, z: Infinity });
    pairs.push(pair);
  }
  return pairs;
}
