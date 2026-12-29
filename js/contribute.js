// 蓬溪中学 · 校友补图建校 & 老照片投稿双通道暖纸弹窗
// 预留蓬溪专属收集表占位常量（用户建好蓬溪专属收集表后仅改此 1 行即可直通；为空时走宁静De太阳族抖音主页 + 复制号兜底，绝不跳死链或外校链）
export const MODEL_CONTRIBUTE_FORM_URL = '';
export const DOUYIN_PROFILE_URL = 'https://v.douyin.com/U9_bz394S2k/';
export const DOUYIN_HANDLE = 'ningjingDetyz';
export const GITHUB_ISSUES_URL = 'https://github.com/fahaxiki67/pengxi-high/issues';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

// 蓬溪中学 7 大片区 → 建筑二级联动
export const CONTRIBUTE_ZONES = [
  {
    id: 'gate_plaza',
    label: '学苑路正门、南校门与德才广场',
    buildings: [
      '学苑路正门与风帆拱肋门房',
      '2025 改造南校门近照（急缺）',
      '德才广场全景与富临回家专车',
      '东北角后校门与学苑路街景',
      '校园夜间亮灯夜景（急缺）',
    ],
  },
  {
    id: 'admin_planet',
    label: '勤政楼、学术报告厅与天象馆',
    buildings: [
      '勤政楼（行政办公楼）外立面与东端弧塔',
      '勤政楼一层校史陈列馆内景',
      '凤凰苑花岗岩文化景墙',
      '测地线球顶天象馆外观与内景',
      '学术报告厅外景与大厅',
    ],
  },
  {
    id: 'wenchang',
    label: '文昌大楼 A–E 栋核心教学区',
    buildings: [
      '文昌大楼 A 栋 / C 栋东墙实拍标语（急缺）',
      '文昌大楼 B / D / E 栋外立面与风帆塔',
      '文昌前排连廊、双斜拉钢天桥与中轴大石梯',
      '文昌大楼教室走廊与课桌日常',
      '独立图书室 / 阅览室内外实景（急缺）',
    ],
  },
  {
    id: 'west_teach',
    label: '明谦楼、文杰楼、逸夫楼与新综合楼',
    buildings: [
      '明谦楼（实验楼）与明黄楼梯塔',
      '文杰楼（信息楼）与连廊外景',
      '逸夫楼（艺术教学中心）与玻璃裙房',
      '2025 新建综合楼（原怡园地块）外立面与广场',
      '书案路先贤浮雕墙与「未来在自己手中」雕塑',
    ],
  },
  {
    id: 'huaixi_hill',
    label: '怀昔园、跪象池与凤凰山林荫',
    buildings: [
      '怀昔园棂星门与周边石刻（急缺）',
      '怀昔园仿老校红砖二道门与「环溪听涛」八角亭',
      '跪象池、状元石拱桥与叠石假山飞瀑',
      '孔子立像、月季花园与凤凰山登山步道',
      '凤凰山四季（春樱 / 秋叶 / 冬雪）风光',
    ],
  },
  {
    id: 'life_dorms',
    label: '沁馨苑高台食堂与三苑学生公寓',
    buildings: [
      '三苑学生公寓（文凰居 / 栖梧居 / 文凤居）门牌与楼栋近照（急缺）',
      '沁馨苑高台食堂青绿幕墙外观与就餐大厅',
      '三苑宿舍区步道、斜坡与生活区日常',
      '宿舍阳台、寝室室内或校园超市老照',
      '高台俯瞰全校与凤凰山视角',
    ],
  },
  {
    id: 'sports_old',
    label: '体育运动区、航拍与西街老校记忆',
    buildings: [
      '400 米田径场、五环主席台与蓝黄看台',
      '波浪双曲多功能体育馆外景与室内球馆',
      '露天游泳池、双圆戏水池与室外篮球场',
      '近年校园无人机航拍全景（急缺）',
      '西街 20 号老校区旧照（1980s–2006，急缺）',
    ],
  },
];

export const CONTRIBUTE_ERAS = [
  '1980–2006 西街老校',
  '2006–2018 新校前期',
  '2019–2026 近年实景',
];

