// Snapish server: serves the web app and relays messages between online users.
// Presence, chat, snaps and WebRTC call signaling all travel over one WebSocket.
// State is in memory only (no database, no accounts).

const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = process.env.PORT || 3000;
const NAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const MAX_IMAGE_CHARS = 2 * 1024 * 1024; // ~1.5 MB JPEG after base64
const RELAY = new Set(['chat', 'snap', 'call-offer', 'call-answer', 'call-ice', 'call-end', 'call-reject']);
const CALL_FIELDS = ['kind', 'sdp', 'candidate', 'reason'];

const app = express();
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 4 * 1024 * 1024 });

const clients = new Map(); // username -> WebSocket

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

function broadcastPresence() {
  const users = [...clients.keys()];
  for (const ws of clients.values()) send(ws, { type: 'presence', users });
}

wss.on('connection', (ws) => {
  let me = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === 'login') {
      const name = String(msg.username || '');
      if (!NAME_RE.test(name)) {
        return send(ws, { type: 'login_error', reason: 'Use 3-20 letters, numbers or _' });
      }
      const existing = clients.get(name);
      if (existing && existing !== ws && existing.readyState === WebSocket.OPEN) {
        return send(ws, { type: 'login_error', reason: 'That name is taken' });
      }
      if (me && me !== name && clients.get(me) === ws) clients.delete(me);
      me = name;
      clients.set(name, ws);
      send(ws, { type: 'login_ok', username: name, users: [...clients.keys()] });
      broadcastPresence();
      return;
    }

    if (!me || !RELAY.has(msg.type)) return;
    const to = String(msg.to || '');
    if (!to || to === me) return;

    const target = clients.get(to);
    if (!target) {
      // Tell the caller right away so their UI doesn't ring forever.
      if (msg.type === 'call-offer') send(ws, { type: 'call-reject', from: to, reason: 'offline' });
      return;
    }

    // Build the outgoing message from whitelisted fields only.
    const out = { type: msg.type, from: me };
    if (msg.type === 'chat') {
      out.text = String(msg.text || '').slice(0, 500);
      if (!out.text) return;
    } else if (msg.type === 'snap') {
      if (typeof msg.image !== 'string' || !msg.image.startsWith('data:image/jpeg;base64,') || msg.image.length > MAX_IMAGE_CHARS) {
        return send(ws, { type: 'error', reason: 'Snap is too large or invalid' });
      }
      out.image = msg.image;
      out.caption = String(msg.caption || '').slice(0, 80);
    } else {
      for (const k of CALL_FIELDS) if (msg[k] !== undefined) out[k] = msg[k];
    }
    send(target, out);
  });

  ws.on('close', () => {
    if (me && clients.get(me) === ws) {
      clients.delete(me);
      broadcastPresence();
    }
  });
});

server.listen(PORT, () => {
  console.log(`Snapish running on http://localhost:${PORT}`);
});
