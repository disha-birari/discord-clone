"use client";

import { useEffect, useRef, useState } from "react";
import type { State } from "@/lib/store";

export function xpOf(state: State | null, name: string) {
  if (!state) return 0;
  return state.messages.filter((m) => m.author === name).length * 10
    + state.parties.filter((p) => p.players.includes(name)).length * 50
    + (state.clips ?? []).filter((c) => c.author === name).length * 50;
}
export const levelOf = (xp: number) => 1 + Math.floor(Math.sqrt(xp / 10));

function beep(notes: number[]) {
  try {
    const audio = new AudioContext();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.08;
      o.type = "square"; o.frequency.value = f; g.gain.value = 0.04;
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.07);
    });
    setTimeout(() => audio.close(), 600);
  } catch {}
}

type Props = { state: State; user: string; serverId: string; onJoin: (id: string) => void };

export function Extras({ state, user, serverId, onJoin }: Props) {
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState("");
  const [copied, setCopied] = useState(false);
  const joined = useRef(false);
  const xp = xpOf(state, user);
  const level = levelOf(xp);
  const last = useRef({ level, messages: state.messages.length, done: -1 });

  const today = new Date().toDateString();
  const sent = state.messages.filter((m) => m.author === user && new Date(m.at).toDateString() === today).length;
  const quests = [
    { name: "Send 5 messages today", done: sent >= 5 },
    { name: "Join a party", done: state.parties.some((p) => p.players.includes(user)) },
    { name: "Share a clip", done: (state.clips ?? []).some((c) => c.author === user) },
  ];
  const done = quests.filter((q) => q.done).length;

  useEffect(() => {
    if (joined.current) return;
    joined.current = true;
    const id = new URLSearchParams(window.location.search).get("join");
    if (id && state.servers.some((s) => s.id === id)) onJoin(id);
  }, [state, onJoin]);

  useEffect(() => {
    const click = (e: MouseEvent) => { if (!muted && (e.target as Element).closest("button")) beep([180]); };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [muted]);

  useEffect(() => {
    const before = last.current;
    const latest = state.messages.at(-1);
    let text = "";
    if (level > before.level) text = `Level up! You are level ${level}`;
    else if (before.done >= 0 && done > before.done) text = "Quest complete!";
    if (!muted && text) beep([523, 659, 784]);
    else if (!muted && state.messages.length > before.messages && latest?.author !== user) beep([440, 660]);
    if (text) queueMicrotask(() => setToast(text));
    last.current = { level, done, messages: state.messages.length };
  }, [state, level, done, muted, user]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const floor = (level - 1) ** 2 * 10, next = level ** 2 * 10;

  return (
    <div className="flex flex-wrap items-center gap-2 px-2 py-1 text-sm">
      <span>Lv {level}</span>
      <progress className="xp" aria-label="XP to next level" max={next - floor} value={xp - floor} />
      <details className="relative">
        <summary>Quests {done}/3</summary>
        <ul className="card absolute z-20 w-56 p-3">{quests.map((q) => <li key={q.name}>{q.done ? "✅" : "⬜"} {q.name}</li>)}</ul>
      </details>
      <button className="px-2" onClick={async () => {
        const link = `${window.location.origin}/?join=${serverId}`;
        try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
        catch { window.prompt("Copy this invite link", link); }
      }}>{copied ? "Copied!" : "Invite"}</button>
      <button className="px-2" aria-label={muted ? "Unmute sounds" : "Mute sounds"} onClick={() => setMuted(!muted)}>{muted ? "🔇" : "🔊"}</button>
      {toast && <div role="status" className="card fixed right-3 top-3 z-50 p-4 text-[#ffff55]">🏆 {toast}</div>}
    </div>
  );
}
