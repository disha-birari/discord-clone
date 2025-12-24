"use client";

import { useState } from "react";
import type { State } from "@/lib/store";

export const palette = ["#222", "#fff", "#c68e62", "#6b4226", "#5b9a42", "#3b6fd4", "#d43b3b", "#f2c530"];

type Props = { state: State; serverId: string; user: string; send: (b: object) => Promise<unknown> };

export function Community({ state, serverId, user, send }: Props) {
  const server = state.servers.find((s) => s.id === serverId);
  const [art, setArt] = useState(state.avatars?.[user] ?? "2".repeat(64));
  const [color, setColor] = useState(0);
  const [target, setTarget] = useState("");
  const isOwner = server?.owner === user;
  const isStaff = isOwner || !!server?.mods?.includes(user);
  const channels = new Set(state.channels.filter((c) => c.serverId === serverId).map((c) => c.id));
  const here = state.messages.filter((m) => channels.has(m.channelId));
  const names = [...new Set(here.map((m) => m.author))].filter((n) => n !== user && n !== server?.owner);
  const reports = (state.reports ?? []).filter((r) => here.some((m) => m.id === r.messageId));

  return (
    <details className="px-2 text-sm">
      <summary>Community tools</summary>
      <div className="card max-h-72 space-y-3 overflow-y-auto p-3">
        <div>
          <p>📌 Pinned</p>
          {here.filter((m) => m.pinned).map((m) => <p key={m.id}>{m.author}: {m.text}</p>)}
        </div>
        <div>
          <p>Your block avatar</p>
          <div className="flex gap-1">{palette.map((c, i) => <button key={c} aria-label={`Colour ${i + 1}`} aria-pressed={color === i} onClick={() => setColor(i)} className="pixel size-6" style={{ background: c }} />)}</div>
          <div className="my-2 grid w-40 grid-cols-8">{[...art].map((p, i) => <button key={i} aria-label={`Pixel ${i + 1}`} className="pixel size-5" style={{ background: palette[Number(p)] }} onClick={() => setArt(art.slice(0, i) + color + art.slice(i + 1))} />)}</div>
          <button className="px-3" onClick={() => send({ type: "avatar", art })}>Save avatar</button>
        </div>
        {isOwner && (
          <label className="block">World theme{" "}
            <select value={server?.theme ?? ""} onChange={(e) => send({ type: "theme", serverId, theme: e.target.value })}>
              <option value="">Stone</option><option value="snow">Snow</option><option value="desert">Desert</option><option value="lava">Lava</option><option value="ocean">Ocean</option>
            </select>
          </label>
        )}
        {isStaff && (
          <div className="space-y-2">
            <select aria-label="Member" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Choose member</option>
              {names.map((n) => <option key={n}>{n}</option>)}
            </select>{" "}
            <button className="px-2" disabled={!target} onClick={() => send({ type: "mute", serverId, target })}>{server?.muted?.includes(target) ? "Unmute" : "Mute"}</button>{" "}
            {isOwner && <button className="px-2" disabled={!target} onClick={() => send({ type: "mod", serverId, target })}>{server?.mods?.includes(target) ? "Remove mod" : "Make mod"}</button>}
            <p>Reports: {reports.length}</p>
            {reports.map((r) => {
              const m = here.find((x) => x.id === r.messageId)!;
              return <p key={r.messageId + r.by}>{m.author}: {m.text} (by {r.by}) <button className="px-2" onClick={() => send({ type: "delete", id: m.id })}>Delete</button></p>;
            })}
          </div>
        )}
      </div>
    </details>
  );
}
