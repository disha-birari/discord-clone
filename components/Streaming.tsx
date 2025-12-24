"use client";

import { FormEvent, useEffect, useState } from "react";
import type { State } from "@/lib/store";

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };

const field = "min-w-0 rounded bg-[#0b0d14] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

function youtubeEmbed(url: string) {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|shorts\/))([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

export function Streams({ state, serverId, user, send }: Props) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [playing, setPlaying] = useState("");
  const [chatText, setChatText] = useState("");
  const [liveInfo, setLiveInfo] = useState<{ twitchConfigured?: boolean; youtubeConfigured?: boolean } | null>(null);
  const [checkingLive, setCheckingLive] = useState(false);

  // Poll form
  const [pollQ, setPollQ] = useState("");
  const [pollOpts, setPollOpts] = useState(["Yes", "No"]);

  // Prediction form
  const [predQ, setPredQ] = useState("");
  const [predA, setPredA] = useState("");
  const [predB, setPredB] = useState("");
  const [betAmount, setBetAmount] = useState(50);

  const list = state.streams.filter((s) => s.serverId === serverId);
  const now = list.find((s) => s.id === playing) ?? list[0];
  const host = typeof window !== "undefined" ? window.location.hostname : "localhost";
  const src = !now ? "" : now.kind === "twitch"
    ? `https://player.twitch.tv/?channel=${now.ref}&parent=${host}`
    : now.kind === "ytchannel"
      ? `https://www.youtube.com/embed/live_stream?channel=${now.ref}`
      : `https://www.youtube.com/embed/${now.ref}`;

  async function checkLiveNow() {
    setCheckingLive(true);
    try {
      const res = await fetch("/api/live", { method: "POST" });
      if (res.ok) setLiveInfo(await res.json());
    } finally {
      setCheckingLive(false);
    }
  }

  useEffect(() => {
    checkLiveNow();
  }, [serverId]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "stream", serverId, name, url })) {
      setName("");
      setUrl("");
    }
  }

  async function sendStreamChat(e: FormEvent) {
    e.preventDefault();
    if (!now || !chatText.trim()) return;
    if (await send({ type: "message", channelId: `stream:${now.id}`, author: user, text: chatText })) {
      setChatText("");
    }
  }

  async function createPoll(e: FormEvent) {
    e.preventDefault();
    if (!now) return;
    if (await send({ type: "poll", streamId: now.id, serverId, question: pollQ, options: pollOpts, author: user })) {
      setPollQ("");
      setPollOpts(["Yes", "No"]);
    }
  }

  async function createPrediction(e: FormEvent) {
    e.preventDefault();
    if (!now) return;
    if (await send({ type: "prediction", streamId: now.id, serverId, question: predQ, optionA: predA, optionB: predB, author: user })) {
      setPredQ("");
      setPredA("");
      setPredB("");
    }
  }

  const streamMessages = now ? state.messages.filter((m) => m.channelId === `stream:${now.id}`) : [];
  const polls = now ? (state.polls ?? []).filter((p) => p.streamId === now.id).slice().reverse() : [];
  const predictions = now ? (state.predictions ?? []).filter((p) => p.streamId === now.id).slice().reverse() : [];
  const myPoints = (state.points ?? {})[user] ?? 1000;

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {list.map((s) => {
            const following = (s.followers ?? []).includes(user);
            return (
              <div key={s.id} className={`flex items-center gap-1 rounded px-2 py-1 ${now?.id === s.id ? "bg-[#171a26] text-white" : "bg-[#2b2b2b] text-[#dbdee1]"}`}>
                <button onClick={() => setPlaying(s.id)} className="flex items-center gap-1.5 text-sm font-medium">
                  {s.isLive && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">LIVE</span>}
                  <span>▶ {s.name}</span>
                </button>
                <button onClick={() => send({ type: "followStream", id: s.id, author: user })}
                  title="Follow for Live Now alerts"
                  className={`ml-1 rounded px-1.5 py-0.5 text-[11px] ${following ? "bg-[#7c5cff] text-white" : "bg-[#0b0d14] text-[#9aa3b8] hover:text-white"}`}>
                  {following ? "★ Following" : "☆ Follow"}
                </button>
                <button onClick={() => send({ type: "setStreamLive", id: s.id })}
                  title="Toggle live status"
                  className="rounded bg-[#0b0d14] px-1.5 py-0.5 text-[11px] text-[#9aa3b8] hover:text-white">
                  {s.isLive ? "Set Offline" : "Set Live"}
                </button>
              </div>
            );
          })}
        </div>
        <button onClick={checkLiveNow} disabled={checkingLive}
          className="rounded bg-[#2b2b2b] px-3 py-1.5 text-xs text-[#c6ff3d] hover:bg-[#0b0d14] disabled:opacity-50">
          {checkingLive ? "Checking..." : "🔄 Check Twitch/YouTube Live"}
        </button>
      </div>

      {liveInfo && (!liveInfo.twitchConfigured || !liveInfo.youtubeConfigured) && (
        <p className="text-[11px] text-[#9aa3b8]">
          API status: {!liveInfo.twitchConfigured && "TWITCH_CLIENT_ID/TWITCH_CLIENT_SECRET not set. "}
          {!liveInfo.youtubeConfigured && "YOUTUBE_API_KEY not set. "}
          You can still use <strong>Set Live</strong> to test Live Now alerts.
        </p>
      )}

      {now ? (
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <iframe key={src} src={src} title={now.name} allowFullScreen className="aspect-video w-full rounded bg-black" />

            <div className="space-y-3 rounded-md bg-[#2b2b2b] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">Watch Party Polls &amp; Predictions</p>
                <span className="rounded bg-[#080a10] px-2.5 py-1 text-xs font-semibold text-[#c6ff3d]">
                  💰 {myPoints} fun pts (no cash value)
                </span>
              </div>

              <form onSubmit={createPoll} className="space-y-2 rounded bg-[#11131c] p-2.5">
                <p className="text-xs font-semibold text-white">Start a poll</p>
                <div className="flex flex-wrap gap-2">
                  <input required className={`${field} flex-1`} value={pollQ} onChange={(e) => setPollQ(e.target.value)} placeholder="Poll question..." />
                  <input required className={`${field} w-28`} value={pollOpts[0]} onChange={(e) => setPollOpts([e.target.value, pollOpts[1]])} placeholder="Option 1" />
                  <input required className={`${field} w-28`} value={pollOpts[1]} onChange={(e) => setPollOpts([pollOpts[0], e.target.value])} placeholder="Option 2" />
                  <button className="rounded bg-[#7c5cff] px-3 py-1.5 text-xs font-semibold text-white">Create poll</button>
                </div>
              </form>

              {polls.map((p) => {
                const total = p.options.reduce((sum, o) => sum + o.votes.length, 0);
                return (
                  <div key={p.id} className="space-y-1.5 rounded bg-[#1d2130] p-2.5">
                    <p className="text-sm font-semibold text-white">{p.question}</p>
                    {p.options.map((opt, idx) => {
                      const pct = total ? Math.round((opt.votes.length / total) * 100) : 0;
                      const voted = opt.votes.includes(user);
                      return (
                        <button key={idx} onClick={() => send({ type: "votePoll", id: p.id, optionIndex: idx, author: user })}
                          className={`relative flex w-full items-center justify-between overflow-hidden rounded px-2.5 py-1.5 text-left text-xs ${voted ? "ring-1 ring-[#7c5cff]" : ""}`}>
                          <span className="absolute inset-y-0 left-0 bg-[#7c5cff]/35" style={{ width: `${pct}%` }} />
                          <span className="relative font-medium text-white">{opt.text}</span>
                          <span className="relative text-[#dbdee1]">{opt.votes.length} ({pct}%)</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              <form onSubmit={createPrediction} className="space-y-2 rounded bg-[#11131c] p-2.5">
                <p className="text-xs font-semibold text-white">Match prediction (fun points, no cash value)</p>
                <div className="flex flex-wrap gap-2">
                  <input required className={`${field} flex-1`} value={predQ} onChange={(e) => setPredQ(e.target.value)} placeholder="e.g. Who wins Map 1?" />
                  <input required className={`${field} w-28`} value={predA} onChange={(e) => setPredA(e.target.value)} placeholder="Team A" />
                  <input required className={`${field} w-28`} value={predB} onChange={(e) => setPredB(e.target.value)} placeholder="Team B" />
                  <button className="rounded bg-[#c77c0e] px-3 py-1.5 text-xs font-semibold text-white">Start prediction</button>
                </div>
              </form>

              {predictions.map((pr) => {
                const potA = pr.bets.filter((b) => b.option === 0).reduce((s, b) => s + b.amount, 0);
                const potB = pr.bets.filter((b) => b.option === 1).reduce((s, b) => s + b.amount, 0);
                return (
                  <div key={pr.id} className="space-y-2 rounded bg-[#1d2130] p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white">{pr.question}</p>
                      {pr.winner !== undefined && (
                        <span className="rounded bg-[#23a55a] px-2 py-0.5 font-semibold text-white">
                          Winner: {pr.options[pr.winner]}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {([0, 1] as const).map((idx) => (
                        <div key={idx} className="space-y-1 rounded bg-[#2b2b2b] p-2">
                          <p className="font-semibold text-white">{pr.options[idx]}</p>
                          <p className="text-[#c6ff3d]">Pool: {idx === 0 ? potA : potB} pts</p>
                          {pr.winner === undefined && (
                            <div className="flex flex-wrap gap-1">
                              <button onClick={() => send({ type: "betPrediction", id: pr.id, option: idx, amount: betAmount, author: user })}
                                className="rounded bg-[#7c5cff] px-2 py-1 text-[11px] text-white">
                                Bet {betAmount} pts
                              </button>
                              {pr.author === user && (
                                <button onClick={() => send({ type: "resolvePrediction", id: pr.id, winner: idx })}
                                  className="rounded bg-[#c77c0e] px-2 py-1 text-[11px] text-white">
                                  Pick winner
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    {pr.winner === undefined && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#9aa3b8]">Bet size:</span>
                        {[25, 50, 100, 250].map((amt) => (
                          <button key={amt} onClick={() => setBetAmount(amt)}
                            className={`rounded px-2 py-0.5 ${betAmount === amt ? "bg-[#c6ff3d] font-semibold text-black" : "bg-[#2b2b2b] text-[#9aa3b8]"}`}>
                            {amt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex h-[460px] flex-col rounded-md bg-[#2b2b2b]">
            <div className="border-b border-black/30 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">
              Watch Party Chat — {now.name}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">
              {streamMessages.length === 0 && <p className="text-xs text-[#9aa3b8]">No watch party messages yet. Say hi!</p>}
              {streamMessages.map((m) => (
                <div key={m.id} className="break-words">
                  <span className="font-semibold text-white">{m.author}: </span>
                  <span className="text-[#dbdee1]">{m.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={sendStreamChat} className="border-t border-black/30 p-2">
              <input className={`${field} w-full`} value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder={`Chat in ${now.name}'s watch party...`} />
            </form>
          </div>
        </div>
      ) : (
        <p className="text-sm text-[#9aa3b8]">No streamers yet. Add your favourite below.</p>
      )}

      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input required className={`${field} flex-1`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Streamer name" />
        <input required className={`${field} flex-1`} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Twitch or YouTube link" />
        <button className="rounded bg-[#7c5cff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Add streamer</button>
      </form>
    </div>
  );
}

export function Clips({ state, serverId, user, send }: Props) {
  const serverGame = state.servers.find((s) => s.id === serverId)?.game ?? "";
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [game, setGame] = useState(serverGame);
  const [weekAgo] = useState(() => Date.now() - 7 * 24 * 60 * 60 * 1000);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "clip", serverId, title, url, game, author: user })) {
      setTitle("");
      setUrl("");
    }
  }

  const clips = (state.clips ?? []).filter((c) => c.serverId === serverId).slice().sort((a, b) => b.votes.length - a.votes.length || b.at - a.at);
  const clipOfTheWeek = clips.find((c) => c.at >= weekAgo);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <form onSubmit={add} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#9aa3b8]">Post a highlight clip</p>
        <div className="flex flex-wrap gap-2">
          <input required className={`${field} min-w-[180px] flex-1`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Clip title, e.g. 1v5 Ace Clutch" />
          <input required className={`${field} min-w-[200px] flex-1`} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="YouTube or Twitch clip URL" />
          <input className={`${field} w-32`} value={game} onChange={(e) => setGame(e.target.value)} placeholder="Game" aria-label="Clip game" />
          <button className="rounded bg-[#7c5cff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Post clip</button>
        </div>
      </form>

      {clipOfTheWeek && (
        <div className="space-y-2 rounded-md bg-[#080a10] p-3 ring-1 ring-[#c6ff3d]">
          <p className="text-xs font-bold uppercase tracking-wide text-[#c6ff3d]">🏆 Clip of the Week</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-white">{clipOfTheWeek.title}</p>
              <p className="text-xs text-[#9aa3b8]">Posted by {clipOfTheWeek.author}{clipOfTheWeek.game ? ` · ${clipOfTheWeek.game}` : ""}</p>
            </div>
            <button onClick={() => send({ type: "voteClip", id: clipOfTheWeek.id, author: user })}
              className={`rounded px-3 py-1.5 text-xs font-semibold ${clipOfTheWeek.votes.includes(user) ? "bg-[#7c5cff] text-white" : "bg-[#2b2b2b] text-white"}`}>
              ▲ {clipOfTheWeek.votes.length} votes
            </button>
          </div>
          {youtubeEmbed(clipOfTheWeek.url) ? (
            <iframe src={youtubeEmbed(clipOfTheWeek.url)!} title={clipOfTheWeek.title} allowFullScreen className="aspect-video w-full max-w-xl rounded bg-black" />
          ) : (
            <a href={clipOfTheWeek.url} target="_blank" rel="noreferrer" className="inline-block text-xs text-[#7be3a6] underline">
              Watch clip ↗
            </a>
          )}
        </div>
      )}

      {clips.length === 0 && <p className="text-sm text-[#9aa3b8]">No clips posted yet. Share a highlight above!</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {clips.map((c) => {
          const embed = youtubeEmbed(c.url);
          const voted = c.votes.includes(user);
          return (
            <div key={c.id} className="space-y-2 rounded-md bg-[#1d2130] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">{c.title}</p>
                  <p className="text-xs text-[#9aa3b8]">by {c.author}{c.game ? ` · ${c.game}` : ""}</p>
                </div>
                <button onClick={() => send({ type: "voteClip", id: c.id, author: user })}
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${voted ? "bg-[#7c5cff] text-white" : "bg-[#2b2b2b] text-[#dbdee1] hover:text-white"}`}>
                  ▲ {c.votes.length}
                </button>
              </div>
              {embed ? (
                <iframe src={embed} title={c.title} allowFullScreen className="aspect-video w-full rounded bg-black" />
              ) : (
                <a href={c.url} target="_blank" rel="noreferrer" className="inline-block text-xs text-[#7be3a6] underline">
                  Open clip ↗
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
