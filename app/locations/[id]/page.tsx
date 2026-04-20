import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function LocationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const location = await prisma.location.findUnique({
    where: { id },
    include: {
      retailer: true,
      signals: {
        include: {
          productFamily: {
            include: {
              manufacturer: true,
            },
          },
        },
        orderBy: {
          daysOfSupply: "asc",
        },
      },
    },
  });

  if (!location) {
    notFound();
  }

  const atRiskSignals = location.signals.filter(
    (signal) => signal.severity !== "Healthy"
  ).length;

  const lowestSignal = location.signals[0];

  return (
    <DashboardShell>
      <DashboardHeader
        title={location.name}
        subtitle={`Location-level planning view for ${location.retailer.name}.`}
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Retailer</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {location.retailer.name}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Region</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {location.region ?? "N/A"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Tracked Signals</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {location.signals.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">At-Risk Signals</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {atRiskSignals}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Lowest DOS</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {lowestSignal ? lowestSignal.daysOfSupply.toFixed(1) : "N/A"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {lowestSignal
                ? `${lowestSignal.productFamily.name} is the most constrained family`
                : "No signals available"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Top Suggested Action</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {lowestSignal ? lowestSignal.suggestedAction : "N/A"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {lowestSignal
                ? `${lowestSignal.productFamily.manufacturer.name} / ${lowestSignal.productFamily.name}`
                : "No action available"}
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Location Signal Table
            </h2>
            <p className="text-sm text-slate-600">
              Ranked by lowest days of supply first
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
                  <th className="px-5 py-3 font-semibold">Severity</th>
                  <th className="px-5 py-3 font-semibold">Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {location.signals.map((signal) => (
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
                    <td className="px-5 py-4 text-slate-700">{signal.severity}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex min-w-[120px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm">
                        {signal.suggestedAction}
                      </span>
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