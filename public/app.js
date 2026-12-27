(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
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
  const STICKERS = ['😂', '😍', '🔥', '💯', '🎉', '😎', '❤️', '👻'];
  const VIEW_MS = 5000;

  const canvas = $('preview');
  const ctx = canvas.getContext('2d');
  const cam = $('src');

  const state = {
    me: null,
    loggedIn: false,
    online: [],
    chats: {},       // peer -> [{ mine, text }]
    unread: {},      // peer -> count
    activeChat: null,
    inbox: [],       // received snaps, removed after viewing
    sentCount: 0,
    filterIdx: 0,
    front: true,
    sticker: null,
    stickers: [],    // { e, x, y } with x/y normalized to 0..1
    frozen: null,    // captured snap as a data URL
    call: null,      // { peer, kind, incoming, pc, stream, pendingCandidates, offer }
  };

  let ws = null;
  let camStream = null;
  let viewerId = null;
  let viewTimer = null;

  // ---------- helpers ----------
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.add('hidden'), 2500);
  }

  function show(id, on) { $(id).classList.toggle('hidden', !on); }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function row(text, sub, onClick) {
    const li = document.createElement('li');
    li.className = 'row';
    const main = document.createElement('div');
    main.className = 'row-main';
    main.textContent = text;
    li.appendChild(main);
    if (sub) {
      const s = document.createElement('span');
      s.className = 'badge';
      s.textContent = sub;
      li.appendChild(s);
    }
    if (onClick) li.onclick = onClick;
    return li;
  }

  function showScreen(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === name));
  }

  // ---------- transport ----------
  function send(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }

  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => {
      $('netStatus').textContent = '';
      if (state.me) send({ type: 'login', username: state.me });
    };
    ws.onmessage = (e) => handle(JSON.parse(e.data));
    ws.onclose = () => {
      $('netStatus').textContent = 'reconnecting…';
      setTimeout(connect, 1500);
    };
  }

  function handle(m) {
    switch (m.type) {
      case 'login_ok':
        state.me = m.username;
        state.loggedIn = true;
        $('me').textContent = '@' + m.username;
        showScreen('app');
        state.online = m.users.filter((u) => u !== state.me);
        renderContacts();
        renderRecipients();
        if (!camStream) startCamera();
        break;
      case 'login_error':
        state.me = null;
        state.loggedIn = false;
        $('loginError').textContent = m.reason;
        showScreen('login');
        break;
      case 'presence':
        state.online = m.users.filter((u) => u !== state.me);
        renderContacts();
        renderRecipients();
        if (state.call && !state.online.includes(state.call.peer)) {
          endCall(false);
          toast('Call ended: user went offline');
        }
        break;
      case 'chat':
        addMessage(m.from, { mine: false, text: m.text });
        break;
      case 'snap':
        state.inbox.unshift({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2),
          from: m.from,
          image: m.image,
          caption: m.caption || '',
        });
        renderInbox();
        toast(`👻 New snap from ${m.from}`);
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

  // ---------- login ----------
  $('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('username').value.trim();
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      $('loginError').textContent = 'Connecting to server…';
      return;
    }
    state.me = name;
    send({ type: 'login', username: name });
  });

  // ---------- tabs ----------
  document.querySelectorAll('nav button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + tab));
      if (tab === 'snaps') renderInbox();
    });
  });

  // ---------- camera + filters + stickers ----------
  async function startCamera() {
    try {
      if (camStream) camStream.getTracks().forEach((t) => t.stop());
      camStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.front ? 'user' : 'environment',
          width: { ideal: 720 },
          height: { ideal: 960 },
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

  function drawFrame() {
    requestAnimationFrame(drawFrame);
    if (state.frozen) return; // review mode: keep the captured image

    const W = canvas.width;
    const H = canvas.height;

    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    if (cam.readyState >= 2 && cam.videoWidth) {
      // Cover-fit the video into the canvas.
      const vw = cam.videoWidth;
      const vh = cam.videoHeight;
      const s = Math.max(W / vw, H / vh);
      const dw = vw * s;
      const dh = vh * s;
      const dx = (W - dw) / 2;
      const dy = (H - dh) / 2;
      ctx.filter = FILTERS[state.filterIdx].css;
      if (state.front) {
        ctx.translate(W, 0);
        ctx.scale(-1, 1); // mirror the selfie camera
      }
      ctx.drawImage(cam, dx, dy, dw, dh);
    }
    ctx.restore();

    // Stickers are drawn unmirrored, at the positions the user tapped.
    ctx.save();
    ctx.font = `${Math.round(W * 0.12)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const st of state.stickers) ctx.fillText(st.e, st.x * W, st.y * H);
    ctx.restore();
  }

  const filtersEl = $('filters');
  FILTERS.forEach((f, i) => {
    const b = document.createElement('button');
    b.className = i === 0 ? 'chip active' : 'chip';
    b.textContent = f.name;
    b.onclick = () => {
      state.filterIdx = i;
      filtersEl.querySelectorAll('.chip').forEach((c, j) => c.classList.toggle('active', j === i));
    };
    filtersEl.appendChild(b);
  });

  const stickersEl = $('stickers');
  STICKERS.forEach((emoji) => {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = emoji;
    b.onclick = () => {
      state.sticker = state.sticker === emoji ? null : emoji;
      stickersEl.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.textContent === state.sticker));
    };
    stickersEl.appendChild(b);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.frozen || !state.sticker) return;
    const r = canvas.getBoundingClientRect();
    state.stickers.push({
      e: state.sticker,
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    });
  });

  $('clearStickers').onclick = () => { state.stickers.length = 0; };

  $('captureBtn').onclick = () => {
    if (!cam.videoWidth) return toast('Camera not ready yet');
    state.frozen = canvas.toDataURL('image/jpeg', 0.85);
    $('reviewImg').src = state.frozen;
    show('reviewImg', true);
    show('reviewPanel', true);
    show('camControls', false);
    renderRecipients();
  };

  function resetCamera() {
    state.frozen = null;
    $('reviewImg').removeAttribute('src');
    show('reviewImg', false);
    show('reviewPanel', false);
    show('camControls', true);
    $('caption').value = '';
  }

  $('retakeBtn').onclick = resetCamera;

  $('sendSnapBtn').onclick = () => {
    const to = $('recipient').value;
    if (!to) return toast('Nobody online to send to');
    if (!send({ type: 'snap', to, image: state.frozen, caption: $('caption').value.trim() })) {
      return toast('Not connected');
    }
    state.sentCount++;
    $('sentCount').textContent = `Snaps sent this session: ${state.sentCount}`;
    toast(`Snap sent to ${to}`);
    resetCamera();
  };

  function renderRecipients() {
    const sel = $('recipient');
    const prev = sel.value;
    clear(sel);
    if (!state.online.length) {
      const o = document.createElement('option');
      o.value = '';
      o.textContent = 'No one online';
      sel.appendChild(o);
    }
    for (const u of state.online) {
      const o = document.createElement('option');
      o.value = u;
      o.textContent = u;
      sel.appendChild(o);
    }
    if (state.online.includes(prev)) sel.value = prev;
    $('sendSnapBtn').disabled = state.online.length === 0;
  }

  // ---------- snaps inbox + view-once viewer ----------
  function renderInbox() {
    const ul = $('inbox');
    clear(ul);
    show('inboxEmpty', state.inbox.length === 0);
    for (const s of state.inbox) {
      ul.appendChild(row(`👻 ${s.from}`, 'tap to view', () => openSnap(s.id)));
    }
    $('snapBadge').textContent = String(state.inbox.length);
    show('snapBadge', state.inbox.length > 0);
  }

  function openSnap(id) {
    const s = state.inbox.find((x) => x.id === id);
    if (!s) return;
    viewerId = id;
    $('viewerImg').src = s.image;
    $('viewerCaption').textContent = `${s.from}${s.caption ? ' · ' + s.caption : ''}`;
    const bar = $('viewerBar');
    bar.style.transition = 'none';
    bar.style.width = '100%';
    show('snapViewer', true);
    requestAnimationFrame(() => {
      bar.style.transition = `width ${VIEW_MS}ms linear`;
      bar.style.width = '0%';
    });
    clearTimeout(viewTimer);
    viewTimer = setTimeout(closeViewer, VIEW_MS);
  }

  function closeViewer() {
    clearTimeout(viewTimer);
    // View-once: the snap is removed from the inbox after it has been shown.
    if (viewerId) state.inbox = state.inbox.filter((x) => x.id !== viewerId);
    viewerId = null;
    $('viewerImg').removeAttribute('src');
    show('snapViewer', false);
    renderInbox();
  }

  $('snapViewer').addEventListener('click', closeViewer);

  // ---------- contacts + chat ----------
  function renderContacts() {
    const ul = $('contacts');
    clear(ul);
    show('contactsEmpty', state.online.length === 0);
    for (const u of state.online) {
      ul.appendChild(row(u, state.unread[u] ? String(state.unread[u]) : '', () => openChat(u)));
    }
  }

  function openChat(peer) {
    state.activeChat = peer;
    state.unread[peer] = 0;
    $('convoName').textContent = peer;
    show('contactsView', false);
    show('convoView', true);
    renderMessages();
    renderContacts();
  }

  $('backBtn').onclick = () => {
    state.activeChat = null;
    show('convoView', false);
    show('contactsView', true);
    renderContacts();
  };

  function addMessage(peer, msg) {
    (state.chats[peer] ||= []).push(msg);
    if (state.activeChat === peer) {
      renderMessages();
    } else if (!msg.mine) {
      state.unread[peer] = (state.unread[peer] || 0) + 1;
      toast(`💬 ${peer}: ${msg.text.slice(0, 40)}`);
      renderContacts();
    }
  }

  function renderMessages() {
    const box = $('messages');
    clear(box);
    for (const m of state.chats[state.activeChat] || []) {
      const d = document.createElement('div');
      d.className = 'bubble ' + (m.mine ? 'mine' : 'theirs');
      d.textContent = m.text;
      box.appendChild(d);
    }
    box.scrollTop = box.scrollHeight;
  }

  $('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('chatInput');
    const text = input.value.trim();
    if (!text || !state.activeChat) return;
    if (!send({ type: 'chat', to: state.activeChat, text })) return toast('Not connected');
    addMessage(state.activeChat, { mine: true, text });
    input.value = '';
  });

  $('voiceBtn').onclick = () => startCall('voice');
  $('videoBtn').onclick = () => startCall('video');

  // ---------- calls (WebRTC; signaling over the WebSocket) ----------
  async function setupMedia(c) {
    const video = c.kind === 'video'
      ? { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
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
      if (pc.connectionState === 'connected') setCallStatus('Connected');
      else if (pc.connectionState === 'failed') {
        toast('Could not connect to the other device');
        endCall(true);
      }
    };
  }

  function showCall(c) {
    const ov = $('callOverlay');
    ov.classList.remove('hidden', 'call-voice', 'call-video');
    ov.classList.add(c.kind === 'video' ? 'call-video' : 'call-voice');
    $('callTitle').textContent = c.peer;
    $('callAvatar').textContent = c.peer[0].toUpperCase();
    $('camBtn').classList.toggle('hidden', c.kind !== 'video');
    $('muteBtn').textContent = 'Mute';
    $('camBtn').textContent = 'Camera off';
  }

  function setCallStatus(text) { $('callStatus').textContent = text; }

  function failCall(err) {
    console.error(err);
    toast('Call failed: ' + (err && err.message ? err.message : err));
    endCall(true);
  }

  async function startCall(kind) {
    const peer = state.activeChat;
    if (!peer) return;
    if (state.call) return toast('You are already in a call');
    if (!state.online.includes(peer)) return toast(`${peer} is offline`);

    const c = { peer, kind, incoming: false, pendingCandidates: [] };
    state.call = c;
    try {
      await setupMedia(c);
      createPeer(c);
      const offer = await c.pc.createOffer();
      await c.pc.setLocalDescription(offer);
      showCall(c);
      setCallStatus('Ringing…');
      send({ type: 'call-offer', to: peer, kind, sdp: c.pc.localDescription });
    } catch (err) {
      failCall(err);
    }
  }

  function onIncomingCall(m) {
    if (state.call) return send({ type: 'call-reject', to: m.from, reason: 'busy' });
    const kind = m.kind === 'video' ? 'video' : 'voice';
    state.call = { peer: m.from, kind, incoming: true, offer: m.sdp, pendingCandidates: [] };
    $('incomingText').textContent = `${m.from} is calling (${kind === 'video' ? 'video' : 'voice'})`;
    show('incoming', true);
  }

  async function acceptCall() {
    const c = state.call;
    if (!c || !c.incoming) return;
    show('incoming', false);
    try {
      await setupMedia(c);
      createPeer(c);
      await c.pc.setRemoteDescription(c.offer);
      await flushCandidates(c);
      const answer = await c.pc.createAnswer();
      await c.pc.setLocalDescription(answer);
      showCall(c);
      setCallStatus('Connecting…');
      send({ type: 'call-answer', to: c.peer, sdp: c.pc.localDescription });
    } catch (err) {
      failCall(err);
    }
  }

  function declineCall() {
    const c = state.call;
    if (!c) return;
    send({ type: 'call-reject', to: c.peer, reason: 'declined' });
    show('incoming', false);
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
      c.pendingCandidates.push(m.candidate); // ICE can arrive before the answer is applied
    }
  }

  async function flushCandidates(c) {
    for (const cand of c.pendingCandidates) await c.pc.addIceCandidate(cand).catch(() => {});
    c.pendingCandidates = [];
  }

  function onRejected(m) {
    const c = state.call;
    if (!c || c.peer !== m.from || c.incoming) return;
    setCallStatus(m.reason === 'busy' ? 'Busy' : m.reason === 'offline' ? 'Offline' : 'Declined');
    setTimeout(() => { if (state.call === c) endCall(false); }, 1500);
  }

  function endCall(notify) {
    const c = state.call;
    if (!c) return;
    if (notify) send({ type: 'call-end', to: c.peer });
    if (c.stream) c.stream.getTracks().forEach((t) => t.stop());
    if (c.pc) c.pc.close();
    state.call = null;
    $('remoteVideo').srcObject = null;
    $('localVideo').srcObject = null;
    $('callOverlay').classList.add('hidden');
    show('incoming', false);
  }

  $('acceptBtn').onclick = acceptCall;
  $('declineBtn').onclick = declineCall;
  $('hangupBtn').onclick = () => endCall(true);

  $('muteBtn').onclick = () => {
    const t = state.call && state.call.stream && state.call.stream.getAudioTracks()[0];
    if (!t) return;
    t.enabled = !t.enabled;
    $('muteBtn').textContent = t.enabled ? 'Mute' : 'Unmute';
  };

  $('camBtn').onclick = () => {
    const t = state.call && state.call.stream && state.call.stream.getVideoTracks()[0];
    if (!t) return;
    t.enabled = !t.enabled;
    $('camBtn').textContent = t.enabled ? 'Camera off' : 'Camera on';
  };

  // ---------- start ----------
  drawFrame();
  connect();
})();
