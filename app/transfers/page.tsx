import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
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
  fromLocation: string;
  toLocation: string;
  fromDos: number;
  toDos: number;
  spread: number;
  suggestedQty: number;
  rationale: string;
  transferStatus: string;
};

export default async function TransfersPage() {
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
    });
  }

  candidates.sort((a, b) => b.spread - a.spread);

  const activeCandidates = candidates.filter(
    (c) => c.transferStatus !== "approved" && c.transferStatus !== "rejected"
  );

  const highPriority = activeCandidates.filter((c) => c.spread >= 20).length;
  const avgSpread =
    activeCandidates.length > 0
      ? (
          activeCandidates.reduce((sum, c) => sum + c.spread, 0) /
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
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Transfer Candidates</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {activeCandidates.length}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Same-retailer opportunities detected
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
              Average imbalance across candidate pairs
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
                      <div>{candidate.fromDos.toFixed(1)} → {candidate.toDos.toFixed(1)}</div>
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
                      colSpan={10}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No transfer candidates detected under current heuristic rules.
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