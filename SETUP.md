# Discord Clone: setup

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
4. Delete one of your own messages.
5. Restart the app. Your messages should still be there.

## What's included
Servers, text channels, messages, deleting messages, saving to `data.json`.

## Not included
- Real login: anyone can use any name, so don't put this on the public internet as it is.
- Instant sockets: the page checks for new messages every 1.5 seconds.
- Voice and video, direct messages, roles, invites, file uploads.

## Data and hosting
Data is stored in `data.json` in the project folder. Delete it to reset.
Serverless hosts such as Vercel don't keep local files, so use a database before deploying there.

## Push to GitHub
Copy the files into your cloned repo, then:
`git add .`, `git commit -m "Add core chat features"`, `git push`
