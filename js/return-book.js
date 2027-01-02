// 蓬溪中学 · 时光影集 v42「返校手记」与「童年奇遇」交互面板引擎（路上零显名版权合规版）
// 保留全校 3D 校园童年伙伴巡游与球场活动本体，取消漫步靠近时显示真实动漫/IP 角色名与作品名
import { createPengxiReturnScene, GARDEN_POS, GARDEN_CROPS } from './return-scene.js?v=43';
import { createCampusSounds } from './return-sounds.js?v=43';
import { CHILDHOOD_STORAGE_KEY } from './childhood-mascots.js?v=43';

const STORAGE_KEY = 'pengxi_return_book_v1';
const GRAD_EGG_QUOTE = '那年凤凰山下的风很轻，我们以为暑假很长，以为永远都不会长大。';

// 10 处蓬溪中学故地重游回忆站点（全实测四级台地畅通坐标）
export const PENGXI_RETURN_SPOTS = [
  { id: 'gate',     name: '学苑路正门 · 德才广场', x: 112,   z: -41,    yaw: -Math.PI / 2,    quote: '学苑路 289 号大门一开，月假回家专车直接开进德才广场接我们。', filterKey: 'gate' },
  { id: 'wenchang', name: '文昌大楼 · 两段大石梯', x: 40,    z: -38,    yaw: -Math.PI / 2,    quote: '每天早读踩着铃声冲上大石梯，抬头望见“读活书、立大志”。', filterKey: 'teaching' },
  { id: 'huaixi',   name: '怀昔园 · 状元桥与老门', x: -96,   z: -56,    yaw: -Math.PI * 0.52, quote: '西街 20 号红砖老校门“求是·团结”微缩于此，留住几代人的乡愁。', filterKey: 'garden' },
  { id: 'garden',   name: '怀昔园南 · 班级小菜园', x: -110.2,z: -43.0,  yaw: -Math.PI * 0.5,  quote: '在凤凰山下亲手种一盆向日葵，看它跟着四季慢慢长大。', filterKey: 'garden' },
  { id: 'canteen',  name: '四级高台 · 沁馨苑食堂', x: -146,  z: -118.2, yaw: -Math.PI * 0.72, quote: '下课铃一响，顺着长石梯一路向上冲向全校海拔最高的干饭高台！', filterKey: 'life' },
  { id: 'track',    name: '400米标准田径场',       x: 64,    z: 88,     yaw: Math.PI * 0.45,  quote: '周一清晨全校升旗、傍晚金色晚霞里的足球赛，青春永远热火朝天。', filterKey: 'sports' },
  { id: 'gym',      name: '马鞍波浪体育馆',        x: -44,   z: 122,    yaw: Math.PI * 0.5,   quote: '高踞看台之上的银白波浪屋顶，下雨天也能和球友打满全场。', filterKey: 'sports' },
  { id: 'admin',    name: '勤政楼 · 校史馆与天象馆',x: 76,    z: -74,    yaw: Math.PI,         quote: '从 1014 跪象山学宫到 1924 创办中学，一楼校史馆珍藏百年文脉。', filterKey: 'admin' },
  { id: 'lab',      name: '书案路 · 明谦与文杰楼', x: -96,   z: -3,     yaw: -Math.PI / 2,    quote: '那座外凸的明黄弧面楼梯塔里，藏着多少物理化学实验课的欢笑。', filterKey: 'lab' },
  { id: 'snack',    name: '街对面 · 零食有鸣旗舰店',x: 193.4, z: -48,    yaw: Math.PI * 0.5,   quote: '放学过斑马线，和同桌一起推车挑满一袋膨化薯片和冰汽水！', filterKey: 'gate' },
];

