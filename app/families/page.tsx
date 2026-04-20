import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function FamiliesPage() {
  const signals = await prisma.reorderSignal.findMany({
    include: {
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

  return (
    <DashboardShell>
      <DashboardHeader
        title="Product Families"
        subtitle="Family-level planning view for reorder timing, transfer review, and sourcing context."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Family Planning Table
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
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Available Qty</th>
                  <th className="px-5 py-3 font-semibold">Daily Forecast</th>
                  <th className="px-5 py-3 font-semibold">DOS</th>
                  <th className="px-5 py-3 font-semibold">Severity</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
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
                      {signal.productFamily.category}
                    </td>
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
                    <td className="px-5 py-4 text-slate-700">
                      {signal.severity}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/families/${signal.productFamily.id}`}
                        className="inline-flex min-w-[120px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white !text-white shadow-sm transition hover:bg-blue-800 hover:text-white visited:!text-white"
                      >
                        View detail
                      </Link>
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