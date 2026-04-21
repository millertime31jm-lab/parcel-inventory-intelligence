import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { getViewerContext } from "@/lib/viewer-context";

export async function DashboardShell({ children }: { children: ReactNode }) {
  const viewerContext = await getViewerContext();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar viewerContext={viewerContext} />
        <div className="flex min-h-screen flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
