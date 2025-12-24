import fs from "node:fs";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

type Account = { name: string; salt: string; hash: string };

function secret() {
  if (!fs.existsSync(".secret")) fs.writeFileSync(".secret", randomBytes(32).toString("hex"));
  return fs.readFileSync(".secret", "utf8");
}
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const hashOf = (password: string, salt: string) => scryptSync(password, salt, 32).toString("hex");

export function authenticate(name: string, password: string, isNew: boolean) {
  const users: Account[] = fs.existsSync("users.json") ? JSON.parse(fs.readFileSync("users.json", "utf8")) : [];
  const found = users.find((u) => u.name.toLowerCase() === name.toLowerCase());
  if (isNew) {
    if (found) return null;
    const salt = randomBytes(16).toString("hex");
    users.push({ name, salt, hash: hashOf(password, salt) });
    fs.writeFileSync("users.json", JSON.stringify(users));
    return name;
  }
  return found && same(found.hash, hashOf(password, found.salt)) ? found.name : null;
}

export function cookieFor(name: string) {
  const value = Buffer.from(JSON.stringify([name, Date.now() + 604800000])).toString("base64url");
  return `session=${value}.${sign(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`;
}

export function userFrom(req: Request): string | null {
  const [, value, mac] = req.headers.get("cookie")?.match(/(?:^|; )session=([\w-]+)\.([\w-]+)/) ?? [];
  if (!value || !same(mac, sign(value))) return null;
  const [name, expires] = JSON.parse(Buffer.from(value, "base64url").toString());
  return expires > Date.now() ? name : null;
}
