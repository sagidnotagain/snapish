// Snapish server v4
// - Accounts, sessions, profile photos and stories are stored permanently (PostgreSQL via DATABASE_URL,
//   or a JSON file when no database is configured). See store.js.
// - Presence, chat, snaps and WebRTC call signaling run over one WebSocket.

const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const { WebSocketServer, WebSocket } = require('ws');
const { createStore } = require('./store');

const scrypt = promisify(crypto.scrypt);
const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

const NAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const MEDIA_RE = /^data:(image\/jpeg|video\/(webm|mp4))(;codecs=[^;]*)?;base64,[A-Za-z0-9+/=]+$/;
const AVATAR_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const MAX_MEDIA_CHARS = 7 * 1024 * 1024; // about 5 MB of photo or video after base64
const MAX_AVATAR_CHARS = 200 * 1024;
const STORY_TTL_MS = 24 * 60 * 60 * 1000;
const RELAY = new Set(['chat', 'snap', 'seen', 'call-offer', 'call-answer', 'call-ice', 'call-end', 'call-reject']);
const CALL_FIELDS = ['kind', 'sdp', 'candidate', 'reason'];

const store = createStore(DATA_FILE);
const avatarCache = new Map(); // username -> avatar data URL or null (for presence)

// ---------- helpers ----------
async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const key = await scrypt(password, salt, 64);
  return { salt, hash: key.toString('hex') };
}

async function passwordMatches(user, password) {
  const { hash } = await hashPassword(password, user.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(user.hash, 'hex'));
}

async function newSession(username) {
  const token = crypto.randomBytes(32).toString('hex');
  await store.createSession(token, username);
  return token;
}

function checkCredentials(username, password) {
  if (!NAME_RE.test(username)) return 'Username: 3-20 letters, numbers or _';
  if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
    return 'Password must be 6-100 characters';
  }
  return null;
}

