// 蓬溪中学 3D 校园 · 零费用轻量多人在线同屏引擎（原生 WebSocket 直连 Supabase Realtime Phoenix Channel / 本地 WS 中转）
// 默认单机零连接、0 新增三角面、0 新增纹理；仅漫步态主动开启同屏后建连，复用 js/people.js 蓬溪 8 角色。
import * as THREE from 'three';
import { makePerson, poseWalk, guideProxy } from './people.js?v=33';

export const MULTIPLAYER_CONFIG = {
  provider: 'supabase', // 'supabase' | 'ws'
  endpoint: '',         // 预留 Supabase 项目地址（为空时自动优雅降级单机漫步 0 报错）
  anonKey: '',          // 预留 Supabase Publishable / Anon Key
  roomPrefix: 'pengxi_high',
  roomCapacity: 36,
  maxVisiblePeers: 24,
  nearDetailDist: 32,
  farProxyDist: 120,
  labelDist: 28,
};

export const COHORT_OPTIONS = [
  '校友', '高2026级', '高2025级', '高2024级', '高2023级', '高2022级',
  '高2021级', '高2020级', '高2019级', '高2018级', '高2017级', '高2016级',
  '高2015级', '高2014级', '高2012级', '高2010级', '高2008级', '高2006级',
  '初中部', '老校校友',
];

export const QUICK_EMOTES = [
  { id: 'wave', icon: '👋', label: '凤凰山下打招呼', text: '👋 凤凰山下打招呼', anim: 'wave' },
  { id: 'canteen', icon: '🏃', label: '一起冲沁馨苑', text: '🏃 一起冲沁馨苑', anim: 'cheer' },
  { id: 'photo', icon: '📷', label: '怀昔园合影', text: '📷 怀昔园合影', anim: 'wave' },
  { id: 'ball', icon: '⚽', label: '操场约球', text: '⚽ 操场约球', anim: 'cheer' },
  { id: 'parkour', icon: '✨', label: '跑酷冲呀', text: '✨ 跑酷冲呀', anim: 'cheer' },
];

const QUICK_EMOTE_MAP = new Map(QUICK_EMOTES.map((e) => [e.id, e]));
const DEFAULT_NICKS = ['凤凰山校友', '文昌同窗', '怀昔书友', '沁馨干饭友', '蓬中学子', '学苑路校友'];
const PROFILE_STORAGE_KEY = 'pengxi_mp_profile_v1';

const MP_SENSITIVE_RE = /操你|草你|肏|日你|干你妈|你妈逼|妈逼|傻逼|煞笔|沙比|傻比|sb|cnm|nmsl|tmd|他妈的|她妈的|草泥马|操蛋|去死|滚蛋|智障|脑残|贱人|婊子|妓女|嫖娼|做爱|性交|强奸|乱伦|色情|黄片|成人网|赌博|博彩|六合彩|代开发票|办证|枪支|冰毒|海洛因|大麻|毒品|传销|法轮功|台独|藏独|疆独|港独|反共|fuck|shit|bitch|asshole|cunt|dick|porn/gi;

export function sanitizeNickname(raw, fallback = '') {
  const base = String(raw || '')
    .replace(/[\r\n\t<>]/g, '')
    .replace(MP_SENSITIVE_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 10);
  if (base) return base;
  return fallback || DEFAULT_NICKS[Math.floor(Math.random() * DEFAULT_NICKS.length)];
}

export function sanitizeCohort(raw) {
  const s = String(raw || '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 6);
  return COHORT_OPTIONS.includes(s) ? s : '校友';
}

function genClientId() {
  const rnd = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-4);
  return `px_${ts}${rnd}`;
}

function shortAngleDiff(from, to) {
  const d = to - from;
  return Math.atan2(Math.sin(d), Math.cos(d));
}

function readRuntimeOverrideConfig() {
  const cfg = { ...MULTIPLAYER_CONFIG };
  try {
    const sp = new URLSearchParams(location.search || '');
    const wsOverride = sp.get('mp_ws');
    const supaUrl = sp.get('mp_supa_url');
    const supaKey = sp.get('mp_supa_key');
    const roomOverride = sp.get('mp_room');
    const offlineSim = sp.get('mp_offline');
    if (offlineSim === '1') {
      cfg.endpoint = '';
      cfg.anonKey = '';
      cfg.runtimeOverride = 'offline_sim';
    } else if (wsOverride) {
      cfg.provider = 'ws';
      cfg.endpoint = wsOverride;
      cfg.runtimeOverride = 'ws';
    } else if (supaUrl) {
      cfg.provider = 'supabase';
      cfg.endpoint = supaUrl;
      if (supaKey !== null) cfg.anonKey = supaKey;
      cfg.runtimeOverride = 'supabase';
    }
    if (roomOverride) {
      cfg.fixedRoom = roomOverride.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
    }
  } catch (_) {}
  return cfg;
}

