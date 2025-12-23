"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { getPlayerBadges } from "@/components/Compete";
import { getPlayerTagCounts } from "@/components/Gamer";
import type { State } from "@/lib/store";

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };

const field = "min-w-0 rounded bg-[#1b1b1b] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";
const selectCls = "rounded bg-[#1b1b1b] px-2.5 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-400";

type McStatus = { online: boolean; playersOnline: number; playersMax: number; version?: string; motd?: string; error?: string };

export function GameTools({ state, serverId, user, send }: Props) {
  const [subTab, setSubTab] = useState<"profiles" | "server" | "guides">("profiles");

  // Profile editor state
  const myProfile = (state.profiles ?? {})[user] ?? {};
  const [games, setGames] = useState(myProfile.games ?? "");
  const [ranks, setRanks] = useState(myProfile.ranks ?? "");
  const [setup, setSetup] = useState(myProfile.setup ?? "");
  const [steamUrl, setSteamUrl] = useState(myProfile.steamUrl ?? "");
  const [savedNotice, setSavedNotice] = useState(false);

  // Minecraft server status state
  const srv = state.servers.find((s) => s.id === serverId);
  const [mcHost, setMcHost] = useState(srv?.mcServer ?? "");
  const [mcStatus, setMcStatus] = useState<McStatus | null>(null);
  const [mcLoading, setMcLoading] = useState(false);

  // Guides state
  const [guideCat, setGuideCat] = useState<"Build" | "Map" | "Strategy">("Build");
  const [guideTitle, setGuideTitle] = useState("");
  const [guideContent, setGuideContent] = useState("");
  const [guidePinned, setGuidePinned] = useState(true);
  const [filterCat, setFilterCat] = useState<"All" | "Build" | "Map" | "Strategy">("All");

  const fetchMc = useCallback(async (host: string) => {
    if (!host.trim()) {
      setMcStatus(null);
      return;
    }
    setMcLoading(true);
    try {
      const res = await fetch(`/api/mc-status?host=${encodeURIComponent(host.trim())}`, { cache: "no-store" });
      if (res.ok) setMcStatus(await res.json());
    } finally {
      setMcLoading(false);
    }
  }, []);

  useEffect(() => {
    if (srv?.mcServer) fetchMc(srv.mcServer);
  }, [srv?.mcServer, fetchMc]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "profile", author: user, games, ranks, setup, steamUrl })) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    }
  }

  async function saveMcServer(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "setMcServer", serverId, mcServer: mcHost })) {
      fetchMc(mcHost);
    }
  }

  async function addGuide(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: "guide", serverId, category: guideCat, title: guideTitle, content: guideContent, pinned: guidePinned, author: user })) {
      setGuideTitle("");
      setGuideContent("");
    }
  }

  const allPlayers = [...new Set([
    user,
    ...Object.keys(state.profiles ?? {}),
    ...state.messages.map((m) => m.author),
    ...state.parties.flatMap((p) => p.players),
  ])].filter(Boolean);

  const guides = (state.guides ?? [])
    .filter((g) => g.serverId === serverId && (filterCat === "All" || g.category === filterCat))
    .slice()
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.at - a.at);

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex flex-wrap gap-2 border-b border-black/20 pb-2">
        {([
          ["profiles", "🎮 Gamer Profiles"],
          ["server", "⛏️ Server Status"],
          ["guides", "📌 Shared Guides"],
        ] as const).map(([id, label]) => (
          <button key={id} onClick={() => setSubTab(id)}
            className={`rounded px-3 py-1.5 text-sm font-medium ${subTab === id ? "bg-[#4c8c2b] text-white" : "bg-[#2b2b2b] text-[#c9c2b5] hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {subTab === "profiles" && (
        <div className="space-y-4">
          <form onSubmit={saveProfile} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Your Gamer Profile ({user})</p>
              {savedNotice && <span className="text-xs font-semibold text-[#7be3a6]">Saved ✓</span>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input className={field} value={games} onChange={(e) => setGames(e.target.value)} placeholder="Favourite games (e.g. Valorant, Minecraft)" />
              <input className={field} value={ranks} onChange={(e) => setRanks(e.target.value)} placeholder="Ranks (e.g. Diamond II, Gold)" />
              <input className={field} value={setup} onChange={(e) => setSetup(e.target.value)} placeholder="Setup (e.g. RTX 4070, 144Hz, G Pro)" />
              <input className={field} value={steamUrl} onChange={(e) => setSteamUrl(e.target.value)} placeholder="Steam ID or profile URL" />
            </div>
            <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Save profile</button>
          </form>

          <div className="grid gap-3 md:grid-cols-2">
            {allPlayers.map((player) => {
              const prof = (state.profiles ?? {})[player];
              const badges = getPlayerBadges(state, player);
              const tags = getPlayerTagCounts(state.ratings, player).slice(0, 3);
              return (
                <div key={player} className="space-y-1.5 rounded-md bg-[#4a4a4a] p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-white">{player}</p>
                    {prof?.steamUrl && (
                      <a href={prof.steamUrl} target="_blank" rel="noreferrer"
                        className="rounded bg-[#1b2838] px-2 py-0.5 text-xs font-medium text-[#66c0f4] hover:underline">
                        Steam Profile ↗
                      </a>
                    )}
                  </div>
                  {badges.length > 0 && <p className="text-xs text-[#ffe14d]">{badges.join(" · ")}</p>}
                  {tags.length > 0 && (
                    <p className="text-xs text-[#7be3a6]">
                      {tags.map(([t, c]) => `★ ${t} (${c})`).join(" · ")}
                    </p>
                  )}
                  <div className="space-y-0.5 text-xs text-[#dbdee1]">
                    <p><span className="text-[#c9c2b5]">Games:</span> {prof?.games || "Not set"}</p>
                    <p><span className="text-[#c9c2b5]">Ranks:</span> {prof?.ranks || "Not set"}</p>
                    <p><span className="text-[#c9c2b5]">Setup:</span> {prof?.setup || "Not set"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "server" && (
        <div className="space-y-4">
          <form onSubmit={saveMcServer} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Community Minecraft Server</p>
            <div className="flex flex-wrap gap-2">
              <input className={`${field} flex-1`} value={mcHost} onChange={(e) => setMcHost(e.target.value)} placeholder="Server address, e.g. play.hypixel.net or mc.example.com:25565" />
              <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Save &amp; Check</button>
              {srv?.mcServer && (
                <button type="button" onClick={() => fetchMc(srv.mcServer!)} disabled={mcLoading}
                  className="rounded bg-[#3b3b3b] px-3 py-2 text-sm text-[#ffe14d] hover:bg-[#1b1b1b] disabled:opacity-50">
                  {mcLoading ? "Checking..." : "Refresh"}
                </button>
              )}
            </div>
          </form>

          {srv?.mcServer ? (
            <div className="space-y-2 rounded-md bg-[#4a4a4a] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-white">{srv.mcServer}</p>
                  {mcStatus?.motd && <p className="text-xs text-[#c9c2b5]">{mcStatus.motd}</p>}
                </div>
                {mcStatus && (
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${mcStatus.online ? "bg-[#23a55a] text-white" : "bg-red-600 text-white"}`}>
                    {mcStatus.online ? "🟢 ONLINE" : "🔴 OFFLINE"}
                  </span>
                )}
              </div>
              {mcStatus && mcStatus.online && (
                <div className="flex flex-wrap gap-4 text-sm text-[#dbdee1]">
                  <span>Players online: <strong className="text-[#7be3a6]">{mcStatus.playersOnline} / {mcStatus.playersMax}</strong></span>
                  {mcStatus.version && <span>Version: <strong className="text-white">{mcStatus.version}</strong></span>}
                </div>
              )}
              {mcStatus?.error && <p className="text-xs text-red-300">{mcStatus.error}</p>}
            </div>
          ) : (
            <p className="text-sm text-[#c9c2b5]">No Minecraft server linked to this community yet. Enter an address above to track live status and player count.</p>
          )}
        </div>
      )}

      {subTab === "guides" && (
        <div className="space-y-4">
          <form onSubmit={addGuide} className="space-y-2 rounded-md bg-[#2b2b2b] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c9c2b5]">Share a build, map, or strategy</p>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Guide category" className={selectCls} value={guideCat} onChange={(e) => setGuideCat(e.target.value as "Build" | "Map" | "Strategy")}>
                <option value="Build">Build</option>
                <option value="Map">Map</option>
                <option value="Strategy">Strategy</option>
              </select>
              <input required className={`${field} flex-1`} value={guideTitle} onChange={(e) => setGuideTitle(e.target.value)} placeholder="Guide title, e.g. Ascent A-Site Smoke Lineups" />
              <label className="flex items-center gap-1.5 text-xs text-[#dbdee1]">
                <input type="checkbox" checked={guidePinned} onChange={(e) => setGuidePinned(e.target.checked)} />
                Pin
              </label>
            </div>
            <textarea required rows={3} className={`${field} w-full`} value={guideContent} onChange={(e) => setGuideContent(e.target.value)}
              placeholder="Write the build order, map callouts, or strategy steps..." />
            <button className="rounded bg-[#4c8c2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3f7823]">Post guide</button>
          </form>

          <div className="flex flex-wrap gap-2">
            {(["All", "Build", "Map", "Strategy"] as const).map((cat) => (
              <button key={cat} onClick={() => setFilterCat(cat)}
                className={`rounded px-3 py-1 text-xs font-medium ${filterCat === cat ? "bg-[#ffe14d] text-black" : "bg-[#2b2b2b] text-[#c9c2b5] hover:text-white"}`}>
                {cat}
              </button>
            ))}
          </div>

          {guides.length === 0 && <p className="text-sm text-[#c9c2b5]">No shared guides yet. Post one above!</p>}

          <div className="space-y-2">
            {guides.map((g) => (
              <div key={g.id} className={`space-y-1.5 rounded-md p-3 ${g.pinned ? "bg-[#3a2a1c] ring-1 ring-[#ffe14d]" : "bg-[#4a4a4a]"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {g.pinned && <span className="rounded bg-[#ffe14d] px-1.5 py-0.5 text-[10px] font-bold text-black">📌 PINNED</span>}
                    <span className="rounded bg-[#2b2b2b] px-2 py-0.5 text-xs text-[#7be3a6]">{g.category}</span>
                    <h3 className="font-semibold text-white">{g.title}</h3>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button onClick={() => send({ type: "pinGuide", id: g.id })}
                      className="rounded bg-[#2b2b2b] px-2 py-1 text-[#ffe14d] hover:bg-[#1b1b1b]">
                      {g.pinned ? "Unpin" : "Pin"}
                    </button>
                    {g.author === user && (
                      <button onClick={() => send({ type: "deleteGuide", id: g.id, author: user })}
                        className="rounded bg-[#2b2b2b] px-2 py-1 text-red-400 hover:bg-[#1b1b1b]">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-sm text-[#dbdee1]">{g.content}</p>
                <p className="text-[11px] text-[#c9c2b5]">By {g.author}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