export const CONTRIBUTE_DETAILS = [
  '建筑正面 / 标语牌匾',
  '侧面 / 背面外立面',
  '门牌 / 走廊 / 窗格细节',
  '室内实景',
  '夜景 / 四季风光',
  '高空航拍 / 历史老照',
];

// 8 项客观盲区急缺实景速选胶囊
export const CONTRIBUTE_PRIORITY_SPOTS = [
  { label: '文昌 A/C 栋标语', zoneId: 'wenchang', building: '文昌大楼 A 栋 / C 栋东墙实拍标语（急缺）', era: '2019–2026 近年实景', details: ['建筑正面 / 标语牌匾'] },
  { label: '2025 南校门近照', zoneId: 'gate_plaza', building: '2025 改造南校门近照（急缺）', era: '2019–2026 近年实景', details: ['建筑正面 / 标语牌匾', '侧面 / 背面外立面'] },
  { label: '怀昔园棂星门', zoneId: 'huaixi_hill', building: '怀昔园棂星门与周边石刻（急缺）', era: '2019–2026 近年实景', details: ['建筑正面 / 标语牌匾', '门牌 / 走廊 / 窗格细节'] },
  { label: '校园夜景', zoneId: 'gate_plaza', building: '校园夜间亮灯夜景（急缺）', era: '2019–2026 近年实景', details: ['夜景 / 四季风光'] },
  { label: '三苑宿舍门牌', zoneId: 'life_dorms', building: '三苑学生公寓（文凰居 / 栖梧居 / 文凤居）门牌与楼栋近照（急缺）', era: '2019–2026 近年实景', details: ['门牌 / 走廊 / 窗格细节', '建筑正面 / 标语牌匾'] },
  { label: '独立图书室/阅览室', zoneId: 'wenchang', building: '独立图书室 / 阅览室内外实景（急缺）', era: '2019–2026 近年实景', details: ['室内实景', '建筑正面 / 标语牌匾'] },
  { label: '老校旧照', zoneId: 'sports_old', building: '西街 20 号老校区旧照（1980s–2006，急缺）', era: '1980–2006 西街老校', details: ['高空航拍 / 历史老照'] },
  { label: '近年无人机航拍', zoneId: 'sports_old', building: '近年校园无人机航拍全景（急缺）', era: '2019–2026 近年实景', details: ['高空航拍 / 历史老照', '侧面 / 背面外立面'] },
];

export function buildContributeSummary({ zoneLabel, building, era, details }) {
  const z = String(zoneLabel || '校园片区').trim();
  const b = String(building || '待补充建筑').trim();
  const e = String(era || CONTRIBUTE_ERAS[2]).trim();
  const d = (details && details.length) ? details.map((x) => String(x).trim()).join('、') : '外观综合参考';
  return `【蓬溪中学补图｜${z}｜${b}｜${e}｜${d}】`;
}

export async function copyPlainText(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch (_) {
    return false;
  }
}

let modalHandlers = null;

