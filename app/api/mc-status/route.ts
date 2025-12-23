export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const host = new URL(req.url).searchParams.get("host")?.trim().slice(0, 120) ?? "";
  if (!host || !/^[a-zA-Z0-9.:-]+$/.test(host)) {
    return Response.json({ error: "Invalid server address" }, { status: 400 });
  }
  try {
    const res = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(host)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error("Lookup failed");
    const data = await res.json();
    return Response.json({
      online: Boolean(data.online),
      playersOnline: Number(data.players?.online ?? 0),
      playersMax: Number(data.players?.max ?? 0),
      version: typeof data.version === "string" ? data.version : undefined,
      motd: Array.isArray(data.motd?.clean) ? data.motd.clean.join(" ") : undefined,
    });
  } catch {
    return Response.json({ online: false, playersOnline: 0, playersMax: 0, error: "Could not reach status API" });
  }
}
