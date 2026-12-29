import { Suspense } from "react";
import { connection } from "next/server";
import { getEventData } from "@/lib/event/server";
import { EventCountdown } from "@/components/event/EventCountdown";
import { LandingEnterModal } from "@/components/auth/LandingEnterModal";
import { PosterSheet } from "@/components/ui/PosterSheet";
import { Skeleton } from "@/components/ui/Skeleton";

async function LandingContent() {
  await connection();
  const { event, serverNow } = await getEventData();

  return (
    <PosterSheet className="w-full">
      <div className="flex flex-col items-center px-3 py-2 sm:px-8 sm:py-4">
        {/* 1. College */}
        <p className="text-sm font-bold tracking-[0.1em] text-ink/90 uppercase sm:text-lg">
          AYYA NADAR JANAKI AMMAL COLLEGE, SIVAKASI (AUTONOMOUS)
        </p>

        {/* 2. Department */}
        <p className="mt-1 text-xs font-semibold tracking-[0.07em] text-ink/75 uppercase sm:text-base">
          DEPARTMENT OF COMPUTER APPLICATIONS (UG AND PG)
        </p>

        {/* 3. Association */}
        <div className="mt-3 inline-flex items-center gap-2.5 rounded-full border border-plum/20 bg-mist px-5 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-marigold" aria-hidden="true" />
          <span className="text-sm font-bold tracking-wide text-plum sm:text-base">
            Presented by SOFTECH ASSOCIATION
          </span>
        </div>

        {/* 4. Event Title (largest) */}
        <h1 className="mt-4 break-words font-display text-4xl font-extrabold tracking-tight text-ink sm:text-7xl lg:text-[5.25rem] lg:leading-none">
          {event.name}
        </h1>

        {/* Live server-synced timer */}
        <div className="mt-4">
          <EventCountdown
            openAt={event.openAt}
            closeAt={event.closeAt}
            serverNow={serverNow}
            variant="landing"
          />
        </div>

        {/* 5. Enter button (opens popup modal) */}
        <div className="mt-5">
          <LandingEnterModal />
        </div>
      </div>
    </PosterSheet>
  );
}

export default function LandingPage() {
  return (
    <main className="flex w-full flex-1 flex-col items-center justify-center px-4 py-3 text-center sm:px-8 lg:px-12 sm:py-4">
      <Suspense
        fallback={
          <PosterSheet className="w-full">
            <div className="flex flex-col items-center space-y-4 py-8">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-14 w-1/2" />
              <Skeleton className="h-11 w-40" />
            </div>
          </PosterSheet>
        }
      >
        <LandingContent />
      </Suspense>
    </main>
  );
}
