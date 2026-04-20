import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FilterBar } from "@/components/layout/filter-bar";
import { PrimaryButton } from "@/components/ui/primary-button";
import { StatusBadge } from "@/components/ui/status-badge";

export default async function CompanyOverviewPage({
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
    { label: "All locations", value: "all" },
    ...Array.from(
      new Map(
        allSignals
          .filter((signal) => signal.location)
          .map((signal) => [signal.location!.id, signal.location!.name])
      ).entries()
    ).map(([value, label]) => ({ value, label })),
  ];

  const manufacturerOptions = [
    { label: "All manufacturers", value: "all" },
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

  const signals = allSignals.filter((signal) => {
    const matchesLocation =
      selectedLocation === "all" || signal.location?.id === selectedLocation;

    const matchesManufacturer =
      selectedManufacturer === "all" ||
      signal.productFamily.manufacturer.id === selectedManufacturer;

    const matchesStatus =
      selectedStatus === "all" || signal.actionStatus === selectedStatus;

    return matchesLocation && matchesManufacturer && matchesStatus;
  });

  const atRiskFamilies = signals.filter(
    (signal) => signal.severity !== "Healthy"
  ).length;

  const openActions = signals.filter(
    (signal) => signal.actionStatus === "open"
  ).length;

  const inReviewActions = signals.filter(
    (signal) => signal.actionStatus === "in_review"
  ).length;

  const approvedActions = signals.filter(
    (signal) => signal.actionStatus === "approved"
  ).length;

  const openTransfers = signals.filter(
    (signal) => signal.transferStatus === "open"
  ).length;

  const inReviewTransfers = signals.filter(
    (signal) => signal.transferStatus === "in_review"
  ).length;

  const approvedTransfers = signals.filter(
    (signal) => signal.transferStatus === "approved"
  ).length;

  return (
    <DashboardShell>
      <DashboardHeader
        title="Company Overview"
        subtitle="Company-wide reorder and transfer decision surface ranked by days of supply."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <FilterBar
          locationOptions={locationOptions}
          manufacturerOptions={manufacturerOptions}
          statusOptions={statusOptions}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">At-Risk Families</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {atRiskFamilies}
            </p>
            <p className="mt-1 text-sm text-slate-600">Below target DOS</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Actions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {openActions}
            </p>
            <p className="mt-1 text-sm text-slate-600">Ready for review</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Actions In Review</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {inReviewActions}
            </p>
            <p className="mt-1 text-sm text-slate-600">Pending decision</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Approved Actions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {approvedActions}
            </p>
            <p className="mt-1 text-sm text-slate-600">Completed reorder actions</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Transfers</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {openTransfers}
            </p>
            <p className="mt-1 text-sm text-slate-600">Awaiting transfer review</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Transfers In Review</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {inReviewTransfers}
            </p>
            <p className="mt-1 text-sm text-slate-600">Transfer decisions in process</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Approved Transfers</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {approvedTransfers}
            </p>
            <p className="mt-1 text-sm text-slate-600">Completed transfer approvals</p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Family Risk Leaderboard
            </h2>
            <p className="text-sm text-slate-600">
              Sorted by lowest days of supply first
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Family</th>
                  <th className="px-5 py-3 font-semibold">Manufacturer</th>
                  <th className="px-5 py-3 font-semibold">Available Qty</th>
                  <th className="px-5 py-3 font-semibold">Daily Forecast</th>
                  <th className="px-5 py-3 font-semibold">DOS</th>
                  <th className="px-5 py-3 font-semibold">Trend</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Action Status</th>
                  <th className="px-5 py-3 font-semibold">Transfer Status</th>
                  <th className="px-5 py-3 font-semibold">Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {signals.map((signal) => (
                  <tr key={signal.id} className="border-t border-slate-200">
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {signal.productFamily.name}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.productFamily.manufacturer.name}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.availableQty.toLocaleString()} gal eq
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.dailyForecast.toLocaleString()} gal eq/day
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {signal.daysOfSupply.toFixed(1)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{signal.trend}</td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.location?.name ?? "Company-wide"}
                    </td>
                    <td className="px-5 py-4">
                      {signal.actionStatus === "approved" ? (
                        <StatusBadge variant="approved">Approved</StatusBadge>
                      ) : signal.actionStatus === "in_review" ? (
                        <StatusBadge variant="review">In Review</StatusBadge>
                      ) : (
                        <StatusBadge variant="open">Open</StatusBadge>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {signal.transferStatus === "approved" ? (
                        <StatusBadge variant="approved">Approved</StatusBadge>
                      ) : signal.transferStatus === "in_review" ? (
                        <StatusBadge variant="review">In Review</StatusBadge>
                      ) : signal.transferStatus === "rejected" ? (
                        <StatusBadge variant="disabled">Rejected</StatusBadge>
                      ) : (
                        <StatusBadge variant="open">Open</StatusBadge>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <PrimaryButton type="button">
                        {signal.suggestedAction}
                      </PrimaryButton>
                    </td>
                  </tr>
                ))}

                {signals.length === 0 ? (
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