import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function ActionsPage() {
  const actionableSignals = await prisma.reorderSignal.findMany({
    where: {
      suggestedAction: {
        not: "Monitor",
      },
    },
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

  return (
    <DashboardShell>
      <DashboardHeader
        title="Action Center"
        subtitle="Review and prioritize recommended actions based on days-of-supply risk."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Recommendations</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {actionableSignals.length}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Active review queue
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Most Urgent DOS</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {actionableSignals.length > 0
                ? actionableSignals[0].daysOfSupply.toFixed(1)
                : "N/A"}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Lowest days of supply in queue
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Retailers Impacted</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {new Set(actionableSignals.map((signal) => signal.retailerId)).size}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Distinct retailers in queue
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Recommended Actions
            </h2>
            <p className="text-sm text-slate-600">
              Ranked by lowest days of supply first
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Retailer</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Family</th>
                  <th className="px-5 py-3 font-semibold">Manufacturer</th>
                  <th className="px-5 py-3 font-semibold">DOS</th>
                  <th className="px-5 py-3 font-semibold">Severity</th>
                  <th className="px-5 py-3 font-semibold">Suggested Action</th>
                  <th className="px-5 py-3 font-semibold">Approve</th>
                  <th className="px-5 py-3 font-semibold">Escalate</th>
                </tr>
              </thead>
              <tbody>
                {actionableSignals.map((signal) => (
                  <tr key={signal.id} className="border-t border-slate-200">
                    <td className="px-5 py-4 text-slate-700">
                      {signal.retailer.name}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.location?.name ?? "Company-wide"}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {signal.productFamily.name}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.productFamily.manufacturer.name}
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {signal.daysOfSupply.toFixed(1)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.severity}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {signal.suggestedAction}
                    </td>
                    <td className="px-5 py-4">
                      <button className="inline-flex min-w-[100px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800">
                        Approve
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <button className="inline-flex min-w-[100px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
                        Review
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