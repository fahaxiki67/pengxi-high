// 蓬溪中学 · 体育场跨次元巅峰对决 观战模式总控与交互界面（v39 五级神兽/普通兽分级图鉴 + 真实专属绝招演示 + 轻量音效）
// 复用原 Three.js 渲染器与校园场景；非决斗模式零开销；退出后彻底释放内存并完整恢复校园浏览状态

import * as T from 'three';
import { DuelPerformanceManager } from './performance-manager.js?v=44';
import {
  extras,
  fighter,
  roster,
  TIER_DEFS,
  QUICK_MATCHUP_PRESETS,
  getColorHex,
  getAccentHex,
  getPowerTier,
  getTierDef,
  getTierCode,
  getTierShortLabel,
  evaluateMatchup,
} from './roster.js?v=44';
import { DuelArenaStage } from './stage.js?v=44';
import { DuelParticleEffects } from './particle-effects.js?v=44';
import { DuelSkillSystem } from './skill-system.js?v=44';
import { DuelBattleController } from './battle-controller.js?v=44';
import { DuelCameraDirector, CAMERA_MODES } from './camera-director.js?v=44';
import { DuelSoundEngine } from './sfx.js?v=44';

const localCamera = new T.PerspectiveCamera();
const worldMat = new T.Matrix4();

