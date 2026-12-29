import { getEventData } from "@/lib/event/server";
import { TimerClient } from "@/components/admin/TimerClient";

export default async function AdminTimerPage() {
  const { event, serverNow } = await getEventData();

  return (
    <TimerClient
      initialOpenAt={event.openAt}
      initialCloseAt={event.closeAt}
      initialServerNow={serverNow}
    />
  );
}
