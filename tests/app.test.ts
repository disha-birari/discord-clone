import { test } from "node:test";
import assert from "node:assert";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("login and owner permissions", async () => {
  process.chdir(mkdtempSync(join(tmpdir(), "bc-"))); // never touch real data
  const auth = await import("../app/api/auth/route");
  const api = await import("../app/api/state/route");
  const req = (body: object, cookie = "") => new Request("http://x", { method: "POST", body: JSON.stringify(body), headers: { cookie } });
  const signUp = async (name: string) => (await auth.POST(req({ name, password: "password1", isNew: true }))).headers.get("set-cookie")!.split(";")[0];
  const owner = await signUp("owner");
  const guest = await signUp("guest");

  assert.equal((await auth.POST(req({ name: "owner", password: "wrongpass" }))).status, 401);
  assert.equal((await api.POST(req({ type: "server", name: "x" }))).status, 401);
  const made = await (await api.POST(req({ type: "server", name: "Mine" }, owner))).json();
  const channel = await (await api.POST(req({ type: "channel", name: "two", serverId: made.createdId }, owner))).json();
  assert.equal((await api.POST(req({ type: "deleteChannel", id: channel.createdId }, guest))).status, 400);
  assert.equal((await api.POST(req({ type: "deleteChannel", id: channel.createdId }, owner))).status, 200);
});

test("only staff can mute, and muted users cannot post", async () => {
  const auth = await import("../app/api/auth/route");
  const api = await import("../app/api/state/route");
  const req = (body: object, cookie = "") => new Request("http://x", { method: "POST", body: JSON.stringify(body), headers: { cookie } });
  const signUp = async (name: string) => (await auth.POST(req({ name, password: "password1", isNew: true }))).headers.get("set-cookie")!.split(";")[0];
  const boss = await signUp("boss");
  const kid = await signUp("newbie");
  const made = await (await api.POST(req({ type: "server", name: "Mods" }, boss))).json();
  const channelId = made.channels.at(-1).id;
  assert.equal((await api.POST(req({ type: "mute", serverId: made.createdId, target: "boss" }, kid))).status, 400);
  assert.equal((await api.POST(req({ type: "mute", serverId: made.createdId, target: "newbie" }, boss))).status, 200);
  assert.equal((await api.POST(req({ type: "message", channelId, text: "hi" }, kid))).status, 400);
});

test("tournament winners advance, with byes, and are audited", async () => {
  const auth = await import("../app/api/auth/route");
  const api = await import("../app/api/state/route");
  const req = (body: object, cookie = "") => new Request("http://x", { method: "POST", body: JSON.stringify(body), headers: { cookie } });
  const boss = (await auth.POST(req({ name: "host", password: "password1", isNew: true }))).headers.get("set-cookie")!.split(";")[0];
  const { createdId: serverId } = await (await api.POST(req({ type: "server", name: "Cup" }, boss))).json();
  const made = await (await api.POST(req({ type: "tournament", serverId, teams: "A,B,C" }, boss))).json();
  assert.deepEqual(made.tournaments[0].rounds, [["A", "", "B", "C"], ["A", ""], [""]]);
  const next = await (await api.POST(req({ type: "win", serverId, id: made.createdId, round: 0, slot: 3 }, boss))).json();
  assert.deepEqual(next.tournaments[0].rounds[1], ["A", "C"]);
  assert.equal(next.audit.at(-1).action, "win");
});

test("private messages are only sent to the two people in them", async () => {
  const auth = await import("../app/api/auth/route");
  const api = await import("../app/api/state/route");
  const req = (body: object, cookie = "") => new Request("http://x", { method: "POST", body: JSON.stringify(body), headers: { cookie } });
  const signUp = async (name: string) => (await auth.POST(req({ name, password: "password1", isNew: true }))).headers.get("set-cookie")!.split(";")[0];
  const a = await signUp("alex"), b = await signUp("bina"), c = await signUp("chen");
  const sent = await (await api.POST(req({ type: "dm", to: "bina", text: "secret" }, a))).json();
  assert.equal(sent.dms.length, 1);
  const see = async (cookie: string) => (await (await api.GET(new Request("http://x", { headers: { cookie } }))).json()).dms.length;
  assert.equal(await see(b), 1);
  assert.equal(await see(c), 0);
});
