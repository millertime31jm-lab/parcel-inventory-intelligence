import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TransferFilterBar } from "@/components/layout/transfer-filter-bar";
import { prisma } from "@/lib/db/prisma";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  ApproveTransferForm,
  RejectTransferForm,
  ReviewTransferForm,
} from "@/components/ui/transfer-status-forms";

type TransferCandidate = {
  signalId: string;
  retailerName: string;
  productFamily: string;
  manufacturer: string;
  manufacturerId: string;
  fromLocation: string;
  toLocation: string;
  fromDos: number;
  toDos: number;
  spread: number;
  suggestedQty: number;
  rationale: string;
  transferStatus: string;
  priority: "high" | "medium";
};

export default async function TransfersPage({
  searchParams,
}: {
  searchParams: Promise<{
    manufacturer?: string;
    transferStatus?: string;
    priority?: string;
  }>;
}) {
  const params = await searchParams;

  const selectedManufacturer = params.manufacturer ?? "all";
  const selectedTransferStatus = params.transferStatus ?? "all";
  const selectedPriority = params.priority ?? "all";

  const signals = await prisma.reorderSignal.findMany({
    include: {
      retailer: true,
      location: true,
      productFamily: {
        include: {
          manufacturer: true,
        },
      },
    },
    orderBy: [
      { retailer: { name: "asc" } },
      { productFamily: { name: "asc" } },
      { daysOfSupply: "asc" },
    ],
  });

  const grouped = new Map<string, typeof signals>();

  for (const signal of signals) {
    if (!signal.location) continue;

    const key = `${signal.retailerId}::${signal.productFamilyId}`;
    const existing = grouped.get(key) ?? [];
    existing.push(signal);
    grouped.set(key, existing);
  }

  const candidates: TransferCandidate[] = [];

  for (const group of grouped.values()) {
    if (group.length < 2) continue;

    const sorted = [...group].sort((a, b) => a.daysOfSupply - b.daysOfSupply);
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];

    const spread = highest.daysOfSupply - lowest.daysOfSupply;

    if (spread < 10) continue;
    if (!lowest.location || !highest.location) continue;

    const estimatedExcessDays = Math.max(highest.daysOfSupply - 35, 0);
    const suggestedQty =
      estimatedExcessDays > 0
        ? Math.round(
            Math.min(
              estimatedExcessDays * highest.dailyForecast,
              highest.availableQty * 0.25
            )
          )
        : Math.round(
            Math.min(
              spread * lowest.dailyForecast * 0.2,
              highest.availableQty * 0.15
            )
          );

    if (suggestedQty <= 0) continue;

    candidates.push({
      signalId: lowest.id,
      retailerName: lowest.retailer.name,
      productFamily: lowest.productFamily.name,
      manufacturer: lowest.productFamily.manufacturer.name,
      manufacturerId: lowest.productFamily.manufacturer.id,
      fromLocation: highest.location.name,
      toLocation: lowest.location.name,
      fromDos: highest.daysOfSupply,
      toDos: lowest.daysOfSupply,
      spread,
      suggestedQty,
      rationale:
        spread >= 20
          ? "High DOS imbalance suggests internal rebalancing."
          : "Moderate DOS imbalance suggests transfer review.",
      transferStatus: lowest.transferStatus,
      priority: spread >= 20 ? "high" : "medium",
    });
  }

  candidates.sort((a, b) => b.spread - a.spread);

  const manufacturerOptions = [
    { label: "All manufacturers", value: "all" },
    ...Array.from(
      new Map(candidates.map((candidate) => [candidate.manufacturerId, candidate.manufacturer])).entries()
    ).map(([value, label]) => ({ value, label })),
  ];

  const statusOptions = [
    { label: "All statuses", value: "all" },
    { label: "Open", value: "open" },
    { label: "In Review", value: "in_review" },
    { label: "Approved", value: "approved" },
    { label: "Rejected", value: "rejected" },
  ];

  const priorityOptions = [
    { label: "All", value: "all" },
    { label: "High", value: "high" },
    { label: "Medium", value: "medium" },
  ];

  const filteredCandidates = candidates.filter((candidate) => {
    const matchesManufacturer =
      selectedManufacturer === "all" ||
      candidate.manufacturerId === selectedManufacturer;

    const matchesTransferStatus =
      selectedTransferStatus === "all" ||
      candidate.transferStatus === selectedTransferStatus;

    const matchesPriority =
      selectedPriority === "all" || candidate.priority === selectedPriority;

    return matchesManufacturer && matchesTransferStatus && matchesPriority;
  });

  const activeCandidates = filteredCandidates.filter(
    (candidate) =>
      candidate.transferStatus !== "approved" &&
      candidate.transferStatus !== "rejected"
  );

  const highPriority = activeCandidates.filter(
    (candidate) => candidate.priority === "high"
  ).length;

  const avgSpread =
    activeCandidates.length > 0
      ? (
          activeCandidates.reduce((sum, candidate) => sum + candidate.spread, 0) /
          activeCandidates.length
        ).toFixed(1)
      : "0.0";

  return (
    <DashboardShell>
      <DashboardHeader
        title="Transfers"
        subtitle="Heuristic transfer review for same-retailer location balancing."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <TransferFilterBar
          manufacturerOptions={manufacturerOptions}
          statusOptions={statusOptions}
          priorityOptions={priorityOptions}
        />

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Transfer Candidates</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {activeCandidates.length}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Visible opportunities after filters
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">High Priority</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {highPriority}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              DOS spread of 20+ days
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Average DOS Spread</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {avgSpread}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Average imbalance across visible pairs
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Transfer Review Queue
            </h2>
            <p className="text-sm text-slate-600">
              Ranked by largest days-of-supply spread first
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Retailer</th>
                  <th className="px-4 py-3 font-semibold">Family</th>
                  <th className="px-4 py-3 font-semibold">Manufacturer</th>
                  <th className="px-4 py-3 font-semibold">Route</th>
                  <th className="px-4 py-3 font-semibold">DOS Shift</th>
                  <th className="px-4 py-3 font-semibold">Spread</th>
                  <th className="px-4 py-3 font-semibold">Suggested Qty</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Rationale</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {activeCandidates.map((candidate, index) => (
                  <tr
                    key={`${candidate.productFamily}-${candidate.fromLocation}-${candidate.toLocation}-${index}`}
                    className="border-t border-slate-200 align-top"
                  >
                    <td className="px-4 py-4 text-slate-700">
                      {candidate.retailerName}
                    </td>
                    <td className="px-4 py-4 font-medium text-slate-900">
                      {candidate.productFamily}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {candidate.manufacturer}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {candidate.fromLocation} → {candidate.toLocation}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <div>
                        {candidate.fromDos.toFixed(1)} → {candidate.toDos.toFixed(1)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {candidate.spread >= 20 ? (
                        <StatusBadge variant="warning">
                          {candidate.spread.toFixed(1)} days
                        </StatusBadge>
                      ) : (
                        <StatusBadge variant="neutral">
                          {candidate.spread.toFixed(1)} days
                        </StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {candidate.suggestedQty.toLocaleString()} gal eq
                    </td>
                    <td className="px-4 py-4">
                      {candidate.transferStatus === "in_review" ? (
                        <StatusBadge variant="review">In Review</StatusBadge>
                      ) : (
                        <StatusBadge variant="open">Open</StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {candidate.priority === "high" ? (
                        <StatusBadge variant="warning">High</StatusBadge>
                      ) : (
                        <StatusBadge variant="neutral">Medium</StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <div className="max-w-[220px] leading-6">
                        {candidate.rationale}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex min-w-[120px] flex-col gap-2">
                        <ApproveTransferForm signalId={candidate.signalId} />
                        <ReviewTransferForm signalId={candidate.signalId} />
                        <RejectTransferForm signalId={candidate.signalId} />
                      </div>
                    </td>
                  </tr>
                ))}

                {activeCandidates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No transfer candidates match the selected filters.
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