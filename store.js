// Storage for accounts, sessions, profile photos and stories.
// - With DATABASE_URL set: PostgreSQL (permanent; works with Neon, Supabase, Render Postgres).
// - Without it: a JSON file (DATA_FILE), handy for running on your own computer.

const fs = require('fs');

const STORIES_PER_USER = 5;

function jsonFileStore(file) {
  let users = new Map(); // username -> { salt, hash, avatar, created }
  let sessions = new Map(); // token -> username
  let stories = []; // { id, author, media, mediaType, caption, ts }

  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    users = new Map(Object.entries(raw.users || {}));
    sessions = new Map(Object.entries(raw.sessions || {}));
    stories = raw.stories || [];
  } catch {
    // first run: nothing saved yet
  }

  let timer = null;
  function save() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const data = {
        users: Object.fromEntries(users),
        sessions: Object.fromEntries(sessions),
        stories,
      };
      fs.writeFile(file, JSON.stringify(data), (err) => {
        if (err) console.error('Could not save data:', err.message);
      });
    }, 200);
  }

  return {
    kind: 'json-file',
    async init() {},

    async getUser(name) {
      const u = users.get(name);
      return u ? { username: name, salt: u.salt, hash: u.hash, avatar: u.avatar } : null;
    },
    async createUser(name, salt, hash) {
      if (users.has(name)) return false;
      users.set(name, { salt, hash, avatar: null, created: Date.now() });
      save();
      return true;
    },
    async setPassword(name, salt, hash) {
      const u = users.get(name);
      if (!u) return;
      u.salt = salt;
      u.hash = hash;
      save();
    },
    async setAvatar(name, avatar) {
      const u = users.get(name);
      if (!u) return;
      u.avatar = avatar;
      save();
    },
    async allAvatars() {
      return [...users].map(([username, u]) => ({ username, avatar: u.avatar || null }));
    },

    async createSession(token, username) {
      sessions.set(token, username);
      save();
    },
    async sessionUser(token) {
      return sessions.has(token) ? sessions.get(token) : null;
    },
    async deleteSession(token) {
      if (sessions.delete(token)) save();
    },

    async addStory(story) {
      stories.push(story);
      const mine = stories.filter((s) => s.author === story.author);
      while (mine.length > STORIES_PER_USER) {
        const old = mine.shift();
        stories = stories.filter((s) => s !== old);
      }
      save();
    },
    async listStories(cutoff) {
      return stories.filter((s) => s.ts > cutoff).sort((a, b) => a.ts - b.ts);
    },
    async deleteStory(id, author) {
      const before = stories.length;
      stories = stories.filter((s) => !(s.id === id && s.author === author));
      if (stories.length !== before) {
        save();
        return true;
      }
      return false;
    },
    async pruneStories(cutoff) {
      const before = stories.length;
      stories = stories.filter((s) => s.ts > cutoff);
      if (stories.length !== before) save();
    },
  };
}

function postgresStore(connectionString) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString,
    // Hosted Postgres (Neon, Supabase, Render) needs SSL. Set DATABASE_SSL=false for a local server.
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
    max: 5,
  });

  const storyRow = (r) => ({
    id: r.id,
    author: r.author,
    media: r.media,
    mediaType: r.media_type,
    caption: r.caption,
    ts: Number(r.ts),
  });

  return {
    kind: 'postgres',

    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          username   TEXT PRIMARY KEY,
          salt       TEXT NOT NULL,
          hash       TEXT NOT NULL,
          avatar     TEXT,
          created_at BIGINT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
          token      TEXT PRIMARY KEY,
          username   TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
          created_at BIGINT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS stories (
          id         TEXT PRIMARY KEY,
          author     TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
          media      TEXT NOT NULL,
          media_type TEXT NOT NULL,
          caption    TEXT NOT NULL DEFAULT '',
          ts         BIGINT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS stories_ts_idx ON stories (ts);
        CREATE INDEX IF NOT EXISTS stories_author_idx ON stories (author);
      `);
    },

    async getUser(name) {
      const r = await pool.query('SELECT username, salt, hash, avatar FROM users WHERE username = $1', [name]);
      return r.rows[0] || null;
    },
    async createUser(name, salt, hash) {
      const r = await pool.query(
        'INSERT INTO users (username, salt, hash, avatar, created_at) VALUES ($1, $2, $3, NULL, $4) ON CONFLICT DO NOTHING RETURNING username',
        [name, salt, hash, Date.now()]
      );
      return r.rowCount === 1;
    },
    async setPassword(name, salt, hash) {
      await pool.query('UPDATE users SET salt = $2, hash = $3 WHERE username = $1', [name, salt, hash]);
    },
    async setAvatar(name, avatar) {
      await pool.query('UPDATE users SET avatar = $2 WHERE username = $1', [name, avatar]);
    },
    async allAvatars() {
      const r = await pool.query('SELECT username, avatar FROM users');
      return r.rows;
    },

    async createSession(token, username) {
      await pool.query('INSERT INTO sessions (token, username, created_at) VALUES ($1, $2, $3)', [token, username, Date.now()]);
    },
    async sessionUser(token) {
      const r = await pool.query('SELECT username FROM sessions WHERE token = $1', [token]);
      return r.rows[0] ? r.rows[0].username : null;
    },
    async deleteSession(token) {
      await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
    },

    async addStory(story) {
      await pool.query(
        'INSERT INTO stories (id, author, media, media_type, caption, ts) VALUES ($1, $2, $3, $4, $5, $6)',
        [story.id, story.author, story.media, story.mediaType, story.caption, story.ts]
      );
      await pool.query(
        `DELETE FROM stories WHERE author = $1 AND id NOT IN
           (SELECT id FROM stories WHERE author = $1 ORDER BY ts DESC LIMIT $2)`,
        [story.author, STORIES_PER_USER]
      );
    },
    async listStories(cutoff) {
      const r = await pool.query(
        'SELECT id, author, media, media_type, caption, ts FROM stories WHERE ts > $1 ORDER BY ts ASC',
        [cutoff]
      );
      return r.rows.map(storyRow);
    },
    async deleteStory(id, author) {
      const r = await pool.query('DELETE FROM stories WHERE id = $1 AND author = $2', [id, author]);
      return r.rowCount > 0;
    },
    async pruneStories(cutoff) {
      await pool.query('DELETE FROM stories WHERE ts <= $1', [cutoff]);
    },
  };
}

function createStore(dataFile) {
  if (process.env.DATABASE_URL) return postgresStore(process.env.DATABASE_URL);
  return jsonFileStore(dataFile);
}

module.exports = { createStore };