export class PengxiMultiplayerSystem {
  constructor(ctx) {
    this.campus = ctx.campus;
    this.camera = ctx.camera;
    this.roles = Array.isArray(ctx.roles) && ctx.roles.length ? ctx.roles : [];
    this.getLocalState = ctx.getLocalState;
    this.groundYAt = ctx.groundYAt;
    this.isPointBlocked = ctx.isPointBlocked;
    this.getSeasonKey = ctx.getSeasonKey || (() => 'summer');
    this.teleportLocal = ctx.teleportLocal;
    this.stageEl = ctx.stageEl || document.getElementById('stage');
    this.labelLayer = ctx.labelLayer || document.getElementById('peerLabelLayer');
    this.onStateChange = ctx.onStateChange || (() => {});

    this.config = readRuntimeOverrideConfig();
    this.clientId = genClientId();
    this.profile = this._loadProfile();
    this.status = 'offline'; // offline | connecting | online | reconnecting
    this.statusReason = '';
    this.roomIndex = 1;
    this.roomId = this.config.fixedRoom || `${this.config.roomPrefix}_1`;

    // 离线态严格保持空组且不可见：0 新增三角面、0 DrawCall、0 WebGL 纹理、0 WebSocket
    this.group = new THREE.Group();
    this.group.name = 'pengxiMultiplayerPeersGroup';
    this.group.userData.noBatch = true;
    this.group.visible = false;

    this._sharedShadowGeo = null;
    this.peers = new Map();

    this.ws = null;
    this._phxRef = 1;
    this._joinRef = null;
    this._hbTimer = null;
    this._reconnectTimer = null;
    this._reconnectAttempts = 0;
    this._maxReconnects = 3;
    this._manualDisconnect = true;

    this._sendAccum = 0;
    this._uiSyncAccum = 0;
    this._lastSentSig = '';
    this._lastSentAt = 0;
    this._clock = 0;
    this._selfEmote = null;
    this._selfBubbleEl = null;
    this._projVec = new THREE.Vector3();
    this._lastEmoteSentAt = 0;
    this._stats = { sentPackets: 0, recvPackets: 0, lastPacketBytes: 0 };

    this._onPageHide = () => {
      if (this.status !== 'offline') this.disconnect({ silent: true, reason: '' });
    };
    window.addEventListener('pagehide', this._onPageHide);
    window.addEventListener('beforeunload', this._onPageHide);
  }

  _loadProfile() {
    let saved = null;
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {}
    const cohort = sanitizeCohort(saved && saved.cohort ? saved.cohort : '高2019级');
    const nick = sanitizeNickname(
      saved && saved.nick ? saved.nick : '',
      DEFAULT_NICKS[Math.floor(Math.random() * DEFAULT_NICKS.length)]
    );
    return { nick, cohort };
  }

