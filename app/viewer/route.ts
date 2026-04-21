import { NextRequest, NextResponse } from "next/server";

function sanitizeRedirect(target: string | null) {
  if (!target || !target.startsWith("/")) {
    return "/company";
  }

  return target;
}

export async function GET(request: NextRequest) {
  const role = request.nextUrl.searchParams.get("role");
  const manufacturer = request.nextUrl.searchParams.get("manufacturer");
  const redirectTo = sanitizeRedirect(request.nextUrl.searchParams.get("redirect"));
  const response = NextResponse.redirect(new URL(redirectTo, request.url));

  if (role === "manufacturer") {
    response.cookies.set("pii_viewer_role", "manufacturer");
    response.cookies.set("pii_viewer_manufacturer", manufacturer ?? "SYNGENTA");
  } else {
    response.cookies.set("pii_viewer_role", "retailer");
    response.cookies.delete("pii_viewer_manufacturer");
  }

  return response;
}
