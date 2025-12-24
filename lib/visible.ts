import type { State } from "@/lib/store";

// Send each player only what they are allowed to see
export function visible(state: State, user: string): State {
  const staffOf = new Set(state.servers.filter((s) => s.owner === user || s.mods?.includes(user)).map((s) => s.id));
  return {
    ...state,
    dms: state.dms?.filter((d) => d.from === user || d.to === user),
    friendRequests: state.friendRequests?.filter((r) => Object.values(r).includes(user)),
    audit: state.audit?.filter((a) => staffOf.has(a.serverId)),
    reports: state.reports?.filter((r) => {
      const channelId = state.messages.find((m) => m.id === r.messageId)?.channelId;
      return staffOf.has(state.channels.find((c) => c.id === channelId)?.serverId ?? "");
    }),
  };
}
