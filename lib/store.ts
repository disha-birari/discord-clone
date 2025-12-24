import fs from "node:fs";
import { dataFile } from "./dir";

export type Message = {
  id: string;
  channelId: string;
  author: string;
  text: string;
  at: number;
  edited?: boolean;
  pinned?: boolean;
  reactions?: Record<string, string[]>;
  replyTo?: { id: string; author: string; text: string };
  image?: string;
};
export type Channel = { id: string; serverId: string; name: string };
export type Server = { id: string; name: string; game?: string; mcServer?: string; owner?: string; mods?: string[]; muted?: string[]; theme?: string };
export type Stream = {
  id: string;
  serverId: string;
  name: string;
  kind: "twitch" | "youtube" | "ytchannel";
  ref: string;
  followers?: string[];
  isLive?: boolean;
};
export type StreamPoll = {
  id: string;
  streamId: string;
  serverId: string;
  question: string;
  options: { text: string; votes: string[] }[];
  author: string;
  closed?: boolean;
};
export type Prediction = {
  id: string;
  streamId: string;
  serverId: string;
  question: string;
  options: [string, string];
  bets: { user: string; option: 0 | 1; amount: number }[];
  winner?: 0 | 1;
  author: string;
};
export type Clip = {
  id: string;
  serverId: string;
  title: string;
  url: string;
  game?: string;
  author: string;
  votes: string[];
  at: number;
};
export type Party = {
  id: string;
  serverId: string;
  title: string;
  slots: number;
  players: string[];
  host?: string;
  game?: string;
  rank?: string;
  language?: string;
  region?: string;
  mic?: boolean;
  ended?: boolean;
};
export type TournamentMatch = {
  id: string;
  round: number;
  slot: number;
  teamA?: string;
  teamB?: string;
  winner?: string;
  at?: number;
};
export type TournamentTeam = {
  name: string;
  captain: string;
  members: string[];
};
export type Tournament = {
  id: string;
  serverId: string;
  name: string;
  game?: string;
  maxTeams: number;
  teams: TournamentTeam[];
  status: "signup" | "active" | "completed";
  matches: TournamentMatch[];
  rounds?: string[][];
  champion?: string;
  createdBy: string;
  createdAt: number;
};
export type Session = {
  id: string;
  serverId: string;
  title: string;
  game?: string;
  startsAt: number;
  author: string;
  rsvps: { going: string[]; maybe: string[]; declined: string[] };
  reminders: string[];
};
export type Rating = {
  id: string;
  from: string;
  to: string;
  partyId?: string;
  tags: string[];
  at: number;
};
export type GamerProfile = {
  games?: string;
  ranks?: string;
  setup?: string;
  steamUrl?: string;
};
export type Guide = {
  id: string;
  serverId: string;
  category: "Build" | "Map" | "Strategy";
  title: string;
  content: string;
  pinned?: boolean;
  author: string;
  at: number;
};
export type FriendRequest = {
  id: string;
  from: string;
  to: string;
  status: "pending" | "accepted" | "declined";
  at: number;
};
export type DirectMessage = {
  id: string;
  from: string;
  to: string;
  text: string;
  image?: string;
  at: number;
};
export type MiniGame = {
  id: string;
  channelId: string;
  kind: "ttt" | "trivia";
  author: string;
  board?: (string | null)[];
  players?: string[];
  turn?: string;
  winner?: string;
  question?: string;
  options?: string[];
  answer?: number;
  guesses?: Record<string, number>;
  at: number;
};
export type GameNightPoll = {
  id: string;
  serverId: string;
  title: string;
  games: { name: string; votes: string[] }[];
  times: { label: string; votes: string[] }[];
  author: string;
  at: number;
};
export type LootInventory = {
  chestsOpened: number;
  unlockedColors: string[];
  activeColor?: string;
  unlockedBadges: string[];
};
export type State = {
  audit?: { serverId: string; by: string; action: string; target: string; at: number }[];
  avatars?: Record<string, string>;
  reports?: { messageId: string; by: string }[];
  servers: Server[];
  channels: Channel[];
  messages: Message[];
  streams: Stream[];
  parties: Party[];
  sessions: Session[];
  ratings: Rating[];
  tournaments: Tournament[];
  polls: StreamPoll[];
  predictions: Prediction[];
  clips: Clip[];
  points: Record<string, number>;
  profiles: Record<string, GamerProfile>;
  guides: Guide[];
  friendRequests?: FriendRequest[];
  dms?: DirectMessage[];
  miniGames?: MiniGame[];
  gameNightPolls?: GameNightPoll[];
  loot?: Record<string, LootInventory>;
};

const FILE = dataFile("data.json");

const seed = (): State => ({
  servers: [{ id: "home", name: "Home" }],
  channels: [{ id: "general", serverId: "home", name: "general" }],
  messages: [],
  streams: [],
  parties: [],
  sessions: [],
  ratings: [],
  tournaments: [],
  polls: [],
  predictions: [],
  clips: [],
  points: {},
  profiles: {},
  guides: [],
  friendRequests: [],
  dms: [],
  miniGames: [],
  gameNightPolls: [],
  loot: {},
});

export function read(): State {
  if (!fs.existsSync(FILE)) return seed();
  return { ...seed(), ...JSON.parse(fs.readFileSync(FILE, "utf8")) };
}

export function write(state: State) {
  fs.writeFileSync(`${FILE}.tmp`, JSON.stringify(state, null, 2));
  fs.renameSync(`${FILE}.tmp`, FILE); // a crash cannot leave half a file
}
