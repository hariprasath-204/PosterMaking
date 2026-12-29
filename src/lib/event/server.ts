import { getAdminDb } from "@/lib/firebase/admin";
import {
  computeEventStatus,
  DEFAULT_EVENT_DATA,
  type EventData,
  type EventStatus,
} from "./time";

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Firestore timeout")), ms)
    ),
  ]);
}

export async function getEventData(): Promise<{
  event: EventData;
  status: EventStatus;
  serverNow: number;
}> {
  const serverNow = Date.now();
  try {
    const snap = await withTimeout(
      getAdminDb().collection("event").doc("main").get(),
      4000
    );
    if (!snap.exists) {
      return {
        event: DEFAULT_EVENT_DATA,
        status: "not_set",
        serverNow,
      };
    }
    const data = snap.data() ?? {};
    const event: EventData = {
      name:
        typeof data.name === "string" && data.name.trim()
          ? data.name
          : "PosterVerse",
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
    return {
      event: DEFAULT_EVENT_DATA,
      status: "not_set",
      serverNow,
    };
  }
}
