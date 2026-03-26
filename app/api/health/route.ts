import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "konkurrentanalyse",
    timestamp: new Date().toISOString()
  });
}