// ---------- HTTP ----------
const app = express();
app.use(express.json({ limit: '300kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const route = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

app.post('/api/signup', route(async (req, res) => {
  const username = String(req.body.username || '');
  const password = String(req.body.password || '');
  const err = checkCredentials(username, password);
  if (err) return res.status(400).json({ error: err });
  if (await store.getUser(username)) return res.status(409).json({ error: 'That username is taken' });

  const { salt, hash } = await hashPassword(password);
  const created = await store.createUser(username, salt, hash);
  if (!created) return res.status(409).json({ error: 'That username is taken' });
  avatarCache.set(username, null);
  res.json({ token: await newSession(username), username });
}));

app.post('/api/login', route(async (req, res) => {
  const username = String(req.body.username || '');
  const password = String(req.body.password || '');
  const user = await store.getUser(username);
  if (!user || !(await passwordMatches(user, password))) {
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  avatarCache.set(username, user.avatar || null);
  res.json({ token: await newSession(username), username });
}));

app.post('/api/password', route(async (req, res) => {
  const username = await store.sessionUser(req.body.token);
  if (!username) return res.status(401).json({ error: 'Please log in again' });
  const user = await store.getUser(username);
  if (!user || !(await passwordMatches(user, String(req.body.oldPassword || '')))) {
    return res.status(400).json({ error: 'Current password is wrong' });
  }
  const newPassword = String(req.body.newPassword || '');
  const err = checkCredentials(username, newPassword);
  if (err) return res.status(400).json({ error: err });
  const next = await hashPassword(newPassword);
  await store.setPassword(username, next.salt, next.hash);
  res.json({ ok: true });
}));

app.post('/api/avatar', route(async (req, res) => {
  const username = await store.sessionUser(req.body.token);
  if (!username) return res.status(401).json({ error: 'Please log in again' });
  const image = req.body.image;
  if (image !== null && (typeof image !== 'string' || !AVATAR_RE.test(image) || image.length > MAX_AVATAR_CHARS)) {
    return res.status(400).json({ error: 'Photo is too large or not a JPEG' });
  }
  await store.setAvatar(username, image);
  avatarCache.set(username, image);
  broadcastPresence();
  res.json({ ok: true });
}));

app.post('/api/logout', route(async (req, res) => {
  if (typeof req.body.token === 'string') await store.deleteSession(req.body.token);
  res.json({ ok: true });
}));

app.use((err, req, res, next) => {
  console.error('Request failed:', err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// ---------- WebSocket ----------
const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 9 * 1024 * 1024 });
const clients = new Map(); // username -> WebSocket

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

function userList() {
  return [...clients.keys()].map((name) => ({ name, avatar: avatarCache.get(name) || null }));
}

function broadcastPresence() {
  const users = userList();
  for (const ws of clients.values()) send(ws, { type: 'presence', users });
}

async function handleMessage(ws, state, raw) {
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return;
  }

  if (msg.type === 'auth') {
    const name = typeof msg.token === 'string' ? await store.sessionUser(msg.token) : null;
    if (!name) return send(ws, { type: 'auth_error', reason: 'Please log in again' });
    if (state.me && state.me !== name && clients.get(state.me) === ws) clients.delete(state.me);
    state.me = name;
    clients.set(name, ws);
    if (!avatarCache.has(name)) {
      const user = await store.getUser(name);
      avatarCache.set(name, user ? user.avatar || null : null);
    }
    send(ws, {
      type: 'login_ok',
      username: name,
      avatar: avatarCache.get(name) || null,
      users: userList(),
      stories: await store.listStories(Date.now() - STORY_TTL_MS),
    });
    broadcastPresence();
    return;
  }

  if (msg.type === 'logout') {
    if (state.me && clients.get(state.me) === ws) clients.delete(state.me);
    state.me = null;
    broadcastPresence();
    return;
  }

  const me = state.me;
  if (!me) return;

  if (msg.type === 'story') {
    const media = typeof msg.media === 'string' ? msg.media : '';
    if (!MEDIA_RE.test(media) || media.length > MAX_MEDIA_CHARS) {
      return send(ws, { type: 'error', reason: 'Story is too large or in an unsupported format' });
    }
    const story = {
      id: crypto.randomBytes(8).toString('hex'),
      author: me,
      media,
      mediaType: media.startsWith('data:video/') ? 'video' : 'photo',
      caption: String(msg.caption || '').slice(0, 80),
      ts: Date.now(),
    };
    await store.addStory(story);
    for (const c of clients.values()) send(c, { type: 'story', story });
    return;
  }

  if (msg.type === 'story_delete') {
    const id = String(msg.id || '');
    if (await store.deleteStory(id, me)) {
      for (const c of clients.values()) send(c, { type: 'story_removed', id });
    }
    return;
  }

  if (!RELAY.has(msg.type)) return;
  const to = String(msg.to || '');
  if (!to || to === me) return;

  const target = clients.get(to);
  const msgId = typeof msg.id === 'string' ? msg.id.slice(0, 40) : '';
  const isMessage = msg.type === 'chat' || msg.type === 'snap';

  if (!target) {
    if (msg.type === 'call-offer') send(ws, { type: 'call-reject', from: to, reason: 'offline' });
    if (isMessage && msgId) send(ws, { type: 'ack', id: msgId, status: 'sent' });
    return;
  }

  // Receipts: the recipient reports which messages it has seen.
  if (msg.type === 'seen') {
    const ids = Array.isArray(msg.ids) ? msg.ids.map(String).map((s) => s.slice(0, 40)).slice(0, 50) : [];
    if (ids.length) send(target, { type: 'seen', from: me, ids });
    return;
  }

  // Build the outgoing message from whitelisted fields only.
  const out = { type: msg.type, from: me };
  if (isMessage && msgId) out.id = msgId;
  if (msg.type === 'chat') {
    out.text = String(msg.text || '').slice(0, 500);
    if (!out.text) return;
  } else if (msg.type === 'snap') {
    const media = typeof msg.media === 'string' ? msg.media : '';
    if (!MEDIA_RE.test(media) || media.length > MAX_MEDIA_CHARS) {
      return send(ws, { type: 'error', reason: 'Snap is too large or in an unsupported format' });
    }
    out.media = media;
    out.mediaType = media.startsWith('data:video/') ? 'video' : 'photo';
    out.caption = String(msg.caption || '').slice(0, 80);
  } else {
    for (const k of CALL_FIELDS) if (msg[k] !== undefined) out[k] = msg[k];
  }
  // Tell the sender the message reached the recipient's device.
  if (isMessage && msgId) send(ws, { type: 'ack', id: msgId, status: 'delivered' });
  send(target, out);
}

wss.on('connection', (ws) => {
  const state = { me: null };
  ws.on('message', (raw) => {
    handleMessage(ws, state, raw).catch((err) => console.error('Message failed:', err));
  });
  ws.on('close', () => {
    if (state.me && clients.get(state.me) === ws) {
      clients.delete(state.me);
      broadcastPresence();
    }
  });
});

// ---------- start ----------
async function start() {
  await store.init();
  for (const { username, avatar } of await store.allAvatars()) avatarCache.set(username, avatar || null);
  setInterval(() => {
    store.pruneStories(Date.now() - STORY_TTL_MS).catch((err) => console.error('Prune failed:', err.message));
  }, 10 * 60 * 1000);

  server.listen(PORT, () => {
    console.log(`Snapish running on http://localhost:${PORT} (storage: ${store.kind})`);
  });
}

start().catch((err) => {
  console.error('Could not start:', err);
  process.exit(1);
});
