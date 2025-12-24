"use client";

import { useEffect, useState } from "react";

export function Typing({ channelId }: { channelId: string }) {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    const load = () => fetch(`/api/typing?channelId=${channelId}`).then((r) => r.json()).then((d) => setNames(d.names ?? [])).catch(() => {});
    load();
    const timer = setInterval(load, 1500);
    return () => clearInterval(timer);
  }, [channelId]);
  return <p aria-live="polite" className="h-5 text-sm">{names.length ? `${names.join(", ")} typing...` : ""}</p>;
}
