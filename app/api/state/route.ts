import { read, write } from "@/lib/store";

export const dynamic = "force-dynamic";

const fail = (error: string) => Response.json({ error }, { status: 400 });
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const seen = new Map<string, number>(); // name -> last poll time

function parseStream(link: string) {
  const twitch = link.match(/twitch\.tv\/(\w{3,25})\/?(?:\?|$)/);
  if (twitch) return { kind: "twitch" as const, ref: twitch[1] };
  const channel = link.match(/youtube\.com\/channel\/(UC[\w-]{22})/);
  if (channel) return { kind: "ytchannel" as const, ref: channel[1] };
  const video = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/))([\w-]{11})/);
  return video ? { kind: "youtube" as const, ref: video[1] } : null;
}

export async function GET(req: Request) {
  const user = clean(new URL(req.url).searchParams.get("user"), 32);
  if (user) seen.set(user, Date.now());
  const online = [...seen].filter(([, at]) => Date.now() - at < 5000).map(([n]) => n);
  return Response.json({ ...read(), online });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return fail("Invalid request");

  const state = read();
  const id = crypto.randomUUID();
  const name = clean(body.name, 32);

  if (body.type === "server" && name) {
    state.servers.push({ id, name, game: clean(body.game, 32) });
    state.channels.push({ id: crypto.randomUUID(), serverId: id, name: "general" });
  } else if (body.type === "channel" && name && state.servers.some((s) => s.id === body.serverId)) {
    state.channels.push({ id, serverId: body.serverId, name: name.toLowerCase().replace(/\s+/g, "-") });
  } else if (body.type === "message") {
    let text = clean(body.text, 2000);
    if (text === "/roll") text = `🎲 rolled ${1 + Math.floor(Math.random() * 100)} out of 100`;
    const author = clean(body.author, 32);
    if (!text || !author || !state.channels.some((c) => c.id === body.channelId)) return fail("Message not sent");
    state.messages.push({ id, channelId: body.channelId, author, text, at: Date.now() });
  } else if (body.type === "delete") {
    state.messages = state.messages.filter((m) => !(m.id === body.id && m.author === body.author));
  } else if (body.type === "edit") {
    const m = state.messages.find((m) => m.id === body.id && m.author === body.author);
    const text = clean(body.text, 2000);
    if (!m || !text) return fail("Edit not saved");
    m.text = text;
    m.edited = true;
  } else if (body.type === "react") {
    const m = state.messages.find((m) => m.id === body.id);
    const author = clean(body.author, 32);
    if (!m || !author || !["👍", "❤️", "😂"].includes(body.emoji)) return fail("Reaction not saved");
    const users = m.reactions?.[body.emoji] ?? [];
    m.reactions = { ...m.reactions, [body.emoji]: users.includes(author) ? users.filter((u) => u !== author) : [...users, author] };
  } else if (body.type === "deleteChannel") {
    const c = state.channels.find((c) => c.id === body.id);
    if (!c || state.channels.filter((x) => x.serverId === c.serverId).length < 2) return fail("A server needs one channel");
    state.channels = state.channels.filter((x) => x.id !== c.id);
    state.messages = state.messages.filter((m) => m.channelId !== c.id);
  } else if (body.type === "stream") {
    const stream = parseStream(clean(body.url, 200));
    if (!name || !stream || !state.servers.some((s) => s.id === body.serverId)) return fail("Use a Twitch or YouTube link");
    state.streams.push({ id, serverId: body.serverId, name, ...stream });
  } else if (body.type === "party") {
    const title = clean(body.title, 80);
    const author = clean(body.author, 32);
    const slots = Math.min(20, Math.max(2, Math.floor(Number(body.slots)) || 4));
    if (!title || !author || !state.servers.some((s) => s.id === body.serverId)) return fail("Party not created");
    state.parties.push({ id, serverId: body.serverId, title, slots, players: [author] });
  } else if (body.type === "join") {
    const p = state.parties.find((p) => p.id === body.id);
    const author = clean(body.author, 32);
    if (!p || !author) return fail("Party not found");
    if (p.players.includes(author)) p.players = p.players.filter((n) => n !== author);
    else if (p.players.length < p.slots) p.players.push(author);
    else return fail("Party is full");
    state.parties = state.parties.filter((p) => p.players.length);
  } else {
    return fail("Invalid request");
  }

  write(state);
  return Response.json({ ...state, createdId: id });
}
