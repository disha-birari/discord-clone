"use client";

import { FormEvent, useState } from "react";
import type { State } from "@/lib/store";

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };
const field = "min-w-0 flex-1 bg-[#1b1b1b] px-3 py-2 text-white";

export function Streams({ state, serverId, send }: Props) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [playing, setPlaying] = useState("");
  const list = state.streams.filter((s) => s.serverId === serverId);
  const now = list.find((s) => s.id === playing) ?? list[0];
  const src = !now ? "" : now.kind === "twitch"
    ? `https://player.twitch.tv/?channel=${now.ref}&parent=${window.location.hostname}`
    : now.kind === "ytchannel"
      ? `https://www.youtube.com/embed/live_stream?channel=${now.ref}`
      : `https://www.youtube.com/embed/${now.ref}`;

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "stream", serverId, name, url })) { setName(""); setUrl(""); }
  }

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {now ? <iframe key={src} src={src} title={now.name} allowFullScreen className="aspect-video w-full bg-black" />
        : <p>No streamers yet. Add your favourite below.</p>}
      <div className="flex flex-wrap gap-2">
        {list.map((s) => <button key={s.id} className="px-3 py-1" onClick={() => setPlaying(s.id)}>▶ {s.name}</button>)}
      </div>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input required className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Streamer name" />
        <input required className={field} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Twitch or YouTube link" />
        <button className="px-3">Add streamer</button>
      </form>
    </div>
  );
}

export function Parties({ state, serverId, user, send }: Props) {
  const [title, setTitle] = useState("");
  const [slots, setSlots] = useState(4);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "party", serverId, title, slots, author: user })) setTitle("");
  }

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input required className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you playing? e.g. Bedwars tonight" />
        <input type="number" min={2} max={20} aria-label="Party size" className="w-20 bg-[#1b1b1b] px-2" value={slots} onChange={(e) => setSlots(Number(e.target.value))} />
        <button className="px-3">Start party</button>
      </form>
      {state.parties.filter((p) => p.serverId === serverId).map((p) => (
        <div key={p.id} className="flex items-center gap-3 bg-[#4a4a4a] p-3">
          <div className="min-w-0 flex-1">
            <p className="text-white">{p.title}</p>
            <p>{p.players.length}/{p.slots}: {p.players.join(", ")}</p>
          </div>
          <button className="px-3 py-1" disabled={!p.players.includes(user) && p.players.length >= p.slots}
            onClick={() => send({ type: "join", id: p.id, author: user })}>
            {p.players.includes(user) ? "Leave" : p.players.length >= p.slots ? "Full" : "Join"}
          </button>
        </div>
      ))}
    </div>
  );
}
