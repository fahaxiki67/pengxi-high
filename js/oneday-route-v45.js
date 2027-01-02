// 蓬溪中学 · 时光影集 v45 旗舰剧情路线：「重返蓬中一天」（7 站沉浸串联 + ?route=oneday 直链 + 无损状态恢复）
export const ONEDAY_STOPS = [
  {
    id: 'morning_gate',
    timeStr: '07:15',
    simMin: 435,
    weather: 'sunny',
    title: '晨光踏入德才广场',
    text: '走过学苑路 289 号三道风帆拱肋，穿过凤凰山清晨薄雾，红砂岩校名碑在晨曦里静静迎候。',
    pos: [122, -42],
    yaw: -Math.PI * 0.5,
    pitch: -0.08,
    dur: 6.5,
    waypoints: [[132, -42], [122, -42], [108, -42]],
  },
  {
    id: 'morning_wenchang',
    timeStr: '07:50',
    simMin: 470,
    weather: 'sunny',
    title: '攀登文昌石梯早自习',
    text: '踩着早读铃声爬上两段宽大石梯，仰望「四川省示范高中」拱门，也可以推门走进文昌高三教室看一眼窗外。',
    pos: [24, -38],
    yaw: -Math.PI * 0.5,
    pitch: 0.06,
    dur: 7.0,
    interiorKey: 'classroom',
    interiorLabel: '走进文昌教室看窗外',
    waypoints: [[44, -38], [32, -38], [24, -38]],
  },
  {
    id: 'recess_track',
    timeStr: '10:00',
    simMin: 600,
    weather: 'sunny',
    title: '400 米跑道课间与升旗坪',
    text: '大课间的 400 米鲜红跑道与蓝黄看台生机勃勃，清朗日光洒满整片绿茵足球场。',
    pos: [64, 84],
    yaw: Math.PI * 0.35,
    pitch: -0.06,
    dur: 6.5,
    waypoints: [[56, 62], [60, 74], [64, 84]],
  },
  {
    id: 'noon_canteen',
    timeStr: '12:05',
    simMin: 725,
    weather: 'sunny',
    title: '冲上四级高台沁馨苑干饭',
    text: '下课铃一响，顺着绿草坡旁的红砖长梯一路向上，奔向全校海拔最高的沁馨苑食堂抢第一波热菜。',
    pos: [-152, -118.2],
    yaw: Math.PI,
    pitch: 0.04,
    dur: 7.0,
    interiorKey: 'canteen',
    interiorLabel: '走进沁馨苑食堂',
    waypoints: [-152, -118.2] ? [[-144, -118.2], [-152, -118.2], [-156, -118.2]] : [],
  },
  {
    id: 'dusk_huaixi',
    timeStr: '16:55',
    simMin: 1015,
    weather: 'sunny',
    title: '怀昔园状元桥与篮球场余晖',
    text: '放学黄金斜阳落进跪象池，状元桥边水光潋滟，西侧球场传来阵阵喝彩与拍球声。',
    pos: [-108, -56],
    yaw: -Math.PI * 0.55,
    pitch: -0.06,
    dur: 6.5,
    waypoints: [[-98, -56], [-104, -56], [-108, -56]],
  },
  {
    id: 'night_study',
    timeStr: '20:15',
    simMin: 1215,
    weather: 'sunny',
    title: '万家窗灯下的晚自习',
    text: '夜色温柔落下，暖黄路灯光池点亮德才广场，整排文昌大楼教室灯火通明、书声静谧。',
    pos: [52, -38],
    yaw: -Math.PI * 0.5,
    pitch: 0.08,
    dur: 6.5,
    waypoints: [[68, -38], [58, -38], [52, -38]],
  },
  {
    id: 'lights_out_dorm',
    timeStr: '22:15',
    simMin: 1335,
    weather: 'sunny',
    title: '教学楼逐栋熄灯回三苑寝室',
    text: '22:15 教学楼灯光逐栋熄灭，高台上的文凰居、栖梧居、文凤居依旧暖灯守候。',
    epilogue: '后来走了很远的路，才发现最难忘的，还是凤凰山下爬不完的台阶和一起放学的傍晚。',
    pos: [-210, -40],
    yaw: -Math.PI * 0.45,
    pitch: 0.06,
    dur: 8.0,
    waypoints: [[-206, -54], [-210, -46], [-210, -40]],
  },
];