export function createContributeModal(opts = {}) {
  let mask = document.getElementById('contributeModal');
  if (mask) return mask;

  const hasFormUrl = Boolean(MODEL_CONTRIBUTE_FORM_URL && /^https?:\/\//i.test(MODEL_CONTRIBUTE_FORM_URL));
  const primaryChannelUrl = hasFormUrl ? MODEL_CONTRIBUTE_FORM_URL : DOUYIN_PROFILE_URL;
  const primaryBtnText = hasFormUrl ? '📤 复制说明并打开蓬中收集表 →' : '📤 复制说明并去抖音发给宁静De太阳族 →';

  mask = document.createElement('div');
  mask.id = 'contributeModal';
  mask.className = 'card-modal contrib-modal';
  mask.setAttribute('aria-hidden', 'true');
  mask.setAttribute('role', 'dialog');
  mask.setAttribute('aria-label', '蓬溪中学校友补图建校与老照片投稿');

  const priorityHtml = CONTRIBUTE_PRIORITY_SPOTS.map((sp, i) => (
    `<button type="button" class="contrib-spot-chip" data-spot-idx="${i}">${escHtml(sp.label)}</button>`
  )).join('');

  const zoneOptsHtml = CONTRIBUTE_ZONES.map((z) => (
    `<option value="${escHtml(z.id)}">${escHtml(z.label)}</option>`
  )).join('');

  const eraHtml = CONTRIBUTE_ERAS.map((era, idx) => (
    `<label class="contrib-choice"><input type="radio" name="contribEra" value="${escHtml(era)}"${idx === 2 ? ' checked' : ''}><span>${escHtml(era)}</span></label>`
  )).join('');

  const detailHtml = CONTRIBUTE_DETAILS.map((det, idx) => (
    `<label class="contrib-choice"><input type="checkbox" name="contribDetail" value="${escHtml(det)}"${idx === 0 ? ' checked' : ''}><span>${escHtml(det)}</span></label>`
  )).join('');

  mask.innerHTML = `
    <div class="card-dialog contrib-dialog">
      <div class="card-dialog-head">
        <div>
          <h3>📷 补图建校 · 老照片投稿</h3>
          <p>把凤凰山下学苑路 289 号与西街老校的细节修得更真实，所有来稿仅审核入库，不直接公开</p>
        </div>
        <button id="contribCloseBtn" type="button" class="btn-icon" aria-label="关闭">✕</button>
      </div>

      <div class="contrib-tabs" role="tablist">
        <button type="button" class="contrib-tab active" data-ctab="model" role="tab" aria-selected="true">🏛 补拍 3D 校园实景</button>
        <button type="button" class="contrib-tab" data-ctab="photo" role="tab" aria-selected="false">🎞 投稿老照 / 班级回忆入驻</button>
      </div>

      <div id="contribPaneModel" class="contrib-pane">
        <p class="contrib-intro">目前全校 12 组核心建筑与四级台地虽已实景精修，但仍有文昌 A/C 栋标语、2025 南校门近照、怀昔园棂星门、校园夜景与三苑门牌等客观盲区缺少清晰参考。先点选对应位置复制定位说明，再私信发给站长即可帮我们把 3D 蓬中修得更像！</p>

        <div class="contrib-sec">
          <div class="contrib-sec-title">🎯 当前 8 项急缺实景（点一下自动填入下方定位）</div>
          <div id="contribPriorityList" class="contrib-spots">${priorityHtml}</div>
        </div>

        <div class="contrib-card">
          <div class="contrib-sec-title">📍 蓬中 7 大片区与建筑位置速配</div>
          <div class="contrib-grid">
            <label class="card-field">
              <span>所属片区</span>
              <select id="contribZoneSel">${zoneOptsHtml}</select>
            </label>
            <label class="card-field">
              <span>具体建筑或场景</span>
              <select id="contribBldSel"></select>
            </label>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">拍摄年代</div>
            <div class="contrib-choices" id="contribEraGroup">${eraHtml}</div>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">可补充的细节（可多选）</div>
            <div class="contrib-choices" id="contribDetailGroup">${detailHtml}</div>
          </div>
          <div class="contrib-preview-box">
            <span class="contrib-preview-lbl">定位说明预览（一键复制，发给站长时粘贴附在图片旁即可）：</span>
            <code id="contribPreviewText" class="contrib-preview-code"></code>
          </div>
        </div>

        <div id="contribFeedback" class="contrib-feedback" hidden role="status" aria-live="polite"></div>

        <div class="contrib-foot">
          <button id="contribCopyHandleBtn" type="button" class="alumni-btn-soft">📋 复制抖音号：${DOUYIN_HANDLE}</button>
          <button id="contribCopyBtn" type="button" class="alumni-btn-soft">📋 仅复制定位说明</button>
          <button id="contribGoBtn" type="button" class="alumni-btn-primary">${primaryBtnText}</button>
        </div>
      </div>

      <div id="contribPanePhoto" class="contrib-pane" hidden>
        <div class="contrib-photo-cards">
          <article class="contrib-way-card">
            <strong>📮 校园老照片 / 活动合影投稿</strong>
            <p>欢迎投递西街老校、运动会、成人礼、百日誓师、晚会、课堂或宿舍日常等无水印老照片；如发现画面有误或不便展示的身影，也可随时联系核实撤除。</p>
            <div class="contrib-way-btns">
              <a class="alumni-btn-primary" href="${escHtml(primaryChannelUrl)}" target="_blank" rel="noopener noreferrer">${hasFormUrl ? '打开蓬中收集表 →' : '打开宁静De太阳族抖音主页 ↗'}</a>
              <button id="contribPhotoCopyHandleBtn" type="button" class="alumni-btn-soft">复制抖音号 ${DOUYIN_HANDLE}</button>
            </div>
          </article>
          <article class="contrib-way-card">
            <strong>🔐 班级专属加密回忆相册入驻</strong>
            <p>想为自己那一届、自己班建立独立暗号保护的拍立得回忆墙？可先在「🎞 同学回忆」页由创建人本地加密生成 <code>.pxclass.json</code> 回忆包（仅你们班掌握暗号），发给同学群或投稿入驻。</p>
            <button id="contribGoAlumniCreateBtn" type="button" class="alumni-btn-soft">✨ 去创建我们班的回忆相册 →</button>
          </article>
        </div>
      </div>

      <p class="contrib-legal-note">公益非商用提示：本页面由宁静De太阳族制作，纯属蓬溪中学校友公益留念、非学校官网，严禁商用；来稿版权仍归原作者所有，仅作公益校园还原参考或署名展示，随时可联系抖音号 ${DOUYIN_HANDLE} 申请撤除。</p>
    </div>`;

  document.body.appendChild(mask);

  const zoneSel = mask.querySelector('#contribZoneSel');
  const bldSel = mask.querySelector('#contribBldSel');
  const previewEl = mask.querySelector('#contribPreviewText');
  const feedbackEl = mask.querySelector('#contribFeedback');
  const paneModel = mask.querySelector('#contribPaneModel');
  const panePhoto = mask.querySelector('#contribPanePhoto');

  function setTab(tab) {
    const isModel = tab !== 'photo';
    paneModel.hidden = !isModel;
    panePhoto.hidden = isModel;
    mask.querySelectorAll('.contrib-tab').forEach((b) => {
      const on = (b.dataset.ctab === (isModel ? 'model' : 'photo'));
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  function syncBuildings(preferBuilding = null) {
    const z = CONTRIBUTE_ZONES.find((item) => item.id === zoneSel.value) || CONTRIBUTE_ZONES[0];
    bldSel.innerHTML = z.buildings.map((b) => `<option value="${escHtml(b)}">${escHtml(b)}</option>`).join('');
    if (preferBuilding && z.buildings.includes(preferBuilding)) {
      bldSel.value = preferBuilding;
    }
    updatePreview();
  }

  function getSelection() {
    const z = CONTRIBUTE_ZONES.find((item) => item.id === zoneSel.value) || CONTRIBUTE_ZONES[0];
    const eraInput = mask.querySelector('input[name="contribEra"]:checked');
    const detailInputs = Array.from(mask.querySelectorAll('input[name="contribDetail"]:checked'));
    return {
      zoneId: z.id,
      zoneLabel: z.label,
      building: bldSel.value || z.buildings[0],
      era: eraInput ? eraInput.value : CONTRIBUTE_ERAS[2],
      details: detailInputs.map((el) => el.value),
    };
  }

  function updatePreview() {
    const summary = buildContributeSummary(getSelection());
    previewEl.textContent = summary;
    return summary;
  }

  function showFeedback(msg) {
    feedbackEl.textContent = String(msg || '');
    feedbackEl.hidden = !msg;
  }

  function applySpotPreset(spot) {
    if (!spot) return;
    zoneSel.value = spot.zoneId;
    syncBuildings(spot.building);
    if (spot.era) {
      const radio = mask.querySelector(`input[name="contribEra"][value="${spot.era}"]`);
      if (radio) radio.checked = true;
    }
    if (Array.isArray(spot.details) && spot.details.length) {
      mask.querySelectorAll('input[name="contribDetail"]').forEach((cb) => {
        cb.checked = spot.details.includes(cb.value);
      });
    }
    updatePreview();
  }

  function closeModal() {
    mask.classList.remove('open');
    mask.setAttribute('aria-hidden', 'true');
  }

  mask.querySelectorAll('.contrib-tab').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.ctab));
  });
  zoneSel.addEventListener('change', () => syncBuildings());
  bldSel.addEventListener('change', updatePreview);
  mask.querySelector('#contribEraGroup').addEventListener('change', updatePreview);
  mask.querySelector('#contribDetailGroup').addEventListener('change', updatePreview);

  mask.querySelectorAll('.contrib-spot-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.spotIdx);
      const sp = CONTRIBUTE_PRIORITY_SPOTS[idx];
      mask.querySelectorAll('.contrib-spot-chip').forEach((b) => b.classList.toggle('active', b === btn));
      applySpotPreset(sp);
      showFeedback(`已定位到「${sp.label}」，点下方按钮即可自动复制定位说明并发给宁静De太阳族。`);
    });
  });

  mask.querySelector('#contribCopyHandleBtn').addEventListener('click', async () => {
    await copyPlainText(DOUYIN_HANDLE);
    showFeedback(`已复制抖音号：${DOUYIN_HANDLE}，打开抖音搜索即可联系宁静De太阳族投图。`);
  });

  mask.querySelector('#contribPhotoCopyHandleBtn').addEventListener('click', async () => {
    await copyPlainText(DOUYIN_HANDLE);
    const btn = mask.querySelector('#contribPhotoCopyHandleBtn');
    if (btn) {
      btn.textContent = `已复制 ${DOUYIN_HANDLE}`;
      setTimeout(() => { btn.textContent = `复制抖音号 ${DOUYIN_HANDLE}`; }, 2000);
    }
  });

  mask.querySelector('#contribCopyBtn').addEventListener('click', async () => {
    const txt = updatePreview();
    await copyPlainText(txt);
    showFeedback(`已复制定位说明：${txt}，私信或投稿时直接粘贴即可。`);
  });

  mask.querySelector('#contribGoBtn').addEventListener('click', async () => {
    const txt = updatePreview();
    await copyPlainText(txt);
    if (hasFormUrl) {
      showFeedback('已自动复制定位说明，正在新标签打开蓬溪中学专属收集表…');
      window.open(MODEL_CONTRIBUTE_FORM_URL, '_blank', 'noopener,noreferrer');
    } else {
      showFeedback(`已自动复制定位说明：${txt}，正在打开宁静De太阳族抖音主页（如未跳转可搜抖音号 ${DOUYIN_HANDLE}）。`);
      window.open(DOUYIN_PROFILE_URL, '_blank', 'noopener,noreferrer');
    }
  });

  mask.querySelector('#contribGoAlumniCreateBtn').addEventListener('click', () => {
    closeModal();
    if (typeof opts.onOpenAlumniCreator === 'function') opts.onOpenAlumniCreator();
  });

  mask.querySelector('#contribCloseBtn').addEventListener('click', closeModal);
  mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mask.classList.contains('open')) closeModal(); });

  zoneSel.value = 'wenchang';
  syncBuildings('文昌大楼 A 栋 / C 栋东墙实拍标语（急缺）');

  modalHandlers = {
    mask,
    setTab,
    applySpotPreset,
    getSelection,
    getSummary: updatePreview,
    showFeedback,
    closeModal,
    zoneSel,
    syncBuildings,
  };
  return mask;
}

