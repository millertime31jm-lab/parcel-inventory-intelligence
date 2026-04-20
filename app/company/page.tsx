import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function CompanyOverviewPage() {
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
    orderBy: {
      daysOfSupply: "asc",
    },
  });

  const atRiskFamilies = signals.filter(
    (signal) => signal.severity !== "Healthy"
  ).length;

  const openActions = signals.filter(
    (signal) => signal.suggestedAction !== "Monitor"
  ).length;

  const transferOpportunities = 6;
  const freshnessCoverage = "96%";

  return (
    <DashboardShell>
      <DashboardHeader
        title="Company Overview"
        subtitle="Company-wide reorder and transfer decision surface ranked by days of supply."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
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
            <p className="mt-1 text-sm text-slate-600">Pending review</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Transfer Opportunities</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {transferOpportunities}
            </p>
            <p className="mt-1 text-sm text-slate-600">Intra-retailer only</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Freshness Coverage</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {freshnessCoverage}
            </p>
            <p className="mt-1 text-sm text-slate-600">Last 24 hours</p>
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
                      <button className="inline-flex min-w-[120px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800">
                        {signal.suggestedAction}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}