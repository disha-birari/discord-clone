"use client";

import { useEffect, useRef, useState } from "react";
import type { Message } from "@/lib/store";

export function Notify({ messages, user }: { messages: Message[]; user: string }) {
  const [on, setOn] = useState(false);
  const since = useRef(0);

  useEffect(() => {
    const latest = messages.at(-1);
    if (!latest || latest.at <= since.current) return;
    since.current = latest.at;
    if (on && latest.author !== user && document.hidden) new Notification(latest.author, { body: latest.text });
  }, [messages, on, user]);

  return (
    <button className="px-2 text-sm" aria-pressed={on} onClick={async () => {
      if (on) return setOn(false);
      if ("Notification" in window) setOn((await Notification.requestPermission()) === "granted");
    }}>🔔 {on ? "On" : "Off"}</button>
  );
}
