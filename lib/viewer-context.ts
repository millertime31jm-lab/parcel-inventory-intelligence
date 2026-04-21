import { cookies } from "next/headers";

import {
  DEMO_MANUFACTURER_OPTIONS,
  type ViewerContext,
  type ViewerRole,
} from "@/lib/viewer-config";

export async function getViewerContext(): Promise<ViewerContext> {
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get("pii_viewer_role")?.value;
  const manufacturerCookie = cookieStore.get("pii_viewer_manufacturer")?.value;

  const role: ViewerRole =
    roleCookie === "manufacturer" ? "manufacturer" : "retailer";

  return {
    role,
    manufacturerName:
      role === "manufacturer"
        ? manufacturerCookie ?? DEMO_MANUFACTURER_OPTIONS[0].value
        : null,
  };
}
