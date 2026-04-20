import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PermissionToggleForm } from "@/components/ui/permission-toggle-form";

export default async function AdminPage() {
  const permissions = await prisma.sharingPermission.findMany({
    include: {
      retailer: true,
      manufacturer: true,
      productFamily: true,
    },
    orderBy: [
      { retailer: { name: "asc" } },
      { manufacturer: { name: "asc" } },
      { productFamily: { name: "asc" } },
    ],
  });

  const enabledCount = permissions.filter((p) => p.status === "on").length;
  const disabledCount = permissions.filter((p) => p.status !== "on").length;
  const retailersCovered = new Set(permissions.map((p) => p.retailerId)).size;

  return (
    <DashboardShell>
      <DashboardHeader
        title="Admin / Data Health"
        subtitle="Retailer-controlled manufacturer sharing permissions and governance overview."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Enabled Permissions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {enabledCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Product-family sharing rules currently on
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Disabled Permissions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {disabledCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Sharing rules currently off
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Retailers Covered</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {retailersCovered}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Retailers with configured permissions
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Sharing Permissions
            </h2>
            <p className="text-sm text-slate-600">
              Retailer-approved visibility rules by manufacturer and product family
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
                  <th className="px-5 py-3 font-semibold">Start Date</th>
                  <th className="px-5 py-3 font-semibold">End Date</th>
                  <th className="px-5 py-3 font-semibold">Governance Note</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {permissions.map((permission) => (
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
                    <td className="px-5 py-4">
                      {permission.status === "on" ? (
                        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Enabled
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                          Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {permission.startDate
                        ? permission.startDate.toLocaleDateString()
                        : "Not set"}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {permission.endDate
                        ? permission.endDate.toLocaleDateString()
                        : "Not set"}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      Retailer-controlled family-level sharing
                    </td>
                    <td className="px-5 py-4">
                      <PermissionToggleForm
                        permissionId={permission.id}
                        currentStatus={permission.status}
                      />
                    </td>
                  </tr>
                ))}

                {permissions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No sharing permissions configured yet.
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