export function installDuel({
  renderer,
  scene,
  campus,
  hidden = [],
  syncCampus,
  resize,
  walkKeys,
  origin,
  captureCampusState,
  restoreCampusState,
}) {
  const canvas = renderer.domElement;
  const home = canvas.parentNode;
  const entryBtn = document.getElementById('btnDuel');
  const perf = new DuelPerformanceManager(renderer);

  const box = document.createElement('dialog');
  box.id = 'pxDuel';
  box.setAttribute('aria-label', '蓬溪中学 · 跨次元巅峰对决');
  box.innerHTML = `
    <div class="duel-film" id="duelFilm">
      <div class="duel-top">
        <div class="duel-brand">
          <b>蓬溪中学 · 跨次元巅峰对决</b>
          <span>400米标准田径场中央擂台 · SSS～B 五级神兽/普通兽战力分级与真实绝招实景演示</span>
        </div>
        <div class="duel-top-actions">
          <button id="duelTierBtn" type="button" class="btn-tier-open" title="打开神兽与普通兽五级分级图鉴及一键绝招演示">📊 分级图鉴</button>
          <select id="duelCamSelect" class="duel-select-pill" aria-label="切换观战镜头" title="切换 8 种电影观战镜头"></select>
          <button id="duelSfxBtn" type="button" class="active" title="开关决斗招式音效">🔊 音效 开</button>
          <button id="duelSpeedBtn" type="button" title="切换播放速度：0.5x / 1x / 2x">倍速 1x</button>
          <button id="duelQualityBtn" type="button" title="切换画面质量：省电 / 均衡 / 极致">画质 极致</button>
          <button id="duelAutoBtn" type="button" class="active" title="开启或关闭每轮自动循环战斗">自动战斗 开</button>
          <button id="duelHideBtn" type="button" title="隐藏全部控制按钮进入纯净观赏">隐藏界面</button>
          <button id="duelFullBtn" type="button" title="切换全屏观战">全屏</button>
          <button id="duelExitBtn" type="button" class="btn-exit" title="退出决斗模式并恢复校园浏览">退出决斗 ×</button>
        </div>
      </div>

      <button id="duelShowUiFab" type="button" class="duel-fab" hidden>显示界面</button>

      <div id="duelHpHud" class="duel-hp-hud" aria-label="双方战力阶位与实时体力">
        <div class="duel-hp-side left">
          <div class="duel-hp-meta">
            <strong id="duelHpName0">阿尔宙斯</strong>
            <span id="duelHpTier0" class="duel-tier-pill tier-sss">SSS · 创世神兽</span>
          </div>
          <div class="duel-hp-track"><i id="duelHpBar0" style="transform:scaleX(1)"></i></div>
          <small id="duelHpNum0">HP 100%</small>
        </div>
        <div class="duel-hp-mid">
          <span id="duelMatchBadge" class="duel-match-badge">同级对决 SSS = SSS · 平手</span>
        </div>
        <div class="duel-hp-side right">
          <div class="duel-hp-meta">
            <span id="duelHpTier1" class="duel-tier-pill tier-sss">SSS · 超究极神级</span>
            <strong id="duelHpName1">奥米加兽</strong>
          </div>
          <div class="duel-hp-track"><i id="duelHpBar1" style="transform:scaleX(1)"></i></div>
          <small id="duelHpNum1">HP 100%</small>
        </div>
      </div>

      <div id="duelCaption" aria-live="polite">
        <small>蓬溪中学 · 跨次元巅峰对决</small>
        <strong>正在准备体育场擂台…</strong>
      </div>

      <div id="duelTierDrawer" class="duel-tier-drawer" hidden role="dialog" aria-label="神兽与普通兽五级分级图鉴">
        <div class="duel-tier-head">
          <div>
            <strong>⚔️ 神兽与普通兽五级分级图鉴（共 28 位参战）</strong>
            <small>SSS 创世神兽 &gt; SS 传说神兽 &gt; S 精英主力 &gt; A 进阶王牌 &gt; B 普通兽类 · 同级平手 / 跨级压制击败</small>
          </div>
          <button id="duelTierClose" type="button" aria-label="关闭分级图鉴">✕</button>
        </div>
        <div id="duelPresetRow" class="duel-preset-row"></div>
        <div id="duelTierList" class="duel-tier-list"></div>
      </div>

      <div id="duelFpsBadge" class="duel-fps-badge" title="实时帧率与画质档位">60 FPS</div>
      <div id="duelMeter"><i></i></div>
    </div>

    <div class="duel-deck">
      ${[0, 1].map((i) => `
      <div class="duel-side side${i}">
        <div class="duel-pick">
          <button type="button" class="prev" aria-label="${i ? '右' : '左'}方上一个角色">‹</button>
          <label>
            <small></small>
            <select aria-label="${i ? '右' : '左'}方角色选择"></select>
            <b></b>
          </label>
          <button type="button" class="next" aria-label="${i ? '右' : '左'}方下一个角色">›</button>
        </div>
        <div class="duel-skills" aria-label="${i ? '右' : '左'}方真实绝招演示"></div>
      </div>`).join('')}

      <div class="duel-center">
        <button id="duelPlayBtn" type="button" class="btn-primary">开始观战</button>
        <div class="duel-center-row">
          <button id="duelClashBtn" type="button" title="立刻演示双方终极绝招对轰">⚡ 终极对轰</button>
          <button id="duelRestartBtn" type="button">重新开始</button>
          <button id="duelRandomBtn" type="button">随机对阵</button>
          <button id="duelSwitchBtn" type="button">互换</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(box);

  const q = (s) => box.querySelector(s);
  const film = q('#duelFilm');
  const capSub = q('#duelCaption small');
  const capMain = q('#duelCaption strong');
  const meterBar = q('#duelMeter i');
  const fpsBadge = q('#duelFpsBadge');
  const tierBtn = q('#duelTierBtn');
  const tierDrawer = q('#duelTierDrawer');
  const tierClose = q('#duelTierClose');
  const presetRow = q('#duelPresetRow');
  const tierList = q('#duelTierList');
  const camSelect = q('#duelCamSelect');
  const sfxBtn = q('#duelSfxBtn');
  const speedBtn = q('#duelSpeedBtn');
  const qualityBtn = q('#duelQualityBtn');
  const autoBtn = q('#duelAutoBtn');
  const hideBtn = q('#duelHideBtn');
  const showUiFab = q('#duelShowUiFab');
  const fullBtn = q('#duelFullBtn');
  const exitBtn = q('#duelExitBtn');
  const playBtn = q('#duelPlayBtn');
  const clashBtn = q('#duelClashBtn');
  const restartBtn = q('#duelRestartBtn');
  const randomBtn = q('#duelRandomBtn');
  const switchBtn = q('#duelSwitchBtn');
  const sides = [q('.side0'), q('.side1')];
  const selectors = sides.map((el) => el.querySelector('select'));
  const hpNames = [q('#duelHpName0'), q('#duelHpName1')];
  const hpTiers = [q('#duelHpTier0'), q('#duelHpTier1')];
  const hpBars = [q('#duelHpBar0'), q('#duelHpBar1')];
  const hpNums = [q('#duelHpNum0'), q('#duelHpNum1')];
  const matchBadge = q('#duelMatchBadge');

  CAMERA_MODES.forEach((m, idx) => {
    camSelect.appendChild(new Option(`镜头 · ${m.label}`, String(idx)));
  });

  let stage = null;
  let vfx = null;
  let sfx = null;
  let skillSys = null;
  let battle = null;
  let camDir = null;
  let rosterPromise = null;
  let oldVisible = [];
  let savedCampusState = null;
  let lastMs = -1;
  let dirty = true;
  let epoch = 0;
  let waiting = 0;
  let autoStartOnReady = false;
  let uiHidden = false;
  const serial = [0, 0];
  const speedOptions = [0.5, 1.0, 2.0];
  let speedIdx = 1;
  let lastFpsPaint = 0;

  const setText = (node, txt) => { if (node && node.textContent !== txt) node.textContent = txt; };

  function setStatus(sub, main) {
    setText(capSub, sub);
    setText(capMain, main);
  }

  function syncControls() {
    const busy = waiting > 0;
    const isPlaying = Boolean(battle && battle.playing);
    const isPaused = Boolean(battle && battle.paused);

    playBtn.disabled = busy;
    playBtn.textContent = busy ? '模型载入中…' : isPlaying ? (isPaused ? '继续观战' : '暂停') : '开始观战';
    clashBtn.disabled = busy;
    restartBtn.disabled = busy || !isPlaying;
    randomBtn.disabled = busy;
    switchBtn.disabled = busy;

    sfxBtn.textContent = `🔊 音效 ${!sfx || sfx.enabled ? '开' : '关'}`;
    sfxBtn.classList.toggle('active', !sfx || sfx.enabled);
    speedBtn.textContent = `倍速 ${speedOptions[speedIdx]}x`;
    qualityBtn.textContent = `画质 ${perf.preset.label}`;
    autoBtn.textContent = `自动战斗 ${!battle || battle.autoLoop ? '开' : '关'}`;
    autoBtn.classList.toggle('active', !battle || battle.autoLoop);
    fullBtn.textContent = document.fullscreenElement === box ? '退出全屏' : '全屏';

    for (const sideEl of sides) {
      for (const el of sideEl.querySelectorAll('.duel-pick button, .duel-pick select')) {
        el.disabled = busy;
      }
      for (const el of sideEl.querySelectorAll('.duel-skills button')) {
        el.disabled = busy;
      }
    }
    box.classList.toggle('running', isPlaying);
    box.classList.toggle('ui-hidden', uiHidden);
    showUiFab.hidden = !uiHidden;
    dirty = true;
  }

  function populateSelectors() {
    selectors.forEach((sel, sideIdx) => {
      const prevVal = sel.value;
      sel.replaceChildren();
      for (const tDef of TIER_DEFS) {
        const items = roster.filter((x) => getPowerTier(x) === tDef.tier);
        if (!items.length) continue;
        const og = document.createElement('optgroup');
        og.label = `${tDef.code} 级 · ${tDef.name}（${items.length} 位）`;
        for (const r of items) {
          og.appendChild(new Option(`[${tDef.code}] ${r.name} · ${r.moves?.[2] || r.moves?.[0] || ''}`, r.id));
        }
        sel.appendChild(og);
      }
      if (prevVal && roster.some((r) => r.id === prevVal)) sel.value = prevVal;
      sel.onchange = () => chooseFighter(sideIdx, sel.value);
      for (const [cls, delta] of [['.prev', -1], ['.next', 1]]) {
        sides[sideIdx].querySelector(cls).onclick = () => {
          const nextIdx = (sel.selectedIndex + delta + sel.options.length) % sel.options.length;
          chooseFighter(sideIdx, sel.options[nextIdx].value);
        };
      }
    });
  }

  function renderTierDrawer() {
    presetRow.replaceChildren();
    for (const p of QUICK_MATCHUP_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'duel-preset-chip';
      btn.textContent = p.label;
      btn.title = p.desc;
      btn.onclick = async () => {
        tierDrawer.hidden = true;
        await Promise.all([chooseFighter(0, p.left), chooseFighter(1, p.right)]);
        if (battle) {
          battle.triggerUltimateClash();
          syncControls();
        }
      };
      presetRow.appendChild(btn);
    }

    tierList.replaceChildren();
    for (const tDef of TIER_DEFS) {
      const members = roster.filter((x) => getPowerTier(x) === tDef.tier);
      if (!members.length) continue;
      const sec = document.createElement('section');
      sec.className = `duel-tier-sec ${tDef.badgeClass}`;
      sec.innerHTML = `
        <div class="duel-tier-sec-head">
          <span class="duel-tier-pill ${tDef.badgeClass}">${tDef.code} 级</span>
          <b>${tDef.name}</b>
          <em>${members.length} 位 · ${tDef.desc}</em>
        </div>
        <div class="duel-tier-grid"></div>
      `;
      const grid = sec.querySelector('.duel-tier-grid');
      for (const r of members) {
        const ult = r.skills?.find((s) => s.type === 'ultimate' || s.role === 'ultimate') || r.skills?.[r.skills.length - 1];
        const card = document.createElement('div');
        card.className = 'duel-tier-card';
        card.innerHTML = `
          <div class="duel-tier-card-top">
            <strong>${r.name}</strong>
            <span>战力 ${r.powerScore || tDef.tier * 2000}</span>
          </div>
          <div class="duel-tier-card-sub">${r.subtitle || r.tierLabel}</div>
          <div class="duel-tier-card-move">绝招：${ult ? ult.name : (r.moves?.[2] || '')}</div>
          <div class="duel-tier-card-acts">
            <button type="button" data-act="left">设左方</button>
            <button type="button" data-act="right">设右方</button>
            <button type="button" class="demo" data-act="demo">⚡ 演示绝招</button>
          </div>
        `;
        card.querySelector('[data-act="left"]').onclick = async () => {
          tierDrawer.hidden = true;
          await chooseFighter(0, r.id);
        };
        card.querySelector('[data-act="right"]').onclick = async () => {
          tierDrawer.hidden = true;
          await chooseFighter(1, r.id);
        };
        card.querySelector('[data-act="demo"]').onclick = async () => {
          tierDrawer.hidden = true;
          await chooseFighter(0, r.id);
          if (battle && ult) {
            battle.triggerSkillTrial(0, ult);
            syncControls();
          }
        };
        grid.appendChild(card);
      }
      tierList.appendChild(sec);
    }
  }

  function renderSideCard(sideIdx, r) {
    const el = sides[sideIdx];
    const tDef = getTierDef(r);
    el.querySelector('.duel-pick small').textContent = `${sideIdx ? '右方' : '左方'} · ${getTierShortLabel(r)}`;
    el.querySelector('.duel-pick b').textContent = r.name;
    selectors[sideIdx].value = r.id;
    setText(hpNames[sideIdx], r.name);
    setText(hpTiers[sideIdx], getTierShortLabel(r));
    if (hpTiers[sideIdx]) {
      hpTiers[sideIdx].className = `duel-tier-pill ${tDef.badgeClass}`;
    }

    const bar = el.querySelector('.duel-skills');
    bar.replaceChildren();
    const list = (r.skills && r.skills.length)
      ? r.skills
      : r.moves.map((name, j) => ({ name, type: j === 2 ? 'ultimate' : j === 1 ? 'beam' : 'slash', role: j === 2 ? 'ultimate' : j === 1 ? 'ranged' : 'melee' }));
    const ult = list.find((s) => s.type === 'ultimate' || s.role === 'ultimate');
    const displaySkills = list.filter((s) => s.type !== 'ultimate' && s.role !== 'ultimate').slice(0, 3);
    if (ult) displaySkills.push(ult);

    for (const sk of displaySkills) {
      const b = document.createElement('button');
      b.type = 'button';
      const isUlt = sk.type === 'ultimate' || sk.role === 'ultimate';
      b.textContent = isUlt ? `⚡ ${sk.name}` : sk.name;
      b.dataset.skillName = sk.name;
      b.dataset.isUlt = isUlt ? '1' : '0';
      b.title = `${isUlt ? '点击实景演示专属终极绝招' : '点击演示招牌招式'} · ${sk.desc || sk.name}`;
      b.onclick = () => {
        if (!battle || waiting > 0) return;
        battle.triggerSkillTrial(sideIdx, sk);
        syncControls();
      };
      bar.appendChild(b);
    }
  }

  async function chooseFighter(sideIdx, id) {
    if (!stage) return;
    const r = roster.find((item) => item.id === id) || roster[0];
    const actor = stage.actors[sideIdx];
    const token = ++serial[sideIdx];
    const session = epoch;
    renderSideCard(sideIdx, r);
    waiting++;
    syncControls();
    setStatus('正在加载 3D 参战模型', r.name);

    try {
      const next = await fighter(r);
      if (session !== epoch || token !== serial[sideIdx]) {
        next.dispose();
        return;
      }
      if (actor.f) actor.f.dispose();
      actor.pivot.clear();
      actor.pivot.add(next.body);
      actor.f = next;
      actor.colorHex = getColorHex(r);
      actor.accentHex = getAccentHex(r);
      stage.setSideColors(stage.actors[0].colorHex, stage.actors[1].colorHex);
      if (battle) {
        battle.refreshMatchup();
        if (battle.playing) {
          battle.buildRoundSchedule();
        }
      }
    } catch (err) {
      if (session !== epoch || token !== serial[sideIdx]) return;
      console.warn('[决斗模式] 模型加载失败，已自动回退校园内置角色:', id, err);
      if (!actor.f) {
        const fallback = roster.find((x) => x.make && (sideIdx === 0 ? x.id === 'mewtwo' : x.id === 'hooh'))
          || roster.find((x) => x.make);
        if (fallback) {
          actor.f = await fighter(fallback);
          actor.pivot.add(actor.f.body);
          actor.colorHex = getColorHex(fallback);
          renderSideCard(sideIdx, fallback);
        }
      } else {
        renderSideCard(sideIdx, actor.f.r);
      }
      autoStartOnReady = false;
      setStatus('模型加载异常 · 已保留可用角色', `${r.name} 加载失败`);
    } finally {
      if (session === epoch) {
        waiting = Math.max(0, waiting - 1);
        if (waiting === 0) {
          syncControls();
          if (autoStartOnReady) {
            autoStartOnReady = false;
            battle.start();
            syncControls();
          }
        }
      }
    }
  }

  function createRuntimeSubsystems() {
    stage = new DuelArenaStage(perf);
    vfx = new DuelParticleEffects(stage, perf);
    sfx = new DuelSoundEngine();
    skillSys = new DuelSkillSystem(stage, vfx, sfx);
    battle = new DuelBattleController(stage, vfx, skillSys);
    battle.setSpeed(speedOptions[speedIdx]);
    camDir = new DuelCameraDirector(stage.camera, stage, film);
    camDir.onModeAutoChange = (mode) => {
      camSelect.value = String(CAMERA_MODES.findIndex((m) => m.id === mode.id));
    };
  }

  function destroyRuntimeSubsystems() {
    if (camDir) { camDir.dispose(); camDir = null; }
    if (vfx) { vfx.dispose(); vfx = null; }
    if (sfx) { sfx.dispose(); sfx = null; }
    if (stage) { stage.dispose(); stage = null; }
    skillSys = null;
    battle = null;
  }

  async function open(autoStart = false) {
    if (box.open) return;
    const session = ++epoch;

    savedCampusState = captureCampusState ? captureCampusState() : null;
    oldVisible = hidden.filter(Boolean).map((node) => [node, node.visible]);
    for (const [node] of oldVisible) node.visible = false;
    for (const k in walkKeys) delete walkKeys[k];

    perf.enter();
    createRuntimeSubsystems();
    syncCampus();

    film.prepend(canvas);
    box.showModal();
    document.documentElement.classList.add('duel-open');
    uiHidden = false;
    tierDrawer.hidden = true;
    lastMs = -1;
    camDir.setModeByIndex(0);
    camSelect.value = '0';
    camDir.startFlyIn();
    waiting = 1;
    syncControls();
    setStatus('镜头飞向体育场', '正在初始化五级神兽擂台…');

    rosterPromise ??= extras().catch((err) => {
      console.warn('[决斗模式] roster.json 读取异常，已保留内置角色:', err);
      return err;
    });
    const loadResult = await rosterPromise;
    if (session !== epoch) return;

    populateSelectors();
    renderTierDrawer();
    waiting = 0;
    autoStartOnReady = Boolean(autoStart);

    const leftDef = roster.find((r) => r.defaultSide === 'left') || roster[0];
    const rightDef = roster.find((r) => r.defaultSide === 'right') || roster[1] || roster[0];
    await Promise.all([chooseFighter(0, leftDef.id), chooseFighter(1, rightDef.id)]);
    if (loadResult instanceof Error && session === epoch && battle && !battle.playing) {
      setStatus('已启用校园内置阵容', '扩展名单 roster.json 读取异常');
    }
  }

  function close() {
    if (!box.open) return;
    if (document.fullscreenElement === box && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    epoch++;
    waiting = 0;
    autoStartOnReady = false;
    uiHidden = false;
    tierDrawer.hidden = true;

    destroyRuntimeSubsystems();
    perf.exit();

    for (const [node, vis] of oldVisible) node.visible = vis;
    oldVisible = [];
    home.prepend(canvas);
    box.close();
    document.documentElement.classList.remove('duel-open');
    syncCampus();
    if (restoreCampusState && savedCampusState) restoreCampusState(savedCampusState);
    savedCampusState = null;
    resize();
    renderer.shadowMap.needsUpdate = true;
    if (entryBtn) entryBtn.focus({ preventScroll: true });
  }

  if (entryBtn) entryBtn.addEventListener('click', () => open(false));
  exitBtn.addEventListener('click', close);

  tierBtn.addEventListener('click', () => {
    tierDrawer.hidden = !tierDrawer.hidden;
  });
  tierClose.addEventListener('click', () => {
    tierDrawer.hidden = true;
  });

  sfxBtn.addEventListener('click', () => {
    if (!sfx) return;
    sfx.toggle();
    syncControls();
  });

  camSelect.addEventListener('change', () => {
    if (!camDir) return;
    camDir.setModeByIndex(Number(camSelect.value) || 0);
    dirty = true;
  });

  speedBtn.addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % speedOptions.length;
    if (battle) battle.setSpeed(speedOptions[speedIdx]);
    syncControls();
  });

  qualityBtn.addEventListener('click', () => {
    const preset = perf.cycleQuality();
    if (stage) stage.applyQuality(preset);
    syncControls();
  });

  autoBtn.addEventListener('click', () => {
    if (!battle) return;
    battle.autoLoop = !battle.autoLoop;
    syncControls();
  });

  hideBtn.addEventListener('click', () => {
    uiHidden = true;
    tierDrawer.hidden = true;
    syncControls();
  });

  showUiFab.addEventListener('click', () => {
    uiHidden = false;
    syncControls();
  });

  fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement === box) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      box.requestFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    if (box.open) syncControls();
  });

  playBtn.addEventListener('click', () => {
    if (!battle || waiting > 0) return;
    if (!battle.playing) {
      battle.start();
    } else {
      battle.togglePause();
    }
    syncControls();
  });

  clashBtn.addEventListener('click', () => {
    if (!battle || waiting > 0) return;
    tierDrawer.hidden = true;
    battle.triggerUltimateClash();
    syncControls();
  });

  restartBtn.addEventListener('click', () => {
    if (!battle || waiting > 0) return;
    battle.restart();
    syncControls();
  });

  randomBtn.addEventListener('click', () => {
    if (waiting > 0 || roster.length < 2) return;
    const a = Math.floor(Math.random() * roster.length);
    const b = (a + 1 + Math.floor(Math.random() * (roster.length - 1))) % roster.length;
    chooseFighter(0, roster[a].id);
    chooseFighter(1, roster[b].id);
  });

  switchBtn.addEventListener('click', () => {
    if (!battle || waiting > 0) return;
    const leftId = selectors[0].value;
    const rightId = selectors[1].value;
    if (leftId && rightId && leftId !== rightId) {
      chooseFighter(0, rightId);
      chooseFighter(1, leftId);
    } else {
      selectors[0].focus();
    }
  });

  box.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (!tierDrawer.hidden) {
      tierDrawer.hidden = true;
      return;
    }
    if (uiHidden) {
      uiHidden = false;
      syncControls();
      return;
    }
    close();
  });

  box.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.code === 'Space' && e.target === box) {
      e.preventDefault();
      playBtn.click();
    } else if (e.key === 'h' || e.key === 'H') {
      uiHidden = !uiHidden;
      syncControls();
    }
  });

  new ResizeObserver(() => { dirty = true; }).observe(film);

  function draw(ms) {
    if (!box.open || !stage || !battle || !camDir) return false;

    const rawDt = lastMs < 0 || document.hidden || ms - lastMs > 1000 ? 0 : Math.min(0.06, (ms - lastMs) / 1000);
    lastMs = ms;
    perf.tick(rawDt);

    if (dirty) {
      const w = film.clientWidth;
      const h = film.clientHeight;
      if (!w || !h) return true;
      renderer.setSize(w, h, false);
      stage.camera.aspect = w / h;
      dirty = false;
    }

    const timeScale = camDir.getCinematicTimeScale(battle._lastState || {});
    const state = battle.step(rawDt * timeScale);
    battle._lastState = state;

    setStatus(state.captionSub, state.captionMain);
    meterBar.style.transform = `scaleX(${state.progress || 0})`;
    const hpArr = Array.isArray(state.hp) ? state.hp : [100, 100];
    for (let i = 0; i < 2; i++) {
      const pct = Math.max(0, Math.min(100, Number(hpArr[i]) || 0));
      if (hpBars[i]) {
        hpBars[i].style.transform = `scaleX(${(pct / 100).toFixed(3)})`;
        hpBars[i].classList.toggle('low', pct > 0 && pct <= 30);
        hpBars[i].classList.toggle('ko', pct === 0);
      }
      setText(hpNums[i], pct === 0 ? '已击败 · 0%' : `HP ${pct}%`);
    }
    if (matchBadge && state.matchup) {
      setText(matchBadge, state.matchup.badge);
      matchBadge.dataset.outcome = state.matchup.outcome;
    }
    sides.forEach((sideEl, i) => {
      sideEl.querySelectorAll('.duel-skills button').forEach((b) => {
        const isLit = state.activeSide === 2
          ? b.dataset.isUlt === '1'
          : (state.activeSide === i && state.activeSkillName && b.dataset.skillName === state.activeSkillName);
        b.classList.toggle('lit', Boolean(isLit));
      });
    });

    if (ms - lastFpsPaint > 450) {
      lastFpsPaint = ms;
      const st = perf.getStats();
      setText(fpsBadge, `${st.fps} FPS · ${st.qualityLabel}`);
    }

    stage.updateAmbient(battle.elapsed, state.energy || 0, state.clashPos || null);
    camDir.update(rawDt, battle.elapsed, state);

    const cam = stage.camera;
    cam.updateMatrixWorld();
    worldMat.makeRotationY(Math.PI / 2);
    worldMat.setPosition(origin);
    worldMat.premultiply(campus.matrixWorld).multiply(cam.matrixWorld);
    worldMat.decompose(localCamera.position, localCamera.quaternion, localCamera.scale);
    localCamera.projectionMatrix.copy(cam.projectionMatrix);
    localCamera.projectionMatrixInverse.copy(cam.projectionMatrixInverse);

    renderer.render(scene, localCamera);
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    try {
      renderer.clearDepth();
      renderer.render(stage.scene, cam);
    } finally {
      renderer.autoClear = prevAutoClear;
    }
    return true;
  }

  const api = {
    open,
    close,
    draw,
    isOpen: () => box.open,
    getTiers: () => TIER_DEFS.map((t) => ({
      ...t,
      members: roster.filter((r) => getPowerTier(r) === t.tier).map((r) => ({ id: r.id, name: r.name, powerScore: r.powerScore })),
    })),
    getRoster: () => roster.map((r) => ({
      id: r.id,
      name: r.name,
      group: r.group,
      powerTier: getPowerTier(r),
      tierCode: getTierCode(r),
      tierCategory: r.tierCategory || '',
      tierLabel: r.tierLabel || '',
      powerScore: r.powerScore || 0,
      file: r.file || null,
      skills: (r.skills || []).map((s) => ({ name: s.name, type: s.type, fxStyle: s.fxStyle || '' })),
    })),
    evaluatePair: (leftId, rightId) => {
      const L = roster.find((r) => r.id === leftId);
      const R = roster.find((r) => r.id === rightId);
      return L && R ? evaluateMatchup(L, R) : null;
    },
    getStats: () => perf.getStats(),
    getState: () => ({
      open: box.open,
      playing: Boolean(battle?.playing),
      paused: Boolean(battle?.paused),
      clock: battle ? Number(battle.clock.toFixed(2)) : 0,
      total: battle ? battle.totalDuration : 0,
      round: battle ? battle.roundNum : 0,
      phaseId: battle?._lastState?.phaseId || null,
      captionSub: capSub.textContent,
      captionMain: capMain.textContent,
      cameraMode: camDir ? camDir.mode.id : null,
      speed: speedOptions[speedIdx],
      quality: perf.qualityId,
      uiHidden,
      tierDrawerOpen: !tierDrawer.hidden,
      left: stage?.actors[0]?.f?.r?.id || null,
      right: stage?.actors[1]?.f?.r?.id || null,
      leftTier: stage?.actors[0]?.f?.r ? getPowerTier(stage.actors[0].f.r) : null,
      rightTier: stage?.actors[1]?.f?.r ? getPowerTier(stage.actors[1].f.r) : null,
      leftCode: stage?.actors[0]?.f?.r ? getTierCode(stage.actors[0].f.r) : null,
      rightCode: stage?.actors[1]?.f?.r ? getTierCode(stage.actors[1].f.r) : null,
      hp: battle ? [...battle.hp] : [100, 100],
      matchup: battle?.matchup ? { ...battle.matchup } : null,
    }),
    seekTo: (sec) => {
      if (!battle) return;
      if (!battle.playing) battle.start();
      battle.paused = false;
      battle.manualTrial = null;
      battle.clock = Math.max(0, Math.min(battle.totalDuration - 0.1, Number(sec) || 0));
      skillSys?.resetTriggerMemory();
    },
    demoSkill: (sideIdx, skillIndex = -1, seekRatio = 0.5) => {
      if (!battle || !stage?.actors?.[sideIdx]?.f?.r) return false;
      const r = stage.actors[sideIdx].f.r;
      const list = r.skills || [];
      if (!list.length) return false;
      const sk = skillIndex < 0 ? (list.find((s) => s.type === 'ultimate') || list[list.length - 1]) : (list[skillIndex] || list[0]);
      battle.triggerSkillTrial(sideIdx, sk);
      if (battle.manualTrial && Number.isFinite(seekRatio)) {
        battle.manualTrial.t = battle.manualTrial.dur * Math.max(0, Math.min(0.95, seekRatio));
      }
      syncControls();
      return sk.name;
    },
    demoClash: (seekRatio = 0.52) => {
      if (!battle) return false;
      battle.triggerUltimateClash();
      if (battle.manualTrial && Number.isFinite(seekRatio)) {
        battle.manualTrial.t = battle.manualTrial.dur * Math.max(0, Math.min(0.95, seekRatio));
      }
      syncControls();
      return true;
    },
    openTierDrawer: (openFlag = true) => {
      tierDrawer.hidden = !openFlag;
    },
    setCameraMode: (idx) => {
      if (!camDir) return;
      camDir.setModeByIndex(idx);
      camSelect.value = String(camDir.modeIdx);
      dirty = true;
    },
    selectPair: async (leftId, rightId) => {
      await Promise.all([chooseFighter(0, leftId), chooseFighter(1, rightId)]);
    },
  };
  window.__pengxiDuel = api;
  return api;
}
