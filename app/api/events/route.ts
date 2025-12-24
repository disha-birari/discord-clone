import fs from "node:fs";
import { dataFile } from "@/lib/dir";
import { userFrom } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!userFrom(req)) return new Response(null, { status: 401 });
  const stamp = () => (fs.existsSync(dataFile("data.json")) ? fs.statSync(dataFile("data.json")).mtimeMs : 0);
  let last = stamp();
  let timer: ReturnType<typeof setInterval>;
  const stream = new ReadableStream({
    start(out) {
      const stop = () => clearInterval(timer);
      req.signal.addEventListener("abort", stop);
      timer = setInterval(() => {
        const now = stamp();
        if (now === last) return;
        last = now;
        try { out.enqueue(new TextEncoder().encode("data: change\n\n")); } catch { stop(); }
      }, 300);
    },
    cancel() { clearInterval(timer); },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" } });
}
