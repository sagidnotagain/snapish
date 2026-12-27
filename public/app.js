(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');

  // ---------- icons (inline SVG, no emoji) ----------
  const ICONS = {
    ghost: '<path class="solid" d="M12 2a7 7 0 0 0-7 7v11l2.5-2 2.5 2 2-2 2 2 2.5-2 2.5 2V9a7 7 0 0 0-7-7z"/><circle class="eye" cx="9" cy="10" r="1.6"/><circle class="eye" cx="15" cy="10" r="1.6"/>',
    chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/>',
    stories: '<circle cx="12" cy="12" r="9"/><path class="solid" d="M10 8.5v7l5.5-3.5z"/>',
    flip: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4z"/>',
    camOff: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4z"/><line x1="2" y1="2" x2="22" y2="22"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    mirror: '<path d="M12 3v18"/><path d="M8 7l-5 5 5 5z"/><path d="M16 7l5 5-5 5z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/>',
    micOff: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="3" y1="3" x2="21" y2="21"/>',
    camOn: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4z"/>',
    starS: '<path class="solid" d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    heartS: '<path class="solid" d="M12 21l-1.4-1.3C5.4 15.1 2 12 2 8.2 2 5.1 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.1 22 8.2c0 3.8-3.4 6.9-8.6 11.5z"/>',
    boltS: '<path class="solid" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    chev: '<polyline points="6 9 12 15 18 9"/>',
    sparkS: '<path class="solid" d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/>',
  };

  function icon(name) {
    return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  function applyStaticIcons() {
    document.querySelectorAll('[data-icon]').forEach((el) => {
      const markup = ICONS[el.dataset.icon] || '';
      if (el.tagName.toLowerCase() === 'svg') el.innerHTML = markup;
      else el.innerHTML = icon(el.dataset.icon);
    });
  }

  // ---------- constants ----------
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  const FILTERS = [
    { name: 'Normal', css: 'none' },
    { name: 'Noir', css: 'grayscale(1) contrast(1.25)' },
    { name: 'Warm', css: 'sepia(0.35) saturate(1.4) brightness(1.05)' },
    { name: 'Vintage', css: 'sepia(0.6) contrast(0.9) brightness(0.95) hue-rotate(-10deg)' },
    { name: 'Vivid', css: 'saturate(1.9) contrast(1.1)' },
    { name: 'Cool', css: 'hue-rotate(25deg) saturate(1.2) brightness(1.05)' },
    { name: 'Dreamy', css: 'blur(0.6px) brightness(1.12) saturate(1.3)' },
  ];
  const STICKER_SET = [
    { kind: 'star', icon: 'starS', color: '#fffc00' },
    { kind: 'heart', icon: 'heartS', color: '#ff4d8d' },
    { kind: 'bolt', icon: 'boltS', color: '#ffffff' },
    { kind: 'spark', icon: 'sparkS', color: '#3ad0ff' },
  ];
  const STORY = '__story__';
  const PHOTO_MS = 5000;
  const VIDEO_MAX_MS = 15000;
  const MAX_REC_MS = 10000;
  const LONG_PRESS_MS = 250;
  const STORY_TTL_MS = 24 * 60 * 60 * 1000;

  const canvas = $('preview');
  const ctx = canvas.getContext('2d');
  const cam = $('src');

  const state = {
    me: null,
    avatars: {},          // username -> data URL (or null)
    online: [],           // other users online
    chats: {},            // peer -> [{ mine, text }]
    unread: {},           // peer -> count
    activeChat: null,
    inbox: [],            // received snaps (view once)
    stories: [],          // { id, author, media, mediaType, caption, ts }
    seen: new Set(JSON.parse(localStorage.getItem('snapish_seen') || '[]')),
    sentCount: 0,
    filterIdx: 0,
    front: true,
    mirror: localStorage.getItem('snapish_mirror') !== '0',
    sticker: null,        // currently selected sticker type
    stickers: [],         // placed stickers: { kind, color, x, y } with x/y in 0..1
    frozen: null,         // captured snap (data URL)
    frozenKind: 'photo',
    call: null,
  };

  let ws = null;
  let token = localStorage.getItem('snapish_token');
  let authMode = 'login';
  let camStream = null;
  let viewerId = null;
  let viewTimer = null;

  // recording
  let pressTimer = null;
  let recorder = null;
  let recChunks = [];
  let recAudio = null;
  let recTimeout = null;
  let recording = false;
  let stopRequested = false;

  // story viewer
  const SV = { author: null, list: [], i: 0, timer: null };

  // ---------- small helpers ----------
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.add('hidden'), 2400);
  }

  function show(id, on) { $(id).classList.toggle('hidden', !on); }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function initial(name) { return (name || '?').charAt(0).toUpperCase(); }

  function paintAvatar(el, name) {
    const pic = state.avatars[name];
    el.style.backgroundImage = pic ? `url("${pic}")` : '';
    el.style.backgroundSize = 'cover';
    el.style.backgroundPosition = 'center';
    el.textContent = pic ? '' : initial(name);
  }

  function avatarEl(name, size = '') {
    const el = document.createElement('span');
    el.className = ('avatar ' + size).trim();
    paintAvatar(el, name);
    return el;
  }

  function ringEl(name, seen) {
    const ring = document.createElement('span');
    ring.className = 'ring' + (seen ? ' seen' : '');
    ring.appendChild(avatarEl(name));
    return ring;
  }

  function roundBtn(iconName, label, onClick, extra = '') {
    const b = document.createElement('button');
    b.className = 'round dark ' + extra;
    b.setAttribute('aria-label', label);
    b.innerHTML = icon(iconName);
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return b;
  }

  function makeRow({ node, title, sub, actions, badge, onClick }) {
    const li = document.createElement('li');
    li.className = 'row';
    const left = document.createElement('div');
    left.className = 'row-left';
    left.appendChild(node);
    const main = document.createElement('div');
    main.className = 'row-main';
    const t = document.createElement('span');
    t.className = 'row-name';
    t.textContent = title;
    main.appendChild(t);
    if (sub) {
      const s = document.createElement('span');
      s.className = 'row-sub';
      s.textContent = sub;
      main.appendChild(s);
    }
    left.appendChild(main);
    li.appendChild(left);
    if (actions && actions.length) {
      const a = document.createElement('div');
      a.className = 'row-actions';
      actions.forEach((x) => a.appendChild(x));
      li.appendChild(a);
    }
    if (badge) {
      const b = document.createElement('span');
      b.className = 'row-badge';
      b.textContent = badge;
      li.appendChild(b);
    }
    if (onClick) li.addEventListener('click', onClick);
    return li;
  }

  function timeAgo(ts) {
    const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    return h < 24 ? `${h} h ago` : 'Yesterday';
  }

  function showScreen(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === name));
  }

  function saveSeen() {
    localStorage.setItem('snapish_seen', JSON.stringify([...state.seen].slice(-300)));
  }

  function markSeen(id) {
    state.seen.add(id);
    saveSeen();
  }

  async function api(path, body) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    return data;
  }

  // ---------- transport ----------
  function send(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }

  function sendAuth() {
    if (token) send({ type: 'auth', token });
  }

  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => {
      show('netStatus', false);
      sendAuth();
    };
    ws.onmessage = (e) => handle(JSON.parse(e.data));
    ws.onclose = () => {
      const n = $('netStatus');
      n.textContent = 'Reconnecting…';
      show('netStatus', true);
      setTimeout(connect, 1500);
    };
  }

  function applyUsers(list) {
    state.online = [];
    for (const u of list) {
      state.avatars[u.name] = u.avatar || null;
      if (u.name !== state.me) state.online.push(u.name);
    }
  }

  function handle(m) {
    switch (m.type) {
      case 'login_ok':
        state.me = m.username;
        state.avatars[m.username] = m.avatar || null;
        applyUsers(m.users);
        state.stories = m.stories || [];
        $('loginError').textContent = '';
        showScreen('app');
        showTab('camera');
        renderAll();
        if (!camStream) startCamera();
        break;
      case 'auth_error':
        token = null;
        localStorage.removeItem('snapish_token');
        showScreen('login');
        $('loginError').textContent = m.reason || 'Please log in again';
        break;
      case 'presence': {
        applyUsers(m.users);
        renderAll();
        const peer = state.call && state.call.peer;
        if (peer && !state.online.includes(peer)) {
          endCall(false);
          toast(`${peer} went offline`);
        }
        break;
      }
      case 'chat':
        addMessage(m.from, { mine: false, text: m.text, id: m.id, seenSent: false });
        break;
      case 'snap':
        receiveSnap(m);
        break;
      case 'ack':
        setStatus(m.id, m.status === 'delivered' ? 'notseen' : 'sent');
        break;
      case 'seen':
        for (const id of m.ids || []) setStatus(id, 'seen');
        break;
      case 'story':
        if (!state.stories.some((s) => s.id === m.story.id)) state.stories.push(m.story);
        renderStories();
        updateBadges();
        if (m.story.author !== state.me) toast(`${m.story.author} added to their story`);
        break;
      case 'story_removed':
        state.stories = state.stories.filter((s) => s.id !== m.id);
        SV.list = SV.list.filter((s) => s.id !== m.id);
        if (SV.list.length === 0 && !$('storyViewer').classList.contains('hidden')) closeStory();
        renderStories();
        break;
      case 'call-offer':
        onIncomingCall(m);
        break;
      case 'call-answer':
        onAnswer(m).catch(failCall);
        break;
      case 'call-ice':
        onIce(m).catch(() => {});
        break;
      case 'call-reject':
        onRejected(m);
        break;
      case 'call-end':
        if (state.call && state.call.peer === m.from) {
          endCall(false);
          toast(`${m.from} ended the call`);
        }
        break;
      case 'error':
        toast(m.reason);
        break;
    }
  }

  function renderAll() {
    renderContacts();
    renderRecipients();
    renderSnaps();
    renderStories();
    updateBadges();
    paintAvatar($('profileBtn'), state.me);
    if (!$('tab-settings').classList.contains('hidden')) renderSettings();
  }

  // ---------- login, sign up, remembered session ----------
  $('switchAuth').onclick = () => {
    authMode = authMode === 'login' ? 'signup' : 'login';
    $('authBtn').textContent = authMode === 'login' ? 'Log in' : 'Create account';
    $('switchAuth').textContent = authMode === 'login' ? 'New here? Sign up' : 'Have an account? Log in';
    $('loginError').textContent = '';
  };

  $('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = $('username').value.trim();
    const password = $('password').value;
    $('authBtn').disabled = true;
    $('loginError').textContent = '';
    try {
      const data = await api(authMode === 'login' ? '/api/login' : '/api/signup', { username, password });
      token = data.token;
      localStorage.setItem('snapish_token', token);
      $('password').value = '';
      $('loginError').textContent = 'Signing you in…';
      sendAuth();
    } catch (err) {
      $('loginError').textContent = err.message;
    } finally {
      $('authBtn').disabled = false;
    }
  });

  $('logoutBtn').onclick = () => {
    if (token) api('/api/logout', { token }).catch(() => {});
    send({ type: 'logout' });
    token = null;
    localStorage.removeItem('snapish_token');
    if (state.call) endCall(false);
    closeStory();
    state.me = null;
    state.online = [];
    state.chats = {};
    state.unread = {};
    state.inbox = [];
    state.stories = [];
    state.activeChat = null;
    showScreen('login');
    $('loginError').textContent = 'You have logged out';
  };

  // ---------- tabs ----------
  function showTab(name) {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + name));
    if (name === 'camera') fitCanvas();
    if (name === 'chat') closeConvo();
    if (name === 'stories') renderStories();
    if (name === 'settings') renderSettings();
  }

  document.querySelectorAll('[data-go]').forEach((b) => {
    b.addEventListener('click', () => showTab(b.dataset.go));
  });

  // ---------- settings ----------
  function renderSettings() {
    paintAvatar($('setAvatar'), state.me);
    $('setName').textContent = state.me ? '@' + state.me : '';
    $('mirrorToggle').checked = state.mirror;
  }

  $('mirrorToggle').onchange = (e) => {
    state.mirror = e.target.checked;
    localStorage.setItem('snapish_mirror', state.mirror ? '1' : '0');
  };

  $('changePhotoBtn').onclick = () => $('photoInput').click();

  $('photoInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImage(file);
      const image = squareJpeg(img, 256);
      await api('/api/avatar', { token, image });
      state.avatars[state.me] = image;
      renderAll();
      toast('Profile photo updated');
    } catch (err) {
      toast(err.message);
    }
  });

  $('removePhotoBtn').onclick = async () => {
    try {
      await api('/api/avatar', { token, image: null });
      state.avatars[state.me] = null;
      renderAll();
      toast('Profile photo removed');
    } catch (err) {
      toast(err.message);
    }
  };

  $('pwForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('pwMsg').textContent = '';
    try {
      await api('/api/password', { token, oldPassword: $('oldPw').value, newPassword: $('newPw').value });
      $('oldPw').value = '';
      $('newPw').value = '';
      $('pwMsg').textContent = 'Password updated';
    } catch (err) {
      $('pwMsg').textContent = err.message;
    }
  });

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image')); };
      img.src = url;
    });
  }

  function squareJpeg(img, size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const x = c.getContext('2d');
    const s = Math.max(size / img.width, size / img.height);
    const w = img.width * s;
    const h = img.height * s;
    x.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    let q = 0.85;
    let data = c.toDataURL('image/jpeg', q);
    while (data.length > 190 * 1024 && q > 0.4) {
      q -= 0.1;
      data = c.toDataURL('image/jpeg', q);
    }
    return data;
  }

  // ---------- camera ----------
  async function startCamera() {
    try {
      if (camStream) camStream.getTracks().forEach((t) => t.stop());
      camStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.front ? 'user' : 'environment',
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
        audio: false,
      });
      cam.srcObject = camStream;
      await cam.play();
      $('camError').textContent = '';
    } catch (err) {
      $('camError').textContent = 'Camera unavailable: ' + err.message;
    }
  }

  $('flipBtn').onclick = () => {
    state.front = !state.front;
    startCamera();
  };

  // Keep the canvas the same shape as the screen so taps line up with stickers.
  function fitCanvas() {
    const stage = $('stage');
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    const W = 540;
    const H = Math.round((W * h) / w);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
  }
  window.addEventListener('resize', fitCanvas);

  // Shape stickers, drawn on the canvas (no emoji).
  function starPath(R, r, n) {
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2;
      const rad = i % 2 ? r : R;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function heartPath(s) {
    const w = s / 2;
    ctx.moveTo(0, w * 0.6);
    ctx.bezierCurveTo(-w * 1.1, -w * 0.2, -w * 0.6, -w * 1.1, 0, -w * 0.35);
    ctx.bezierCurveTo(w * 0.6, -w * 1.1, w * 1.1, -w * 0.2, 0, w * 0.6);
    ctx.closePath();
  }

  function boltPath(s) {
    const pts = [[0.1, -0.5], [-0.35, 0.1], [-0.02, 0.1], [-0.15, 0.5], [0.35, -0.1], [0.02, -0.1]];
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x * s, y * s); else ctx.lineTo(x * s, y * s);
    });
    ctx.closePath();
  }

  function drawSticker(s, W, H) {
    const size = W * 0.14;
    ctx.save();
    ctx.translate(s.x * W, s.y * H);
    ctx.beginPath();
    if (s.kind === 'star') starPath(size / 2, size * 0.22, 5);
    else if (s.kind === 'spark') starPath(size / 2, size * 0.14, 4);
    else if (s.kind === 'heart') heartPath(size);
    else boltPath(size);
    ctx.fillStyle = s.color;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = size * 0.05;
    ctx.lineJoin = 'round';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame() {
    requestAnimationFrame(drawFrame);
    if (state.frozen) return;

    const W = canvas.width;
    const H = canvas.height;

    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    if (cam.readyState >= 2 && cam.videoWidth) {
      const vw = cam.videoWidth;
      const vh = cam.videoHeight;
      const s = Math.max(W / vw, H / vh);
      const dw = vw * s;
      const dh = vh * s;
      const dx = (W - dw) / 2;
      const dy = (H - dh) / 2;
      ctx.filter = FILTERS[state.filterIdx].css;
      if (state.front && state.mirror) {
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(cam, dx, dy, dw, dh);
    }
    ctx.restore();

    for (const st of state.stickers) drawSticker(st, W, H);
  }

  // filter chips
  const filtersEl = $('filters');
  FILTERS.forEach((f, i) => {
    const b = document.createElement('button');
    b.className = i === 0 ? 'chip active' : 'chip';
    b.textContent = f.name;
    b.addEventListener('click', () => {
      state.filterIdx = i;
      filtersEl.querySelectorAll('.chip').forEach((c, j) => c.classList.toggle('active', j === i));
    });
    filtersEl.appendChild(b);
  });

  // sticker chips
  const stickersEl = $('stickers');
  STICKER_SET.forEach((s) => {
    const b = document.createElement('button');
    b.className = 'chip';
    b.style.color = s.color;
    b.setAttribute('aria-label', 'Sticker: ' + s.kind);
    b.innerHTML = icon(s.icon);
    b.addEventListener('click', () => {
      state.sticker = state.sticker && state.sticker.kind === s.kind ? null : s;
      stickersEl.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      if (state.sticker) b.classList.add('active');
    });
    stickersEl.appendChild(b);
  });
  const clearChip = document.createElement('button');
  clearChip.className = 'chip';
  clearChip.textContent = 'Clear';
  clearChip.addEventListener('click', () => { state.stickers.length = 0; });
  stickersEl.appendChild(clearChip);

  canvas.addEventListener('pointerdown', (e) => {
    if (state.frozen || !state.sticker) return;
    const r = canvas.getBoundingClientRect();
    state.stickers.push({
      kind: state.sticker.kind,
      color: state.sticker.color,
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    });
  });

  // ---------- shutter: tap = photo, hold = video ----------
  const shutter = $('captureBtn');

  shutter.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state.frozen || recording || pressTimer) return;
    shutter.setPointerCapture(e.pointerId);
    pressTimer = setTimeout(() => {
      pressTimer = null;
      startRecording();
    }, LONG_PRESS_MS);
  });

  shutter.addEventListener('pointerup', () => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
      takePhoto();
    } else if (recording) {
      stopRecording();
    }
  });

  shutter.addEventListener('pointercancel', () => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
    if (recording) stopRecording();
  });

  function takePhoto() {
    if (!cam.videoWidth) return toast('Camera is not ready yet');
    state.frozen = canvas.toDataURL('image/jpeg', 0.88);
    state.frozenKind = 'photo';
    showReview();
  }

  async function startRecording() {
    if (!cam.videoWidth) return toast('Camera is not ready yet');
    if (!window.MediaRecorder) return toast('Video is not supported in this browser');
    recording = true;
    stopRequested = false;
    shutter.classList.add('recording');
    try {
      const stream = canvas.captureStream(30);
      try {
        recAudio = await navigator.mediaDevices.getUserMedia({ audio: true });
        const track = recAudio.getAudioTracks()[0];
        if (track) stream.addTrack(track);
      } catch {
        recAudio = null; // no microphone: record silent video
      }
      const mime = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        .find((t) => MediaRecorder.isTypeSupported(t));
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recChunks = [];
      recorder.ondataavailable = (e) => { if (e.data.size) recChunks.push(e.data); };
      recorder.onstop = finishRecording;
      recorder.start(200);
      recTimeout = setTimeout(stopRecording, MAX_REC_MS);
      if (stopRequested) stopRecording();
    } catch (err) {
      resetRecording();
      toast('Could not record: ' + err.message);
    }
  }

  function stopRecording() {
    if (!recording) return;
    if (!recorder || recorder.state === 'inactive') {
      stopRequested = true; // recorder not started yet; stop once it starts
      return;
    }
    clearTimeout(recTimeout);
    recorder.stop();
  }

  function resetRecording() {
    recording = false;
    stopRequested = false;
    recorder = null;
    shutter.classList.remove('recording');
    if (recAudio) recAudio.getTracks().forEach((t) => t.stop());
    recAudio = null;
  }

  function finishRecording() {
    const type = (recorder && recorder.mimeType) || 'video/webm';
    const blob = new Blob(recChunks, { type });
    recChunks = [];
    resetRecording();
    if (blob.size < 2000) return toast('Hold the button a little longer');
    const reader = new FileReader();
    reader.onload = () => {
      state.frozen = reader.result;
      state.frozenKind = 'video';
      showReview();
    };
    reader.readAsDataURL(blob);
  }

  function showReview() {
    if (state.frozenKind === 'video') {
      const v = $('reviewVid');
      v.src = state.frozen;
      show('reviewVid', true);
      v.play().catch(() => {});
    } else {
      $('reviewImg').src = state.frozen;
      show('reviewImg', true);
    }
    show('reviewPanel', true);
    show('camControls', false);
    show('camTop', false);
    renderRecipients();
  }

  function resetCamera() {
    state.frozen = null;
    $('reviewImg').removeAttribute('src');
    const v = $('reviewVid');
    v.pause();
    v.removeAttribute('src');
    v.load();
    show('reviewImg', false);
    show('reviewVid', false);
    show('reviewPanel', false);
    show('camControls', true);
    show('camTop', true);
    $('caption').value = '';
  }

  $('retakeBtn').onclick = resetCamera;

  $('sendSnapBtn').onclick = () => {
    const to = $('recipient').value;
    const caption = $('caption').value.trim();
    if (!to) return toast('Pick who to send to');
    if (to === STORY) {
      if (!send({ type: 'story', media: state.frozen, caption })) return toast('Not connected');
      toast('Added to My story');
    } else {
      const id = uid();
      if (!send({ type: 'snap', to, id, media: state.frozen, caption })) return toast('Not connected');
      addMessage(to, { mine: true, kind: 'snap', mediaType: state.frozenKind, id, status: 'sent' });
      toast(`Sent to ${to}`);
    }
    state.sentCount++;
    resetCamera();
  };

  function renderRecipients() {
    const sel = $('recipient');
    const prev = sel.value;
    clear(sel);
    const story = document.createElement('option');
    story.value = STORY;
    story.textContent = 'My story';
    sel.appendChild(story);
    for (const u of state.online) {
      const o = document.createElement('option');
      o.value = u;
      o.textContent = u;
      sel.appendChild(o);
    }
    sel.value = [STORY, ...state.online].includes(prev) ? prev : STORY;
  }

  // ---------- stories ----------
  function liveStories() {
    const cutoff = Date.now() - STORY_TTL_MS;
    state.stories = state.stories.filter((s) => s.ts > cutoff);
    return state.stories;
  }

  function renderStories() {
    const ul = $('storyList');
    clear(ul);
    const all = liveStories();
    const mine = all.filter((s) => s.author === state.me).sort((a, b) => a.ts - b.ts);
    const others = all.filter((s) => s.author !== state.me);
    const authors = [...new Set(others.map((s) => s.author))];

    const myRowBtn = roundBtn('plus', 'Add to my story', () => showTab('camera'));
    ul.appendChild(makeRow({
      node: ringEl(state.me, mine.length && mine.every((s) => state.seen.has(s.id))),
      title: 'My story',
      sub: mine.length ? `${mine.length} snap${mine.length > 1 ? 's' : ''} · ${timeAgo(mine[mine.length - 1].ts)}` : 'Tap + to add a story',
      actions: mine.length ? [] : [myRowBtn],
      onClick: () => (mine.length ? openStory(state.me) : showTab('camera')),
    }));

    if (authors.length) {
      const h = document.createElement('li');
      h.className = 'section-title';
      h.textContent = 'Friends';
      h.style.listStyle = 'none';
      ul.appendChild(h);
    }
    for (const a of authors) {
      const items = others.filter((s) => s.author === a).sort((x, y) => y.ts - x.ts);
      const allSeen = items.every((s) => state.seen.has(s.id));
      ul.appendChild(makeRow({
        node: ringEl(a, allSeen),
        title: a,
        sub: `${items.length} snap${items.length > 1 ? 's' : ''} · ${timeAgo(items[0].ts)}`,
        onClick: () => openStory(a),
      }));
    }
    show('storiesEmpty', mine.length === 0 && authors.length === 0);
    updateBadges();
  }

  function openStory(author) {
    const list = liveStories().filter((s) => s.author === author).sort((a, b) => a.ts - b.ts);
    if (!list.length) return;
    SV.author = author;
    SV.list = list;
    SV.i = 0;
    show('storyViewer', true);
    playStory();
  }

  function renderBars() {
    const bars = $('storyBars');
    clear(bars);
    SV.list.forEach((_, k) => {
      const seg = document.createElement('div');
      seg.className = 'seg';
      const fill = document.createElement('div');
      fill.className = 'fill';
      if (k < SV.i) fill.style.width = '100%';
      seg.appendChild(fill);
      bars.appendChild(seg);
    });
  }

  function animateBar(ms) {
    const seg = $('storyBars').children[SV.i];
    const fill = seg && seg.firstChild;
    if (!fill) return;
    fill.style.transition = 'none';
    fill.style.width = '0%';
    void fill.offsetWidth; // restart the transition
    fill.style.transition = `width ${ms}ms linear`;
    fill.style.width = '100%';
  }

  function scheduleNext(ms) {
    clearTimeout(SV.timer);
    animateBar(ms);
    SV.timer = setTimeout(nextStory, ms);
  }

  function playStory() {
    clearTimeout(SV.timer);
    const s = SV.list[SV.i];
    if (!s) return closeStory();
    markSeen(s.id);
    const isMine = s.author === state.me;
    $('storyAuthor').textContent = isMine ? 'My story' : s.author;
    $('storyTime').textContent = timeAgo(s.ts);
    const av = $('storyAvatar');
    clear(av);
    av.appendChild(avatarEl(s.author, 'sm'));
    $('storyCaption').textContent = s.caption || '';
    show('storyDelBtn', isMine);
    renderBars();

    const img = $('storyImg');
    const vid = $('storyVid');
    if (s.mediaType === 'video') {
      img.removeAttribute('src');
      show('storyImg', false);
      vid.onloadedmetadata = () => {
        if (isFinite(vid.duration) && vid.duration > 0) {
          scheduleNext(Math.min(vid.duration * 1000, VIDEO_MAX_MS));
        }
      };
      vid.src = s.media;
      show('storyVid', true);
      vid.play().catch(() => {});
      scheduleNext(VIDEO_MAX_MS);
    } else {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      show('storyVid', false);
      img.src = s.media;
      show('storyImg', true);
      scheduleNext(PHOTO_MS);
    }
  }

  function nextStory() {
    SV.i++;
    if (SV.i >= SV.list.length) closeStory();
    else playStory();
  }

  function prevStory() {
    if (SV.i > 0) SV.i--;
    playStory();
  }

  function closeStory() {
    clearTimeout(SV.timer);
    const vid = $('storyVid');
    vid.onloadedmetadata = null;
    vid.pause();
    vid.removeAttribute('src');
    vid.load();
    $('storyImg').removeAttribute('src');
    show('storyViewer', false);
    SV.list = [];
    renderStories();
  }

  $('storyNext').onclick = (e) => { e.stopPropagation(); nextStory(); };
  $('storyPrev').onclick = (e) => { e.stopPropagation(); prevStory(); };
  $('storyCloseBtn').onclick = (e) => { e.stopPropagation(); closeStory(); };
  $('storyDelBtn').onclick = (e) => {
    e.stopPropagation();
    const s = SV.list[SV.i];
    if (!s) return;
    send({ type: 'story_delete', id: s.id });
    state.stories = state.stories.filter((x) => x.id !== s.id);
    SV.list.splice(SV.i, 1);
    toast('Story deleted');
    if (!SV.list.length) return closeStory();
    if (SV.i >= SV.list.length) SV.i = SV.list.length - 1;
    playStory();
  };

  // ---------- snaps (view once) ----------
  function receiveSnap(m) {
    state.inbox.unshift({
      id: uid(),
      msgId: m.id || '',
      from: m.from,
      media: m.media,
      mediaType: m.mediaType === 'video' ? 'video' : 'photo',
      caption: m.caption || '',
    });
    renderSnaps();
    updateBadges();
    toast(`New snap from ${m.from}`);
  }

  function renderSnaps() {
    const ul = $('snapsList');
    clear(ul);
    show('snapsSection', state.inbox.length > 0);
    for (const s of state.inbox) {
      ul.appendChild(makeRow({
        node: avatarEl(s.from),
        title: s.from,
        sub: s.mediaType === 'video' ? 'Video snap · tap to open' : 'Photo snap · tap to open',
        badge: 'New',
        onClick: () => openSnap(s.id),
      }));
    }
  }

  function openSnap(id) {
    const s = state.inbox.find((x) => x.id === id);
    if (!s) return;
    viewerId = id;
    $('viewerCaption').textContent = s.caption || '';
    if (s.mediaType === 'video') {
      const v = $('viewerVid');
      v.src = s.media;
      v.onended = closeViewer;
      show('viewerVid', true);
      show('viewerImg', false);
      show('viewerBarWrap', false);
      v.play().catch(() => {});
      viewTimer = setTimeout(closeViewer, VIDEO_MAX_MS);
    } else {
      $('viewerImg').src = s.media;
      show('viewerImg', true);
      show('viewerVid', false);
      show('viewerBarWrap', true);
      const bar = $('viewerBar');
      bar.style.transition = 'none';
      bar.style.width = '100%';
      requestAnimationFrame(() => {
        bar.style.transition = `width ${PHOTO_MS}ms linear`;
        bar.style.width = '0%';
      });
      viewTimer = setTimeout(closeViewer, PHOTO_MS);
    }
    show('snapViewer', true);
  }

  function closeViewer() {
    clearTimeout(viewTimer);
    const opened = state.inbox.find((x) => x.id === viewerId);
    if (opened && opened.msgId) sendSeen(opened.from, [opened.msgId]);
    if (viewerId) state.inbox = state.inbox.filter((x) => x.id !== viewerId);
    viewerId = null;
    const v = $('viewerVid');
    v.pause();
    v.onended = null;
    v.removeAttribute('src');
    v.load();
    $('viewerImg').removeAttribute('src');
    show('snapViewer', false);
    renderSnaps();
    updateBadges();
  }

  $('snapViewer').addEventListener('click', closeViewer);

  function updateBadges() {
    const chats = Object.values(state.unread).reduce((a, b) => a + b, 0);
    const total = chats + state.inbox.length;
    const b = $('chatBadge');
    b.textContent = String(total);
    show('chatBadge', total > 0);
    const storiesNew = liveStories().filter((s) => s.author !== state.me && !state.seen.has(s.id)).length;
    const sb = $('storiesBtn');
    sb.classList.toggle('has-new', storiesNew > 0);
  }

  // ---------- contacts + chat ----------
  function renderContacts() {
    const ul = $('contacts');
    clear(ul);
    show('contactsEmpty', state.online.length === 0);
    for (const u of state.online) {
      ul.appendChild(makeRow({
        node: avatarEl(u),
        title: u,
        sub: 'Online',
        actions: [
          roundBtn('phone', `Voice call ${u}`, () => startCall(u, 'voice')),
          roundBtn('video', `Video call ${u}`, () => startCall(u, 'video')),
        ],
        badge: state.unread[u] ? String(state.unread[u]) : '',
        onClick: () => openChat(u),
      }));
    }
  }

  function openChat(peer) {
    state.activeChat = peer;
    state.unread[peer] = 0;
    markChatSeen(peer);
    $('convoName').textContent = peer;
    const ca = $('convoAvatar');
    clear(ca);
    ca.appendChild(avatarEl(peer, 'sm'));
    show('contactsView', false);
    show('convoView', true);
    renderMessages();
    renderContacts();
    updateBadges();
  }

  function closeConvo() {
    state.activeChat = null;
    show('convoView', false);
    show('contactsView', true);
    renderContacts();
  }

  $('backBtn').onclick = closeConvo;

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  // Update the status of one of my sent messages or snaps, wherever it lives.
  function setStatus(id, status) {
    const order = { sent: 0, notseen: 1, seen: 2 };
    for (const [peer, list] of Object.entries(state.chats)) {
      const m = list.find((x) => x.id === id && x.mine);
      if (!m) continue;
      if ((order[status] ?? 0) < (order[m.status] ?? 0)) return; // never move backwards
      m.status = status;
      if (state.activeChat === peer) renderMessages();
      return;
    }
  }

  function sendSeen(to, ids) {
    if (ids.length) send({ type: 'seen', to, ids });
  }

  // Tell the sender that I have read their incoming chat messages.
  function markChatSeen(peer) {
    const ids = [];
    for (const m of state.chats[peer] || []) {
      if (!m.mine && m.id && !m.seenSent) {
        m.seenSent = true;
        ids.push(m.id);
      }
    }
    sendSeen(peer, ids);
  }

  function addMessage(peer, msg) {
    (state.chats[peer] ||= []).push(msg);
    if (state.activeChat === peer) {
      if (!msg.mine) markChatSeen(peer);
      renderMessages();
    } else if (!msg.mine) {
      state.unread[peer] = (state.unread[peer] || 0) + 1;
      toast(`${peer}: ${msg.text.slice(0, 40)}`);
      renderContacts();
      updateBadges();
    }
  }

  function renderMessages() {
    const box = $('messages');
    clear(box);
    const labels = { sent: 'Sent', notseen: 'Not seen', seen: 'Seen' };
    for (const m of state.chats[state.activeChat] || []) {
      const d = document.createElement('div');
      d.className = 'bubble ' + (m.mine ? 'mine' : 'theirs');
      if (m.kind === 'snap') {
        d.classList.add('snap-bubble');
        d.textContent = m.mediaType === 'video' ? 'Video snap' : 'Photo snap';
      } else {
        d.textContent = m.text;
      }
      box.appendChild(d);
      if (m.mine) {
        const s = document.createElement('div');
        s.className = 'bstatus mine ' + (m.status || 'sent');
        s.textContent = labels[m.status || 'sent'];
        box.appendChild(s);
      }
    }
    box.scrollTop = box.scrollHeight;
  }

  $('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('chatInput');
    const text = input.value.trim();
    if (!text || !state.activeChat) return;
    const id = uid();
    if (!send({ type: 'chat', to: state.activeChat, text, id })) return toast('Not connected');
    addMessage(state.activeChat, { mine: true, text, id, status: 'sent' });
    input.value = '';
  });

  $('voiceBtn').onclick = () => startCall(state.activeChat, 'voice');
  $('videoBtn').onclick = () => startCall(state.activeChat, 'video');

  // ---------- calls ----------
  const ringer = { ctx: null, timer: null };

  function ringStart() {
    try {
      ringer.ctx = ringer.ctx || new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return; // no audio support: ring silently
    }
    const beep = () => {
      const ac = ringer.ctx;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.value = 760;
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, ac.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.5);
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 0.55);
    };
    beep();
    clearInterval(ringer.timer);
    ringer.timer = setInterval(beep, 1500);
  }

  function ringStop() {
    clearInterval(ringer.timer);
    ringer.timer = null;
  }

  let callClock = null;

  function setCallStatus(text) { $('callStatus').textContent = text; }

  function startCallClock() {
    const c = state.call;
    if (!c) return;
    stopCallClock();
    c.connectedAt = c.connectedAt || Date.now();
    const tick = () => {
      const sec = Math.floor((Date.now() - c.connectedAt) / 1000);
      setCallStatus(`${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`);
    };
    tick();
    callClock = setInterval(tick, 1000);
  }

  function stopCallClock() {
    clearInterval(callClock);
    callClock = null;
  }

  async function setupMedia(c) {
    const video = c.kind === 'video'
      ? { facingMode: c.facing || 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      : false;
    c.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
    $('localVideo').srcObject = c.stream;
  }

  function createPeer(c) {
    const pc = new RTCPeerConnection(ICE);
    c.pc = pc;
    c.stream.getTracks().forEach((t) => pc.addTrack(t, c.stream));
    pc.onicecandidate = (e) => {
      if (e.candidate) send({ type: 'call-ice', to: c.peer, candidate: e.candidate });
    };
    pc.ontrack = (e) => { $('remoteVideo').srcObject = e.streams[0]; };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'connected') {
        ringStop();
        startCallClock();
      } else if (s === 'disconnected') {
        stopCallClock();
        setCallStatus('Reconnecting…');
      } else if (s === 'failed') {
        toast('Could not connect to the other person');
        endCall(true);
      }
    };
  }

  function paintCallControls() {
    const c = state.call;
    if (!c || !c.stream) return;
    const a = c.stream.getAudioTracks()[0];
    const v = c.stream.getVideoTracks()[0];
    const micOff = a && !a.enabled;
    const camOff = v && !v.enabled;
    const mic = $('muteBtn');
    mic.innerHTML = icon(micOff ? 'micOff' : 'mic');
    mic.classList.toggle('off', !!micOff);
    mic.setAttribute('aria-label', micOff ? 'Unmute microphone' : 'Mute microphone');
    const cb = $('camBtn');
    cb.innerHTML = icon(camOff ? 'camOff' : 'camOn');
    cb.classList.toggle('off', !!camOff);
    cb.setAttribute('aria-label', camOff ? 'Turn camera on' : 'Turn camera off');
  }

  function showCallScreen(c, status) {
    const sc = $('callScreen');
    sc.classList.remove('voice-call', 'video-call');
    sc.classList.add(c.kind === 'video' ? 'video-call' : 'voice-call');
    $('callTitle').textContent = c.peer;
    paintAvatar($('callAvatar'), c.peer);
    setCallStatus(status);
    show('callScreen', true);
    paintCallControls();
  }

  function hideCallScreens() {
    show('callScreen', false);
    show('incomingScreen', false);
  }

  async function startCall(peer, kind) {
    if (!peer) return toast('Open a chat first');
    if (state.call) return toast('You are already in a call');
    if (!state.online.includes(peer)) return toast(`${peer} is offline`);

    const c = { peer, kind, incoming: false, pendingCandidates: [], facing: 'user' };
    state.call = c;
    try {
      await setupMedia(c);
      createPeer(c);
      const offer = await c.pc.createOffer();
      await c.pc.setLocalDescription(offer);
      showCallScreen(c, 'Ringing…');
      ringStart();
      send({ type: 'call-offer', to: peer, kind, sdp: c.pc.localDescription });
    } catch (err) {
      failCall(err);
    }
  }

  function onIncomingCall(m) {
    if (state.call) return send({ type: 'call-reject', to: m.from, reason: 'busy' });
    const kind = m.kind === 'video' ? 'video' : 'voice';
    state.call = { peer: m.from, kind, incoming: true, offer: m.sdp, pendingCandidates: [], facing: 'user' };
    $('incomingName').textContent = m.from;
    $('incomingKind').textContent = kind === 'video' ? 'Incoming video call' : 'Incoming voice call';
    paintAvatar($('incomingAvatar'), m.from);
    show('incomingScreen', true);
    ringStart();
  }

  async function acceptCall() {
    const c = state.call;
    if (!c || !c.incoming) return;
    ringStop();
    show('incomingScreen', false);
    try {
      await setupMedia(c);
      createPeer(c);
      await c.pc.setRemoteDescription(c.offer);
      await flushCandidates(c);
      const answer = await c.pc.createAnswer();
      await c.pc.setLocalDescription(answer);
      showCallScreen(c, 'Connecting…');
      send({ type: 'call-answer', to: c.peer, sdp: c.pc.localDescription });
    } catch (err) {
      failCall(err);
    }
  }

  function declineCall() {
    const c = state.call;
    if (!c) return;
    ringStop();
    send({ type: 'call-reject', to: c.peer, reason: 'declined' });
    hideCallScreens();
    state.call = null;
  }

  async function onAnswer(m) {
    const c = state.call;
    if (!c || c.peer !== m.from || !c.pc) return;
    await c.pc.setRemoteDescription(m.sdp);
    await flushCandidates(c);
    setCallStatus('Connecting…');
  }

  async function onIce(m) {
    const c = state.call;
    if (!c || c.peer !== m.from) return;
    if (c.pc && c.pc.remoteDescription) {
      await c.pc.addIceCandidate(m.candidate);
    } else {
      c.pendingCandidates.push(m.candidate);
    }
  }

  async function flushCandidates(c) {
    for (const cand of c.pendingCandidates) await c.pc.addIceCandidate(cand).catch(() => {});
    c.pendingCandidates = [];
  }

  function onRejected(m) {
    const c = state.call;
    if (!c || c.peer !== m.from || c.incoming) return;
    ringStop();
    setCallStatus(m.reason === 'busy' ? 'Busy' : m.reason === 'offline' ? 'Offline' : 'Declined');
    setTimeout(() => { if (state.call === c) endCall(false); }, 1500);
  }

  function failCall(err) {
    console.error(err);
    toast('Call failed: ' + (err && err.message ? err.message : err));
    endCall(true);
  }

  function endCall(notify) {
    const c = state.call;
    if (!c) return;
    if (notify) send({ type: 'call-end', to: c.peer });
    ringStop();
    stopCallClock();
    if (c.stream) c.stream.getTracks().forEach((t) => t.stop());
    if (c.pc) c.pc.close();
    state.call = null;
    $('remoteVideo').srcObject = null;
    $('localVideo').srcObject = null;
    hideCallScreens();
  }

  async function flipCallCamera() {
    const c = state.call;
    if (!c || c.kind !== 'video' || !c.stream) return;
    c.facing = c.facing === 'user' ? 'environment' : 'user';
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: c.facing } });
      const fresh = s.getVideoTracks()[0];
      const sender = c.pc.getSenders().find((x) => x.track && x.track.kind === 'video');
      if (sender) await sender.replaceTrack(fresh);
      c.stream.getVideoTracks().forEach((t) => { c.stream.removeTrack(t); t.stop(); });
      c.stream.addTrack(fresh);
      $('localVideo').srcObject = c.stream;
    } catch (err) {
      toast('Could not switch camera');
    }
  }

  $('acceptBtn').onclick = acceptCall;
  $('declineBtn').onclick = declineCall;
  $('hangupBtn').onclick = () => endCall(true);
  $('flipCallBtn').onclick = flipCallCamera;

  $('muteBtn').onclick = () => {
    const t = state.call && state.call.stream && state.call.stream.getAudioTracks()[0];
    if (!t) return;
    t.enabled = !t.enabled;
    paintCallControls();
  };

  $('camBtn').onclick = () => {
    const t = state.call && state.call.stream && state.call.stream.getVideoTracks()[0];
    if (!t) return;
    t.enabled = !t.enabled;
    paintCallControls();
  };

  // ---------- start ----------
  applyStaticIcons();
  if (token) $('loginError').textContent = 'Signing you in…';
  fitCanvas();
  drawFrame();
  connect();
  setInterval(renderStories, 60 * 1000); // expire stories that are older than 24 hours
})();
