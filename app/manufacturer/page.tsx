import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { prisma } from "@/lib/db/prisma";
import { primaryBlueActionClasses } from "@/lib/button-styles";
import {
  buildManufacturerPortalRow,
  getViewerDisplayName,
} from "@/lib/manufacturer-portal";
import { getViewerContext } from "@/lib/viewer-context";

type SearchParams = Promise<{
  retailer?: string;
  family?: string;
  trend?: "all" | "Rising" | "Stable" | "Softening";
  opportunity?: "all" | "Defend" | "Expand" | "Recover" | "Monitor";
}>;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100000 ? 0 : 1,
    notation: value >= 100000 ? "compact" : "standard",
  }).format(value);
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value >= 10 ? 0 : 1,
  }).format(value);
}

export default async function ManufacturerPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const viewer = await getViewerContext();

  if (viewer.role !== "manufacturer" || !viewer.manufacturerName) {
    redirect("/company");
  }

  const params = await searchParams;
  const selectedRetailer = params.retailer ?? "all";
  const selectedFamily = params.family ?? "all";
  const selectedTrend = params.trend ?? "all";
  const selectedOpportunity = params.opportunity ?? "all";

  const permissions = await prisma.sharingPermission.findMany({
    where: {
      status: "on",
      manufacturer: {
        name: viewer.manufacturerName,
      },
    },
    include: {
      retailer: true,
      manufacturer: true,
      productFamily: {
        include: {
          signals: {
            include: {
              productFamily: {
                include: {
                  manufacturer: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const rows = permissions.map((permission) =>
    buildManufacturerPortalRow({
      retailerId: permission.retailerId,
      retailerName: permission.retailer.name,
      familyId: permission.productFamilyId,
      familyName: permission.productFamily.name,
      sharingStatus: permission.status === "on" ? "On" : "Off",
      viewerManufacturerName: getViewerDisplayName(viewer.manufacturerName),
      signals: permission.productFamily.signals.filter(
        (signal) => signal.retailerId === permission.retailerId
      ),
    })
  );

  const retailerOptions = Array.from(
    new Map(rows.map((row) => [row.retailerId, row.retailerName])).entries()
  ).map(([value, label]) => ({ value, label }));
  const familyOptions = Array.from(
    new Map(rows.map((row) => [row.familyId, row.familyName])).entries()
  ).map(([value, label]) => ({ value, label }));

  const filteredRows = rows.filter((row) => {
    const matchesRetailer =
      selectedRetailer === "all" || row.retailerId === selectedRetailer;
    const matchesFamily = selectedFamily === "all" || row.familyId === selectedFamily;
    const matchesTrend = selectedTrend === "all" || row.shareTrend === selectedTrend;
    const matchesOpportunity =
      selectedOpportunity === "all" || row.opportunity === selectedOpportunity;

    return matchesRetailer && matchesFamily && matchesTrend && matchesOpportunity;
  });

  const enabledFamilies = filteredRows.length;
  const yourShareOfWallet =
    filteredRows.reduce((sum, row) => sum + row.yourValue, 0) /
    Math.max(filteredRows.reduce((sum, row) => sum + row.familyValue, 0), 1);
  const shareTrend = (() => {
    const rising = filteredRows.filter((row) => row.shareTrend === "Rising").length;
    const softening = filteredRows.filter((row) => row.shareTrend === "Softening").length;
    if (rising > softening) return "Rising";
    if (softening > rising) return "Softening";
    return "Stable";
  })();
  const potentialOpportunity = filteredRows.reduce(
    (sum, row) => sum + row.potentialValue,
    0
  );

  return (
    <DashboardShell>
      <DashboardHeader
        title="Manufacturer Portal"
        subtitle="Company-level retailer-approved family signals and wallet position."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="mb-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <form className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_1fr_auto_auto] md:items-end">
            <div>
              <label
                htmlFor="retailer"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Retailer
              </label>
              <select
                id="retailer"
                name="retailer"
                defaultValue={selectedRetailer}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All retailers</option>
                {retailerOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="family"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Family
              </label>
              <select
                id="family"
                name="family"
                defaultValue={selectedFamily}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All families</option>
                {familyOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="trend"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Trend
              </label>
              <select
                id="trend"
                name="trend"
                defaultValue={selectedTrend}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All trends</option>
                <option value="Rising">Rising</option>
                <option value="Stable">Stable</option>
                <option value="Softening">Softening</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="opportunity"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Opportunity
              </label>
              <select
                id="opportunity"
                name="opportunity"
                defaultValue={selectedOpportunity}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All signals</option>
                <option value="Defend">Defend</option>
                <option value="Expand">Expand</option>
                <option value="Recover">Recover</option>
                <option value="Monitor">Monitor</option>
              </select>
            </div>

            <button
              type="submit"
              className={primaryBlueActionClasses(
                "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold"
              )}
            >
              Apply filters
            </button>

            <Link
              href="/manufacturer"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset
            </Link>
          </form>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Enabled Families</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {enabledFamilies}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Retailer-approved families visible to {getViewerDisplayName(viewer.manufacturerName)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Your Share of Wallet</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {formatPercent(yourShareOfWallet)}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Across the approved company-level family set
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Share Trend</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {shareTrend}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Direction across approved family positions
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Potential Opportunity</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {formatCurrency(potentialOpportunity)}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Wallet not currently owned by your company
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Approved Family Signals
            </h2>
            <p className="text-sm text-slate-600">
              Company-level only. Recent depletion reflects a trailing 30-day view of your approved products, while competitor detail stays at manufacturer level.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Retailer</th>
                  <th className="px-5 py-3 font-semibold">Family</th>
                  <th className="px-5 py-3 font-semibold">Your Share</th>
                  <th className="px-5 py-3 font-semibold">Family Value</th>
                  <th className="px-5 py-3 font-semibold">Your On-Hand</th>
                  <th className="px-5 py-3 font-semibold">Your Ordered</th>
                  <th className="px-5 py-3 font-semibold">Recent Depletion</th>
                  <th className="px-5 py-3 font-semibold">Depletion Rate</th>
                  <th className="px-5 py-3 font-semibold">Share Trend</th>
                  <th className="px-5 py-3 font-semibold">Potential</th>
                  <th className="px-5 py-3 font-semibold">Competition</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={`${row.retailerId}-${row.familyId}`} className="border-t border-slate-200 align-top">
                    <td className="px-5 py-4 text-slate-700">{row.retailerName}</td>
                    <td className="px-5 py-4 font-medium text-slate-900">{row.familyName}</td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatPercent(row.yourShareOfWallet)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatCurrency(row.yourValue)}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {formatCurrency(row.familyValue)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(row.yourOnHandValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(row.yourOnHandQty)} units
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(row.yourOrderedValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(row.yourOrderedQty)} units
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(row.recentDepletionValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(row.recentDepletionQty)} units / 30d
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(row.depletionRateValue)}/day
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(row.depletionRateQty)} units / day
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{row.shareTrend}</td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(row.potentialValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">{row.opportunity}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="space-y-1">
                        {row.competition.map((competitor) => (
                          <div key={competitor.manufacturerName}>
                            <span className="font-medium text-slate-900">
                              {competitor.manufacturerName}
                            </span>{" "}
                            <span>
                              {formatPercent(competitor.shareOfWallet)} | {competitor.trend}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/manufacturer/${row.familyId}?retailerId=${row.retailerId}`}
                        className={primaryBlueActionClasses(
                          "inline-flex min-w-[110px] items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition"
                        )}
                      >
                        View detail
                      </Link>
                    </td>
                  </tr>
                ))}

                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No enabled family records match the current manufacturer filters.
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
