import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function ManufacturerPage() {
  const permissions = await prisma.sharingPermission.findMany({
    where: {
      status: "on",
    },
    include: {
      retailer: true,
      manufacturer: true,
      productFamily: {
        include: {
          signals: {
            include: {
              location: true,
            },
            orderBy: {
              daysOfSupply: "asc",
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const visibleFamilies = permissions.length;
  const visibleRetailers = new Set(permissions.map((p) => p.retailerId)).size;
  const visibleManufacturers = new Set(
    permissions.map((p) => p.manufacturerId)
  ).size;

  return (
    <DashboardShell>
      <DashboardHeader
        title="Manufacturer Portal"
        subtitle="Retailer-approved family-level planning signals for manufacturer visibility."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Visible Families</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {visibleFamilies}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Product families approved for sharing
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Retailers Participating</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {visibleRetailers}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Retailers currently sharing demand signals
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Manufacturers Enabled</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {visibleManufacturers}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Manufacturers receiving approved visibility
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Approved Planning Signals
            </h2>
            <p className="text-sm text-slate-600">
              Read-only demand outlook for enabled product families
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Retailer</th>
                  <th className="px-5 py-3 font-semibold">Manufacturer</th>
                  <th className="px-5 py-3 font-semibold">Product Family</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Lowest DOS</th>
                  <th className="px-5 py-3 font-semibold">Top Location</th>
                  <th className="px-5 py-3 font-semibold">Planning Signal</th>
                </tr>
              </thead>
              <tbody>
                {permissions.map((permission) => {
                  const lowestSignal = permission.productFamily.signals[0];

                  return (
                    <tr key={permission.id} className="border-t border-slate-200">
                      <td className="px-5 py-4 text-slate-700">
                        {permission.retailer.name}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {permission.manufacturer.name}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {permission.productFamily.name}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {permission.status}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {lowestSignal
                          ? lowestSignal.daysOfSupply.toFixed(1)
                          : "N/A"}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {lowestSignal?.location?.name ?? "Company-wide"}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex min-w-[140px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm">
                          {lowestSignal?.suggestedAction ?? "Monitor"}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {permissions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No manufacturer sharing permissions are currently enabled.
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