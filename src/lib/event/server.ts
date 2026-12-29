import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  computeEventStatus,
  DEFAULT_EVENT_DATA,
  type EventData,
  type EventStatus,
} from "./time";

export async function getEventData(): Promise<{
  event: EventData;
  status: EventStatus;
  serverNow: number;
}> {
  await connection();
  const serverNow = Date.now();
  try {
    const snap = await getAdminDb().collection("event").doc("main").get();
    if (!snap.exists) {
      return {
        event: DEFAULT_EVENT_DATA,
        status: "not_set",
        serverNow,
      };
    }
    const data = snap.data() ?? {};
    const event: EventData = {
      name: typeof data.name === "string" && data.name.trim() ? data.name : "PosterVerse",
      theme: typeof data.theme === "string" ? data.theme : "",
      themeDescription:
        typeof data.themeDescription === "string" ? data.themeDescription : "",
      titleRule: typeof data.titleRule === "string" ? data.titleRule : "",
      rules: typeof data.rules === "string" ? data.rules : "",
      openAt: typeof data.openAt === "number" ? data.openAt : null,
      closeAt: typeof data.closeAt === "number" ? data.closeAt : null,
      submitted: Boolean(data.submitted),
    };
    return {
      event,
      status: computeEventStatus(event.openAt, event.closeAt, serverNow),
      serverNow,
    };
  } catch {
    // Graceful fallback if Firebase Admin env vars are not yet configured
    return {
      event: DEFAULT_EVENT_DATA,
      status: "not_set",
      serverNow,
    };
  }
}
