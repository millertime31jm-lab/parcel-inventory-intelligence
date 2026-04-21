import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  buildFamilyDetailMetrics,
  getDetailManufacturerColors,
} from "@/lib/families/detailMetrics";
import {
  buildFamilyTrendPoints,
  buildProductLineTrendSummaries,
  buildProductMigrationSeries,
} from "@/lib/families/trends";
import {
  FamilyManufacturerShareChart,
  FamilyProductMigrationChart,
} from "@/components/families/family-detail-charts";
import { primaryBlueActionClasses } from "@/lib/button-styles";

type SearchParams = Promise<{
  sort?: "location" | "manufacturer" | "trend";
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

function strategicSignalClasses(signal: string) {
  switch (signal) {
    case "At Risk":
      return "bg-amber-100 text-amber-800";
    case "Overweight":
      return "bg-orange-100 text-orange-700";
    case "Concentrated":
      return "bg-slate-200 text-slate-700";
    case "Fragmented":
      return "bg-sky-100 text-sky-700";
    case "White Space":
      return "bg-indigo-100 text-indigo-700";
    case "Balanced":
    default:
      return "bg-emerald-100 text-emerald-700";
  }
}

export default async function FamilyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const query = await searchParams;
  const sortBy = query.sort ?? "location";

  const family = await prisma.productFamily.findUnique({
    where: { id },
    include: {
      signals: {
        include: {
          location: true,
          productFamily: {
            include: {
              manufacturer: true,
            },
          },
        },
      },
    },
  });

  if (!family) {
    notFound();
  }

  const detailMetrics = buildFamilyDetailMetrics(family.id, family.signals);
  const trendPoints = buildFamilyTrendPoints({
    familyId: family.id,
    familyName: family.name,
    manufacturerPositions: detailMetrics.manufacturerPositions,
  });
  const productMigrationSeries = buildProductMigrationSeries(trendPoints);
  const productLineSummaries = buildProductLineTrendSummaries(trendPoints);
  const manufacturerColors = getDetailManufacturerColors(
    detailMetrics.manufacturerPositions
  );
  const migrationColors = trendPoints.reduce<Record<string, string>>((acc, point, index) => {
    const palette = [
      "#1d4ed8",
      "#0f766e",
      "#b45309",
      "#7c3aed",
      "#be123c",
      "#475569",
      "#0284c7",
      "#059669",
    ];
    if (!acc[point.productLineName]) {
      acc[point.productLineName] = palette[index % palette.length];
    }
    return acc;
  }, {});

  const sourcingRows = [...detailMetrics.sourcingRows].sort((a, b) => {
    if (sortBy === "manufacturer") {
      if (a.manufacturerName !== b.manufacturerName) {
        return a.manufacturerName.localeCompare(b.manufacturerName);
      }
      return a.locationName.localeCompare(b.locationName);
    }

    if (sortBy === "trend") {
      const trendRank = { Rising: 0, Stable: 1, Softening: 2 };
      if (trendRank[a.trend] !== trendRank[b.trend]) {
        return trendRank[a.trend] - trendRank[b.trend];
      }
      return b.shareWithinFamily - a.shareWithinFamily;
    }

    if (a.locationName !== b.locationName) {
      return a.locationName.localeCompare(b.locationName);
    }

    return a.manufacturerName.localeCompare(b.manufacturerName);
  });

  return (
    <DashboardShell>
      <DashboardHeader
        title={family.name}
        subtitle="Sourcing-oriented family detail with manufacturer position, product-line migration, and location-level sourcing context."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Family Inventory Value</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {formatCurrency(detailMetrics.familyInventoryValue)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Active Manufacturers</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {detailMetrics.activeManufacturers}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Top Manufacturer Share</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {formatPercent(detailMetrics.topManufacturerShare)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Strategic Signal</p>
            <div className="mt-3">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${strategicSignalClasses(
                  detailMetrics.strategicSignal
                )}`}
              >
                {detailMetrics.strategicSignal}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <div className="border-b border-slate-300 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Manufacturer Position
              </h2>
              <p className="text-sm text-slate-600">
                Current share of family wallet across active suppliers.
              </p>
            </div>

            <div className="pt-4">
              <FamilyManufacturerShareChart
                data={detailMetrics.manufacturerPositions}
                colors={manufacturerColors}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white shadow-sm">
            <div className="border-b border-slate-300 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Manufacturer Summary
              </h2>
              <p className="text-sm text-slate-600">
                Wallet position, supplier concentration, and product breadth inside this family.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-700">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Manufacturer</th>
                    <th className="px-5 py-3 font-semibold">Inventory Value</th>
                    <th className="px-5 py-3 font-semibold">Share of Family Wallet</th>
                    <th className="px-5 py-3 font-semibold">Product Count</th>
                  </tr>
                </thead>
                <tbody>
                  {detailMetrics.manufacturerPositions.map((manufacturer) => (
                    <tr
                      key={manufacturer.manufacturerId}
                      className="border-t border-slate-200"
                    >
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {manufacturer.manufacturerName}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {formatCurrency(manufacturer.inventoryValue)}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {formatPercent(manufacturer.shareOfFamilyWallet)}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {manufacturer.productCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <div className="border-b border-slate-300 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Product Migration Within Family
            </h2>
            <p className="text-sm text-slate-600">
              Share-of-wallet trend by product line. This is the sourcing story inside the family, not just the family total.
            </p>
          </div>

          <div className="pt-5">
            <FamilyProductMigrationChart
              data={productMigrationSeries}
              colors={migrationColors}
            />
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {productLineSummaries.slice(0, 6).map((summary) => (
              <div
                key={`${summary.manufacturerName}-${summary.productLineName}`}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {summary.productLineName}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">
                  {summary.manufacturerName}
                </p>
                <p className="mt-3 text-sm text-slate-700">
                  {formatPercent(summary.latestShareOfFamilyWallet)} of family wallet
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {summary.trend}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Product Sourcing Table
                </h2>
                <p className="text-sm text-slate-600">
                  Product and package sourcing detail across locations, ordered for sourcing review.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/families/${family.id}?sort=location`}
                  className={
                    sortBy === "location"
                      ? primaryBlueActionClasses(
                          "rounded-lg px-3 py-2 text-xs font-semibold"
                        )
                      : "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  }
                >
                  Sort by Location
                </Link>
                <Link
                  href={`/families/${family.id}?sort=manufacturer`}
                  className={
                    sortBy === "manufacturer"
                      ? primaryBlueActionClasses(
                          "rounded-lg px-3 py-2 text-xs font-semibold"
                        )
                      : "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  }
                >
                  Sort by Manufacturer
                </Link>
                <Link
                  href={`/families/${family.id}?sort=trend`}
                  className={
                    sortBy === "trend"
                      ? primaryBlueActionClasses(
                          "rounded-lg px-3 py-2 text-xs font-semibold"
                        )
                      : "rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  }
                >
                  Sort by Trend
                </Link>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Manufacturer</th>
                  <th className="px-5 py-3 font-semibold">Brand / Product Line</th>
                  <th className="px-5 py-3 font-semibold">Package Size</th>
                  <th className="px-5 py-3 font-semibold">On-Hand Qty</th>
                  <th className="px-5 py-3 font-semibold">On-Hand Value</th>
                  <th className="px-5 py-3 font-semibold">Trend</th>
                  <th className="px-5 py-3 font-semibold">Share Within Family</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {sourcingRows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200">
                    <td className="px-5 py-4 text-slate-700">
                      {row.locationName}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {row.manufacturerName}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {row.brandOrProductLine}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {row.packageSize ?? "N/A"}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {row.onHandQty.toLocaleString()}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {formatCurrency(row.onHandValue)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          row.trend === "Rising"
                            ? "bg-emerald-100 text-emerald-700"
                            : row.trend === "Softening"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {row.trend}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {formatPercent(row.shareWithinFamily)}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href="/actions"
                        className={primaryBlueActionClasses(
                          "inline-flex min-w-[96px] items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition"
                        )}
                      >
                        Review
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
