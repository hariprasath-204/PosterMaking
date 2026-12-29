import { NextResponse } from "next/server";
import { getEventData } from "@/lib/event/server";

export async function GET() {
  const data = await getEventData();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
