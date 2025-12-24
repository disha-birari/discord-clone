"use client";

import { FormEvent, useState } from "react";
import { getPlayerQuests } from "@/components/Compete";
import type { State } from "@/lib/store";

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };

const field = "min-w-0 rounded bg-[#1b1b1b] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

export function DirectMessages({ state, user, send }: Omit<Props, "serverId">) {
  const [friendName, setFriendName] = useState("");
  const [activePeer, setActivePeer] = useState("");
  const [dmText, setDmText] = useState("");

  const requests = state.friendRequests ?? [];
  const incoming = requests.filter((r) => r.to === user && r.status === "pending");
  const outgoing = requests.filter((r) => r.from === user && r.status === "pending");
  const friends = requests
    .filter((r) => r.status === "accepted" && (r.from === user || r.to === user))
    .map((r) => (r.from === user ? r.to : r.from));

  const dmPeers = [...new Set([
    ...friends,
    ...(state.dms ?? []).filter((d) => d.from === user || d.to === user).map((d) => (d.from === user ? d.to : d.from)),
  ])];

  const peer = activePeer || dmPeers[0] || "";
  const thread = (state.dms ?? []).filter(
    (d) => (d.from === user && d.to === peer) || (d.from === peer && d.to === user)
  );

  async function addFriend(e: FormEvent) {
    e.preventDefault();
    if (!friendName.trim()) return;
    if (await send({ type: "friendRequest", to: friendName.trim() })) setFriendName("");
  }

  async function sendDm(e: FormEvent) {
    e.preventDefault();
    if (!peer || !dmText.trim()) return;
    if (await send({ type: "dm", to: peer, text: dmText })) setDmText("");
  }

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <form onSubmit={addFriend} className="flex flex-wrap gap-2 rounded-md bg-[#2b2b2b] p-3">
        <input required className={`${field} flex-1`} value={friendName} onChange={(e) => setFriendName(e.target.value)}
          placeholder="Add friend by gamer tag..." aria-label="Friend gamer tag" />
        <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Send request</button>
      </form>

      {incoming.length > 0 && (
        <div className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#c6ff3d]">Incoming friend requests</p>
          {incoming.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 rounded bg-[#3b3b3b] px-3 py-2 text-sm">
              <span className="font-semibold text-white">{r.from}</span>
              <div className="flex gap-2">
                <button onClick={() => send({ type: "respondFriend", id: r.id, status: "accepted" })}
                  className="rounded bg-[#23a55a] px-2.5 py-1 text-xs font-semibold text-white">Accept</button>
                <button onClick={() => send({ type: "respondFriend", id: r.id, status: "declined" })}
                  className="rounded bg-[#1b1b1b] px-2.5 py-1 text-xs text-red-400">Decline</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {outgoing.length > 0 && (
        <p className="text-xs text-[#9aa3b8]">Pending sent requests: {outgoing.map((r) => r.to).join(", ")}</p>
      )}

      <div className="grid gap-3 md:grid-cols-[200px_1fr]">
        <div className="space-y-1 rounded-md bg-[#2b2b2b] p-2">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">Friends &amp; DMs</p>
          {dmPeers.length === 0 && <p className="px-2 text-xs text-[#9aa3b8]">No friends yet. Send a request above.</p>}
          {dmPeers.map((p) => (
            <button key={p} onClick={() => setActivePeer(p)}
              className={`w-full rounded px-2.5 py-1.5 text-left text-sm ${peer === p ? "bg-[#7c5cff] font-semibold text-white" : "text-[#dbdee1] hover:bg-[#3b3b3b]"}`}>
              @ {p}
            </button>
          ))}
        </div>

        <div className="flex h-[380px] flex-col rounded-md bg-[#2b2b2b]">
          <div className="border-b border-black/30 px-3 py-2 text-sm font-semibold text-white">
            {peer ? `Private chat with ${peer}` : "Select a friend to chat"}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            {peer && thread.length === 0 && <p className="text-xs text-[#9aa3b8]">No messages yet. Say hello!</p>}
            {thread.map((d) => (
              <div key={d.id} className="break-words">
                <span className="font-semibold text-white">{d.from}</span>
                <span className="ml-2 text-[11px] text-[#9aa3b8]">{new Date(d.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                <p className="text-[#dbdee1]">{d.text}</p>
              </div>
            ))}
          </div>
          {peer && (
            <form onSubmit={sendDm} className="border-t border-black/30 p-2">
              <input className={`${field} w-full`} value={dmText} onChange={(e) => setDmText(e.target.value)} placeholder={`Message @${peer}...`} />
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function ChannelMiniGames({ state, channelId, user, send }: { state: State; channelId: string; user: string; send: (b: object) => Promise<unknown> }) {
  const games = (state.miniGames ?? []).filter((g) => g.channelId === channelId).slice(-3).reverse();

  return (
    <div className="border-b border-black/20 bg-[#171a26]/60 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#9aa3b8]">Channel Mini-Games:</span>
        <button onClick={() => send({ type: "startTTT", channelId })}
          className="rounded bg-[#2b2b2b] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#3b3b3b]">
          🎮 Tic-Tac-Toe
        </button>
        <button onClick={() => send({ type: "startTrivia", channelId })}
          className="rounded bg-[#2b2b2b] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#3b3b3b]">
          🧠 Trivia
        </button>
      </div>

      {games.length > 0 && (
        <div className="mt-2 grid gap-2 md:grid-cols-3">
          {games.map((g) => {
            if (g.kind === "ttt" && g.board) {
              return (
                <div key={g.id} className="space-y-1.5 rounded bg-[#2b2b2b] p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Tic-Tac-Toe</span>
                    <span className="text-[#c6ff3d]">
                      {g.winner === "draw" ? "Draw!" : g.winner ? `🏆 ${g.winner} won` : g.turn ? `Turn: ${g.turn}` : "Open for P2"}
                    </span>
                  </div>
                  <div className="grid w-28 grid-cols-3 gap-1">
                    {g.board.map((cell, idx) => (
                      <button key={idx} disabled={!!cell || !!g.winner}
                        onClick={() => send({ type: "moveTTT", id: g.id, index: idx })}
                        className="flex h-8 w-8 items-center justify-center rounded bg-[#1b1b1b] text-sm font-bold text-white hover:bg-[#3b3b3b] disabled:opacity-75">
                        {cell ?? ""}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#9aa3b8]">Players: {(g.players ?? []).join(" vs ")}</p>
                </div>
              );
            }

            if (g.kind === "trivia" && g.options) {
              const myGuess = (g.guesses ?? {})[user];
              const answered = myGuess !== undefined;
              return (
                <div key={g.id} className="space-y-1.5 rounded bg-[#2b2b2b] p-2.5 text-xs">
                  <p className="font-semibold text-white">🧠 {g.question}</p>
                  <div className="space-y-1">
                    {g.options.map((opt, idx) => {
                      const isRight = answered && idx === g.answer;
                      const isWrong = answered && myGuess === idx && idx !== g.answer;
                      return (
                        <button key={idx} disabled={answered}
                          onClick={() => send({ type: "answerTrivia", id: g.id, choice: idx })}
                          className={`block w-full rounded px-2 py-1 text-left ${isRight ? "bg-[#23a55a] text-white" : isWrong ? "bg-red-600/70 text-white" : "bg-[#1b1b1b] text-[#dbdee1] hover:bg-[#3b3b3b]"}`}>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="text-[11px] text-[#7be3a6]">
                      {myGuess === g.answer ? "✓ Correct!" : `✕ Answer: ${g.options[g.answer ?? 0]}`}
                    </p>
                  )}
                </div>
              );
            }
            return null;
          })}
        </div>
      )}
    </div>
  );
}

function getPetStage(level: number) {
  if (level >= 12) return { name: "Mythic Dragon", color: "#c6ff3d", emoji: "🐉", desc: "Max evolution! Breathing neon pixels." };
  if (level >= 8) return { name: "Robo Knight", color: "#38bdf8", emoji: "🤖", desc: "Armored and ready for tournaments." };
  if (level >= 5) return { name: "Cyber Fox", color: "#f59e0b", emoji: "🦊", desc: "Fast learner! Loves late-night raids." };
  if (level >= 3) return { name: "Slime Hatchling", color: "#34d399", emoji: "🟢", desc: "Just hatched! Keep chatting & playing." };
  return { name: "Pixel Egg", color: "#a78bfa", emoji: "🥚", desc: "Level up to Lv 3 to hatch your pet!" };
}

export function PetAndLoot({ state, user, send }: Omit<Props, "serverId">) {
  const msgCount = state.messages.filter((m) => m.author === user).length;
  const level = 1 + Math.floor(Math.sqrt(msgCount));
  const pet = getPetStage(level);

  const quests = getPlayerQuests(state, user);
  const completedCount = quests.filter((q) => q.done).length;
  const inv = (state.loot ?? {})[user] ?? { chestsOpened: 0, unlockedColors: [], unlockedBadges: [] };
  const chestsReady = Math.max(0, completedCount - inv.chestsOpened);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex flex-wrap items-center gap-4 rounded-md bg-[#2b2b2b] p-4">
        <div style={{ borderColor: pet.color }}
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-md border-4 bg-[#1b1b1b] text-4xl shadow-inner">
          {pet.emoji}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-white">{pet.name}</h3>
            <span className="rounded bg-[#1b1b1b] px-2 py-0.5 text-xs font-semibold text-[#7be3a6]">Lv {level}</span>
          </div>
          <p className="text-sm text-[#dbdee1]">{pet.desc}</p>
          <p className="text-xs text-[#9aa3b8]">Evolves at Lv 3, Lv 5, Lv 8, and Lv 12 as you level up.</p>
        </div>
      </div>

      <div className="space-y-3 rounded-md bg-[#2b2b2b] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-white">🎁 Loot Chests</h3>
            <p className="text-xs text-[#9aa3b8]">Complete quests ({completedCount}/5 done) to unlock name colours and badges.</p>
          </div>
          <button disabled={chestsReady === 0} onClick={() => send({ type: "openChest" })}
            className="rounded bg-[#c77c0e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a9680b] disabled:opacity-40">
            {chestsReady > 0 ? `Open Loot Chest (${chestsReady} ready)` : "No chests ready"}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">Unlocked Name Colours</p>
          {inv.unlockedColors.length === 0 ? (
            <p className="text-xs text-[#9aa3b8]">Open a loot chest to unlock custom name colours.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {inv.unlockedColors.map((c) => (
                <button key={c} onClick={() => send({ type: "equipColor", color: inv.activeColor === c ? "" : c })}
                  className={`flex items-center gap-2 rounded px-3 py-1.5 text-xs font-semibold ${inv.activeColor === c ? "bg-[#4c8c2b] text-white" : "bg-[#1b1b1b] text-[#dbdee1]"}`}>
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: c }} />
                  <span style={{ color: c }}>{user}</span>
                  <span>{inv.activeColor === c ? "Equipped" : "Equip"}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">Chest Badges</p>
          {inv.unlockedBadges.length === 0 ? (
            <p className="text-xs text-[#9aa3b8]">No chest badges unlocked yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {inv.unlockedBadges.map((b) => (
                <span key={b} className="rounded-full bg-[#3a2a1c] px-3 py-1 text-xs font-semibold text-[#c6ff3d]">{b}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function GameNightPolls({ state, serverId, user, send }: Props) {
  const [title, setTitle] = useState("");
  const [gamesInput, setGamesInput] = useState("Valorant, Minecraft, Rocket League");
  const [timesInput, setTimesInput] = useState("Fri 8 PM, Sat 9 PM, Sun 7 PM");

  async function create(e: FormEvent) {
    e.preventDefault();
    const games = gamesInput.split(",").map((s) => s.trim()).filter(Boolean);
    const times = timesInput.split(",").map((s) => s.trim()).filter(Boolean);
    if (await send({ type: "gameNightPoll", serverId, title, games, times })) setTitle("");
  }

  const polls = (state.gameNightPolls ?? []).filter((p) => p.serverId === serverId).slice().reverse();

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <form onSubmit={create} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">Create a Game Night Poll</p>
        <input required className={`${field} w-full`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Poll title, e.g. Weekend Game Night" />
        <div className="grid gap-2 sm:grid-cols-2">
          <input required className={field} value={gamesInput} onChange={(e) => setGamesInput(e.target.value)} placeholder="Games (comma separated)" />
          <input required className={field} value={timesInput} onChange={(e) => setTimesInput(e.target.value)} placeholder="Times (comma separated)" />
        </div>
        <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Launch poll</button>
      </form>

      {polls.length === 0 && <p className="text-sm text-[#9aa3b8]">No game night polls yet. Create one above!</p>}

      {polls.map((p) => {
        const topGame = [...p.games].sort((a, b) => b.votes.length - a.votes.length)[0];
        const topTime = [...p.times].sort((a, b) => b.votes.length - a.votes.length)[0];
        return (
          <div key={p.id} className="space-y-3 rounded-md bg-[#4a4a4a] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-white">{p.title}</h3>
              <span className="rounded bg-[#2b2b2b] px-2.5 py-1 text-xs text-[#c6ff3d]">
                Leading: {topGame?.name} @ {topTime?.label}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#dbdee1]">What to play</p>
                {p.games.map((g, idx) => {
                  const voted = g.votes.includes(user);
                  return (
                    <button key={idx} onClick={() => send({ type: "voteGameNight", id: p.id, kind: "game", index: idx })}
                      className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs ${voted ? "bg-[#4c8c2b] text-white" : "bg-[#2b2b2b] text-[#dbdee1]"}`}>
                      <span>{g.name}</span>
                      <span>{g.votes.length} votes</span>
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#dbdee1]">When to play</p>
                {p.times.map((t, idx) => {
                  const voted = t.votes.includes(user);
                  return (
                    <button key={idx} onClick={() => send({ type: "voteGameNight", id: p.id, kind: "time", index: idx })}
                      className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs ${voted ? "bg-[#7c5cff] text-white" : "bg-[#2b2b2b] text-[#dbdee1]"}`}>
                      <span>{t.label}</span>
                      <span>{t.votes.length} votes</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScreenshotGallery({ state, serverId }: { state: State; serverId: string }) {
  const [zoomed, setZoomed] = useState<string | null>(null);
  const channels = new Map(state.channels.filter((c) => c.serverId === serverId).map((c) => [c.id, c.name]));
  const shots = state.messages
    .filter((m) => m.image && channels.has(m.channelId))
    .slice()
    .reverse();

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-white">📸 Community Screenshot Gallery</h3>
        <span className="text-xs text-[#9aa3b8]">{shots.length} shared images</span>
      </div>

      {shots.length === 0 && (
        <p className="text-sm text-[#9aa3b8]">No screenshots shared in this community yet. Upload an image in Chat!</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shots.map((m) => (
          <div key={m.id} className="overflow-hidden rounded-md bg-[#2b2b2b]">
            <button onClick={() => setZoomed(m.image!)} className="block w-full bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.image} alt={m.text || "Shared screenshot"} className="h-44 w-full object-cover hover:opacity-90" />
            </button>
            <div className="space-y-0.5 p-2.5 text-xs">
              <p className="font-semibold text-white">{m.author} <span className="font-normal text-[#9aa3b8]">in #{channels.get(m.channelId)}</span></p>
              {m.text && <p className="truncate text-[#dbdee1]">{m.text}</p>}
            </div>
          </div>
        ))}
      </div>

      {zoomed && (
        <div onClick={() => setZoomed(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoomed} alt="Full screenshot" className="max-h-[90vh] max-w-[90vw] rounded-md object-contain" />
        </div>
      )}
    </div>
  );
}