const TAB_LABELS = {
  childhood: '🌟 奇遇',
  places:    '🕰 重游',
  garden:    '🌱 菜园',
  mail:      '✉️ 信箱',
  prefs:     '⚙️ 偏好',
};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// 中性原创校园称呼映射（彻底规避真实动漫角色名与作品名露出）
const NEUTRAL_ANIME_MAP = {
  luffy:     { label: '草帽探险少年',     tag: '校园漫步', lines: ['「这座背靠凤凰山的学校真宽敞，走，顺着石梯一路逛上去！」', '「闻到山顶食堂飘来的香味了，一起上去看看吧！」'] },
  doraemon:  { label: '蓝白圆滚伙伴',     tag: '校园漫步', lines: ['「要不要站在凤凰山顶俯瞰整个蓬溪城，再去街对面逛逛小店？」', '「随时推开记忆之门，都能回到盛夏的凤凰山下呀。」'] },
  nobita:    { label: '眼镜慢步同学',     tag: '校园漫步', lines: ['「蓬溪中学的四级台地大石梯爬起来真有成就感呀！」', '「午休去怀昔园状元桥吹吹风，风景特别舒服。」'] },
  shinchan:  { label: '调皮红衣小同学',   tag: '校园漫步', lines: ['「学苑路对面的小超市里藏着好多童年小零食呢！」', '「今天也要在凤凰山下开开心心逛校园哦～」'] },
  naruto:    { label: '橙衣冲刺少年',     tag: '校园漫步', lines: ['「顺着文昌大石梯一路飞奔上去，浑身都充满干劲！」', '「沿着跪象路林荫道来一场畅快慢跑吧！」'] },
  sasuke:    { label: '深蓝冷静同学',     tag: '校园漫步', lines: ['「文昌大楼前的林荫道安静又清爽，很适合早读前静静走走。」', '「傍晚黄昏的凤凰山轮廓，值得驻足多看一会儿。」'] },
  conan:     { label: '领结小侦探',       tag: '校园漫步', lines: ['「从 1014 年北宋学宫到 1924 年创办中学，勤政楼校史馆珍藏着百年故事。」', '「校园里还藏着 10 位楼前向导和 18 件纪念物，你能全找齐吗？」'] },
  goku:      { label: '橙衣晨练少年',     tag: '校园漫步', lines: ['「这四级台地斜坡练体能真不错，球场和操场都超热闹！」', '「练完一圈肚子好饿，山顶食堂今晚有什么好菜呢？」'] },
  ultraman:  { label: '银红高个守护者',   tag: '校园漫步', lines: ['「守护凤凰山下的宁静校园，愿每位蓬中学子心怀微光！」', '「马鞍波浪体育馆的银白屋顶，在阳光下格外耀眼。」'] },
  go_seiba:  { label: '蓝帽飞驰少年',     tag: '校园漫步', lines: ['「跪象路北环这条 90 米笔直大道，跑起来带风的感觉太爽了！」', '「一口气冲到天象馆门口吧！」'] },
  retsu:     { label: '红帽弯道少年',     tag: '校园漫步', lines: ['「前方斜坡弯道稳住节奏，林荫道上并肩奔跑就是最快乐的放学时光！」', '「慢一点也能看清沿途凤凰山的青翠山色。」'] },
  saitama:   { label: '披风晨跑达人',     tag: '校园漫步', lines: ['「每天坚持顺着蓬中四级台地爬坡晨跑，体能不知不觉就变强了。」', '「顺路去学苑路对面逛一圈，看看今天有什么实惠零食。」'] },
  tanjiro:   { label: '格纹暖心少年',     tag: '校园漫步', lines: ['「这里的空气里有淡淡的草木香和粉笔味，是一座很温柔的校园呢。」', '「无论台阶多陡，调整好呼吸一步步向上，一定能走到山顶！」'] },
  nezuko:    { label: '粉衣乖巧妹妹',     tag: '校园漫步', lines: ['「春樱飘花和冬雪夜景的时候，在暖黄路灯下慢慢散步最惬意了。」', '「静静陪着伙伴走过林荫道，感受凤凰山下的微风。」'] },
  yugi:      { label: '星芒校服同学',     tag: '校园漫步', lines: ['「只要相信彼此的羁绊与回忆，重返母校的每一次相遇都很珍贵。」', '「明谦楼和文杰楼之间那座明黄弧面楼梯塔，辨识度十足。」'] },
  edward:    { label: '红披风实验迷',     tag: '校园漫步', lines: ['「明谦文杰实验楼里的物理化学课，充满探索与发现的乐趣！」', '「那边四片红绿篮球场上，大家正热火朝天打着球呢。」'] },
  alphonse:  { label: '银甲大个伙伴',     tag: '校园漫步', lines: ['「刚才在沁馨苑食堂门口看到一只超可爱的校园橘猫呢！」', '「吹着四级高台的清风，整个校园一览无余。」'] },
  inuyasha:  { label: '红衣林荫少年',     tag: '校园漫步', lines: ['「凤凰山林海里的风吹过来，满是清新的草木气息。」', '「怀昔园里那座红砖微缩老校门很有年代韵味。」'] },
  kagome:    { label: '绿裙逛园同学',     tag: '校园漫步', lines: ['「一起去怀昔园状元桥边看看锦鲤和池水倒影吧！」', '「走在林荫道上，就像回到自己中学时代的放学傍晚。」'] },
  maoxing:   { label: '食堂蓝衣小厨',     tag: '校园漫步', lines: ['「全校海拔最高的沁馨苑食堂，飘着最抚慰人心的川味烟火气！」', '「爬完书案路大长坡来一碗热腾腾的盖饭，幸福感满满。」'] },
  ash:       { label: '红帽旅途少年',     tag: '校园漫步', lines: ['「放学后的三苑宿舍大道安静又明亮，最适合和朋友边走边聊！」', '「逛完四级台地，记得去正门广场拍张纪念明信片呀。」'] },
  sakuragi:  { label: '球场红发前锋',     tag: '🏀 球场实战', lines: ['「下课铃一响，这四片红绿室外篮球场就是最热血的主场！」', '「抢下篮板、干拔跳投，青春永远热火朝天！」'] },
  ryoma:     { label: '网球压帽少年',     tag: '🎾 网球实战', lines: ['「400 米大操场南端红塑胶区视野开阔，放学刚好加练底线抽击。」', '「迎着金色晚风挥拍，每一球都清脆有力！」'] },
};

const NEUTRAL_ENTRY_MAP = {
  pk_pikachu:    { label: '广场明黄小宠',   badge: '正门迎宾小伙伴' },
  pk_charmander: { label: '门店暖橘小宠',   badge: '街角活力小伙伴' },
  pk_bulbasaur:  { label: '菜园绿芽小宠',   badge: '小菜园护花伙伴' },
  pk_squirtle:   { label: '池畔浅蓝小宠',   badge: '跪象池畔小伙伴' },
  pair_tai:      { label: '德才广场童年搭档', badge: '校园童年伙伴' },
  pair_matt:     { label: '勤政坪童年搭档',   badge: '校园童年伙伴' },
  pair_sora:     { label: '文昌坪童年搭档',   badge: '校园童年伙伴' },
  pair_izzy:     { label: '书案路童年搭档',   badge: '校园童年伙伴' },
  pair_mimi:     { label: '实验楼童年搭档',   badge: '校园童年伙伴' },
  pair_joe:      { label: '沁馨高台童年搭档', badge: '校园童年伙伴' },
  pair_tk:       { label: '体育馆童年搭档',   badge: '校园童年伙伴' },
  pair_kari:     { label: '田径场童年搭档',   badge: '校园童年伙伴' },
};

function neutralAnimeInfo(id, def = {}) {
  const m = NEUTRAL_ANIME_MAP[id];
  if (m) return m;
  return {
    label: '校园童年伙伴',
    tag: def.role === 'bball' ? '🏀 球场实战' : (def.role === 'tennis' ? '🎾 网球实战' : '校园漫步'),
    lines: ['「在凤凰山下的蓬溪中学偶遇童年伙伴，一起静静逛逛校园吧。」'],
  };
}

function entryName(u) {
  const m = u && NEUTRAL_ENTRY_MAP[u.id];
  if (m) return m.label;
  return u && u.zone ? `${u.zone}童年伙伴` : '校园童年伙伴';
}
function entryBadge(u) {
  const m = u && NEUTRAL_ENTRY_MAP[u.id];
  return `${m ? m.badge : '校园童年伙伴'} · ${u ? u.zone : '蓬溪中学'}`;
}

