# Put BlockCord online

## 1. Push the code
```
git rm --cached data.json users.json .secret   # ignore "did not match" messages
git add .
git commit -m "Ready for deployment"
git push
```
If real passwords or keys were ever pushed, change them.

## 2. Deploy on Railway (may cost money; check current pricing)
1. Sign in at https://railway.com with GitHub.
2. New Project, then Deploy from GitHub repo, and pick your repository.
3. Add a **volume** to the service with mount path `/data`.
4. Under Variables add `DATA_DIR=/data`. If you use them, add `ANTHROPIC_API_KEY`, `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`.
5. Redeploy, then generate a public domain in the service's networking settings.
6. Turn on volume backups.

The live site starts empty. Only real users' data appears.

## 3. Check it
Create an account, post a message, redeploy, and confirm both are still there. Then invite a friend with the **Invite** button.

## Limits
- Run a single instance: data is in JSON files, which suits a small community. Move to PostgreSQL as it grows.
- There is no password reset, account deletion, or limit on sign-ups and message spam yet.
- Not every action has owner checks. Review `app/api/state/route.ts` before opening it to strangers.
- Publish a privacy notice and say who handles abuse reports. If AI summaries are on, say chat is sent to Anthropic.
