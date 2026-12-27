# Snapish

Snapchat-style app: camera filters and stickers, photo and video snaps (view once), stories (24 hours), chat, voice and video calls, accounts with passwords and profile photos.

## Run locally
    npm install
    npm start        # open http://localhost:3000

## Deploy
Host on any Node.js service (Render, Railway, Fly.io). Start command: `npm start`.
Camera and microphone need HTTPS on any address other than localhost.

## Data
- Accounts and profile photos are saved to `data.json` (set `DATA_FILE` to choose the path).
- Stories and snaps in transit are kept in memory and are lost on restart.
- On hosts with ephemeral disks (such as Render's free plan), accounts reset when the service restarts. Use a persistent disk or database for permanent accounts.
