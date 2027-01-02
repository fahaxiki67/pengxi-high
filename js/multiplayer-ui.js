// 蓬溪中学 3D 校园 · 在线同屏大厅半透明面板与快捷互动微栏（延续 v27/v28 轻量 HUD 零挡屏规范）
import { COHORT_OPTIONS, QUICK_EMOTES } from './multiplayer.js?v=45';

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class PengxiMultiplayerUI {
  constructor({ system, walkHudEl, onOpen, onStatusHint }) {
    this.system = system;
    this.walkHudEl = walkHudEl || document.getElementById('walkHud');
    this.onOpen = onOpen || (() => {});
    this.onStatusHint = onStatusHint || (() => {});
    this.btnEl = document.getElementById('walkOnlineBtn');
    this.panelEl = null;
    this.isOpen = false;
    this._peerListMode = '';
    this._buildPanel();
    this._bindEvents();
    this.render(this.system.getSnapshot());
  }

  _buildPanel() {
    const panel = document.createElement('aside');
    panel.id = 'mpPanel';
    panel.className = 'mp-panel hidden';
    panel.setAttribute('aria-label', '蓬中校友在线同屏大厅');
    const cohortOpts = COHORT_OPTIONS.map((c) => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
    const emoteBtns = QUICK_EMOTES.map((e) =>
      `<button type="button" class="mp-emote-btn" data-emote="${escHtml(e.id)}" title="${escHtml(e.label)}"><span>${e.icon}</span><span>${escHtml(e.label)}</span></button>`
    ).join('');

    panel.innerHTML = `
      <div class="mp-head">
        <div class="mp-title-wrap">
          <strong>🌐 蓬中校友同屏</strong>
          <span id="mpStateBadge" class="mp-badge offline">单机漫步</span>
        </div>
        <button id="mpCloseBtn" type="button" class="mp-close" aria-label="收起同屏面板">×</button>
      </div>
      <div class="mp-profile-row">
        <select id="mpCohortSel" class="mp-select" aria-label="选择届别">${cohortOpts}</select>
        <input id="mpNickInput" class="mp-input" type="text" lang="zh-CN" maxlength="10" placeholder="昵称（≤10字）" aria-label="校友昵称">
        <button id="mpToggleBtn" type="button" class="mp-toggle-btn">开启同屏</button>
      </div>
      <div id="mpStatusNote" class="mp-note">默认单机零消耗，点「开启同屏」与同游蓬中校友实时相遇。</div>
      <div class="mp-section">
        <div class="mp-sec-title">蓬中快捷表情</div>
        <div class="mp-emotes" id="mpEmotes">${emoteBtns}</div>
      </div>
      <div class="mp-section">
        <div class="mp-sec-title"><span>在线校友</span><span id="mpRoomTag" class="mp-room-tag"></span></div>
        <div id="mpPeerList" class="mp-peer-list"></div>
      </div>
    `;
    (this.walkHudEl || document.body).appendChild(panel);
    this.panelEl = panel;
    this.stateBadge = panel.querySelector('#mpStateBadge');
    this.cohortSel = panel.querySelector('#mpCohortSel');
    this.nickInput = panel.querySelector('#mpNickInput');
    this.toggleBtn = panel.querySelector('#mpToggleBtn');
    this.statusNote = panel.querySelector('#mpStatusNote');
    this.roomTag = panel.querySelector('#mpRoomTag');
    this.peerListEl = panel.querySelector('#mpPeerList');
  }

  _bindEvents() {
    if (this.btnEl) {
      this.btnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.togglePanel();
      });
    }
    this.panelEl.querySelector('#mpCloseBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });
    this.panelEl.addEventListener('pointerdown', (e) => e.stopPropagation());

    let imeComposing = false;
    this.nickInput.addEventListener('compositionstart', () => { imeComposing = true; });
    this.nickInput.addEventListener('compositionend', () => { imeComposing = false; });

    const commitProfile = () => {
      const updated = this.system.setProfile({
        nick: this.nickInput.value,
        cohort: this.cohortSel.value,
      });
      this.nickInput.value = updated.nick;
      this.cohortSel.value = updated.cohort;
    };
    this.cohortSel.addEventListener('change', () => {
      commitProfile();
      this.cohortSel.blur();
    });
    this.nickInput.addEventListener('change', commitProfile);
    this.nickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !imeComposing && !e.isComposing) {
        commitProfile();
        this.nickInput.blur();
      }
    });

    this.toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      commitProfile();
      if (this.system.status === 'offline') {
        const r = this.system.connect();
        if (!r.ok && r.reason === 'not_configured') {
          this.onStatusHint('在线同屏通道暂未配置，当前保持单机漫步');
        }
      } else {
        this.system.disconnect({ reason: '已切回单机漫步' });
      }
    });

    this.panelEl.querySelectorAll('.mp-emote-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = this.system.sendQuickEmote(btn.dataset.emote);
        if (res.ok && res.emote) {
          this.onStatusHint(
            this.system.status === 'online'
              ? `已向同屏校友发送「${res.emote.text}」`
              : `单机预览「${res.emote.text}」（开启同屏可实时互动）`
          );
        }
      });
    });

    this.peerListEl.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-tp-peer]') : null;
      if (!btn) return;
      e.stopPropagation();
      const pid = btn.dataset.tpPeer;
      const r = this.system.teleportToPeer(pid);
      if (r.ok) {
        this.close();
        this.onStatusHint('已安全传送到校友附近，挥个手打招呼吧！');
      } else {
        this.onStatusHint('未能定位到该校友，请稍后再试');
      }
    });

    document.addEventListener('pointerdown', (e) => {
      if (!this.isOpen) return;
      if (this.panelEl.contains(e.target) || (this.btnEl && this.btnEl.contains(e.target))) return;
      this.close();
    }, true);
    document.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') {
        e.stopPropagation();
        this.close();
      }
    });
  }

  open() {
    this.onOpen(this.panelEl);
    this.isOpen = true;
    this.panelEl.classList.remove('hidden');
    document.body.classList.add('mp-panel-open');
    if (this.btnEl) this.btnEl.setAttribute('aria-expanded', 'true');
    this.render(this.system.getSnapshot());
  }

  close() {
    if (!this.isOpen && this.panelEl.classList.contains('hidden')) return;
    this.isOpen = false;
    this.panelEl.classList.add('hidden');
    document.body.classList.remove('mp-panel-open');
    if (this.btnEl) this.btnEl.setAttribute('aria-expanded', 'false');
  }

  togglePanel() {
    if (this.isOpen) this.close();
    else this.open();
  }

  render(snap) {
    if (!snap) return;
    if (this.btnEl) {
      this.btnEl.classList.toggle('is-online', snap.status === 'online');
      this.btnEl.classList.toggle('is-busy', snap.status === 'connecting' || snap.status === 'reconnecting');
      if (snap.status === 'online') {
        this.btnEl.innerHTML = `<span class="mp-dot"></span><span class="mp-btn-lbl">在线</span> ${snap.onlineCount}`;
      } else if (snap.status === 'connecting') {
        this.btnEl.textContent = '连接中…';
      } else if (snap.status === 'reconnecting') {
        this.btnEl.textContent = '重连中…';
      } else {
        this.btnEl.innerHTML = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg><span class="mp-btn-lbl">同屏</span>';
      }
    }

    if (document.activeElement !== this.nickInput) this.nickInput.value = snap.profile.nick;
    if (document.activeElement !== this.cohortSel) this.cohortSel.value = snap.profile.cohort;

    this.stateBadge.className = 'mp-badge ' + snap.status;
    if (snap.status === 'online') {
      this.stateBadge.textContent = `在线 ${snap.onlineCount} 人`;
      this.toggleBtn.textContent = '退出同屏';
      this.toggleBtn.classList.add('is-danger');
      this.roomTag.textContent = `${snap.roomIndex}号校园`;
      this.statusNote.textContent = '已连入蓬中同屏大厅 · 仅同步位置与快捷表情，不存聊天记录。';
    } else if (snap.status === 'connecting') {
      this.stateBadge.textContent = '连接中…';
      this.toggleBtn.textContent = '取消连接';
      this.toggleBtn.classList.add('is-danger');
      this.roomTag.textContent = '';
      this.statusNote.textContent = snap.reason || '正在连接蓬中实时大厅…';
    } else if (snap.status === 'reconnecting') {
      this.stateBadge.textContent = '离线重连';
      this.toggleBtn.textContent = '退回单机';
      this.toggleBtn.classList.add('is-danger');
      this.roomTag.textContent = '';
      this.statusNote.textContent = snap.reason || '网络波动，正在尝试重新连接…';
    } else {
      this.stateBadge.textContent = '单机漫步';
      this.toggleBtn.textContent = '开启同屏';
      this.toggleBtn.classList.remove('is-danger');
      this.roomTag.textContent = '';
      this.statusNote.textContent = snap.reason || '默认单机零消耗，点「开启同屏」与同游蓬中校友实时相遇。';
    }

    // 在线名单按 peer.id 原地复用 DOM 节点，避免高频重绘打断「📍 找TA」点击
    if (snap.status !== 'online') {
      if (this._peerListMode !== 'offline') {
        this._peerListMode = 'offline';
        this.peerListEl.innerHTML = '<div class="mp-empty">当前为单机漫步；开启同屏后可看到此刻同游蓬中的校友，并一键安全传送到 TA 身边。</div>';
      }
      return;
    }
    if (!snap.peers.length) {
      const emptyKey = `empty:${snap.profile.cohort}:${snap.profile.nick}`;
      if (this._peerListMode !== emptyKey) {
        this._peerListMode = emptyKey;
        this.peerListEl.innerHTML = `<div class="mp-empty">房间里暂时只有你 1 人（${escHtml(snap.profile.cohort)} · ${escHtml(snap.profile.nick)}），分享网页给蓬中校友就能同屏逛母校！</div>`;
      }
      return;
    }
    if (this._peerListMode !== 'list') {
      this._peerListMode = 'list';
      this.peerListEl.innerHTML = '';
    }
    const aliveIds = new Set(snap.peers.map((p) => p.id));
    for (const child of Array.from(this.peerListEl.children)) {
      const cid = child.dataset ? child.dataset.peerRow : '';
      if (!cid || !aliveIds.has(cid)) child.remove();
    }
    for (let i = 0; i < snap.peers.length; i++) {
      const p = snap.peers[i];
      let row = this.peerListEl.querySelector(`[data-peer-row="${CSS.escape(p.id)}"]`);
      if (!row) {
        row = document.createElement('div');
        row.className = 'mp-peer-row';
        row.dataset.peerRow = p.id;
        row.innerHTML = `
          <div class="mp-peer-meta">
            <span class="mp-peer-name"><span class="mp-peer-cohort"></span><span class="mp-peer-nick"></span></span>
            <span class="mp-peer-sub"></span>
          </div>
          <button type="button" class="mp-tp-btn" data-tp-peer="${escHtml(p.id)}">📍 找TA</button>
        `;
        this.peerListEl.appendChild(row);
      }
      const cEl = row.querySelector('.mp-peer-cohort');
      const nEl = row.querySelector('.mp-peer-nick');
      const sEl = row.querySelector('.mp-peer-sub');
      if (cEl && cEl.textContent !== p.cohort) cEl.textContent = p.cohort;
      if (nEl && nEl.textContent !== p.nick) nEl.textContent = p.nick;
      const subTxt = `${p.roleName} · 距你 ${Math.round(p.dist)}m${p.emoteText ? ' · ' + p.emoteText : ''}`;
      if (sEl && sEl.textContent !== subTxt) sEl.textContent = subTxt;
    }
  }
}
