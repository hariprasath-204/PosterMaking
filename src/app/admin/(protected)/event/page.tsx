import { connection } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { getEventData } from "@/lib/event/server";
import {
  EventSettingsClient,
  type ClassItem,
} from "@/components/admin/EventSettingsClient";

export default async function AdminEventPage() {
  await connection();
  const [{ event }, classesSnap] = await Promise.all([
    getEventData(),
    getAdminDb().collection("classes").orderBy("name").get(),
  ]);

  const classes: ClassItem[] = classesSnap.docs.map((d) => ({
    id: d.id,
    name: String(d.data().name ?? ""),
  }));

  return <EventSettingsClient initialEvent={event} initialClasses={classes} />;
}
