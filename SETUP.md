# BlockCord: setup guide

## 1. Install
1. Install Node.js 22 (LTS) and Git.
2. Extract the ZIP. Copy `data.json`, `users.json` and `.secret` from your old folder into it.
3. Open a terminal in the `discord-clone` folder and run `npm install`.

## 2. AI summaries (optional, paid)
1. Create an API key in the Claude Console: https://platform.claude.com
2. Create a file named `.env.local` in the project folder containing `ANTHROPIC_API_KEY=your-key`.
3. Never commit this file. Using the button sends the channel's last 50 messages to Anthropic.

## 3. Run
1. `npm test`
2. `npm run build`
3. `npm start`, then open http://localhost:3000. If the port is busy: `npm start -- -p 3001`.

## 4. Try the features
1. Create an account, then a community with `+` (you become its owner).
2. Use a second browser and account to test chat, typing, reporting and muting.
3. **Community tools:** avatar, theme, mods, mutes, reports, pins.
4. **Arena and insights:** AI summary, statistics, tournament (enter `Red, Blue, Green`, click winners), audit log.

## 5. GitHub checks
Push the project, including the `.github` folder, and open the repo's **Actions** tab. Each push runs the tests and build.

## 6. Going online
Use a host that runs a Node server with a persistent disk. The app writes `data.json`, `users.json` and `.secret` in the project folder, so that folder must survive redeploys (serverless hosts such as Vercel don't). Use HTTPS, add `Secure` to the session cookie in `lib/auth.ts`, and back up those three files.

## Feature status
**In the app:** accounts, login limit, communities, channels, messages, reactions, search, typing, notifications, quick jump, streams, parties, XP and quests, avatars, moderator tools, pins, themes, invites, day/night, `/roll`, tests, GitHub checks, AI summaries, tournaments (without check-ins), audit log, basic analytics. Live updates use Server-Sent Events.

**Not built yet:** Socket.IO/WebSockets, cloud uploads, LiveKit voice, screen sharing and noise suppression, AI moderation and game Q&A, message paging, Zod, error monitoring, automatic backups, smart matching, two-factor login, social sign-in, encrypted DMs, per-channel roles, game stats sync, bots and webhooks, push notifications, offline queue, collaborative map, translations.

## Data storage
No database is needed. The app stores its data in `data.json` and `users.json`, which suits you and a small group of friends on one server. Back up these files and `.secret` regularly.

**Planned for a later update:** a PostgreSQL database with Prisma, including moving your existing data across.
