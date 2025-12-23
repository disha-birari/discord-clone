"use client";

import { FormEvent, useMemo, useState } from "react";
import type { Rating, State } from "@/lib/store";

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };

const field = "min-w-0 rounded bg-[#1b1b1b] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";
const selectCls = "rounded bg-[#1b1b1b] px-2.5 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

const RANKS = ["Any", "Bronze", "Silver", "Gold", "Platinum", "Diamond+"];
const LANGUAGES = ["English", "Spanish", "Hindi", "Portuguese", "French", "Japanese", "Other"];
const REGIONS = ["NA", "EU", "APAC", "SEA", "SA", "OCE"];
export const POSITIVE_TAGS = ["Good teammate", "Great caller", "Chill vibes", "Clutch player", "Helpful"] as const;

export function getPlayerTagCounts(ratings: Rating[] | undefined, player: string) {
  const counts: Record<string, number> = {};
  for (const r of ratings ?? []) {
    if (r.to !== player) continue;
    for (const t of r.tags) counts[t] = (counts[t] ?? 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function defaultSessionDateTime() {
  const d = new Date();
  const daysUntilSat = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + daysUntilSat);
  d.setHours(21, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatCountdown(startsAt: number) {
  const diff = startsAt - Date.now();
  if (diff <= -3600000) return "Ended";
  if (diff <= 0) return "Happening now";
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `Starts in ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Starts in ${hrs}h ${mins % 60}m`;
  const days = Math.floor(hrs / 24);
  return `Starts in ${days}d ${hrs % 24}h`;
}

export function Parties({ state, serverId, user, send }: Props) {
  const serverGame = state.servers.find((s) => s.id === serverId)?.game ?? "";
  const [title, setTitle] = useState("");
  const [slots, setSlots] = useState(4);
  const [game, setGame] = useState(serverGame);
  const [rank, setRank] = useState("Any");
  const [language, setLanguage] = useState("English");
  const [region, setRegion] = useState("NA");
  const [mic, setMic] = useState(true);

  const [filterGame, setFilterGame] = useState("");
  const [filterRank, setFilterRank] = useState("All");
  const [filterLang, setFilterLang] = useState("All");
  const [filterRegion, setFilterRegion] = useState("All");
  const [filterMic, setFilterMic] = useState<"all" | "mic" | "nomic">("all");

  const [ratingPartyId, setRatingPartyId] = useState("");
  const [selectedTags, setSelectedTags] = useState<Record<string, string[]>>({});
  const [ratedNotice, setRatedNotice] = useState<Record<string, boolean>>({});

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "party", serverId, title, slots, game, rank, language, region, mic, author: user })) {
      setTitle("");
    }
  }

  const parties = state.parties.filter((p) => p.serverId === serverId);
  const filtered = parties.filter((p) => {
    if (filterGame && !(p.game ?? "").toLowerCase().includes(filterGame.toLowerCase()) && !p.title.toLowerCase().includes(filterGame.toLowerCase())) return false;
    if (filterRank !== "All" && (p.rank ?? "Any") !== filterRank) return false;
    if (filterLang !== "All" && (p.language ?? "English") !== filterLang) return false;
    if (filterRegion !== "All" && (p.region ?? "NA") !== filterRegion) return false;
    if (filterMic === "mic" && p.mic === false) return false;
    if (filterMic === "nomic" && p.mic !== false) return false;
    return true;
  });

  const hasFilters = !!(filterGame || filterRank !== "All" || filterLang !== "All" || filterRegion !== "All" || filterMic !== "all");

  function toggleTag(player: string, tag: string) {
    setSelectedTags((prev) => {
      const cur = prev[player] ?? [];
      return { ...prev, [player]: cur.includes(tag) ? cur.filter((t) => t !== tag) : [...cur, tag] };
    });
  }

  async function submitRating(partyId: string, to: string) {
    const tags = selectedTags[to] ?? [];
    if (!tags.length) return;
    if (await send({ type: "rate", from: user, to, partyId, tags })) {
      setRatedNotice((prev) => ({ ...prev, [`${partyId}:${to}`]: true }));
    }
  }

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <form onSubmit={add} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Create a party</p>
        <div className="flex flex-wrap gap-2">
          <input required className={`${field} min-w-[200px] flex-1`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you playing? e.g. Ranked grind" />
          <input className={`${field} w-36`} value={game} onChange={(e) => setGame(e.target.value)} placeholder="Game" aria-label="Game" />
          <input type="number" min={2} max={20} aria-label="Party size" className="w-20 rounded bg-[#1b1b1b] px-2 py-2 text-sm text-white" value={slots} onChange={(e) => setSlots(Number(e.target.value))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Rank" className={selectCls} value={rank} onChange={(e) => setRank(e.target.value)}>
            {RANKS.map((r) => <option key={r} value={r}>Rank: {r}</option>)}
          </select>
          <select aria-label="Language" className={selectCls} value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select aria-label="Region" className={selectCls} value={region} onChange={(e) => setRegion(e.target.value)}>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <button type="button" onClick={() => setMic(!mic)}
            className={`rounded px-3 py-2 text-sm ${mic ? "bg-[#4c8c2b]/30 text-white ring-1 ring-[#4c8c2b]" : "bg-[#1b1b1b] text-[#c9c2b5]"}`}>
            {mic ? "🎙️ Mic required" : "🔇 No mic"}
          </button>
          <button className="ml-auto rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Start party</button>
        </div>
      </form>

      <div className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Smart party finder</p>
          {hasFilters && (
            <button type="button" className="text-xs text-[#ffe14d] hover:underline"
              onClick={() => { setFilterGame(""); setFilterRank("All"); setFilterLang("All"); setFilterRegion("All"); setFilterMic("all"); }}>
              Reset filters
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input className={`${field} min-w-[140px] flex-1`} value={filterGame} onChange={(e) => setFilterGame(e.target.value)} placeholder="Filter by game or title..." aria-label="Filter by game" />
          <select aria-label="Filter by rank" className={selectCls} value={filterRank} onChange={(e) => setFilterRank(e.target.value)}>
            <option value="All">All ranks</option>
            {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select aria-label="Filter by language" className={selectCls} value={filterLang} onChange={(e) => setFilterLang(e.target.value)}>
            <option value="All">All languages</option>
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select aria-label="Filter by region" className={selectCls} value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)}>
            <option value="All">All regions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select aria-label="Filter by mic" className={selectCls} value={filterMic} onChange={(e) => setFilterMic(e.target.value as "all" | "mic" | "nomic")}>
            <option value="all">Mic: Any</option>
            <option value="mic">Mic required</option>
            <option value="nomic">No mic</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 && <p className="text-sm text-[#c9c2b5]">No parties match these filters yet.</p>}

      {filtered.map((p) => {
        const inParty = p.players.includes(user);
        const teammates = p.players.filter((n) => n !== user);
        const showRate = ratingPartyId === p.id;
        return (
          <div key={p.id} className="space-y-2 rounded-md bg-[#4a4a4a] p-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-white">{p.title}</p>
                  {p.ended && <span className="rounded bg-[#2b2b2b] px-2 py-0.5 text-xs text-[#ffe14d]">Match ended</span>}
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {p.game && <span className="rounded bg-[#3a2a1c] px-2 py-0.5 text-[#ffe14d]">{p.game}</span>}
                  <span className="rounded bg-[#2b2b2b] px-2 py-0.5">{p.rank ?? "Any"}</span>
                  <span className="rounded bg-[#2b2b2b] px-2 py-0.5">{p.language ?? "English"}</span>
                  <span className="rounded bg-[#2b2b2b] px-2 py-0.5">{p.region ?? "NA"}</span>
                  <span className="rounded bg-[#2b2b2b] px-2 py-0.5">{p.mic === false ? "🔇 No mic" : "🎙️ Mic"}</span>
                </div>
                <p className="text-xs text-[#dbdee1]">
                  {p.players.length}/{p.slots} players:{" "}
                  {p.players.map((player, idx) => {
                    const top = getPlayerTagCounts(state.ratings, player)[0];
                    return (
                      <span key={player}>
                        {idx > 0 && ", "}
                        <span className="font-medium text-white">{player}</span>
                        {top && <span className="ml-1 rounded bg-[#23a55a]/20 px-1.5 py-0.5 text-[11px] text-[#7be3a6]">★ {top[0]} ({top[1]})</span>}
                      </span>
                    );
                  })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {inParty && !p.ended && teammates.length > 0 && (
                  <button className="rounded bg-[#2b2b2b] px-3 py-1.5 text-sm text-[#ffe14d] hover:bg-[#1b1b1b]"
                    onClick={() => send({ type: "endParty", id: p.id, author: user })}>
                    End match
                  </button>
                )}
                {inParty && teammates.length > 0 && (
                  <button className="rounded bg-[#2b2b2b] px-3 py-1.5 text-sm text-white hover:bg-[#1b1b1b]"
                    onClick={() => setRatingPartyId(showRate ? "" : p.id)}>
                    {showRate ? "Close ratings" : "Rate teammates"}
                  </button>
                )}
                <button
                  className={`rounded px-3 py-1.5 text-sm font-medium ${inParty ? "bg-[#2b2b2b] text-white" : "bg-[#4c8c2b] text-white disabled:opacity-50"}`}
                  disabled={!inParty && (p.players.length >= p.slots || !!p.ended)}
                  onClick={() => send({ type: "join", id: p.id, author: user })}>
                  {inParty ? "Leave" : p.ended ? "Ended" : p.players.length >= p.slots ? "Full" : "Join"}
                </button>
              </div>
            </div>

            {showRate && teammates.length > 0 && (
              <div className="space-y-2 border-t border-black/20 pt-2">
                <p className="text-xs font-semibold text-[#c9c2b5]">Give positive tags after your match:</p>
                {teammates.map((tm) => {
                  const chosen = selectedTags[tm] ?? [];
                  const done = ratedNotice[`${p.id}:${tm}`];
                  return (
                    <div key={tm} className="flex flex-wrap items-center gap-2 rounded bg-[#3b3b3b] p-2">
                      <span className="min-w-[80px] text-sm font-semibold text-white">{tm}</span>
                      <div className="flex flex-1 flex-wrap gap-1.5">
                        {POSITIVE_TAGS.map((tag) => (
                          <button key={tag} type="button" onClick={() => toggleTag(tm, tag)}
                            className={`rounded px-2 py-1 text-xs ${chosen.includes(tag) ? "bg-[#4c8c2b] text-white" : "bg-[#1b1b1b] text-[#c9c2b5] hover:text-white"}`}>
                            {tag}
                          </button>
                        ))}
                      </div>
                      <button type="button" disabled={!chosen.length} onClick={() => submitRating(p.id, tm)}
                        className="rounded bg-[#23a55a] px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40">
                        {done ? "Updated ✓" : "Send rating"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Sessions({ state, serverId, user, send }: Props) {
  const serverGame = state.servers.find((s) => s.id === serverId)?.game ?? "";
  const [title, setTitle] = useState("");
  const [game, setGame] = useState(serverGame);
  const [dateTime, setDateTime] = useState(defaultSessionDateTime);

  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "Local time", []);
  const formatter = useMemo(() => new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }), []);

  async function add(e: FormEvent) {
    e.preventDefault();
    const startsAt = new Date(dateTime).getTime();
    if (!Number.isFinite(startsAt)) return;
    if (await send({ type: "session", serverId, title, game, startsAt, author: user })) {
      setTitle("");
    }
  }

  const sessions = (state.sessions ?? [])
    .filter((s) => s.serverId === serverId)
    .sort((a, b) => a.startsAt - b.startsAt);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c9c2b5]">
        <span>Schedule play sessions with RSVPs and reminders.</span>
        <span className="rounded bg-[#2b2b2b] px-2 py-1 text-white">Your time zone: {timeZone}</span>
      </div>

      <form onSubmit={add} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Schedule a session</p>
        <div className="flex flex-wrap gap-2">
          <input required className={`${field} min-w-[200px] flex-1`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Raid on Saturday, 9 pm" />
          <input className={`${field} w-36`} value={game} onChange={(e) => setGame(e.target.value)} placeholder="Game" aria-label="Session game" />
          <input required type="datetime-local" aria-label="Session date and time" className={field} value={dateTime} onChange={(e) => setDateTime(e.target.value)} />
          <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Schedule</button>
        </div>
      </form>

      {sessions.length === 0 && <p className="text-sm text-[#c9c2b5]">No scheduled sessions yet. Plan one above!</p>}

      {sessions.map((s) => {
        const isGoing = s.rsvps.going.includes(user);
        const isMaybe = s.rsvps.maybe.includes(user);
        const isDeclined = s.rsvps.declined.includes(user);
        const hasReminder = s.reminders.includes(user);
        return (
          <div key={s.id} className="space-y-2 rounded-md bg-[#4a4a4a] p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-white">{s.title}</p>
                  {s.game && <span className="rounded bg-[#3a2a1c] px-2 py-0.5 text-xs text-[#ffe14d]">{s.game}</span>}
                  <span className="rounded bg-[#2b2b2b] px-2 py-0.5 text-xs text-[#7be3a6]">{formatCountdown(s.startsAt)}</span>
                </div>
                <p className="text-sm text-[#ffe14d]">{formatter.format(new Date(s.startsAt))}</p>
                <p className="text-xs text-[#c9c2b5]">Hosted by {s.author}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => send({ type: "reminder", id: s.id, author: user })}
                  className={`rounded px-3 py-1.5 text-xs font-medium ${hasReminder ? "bg-[#4c8c2b] text-white" : "bg-[#2b2b2b] text-[#c9c2b5] hover:text-white"}`}>
                  {hasReminder ? "🔔 Reminder on" : "🔕 Remind me"}
                </button>
                {s.author === user && (
                  <button
                    onClick={() => send({ type: "deleteSession", id: s.id, author: user })}
                    className="rounded bg-[#2b2b2b] px-2.5 py-1.5 text-xs text-red-400 hover:bg-[#1b1b1b]">
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button onClick={() => send({ type: "rsvp", id: s.id, author: user, status: "going" })}
                className={`rounded px-3 py-1 text-xs font-medium ${isGoing ? "bg-[#23a55a] text-white" : "bg-[#2b2b2b] text-[#dbdee1] hover:bg-[#1b1b1b]"}`}>
                ✓ Going ({s.rsvps.going.length})
              </button>
              <button onClick={() => send({ type: "rsvp", id: s.id, author: user, status: "maybe" })}
                className={`rounded px-3 py-1 text-xs font-medium ${isMaybe ? "bg-[#c77c0e] text-white" : "bg-[#2b2b2b] text-[#dbdee1] hover:bg-[#1b1b1b]"}`}>
                ? Maybe ({s.rsvps.maybe.length})
              </button>
              <button onClick={() => send({ type: "rsvp", id: s.id, author: user, status: "declined" })}
                className={`rounded px-3 py-1 text-xs font-medium ${isDeclined ? "bg-[#d83c7d] text-white" : "bg-[#2b2b2b] text-[#dbdee1] hover:bg-[#1b1b1b]"}`}>
                ✕ Can&apos;t go ({s.rsvps.declined.length})
              </button>
            </div>

            {s.rsvps.going.length > 0 && (
              <p className="text-xs text-[#dbdee1]">Going: {s.rsvps.going.join(", ")}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
