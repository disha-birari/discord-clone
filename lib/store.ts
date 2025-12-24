import fs from "node:fs";
import path from "node:path";

export type Message = { id: string; channelId: string; author: string; text: string; at: number; edited?: boolean; reactions?: Record<string, string[]> };
export type Channel = { id: string; serverId: string; name: string };
export type Server = { id: string; name: string };
export type State = { servers: Server[]; channels: Channel[]; messages: Message[] };

const FILE = path.join(process.cwd(), "data.json");

const seed = (): State => ({
  servers: [{ id: "home", name: "Home" }],
  channels: [{ id: "general", serverId: "home", name: "general" }],
  messages: [],
});

export function read(): State {
  if (!fs.existsSync(FILE)) return seed();
  return JSON.parse(fs.readFileSync(FILE, "utf8"));
}

export function write(state: State) {
  fs.writeFileSync(FILE, JSON.stringify(state, null, 2));
}
