import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FilterBar } from "@/components/layout/filter-bar";
import {
  ApproveSignalForm,
  ReviewSignalForm,
} from "@/components/ui/action-status-forms";

export default async function ActionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    location?: string;
    manufacturer?: string;
    status?: string;
  }>;
}) {
  const params = await searchParams;

  const selectedLocation = params.location ?? "all";
  const selectedManufacturer = params.manufacturer ?? "all";
  const selectedStatus = params.status ?? "all";

  const allSignals = await prisma.reorderSignal.findMany({
    where: {
      suggestedAction: {
        not: "Monitor",
      },
    },
    include: {
      retailer: true,
      location: true,
      productFamily: {
        include: {
          manufacturer: true,
        },
      },
    },
    orderBy: {
      daysOfSupply: "asc",
    },
  });

  const locationOptions = [
    { label: "All", value: "all" },
    ...Array.from(
      new Map(
        allSignals
          .filter((signal) => signal.location)
          .map((signal) => [signal.location!.id, signal.location!.name])
      ).entries()
    ).map(([value, label]) => ({ value, label })),
  ];

  const manufacturerOptions = [
    { label: "All", value: "all" },
    ...Array.from(
      new Map(
        allSignals.map((signal) => [
          signal.productFamily.manufacturer.id,
          signal.productFamily.manufacturer.name,
        ])
      ).entries()
    ).map(([value, label]) => ({ value, label })),
  ];

  const statusOptions = [
    { label: "All", value: "all" },
    { label: "Open", value: "open" },
    { label: "In Review", value: "in_review" },
    { label: "Approved", value: "approved" },
  ];

  const actionableSignals = allSignals.filter((signal) => {
    const matchesLocation =
      selectedLocation === "all" || signal.location?.id === selectedLocation;

    const matchesManufacturer =
      selectedManufacturer === "all" ||
      signal.productFamily.manufacturer.id === selectedManufacturer;

    const matchesStatus =
      selectedStatus === "all" || signal.actionStatus === selectedStatus;

    return matchesLocation && matchesManufacturer && matchesStatus;
  });

  return (
    <DashboardShell>
      <DashboardHeader
        title="Action Center"
        subtitle="Review and prioritize recommended actions based on days-of-supply risk."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <FilterBar
          basePath="/actions"
          locationOptions={locationOptions}
          manufacturerOptions={manufacturerOptions}
          statusOptions={statusOptions}
          selectedLocation={selectedLocation}
          selectedManufacturer={selectedManufacturer}
          selectedStatus={selectedStatus}
        />

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Visible Recommendations</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {actionableSignals.length}
            </p>
            <p className="mt-1 text-sm text-slate-600">Filtered review queue</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Most Urgent DOS</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {actionableSignals.length > 0
                ? actionableSignals[0].daysOfSupply.toFixed(1)
                : "N/A"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Lowest days of supply in view
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Retailers Impacted</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {new Set(actionableSignals.map((signal) => signal.retailerId)).size}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Distinct retailers in view
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Recommended Actions
            </h2>
            <p className="text-sm text-slate-600">
              Ranked by lowest days of supply first
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Retailer</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Family</th>
                  <th className="px-5 py-3 font-semibold">Manufacturer</th>
                  <th className="px-5 py-3 font-semibold">DOS</th>
                  <th className="px-5 py-3 font-semibold">Severity</th>
                  <th className="px-5 py-3 font-semibold">Suggested Action</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Approve</th>
                  <th className="px-5 py-3 font-semibold">Escalate</th>
                </tr>
              </thead>
              <tbody>
                {actionableSignals.map((signal) => (
                  <tr key={signal.id} className="border-t border-slate-200">
                    <td className="px-5 py-4 text-slate-700">
                      {signal.retailer.name}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.location?.name ?? "Company-wide"}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {signal.productFamily.name}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.productFamily.manufacturer.name}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {signal.daysOfSupply.toFixed(1)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.severity}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.suggestedAction}
                    </td>
                    <td className="px-5 py-4">
                      {signal.actionStatus === "approved" ? (
                        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Approved
                        </span>
                      ) : signal.actionStatus === "in_review" ? (
                        <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                          In Review
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                          Open
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <ApproveSignalForm signalId={signal.id} />
                    </td>
                    <td className="px-5 py-4">
                      <ReviewSignalForm signalId={signal.id} />
                    </td>
                  </tr>
                ))}

                {actionableSignals.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No records match the selected filters.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}