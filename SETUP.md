# BlockCord setup

1. Install Node.js 20.9 or newer.
2. In the project folder run `npm install`, then `npm run dev`.
3. Open http://localhost:3000, choose **New player** and create an account (password of 8+ characters).

## Keep your data
Copy your old `data.json` into this folder. Names used before have no password yet, so register yours first.

## New in this version
- Accounts: hashed passwords (scrypt) and signed, HttpOnly session cookies (7 days).
- Instant updates with Server-Sent Events.
- Desktop notifications (bell button) while the tab is in the background.
- New login screen, animations and scrollbars.

## Test it
Use two browsers with two accounts. Check that messages appear at once, notifications arrive, and you can't edit the other person's messages.

## Before going public
Move from JSON files to a database, add HTTPS with `Secure` cookies, limit login attempts, and restrict channel deletion and other admin actions to community owners. Keep `users.json` and `.secret` private.
