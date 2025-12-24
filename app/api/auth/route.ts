import { authenticate, cookieFor, userFrom } from "@/lib/auth";

const fails = new Map<string, { count: number; until: number }>();

export async function GET(req: Request) {
  return Response.json({ user: userFrom(req) });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim().slice(0, 32);
  const password = String(body?.password ?? "");
  if (!name || password.length < 8 || password.length > 100) return Response.json({ error: "Enter a name and a password of 8 or more characters" }, { status: 400 });
  const key = name.toLowerCase();
  const record = fails.get(key);
  if (record && record.count >= 5 && record.until > Date.now()) return Response.json({ error: "Too many tries. Wait 5 minutes." }, { status: 429 });
  const user = authenticate(name, password, !!body.isNew);
  if (!user) fails.set(key, { count: record && record.until > Date.now() ? record.count + 1 : 1, until: Date.now() + 300000 });
  else fails.delete(key);
  if (!user) return Response.json({ error: body.isNew ? "That name is taken" : "Wrong name or password" }, { status: 401 });
  return Response.json({ user }, { headers: { "Set-Cookie": cookieFor(user) } });
}

export async function DELETE() {
  return Response.json({}, { headers: { "Set-Cookie": "session=; Path=/; Max-Age=0" } });
}
