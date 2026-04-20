import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function FamilyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const family = await prisma.productFamily.findUnique({
    where: { id },
    include: {
      manufacturer: true,
      signals: {
        include: {
          location: true,
          retailer: true,
        },
        orderBy: {
          daysOfSupply: "asc",
        },
      },
    },
  });

  if (!family) {
    notFound();
  }

  return (
    <DashboardShell>
      <DashboardHeader
        title={family.name}
        subtitle={`Family-level planning view for ${family.manufacturer.name}.`}
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Manufacturer</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {family.manufacturer.name}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Category</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {family.category}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Tracked Signals</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {family.signals.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Lowest DOS</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {family.signals.length > 0
                ? family.signals[0].daysOfSupply.toFixed(1)
                : "N/A"}
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Location Distribution
            </h2>
            <p className="text-sm text-slate-600">
              Planning context by location
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Available Qty</th>
                  <th className="px-5 py-3 font-semibold">Daily Forecast</th>
                  <th className="px-5 py-3 font-semibold">DOS</th>
                  <th className="px-5 py-3 font-semibold">Trend</th>
                  <th className="px-5 py-3 font-semibold">Severity</th>
                  <th className="px-5 py-3 font-semibold">Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {family.signals.map((signal) => (
                  <tr key={signal.id} className="border-t border-slate-200">
                    <td className="px-5 py-4 text-slate-700">
                      {signal.location?.name ?? "Company-wide"}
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
                      {signal.severity}
                    </td>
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