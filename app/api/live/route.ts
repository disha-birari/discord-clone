import { read, write } from "@/lib/store";

export const dynamic = "force-dynamic";

let twitchToken: { token: string; expiresAt: number } | null = null;

async function getTwitchToken() {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  if (twitchToken && Date.now() < twitchToken.expiresAt - 60000) return { clientId, token: twitchToken.token };

  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&grant_type=client_credentials`,
    { method: "POST" }
  );
  if (!res.ok) return null;
  const data = await res.json();
  twitchToken = { token: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return { clientId, token: twitchToken.token };
}

async function checkTwitchLive(logins: string[]): Promise<Set<string> | null> {
  if (!logins.length) return new Set();
  const auth = await getTwitchToken();
  if (!auth) return null;
  const params = logins.map((l) => `user_login=${encodeURIComponent(l)}`).join("&");
  const res = await fetch(`https://api.twitch.tv/helix/streams?${params}`, {
    headers: { "Client-Id": auth.clientId, Authorization: `Bearer ${auth.token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json();
  const live = new Set<string>();
  for (const item of data.data ?? []) {
    if (item.user_login) live.add(String(item.user_login).toLowerCase());
  }
  return live;
}

async function checkYouTubeChannelLive(channelId: string): Promise<boolean | null> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (apiKey) {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${encodeURIComponent(channelId)}&eventType=live&type=video&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.items) && data.items.length > 0;
  }
  return null;
}

export async function POST() {
  const state = read();
  const twitchLogins = state.streams.filter((s) => s.kind === "twitch").map((s) => s.ref.toLowerCase());
  const twitchLive = await checkTwitchLive(twitchLogins);

  let changed = false;
  for (const s of state.streams) {
    if (s.kind === "twitch" && twitchLive) {
      const live = twitchLive.has(s.ref.toLowerCase());
      if (s.isLive !== live) {
        s.isLive = live;
        changed = true;
      }
    } else if (s.kind === "ytchannel") {
      const live = await checkYouTubeChannelLive(s.ref);
      if (live !== null && s.isLive !== live) {
        s.isLive = live;
        changed = true;
      }
    }
  }

  if (changed) write(state);
  return Response.json({
    streams: state.streams,
    twitchConfigured: !!(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET),
    youtubeConfigured: !!process.env.YOUTUBE_API_KEY,
  });
}