export function openContributeModal(options = {}) {
  const { preset = null, tab = 'model', onOpenAlumniCreator = null } = typeof options === 'string'
    ? { preset: options }
    : (options || {});
  createContributeModal({ onOpenAlumniCreator });
  if (!modalHandlers) return null;
  modalHandlers.showFeedback('');
  modalHandlers.setTab(tab);
  if (preset) {
    const sp = CONTRIBUTE_PRIORITY_SPOTS.find((x) => x.label.includes(preset) || x.building.includes(preset));
    if (sp) modalHandlers.applySpotPreset(sp);
  }
  modalHandlers.mask.classList.add('open');
  modalHandlers.mask.setAttribute('aria-hidden', 'false');
  const dlg = modalHandlers.mask.querySelector('.contrib-dialog');
  const r = dlg.getBoundingClientRect();
  return {
    opened: modalHandlers.mask.classList.contains('open'),
    summary: modalHandlers.getSummary(),
    channelUrl: (MODEL_CONTRIBUTE_FORM_URL && /^https?:\/\//i.test(MODEL_CONTRIBUTE_FORM_URL))
      ? MODEL_CONTRIBUTE_FORM_URL
      : DOUYIN_PROFILE_URL,
    formUrlReserved: MODEL_CONTRIBUTE_FORM_URL,
    insideViewport: r.left >= -1 && r.top >= -1 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1,
  };
}

export function closeContributeModal() {
  if (modalHandlers) modalHandlers.closeModal();
}
