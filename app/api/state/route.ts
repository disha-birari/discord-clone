import { read, write } from "@/lib/store";

export const dynamic = "force-dynamic";

const fail = (error: string) => Response.json({ error }, { status: 400 });
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET() {
  return Response.json(read());
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return fail("Invalid request");

  const state = read();
  const id = crypto.randomUUID();
  const name = clean(body.name, 32);

  if (body.type === "server" && name) {
    state.servers.push({ id, name });
    state.channels.push({ id: crypto.randomUUID(), serverId: id, name: "general" });
  } else if (body.type === "channel" && name && state.servers.some((s) => s.id === body.serverId)) {
    state.channels.push({ id, serverId: body.serverId, name: name.toLowerCase().replace(/\s+/g, "-") });
  } else if (body.type === "message") {
    const text = clean(body.text, 2000);
    const author = clean(body.author, 32);
    if (!text || !author || !state.channels.some((c) => c.id === body.channelId)) return fail("Message not sent");
    state.messages.push({ id, channelId: body.channelId, author, text, at: Date.now() });
  } else if (body.type === "delete") {
    state.messages = state.messages.filter((m) => !(m.id === body.id && m.author === body.author));
  } else {
    return fail("Invalid request");
  }

  write(state);
  return Response.json({ ...state, createdId: id });
}
