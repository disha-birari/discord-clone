# BlockCord (gamer chat): setup

## Requirements
- Node.js 20.9 or newer
- npm

## Run it
1. Unzip the project and open a terminal inside the `discord-clone-main` folder.
2. Install packages: `npm install`
3. Start the app: `npm run dev`
4. Open http://localhost:3000, type a display name and press Enter.

No `.env` file or database setup is needed.

## Production build
`npm run build`, then `npm start`.

## Check that it works
1. Open the app in a normal window and in a private window with two different names.
2. Send a message in one. It should appear in the other within about 2 seconds.
3. Add a server (`+`) and a channel ("New channel", then Enter).
4. Hover over a message to react, edit or delete it. Press Enter to save an edit, Esc to cancel.
5. Search for a word, then open and close the member list.
6. Restart the app. Your messages should still be there.

## What's included
- Discord-style dark layout: server bar, channel list, chat, member list (wider screens)
- Servers; creating and deleting text channels
- Sending, editing and deleting messages; grouped messages with avatars
- Reactions, message search, online and offline members
- Saving to `data.json`

## Gamer features
- **Communities:** press `+`, then enter a name and game. Everyone using this app can see it.
- **Streams:** add a Twitch channel link, a YouTube live or video link, or a `youtube.com/channel/UC...` link. It plays when the streamer is live (Twitch shows an offline screen otherwise).
- **Party up:** start a party with 2 to 20 slots; others can join or leave.
- **Levels:** rise as you send messages.
- **Dice:** type `/roll` in chat.

## Not included
- Real login: anyone can use any name, so don't put this on the public internet as it is.
- Instant sockets: the page checks for new messages every 1.5 seconds.
- Broadcasting from the app itself (streams play from Twitch or YouTube).
- Voice and video calls, direct messages, roles, invites, file uploads.

## Data and hosting
Data is stored in `data.json` in the project folder. Delete it to reset.
Serverless hosts such as Vercel don't keep local files, so use a database before deploying there.

## Push to GitHub
Copy the files into your cloned repo, then:
`git add .`, `git commit -m "Add core chat features"`, `git push`
