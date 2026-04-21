import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const locationId = request.nextUrl.searchParams.get("locationId");

  if (!locationId) {
    return NextResponse.redirect(new URL("/locations", request.url));
  }

  return NextResponse.redirect(new URL(`/locations/${locationId}`, request.url));
}