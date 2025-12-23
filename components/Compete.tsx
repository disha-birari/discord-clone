"use client";

import { FormEvent, useState } from "react";
import type { State, Tournament } from "@/lib/store";

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };

const field = "min-w-0 rounded bg-[#1b1b1b] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";
const selectCls = "rounded bg-[#1b1b1b] px-2.5 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

export type QuestStatus = {
  id: string;
  badge: string;
  title: string;
  progress: number;
  target: number;
  done: boolean;
};

export function getPlayerQuests(state: State | null | undefined, player: string): QuestStatus[] {
  if (!state || !player) return [];
  const hosted = (state.parties ?? []).filter((p) => (p.host ?? p.players[0]) === player).length;
  const messages = (state.messages ?? []).filter((m) => m.author === player).length;
  const ratings = (state.ratings ?? []).filter((r) => r.from === player).length;
  const sessions = (state.sessions ?? []).filter((s) => s.author === player).length;
  const tourneyWins = (state.tournaments ?? []).filter((t) =>
    t.champion && t.teams.some((tm) => tm.name === t.champion && tm.members.includes(player))
  ).length;

  const list = [
    { id: "host5", badge: "🎖️ Party Host", title: "Host 5 parties", progress: hosted, target: 5 },
    { id: "msg25", badge: "💬 Chatterbox", title: "Send 25 messages", progress: messages, target: 25 },
    { id: "rate3", badge: "⭐ Squad Goals", title: "Rate 3 teammates", progress: ratings, target: 3 },
    { id: "sess2", badge: "📅 Event Planner", title: "Schedule 2 sessions", progress: sessions, target: 2 },
    { id: "win1", badge: "🏆 Champion", title: "Win 1 tournament", progress: tourneyWins, target: 1 },
  ];
  return list.map((q) => ({ ...q, done: q.progress >= q.target }));
}

export function getPlayerBadges(state: State | null | undefined, player: string): string[] {
  return getPlayerQuests(state, player).filter((q) => q.done).map((q) => q.badge);
}

function getTournamentResults(t: Tournament) {
  const stats = new Map<string, { wins: number; losses: number; maxRound: number; members: string[] }>();
  for (const tm of t.teams) {
    stats.set(tm.name, { wins: 0, losses: 0, maxRound: 0, members: tm.members });
  }
  for (const m of t.matches) {
    if (m.teamA && stats.has(m.teamA)) {
      const s = stats.get(m.teamA)!;
      s.maxRound = Math.max(s.maxRound, m.round);
    }
    if (m.teamB && stats.has(m.teamB)) {
      const s = stats.get(m.teamB)!;
      s.maxRound = Math.max(s.maxRound, m.round);
    }
    if (m.winner && m.teamA && m.teamB) {
      const loser = m.winner === m.teamA ? m.teamB : m.teamA;
      if (stats.has(m.winner)) stats.get(m.winner)!.wins += 1;
      if (stats.has(loser)) stats.get(loser)!.losses += 1;
    }
  }
  return [...stats.entries()]
    .map(([name, s]) => ({
      name,
      ...s,
      isChampion: t.champion === name,
    }))
    .sort((a, b) => {
      if (a.isChampion !== b.isChampion) return a.isChampion ? -1 : 1;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.maxRound - a.maxRound;
    });
}

function roundLabel(round: number, totalRounds: number) {
  if (round === totalRounds) return "Final";
  if (round === totalRounds - 1) return "Semifinals";
  return `Round ${round}`;
}