  _saveProfile() {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(this.profile));
    } catch (_) {}
  }

  setProfile({ nick, cohort } = {}) {
    if (nick !== undefined) this.profile.nick = sanitizeNickname(nick, this.profile.nick);
    if (cohort !== undefined) this.profile.cohort = sanitizeCohort(cohort);
    this._saveProfile();
    if (this.status === 'online') {
      this._sendPresenceTrack();
      this._sendLocalState(true);
    }
    this._emitState();
    return { ...this.profile };
  }

  getLocalRoleIndex() {
    const st = this.getLocalState ? this.getLocalState() : null;
    const rid = st && st.roleId ? st.roleId : (this.roles[0] ? this.roles[0].id : '');
    const idx = this.roles.findIndex((r) => r.id === rid);
    return idx >= 0 ? idx : 0;
  }

  getOnlineCount() {
    if (this.status !== 'online') return 0;
    return 1 + this.peers.size;
  }

  getPeerList() {
    const st = this.getLocalState ? this.getLocalState() : { x: 112, z: -41 };
    const px = Number.isFinite(st.x) ? st.x : 112;
    const pz = Number.isFinite(st.z) ? st.z : -41;
    const now = performance.now();
    const arr = [];
    for (const peer of this.peers.values()) {
      const dist = Math.hypot(peer.curX - px, peer.curZ - pz);
      const role = this.roles[peer.roleIdx] || this.roles[0];
      arr.push({
        id: peer.id,
        nick: peer.nick,
        cohort: peer.cohort,
        roleIdx: peer.roleIdx,
        roleName: role ? (role.short || role.label) : '蓝白校服',
        x: +peer.curX.toFixed(2),
        y: +peer.curY.toFixed(2),
        z: +peer.curZ.toFixed(2),
        dist: +dist.toFixed(1),
        emoteText: peer.emoteText && now < peer.emoteUntil ? peer.emoteText : '',
      });
    }
    arr.sort((a, b) => a.dist - b.dist);
    return arr;
  }

  getSnapshot() {
    return {
      status: this.status,
      reason: this.statusReason,
      provider: this.config.provider,
      roomPrefix: this.config.roomPrefix,
      roomId: this.roomId,
      roomIndex: this.roomIndex,
      clientId: this.clientId,
      profile: { ...this.profile },
      onlineCount: this.getOnlineCount(),
      peerCount: this.peers.size,
      peers: this.getPeerList(),
      configured: this.isConfigured(),
      stats: { ...this._stats },
    };
  }

  isConfigured() {
    if (!this.config.endpoint) return false;
    if (this.config.provider === 'supabase' && !this.config.anonKey) return false;
    return true;
  }

  _emitState() {
    try { this.onStateChange(this.getSnapshot()); } catch (_) {}
  }

  _setStatus(status, reason = '') {
    this.status = status;
    this.statusReason = reason;
    const st = this.getLocalState ? this.getLocalState() : null;
    this.group.visible = (status === 'online' || status === 'reconnecting') && Boolean(st && st.walkOn);
    this._emitState();
  }

  connect(opts = {}) {
    if (opts.provider !== undefined) this.config.provider = opts.provider;
    if (opts.endpoint !== undefined) this.config.endpoint = opts.endpoint;
    if (opts.anonKey !== undefined) this.config.anonKey = opts.anonKey;
    if (opts.roomId !== undefined) this.config.fixedRoom = opts.roomId;

    if (!this.isConfigured()) {
      this._manualDisconnect = true;
      this._setStatus('offline', '在线同屏通道暂未配置，当前为单机漫步（可直接单机预览快捷表情）');
      return { ok: false, reason: 'not_configured' };
    }
    if (this.status === 'online' || this.status === 'connecting') {
      return { ok: true, status: this.status, roomId: this.roomId };
    }
    this._manualDisconnect = false;
    this._reconnectAttempts = 0;
    this.roomIndex = opts.roomIndex || 1;
    this.roomId = this.config.fixedRoom || `${this.config.roomPrefix}_${this.roomIndex}`;
    this._openSocket();
    return { ok: true, status: this.status, roomId: this.roomId };
  }

  disconnect({ silent = false, reason = '' } = {}) {
    this._manualDisconnect = true;
    clearTimeout(this._reconnectTimer);
    this._reconnectTimer = null;
    clearInterval(this._hbTimer);
    this._hbTimer = null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        if (this.config.provider === 'supabase') {
          this._sendPhx(`realtime:${this.roomId}`, 'broadcast', {
            type: 'broadcast', event: 'leave', payload: { id: this.clientId },
          });
          this._sendPhx(`realtime:${this.roomId}`, 'presence', {
            type: 'presence', event: 'untrack', payload: {},
          });
        } else {
          this.ws.send(JSON.stringify({ t: 'leave', id: this.clientId }));
        }
      } catch (_) {}
    }
    this._teardownSocket();
    this._clearAllPeers();
    this._clearSelfBubble();
    if (!silent) {
      this._setStatus('offline', reason);
    } else {
      this.status = 'offline';
      this.statusReason = reason;
      this.group.visible = false;
    }
    return { ok: true, status: this.status };
  }

  _teardownSocket() {
    clearInterval(this._hbTimer);
    this._hbTimer = null;
    const sock = this.ws;
    this.ws = null;
    if (sock) {
      sock.onopen = null;
      sock.onmessage = null;
      sock.onerror = null;
      sock.onclose = null;
      try { sock.close(); } catch (_) {}
    }
  }

  _buildWsUrl() {
    if (this.config.provider === 'supabase') {
      const base = this.config.endpoint.replace(/\/+$/, '').replace(/^http/, 'ws');
      return `${base}/realtime/v1/websocket?apikey=${encodeURIComponent(this.config.anonKey)}&vsn=1.0.0`;
    }
    const base = this.config.endpoint.replace(/^http/, 'ws');
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}room=${encodeURIComponent(this.roomId)}&id=${encodeURIComponent(this.clientId)}`;
  }

  _sendPhx(topic, event, payload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return null;
    const ref = String(this._phxRef++);
    this.ws.send(JSON.stringify({ topic, event, payload, ref }));
    return ref;
  }

  _sendPresenceTrack() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const meta = {
      id: this.clientId,
      n: this.profile.nick,
      c: this.profile.cohort,
      r: this.getLocalRoleIndex(),
    };
    if (this.config.provider === 'supabase') {
      this._sendPhx(`realtime:${this.roomId}`, 'presence', {
        type: 'presence', event: 'track', payload: meta,
      });
    } else {
      this.ws.send(JSON.stringify({ t: 'join', ...meta }));
    }
  }

  _openSocket() {
    this._teardownSocket();
    this._setStatus(
      this._reconnectAttempts > 0 ? 'reconnecting' : 'connecting',
      this._reconnectAttempts > 0
        ? `正在尝试重连（${this._reconnectAttempts}/${this._maxReconnects}）`
        : '正在连接蓬中在线大厅…'
    );
    let sock;
    try {
      sock = new WebSocket(this._buildWsUrl());
    } catch (_) {
      this._handleSocketFailure();
      return;
    }
    this.ws = sock;
    const connectTimeout = setTimeout(() => {
      if (this.ws === sock && sock.readyState !== WebSocket.OPEN) {
        try { sock.close(); } catch (_) {}
      }
    }, 8000);

    sock.onopen = () => {
      clearTimeout(connectTimeout);
      if (this.ws !== sock) return;
      if (this.config.provider === 'supabase') {
        this._phxRef = 1;
        this._joinRef = this._sendPhx(`realtime:${this.roomId}`, 'phx_join', {
          config: {
            broadcast: { ack: false, self: false },
            presence: { key: this.clientId },
          },
        });
        this._hbTimer = setInterval(() => {
          this._sendPhx('phoenix', 'heartbeat', {});
        }, 25000);
      } else {
        this._reconnectAttempts = 0;
        this._setStatus('online', '');
        this._sendPresenceTrack();
        this._sendLocalState(true);
        this._hbTimer = setInterval(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            try { this.ws.send(JSON.stringify({ t: 'ping' })); } catch (_) {}
          }
        }, 25000);
      }
    };

    sock.onmessage = (ev) => {
      if (this.ws !== sock) return;
      let msg;
      try { msg = JSON.parse(String(ev.data)); } catch (_) { return; }
      this._stats.recvPackets++;
      if (this.config.provider === 'supabase') this._handleSupabaseMessage(msg);
      else this._handleGenericWsMessage(msg);
    };

    sock.onerror = () => {
      clearTimeout(connectTimeout);
      // 静默交由 onclose 统一退避重连或切回单机，绝不抛未捕获异常
    };

    sock.onclose = () => {
      clearTimeout(connectTimeout);
      if (this.ws !== sock) return;
      this._teardownSocket();
      if (this._manualDisconnect) return;
      this._handleSocketFailure();
    };
  }

  _handleSocketFailure() {
    if (this._manualDisconnect) return;
    if (this._reconnectAttempts < this._maxReconnects) {
      this._reconnectAttempts++;
      const delay = 1200 * Math.pow(2, this._reconnectAttempts - 1);
      this._setStatus('reconnecting', `网络波动，${Math.round(delay / 1000)} 秒后重试（${this._reconnectAttempts}/${this._maxReconnects}）`);
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = setTimeout(() => {
        if (!this._manualDisconnect) this._openSocket();
      }, delay);
    } else {
      this._clearAllPeers();
      this._setStatus('offline', '暂未连上在线服务，已切回单机漫步');
    }
  }

  _handleSupabaseMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    const ev = msg.event;
    if (ev === 'phx_reply' && msg.ref === this._joinRef) {
      if (msg.payload && msg.payload.status === 'ok') {
        this._reconnectAttempts = 0;
        this._setStatus('online', '');
        this._sendPresenceTrack();
        this._sendLocalState(true);
      } else {
        this._teardownSocket();
        this._handleSocketFailure();
      }
      return;
    }
    if (ev === 'presence_state' && msg.payload && typeof msg.payload === 'object') {
      const keys = Object.keys(msg.payload);
      // 单房满 36 人自动分流 2 号房
      if (!this.config.fixedRoom && this.roomIndex === 1 && keys.length >= this.config.roomCapacity) {
        this.roomIndex = 2;
        this.roomId = `${this.config.roomPrefix}_2`;
        this._clearAllPeers();
        this._openSocket();
        return;
      }
      let changed = false;
      for (const [k, entry] of Object.entries(msg.payload)) {
        if (k === this.clientId) continue;
        const meta = entry && Array.isArray(entry.metas) && entry.metas[0] ? entry.metas[0] : null;
        if (meta) {
          this._upsertPeerMeta(k, meta);
          changed = true;
        }
      }
      if (changed) this._emitState();
      return;
    }
    if (ev === 'presence_diff' && msg.payload) {
      let changed = false;
      const joins = msg.payload.joins || {};
      const leaves = msg.payload.leaves || {};
      for (const [k, entry] of Object.entries(joins)) {
        if (k === this.clientId) continue;
        const meta = entry && Array.isArray(entry.metas) && entry.metas[0] ? entry.metas[0] : null;
        if (meta) {
          this._upsertPeerMeta(k, meta);
          changed = true;
        }
      }
      for (const k of Object.keys(leaves)) {
        if (this._removePeer(k)) changed = true;
      }
      if (changed) {
        this._sendLocalState(true);
        this._emitState();
      }
      return;
    }
    if (ev === 'broadcast' && msg.payload) {
      const bEv = msg.payload.event;
      const data = msg.payload.payload;
      if (!data || data.id === this.clientId) return;
      if (bEv === 'state') this._applyPeerState(data);
      else if (bEv === 'emote') this._applyPeerEmote(data);
      else if (bEv === 'leave') {
        if (this._removePeer(data.id)) this._emitState();
      }
    }
  }

  _handleGenericWsMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'roster' && Array.isArray(msg.peers)) {
      if (!this.config.fixedRoom && this.roomIndex === 1 && msg.peers.length >= this.config.roomCapacity) {
        this.roomIndex = 2;
        this.roomId = `${this.config.roomPrefix}_2`;
        this._clearAllPeers();
        this._openSocket();
        return;
      }
      let changed = false;
      for (const p of msg.peers) {
        if (!p || p.id === this.clientId) continue;
        this._upsertPeerMeta(p.id, p);
        changed = true;
      }
      if (changed) this._emitState();
    } else if (msg.t === 'join' && msg.id && msg.id !== this.clientId) {
      this._upsertPeerMeta(msg.id, msg);
      this._sendLocalState(true);
      this._emitState();
    } else if (msg.t === 'state' && msg.d && msg.d.id !== this.clientId) {
      this._applyPeerState(msg.d);
    } else if (msg.t === 'emote' && msg.id && msg.id !== this.clientId) {
      this._applyPeerEmote(msg);
    } else if (msg.t === 'leave' && msg.id) {
      if (this._removePeer(msg.id)) this._emitState();
    }
  }

  _ensureShadowGeo() {
    if (this._sharedShadowGeo) return;
    const disc = new THREE.CircleGeometry(0.40, 24).rotateX(-Math.PI / 2);
    const colors = new Float32Array(disc.attributes.position.count * 4);
    colors[3] = 0.42;
    disc.setAttribute('color', new THREE.BufferAttribute(colors, 4));
    this._sharedShadowGeo = disc;
  }

  _buildPeerVisual(peer) {
    this._ensureShadowGeo();
    const role = this.roles[peer.roleIdx] || this.roles[0];
    const season = this.getSeasonKey();
    const root = new THREE.Group();
    root.name = 'remotePeer_' + peer.id;
    root.userData.noBatch = true;

    const detailHolder = new THREE.Group();
    const parts = makePerson(role.profile, season);
    detailHolder.add(parts.model);

    const proxyHolder = new THREE.Group();
    const proxyRes = guideProxy(role.profile.shirt || 0x3E6E96, role.profile.height || 0.96);
    proxyHolder.add(proxyRes.group);
    proxyHolder.visible = false;

    const shadowMat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    });
    const shadow = new THREE.Mesh(this._sharedShadowGeo, shadowMat);
    shadow.position.y = 0.018;

    root.add(detailHolder, proxyHolder, shadow);
    this.group.add(root);

    peer.root = root;
    peer.detailHolder = detailHolder;
    peer.proxyHolder = proxyHolder;
    peer.proxyMat = proxyRes.topMat;
    peer.parts = parts;
    peer.shadow = shadow;
    peer.shadowMat = shadowMat;
    peer.builtRoleIdx = peer.roleIdx;
    peer.builtSeason = season;
  }

  _disposePeerVisual(peer) {
    if (peer.root) {
      this.group.remove(peer.root);
      peer.root.traverse((obj) => {
        if (obj.isMesh && obj.geometry && obj.geometry !== this._sharedShadowGeo) {
          if (peer.detailHolder && this._isDescendantOf(obj, peer.detailHolder)) {
            try { obj.geometry.dispose(); } catch (_) {}
          }
        }
      });
      if (peer.proxyMat) {
        try { peer.proxyMat.dispose(); } catch (_) {}
      }
      if (peer.shadowMat) {
        try { peer.shadowMat.dispose(); } catch (_) {}
      }
      peer.root = null;
      peer.detailHolder = null;
      peer.proxyHolder = null;
      peer.proxyMat = null;
      peer.parts = null;
      peer.shadow = null;
      peer.shadowMat = null;
    }
  }

  _isDescendantOf(child, parent) {
    let cur = child;
    while (cur) {
      if (cur === parent) return true;
      cur = cur.parent;
    }
    return false;
  }

  _ensurePeerLabelEl(peer) {
    if (peer.labelEl || !this.labelLayer) return;
    const wrap = document.createElement('div');
    wrap.className = 'peer-tag hidden';
    wrap.innerHTML = '<div class="peer-emote hidden"></div><div class="peer-pill"><span class="peer-cohort"></span><span class="peer-nick"></span></div>';
    this.labelLayer.appendChild(wrap);
    peer.labelEl = wrap;
    peer.emoteEl = wrap.querySelector('.peer-emote');
    peer.cohortEl = wrap.querySelector('.peer-cohort');
    peer.nickEl = wrap.querySelector('.peer-nick');
    this._syncPeerLabelText(peer);
  }

  _syncPeerLabelText(peer) {
    if (!peer.labelEl) return;
    if (peer.cohortEl) peer.cohortEl.textContent = peer.cohort;
    if (peer.nickEl) peer.nickEl.textContent = peer.nick;
  }

  _upsertPeerMeta(id, meta) {
    let peer = this.peers.get(id);
    const hasRole = meta && meta.r !== undefined && meta.r !== null && Number.isFinite(Number(meta.r));
    const maxRole = Math.max(0, this.roles.length - 1);
    const roleIdx = hasRole ? Math.max(0, Math.min(maxRole, Number(meta.r))) : (peer ? peer.roleIdx : 0);
    const nick = (meta && meta.n) ? sanitizeNickname(meta.n, peer ? peer.nick : '蓬中校友') : (peer ? peer.nick : '蓬中校友');
    const cohort = (meta && meta.c) ? sanitizeCohort(meta.c) : (peer ? peer.cohort : '校友');
    const now = performance.now();
    if (!peer) {
      const st = this.getLocalState ? this.getLocalState() : { x: 112, z: -41 };
      const defX = Number.isFinite(st.x) ? st.x : 112;
      const defZ = Number.isFinite(st.z) ? st.z : -41;
      const defY = this.groundYAt ? this.groundYAt(defX, defZ) : 2.35;
      peer = {
        id, nick, cohort, roleIdx,
        hasPose: false,
        curX: defX, curY: defY, curZ: defZ, curYaw: 0,
        tgtX: defX, tgtY: defY, tgtZ: defZ, tgtYaw: 0,
        curJumpY: 0, tgtJumpY: 0, curFlip: 0, tgtFlip: 0,
        moving: false, sprinting: false,
        phase: Math.random() * Math.PI * 2, moveSmooth: 0, runSmooth: 0, airSmooth: 0,
        emoteText: '', emoteAnim: '', emoteUntil: 0,
        lastSeen: now,
        root: null, detailHolder: null, proxyHolder: null, proxyMat: null, parts: null, shadow: null, shadowMat: null,
        builtRoleIdx: -1, builtSeason: '',
        labelEl: null, emoteEl: null, cohortEl: null, nickEl: null,
      };
      this.peers.set(id, peer);
    } else {
      peer.nick = nick;
      peer.cohort = cohort;
      if (hasRole) peer.roleIdx = roleIdx;
      peer.lastSeen = now;
      this._syncPeerLabelText(peer);
    }
    return peer;
  }

  _applyPeerState(d) {
    const peer = this._upsertPeerMeta(d.id, d);
    const x = Number(d.x), z = Number(d.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const rawY = Number.isFinite(Number(d.y)) ? Number(d.y) : (this.groundYAt ? this.groundYAt(x, z) : 2.35);
    const yaw = Number.isFinite(Number(d.yaw)) ? Number(d.yaw) : 0;
    const jy = Math.max(0, Math.min(12, Number(d.jy) || 0));
    const fl = Number.isFinite(Number(d.fl)) ? Number(d.fl) : 0;

    const wasHasPose = peer.hasPose;
    if (!peer.hasPose) {
      peer.curX = x; peer.curY = rawY; peer.curZ = z; peer.curYaw = yaw;
      peer.curJumpY = jy; peer.curFlip = fl;
      peer.hasPose = true;
    }
    peer.tgtX = x; peer.tgtY = rawY; peer.tgtZ = z; peer.tgtYaw = yaw;
    peer.tgtJumpY = jy; peer.tgtFlip = fl;
    peer.moving = Boolean(d.mv);
    peer.sprinting = Boolean(d.sp);
    peer.lastSeen = performance.now();

    if (d.em) {
      this._applyPeerEmote({ id: d.id, em: d.em, n: peer.nick, c: peer.cohort });
    } else if (!wasHasPose) {
      this._emitState();
    }
  }

  _applyPeerEmote(data) {
    const em = QUICK_EMOTE_MAP.get(data.em);
    if (!em) return;
    const peer = this._upsertPeerMeta(data.id, data);
    peer.emoteText = em.text;
    peer.emoteAnim = em.anim || 'wave';
    peer.emoteUntil = performance.now() + 3600;
    peer.lastSeen = performance.now();
    this._emitState();
  }

  _removePeer(id) {
    const peer = this.peers.get(id);
    if (!peer) return false;
    this._disposePeerVisual(peer);
    if (peer.labelEl && peer.labelEl.parentNode) peer.labelEl.parentNode.removeChild(peer.labelEl);
    this.peers.delete(id);
    return true;
  }

  _clearAllPeers() {
    for (const id of Array.from(this.peers.keys())) this._removePeer(id);
    this.peers.clear();
  }

  _clearSelfBubble() {
    this._selfEmote = null;
    if (this._selfBubbleEl && this._selfBubbleEl.parentNode) {
      this._selfBubbleEl.parentNode.removeChild(this._selfBubbleEl);
    }
    this._selfBubbleEl = null;
  }

  sendQuickEmote(emoteId) {
    const em = QUICK_EMOTE_MAP.get(emoteId);
    if (!em) return { ok: false, reason: 'unknown_emote' };
    const now = performance.now();
    if (now - this._lastEmoteSentAt < 600) return { ok: false, reason: 'cooldown' };
    this._lastEmoteSentAt = now;
    this._selfEmote = { text: em.text, anim: em.anim, until: now + 3600 };

    if (this.status === 'online' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      const payload = { id: this.clientId, em: em.id, n: this.profile.nick, c: this.profile.cohort };
      if (this.config.provider === 'supabase') {
        this._sendPhx(`realtime:${this.roomId}`, 'broadcast', {
          type: 'broadcast', event: 'emote', payload,
        });
      } else {
        this.ws.send(JSON.stringify({ t: 'emote', ...payload }));
      }
      this._stats.sentPackets++;
    }
    return { ok: true, emote: em };
  }

  _isSafeLandingPoint(cx, cz, refY, allowStepDiff = 1.8) {
    if (!Number.isFinite(cx) || !Number.isFinite(cz)) return false;
    if (this.isPointBlocked && this.isPointBlocked(cx, cz, 1.05)) return false;
    if (!this.groundYAt) return true;
    const gy = this.groundYAt(cx, cz);
    if (!Number.isFinite(gy)) return false;
    if (Number.isFinite(refY) && Math.abs(gy - refY) > allowStepDiff) return false;
    // 四级台地防陡崖与挡墙边缘检测：落点四周 0.65m 邻域不得存在垂直断崖
    const probeOffsets = [[0.65, 0], [-0.65, 0], [0, 0.65], [0, -0.65]];
    for (let i = 0; i < probeOffsets.length; i++) {
      const nx = cx + probeOffsets[i][0];
      const nz = cz + probeOffsets[i][1];
      if (this.isPointBlocked && this.isPointBlocked(nx, nz, 0.35)) return false;
      const ny = this.groundYAt(nx, nz);
      if (Math.abs(ny - gy) > 0.42) return false;
    }
    return true;
  }

  teleportToPeer(peerId) {
    const peer = this.peers.get(peerId);
    if (!peer || !this.teleportLocal) return { ok: false, reason: 'peer_not_found' };
    const px = peer.curX, pz = peer.curZ;
    const peerGy = this.groundYAt ? this.groundYAt(px, pz) : peer.curY;
    let tx = null, tz = null;

    // 第一轮：优先同台地（高差 ≤1.8m）且零建筑/水体/陡崖冲突
    const radii = [2.6, 3.6, 1.8, 4.8, 6.2];
    for (const radius of radii) {
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const cx = px + Math.cos(ang) * radius;
        const cz = pz + Math.sin(ang) * radius;
        if (this._isSafeLandingPoint(cx, cz, peerGy, 1.8)) {
          tx = cx; tz = cz;
          break;
        }
      }
      if (tx !== null) break;
    }
    // 第二轮兜底：若同伴恰站窄台边，放宽台地高差仍严守零穿模零掉崖
    if (tx === null) {
      for (const radius of [2.4, 4.0, 6.0, 8.5]) {
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const cx = px + Math.cos(ang) * radius;
          const cz = pz + Math.sin(ang) * radius;
          if (this._isSafeLandingPoint(cx, cz, peerGy, 4.5)) {
            tx = cx; tz = cz;
            break;
          }
        }
        if (tx !== null) break;
      }
    }
    // 最终兜底：仅取安全原点（绝不穿模或掉崖）
    if (tx === null) {
      if (this._isSafeLandingPoint(px, pz, peerGy, 4.5)) {
        tx = px; tz = pz;
      } else {
        tx = 112; tz = -41;
      }
    }
    // 蓬溪局部系正向 +Z：面向同伴的偏航角为 atan2(px - tx, pz - tz)
    const lookYaw = Math.hypot(px - tx, pz - tz) > 0.1 ? Math.atan2(px - tx, pz - tz) : 0;
    const ok = this.teleportLocal(tx, tz, lookYaw);
    if (!ok) return { ok: false, reason: 'teleport_blocked' };
    this._sendLocalState(true);
    const landY = this.groundYAt ? this.groundYAt(tx, tz) : 0;
    return { ok: true, targetPeerId: peerId, x: +tx.toFixed(2), y: +landY.toFixed(2), z: +tz.toFixed(2) };
  }

  _buildLocalStatePacket(includeIdentity = false) {
    const st = this.getLocalState ? this.getLocalState() : null;
    if (!st) return null;
    const pkt = {
      id: this.clientId,
      r: this.getLocalRoleIndex(),
      x: +Number(st.x || 0).toFixed(1),
      y: +Number(st.y || 0).toFixed(1),
      z: +Number(st.z || 0).toFixed(1),
      yaw: +Number(st.avatarYaw || 0).toFixed(2),
      mv: st.moving ? 1 : 0,
      sp: st.sprinting ? 1 : 0,
      jy: +Number(st.jumpY || 0).toFixed(1),
      fl: +Number(st.jumpFlip || 0).toFixed(2),
    };
    if (includeIdentity) {
      pkt.n = this.profile.nick;
      pkt.c = this.profile.cohort;
    }
    return pkt;
  }

  _sendLocalState(force = false) {
    if (this.status !== 'online' || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const st = this.getLocalState ? this.getLocalState() : null;
    if (!st || !st.walkOn) return;
    const now = performance.now();
    const isHeartbeat = (now - this._lastSentAt) >= 2500;
    const pkt = this._buildLocalStatePacket(false);
    if (!pkt) return;
    const sig = `${pkt.r}|${pkt.x}|${pkt.y}|${pkt.z}|${pkt.yaw}|${pkt.mv}|${pkt.sp}|${pkt.jy}|${pkt.fl}|${this.profile.nick}|${this.profile.cohort}`;
    if (!force && sig === this._lastSentSig && !isHeartbeat) return;
    this._lastSentSig = sig;
    this._lastSentAt = now;

    this._stats.lastPacketBytes = JSON.stringify(pkt).length;
    this._stats.sentPackets++;

    try {
      if (this.config.provider === 'supabase') {
        this._sendPhx(`realtime:${this.roomId}`, 'broadcast', {
          type: 'broadcast', event: 'state', payload: pkt,
        });
      } else {
        this.ws.send(JSON.stringify({ t: 'state', d: pkt }));
      }
    } catch (_) {}
  }

  update(dt, inWalkNow) {
    // 退出漫步态时立刻离场并清空全部远端分身与 DOM 标签
    if (!inWalkNow) {
      if (this.status !== 'offline') {
        this.disconnect({ reason: '' });
      }
      this.group.visible = false;
      this._clearSelfBubble();
      return;
    }

    this._clock += dt;
    this._updateSelfBubble();

    if (this.status !== 'online') {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;

    // 10Hz 节流状态广播（静止自动降频至 2.5s 心跳）
    this._sendAccum += dt;
    if (this._sendAccum >= 0.1) {
      this._sendAccum = 0;
      this._sendLocalState(false);
    }
    // 面板距离实时轻刷新（0.6s 节流，UI 内部做文本脏检查零重排）
    this._uiSyncAccum += dt;
    if (this._uiSyncAccum >= 0.6) {
      this._uiSyncAccum = 0;
      if (this.peers.size > 0) this._emitState();
    }

    const now = performance.now();
    const st = this.getLocalState ? this.getLocalState() : { x: 112, z: -41 };
    const px = Number.isFinite(st.x) ? st.x : 112;
    const pz = Number.isFinite(st.z) ? st.z : -41;
    const smoothK = 1 - Math.exp(-dt * 12);
    const animK = 1 - Math.exp(-dt * 14);
    const airK = 1 - Math.exp(-dt * 24);
    const curSeason = this.getSeasonKey();

    // 清理超时失联僵尸节点（>18s 无响应）
    let removedAny = false;
    for (const [id, peer] of Array.from(this.peers.entries())) {
      if (now - peer.lastSeen > 18000) {
        this._removePeer(id);
        removedAny = true;
      }
    }
    if (removedAny) this._emitState();

    const sorted = Array.from(this.peers.values());
    for (const peer of sorted) {
      peer._dist = Math.hypot(peer.tgtX - px, peer.tgtZ - pz);
    }
    sorted.sort((a, b) => a._dist - b._dist);

    const stageW = this.stageEl ? this.stageEl.clientWidth : window.innerWidth;
    const stageH = this.stageEl ? this.stageEl.clientHeight : window.innerHeight;

    for (let idx = 0; idx < sorted.length; idx++) {
      const peer = sorted[idx];
      const withinCap = idx < this.config.maxVisiblePeers && peer.hasPose && peer._dist <= this.config.farProxyDist;

      if (peer.hasPose) {
        const jumpDist = Math.hypot(peer.tgtX - peer.curX, peer.tgtZ - peer.curZ);
        if (jumpDist > 22) {
          peer.curX = peer.tgtX; peer.curY = peer.tgtY; peer.curZ = peer.tgtZ;
          peer.curYaw = peer.tgtYaw; peer.curJumpY = peer.tgtJumpY; peer.curFlip = peer.tgtFlip;
        } else {
          peer.curX += (peer.tgtX - peer.curX) * smoothK;
          peer.curY += (peer.tgtY - peer.curY) * smoothK;
          peer.curZ += (peer.tgtZ - peer.curZ) * smoothK;
          peer.curYaw += shortAngleDiff(peer.curYaw, peer.tgtYaw) * smoothK;
          peer.curJumpY += (peer.tgtJumpY - peer.curJumpY) * Math.min(1, dt * 18);
          peer.curFlip += (peer.tgtFlip - peer.curFlip) * Math.min(1, dt * 18);
        }
      }

      if (!withinCap) {
        if (peer.root) peer.root.visible = false;
        if (peer.labelEl) peer.labelEl.classList.add('hidden');
        continue;
      }

      if (!peer.root || peer.builtRoleIdx !== peer.roleIdx || peer.builtSeason !== curSeason) {
        this._disposePeerVisual(peer);
        this._buildPeerVisual(peer);
      }

      const groundY = this.groundYAt ? this.groundYAt(peer.curX, peer.curZ) : peer.curY;
      peer.root.visible = true;
      peer.root.position.set(peer.curX, groundY + 0.02 + peer.curJumpY, peer.curZ);
      peer.root.rotation.y = peer.curYaw;
      if (peer.shadow && peer.shadowMat) {
        peer.shadow.position.y = 0.018 - peer.curJumpY;
        peer.shadowMat.opacity = 1 / (1 + peer.curJumpY * 0.67);
      }

      const useDetail = peer._dist <= this.config.nearDetailDist;
      peer.detailHolder.visible = useDetail;
      peer.proxyHolder.visible = !useDetail;

      if (useDetail && peer.parts) {
        peer.moveSmooth += (Number(peer.moving) - peer.moveSmooth) * animK;
        peer.airSmooth += (Number(peer.curJumpY > 0.05) - peer.airSmooth) * airK;
        peer.runSmooth += (Number(peer.moving && peer.sprinting && peer.curJumpY <= 0.05) - peer.runSmooth) * animK;
        const role = this.roles[peer.roleIdx] || this.roles[0];
        const spdMult = role && role.speedMult ? role.speedMult : 1.0;
        peer.phase += dt * (8.4 + peer.runSmooth * 8.2) * spdMult * peer.moveSmooth;
        const coat = Boolean(role && role.profile && ['skirt', 'labcoat', 'longcoat'].includes(role.profile.style));
        poseWalk(
          peer.parts, peer.phase, peer.moveSmooth,
          peer.runSmooth * (1 - peer.airSmooth), peer.airSmooth, peer.curFlip,
          this._clock, coat
        );
        // 快捷表情挥手/欢呼动作叠加
        if (peer.emoteUntil > now && peer.parts.sides) {
          const remain = Math.min(1, (peer.emoteUntil - now) / 600);
          for (const { s, arm, elbow } of peer.parts.sides) {
            if (s > 0 || peer.emoteAnim === 'cheer') {
              arm.rotation.z = s * (0.12 + 1.32 * remain);
              arm.rotation.x = -0.26 * remain;
              elbow.rotation.z = s * (1.22 + 0.34 * Math.sin(this._clock * 9.2)) * remain;
            }
          }
        }
      }

      // ≤28m 近身校友展示半透明头顶轻标与快捷气泡（带顶栏防遮夹紧；先转 campus 世界坐标再投影！）
      if (peer._dist <= this.config.labelDist && this.labelLayer) {
        this._ensurePeerLabelEl(peer);
        this._projVec.set(peer.curX, groundY + peer.curJumpY + 1.92, peer.curZ)
          .applyMatrix4(this.campus.matrixWorld)
          .project(this.camera);
        const onScreen = this._projVec.z >= -1 && this._projVec.z <= 1 &&
          this._projVec.x >= -1.05 && this._projVec.x <= 1.05 &&
          this._projVec.y >= -1.05 && this._projVec.y <= 1.05;
        if (onScreen) {
          const sx = Math.max(48, Math.min(stageW - 48, (this._projVec.x * 0.5 + 0.5) * stageW));
          const showEmote = Boolean(peer.emoteText && now < peer.emoteUntil);
          const sy = Math.max(showEmote ? 102 : 76, Math.min(stageH - 22, (-this._projVec.y * 0.5 + 0.5) * stageH));
          peer.labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          peer.labelEl.classList.remove('hidden');
          if (peer.emoteEl) {
            peer.emoteEl.classList.toggle('hidden', !showEmote);
            if (showEmote && peer.emoteEl.textContent !== peer.emoteText) {
              peer.emoteEl.textContent = peer.emoteText;
            }
          }
        } else {
          peer.labelEl.classList.add('hidden');
        }
      } else if (peer.labelEl) {
        peer.labelEl.classList.add('hidden');
      }
    }
  }

  _updateSelfBubble() {
    const now = performance.now();
    if (!this._selfEmote || now >= this._selfEmote.until || !this.labelLayer) {
      if (this._selfBubbleEl) this._selfBubbleEl.classList.add('hidden');
      return;
    }
    if (!this._selfBubbleEl) {
      const el = document.createElement('div');
      el.className = 'peer-tag self-tag hidden';
      el.innerHTML = '<div class="peer-emote"></div>';
      this.labelLayer.appendChild(el);
      this._selfBubbleEl = el;
    }
    const st = this.getLocalState ? this.getLocalState() : null;
    if (!st) return;
    const stageW = this.stageEl ? this.stageEl.clientWidth : window.innerWidth;
    const stageH = this.stageEl ? this.stageEl.clientHeight : window.innerHeight;
    const emEl = this._selfBubbleEl.querySelector('.peer-emote');
    if (emEl && emEl.textContent !== this._selfEmote.text) emEl.textContent = this._selfEmote.text;

    if (!st.thirdPerson) {
      this._selfBubbleEl.style.transform = `translate3d(${(stageW * 0.5).toFixed(1)}px, ${Math.round(stageH * 0.24)}px, 0) translate(-50%, -100%)`;
      this._selfBubbleEl.classList.remove('hidden');
      return;
    }
    this._projVec.set(st.x, st.y + (st.jumpY || 0) + 1.96, st.z)
      .applyMatrix4(this.campus.matrixWorld)
      .project(this.camera);
    if (this._projVec.z >= -1 && this._projVec.z <= 1) {
      const sx = Math.max(48, Math.min(stageW - 48, (this._projVec.x * 0.5 + 0.5) * stageW));
      const sy = Math.max(82, Math.min(stageH - 22, (-this._projVec.y * 0.5 + 0.5) * stageH));
      this._selfBubbleEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      this._selfBubbleEl.classList.remove('hidden');
    } else {
      this._selfBubbleEl.classList.add('hidden');
    }
  }

  audit() {
    const cleanNickTest = sanitizeNickname('测试sb昵称超长123456789');
    const nickFilteredOK = !cleanNickTest.toLowerCase().includes('sb') && cleanNickTest.length <= 10;
    const emotesText = QUICK_EMOTES.map((e) => e.label + e.text).join(' ');
    const emotesCleanOK = !MP_SENSITIVE_RE.test(emotesText) && QUICK_EMOTES.every((e) => e.id && e.icon && e.label && e.text);
    MP_SENSITIVE_RE.lastIndex = 0;
    const offlineZeroFootprint = this.status === 'offline'
      ? (this.group.children.length === 0 && !this.group.visible && this.ws === null)
      : true;
    return {
      status: this.status,
      provider: this.config.provider,
      roomPrefix: this.config.roomPrefix,
      configured: this.isConfigured(),
      peerCount: this.peers.size,
      groupChildren: this.group.children.length,
      groupVisible: this.group.visible,
      quickEmoteCount: QUICK_EMOTES.length,
      nickFilteredOK,
      emotesCleanOK,
      offlineZeroFootprint,
      passed: QUICK_EMOTES.length === 5 && this.config.roomPrefix === 'pengxi_high' && nickFilteredOK && emotesCleanOK && offlineZeroFootprint,
    };
  }
}
