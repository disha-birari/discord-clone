# BlockCord — Gamer's Discord

> **A gamer's Discord** built with Next.js 16, React 19, Tailwind CSS, and Radix UI — featuring smart party finder, scheduled sessions, tournaments, watch parties, clips, DMs, channel mini-games, loot chests, and a pixel pet companion.

## Screenshot

![BlockCord Chat](public/screenshots/blockcord-chat.jpg)

## Features

- **Chat & Channels:** Create communities and text channels with live updates (`/api/events`), grouped messages, avatars, emoji reactions, message search, replies, `@mentions` with autocomplete, and image uploads (`/api/upload`).
- **Channel Mini-Games:** Play **Tic-Tac-Toe** and **Trivia** directly inside any text channel.
- **Direct Messages & Friends:** Send, accept, or decline friend requests and chat privately 1-on-1.
- **Finding People to Play With:**
  - **Smart Party Finder:** Filter open parties by game, rank, language, region, and mic/no mic.
  - **Scheduled Sessions:** Plan sessions with RSVPs (`Going`, `Maybe`, `Can't go`), reminders, and times shown in each player's local time zone.
  - **Teammate Ratings:** Award positive tags (`Good teammate`, `Great caller`, `Chill vibes`, `Clutch player`, `Helpful`) after a match.
  - **Game Night Polls:** Vote on both what to play and when.
- **Competing & Progression:**
  - **Tournaments:** Team sign-ups, automatic single-elimination brackets, and live results tables.
  - **Weekly Leaderboards:** Rankings for wins, activity, and challenges.
  - **Quests, Loot Chests & Pixel Pet:** Complete quests to unlock name colours and badges, and level up a Pixel Pet companion.
- **Streaming & Content:**
  - **Watch Party:** Twitch and YouTube embeds with side-by-side chat, polls, and fun-point predictions (no cash value), plus Live Now follower alerts (`/api/live`).
  - **Clips Wall & Screenshot Gallery:** Post highlight clips with Clip of the Week voting, and browse all shared community images in one gallery.
- **Game Tools & Admin:** Gamer profiles, live Minecraft server status (`/api/mc-status`), pinned community guides, invite links (`?join=<serverId>`), and a compact **Tools** panel.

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
3. Open [http://localhost:3000](http://localhost:3000), create an account (`New player`), and start chatting.

## Production Build & Deployment

```bash
npm run build
npm start
```

Data (`data.json`, `users.json`, `.secret`, and `uploads/`) is stored on disk using `DATA_DIR` (defaults to the project root). To deploy online with persistent storage (e.g., Railway, Render, Fly.io, or a VPS):
- Attach a persistent volume (for example at `/data`) and set `DATA_DIR=/data`.
- Optional environment variables: `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `YOUTUBE_API_KEY`, and `ANTHROPIC_API_KEY`.
