export type EventStatus = "not_set" | "upcoming" | "open" | "closed";

export interface EventData {
  name: string;
  theme: string;
  themeDescription: string;
  titleRule: string;
  rules: string;
  openAt: number | null;
  closeAt: number | null;
  submitted: boolean;
}

export const DEFAULT_EVENT_DATA: EventData = {
  name: "PosterVerse",
  theme: "",
  themeDescription: "",
  titleRule: "",
  rules: "",
  openAt: null,
  closeAt: null,
  submitted: false,
};

export function computeEventStatus(
  openAt: number | null,
  closeAt: number | null,
  nowMs: number = Date.now()
): EventStatus {
  if (!openAt || !closeAt) return "not_set";
  if (nowMs < openAt) return "upcoming";
  if (nowMs < closeAt) return "open";
  return "closed";
}

/**
 * Formats an epoch timestamp (ms) into "YYYY-MM-DDTHH:mm" in India Standard Time (IST).
 */
export function epochToIstInput(epochMs: number | null): string {
  if (!epochMs) return "";
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(epochMs));
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === "24" ? "00" : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

/**
 * Parses an IST "YYYY-MM-DDTHH:mm" string into UTC epoch milliseconds.
 */
export function istInputToEpoch(value: string): number | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:00+05:30`;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

export function formatIstDateTime(epochMs: number | null): string {
  if (!epochMs) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
    hour12: true,
  }).format(new Date(epochMs)) + " IST";
}