export function createOneDayRouteController(ctx) {
  const {
    stageEl,
    isWalkBlocked,
    captureSnapshot,
    restoreSnapshot,
    applyStopState,
    enterInterior,
    onTakeoverWalk,
    showToast,
  } = ctx;

  let active = false;
  let paused = false;
  let stopIdx = 0;
  let elapsed = 0;
  let savedSnapshot = null;
  let deckEl = null;
  let epilogueEl = null;

  function renderDeck() {
    if (!deckEl) {
      deckEl = document.createElement('div');
      deckEl.id = 'oneDayDeck';
      deckEl.className = 'oneday-deck';
      deckEl.setAttribute('role', 'region');
      deckEl.setAttribute('aria-label', '重返蓬中一天旗舰路线');
      stageEl.appendChild(deckEl);
    }
    const st = ONEDAY_STOPS[stopIdx] || ONEDAY_STOPS[0];
    deckEl.hidden = false;
    deckEl.innerHTML = `
      <div class="od-top">
        <span class="od-badge">重返蓬中一天 · ${stopIdx + 1}/${ONEDAY_STOPS.length}</span>
        <span class="od-time">${st.timeStr}</span>
        <strong class="od-title">${st.title}</strong>
      </div>
      <p class="od-text">${st.text}</p>
      <div class="od-actions">
        <button type="button" id="odPrevBtn" ${stopIdx === 0 ? 'disabled' : ''}>上一站</button>
        <button type="button" id="odPauseBtn">${paused ? '继续' : '暂停'}</button>
        <button type="button" id="odNextBtn">${stopIdx >= ONEDAY_STOPS.length - 1 ? '重看第 1 站' : '下一站'}</button>
        ${st.interiorKey ? `<button type="button" id="odInteriorBtn" class="od-accent">${st.interiorLabel}</button>` : ''}
        <button type="button" id="odTakeoverBtn">接管漫游</button>
        <button type="button" id="odExitBtn" class="od-exit">退出</button>
      </div>
    `;
    deckEl.querySelector('#odPrevBtn')?.addEventListener('click', (e) => { e.stopPropagation(); goStop(Math.max(0, stopIdx - 1)); });
    deckEl.querySelector('#odPauseBtn')?.addEventListener('click', (e) => { e.stopPropagation(); paused = !paused; renderDeck(); });
    deckEl.querySelector('#odNextBtn')?.addEventListener('click', (e) => { e.stopPropagation(); goStop((stopIdx + 1) % ONEDAY_STOPS.length); });
    deckEl.querySelector('#odInteriorBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      paused = true;
      renderDeck();
      if (typeof enterInterior === 'function' && st.interiorKey) enterInterior(st.interiorKey);
    });
    deckEl.querySelector('#odTakeoverBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      takeoverWalk();
    });
    deckEl.querySelector('#odExitBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      exit(true);
    });

    if (st.epilogue) {
      if (!epilogueEl) {
        epilogueEl = document.createElement('div');
        epilogueEl.id = 'oneDayEpilogue';
        epilogueEl.className = 'oneday-epilogue';
        stageEl.appendChild(epilogueEl);
      }
      epilogueEl.innerHTML = `<p>${st.epilogue}</p>`;
      epilogueEl.hidden = false;
    } else if (epilogueEl) {
      epilogueEl.hidden = true;
    }
  }

  function goStop(idx) {
    stopIdx = Math.max(0, Math.min(ONEDAY_STOPS.length - 1, idx));
    elapsed = 0;
    const st = ONEDAY_STOPS[stopIdx];
    if (typeof applyStopState === 'function') applyStopState(st, stopIdx);
    renderDeck();
    return st;
  }

  function start(initialStop = 0) {
    if (!active && typeof captureSnapshot === 'function') {
      savedSnapshot = captureSnapshot();
    }
    active = true;
    paused = false;
    goStop(initialStop);
    if (showToast) showToast('已开启旗舰路线「重返蓬中一天」，可随时暂停、跳站或接管漫游', 3200);
    return true;
  }

  function takeoverWalk() {
    if (!active) return false;
    active = false;
    paused = false;
    if (deckEl) deckEl.hidden = true;
    if (epilogueEl) epilogueEl.hidden = true;
    savedSnapshot = null;
    if (typeof onTakeoverWalk === 'function') onTakeoverWalk();
    if (showToast) showToast('已接管自由漫游，继续按自己的节奏逛蓬中吧！', 2800);
    return true;
  }

  function exit(restore = true) {
    if (!active && !savedSnapshot) return false;
    active = false;
    paused = false;
    if (deckEl) deckEl.hidden = true;
    if (epilogueEl) epilogueEl.hidden = true;
    const snap = savedSnapshot;
    savedSnapshot = null;
    if (restore && snap && typeof restoreSnapshot === 'function') {
      restoreSnapshot(snap);
    }
    return true;
  }

  function update(dt) {
    if (!active || paused) return;
    const st = ONEDAY_STOPS[stopIdx];
    if (!st) return;
    elapsed += dt;
    if (elapsed >= st.dur) {
      if (stopIdx < ONEDAY_STOPS.length - 1) goStop(stopIdx + 1);
      else paused = true;
    }
  }

  function auditPaths() {
    const blocked = [];
    let sampled = 0;
    for (const st of ONEDAY_STOPS) {
      const pts = [st.pos, ...(st.waypoints || [])];
      for (const [x, z] of pts) {
        sampled++;
        if (isWalkBlocked && isWalkBlocked(x, z, 0.35)) {
          blocked.push({ stop: st.id, x, z });
        }
      }
    }
    return {
      stopCount: ONEDAY_STOPS.length,
      sampledPoints: sampled,
      blocked,
      passed: blocked.length === 0,
    };
  }

  return {
    start,
    goStop,
    pause: (p = true) => { paused = Boolean(p); if (active) renderDeck(); },
    takeoverWalk,
    exit,
    update,
    auditPaths,
    getState: () => ({
      active,
      paused,
      stopIdx,
      stopId: ONEDAY_STOPS[stopIdx]?.id || null,
      stopTitle: ONEDAY_STOPS[stopIdx]?.title || null,
      epilogueVisible: Boolean(epilogueEl && !epilogueEl.hidden),
      hasSnapshot: Boolean(savedSnapshot),
    }),
  };
}
