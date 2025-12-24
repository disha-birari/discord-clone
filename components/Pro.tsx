"use client";

import { useState } from "react";
import type { State } from "@/lib/store";

type Props = { state: State; serverId: string; channelId: string; user: string; send: (b: object) => Promise<unknown> };

export function Pro({ state, serverId, channelId, user, send }: Props) {
  const [teams, setTeams] = useState("");
  const [summary, setSummary] = useState("");
  const [weekAgo] = useState(() => Date.now() - 604800000);
  const server = state.servers.find((s) => s.id === serverId);
  const isStaff = server?.owner === user || !!server?.mods?.includes(user);
  const channels = new Set(state.channels.filter((c) => c.serverId === serverId).map((c) => c.id));
  const messages = state.messages.filter((m) => channels.has(m.channelId));
  const week = messages.filter((m) => m.at > weekAgo);

  return (
    <details className="px-2 text-sm">
      <summary>Arena and insights</summary>
      <div className="card max-h-72 space-y-3 overflow-y-auto p-3">
        <button className="px-2" onClick={async () => {
          setSummary("Thinking...");
          const res = await fetch("/api/summary", { method: "POST", body: JSON.stringify({ channelId }) });
          setSummary((await res.json()).text);
        }}>Summarise this channel (AI)</button>
        <p className="whitespace-pre-wrap">{summary}</p>
        <p>📊 {messages.length} messages, {week.length} this week, {new Set(week.map((m) => m.author)).size} active players</p>
        {isStaff && (
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await send({ type: "tournament", serverId, teams })) setTeams(""); }}>
            <input className="min-w-0 flex-1 p-1" required value={teams} onChange={(e) => setTeams(e.target.value)} placeholder="Teams, separated by commas" aria-label="Teams" />
            <button className="px-2">Start tournament</button>
          </form>
        )}
        {(state.tournaments ?? []).filter((t) => t.serverId === serverId).map((t) => (
          <div key={t.id} className="flex gap-4 overflow-x-auto">
            {(t.rounds ?? []).map((round, r) => (
              <div key={r} className="flex flex-col justify-around gap-2">
                {round.map((team, i) => (
                  <button key={i} className="px-2" disabled={!isStaff || !team || !round[i ^ 1] || !t.rounds?.[r + 1] || !!t.rounds?.[r + 1]?.[i >> 1]}
                    onClick={() => send({ type: "win", serverId, id: t.id, round: r, slot: i })}>{team || "—"}</button>
                ))}
              </div>
            ))}
          </div>
        ))}
        {isStaff && (
          <div>
            <p>Audit log</p>
            {(state.audit ?? []).filter((a) => a.serverId === serverId).slice(-20).reverse().map((a, i) => <p key={i}>{new Date(a.at).toLocaleString()}: {a.by} used {a.action} {a.target}</p>)}
          </div>
        )}
      </div>
    </details>
  );
}
