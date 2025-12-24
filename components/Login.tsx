"use client";

import { FormEvent, useState } from "react";

export function Login({ onDone }: { onDone: (user: string) => void }) {
  const [isNew, setIsNew] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth", { method: "POST", body: JSON.stringify({ name, password, isNew }) });
    const data = await res.json();
    if (res.ok) onDone(data.user);
    else setError(data.error);
  }

  return (
    <main className="sky flex h-dvh items-center justify-center p-6">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3 bg-[#3a2a1c] p-6 text-white">
        <h1 className="text-4xl text-[#ffe14d]">BlockCord</h1>
        <input required autoComplete="username" placeholder="Gamer tag" aria-label="Gamer tag" className="w-full bg-[#1b1b1b] p-2" value={name} onChange={(e) => setName(e.target.value)} />
        <input required type="password" minLength={8} autoComplete={isNew ? "new-password" : "current-password"} placeholder="Password" aria-label="Password" className="w-full bg-[#1b1b1b] p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="text-red-400">{error}</p>}
        <button className="w-full py-2">{isNew ? "Create account" : "Log in"}</button>
        <button type="button" className="w-full py-1" onClick={() => { setIsNew(!isNew); setError(""); }}>{isNew ? "I have an account" : "New player"}</button>
      </form>
    </main>
  );
}
