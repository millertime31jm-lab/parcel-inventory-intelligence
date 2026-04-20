import { prisma } from "@/lib/db/prisma";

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
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-6 py-5">
          <p className="text-sm text-slate-500">
            Parcel Inventory Intelligence
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Company Overview
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Company-wide reorder and transfer decision surface ranked by days of
            supply.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">At-Risk Families</p>
            <p className="mt-2 text-3xl font-semibold">{atRiskFamilies}</p>
            <p className="mt-1 text-sm text-slate-600">Below target DOS</p>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Actions</p>
            <p className="mt-2 text-3xl font-semibold">{openActions}</p>
            <p className="mt-1 text-sm text-slate-600">Pending review</p>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Transfer Opportunities</p>
            <p className="mt-2 text-3xl font-semibold">{transferOpportunities}</p>
            <p className="mt-1 text-sm text-slate-600">Intra-retailer only</p>
          </div>

          <div className="rounded-2xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Freshness Coverage</p>
            <p className="mt-2 text-3xl font-semibold">{freshnessCoverage}</p>
            <p className="mt-1 text-sm text-slate-600">Last 24 hours</p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border bg-white shadow-sm">
          <div className="border-b px-5 py-4">
            <h2 className="text-lg font-semibold">Family Risk Leaderboard</h2>
            <p className="text-sm text-slate-600">
              Sorted by lowest days of supply first
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-medium">Family</th>
                  <th className="px-5 py-3 font-medium">Manufacturer</th>
                  <th className="px-5 py-3 font-medium">Available Qty</th>
                  <th className="px-5 py-3 font-medium">Daily Forecast</th>
                  <th className="px-5 py-3 font-medium">DOS</th>
                  <th className="px-5 py-3 font-medium">Trend</th>
                  <th className="px-5 py-3 font-medium">Location</th>
                  <th className="px-5 py-3 font-medium">Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {signals.map((signal) => (
                  <tr
                    key={signal.id}
                    className="border-t"
                  >
                    <td className="px-5 py-4 font-medium">
                      {signal.productFamily.name}
                    </td>
                    <td className="px-5 py-4">
                      {signal.productFamily.manufacturer.name}
                    </td>
                    <td className="px-5 py-4">
                      {signal.availableQty.toLocaleString()} gal eq
                    </td>
                    <td className="px-5 py-4">
                      {signal.dailyForecast.toLocaleString()} gal eq/day
                    </td>
                    <td className="px-5 py-4">
                      {signal.daysOfSupply.toFixed(1)}
                    </td>
                    <td className="px-5 py-4">{signal.trend}</td>
                    <td className="px-5 py-4">
                      {signal.location?.name ?? "Company-wide"}
                    </td>
                    <td className="px-5 py-4">
                      <button className="rounded-lg border bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800">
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
    </main>
  );
}