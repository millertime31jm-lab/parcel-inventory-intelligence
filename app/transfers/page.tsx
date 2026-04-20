import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { prisma } from "@/lib/db/prisma";

type TransferCandidate = {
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
        ? Math.round(Math.min(estimatedExcessDays * highest.dailyForecast, highest.availableQty * 0.25))
        : Math.round(Math.min(spread * lowest.dailyForecast * 0.2, highest.availableQty * 0.15));

    if (suggestedQty <= 0) continue;

    candidates.push({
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
          ? "High DOS imbalance across locations suggests internal rebalancing opportunity."
          : "Moderate DOS imbalance suggests transfer review before reorder.",
    });
  }

  candidates.sort((a, b) => b.spread - a.spread);

  const highPriority = candidates.filter((c) => c.spread >= 20).length;
  const avgSpread =
    candidates.length > 0
      ? (candidates.reduce((sum, c) => sum + c.spread, 0) / candidates.length).toFixed(1)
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
              {candidates.length}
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
                  <th className="px-5 py-3 font-semibold">Retailer</th>
                  <th className="px-5 py-3 font-semibold">Family</th>
                  <th className="px-5 py-3 font-semibold">Manufacturer</th>
                  <th className="px-5 py-3 font-semibold">From</th>
                  <th className="px-5 py-3 font-semibold">To</th>
                  <th className="px-5 py-3 font-semibold">From DOS</th>
                  <th className="px-5 py-3 font-semibold">To DOS</th>
                  <th className="px-5 py-3 font-semibold">Spread</th>
                  <th className="px-5 py-3 font-semibold">Suggested Qty</th>
                  <th className="px-5 py-3 font-semibold">Rationale</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((candidate, index) => (
                  <tr key={`${candidate.productFamily}-${candidate.fromLocation}-${candidate.toLocation}-${index}`} className="border-t border-slate-200">
                    <td className="px-5 py-4 text-slate-700">
                      {candidate.retailerName}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {candidate.productFamily}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {candidate.manufacturer}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {candidate.fromLocation}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {candidate.toLocation}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {candidate.fromDos.toFixed(1)}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {candidate.toDos.toFixed(1)}
                    </td>
                    <td className="px-5 py-4">
                      {candidate.spread >= 20 ? (
                        <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                          {candidate.spread.toFixed(1)} days
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                          {candidate.spread.toFixed(1)} days
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {candidate.suggestedQty.toLocaleString()} gal eq
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {candidate.rationale}
                    </td>
                    <td className="px-5 py-4">
                      <button className="inline-flex min-w-[120px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800">
                        Review transfer
                      </button>
                    </td>
                  </tr>
                ))}

                {candidates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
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