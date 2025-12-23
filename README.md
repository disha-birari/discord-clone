# BlockCord (Discord Clone)

A Discord-style gamer chat web application built with Next.js 16, React 19, Tailwind CSS, and Radix UI.

## Features

- **Discord-style dark layout:** Server bar, channel list, chat view, and collapsible member list on wider screens.
- **Servers & channels:** Create communities (`+` with a name and game) and create or delete text channels.
- **Messaging:** Send, edit (`Enter` to save, `Esc` to cancel), and delete messages with grouped messages, avatars, emoji reactions, and message search.
- **Presence & levels:** Online/offline member list and user levels that increase as you send messages.
- **Gamer features:**
  - **Finding people to play with:** Smart party finder (filter by game, rank, language, region, mic/no mic), scheduled sessions with RSVPs, reminders, and local time zone display, plus post-match positive teammate ratings.
  - **Competing:** Tournaments with team sign-ups, automatic single-elimination brackets, and results tables; weekly community leaderboards (wins, activity, challenges); and quests & profile badges.
  - **Streaming & content:** Twitch/YouTube embeds with Live Now follower alerts (`/api/live`), watch parties with side-by-side chat, polls, and fun-point predictions (no cash value), plus a Clips wall with Clip of the Week voting.
  - **Game tools:** Gamer profiles (favourite games, ranks, setup, Steam account link), live Minecraft server status & player count (`/api/mc-status`), and pinned community guides (builds, maps, strategies).
  - **Dice:** Roll dice in chat with `/roll`.
- **Local persistence:** Data is stored in `data.json` in the project root (delete `data.json` to reset).

## Requirements

- Node.js 20.9 or newer
- npm

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000), enter a display name, and press `Enter`.

No `.env` file or external database setup is required.

## Production Build

```bash
npm run build
npm start
```

## Notes & Limitations

- **Authentication:** Uses display-name sign-in without passwords or accounts; not intended for public internet deployment as-is.
- **Sync:** Polls for new messages every 1.5 seconds rather than using WebSockets.
- **Storage:** Persists data locally to `data.json`, which is ephemeral on serverless platforms such as Vercel (use a database before deploying there).
- **Not included:** Voice/video calls, direct messages, roles, invites, and file uploads.
