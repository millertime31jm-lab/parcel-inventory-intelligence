import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function LocationsPage() {
  const locations = await prisma.location.findMany({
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
    orderBy: {
      name: "asc",
    },
  });

  return (
    <DashboardShell>
      <DashboardHeader
        title="Locations"
        subtitle="Location-level view for inventory risk, depletion context, and reorder timing."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Location Overview
            </h2>
            <p className="text-sm text-slate-600">
              Click into a location for more detailed planning context
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Retailer</th>
                  <th className="px-5 py-3 font-semibold">Region</th>
                  <th className="px-5 py-3 font-semibold">Signals</th>
                  <th className="px-5 py-3 font-semibold">Lowest DOS</th>
                  <th className="px-5 py-3 font-semibold">Most At-Risk Family</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((location) => {
                  const lowestSignal = location.signals[0];

                  return (
                    <tr key={location.id} className="border-t border-slate-200">
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {location.name}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {location.retailer.name}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {location.region ?? "N/A"}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {location.signals.length}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {lowestSignal ? lowestSignal.daysOfSupply.toFixed(1) : "N/A"}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {lowestSignal ? lowestSignal.productFamily.name : "N/A"}
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/locations/${location.id}`}
                          className="inline-flex min-w-[120px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"
                        >
                          View detail
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}