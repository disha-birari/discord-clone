"use client";

import { useEffect, useRef, useState } from "react";
import type { State } from "@/lib/store";

export function QuickSwitch({ state, onPick }: { state: State; onPick: (serverId: string, channelId: string) => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!box.current?.open) box.current?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = state.channels
    .map((c) => ({ ...c, label: `${state.servers.find((s) => s.id === c.serverId)?.name} / #${c.name}` }))
    .filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 8);

  return (
    <>
      <button className="px-2 text-sm" onClick={() => box.current?.showModal()}>Jump (Ctrl+K)</button>
      <dialog ref={box} className="card m-auto w-full max-w-md bg-[#151823] p-4 text-white backdrop:bg-black/70">
        <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a community or channel" aria-label="Find a channel" className="mb-2 w-full rounded-lg bg-[#0b0d14] p-3" />
        {results.map((c) => (
          <button key={c.id} className="block w-full rounded-lg p-2 text-left hover:bg-[#7c5cff]" onClick={() => { onPick(c.serverId, c.id); box.current?.close(); setQuery(""); }}>{c.label}</button>
        ))}
        <form method="dialog"><button className="mt-2 text-sm text-[#9aa3b8]">Close (Esc)</button></form>
      </dialog>
    </>
  );
}