export function installPengxiReturnBook(ctx) {
  const {
    hudEl,
    isMuted,
    isWalkOn,
    enterWalkAndTeleport,
    setWalkPose,
    getWalkPos,
    getWalkYaw,
    setActiveNav,
    openSpotPhotos,
    openPostcard,
    setGradDusk,
    isGradDusk,
    getSpeedTier,
    setSpeedTier,
    getParkourEnabled,
    setParkourEnabled,
    showToast,
    getWeather,
  } = ctx;

  // 本机状态加载
  const defaultState = {
    fantasy: (() => {
      try {
        const v = localStorage.getItem(CHILDHOOD_STORAGE_KEY);
        return v === null ? true : v === '1';
      } catch (_) { return true; }
    })(),
    seen: [],
    seenAnime: [],
    className: '高2019级3班',
    gardenPlots: [
      { cropId: 'sunflower', stage: 2, waters: 2 },
      { cropId: 'tomato', stage: 1, waters: 1 },
      { cropId: 'strawberry', stage: 2, waters: 2 },
      null,
      null,
      null,
    ],
    letters: {},
  };
  const state = { ...defaultState };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.seen)) state.seen = raw.seen;
      if (Array.isArray(raw.seenAnime)) state.seenAnime = raw.seenAnime;
      if (typeof raw.className === 'string' && raw.className.trim()) state.className = raw.className.slice(0, 18);
      if (Array.isArray(raw.gardenPlots) && raw.gardenPlots.length === 6) state.gardenPlots = raw.gardenPlots;
      if (raw.letters && typeof raw.letters === 'object') state.letters = raw.letters;
    }
  } catch (_) {}

  function saveState(msg = '') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        seen: state.seen,
        seenAnime: state.seenAnime,
        className: state.className,
        gardenPlots: state.gardenPlots,
        letters: state.letters,
      }));
      localStorage.setItem(CHILDHOOD_STORAGE_KEY, state.fantasy ? '1' : '0');
    } catch (_) {}
    if (msg && msgEl) {
      msgEl.textContent = msg;
      clearTimeout(msgTimer);
      msgTimer = setTimeout(() => { if (msgEl) msgEl.textContent = ''; }, 3200);
    }
  }

  function markSeen(id) {
    if (!id || state.seen.includes(id)) return;
    state.seen.push(id);
    saveState();
  }

  function markAnimeSeen(id) {
    if (!id || state.seenAnime.includes(id)) return;
    state.seenAnime.push(id);
    saveState();
  }

  let animeCameosApi = null;
  function attachAnimeCameos(api) {
    animeCameosApi = api;
    if (animeCameosApi) animeCameosApi.setEnabled(state.fantasy);
  }

  const sceneApi = createPengxiReturnScene(ctx, state);
  const sounds = createCampusSounds(isMuted);

  // ---- 1. 「📖 返校手记」暖纸模态窗 ----
  const modal = document.createElement('div');
  modal.id = 'returnBookModal';
  modal.className = 'card-modal return-book-modal';
  modal.setAttribute('aria-hidden', 'true');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-label', '蓬溪中学返校手记与童年奇遇');
  modal.innerHTML = `
    <div class="card-dialog rb-dialog">
      <div class="card-dialog-head rb-head">
        <div>
          <h3>📖 蓬中返校手记 · 童年奇遇</h3>
          <p>学苑路 289 号 · 凤凰山下 · 奇遇记录、班级小菜园与信件均仅存于本机</p>
        </div>
        <button id="rbCloseBtn" type="button" class="btn-icon" aria-label="合上返校手记">✕</button>
      </div>
      <nav id="rbTabs" class="rb-tabs" role="tablist">
        ${Object.entries(TAB_LABELS).map(([k, label]) => `<button type="button" data-rbtab="${k}" role="tab">${label}</button>`).join('')}
      </nav>
      <div id="rbBody" class="rb-body"></div>
      <div id="rbMsg" class="rb-msg" role="status" aria-live="polite"></div>
    </div>`;
  document.body.appendChild(modal);

  const bodyEl = modal.querySelector('#rbBody');
  const msgEl = modal.querySelector('#rbMsg');
  let msgTimer = null;
  let activeTab = 'childhood';
  let mailSpotId = 'gate';
  let isOpen = false;

  // ---- 2. 画布内童年奇遇轻量胶囊、暖纸对话卡与合影底条 ----
  const chPill = document.createElement('button');
  chPill.id = 'childhoodPill';
  chPill.type = 'button';
  chPill.className = 'childhood-pill';
  chPill.hidden = true;
  hudEl.appendChild(chPill);

  const chCard = document.createElement('div');
  chCard.id = 'childhoodCard';
  chCard.className = 'childhood-card';
  chCard.hidden = true;
  hudEl.appendChild(chCard);

  const chPhotoBar = document.createElement('div');
  chPhotoBar.id = 'childhoodPhotoBar';
  chPhotoBar.className = 'childhood-photo-bar';
  chPhotoBar.hidden = true;
  hudEl.appendChild(chPhotoBar);

  let activeCardEntry = null;
  let activeAnimeActor = null;
  let lastNear = { entry: null, animeActor: null, dist: Infinity, nearEgg: false, nearGarden: false, following: null, photoActive: false, eggModal: false };
  let eggPrevWalk = false;
  let nearTick = 0;

  function closeCard() {
    activeCardEntry = null;
    activeAnimeActor = null;
    chCard.hidden = true;
  }

  function renderCard(u) {
    if (!u) { closeCard(); return; }
    activeAnimeActor = null;
    markSeen(u.id);
    activeCardEntry = u;
    const isFollowing = sceneApi.getStats().followingId === u.id;
    const neutralLines = [
      `「在${u.zone || '蓬溪中学'}的林荫道上偶遇童年小伙伴，陪你一起慢慢重走母校。」`,
      '「凤凰山下的微风真轻，放学后的校园总让人格外怀念。」',
    ];
    const line = neutralLines[(u.lineIdx || 0) % neutralLines.length];
    chCard.innerHTML = `
      <div class="cc-head">
        <div>
          <span class="cc-badge">${esc(entryBadge(u))}</span>
          <strong class="cc-name">${esc(entryName(u))}</strong>
        </div>
        <button type="button" class="cc-close" data-cc="close" aria-label="收起对话">✕</button>
      </div>
      <p class="cc-line">${esc(line)}</p>
      <div class="cc-actions">
        <button type="button" class="cc-btn cc-warm" data-cc="follow">${isFollowing ? '👋 挥手道别' : '🚶 一起逛一截'}</button>
        <button type="button" class="cc-btn cc-green" data-cc="photo">📷 并肩拍合影</button>
        <button type="button" class="cc-btn" data-cc="next">💬 再聊一句</button>
        <button type="button" class="cc-btn" data-cc="dex">🌟 伙伴 ${state.seen.length}/12</button>
      </div>`;
    chCard.hidden = false;
  }

  function renderAnimeCard(actor) {
    // P0 版权合规：漫步路上不再弹出任何动漫人物名/作品名对话卡
    closeCard();
  }

  function renderPhotoBar() {
    const st = sceneApi.getStats();
    if (st.eggModal) {
      chPhotoBar.innerHTML = `
        <span class="cpb-title">🎉 正门德才广场 · 全员 20 位毕业大合影</span>
        <button type="button" class="cpb-btn" data-cpb="eggView">${st.eggView === 'wide' ? '🔍 拉近一点' : '🌄 退回全景'}</button>
        <button type="button" class="cpb-btn cpb-primary" data-cpb="eggShot">🪪 生成毕业明信片</button>
        <button type="button" class="cpb-btn" data-cpb="exit">✕ 退出合影</button>`;
      chPhotoBar.hidden = false;
      return;
    }
    if (st.photoId) {
      const u = sceneApi.getEntries().find((e) => e.id === st.photoId);
      chPhotoBar.innerHTML = `
        <span class="cpb-title">📷 与 ${esc(u ? entryName(u) : '伙伴')} 并肩合影</span>
        <button type="button" class="cpb-btn cpb-primary" data-cpb="pairShot">🪪 拍 3:4 纪念明信片</button>
        <button type="button" class="cpb-btn" data-cpb="exit">✕ 退出合影</button>`;
      chPhotoBar.hidden = false;
      return;
    }
    chPhotoBar.hidden = true;
  }

  function triggerFullEgg() {
    closeModal();
    closeCard();
    eggPrevWalk = isWalkOn();
    if (!eggPrevWalk) {
      enterWalkAndTeleport(112, -41, -Math.PI / 2);
    }
    sceneApi.enterEggModal();
    renderPhotoBar();
    showToast('🎉 全员 20 位校园童年伙伴已在正门德才广场列队等你合影！', 3400);
  }

  function exitAllPhotoStates() {
    sceneApi.exitEggModal();
    sceneApi.exitPhotoMode();
    chPhotoBar.hidden = true;
  }

  chCard.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cc]');
    if (!btn || (!activeCardEntry && !activeAnimeActor)) return;
    e.stopPropagation();
    const act = btn.dataset.cc;
    if (act === 'close') {
      closeCard();
    } else if (act === 'next') {
      if (activeAnimeActor) {
        const len = Math.max(1, (activeAnimeActor.def.lines || []).length);
        activeAnimeActor.lineIdx = ((activeAnimeActor.lineIdx || 0) + 1) % len;
        renderAnimeCard(activeAnimeActor);
      } else if (activeCardEntry) {
        activeCardEntry.lineIdx = (activeCardEntry.lineIdx + 1) % activeCardEntry.meta.lines.length;
        renderCard(activeCardEntry);
      }
    } else if (act === 'animeShot' && activeAnimeActor) {
      const place = activeAnimeActor.def.place;
      closeCard();
      openPostcard(true, { customQuote: `在蓬溪中学${place}偶遇童年伙伴，把这份热烈的盛夏记忆珍藏下来。` });
    } else if (act === 'follow' && activeCardEntry) {
      const curId = sceneApi.getStats().followingId;
      if (curId === activeCardEntry.id) {
        sceneApi.stopFollow();
        showToast(`👋 已和${entryName(activeCardEntry)}挥手道别`);
      } else {
        sceneApi.startFollow(activeCardEntry.id);
        showToast(`${entryName(activeCardEntry)}陪你一起逛蓬中～`, 3000);
      }
      renderCard(activeCardEntry);
    } else if (act === 'photo') {
      const target = activeCardEntry;
      closeCard();
      sceneApi.enterPhotoMode(target.id);
      renderPhotoBar();
    } else if (act === 'dex') {
      closeCard();
      openModal('childhood');
    }
  });

  chPhotoBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cpb]');
    if (!btn) return;
    e.stopPropagation();
    const act = btn.dataset.cpb;
    if (act === 'eggView') {
      sceneApi.toggleEggView();
      renderPhotoBar();
    } else if (act === 'eggShot') {
      openPostcard(true, { customQuote: GRAD_EGG_QUOTE });
    } else if (act === 'pairShot') {
      openPostcard(true, { customQuote: '在蓬溪中学遇见童年伙伴，留下这张盛夏合影。' });
    } else if (act === 'exit') {
      exitAllPhotoStates();
    }
  });

  chPill.addEventListener('click', (e) => {
    e.stopPropagation();
    const mode = chPill.dataset.mode;
    if (mode === 'entry' && lastNear.entry) {
      renderCard(lastNear.entry);
    } else if (mode === 'anime' && lastNear.animeActor) {
      renderAnimeCard(lastNear.animeActor);
    } else if (mode === 'egg') {
      triggerFullEgg();
    } else if (mode === 'garden') {
      openModal('garden');
    } else if (mode === 'follow' && lastNear.following) {
      renderCard(lastNear.following);
    }
  });

  // ---- 3. 渲染「返校手记」5 大页签 ----
  function renderTab() {
    modal.querySelectorAll('#rbTabs button').forEach((b) => {
      const on = b.dataset.rbtab === activeTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });

    if (activeTab === 'childhood') {
      const entries = sceneApi.getEntries();
      const digis = entries.filter((u) => u.kind === 'digimon');
      const pokes = entries.filter((u) => u.kind === 'pokemon');
      const animeList = animeCameosApi ? animeCameosApi.getSnapshot().actors : [];
      const st = sceneApi.getStats();
      bodyEl.innerHTML = `
        <div class="rb-hero-banner">
          <div>
            <strong>✨ 蓬中童年奇遇（全校共 43 位校园童年伙伴 · 静默陪伴漫步）</strong>
            <p>四级台地各处散落着球场队友、林荫漫步伙伴与校园萌宠，漫步路过静默相伴不弹名签，随时可一键前往打卡或拍摄毕业合影。</p>
          </div>
          <div class="rb-hero-btns">
            <button type="button" class="rb-btn rb-primary" data-rb="fullEgg">🎉 正门全员 20 位大合影</button>
            <button type="button" class="rb-btn" data-rb="toggleFantasy">✨ 童年奇遇：${state.fantasy ? '开' : '关'}</button>
          </div>
        </div>
        ${animeList.length ? `
        <h4 class="rb-sec-title">🎬 校园球场与林荫道伙伴（${animeList.length} 位）</h4>
        <div class="rb-grid">
          ${animeList.map((a) => {
            const met = state.seenAnime.includes(a.id);
            const info = neutralAnimeInfo(a.id, a);
            const tag = a.role === 'bball' ? '🏀 球场实战' : (a.role === 'tennis' ? '🎾 网球实战' : (met ? '✓ 已到访' : info.tag));
            return `<div class="rb-card ${met ? 'met' : ''}">
              <div class="rb-card-top"><strong>${esc(info.label)}</strong><span>${tag}</span></div>
              <div class="rb-card-sub">${esc(a.place)}</div>
              <div class="rb-card-btns">
                <button type="button" class="rb-mini" data-rb="gotoAnime" data-id="${esc(a.id)}">⚡ 前往</button>
                <button type="button" class="rb-mini" data-rb="navAnime" data-id="${esc(a.id)}">🧭 导航</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : ''}
        <h4 class="rb-sec-title">⚡ 校园角落守护小宠（4 位）</h4>
        <div class="rb-grid">
          ${pokes.map((u) => {
            const met = state.seen.includes(u.id);
            const isF = st.followingId === u.id;
            return `<div class="rb-card ${met ? 'met' : ''}">
              <div class="rb-card-top"><strong>${esc(entryName(u))}</strong><span>${met ? '✓ 已到访' : '静默守候'}</span></div>
              <div class="rb-card-sub">${esc(entryBadge(u))}</div>
              <div class="rb-card-btns">
                <button type="button" class="rb-mini" data-rb="gotoEntry" data-id="${esc(u.id)}">⚡ 前往</button>
                <button type="button" class="rb-mini" data-rb="navEntry" data-id="${esc(u.id)}">🧭 导航</button>
                ${isF ? `<button type="button" class="rb-mini active" data-rb="stopFollow">👋 道别</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
        <h4 class="rb-sec-title">🔥 四级台地巡游搭档（8 组 · 16 位）</h4>
        <div class="rb-grid">
          ${digis.map((u) => {
            const met = state.seen.includes(u.id);
            const isF = st.followingId === u.id;
            return `<div class="rb-card ${met ? 'met' : ''}">
              <div class="rb-card-top"><strong>${esc(entryName(u))}</strong><span>${met ? '✓ 已到访' : '巡游中'}</span></div>
              <div class="rb-card-sub">巡游片区：${esc(u.zone)}</div>
              <div class="rb-card-btns">
                <button type="button" class="rb-mini" data-rb="gotoEntry" data-id="${esc(u.id)}">⚡ 前往</button>
                <button type="button" class="rb-mini" data-rb="navEntry" data-id="${esc(u.id)}">🧭 导航</button>
                ${isF ? `<button type="button" class="rb-mini active" data-rb="stopFollow">👋 道别</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>`;
      return;
    }

    if (activeTab === 'places') {
      const duskOn = isGradDusk();
      bodyEl.innerHTML = `
        <div class="rb-hero-banner rb-dusk-banner">
          <div>
            <strong>🌇 毕业黄昏 · 橘紫晚霞特别光影</strong>
            <p>一键点亮盛夏傍晚的温柔橘紫霞光，重走凤凰山下的最后一段路。</p>
          </div>
          <div class="rb-hero-btns">
            <button type="button" class="rb-btn ${duskOn ? 'rb-primary' : ''}" data-rb="toggleDusk">${duskOn ? '🌇 已开启毕业黄昏（点击还原）' : '🌇 开启毕业黄昏'}</button>
          </div>
        </div>
        <div class="rb-list">
          ${PENGXI_RETURN_SPOTS.map((sp) => `
            <div class="rb-spot-row">
              <div class="rb-spot-info">
                <strong>${esc(sp.name)}</strong>
                <p>${esc(sp.quote)}</p>
              </div>
              <div class="rb-spot-actions">
                <button type="button" class="rb-mini" data-rb="gotoSpot" data-id="${esc(sp.id)}">⚡ 重游</button>
                <button type="button" class="rb-mini" data-rb="spotPhoto" data-id="${esc(sp.id)}">📷 实拍</button>
              </div>
            </div>`).join('')}
        </div>`;
      return;
    }

    if (activeTab === 'garden') {
      const stageNames = ['🌱 刚发芽', '🌿 抽新叶', '🌷 含苞中', '✨ 盛放/挂果'];
      bodyEl.innerHTML = `
        <div class="rb-hero-banner">
          <div>
            <strong>🌱 怀昔园南 · 班级小菜园（6 盆原木花箱）</strong>
            <p>给你们班认领花箱、选种 6 种植物并浇水成长，3D 校园中实时可见（仅存于本机）。</p>
          </div>
          <div class="rb-hero-btns">
            <button type="button" class="rb-btn rb-primary" data-rb="gotoGarden">⚡ 飞去小菜园看看</button>
          </div>
        </div>
        <div class="rb-garden-cls">
          <label>我们班的铭牌：</label>
          <input id="rbClassNameInput" type="text" maxlength="16" value="${esc(state.className)}" placeholder="如：高2019级3班">
          <button type="button" class="rb-mini" data-rb="saveClassName">保存铭牌</button>
        </div>
        <div class="rb-grid rb-garden-grid">
          ${state.gardenPlots.map((slot, idx) => {
            const crop = slot && slot.cropId ? GARDEN_CROPS.find((c) => c.id === slot.cropId) : null;
            return `<div class="rb-card">
              <div class="rb-card-top">
                <strong>花箱 #${idx + 1}${idx === 0 ? ` · ${esc(state.className)}` : ''}</strong>
                <span>${crop ? stageNames[Math.min(3, slot.stage || 0)] : '空花箱'}</span>
              </div>
              <div class="rb-card-sub">${crop ? `${crop.emoji} ${crop.name}（已浇水 ${slot.waters || 0} 次）` : '挑一种植物种下吧'}</div>
              <div class="rb-crop-row">
                ${GARDEN_CROPS.map((c) => `<button type="button" class="rb-crop-chip ${crop && crop.id === c.id ? 'active' : ''}" data-rb="plant" data-slot="${idx}" data-crop="${c.id}" title="种植${c.name}">${c.emoji}</button>`).join('')}
              </div>
              <div class="rb-card-btns">
                ${crop ? `<button type="button" class="rb-mini rb-water-btn" data-rb="water" data-slot="${idx}">💧 浇一次水</button>
                <button type="button" class="rb-mini" data-rb="clearPlot" data-slot="${idx}">拔草重种</button>` : '<span class="rb-muted">点上方图标即可播种</span>'}
              </div>
            </div>`;
          }).join('')}
        </div>`;
      return;
    }

    if (activeTab === 'mail') {
      const savedText = state.letters[mailSpotId] || '';
      const writtenCount = Object.values(state.letters).filter((v) => String(v || '').trim()).length;
      bodyEl.innerHTML = `
        <div class="rb-mail-wrap">
          <p class="rb-mail-intro">把一句想留给母校或老同学的话寄存在蓬溪中学的某个角落（仅保存在你当前设备本地，目前已写 ${writtenCount} 封）。</p>
          <div class="rb-mail-row">
            <label for="rbMailSpot">寄存地标：</label>
            <select id="rbMailSpot">
              ${PENGXI_RETURN_SPOTS.map((sp) => `<option value="${esc(sp.id)}" ${sp.id === mailSpotId ? 'selected' : ''}>${esc(sp.name)}${state.letters[sp.id] ? ' ✓' : ''}</option>`).join('')}
            </select>
          </div>
          <textarea id="rbMailText" rows="4" maxlength="160" placeholder="写给那年的自己，或某位一起爬过文昌大石梯的老同学…">${esc(savedText)}</textarea>
          <div class="rb-card-btns">
            <button type="button" class="rb-btn rb-primary" data-rb="saveMail">✉️ 封存到本机</button>
            <button type="button" class="rb-btn" data-rb="gotoMailSpot">⚡ 去这个地方看看</button>
          </div>
        </div>`;
      return;
    }

    if (activeTab === 'prefs') {
      const spd = getSpeedTier();
      const pkOn = getParkourEnabled();
      bodyEl.innerHTML = `
        <div class="rb-pref-list">
          <div class="rb-pref-row">
            <div>
              <strong>✨ 童年奇遇（43 位校园童年伙伴）</strong>
              <p>开启后可在四级台地偶遇 43 位静默陪伴的校园童年伙伴（含球场互动与林荫漫步），关闭即恢复纯粹写实校园。</p>
            </div>
            <button type="button" class="rb-btn ${state.fantasy ? 'rb-primary' : ''}" data-rb="toggleFantasy">${state.fantasy ? '已开启' : '已关闭'}</button>
          </div>
          <div class="rb-pref-row">
            <div>
              <strong>🚶 漫步步速三档切换</strong>
              <p>慢逛档（1×）不误触冲刺，适合拍照与逛街；轻快档（2×）与疾跑档（3×）适合快速翻越四级台地。</p>
            </div>
            <div class="rb-seg">
              <button type="button" class="${spd === 1 ? 'active' : ''}" data-rb="speed" data-val="1">🚶 慢逛 1×</button>
              <button type="button" class="${spd === 2 ? 'active' : ''}" data-rb="speed" data-val="2">🏃 轻快 2×</button>
              <button type="button" class="${spd === 3 ? 'active' : ''}" data-rb="speed" data-val="3">⚡ 疾跑 3×</button>
            </div>
          </div>
          <div class="rb-pref-row">
            <div>
              <strong>🪙 校园跑酷彩蛋（金币与 18 件图鉴）</strong>
              <p>默认安静逛校园不弹金币干扰；随时可开启吃金币、撞奇趣块并去对面零食有鸣消费（原有进度永久保留）。</p>
            </div>
            <button type="button" class="rb-btn ${pkOn ? 'rb-primary' : ''}" data-rb="toggleParkour">${pkOn ? '已开启' : '安静关闭'}</button>
          </div>
          <div class="rb-pref-row">
            <div>
              <strong>🎧 蓬中立体空间声景（飞瀑 / 操场 / 早读电铃 / 凤凰山林涛 / 室内隔音）</strong>
              <p>纯 WebAudio 实时合成的立体空间氛围与分材质脚步声，严格跟随页面顶部静音按钮。</p>
            </div>
            <button type="button" class="rb-btn ${sounds.enabled ? 'rb-primary' : ''}" data-rb="toggleSound">${sounds.enabled ? '已开启' : '已关闭'}</button>
          </div>
        </div>`;
    }
  }

  function openModal(tab = 'childhood') {
    activeTab = tab || 'childhood';
    isOpen = true;
    renderTab();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    isOpen = false;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  modal.querySelector('#rbCloseBtn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  modal.querySelector('#rbTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rbtab]');
    if (!b) return;
    activeTab = b.dataset.rbtab;
    renderTab();
  });

  bodyEl.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'rbMailSpot') {
      mailSpotId = e.target.value;
      renderTab();
    }
  });

  bodyEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rb]');
    if (!btn) return;
    const act = btn.dataset.rb;

    if (act === 'fullEgg') {
      triggerFullEgg();
      return;
    }
    if (act === 'toggleFantasy') {
      sceneApi.setFantasy(!state.fantasy);
      if (animeCameosApi) animeCameosApi.setEnabled(state.fantasy);
      saveState(state.fantasy ? '✨ 已开启童年奇遇，43 位校园童年伙伴回到校园！' : '已关闭童年奇遇，恢复纯粹写实蓬溪中学。');
      syncMenuButtons();
      renderTab();
      return;
    }
    if (act === 'gotoAnime') {
      const info = animeCameosApi ? animeCameosApi.getActorPosition(btn.dataset.id) : null;
      if (!info) return;
      if (!state.fantasy) {
        sceneApi.setFantasy(true);
        if (animeCameosApi) animeCameosApi.setEnabled(true);
        saveState();
        syncMenuButtons();
      }
      closeModal();
      exitAllPhotoStates();
      const def = info.actor.def;
      let tx = info.x;
      let tz = info.z;
      if (def.role === 'bball') {
        tx = -75.5;
        tz = 95.8;
      } else if (def.role === 'tennis') {
        tx = 100.0;
        tz = 149.6;
      } else {
        const ang = info.yaw || 0;
        tx = info.x + Math.sin(ang) * 3.0;
        tz = info.z + Math.cos(ang) * 3.0;
        if (ctx.isBlocked(tx, tz, 0.45)) {
          tx = info.x - Math.sin(ang) * 2.8;
          tz = info.z - Math.cos(ang) * 2.8;
        }
        if (ctx.isBlocked(tx, tz, 0.45)) {
          tx = info.x;
          tz = info.z;
        }
      }
      const lookYaw = Math.atan2(info.x - tx, info.z - tz);
      enterWalkAndTeleport(tx, tz, lookYaw);
      markAnimeSeen(def.id);
      const nInfo = neutralAnimeInfo(def.id, def);
      showToast(`🎬 已来到${def.place}，眼前就是${nInfo.label}！`, 3200);
      return;
    }
    if (act === 'navAnime') {
      const info = animeCameosApi ? animeCameosApi.getActorPosition(btn.dataset.id) : null;
      if (!info) return;
      if (!state.fantasy) {
        sceneApi.setFantasy(true);
        if (animeCameosApi) animeCameosApi.setEnabled(true);
        saveState();
        syncMenuButtons();
      }
      closeModal();
      if (!isWalkOn()) enterWalkAndTeleport(112, -41, -Math.PI / 2);
      const nInfo = neutralAnimeInfo(info.actor.def.id, info.actor.def);
      setActiveNav({ name: `${nInfo.label}（${info.actor.def.place}）`, tx: info.x, tz: info.z });
      return;
    }
    if (act === 'gotoEntry') {
      const u = sceneApi.getEntries().find((x) => x.id === btn.dataset.id);
      if (!u) return;
      if (!state.fantasy) {
        sceneApi.setFantasy(true);
        if (animeCameosApi) animeCameosApi.setEnabled(true);
        saveState();
        syncMenuButtons();
      }
      closeModal();
      exitAllPhotoStates();
      // 传送到伙伴前方 3.2m 处面向伙伴，防止重叠
      const ang = u.yaw || 0;
      let tx = u.x + Math.sin(ang) * 3.1;
      let tz = u.z + Math.cos(ang) * 3.1;
      if (ctx.isBlocked(tx, tz, 0.45)) {
        tx = u.x - Math.sin(ang) * 2.8;
        tz = u.z - Math.cos(ang) * 2.8;
      }
      if (ctx.isBlocked(tx, tz, 0.45)) {
        tx = u.x;
        tz = u.z;
      }
      const lookYaw = Math.atan2(u.x - tx, u.z - tz);
      enterWalkAndTeleport(tx, tz, lookYaw);
      showToast(`✨ 已来到 ${u.zone}，眼前就是 ${entryName(u)}！`);
      return;
    }
    if (act === 'navEntry') {
      const u = sceneApi.getEntries().find((x) => x.id === btn.dataset.id);
      if (!u) return;
      if (!state.fantasy) { sceneApi.setFantasy(true); saveState(); syncMenuButtons(); }
      closeModal();
      if (!isWalkOn()) enterWalkAndTeleport(112, -41, -Math.PI / 2);
      setActiveNav({ name: `${entryName(u)}（${u.zone}）`, tx: u.x, tz: u.z });
      return;
    }
    if (act === 'stopFollow') {
      sceneApi.stopFollow();
      renderTab();
      return;
    }
    if (act === 'toggleDusk') {
      const next = !isGradDusk();
      setGradDusk(next);
      saveState(next ? '🌇 已开启毕业黄昏晚霞氛围' : '已还原正常校园天光');
      renderTab();
      return;
    }
    if (act === 'gotoSpot') {
      const sp = PENGXI_RETURN_SPOTS.find((s) => s.id === btn.dataset.id);
      if (!sp) return;
      closeModal();
      exitAllPhotoStates();
      enterWalkAndTeleport(sp.x, sp.z, sp.yaw);
      const letter = state.letters[sp.id];
      showToast(letter ? `✉️ 你曾在此留信：「${letter.slice(0, 26)}…」` : `📍 ${sp.name} · ${sp.quote}`, 3600);
      return;
    }
    if (act === 'spotPhoto') {
      const sp = PENGXI_RETURN_SPOTS.find((s) => s.id === btn.dataset.id);
      if (!sp) return;
      closeModal();
      openSpotPhotos(sp.name, sp.filterKey, sp.quote);
      return;
    }
    if (act === 'gotoGarden') {
      closeModal();
      exitAllPhotoStates();
      enterWalkAndTeleport(GARDEN_POS.x + 3.6, GARDEN_POS.z, -Math.PI / 2);
      showToast('🌱 来到怀昔园南侧班级小菜园，绿芽小宠就在一旁照看花箱呢！', 3200);
      return;
    }
    if (act === 'saveClassName') {
      const inp = bodyEl.querySelector('#rbClassNameInput');
      if (inp) {
        state.className = (inp.value || '').trim().slice(0, 16) || '蓬中校友班';
        saveState(`已将铭牌更新为「${state.className}」`);
        renderTab();
      }
      return;
    }
    if (act === 'plant') {
      const idx = Number(btn.dataset.slot);
      const cropId = btn.dataset.crop;
      if (idx >= 0 && idx < 6) {
        state.gardenPlots[idx] = { cropId, stage: 0, waters: 0 };
        sceneApi.rebuildGarden();
        sounds.playWaterDrop();
        saveState(`🌱 已在花箱 #${idx + 1} 种下新苗！`);
        renderTab();
      }
      return;
    }
    if (act === 'water') {
      const idx = Number(btn.dataset.slot);
      const slot = state.gardenPlots[idx];
      if (slot) {
        slot.waters = (slot.waters || 0) + 1;
        slot.stage = Math.min(3, Math.floor((slot.waters + 1) / 1));
        sceneApi.rebuildGarden();
        sounds.playWaterDrop();
        saveState(slot.stage >= 3 ? `✨ 花箱 #${idx + 1} 已经枝繁叶茂盛放啦！` : `💧 给花箱 #${idx + 1} 浇了一瓢清泉，长高了一截！`);
        renderTab();
      }
      return;
    }
    if (act === 'clearPlot') {
      const idx = Number(btn.dataset.slot);
      if (idx >= 0 && idx < 6) {
        state.gardenPlots[idx] = null;
        sceneApi.rebuildGarden();
        saveState(`已清空花箱 #${idx + 1}`);
        renderTab();
      }
      return;
    }
    if (act === 'saveMail') {
      const ta = bodyEl.querySelector('#rbMailText');
      if (ta) {
        state.letters[mailSpotId] = ta.value.trim().slice(0, 160);
        saveState('✉️ 已封存到本机时光信箱，下次重游此处时会轻声浮现。');
        renderTab();
      }
      return;
    }
    if (act === 'gotoMailSpot') {
      const sp = PENGXI_RETURN_SPOTS.find((s) => s.id === mailSpotId);
      if (sp) {
        closeModal();
        exitAllPhotoStates();
        enterWalkAndTeleport(sp.x, sp.z, sp.yaw);
      }
      return;
    }
    if (act === 'speed') {
      const val = Number(btn.dataset.val) || 1;
      setSpeedTier(val);
      saveState(`已切换漫步步速至 ${val === 1 ? '慢逛 1×' : (val === 2 ? '轻快 2×' : '疾跑 3×')}`);
      renderTab();
      return;
    }
    if (act === 'toggleParkour') {
      const next = !getParkourEnabled();
      setParkourEnabled(next);
      saveState(next ? '🪙 已开启校园跑酷彩蛋，去四级台地吃金币集 18 图鉴吧！' : '已切换为安静慢逛模式（跑酷进度永久保留）');
      syncMenuButtons();
      renderTab();
      return;
    }
    if (act === 'toggleSound') {
      sounds.toggle().then(() => {
        saveState(sounds.enabled ? '🍃 已开启蓬中校园环境轻音' : '已关闭校园环境轻音');
        renderTab();
      });
    }
  });

  function syncMenuButtons() {
    const chBtn = document.getElementById('walkChildhoodToggleBtn');
    if (chBtn) {
      chBtn.textContent = `✨ 童年奇遇：${state.fantasy ? '开' : '关'}`;
      chBtn.classList.toggle('active', state.fantasy);
    }
    const pkBtn = document.getElementById('walkParkourToggleBtn');
    if (pkBtn) {
      const on = getParkourEnabled();
      pkBtn.textContent = `🪙 跑酷彩蛋：${on ? '开' : '关'}`;
      pkBtn.classList.toggle('active', on);
    }
  }

  function updateFrame(dt, nowSec) {
    sceneApi.update(dt, nowSec);
    const wp = getWalkPos();
    if (isWalkOn()) {
      const inIndoor = typeof ctx.isIndoor === 'function' ? ctx.isIndoor(wp.x, wp.z) : false;
      const simMin = typeof ctx.getSimMin === 'function' ? ctx.getSimMin() : 600;
      const yaw = typeof getWalkYaw === 'function' ? getWalkYaw() : 0;
      sounds.update(wp.x, wp.z, getWeather(), { yaw, isIndoor: inIndoor, simMin });
    } else {
      sounds.stop();
    }

    if (!isWalkOn()) {
      if (!chPill.hidden) chPill.hidden = true;
      if (!chCard.hidden) closeCard();
      if (!chPhotoBar.hidden && !sceneApi.getStats().eggModal) chPhotoBar.hidden = true;
      return;
    }

    if (++nearTick % 6 !== 0) return;
    const near = sceneApi.getNearby(wp);
    // P0 版权合规：漫步路上静默记录路过，绝不弹出任何动漫/童年角色姓名胶囊或带IP名对话卡
    near.animeActor = null;
    lastNear = near;

    if (near.eggModal || near.photoActive) {
      chPill.hidden = true;
      return;
    }
    if (activeCardEntry && near.entry !== activeCardEntry && near.following !== activeCardEntry) {
      if (Math.hypot(wp.x - activeCardEntry.x, wp.z - activeCardEntry.z) > 9.0) {
        closeCard();
      }
    }
    if (activeAnimeActor) closeCard();

    if (near.nearGarden) {
      chPill.dataset.mode = 'garden';
      chPill.innerHTML = `<span class="bang-dot">🌱</span><span>怀昔园班级小菜园 · 浇水 / 种花</span>`;
      chPill.hidden = false;
    } else if (near.nearEgg && state.fantasy) {
      chPill.dataset.mode = 'egg';
      chPill.innerHTML = `<span class="bang-dot">🎉</span><span>正门德才广场 · 童年伙伴毕业大合影</span>`;
      chPill.hidden = false;
    } else if (near.following) {
      chPill.dataset.mode = 'follow';
      chPill.innerHTML = `<span class="bang-dot">🚶</span><span>${esc(entryName(near.following))} 正在同行 · 合影 / 道别</span>`;
      chPill.hidden = false;
    } else {
      chPill.hidden = true;
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (isOpen) { closeModal(); return; }
      if (!chCard.hidden) { closeCard(); return; }
      if (sceneApi.isCameraLocked()) { exitAllPhotoStates(); return; }
    }
  });

  return {
    scene: sceneApi,
    sounds,
    attachAnimeCameos,
    openModal,
    closeModal,
    triggerFullEgg,
    exitAllPhotoStates,
    updateFrame,
    syncMenuButtons,
    isModalOpen: () => isOpen,
    getState: () => ({
      fantasy: state.fantasy,
      seenCount: state.seen.length,
      seen: [...state.seen],
      seenAnimeCount: state.seenAnime.length,
      seenAnime: [...state.seenAnime],
      animeCount: animeCameosApi ? animeCameosApi.actors.length : 0,
      className: state.className,
      gardenPlots: state.gardenPlots,
      letterCount: Object.values(state.letters).filter((v) => String(v || '').trim()).length,
      modalOpen: isOpen,
      cardOpen: !chCard.hidden,
      pillVisible: !chPill.hidden,
      pillText: chPill.textContent || '',
      photoBarVisible: !chPhotoBar.hidden,
      ...sceneApi.getStats(),
    }),
  };
}
