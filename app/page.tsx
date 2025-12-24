"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import type { State } from "@/lib/store";

const field = "w-full rounded-md bg-[#383a40] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

function Adder({ label, onAdd }: { label: string; onAdd: (v: string) => Promise<boolean> }) {
  const [value, setValue] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim() && (await onAdd(value))) setValue("");
  }
  return (
    <form onSubmit={submit}>
      <input className={field} value={value} onChange={(e) => setValue(e.target.value)} placeholder={label} aria-label={label} />
    </form>
  );
}

export default function Home() {
  const [state, setState] = useState<State | null>(null);
  const [user, setUser] = useState("");
  const [serverId, setServerId] = useState("home");
  const [channelId, setChannelId] = useState("general");
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setState(await res.json());
      setError("");
    } catch {
      setError("Can't reach the server. Retrying.");
    }
  }, []);

  useEffect(() => {
    try { setUser(localStorage.getItem("user") ?? ""); } catch {}
    load();
    const timer = setInterval(load, 1500);
    return () => clearInterval(timer);
  }, [load]);

  const messages = state?.messages.filter((m) => m.channelId === channelId) ?? [];

  useEffect(() => {
    end.current?.scrollIntoView();
  }, [messages.length, channelId]);

  async function send(body: object) {
    try {
      const res = await fetch("/api/state", { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      const next = await res.json();
      setState(next);
      return next as State & { createdId: string };
    } catch {
      setError("That didn't save. Try again.");
      return null;
    }
  }

  function openServer(id: string, data = state) {
    setServerId(id);
    setChannelId(data?.channels.find((c) => c.serverId === id)?.id ?? "");
  }

  if (!user) {
    return (
      <main className="flex h-dvh items-center justify-center bg-[#313338] p-6">
        <div className="w-full max-w-sm space-y-3 text-white">
          <h1 className="text-2xl font-bold">Choose a display name</h1>
          <Adder label="Type a name, then press Enter" onAdd={async (v) => {
            const name = v.trim().slice(0, 32);
            try { localStorage.setItem("user", name); } catch {}
            setUser(name);
            return true;
          }} />
        </div>
      </main>
    );
  }

  const channels = state?.channels.filter((c) => c.serverId === serverId) ?? [];
  const channel = channels.find((c) => c.id === channelId);

  return (
    <main className="flex h-dvh bg-[#313338] text-gray-200">
      <nav className="flex w-16 shrink-0 flex-col items-center gap-2 overflow-y-auto bg-[#1e1f22] py-3">
        {state?.servers.map((s) => (
          <button key={s.id} title={s.name} onClick={() => openServer(s.id)}
            className={`size-12 shrink-0 font-semibold uppercase ${s.id === serverId ? "rounded-2xl bg-indigo-500 text-white" : "rounded-full bg-[#313338]"}`}>
            {s.name.slice(0, 2)}
          </button>
        ))}
        <button title="Add server" className="size-12 shrink-0 rounded-full bg-[#313338] text-2xl text-green-400"
          onClick={async () => {
            const name = window.prompt("Server name");
            if (!name?.trim()) return;
            const next = await send({ type: "server", name });
            if (next) openServer(next.createdId, next);
          }}>+</button>
      </nav>

      <aside className="flex w-32 shrink-0 flex-col gap-2 bg-[#2b2d31] p-2 sm:w-56">
        <h2 className="truncate px-1 font-bold text-white">{state?.servers.find((s) => s.id === serverId)?.name}</h2>
        <div className="flex-1 overflow-y-auto">
          {channels.map((c) => (
            <button key={c.id} onClick={() => setChannelId(c.id)}
              className={`block w-full truncate rounded px-2 py-1 text-left ${c.id === channelId ? "bg-[#404249] text-white" : "text-gray-400 hover:bg-[#35373c]"}`}>
              # {c.name}
            </button>
          ))}
        </div>
        <Adder label="New channel" onAdd={async (name) => {
          const next = await send({ type: "channel", serverId, name });
          if (next) setChannelId(next.createdId);
          return !!next;
        }} />
        <p className="truncate px-1 text-sm text-gray-400">Signed in as {user}</p>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-black/30 p-3 font-semibold text-white"># {channel?.name}</header>
        <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {state && messages.length === 0 && <p className="text-gray-400">No messages yet. Say hello.</p>}
          {messages.map((m) => (
            <div key={m.id} className="break-words">
              <span className="font-semibold text-white">{m.author}</span>
              <span className="ml-2 text-xs text-gray-400">{new Date(m.at).toLocaleString()}</span>
              {m.author === user && (
                <button className="ml-2 text-xs text-red-400" onClick={() => send({ type: "delete", id: m.id, author: user })}>Delete</button>
              )}
              <p className="whitespace-pre-wrap">{m.text}</p>
            </div>
          ))}
          <div ref={end} />
        </div>
        {error && <p role="alert" className="px-3 text-sm text-red-400">{error}</p>}
        <div className="p-3">
          <Adder key={channelId} label="Message" onAdd={async (text) => !!(await send({ type: "message", channelId, author: user, text }))} />
        </div>
      </section>
    </main>
  );
}
