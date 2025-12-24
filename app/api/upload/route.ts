import fs from "node:fs";
import path from "node:path";
import { userFrom } from "@/lib/auth";
import { dataFile } from "@/lib/dir";

export const dynamic = "force-dynamic";

const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return Response.json({ error: "Log in first" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No image provided" }, { status: 400 });

  const ext = ALLOWED[file.type];
  if (!ext) return Response.json({ error: "Only PNG, JPG, GIF, or WEBP images are allowed" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Image must be 5 MB or smaller" }, { status: 400 });

  const dir = dataFile("uploads");
  fs.mkdirSync(dir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(dir, filename), buffer);

  return Response.json({ url: `/api/upload?file=${filename}` });
}

export async function GET(req: Request) {
  if (!userFrom(req)) return new Response(null, { status: 401 });
  const file = new URL(req.url).searchParams.get("file") ?? "";
  if (!/^[a-f0-9-]+\.(png|jpg|gif|webp)$/.test(file)) {
    return new Response(null, { status: 404 });
  }
  const full = path.join(dataFile("uploads"), file);
  if (!fs.existsSync(full)) return new Response(null, { status: 404 });

  const ext = file.split(".").pop() ?? "png";
  const bytes = fs.readFileSync(full);
  return new Response(bytes, {
    headers: {
      "Content-Type": MIME[ext] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
