import { userFrom } from "@/lib/auth";

export const dynamic = "force-dynamic";
const typing = new Map<string, { name: string; channelId: string; at: number }>();

export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return Response.json({ names: [] }, { status: 401 });
  const channelId = new URL(req.url).searchParams.get("channelId");
  const names = [...typing.values()].filter((t) => t.channelId === channelId && t.name !== user && Date.now() - t.at < 3000).map((t) => t.name);
  return Response.json({ names });
}

export async function POST(req: Request) {
  const user = userFrom(req);
  const body = await req.json().catch(() => null);
  if (!user) return Response.json({}, { status: 401 });
  typing.set(user, { name: user, channelId: String(body?.channelId), at: Date.now() });
  return Response.json({});
}
