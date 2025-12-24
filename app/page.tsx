"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Compete, getPlayerBadges } from "@/components/Compete";
import { getPlayerTagCounts, Parties, Sessions } from "@/components/Gamer";
import { GameTools } from "@/components/GameTools";
import { ChannelMiniGames, DirectMessages, GameNightPolls, PetAndLoot, ScreenshotGallery } from "@/components/SocialPlay";
import { Clips, Streams } from "@/components/Streaming";
import { QuickSwitch } from "@/components/QuickSwitch";
import { Extras, levelOf, xpOf } from "@/components/Extras";
import { Typing } from "@/components/Typing";
import { Community, palette } from "@/components/Community";
import { Pro } from "@/components/Pro";
import { Login } from "@/components/Login";
import { Notify } from "@/components/Notify";
import type { State } from "@/lib/store";

const field = "w-full rounded-md bg-[#0b0d14] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

const colors = ["#7c5cff", "#3ba55d", "#d83c7d", "#c77c0e", "#0e8f9e"];

function Avatar({ name, art }: { name: string; art?: string }) {
  if (art) return (
    <span role="img" aria-label={name} className="grid size-10 shrink-0 grid-cols-8">
      {[...art].map((p, i) => <span key={i} style={{ background: palette[Number(p)] }} />)}
    </span>
  );
  const color = colors[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % colors.length];
  return (
    <span style={{ background: color }} className="flex size-10 shrink-0 items-center justify-center rounded-full font-semibold uppercase text-white">
      {name[0]}
    </span>
  );
}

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
  const [state, setState] = useState<(State & { online?: string[] }) | null>(null);
  const [user, setUser] = useState("");
  const [serverId, setServerId] = useState("home");
  const [channelId, setChannelId] = useState("general");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState("");
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [showMembers, setShowMembers] = useState(true);
  const [tab, setTab] = useState("Chat");
  const [dismissedReminders, setDismissedReminders] = useState<string[]>([]);
  const [dismissedLive, setDismissedLive] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const typed = useRef(0);
  const [replyTo, setReplyTo] = useState("");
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
    if (!user) return;
    const events = new EventSource("/api/events");
    events.onmessage = () => load();
    return () => events.close();
  }, [user, load]);

  useEffect(() => {
    fetch("/api/auth").then((r) => r.json()).then((d) => setUser(d.user ?? "")).catch(() => {});
    load();
    const timer = setInterval(() => { load(); setNow(Date.now()); }, 4000);
    return () => clearInterval(timer);
  }, [load]);

  const messages = state?.messages.filter((m) => m.channelId === channelId) ?? [];

  useEffect(() => {
    end.current?.scrollIntoView();
  }, [messages.length, channelId, tab]);

  async function send(body: object) {
    try {
      const res = await fetch("/api/state", { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      const next = await res.json();
      setState((old) => ({ ...next, online: old?.online }));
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

  if (!user) return <Login onDone={(name) => { setUser(name); load(); }} />;

  const channels = state?.channels.filter((c) => c.serverId === serverId) ?? [];
  const channel = channels.find((c) => c.id === channelId);
  const online = state?.online ?? [];
  const offline = [...new Set(state?.messages.map((m) => m.author))].filter((n) => !online.includes(n));
  const shown = messages.filter((m) => `${m.author} ${m.text}`.toLowerCase().includes(query.toLowerCase()));

  const level = (n: string) => levelOf(xpOf(state, n));

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "edit", id: editing, author: user, text: draft })) setEditing("");
  }

  return (
    <main data-world={state?.servers.find((s) => s.id === serverId)?.theme} className="flex h-dvh bg-[#11131c] text-[15px] text-[#dbdee1]">
      <nav className="flex w-[72px] shrink-0 flex-col items-center gap-2 overflow-y-auto bg-[#080a10] py-3">
        {state?.servers.map((s) => (
          <div key={s.id} className="relative flex w-full justify-center">
            <span className={`absolute left-0 top-2 h-8 w-1 rounded-r bg-white ${s.id === serverId ? "" : "hidden"}`} />
            <button title={s.name} onClick={() => openServer(s.id)}
              className={`size-12 font-semibold uppercase transition-all hover:rounded-2xl hover:bg-[#7c5cff] ${s.id === serverId ? "rounded-2xl bg-[#7c5cff] text-white" : "rounded-3xl bg-[#11131c]"}`}>
              {s.name.slice(0, 2)}
            </button>
          </div>
        ))}
        <button title="Create a community" className="size-12 shrink-0 rounded-3xl bg-[#11131c] text-2xl text-[#23a55a] hover:rounded-2xl hover:bg-[#23a55a] hover:text-white"
          onClick={async () => {
            const name = window.prompt("Community name");
            if (!name?.trim()) return;
            const next = await send({ type: "server", name, game: window.prompt("Which game is this community for?") ?? "" });
            if (next) openServer(next.createdId, next);
          }}>+</button>
      </nav>

      <aside className="flex w-40 shrink-0 flex-col bg-[#171a26] sm:w-60">
        <h2 className="truncate border-b border-black/30 p-3 font-semibold text-white">{state?.servers.find((s) => s.id === serverId)?.name}
          <span className="block text-sm text-[#c6ff3d]">{state?.servers.find((s) => s.id === serverId)?.game}</span></h2>
        <div className="flex-1 overflow-y-auto p-2">
          <p className="px-2 pb-1 text-xs font-semibold text-[#9aa3b8]">Text channels</p>
          {channels.map((c) => (
            <div key={c.id} className={`group flex items-center rounded ${c.id === channelId ? "bg-[#2c3148] text-white" : "text-[#9aa3b8] hover:bg-[#232739]"}`}>
              <button className="min-w-0 flex-1 truncate px-2 py-1 text-left" onClick={() => { setChannelId(c.id); setQuery(""); }}># {c.name}</button>
              {channels.length > 1 && (
                <button title="Delete channel" className="px-2 opacity-0 focus:opacity-100 group-hover:opacity-100"
                  onClick={async () => {
                    if (!window.confirm(`Delete #${c.name} and its messages?`)) return;
                    const next = await send({ type: "deleteChannel", id: c.id });
                    if (next && c.id === channelId) openServer(serverId, next);
                  }}>×</button>
              )}
            </div>
          ))}
          <div className="mt-2">
            <Adder label="+ Create channel" onAdd={async (name) => {
              const next = await send({ type: "channel", serverId, name });
              if (next) setChannelId(next.createdId);
              return !!next;
            }} />
          </div>
        </div>
        <div className="flex items-center gap-2 bg-[#0d0f17] p-2">
          <Avatar name={user} art={state?.avatars?.[user]} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold" style={{ color: state?.loot?.[user]?.activeColor || "#ffffff" }}>{user}</p>
            <p className="text-xs text-[#23a55a]">Level {level(user)}</p>
            {getPlayerBadges(state, user).length > 0 && (
              <p className="truncate text-[11px] text-[#c6ff3d]" title={getPlayerBadges(state, user).join(" · ")}>
                {getPlayerBadges(state, user).join(" ")}
              </p>
            )}
          </div>
          <button className="text-xs text-[#9aa3b8] hover:text-white" onClick={() => {
            fetch("/api/auth", { method: "DELETE" });
            setUser("");
          }}>Log out</button>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-black/30 p-2 font-semibold text-white">
          {state && <QuickSwitch state={state} onPick={(s, c) => { setServerId(s); setChannelId(c); setTab("Chat"); }} />}
          <Notify messages={state?.messages ?? []} user={user} />
          <span className="min-w-0 flex-1 truncate"># {channel?.name}</span>
          <button className="text-sm text-[#b5bac1] hover:text-white" onClick={() => setShowMembers(!showMembers)}>Members</button>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search messages"
            className="w-24 rounded bg-[#080a10] px-2 py-1 text-sm font-normal sm:w-40" />
        </header>
        <div className="toolbar">
        {state && <Community key={`tools-${serverId}`} state={state} serverId={serverId} user={user} send={send} />}
        {state && <Pro key={`pro-${channelId}`} state={state} serverId={serverId} channelId={channelId} user={user} send={send} />}
        {state && <Extras state={state} user={user} serverId={serverId} onJoin={(id) => openServer(id)} />}
        </div>
        <div className="flex gap-2 overflow-x-auto whitespace-nowrap p-2">
          {["Chat", "DMs", "Streams", "Clips", "Gallery", "Party up", "Sessions", "Game Night", "Compete", "Pet & Loot", "Game tools"].map((t) => (
            <button key={t} aria-pressed={tab === t}
              className={`shrink-0 rounded px-3 py-1 text-sm ${tab === t ? "bg-[#171a26] font-semibold text-white" : "text-[#9aa3b8] hover:bg-[#1d2130]"}`}
              onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        {(state?.streams ?? [])
          .filter((s) => s.isLive && (s.followers ?? []).includes(user) && !dismissedLive.includes(s.id))
          .map((s) => (
            <div key={s.id} className="mx-2 mb-1 flex items-center gap-2 rounded bg-red-600/25 px-3 py-1.5 text-sm text-white ring-1 ring-red-500">
              <span className="flex-1 truncate">
                🔴 <strong>{s.name}</strong> is LIVE now!
              </span>
              <button className="text-xs font-semibold text-[#c6ff3d] hover:underline" onClick={() => { openServer(s.serverId); setTab("Streams"); }}>Watch</button>
              <button className="text-xs text-[#9aa3b8] hover:text-white" onClick={() => setDismissedLive((prev) => [...prev, s.id])}>Dismiss</button>
            </div>
          ))}
        {(state?.sessions ?? [])
          .filter((s) => s.reminders.includes(user) && !dismissedReminders.includes(s.id) && s.startsAt - now <= 1800000 && s.startsAt - now >= -900000)
          .map((s) => (
            <div key={s.id} className="mx-2 mb-1 flex items-center gap-2 rounded bg-[#7c5cff]/25 px-3 py-1.5 text-sm text-white ring-1 ring-[#7c5cff]">
              <span className="flex-1 truncate">
                🔔 Reminder: <strong>{s.title}</strong> ({new Date(s.startsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })})
              </span>
              <button className="text-xs text-[#c6ff3d] hover:underline" onClick={() => setTab("Sessions")}>View</button>
              <button className="text-xs text-[#9aa3b8] hover:text-white" onClick={() => setDismissedReminders((prev) => [...prev, s.id])}>Dismiss</button>
            </div>
          ))}
        {state && tab === "DMs" && <DirectMessages state={state} user={user} send={send} />}
        {state && tab === "Streams" && <Streams key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {state && tab === "Clips" && <Clips key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {state && tab === "Gallery" && <ScreenshotGallery state={state} serverId={serverId} />}
        {state && tab === "Party up" && <Parties key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {state && tab === "Sessions" && <Sessions key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {state && tab === "Game Night" && <GameNightPolls key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {state && tab === "Compete" && <Compete key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {state && tab === "Pet & Loot" && <PetAndLoot state={state} user={user} send={send} />}
        {state && tab === "Game tools" && <GameTools key={serverId} state={state} serverId={serverId} user={user} send={send} />}
        {tab === "Chat" && (<>
        {state && <ChannelMiniGames state={state} channelId={channelId} user={user} send={send} />}
        <div className="flex-1 overflow-y-auto py-3">
          {!query && (
            <div className="px-4 pb-4">
              <h3 className="text-2xl font-bold text-white">Welcome to #{channel?.name}</h3>
              <p className="text-sm text-[#9aa3b8]">This is the start of the channel.</p>
            </div>
          )}
          {query && shown.length === 0 && <p className="px-4 text-[#9aa3b8]">No matching messages.</p>}
          {shown.map((m, i) => {
            const grouped = shown[i - 1]?.author === m.author && m.at - shown[i - 1].at < 300000;
            return (
              <div key={m.id} className={`${m.text.toLowerCase().split(/[^\w@]+/).includes(`@${user.toLowerCase()}`) ? "mention" : ""} group relative flex gap-3 px-4 hover:bg-[#191c29] ${grouped ? "py-0.5" : "mt-3 py-0.5"}`}>
                <div className="w-10 shrink-0">{!grouped && <Avatar name={m.author} art={state?.avatars?.[m.author]} />}</div>
                <div className="min-w-0 flex-1 break-words">
                  {!grouped && (
                    <p><span className="font-semibold" style={{ color: state?.loot?.[m.author]?.activeColor || "#ffffff" }}>{m.author}</span>
                      <span className="ml-2 text-xs text-[#9aa3b8]">{new Date(m.at).toLocaleString()}</span></p>
                  )}
                  {m.replyTo && <p className="truncate text-sm opacity-70">↪ {m.replyTo.author}: {m.replyTo.text}</p>}
                  {m.image && <img src={m.image} alt={`Image from ${m.author}`} className="my-1 max-h-72 max-w-full" />}
                  {editing === m.id ? (
                    <form onSubmit={saveEdit}>
                      <input autoFocus className={field} value={draft} onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => e.key === "Escape" && setEditing("")} />
                    </form>
                  ) : (
                    <p className="whitespace-pre-wrap">{m.text}{m.edited && <span className="ml-1 text-xs text-[#9aa3b8]">(edited)</span>}</p>
                  )}
                  {Object.entries(m.reactions ?? {}).filter(([, u]) => u.length).map(([emoji, u]) => (
                    <button key={emoji} title={u.join(", ")} onClick={() => send({ type: "react", id: m.id, author: user, emoji })}
                      className={`mr-1 rounded border px-1.5 text-sm ${u.includes(user) ? "border-[#7c5cff] bg-[#7c5cff]/20" : "border-transparent bg-[#171a26]"}`}>
                      {emoji} {u.length}
                    </button>
                  ))}
                </div>
                <div className="absolute -top-3 right-4 flex gap-2 rounded border border-black/30 bg-[#171a26] px-2 py-0.5 text-sm opacity-0 focus-within:opacity-100 group-hover:opacity-100">
                  {["👍", "❤️", "😂"].map((emoji) => (
                    <button key={emoji} onClick={() => send({ type: "react", id: m.id, author: user, emoji })}>{emoji}</button>
                  ))}
                  <button onClick={() => setReplyTo(m.id)}>Reply</button>
                  <button onClick={() => send({ type: "report", id: m.id })}>Report</button>
                  {(() => { const s = state?.servers.find((x) => x.id === serverId); return s?.owner === user || s?.mods?.includes(user); })() && (<>
                    <button onClick={() => send({ type: "pin", id: m.id })}>{m.pinned ? "Unpin" : "Pin"}</button>
                    {m.author !== user && <button onClick={() => send({ type: "delete", id: m.id })}>Remove</button>}
                  </>)}
                  {m.author === user && (<>
                    <button onClick={() => { setEditing(m.id); setDraft(m.text); }}>Edit</button>
                    <button className="text-red-400" onClick={() => send({ type: "delete", id: m.id, author: user })}>Delete</button>
                  </>)}
                </div>
              </div>
            );
          })}
          <div ref={end} />
        </div>
        {error && <p role="alert" className="px-4 text-sm text-red-400">{error}</p>}
        <div className="px-4 pb-5" onInput={() => { if (Date.now() - typed.current > 1000) { typed.current = Date.now(); fetch("/api/typing", { method: "POST", body: JSON.stringify({ channelId }) }); } }}>
          <Typing key={channelId} channelId={channelId} />
          {messages.some((m) => m.id === replyTo) && (
            <p className="text-sm">Replying to {messages.find((m) => m.id === replyTo)?.author} <button className="px-2" onClick={() => setReplyTo("")}>Cancel</button></p>
          )}
          <div className="flex items-center gap-2">
            <label className="upload" title="Send an image (up to 5 MB)">📷
              <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" aria-label="Send an image" onChange={async (e) => {
                const input = e.currentTarget, file = input.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.append("file", file);
                const res = await fetch("/api/upload", { method: "POST", body: form });
                const data = await res.json().catch(() => ({}));
                input.value = "";
                if (!res.ok) return setError(data.error ?? "Upload failed");
                if (await send({ type: "message", channelId, author: user, text: "", image: data.url, replyToId: replyTo })) setReplyTo("");
              }} />
            </label>
            <div className="min-w-0 flex-1">
              <Adder key={channelId} label={`Message #${channel?.name ?? ""} (use @name to mention)`} onAdd={async (text) => {
                const ok = !!(await send({ type: "message", channelId, author: user, text, replyToId: replyTo }));
                if (ok) setReplyTo("");
                return ok;
              }} />
            </div>
          </div>
        </div>
        </>)}
      </section>

      {showMembers && (
        <aside className="hidden w-60 shrink-0 overflow-y-auto bg-[#171a26] p-3 md:block">
          {[{ title: "Online", names: online }, { title: "Offline", names: offline }].map((g) => (
            <div key={g.title} className="mb-4">
              <p className="mb-2 text-xs font-semibold text-[#9aa3b8]">{g.title}, {g.names.length}</p>
              {g.names.map((n) => {
                const tags = getPlayerTagCounts(state?.ratings, n);
                const badges = getPlayerBadges(state, n);
                const prof = (state?.profiles ?? {})[n];
                const top = tags[0];
                const tooltip = [
                  prof?.games ? `Games: ${prof.games}` : "",
                  prof?.ranks ? `Ranks: ${prof.ranks}` : "",
                  ...badges,
                  ...tags.map(([t, c]) => `${t} (${c})`),
                ].filter(Boolean).join(" · ");
                return (
                  <div key={n} title={tooltip || undefined}
                    className={`mb-2 flex items-center gap-2 ${g.title === "Offline" ? "opacity-40" : ""}`}>
                    <Avatar name={n} art={state?.avatars?.[n]} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate" style={{ color: state?.loot?.[n]?.activeColor || undefined }}>{n} · Lv {level(n)}</p>
                      {badges.length > 0 && <p className="truncate text-[11px] text-[#c6ff3d]">{badges.join(" ")}</p>}
                      {top && <p className="truncate text-[11px] text-[#7be3a6]">★ {top[0]} ({top[1]})</p>}
                      {prof?.games && <p className="truncate text-[11px] text-[#9aa3b8]">{prof.games}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </aside>
      )}
    </main>
  );
}
