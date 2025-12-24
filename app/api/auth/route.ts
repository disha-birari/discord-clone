import { authenticate, cookieFor, userFrom } from "@/lib/auth";

export async function GET(req: Request) {
  return Response.json({ user: userFrom(req) });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim().slice(0, 32);
  const password = String(body?.password ?? "");
  if (!name || password.length < 8 || password.length > 100) return Response.json({ error: "Enter a name and a password of 8 or more characters" }, { status: 400 });
  const user = authenticate(name, password, !!body.isNew);
  if (!user) return Response.json({ error: body.isNew ? "That name is taken" : "Wrong name or password" }, { status: 401 });
  return Response.json({ user }, { headers: { "Set-Cookie": cookieFor(user) } });
}

export async function DELETE() {
  return Response.json({}, { headers: { "Set-Cookie": "session=; Path=/; Max-Age=0" } });
}
