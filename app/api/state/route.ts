import { userFrom } from "@/lib/auth";
import { read, write } from "@/lib/store";

export const dynamic = "force-dynamic";

const fail = (error: string) => Response.json({ error }, { status: 400 });
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const POSITIVE_TAGS = new Set(["Good teammate", "Great caller", "Chill vibes", "Clutch player", "Helpful"]);

const seen = new Map<string, number>(); // name -> last poll time

function parseStream(link: string) {
  const twitch = link.match(/twitch\.tv\/(\w{3,25})\/?(?:\?|$)/);
  if (twitch) return { kind: "twitch" as const, ref: twitch[1] };
  const channel = link.match(/youtube\.com\/channel\/(UC[\w-]{22})/);
  if (channel) return { kind: "ytchannel" as const, ref: channel[1] };
  const video = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/))([\w-]{11})/);
  return video ? { kind: "youtube" as const, ref: video[1] } : null;
}

export async function GET(req: Request) {
  const user = userFrom(req);
  if (!user) return Response.json({ error: "Log in first" }, { status: 401 });
  seen.set(user, Date.now());
  const online = [...seen].filter(([, at]) => Date.now() - at < 5000).map(([n]) => n);
  return Response.json({ ...read(), online });
}

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return Response.json({ error: "Log in first" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return fail("Invalid request");
  body.author = user; // never trust a name sent by the browser

  const state = read();
  const id = crypto.randomUUID();
  const name = clean(body.name, 32);

  const target = body.type === "deleteChannel" ? state.channels.find((c) => c.id === body.id)?.serverId : body.serverId;
  if (["deleteChannel", "setMcServer"].includes(body.type) && state.servers.find((s) => s.id === target)?.owner !== body.author)
    return fail("Only the community owner can do that");

  const message = state.messages.find((m) => m.id === body.id);
  const channelId = message?.channelId ?? body.channelId;
  const sid = state.channels.find((c) => c.id === channelId)?.serverId ?? body.serverId;
  const server = state.servers.find((s) => s.id === sid);
  const isOwner = server?.owner === user;
  const isStaff = isOwner || !!server?.mods?.includes(user);
  const toggle = (list: string[] = [], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  if (server?.muted?.includes(user) && body.type !== "report") return fail("You are muted in this community");

  const staffAction = ["mute", "mod", "theme", "pin", "tournament", "win"].includes(body.type) || (body.type === "delete" && isStaff && message?.author !== user);
  if (server && staffAction && (isStaff || isOwner))
    state.audit = [...(state.audit ?? []), { serverId: server.id, by: user, action: body.type, target: clean(body.target, 32) || message?.author || "", at: Date.now() }].slice(-500);

  if (body.type === "tournament") {
    const teams = clean(body.teams, 600).split(",").map((t) => t.trim().slice(0, 24)).filter(Boolean);
    if (!server || !isStaff || teams.length < 2 || teams.length > 16) return fail("Enter 2 to 16 teams");
    const size = 2 ** Math.ceil(Math.log2(teams.length));
    let byes = size - teams.length;
    const rounds = [[] as string[]];
    for (let n = size / 2; n >= 1; n /= 2) rounds.push(Array(n).fill(""));
    for (let m = 0; m < size / 2; m++) {
      const first = teams.shift()!;
      const bye = byes-- > 0;
      rounds[0].push(first, bye ? "" : teams.shift()!);
      if (bye) rounds[1][m] = first;
    }
    state.tournaments = [
      ...(state.tournaments ?? []),
      {
        id,
        serverId: server.id,
        name: "Quick Bracket",
        maxTeams: size,
        teams: [],
        status: "active",
        matches: [],
        rounds,
        createdBy: user,
        createdAt: Date.now(),
      },
    ];
  } else if (body.type === "win") {
    const t = state.tournaments?.find((t) => t.id === body.id && t.serverId === server?.id);
    const round = t?.rounds?.[body.round];
    const next = t?.rounds?.[body.round + 1];
    const slot = Number(body.slot);
    if (!isStaff || !round?.[slot] || !round[slot ^ 1] || !next || next[slot >> 1]) return fail("Not allowed");
    next[slot >> 1] = round[slot];
  } else if (body.type === "mute" || body.type === "mod") {
    const target = clean(body.target, 32);
    if (!server || !target || target === server.owner || (body.type === "mod" ? !isOwner : !isStaff || (!isOwner && server.mods?.includes(target)))) return fail("Not allowed");
    if (body.type === "mod") server.mods = toggle(server.mods, target);
    else server.muted = toggle(server.muted, target);
  } else if (body.type === "theme") {
    if (!server || !isOwner || !["", "snow", "desert", "lava", "ocean"].includes(body.theme)) return fail("Not allowed");
    server.theme = body.theme;
  } else if (body.type === "pin") {
    if (!message || !isStaff) return fail("Not allowed");
    message.pinned = !message.pinned;
  } else if (body.type === "report") {
    if (!message) return fail("Message not found");
    if (!state.reports?.some((r) => r.messageId === message.id && r.by === user)) state.reports = [...(state.reports ?? []), { messageId: message.id, by: user }];
  } else if (body.type === "avatar") {
    if (!/^[0-7]{64}$/.test(body.art)) return fail("Invalid avatar");
    state.avatars = { ...state.avatars, [user]: body.art };
  } else if (body.type === "delete" && message && isStaff) {
    state.messages = state.messages.filter((m) => m !== message);
  } else if (body.type === "server" && name) {
    state.servers.push({ id, name, game: clean(body.game, 32), owner: body.author });
    state.channels.push({ id: crypto.randomUUID(), serverId: id, name: "general" });
  } else if (body.type === "channel" && name && state.servers.some((s) => s.id === body.serverId)) {
    state.channels.push({ id, serverId: body.serverId, name: name.toLowerCase().replace(/\s+/g, "-") });
  } else if (body.type === "message") {
    let text = clean(body.text, 2000);
    if (text === "/roll") text = `🎲 rolled ${1 + Math.floor(Math.random() * 100)} out of 100`;
    const author = clean(body.author, 32);
    const validChannel = state.channels.some((c) => c.id === body.channelId) ||
      (typeof body.channelId === "string" && body.channelId.startsWith("stream:") && state.streams.some((s) => `stream:${s.id}` === body.channelId));
    if (!text || !author || !validChannel) return fail("Message not sent");
    state.messages.push({ id, channelId: body.channelId, author, text, at: Date.now() });
  } else if (body.type === "delete") {
    state.messages = state.messages.filter((m) => !(m.id === body.id && m.author === body.author));
  } else if (body.type === "edit") {
    const m = state.messages.find((m) => m.id === body.id && m.author === body.author);
    const text = clean(body.text, 2000);
    if (!m || !text) return fail("Edit not saved");
    m.text = text;
    m.edited = true;
  } else if (body.type === "react") {
    const m = state.messages.find((m) => m.id === body.id);
    const author = clean(body.author, 32);
    if (!m || !author || !["👍", "❤️", "😂"].includes(body.emoji)) return fail("Reaction not saved");
    const users = m.reactions?.[body.emoji] ?? [];
    m.reactions = { ...m.reactions, [body.emoji]: users.includes(author) ? users.filter((u) => u !== author) : [...users, author] };
  } else if (body.type === "deleteChannel") {
    const c = state.channels.find((c) => c.id === body.id);
    if (!c || state.channels.filter((x) => x.serverId === c.serverId).length < 2) return fail("A server needs one channel");
    state.channels = state.channels.filter((x) => x.id !== c.id);
    state.messages = state.messages.filter((m) => m.channelId !== c.id);
  } else if (body.type === "stream") {
    const stream = parseStream(clean(body.url, 200));
    if (!name || !stream || !state.servers.some((s) => s.id === body.serverId)) return fail("Use a Twitch or YouTube link");
    state.streams.push({ id, serverId: body.serverId, name, ...stream, followers: [], isLive: false });
  } else if (body.type === "followStream") {
    const s = state.streams.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    if (!s || !author) return fail("Stream not found");
    const followers = s.followers ?? [];
    s.followers = followers.includes(author) ? followers.filter((u) => u !== author) : [...followers, author];
  } else if (body.type === "setStreamLive") {
    const s = state.streams.find((x) => x.id === body.id);
    if (!s) return fail("Stream not found");
    s.isLive = typeof body.isLive === "boolean" ? body.isLive : !s.isLive;
  } else if (body.type === "poll") {
    const question = clean(body.question, 120);
    const author = clean(body.author, 32);
    const options = Array.isArray(body.options)
      ? body.options.map((o: unknown) => clean(o, 48)).filter(Boolean).slice(0, 4)
      : [];
    if (!question || !author || options.length < 2 || !state.streams.some((s) => s.id === body.streamId)) {
      return fail("Poll needs a question and at least 2 options");
    }
    state.polls.push({
      id,
      streamId: body.streamId,
      serverId: body.serverId,
      question,
      options: options.map((text: string) => ({ text, votes: [] })),
      author,
    });
  } else if (body.type === "votePoll") {
    const p = state.polls.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    const idx = Number(body.optionIndex);
    if (!p || p.closed || !author || !Number.isInteger(idx) || idx < 0 || idx >= p.options.length) {
      return fail("Vote not saved");
    }
    const already = p.options[idx].votes.includes(author);
    for (const opt of p.options) opt.votes = opt.votes.filter((u) => u !== author);
    if (!already) p.options[idx].votes.push(author);
  } else if (body.type === "prediction") {
    const question = clean(body.question, 120);
    const author = clean(body.author, 32);
    const optA = clean(body.optionA, 48);
    const optB = clean(body.optionB, 48);
    if (!question || !author || !optA || !optB || !state.streams.some((s) => s.id === body.streamId)) {
      return fail("Prediction needs a question and 2 options");
    }
    state.predictions.push({
      id,
      streamId: body.streamId,
      serverId: body.serverId,
      question,
      options: [optA, optB],
      bets: [],
      author,
    });
  } else if (body.type === "betPrediction") {
    const pred = state.predictions.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    const option = Number(body.option);
    const amount = Math.floor(Number(body.amount));
    if (!pred || pred.winner !== undefined || !author || (option !== 0 && option !== 1) || !Number.isFinite(amount) || amount < 10) {
      return fail("Invalid prediction bet");
    }
    const bal = state.points[author] ?? 1000;
    if (bal < amount) return fail("Not enough fun points");
    state.points[author] = bal - amount;
    pred.bets.push({ user: author, option, amount });
  } else if (body.type === "resolvePrediction") {
    const pred = state.predictions.find((x) => x.id === body.id);
    const winner = Number(body.winner);
    if (!pred || pred.winner !== undefined || (winner !== 0 && winner !== 1)) return fail("Cannot resolve prediction");
    pred.winner = winner;
    const totalPot = pred.bets.reduce((sum, b) => sum + b.amount, 0);
    const winBets = pred.bets.filter((b) => b.option === winner);
    const winPool = winBets.reduce((sum, b) => sum + b.amount, 0);
    if (winPool > 0) {
      for (const b of winBets) {
        const share = Math.round((b.amount / winPool) * totalPot);
        state.points[b.user] = (state.points[b.user] ?? 1000) + share;
      }
    } else {
      for (const b of pred.bets) {
        state.points[b.user] = (state.points[b.user] ?? 1000) + b.amount;
      }
    }
  } else if (body.type === "clip") {
    const title = clean(body.title, 80);
    const url = clean(body.url, 300);
    const author = clean(body.author, 32);
    if (!title || !url || !author || !state.servers.some((s) => s.id === body.serverId)) return fail("Clip not posted");
    state.clips.push({
      id,
      serverId: body.serverId,
      title,
      url,
      game: clean(body.game, 32) || undefined,
      author,
      votes: [author],
      at: Date.now(),
    });
  } else if (body.type === "voteClip") {
    const c = state.clips.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    if (!c || !author) return fail("Clip not found");
    c.votes = c.votes.includes(author) ? c.votes.filter((u) => u !== author) : [...c.votes, author];
  } else if (body.type === "profile") {
    const author = clean(body.author, 32);
    if (!author) return fail("Profile not saved");
    state.profiles = state.profiles ?? {};
    state.profiles[author] = {
      games: clean(body.games, 120) || undefined,
      ranks: clean(body.ranks, 120) || undefined,
      setup: clean(body.setup, 160) || undefined,
      steamUrl: clean(body.steamUrl, 200) || undefined,
    };
  } else if (body.type === "setMcServer") {
    const s = state.servers.find((x) => x.id === body.serverId);
    if (!s) return fail("Server not found");
    s.mcServer = clean(body.mcServer, 120) || undefined;
  } else if (body.type === "guide") {
    const title = clean(body.title, 80);
    const content = clean(body.content, 2000);
    const author = clean(body.author, 32);
    const category = body.category as "Build" | "Map" | "Strategy";
    if (!title || !content || !author || !["Build", "Map", "Strategy"].includes(category) || !state.servers.some((s) => s.id === body.serverId)) {
      return fail("Guide not saved");
    }
    state.guides = state.guides ?? [];
    state.guides.push({
      id,
      serverId: body.serverId,
      category,
      title,
      content,
      pinned: Boolean(body.pinned),
      author,
      at: Date.now(),
    });
  } else if (body.type === "pinGuide") {
    const g = (state.guides ?? []).find((x) => x.id === body.id);
    if (!g) return fail("Guide not found");
    g.pinned = !g.pinned;
  } else if (body.type === "deleteGuide") {
    const author = clean(body.author, 32);
    state.guides = (state.guides ?? []).filter((x) => !(x.id === body.id && x.author === author));
  } else if (body.type === "profile") {
    const author = clean(body.author, 32);
    if (!author) return fail("Profile not saved");
    const rawSteam = clean(body.steamUrl, 200);
    const steamUrl = rawSteam
      ? rawSteam.startsWith("http://") || rawSteam.startsWith("https://")
        ? rawSteam
        : `https://steamcommunity.com/id/${encodeURIComponent(rawSteam)}`
      : undefined;
    state.profiles[author] = {
      games: clean(body.games, 160) || undefined,
      ranks: clean(body.ranks, 160) || undefined,
      setup: clean(body.setup, 200) || undefined,
      steamUrl,
    };
  } else if (body.type === "setMcServer") {
    const srv = state.servers.find((s) => s.id === body.serverId);
    if (!srv) return fail("Server not found");
    srv.mcServer = clean(body.mcServer, 120) || undefined;
  } else if (body.type === "guide") {
    const title = clean(body.title, 80);
    const content = clean(body.content, 2000);
    const author = clean(body.author, 32);
    const category = body.category as "Build" | "Map" | "Strategy";
    if (!title || !content || !author || !["Build", "Map", "Strategy"].includes(category) || !state.servers.some((s) => s.id === body.serverId)) {
      return fail("Guide not saved");
    }
    state.guides.push({ id, serverId: body.serverId, category, title, content, pinned: Boolean(body.pinned), author, at: Date.now() });
  } else if (body.type === "pinGuide") {
    const g = state.guides.find((x) => x.id === body.id);
    if (!g) return fail("Guide not found");
    g.pinned = !g.pinned;
  } else if (body.type === "deleteGuide") {
    const author = clean(body.author, 32);
    state.guides = state.guides.filter((x) => !(x.id === body.id && x.author === author));
  } else if (body.type === "party") {
    const title = clean(body.title, 80);
    const author = clean(body.author, 32);
    const slots = Math.min(20, Math.max(2, Math.floor(Number(body.slots)) || 4));
    if (!title || !author || !state.servers.some((s) => s.id === body.serverId)) return fail("Party not created");
    state.parties.push({
      id,
      serverId: body.serverId,
      title,
      slots,
      players: [author],
      host: author,
      game: clean(body.game, 32) || undefined,
      rank: clean(body.rank, 24) || "Any",
      language: clean(body.language, 24) || "English",
      region: clean(body.region, 24) || "NA",
      mic: typeof body.mic === "boolean" ? body.mic : true,
    });
  } else if (body.type === "join") {
    const p = state.parties.find((p) => p.id === body.id);
    const author = clean(body.author, 32);
    if (!p || !author) return fail("Party not found");
    if (p.players.includes(author)) p.players = p.players.filter((n) => n !== author);
    else if (p.ended) return fail("Match already ended");
    else if (p.players.length < p.slots) p.players.push(author);
    else return fail("Party is full");
    state.parties = state.parties.filter((p) => p.players.length);
  } else if (body.type === "endParty") {
    const p = state.parties.find((p) => p.id === body.id);
    const author = clean(body.author, 32);
    if (!p || !author || !p.players.includes(author)) return fail("Party not found");
    p.ended = true;
  } else if (body.type === "session") {
    const title = clean(body.title, 80);
    const author = clean(body.author, 32);
    const startsAt = Number(body.startsAt);
    if (!title || !author || !Number.isFinite(startsAt) || startsAt <= 0 || !state.servers.some((s) => s.id === body.serverId)) {
      return fail("Session not scheduled");
    }
    state.sessions.push({
      id,
      serverId: body.serverId,
      title,
      game: clean(body.game, 32) || undefined,
      startsAt,
      author,
      rsvps: { going: [author], maybe: [], declined: [] },
      reminders: [author],
    });
  } else if (body.type === "rsvp") {
    const s = state.sessions.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    const status = body.status as "going" | "maybe" | "declined";
    if (!s || !author || !["going", "maybe", "declined"].includes(status)) return fail("RSVP not saved");
    const already = s.rsvps[status].includes(author);
    s.rsvps.going = s.rsvps.going.filter((u) => u !== author);
    s.rsvps.maybe = s.rsvps.maybe.filter((u) => u !== author);
    s.rsvps.declined = s.rsvps.declined.filter((u) => u !== author);
    if (!already) s.rsvps[status].push(author);
  } else if (body.type === "reminder") {
    const s = state.sessions.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    if (!s || !author) return fail("Session not found");
    s.reminders = s.reminders.includes(author)
      ? s.reminders.filter((u) => u !== author)
      : [...s.reminders, author];
  } else if (body.type === "deleteSession") {
    const author = clean(body.author, 32);
    state.sessions = state.sessions.filter((x) => !(x.id === body.id && x.author === author));
  } else if (body.type === "rate") {
    const from = clean(body.from, 32);
    const to = clean(body.to, 32);
    const partyId = clean(body.partyId, 64) || undefined;
    const tags: string[] = Array.isArray(body.tags)
      ? Array.from(new Set<string>(body.tags.map((t: unknown) => clean(t, 32)).filter((t: string) => POSITIVE_TAGS.has(t))))
      : [];
    if (!from || !to || from === to || tags.length === 0) return fail("Select at least one positive tag");
    const existing = state.ratings.find((r) => r.from === from && r.to === to && r.partyId === partyId);
    if (existing) {
      existing.tags = tags;
      existing.at = Date.now();
    } else {
      state.ratings.push({ id, from, to, partyId, tags, at: Date.now() });
    }
  } else if (body.type === "tournament") {
    const author = clean(body.author, 32);
    const maxTeams = Number(body.maxTeams) === 8 ? 8 : 4;
    if (!name || !author || !state.servers.some((s) => s.id === body.serverId)) return fail("Tournament not created");
    state.tournaments.push({
      id,
      serverId: body.serverId,
      name,
      game: clean(body.game, 32) || undefined,
      maxTeams,
      teams: [],
      status: "signup",
      matches: [],
      createdBy: author,
      createdAt: Date.now(),
    });
  } else if (body.type === "joinTournament") {
    const t = state.tournaments.find((x) => x.id === body.id);
    const author = clean(body.author, 32);
    const teamName = clean(body.teamName, 32);
    if (!t || t.status !== "signup" || !author || !teamName) return fail("Cannot update team");
    const currentTeam = t.teams.find((tm) => tm.members.includes(author));
    if (currentTeam) {
      currentTeam.members = currentTeam.members.filter((m) => m !== author);
      t.teams = t.teams.filter((tm) => tm.members.length > 0);
      if (currentTeam.name === teamName) {
        write(state);
        return Response.json({ ...state, createdId: id });
      }
    }
    const existingTeam = t.teams.find((tm) => tm.name.toLowerCase() === teamName.toLowerCase());
    if (existingTeam) {
      if (existingTeam.members.length >= 5) return fail("Team is full (max 5)");
      existingTeam.members.push(author);
    } else {
      if (t.teams.length >= t.maxTeams) return fail("Tournament is full");
      t.teams.push({ name: teamName, captain: author, members: [author] });
    }
  } else if (body.type === "startTournament") {
    const t = state.tournaments.find((x) => x.id === body.id);
    if (!t || t.status !== "signup" || t.teams.length < 2) return fail("Need at least 2 teams");
    const size = t.teams.length <= 2 ? 2 : t.teams.length <= 4 ? 4 : 8;
    const rounds = Math.log2(size);
    const seeded: (string | undefined)[] = t.teams.map((tm) => tm.name);
    while (seeded.length < size) seeded.push(undefined);

    const matches: typeof t.matches = [];
    for (let r = 1; r <= rounds; r++) {
      const count = size / Math.pow(2, r);
      for (let s = 0; s < count; s++) {
        matches.push({ id: crypto.randomUUID(), round: r, slot: s });
      }
    }
    // Populate round 1 and auto-advance BYEs
    const r1 = matches.filter((m) => m.round === 1);
    for (let s = 0; s < r1.length; s++) {
      r1[s].teamA = seeded[s * 2];
      r1[s].teamB = seeded[s * 2 + 1];
      if (r1[s].teamA && !r1[s].teamB) {
        r1[s].winner = r1[s].teamA;
        r1[s].at = Date.now();
      } else if (!r1[s].teamA && r1[s].teamB) {
        r1[s].winner = r1[s].teamB;
        r1[s].at = Date.now();
      }
      if (r1[s].winner && rounds > 1) {
        const next = matches.find((m) => m.round === 2 && m.slot === Math.floor(s / 2));
        if (next) {
          if (s % 2 === 0) next.teamA = r1[s].winner;
          else next.teamB = r1[s].winner;
        }
      }
    }
    t.matches = matches;
    t.status = "active";
  } else if (body.type === "reportMatch") {
    const t = state.tournaments.find((x) => x.id === body.id);
    const match = t?.matches.find((m) => m.id === body.matchId);
    const winner = clean(body.winner, 32);
    if (!t || !match || t.status !== "active" || (winner !== match.teamA && winner !== match.teamB)) {
      return fail("Invalid match result");
    }
    match.winner = winner;
    match.at = Date.now();
    const maxRound = Math.max(...t.matches.map((m) => m.round));
    if (match.round === maxRound) {
      t.status = "completed";
      t.champion = winner;
    } else {
      const next = t.matches.find((m) => m.round === match.round + 1 && m.slot === Math.floor(match.slot / 2));
      if (next) {
        if (match.slot % 2 === 0) next.teamA = winner;
        else next.teamB = winner;
      }
    }
  } else {
    return fail("Invalid request");
  }

  write(state);
  return Response.json({ ...state, createdId: id });
}