export function Compete({ state, serverId, user, send }: Props) {
  const [subTab, setSubTab] = useState<"tournaments" | "leaderboard" | "quests">("tournaments");
  const serverGame = state.servers.find((s) => s.id === serverId)?.game ?? "";

  // Tournament creation state
  const [tName, setTName] = useState("");
  const [tGame, setTGame] = useState(serverGame);
  const [maxTeams, setMaxTeams] = useState(4);
  const [teamInputs, setTeamInputs] = useState<Record<string, string>>({});

  // Leaderboard mode
  const [boardMode, setBoardMode] = useState<"wins" | "activity" | "challenges">("wins");
  const [weekAgo] = useState(() => Date.now() - 7 * 24 * 60 * 60 * 1000);

  async function createTournament(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "tournament", serverId, name: tName, game: tGame, maxTeams, author: user })) {
      setTName("");
    }
  }

  const tournaments = (state.tournaments ?? []).filter((t) => t.serverId === serverId).slice().reverse();

  // All known community players
  const allPlayers = [...new Set([
    user,
    ...state.messages.map((m) => m.author),
    ...state.parties.flatMap((p) => p.players),
    ...(state.sessions ?? []).map((s) => s.author),
    ...(state.tournaments ?? []).flatMap((t) => t.teams.flatMap((tm) => tm.members)),
  ])].filter(Boolean);

  const leaderboard = allPlayers.map((player) => {
    let score = 0;
    if (boardMode === "wins") {
      for (const t of state.tournaments ?? []) {
        for (const m of t.matches) {
          if (m.winner && (m.at ?? t.createdAt) >= weekAgo) {
            const winTeam = t.teams.find((tm) => tm.name === m.winner);
            if (winTeam?.members.includes(player)) score += 1;
          }
        }
      }
    } else if (boardMode === "activity") {
      const msgs = state.messages.filter((m) => m.author === player && m.at >= weekAgo).length;
      const partyCount = state.parties.filter((p) => p.players.includes(player)).length;
      const rsvpCount = (state.sessions ?? []).filter((s) => s.rsvps.going.includes(player) && s.startsAt >= weekAgo).length;
      score = msgs + partyCount * 3 + rsvpCount * 2;
    } else {
      const questsDone = getPlayerQuests(state, player).filter((q) => q.done).length;
      const ratingsGiven = (state.ratings ?? []).filter((r) => r.from === player && r.at >= weekAgo).length;
      score = questsDone * 10 + ratingsGiven * 2;
    }
    return { player, score, badges: getPlayerBadges(state, player) };
  }).sort((a, b) => b.score - a.score || a.player.localeCompare(b.player));

  const myQuests = getPlayerQuests(state, user);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex flex-wrap gap-2 border-b border-black/20 pb-2">
        {([
          ["tournaments", "🏆 Tournaments"],
          ["leaderboard", "📊 Weekly Leaderboard"],
          ["quests", "🎖️ Quests & Badges"],
        ] as const).map(([id, label]) => (
          <button key={id} onClick={() => setSubTab(id)}
            className={`rounded px-3 py-1.5 text-sm font-medium ${subTab === id ? "bg-[#4c8c2b] text-white" : "bg-[#2b2b2b] text-[#c9c2b5] hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {subTab === "tournaments" && (
        <div className="space-y-4">
          <form onSubmit={createTournament} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Create a tournament</p>
            <div className="flex flex-wrap gap-2">
              <input required className={`${field} min-w-[180px] flex-1`} value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Tournament name, e.g. Weekend Cup" />
              <input className={`${field} w-32`} value={tGame} onChange={(e) => setTGame(e.target.value)} placeholder="Game" aria-label="Tournament game" />
              <select aria-label="Max teams" className={selectCls} value={maxTeams} onChange={(e) => setMaxTeams(Number(e.target.value))}>
                <option value={4}>4 Teams</option>
                <option value={8}>8 Teams</option>
              </select>
              <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Create</button>
            </div>
          </form>

          {tournaments.length === 0 && <p className="text-sm text-[#c9c2b5]">No tournaments yet. Create one above!</p>}

          {tournaments.map((t) => {
            const myTeam = t.teams.find((tm) => tm.members.includes(user));
            const totalRounds = t.matches.length ? Math.max(...t.matches.map((m) => m.round)) : 0;
            const results = getTournamentResults(t);
            return (
              <div key={t.id} className="space-y-3 rounded-md bg-[#4a4a4a] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-white">{t.name}</h3>
                      {t.game && <span className="rounded bg-[#3a2a1c] px-2 py-0.5 text-xs text-[#ffe14d]">{t.game}</span>}
                      <span className="rounded bg-[#2b2b2b] px-2 py-0.5 text-xs capitalize text-[#7be3a6]">
                        {t.status === "signup" ? `Sign-ups (${t.teams.length}/${t.maxTeams})` : t.status}
                      </span>
                    </div>
                    {t.champion && <p className="text-sm font-semibold text-[#ffe14d]">🏆 Champion: {t.champion}</p>}
                  </div>
                  {t.status === "signup" && t.teams.length >= 2 && (
                    <button onClick={() => send({ type: "startTournament", id: t.id })}
                      className="rounded bg-[#23a55a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e8e4c]">
                      Generate bracket
                    </button>
                  )}
                </div>

                {t.status === "signup" && (
                  <div className="space-y-2 rounded bg-[#3b3b3b] p-2.5">
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const teamName = (teamInputs[t.id] ?? "").trim();
                      if (!teamName) return;
                      send({ type: "joinTournament", id: t.id, teamName, author: user });
                      setTeamInputs((p) => ({ ...p, [t.id]: "" }));
                    }} className="flex flex-wrap gap-2">
                      <input className={`${field} flex-1`} value={teamInputs[t.id] ?? ""} onChange={(e) => setTeamInputs((p) => ({ ...p, [t.id]: e.target.value }))}
                        placeholder="Register a new team name..." />
                      <button className="rounded bg-[#4c8c2b] px-3 py-1.5 text-xs font-semibold text-white">Sign up team</button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      {t.teams.map((tm) => {
                        const inTeam = myTeam?.name === tm.name;
                        return (
                          <div key={tm.name} className="flex items-center gap-2 rounded bg-[#2b2b2b] px-2.5 py-1.5 text-xs">
                            <span className="font-semibold text-white">{tm.name}</span>
                            <span className="text-[#c9c2b5]">({tm.members.join(", ")})</span>
                            <button onClick={() => send({ type: "joinTournament", id: t.id, teamName: tm.name, author: user })}
                              className={`rounded px-2 py-0.5 ${inTeam ? "bg-[#d83c7d] text-white" : "bg-[#4c8c2b] text-white"}`}>
                              {inTeam ? "Leave" : "Join"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {t.matches.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Bracket</p>
                    <div className="grid gap-3 md:grid-cols-3">
                      {Array.from({ length: totalRounds }, (_, idx) => idx + 1).map((round) => (
                        <div key={round} className="space-y-2">
                          <p className="text-xs font-semibold text-[#ffe14d]">{roundLabel(round, totalRounds)}</p>
                          {t.matches.filter((m) => m.round === round).map((m) => (
                            <div key={m.id} className="space-y-1 rounded bg-[#2b2b2b] p-2 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className={m.winner === m.teamA ? "font-bold text-[#7be3a6]" : "text-white"}>{m.teamA ?? "TBD / BYE"}</span>
                                {!m.winner && m.teamA && m.teamB && (
                                  <button onClick={() => send({ type: "reportMatch", id: t.id, matchId: m.id, winner: m.teamA })}
                                    className="rounded bg-[#4c8c2b] px-1.5 py-0.5 text-[11px] text-white">Win</button>
                                )}
                              </div>
                              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-1">
                                <span className={m.winner === m.teamB ? "font-bold text-[#7be3a6]" : "text-white"}>{m.teamB ?? "TBD / BYE"}</span>
                                {!m.winner && m.teamA && m.teamB && (
                                  <button onClick={() => send({ type: "reportMatch", id: t.id, matchId: m.id, winner: m.teamB })}
                                    className="rounded bg-[#4c8c2b] px-1.5 py-0.5 text-[11px] text-white">Win</button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {t.teams.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Results table</p>
                    <div className="overflow-x-auto rounded bg-[#2b2b2b]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-white/10 text-[#c9c2b5]">
                          <tr>
                            <th className="px-2.5 py-1.5">#</th>
                            <th className="px-2.5 py-1.5">Team</th>
                            <th className="px-2.5 py-1.5">W</th>
                            <th className="px-2.5 py-1.5">L</th>
                            <th className="px-2.5 py-1.5">Roster</th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.map((r, i) => (
                            <tr key={r.name} className="border-b border-white/5 last:border-none">
                              <td className="px-2.5 py-1.5 font-semibold text-[#ffe14d]">{r.isChampion ? "🏆 1" : i + 1}</td>
                              <td className="px-2.5 py-1.5 font-semibold text-white">{r.name}</td>
                              <td className="px-2.5 py-1.5 text-[#7be3a6]">{r.wins}</td>
                              <td className="px-2.5 py-1.5 text-red-300">{r.losses}</td>
                              <td className="px-2.5 py-1.5 text-[#c9c2b5]">{r.members.join(", ")}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {subTab === "leaderboard" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#c9c2b5]">Weekly rankings (last 7 days)</p>
            <div className="flex gap-1.5">
              {([
                ["wins", "Wins"],
                ["activity", "Activity"],
                ["challenges", "Challenges"],
              ] as const).map(([mode, label]) => (
                <button key={mode} onClick={() => setBoardMode(mode)}
                  className={`rounded px-3 py-1 text-xs font-medium ${boardMode === mode ? "bg-[#ffe14d] text-black" : "bg-[#2b2b2b] text-[#c9c2b5] hover:text-white"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-md bg-[#2b2b2b]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-[#c9c2b5]">
                <tr>
                  <th className="px-3 py-2">Rank</th>
                  <th className="px-3 py-2">Player</th>
                  <th className="px-3 py-2">Badges</th>
                  <th className="px-3 py-2 text-right">{boardMode === "wins" ? "Wins" : boardMode === "activity" ? "Activity pts" : "Challenge pts"}</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row, idx) => (
                  <tr key={row.player} className={`border-b border-white/5 last:border-none ${row.player === user ? "bg-[#4c8c2b]/15" : ""}`}>
                    <td className="px-3 py-2 font-semibold text-[#ffe14d]">
                      {idx === 0 ? "🥇 1" : idx === 1 ? "🥈 2" : idx === 2 ? "🥉 3" : idx + 1}
                    </td>
                    <td className="px-3 py-2 font-semibold text-white">{row.player}</td>
                    <td className="px-3 py-2 text-xs text-[#c9c2b5]">
                      {row.badges.length ? row.badges.join(" · ") : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-[#7be3a6]">{row.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "quests" && (
        <div className="space-y-4">
          <div className="rounded-md bg-[#2b2b2b] p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Your earned profile badges</p>
            {myQuests.some((q) => q.done) ? (
              <div className="flex flex-wrap gap-2">
                {myQuests.filter((q) => q.done).map((q) => (
                  <span key={q.id} className="rounded-full bg-[#4c8c2b]/30 px-3 py-1 text-xs font-semibold text-white ring-1 ring-[#4c8c2b]">
                    {q.badge}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#c9c2b5]">Complete quests below to unlock badges on your profile.</p>
            )}
          </div>

          <div className="space-y-2">
            {myQuests.map((q) => {
              const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
              return (
                <div key={q.id} className="space-y-1.5 rounded-md bg-[#4a4a4a] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white">{q.title}</p>
                      <p className="text-xs text-[#ffe14d]">Reward: {q.badge}</p>
                    </div>
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${q.done ? "bg-[#23a55a] text-white" : "bg-[#2b2b2b] text-[#c9c2b5]"}`}>
                      {q.done ? "Completed ✓" : `${Math.min(q.progress, q.target)} / ${q.target}`}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#2b2b2b]">
                    <div className="h-full bg-[#23a55a] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
