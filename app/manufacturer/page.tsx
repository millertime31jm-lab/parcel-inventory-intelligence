import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function ManufacturerPage() {
  return (
    <DashboardShell>
      <DashboardHeader
        title="Manufacturer Portal"
        subtitle="Placeholder page for the next build step."
      />
      <div className="px-6 py-8">
        <div className="rounded-2xl border border-slate-300 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-600">
            This page is scaffolded and ready for the next feature build.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}