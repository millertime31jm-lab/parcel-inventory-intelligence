import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  FamilyManufacturerShareChart,
  FamilyProductMigrationChart,
} from "@/components/families/family-detail-charts";
import { prisma } from "@/lib/db/prisma";
import {
  buildManufacturerFamilyDetail,
  getManufacturerPortalChartColors,
  getViewerDisplayName,
} from "@/lib/manufacturer-portal";
import { getViewerContext } from "@/lib/viewer-context";

type SearchParams = Promise<{
  retailerId?: string;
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

function opportunityClasses(signal: string) {
  switch (signal) {
    case "Defend":
      return "bg-amber-100 text-amber-800";
    case "Expand":
      return "bg-emerald-100 text-emerald-700";
    case "Recover":
      return "bg-orange-100 text-orange-700";
    default:
      return "bg-slate-200 text-slate-700";
  }
}

export default async function ManufacturerFamilyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ familyId: string }>;
  searchParams: SearchParams;
}) {
  const viewer = await getViewerContext();

  if (viewer.role !== "manufacturer" || !viewer.manufacturerName) {
    redirect("/company");
  }

  const { familyId } = await params;
  const query = await searchParams;

  const permissions = await prisma.sharingPermission.findMany({
    where: {
      status: "on",
      productFamilyId: familyId,
      manufacturer: {
        name: viewer.manufacturerName,
      },
    },
    include: {
      retailer: true,
      productFamily: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const permission =
    permissions.find((entry) => entry.retailerId === query.retailerId) ?? permissions[0];

  if (!permission) {
    redirect("/manufacturer");
  }

  const signals = await prisma.reorderSignal.findMany({
    where: {
      retailerId: permission.retailerId,
      productFamilyId: familyId,
    },
    include: {
      productFamily: {
        include: {
          manufacturer: true,
        },
      },
    },
  });

  const viewerDisplayName = getViewerDisplayName(viewer.manufacturerName);
  const detail = buildManufacturerFamilyDetail({
    retailerId: permission.retailerId,
    retailerName: permission.retailer.name,
    familyId,
    familyName: permission.productFamily.name,
    viewerManufacturerName: viewerDisplayName,
    signals,
  });
  const marketChartData = detail.marketStructure.map((entry) => ({
    manufacturerId: entry.manufacturerName,
    manufacturerName: entry.manufacturerName,
    inventoryValue: detail.familyValue * entry.shareOfWallet,
    shareOfFamilyWallet: entry.shareOfWallet,
    productCount: 0,
  }));
  const marketColors = getManufacturerPortalChartColors(
    detail.marketStructure.map((entry) => entry.manufacturerName)
  );
  const yourProductColors = getManufacturerPortalChartColors(
    detail.yourProducts.map((product) => product.productLineName)
  );

  return (
    <DashboardShell>
      <DashboardHeader
        title={`${detail.familyName} Detail`}
        subtitle="Company-level retailer-approved family structure, your product position, and named competitor context."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Link
            href="/manufacturer"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Manufacturer Portal
          </Link>
          <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
            Retailer: {detail.retailerName}
          </div>
          <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
            Viewer: {viewerDisplayName}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Family Wallet</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {formatCurrency(detail.familyValue)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Your Share</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {formatPercent(detail.yourShareOfWallet)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Share Trend</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {detail.yourShareTrend}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Potential Opportunity</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {formatCurrency(detail.potentialValue)}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <div className="border-b border-slate-300 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Market Structure</h2>
              <p className="text-sm text-slate-600">
                Company-level wallet split across your company, named competitors, and Other.
              </p>
            </div>
            <div className="pt-4">
              <FamilyManufacturerShareChart
                data={marketChartData}
                colors={marketColors}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white shadow-sm">
            <div className="border-b border-slate-300 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Market Structure Table</h2>
              <p className="text-sm text-slate-600">
                Named competitor model with viewer-first context and long-tail aggregation.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-700">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Manufacturer</th>
                    <th className="px-5 py-3 font-semibold">Share of Wallet</th>
                    <th className="px-5 py-3 font-semibold">Trend</th>
                    <th className="px-5 py-3 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.marketStructure.map((entry) => (
                    <tr key={entry.manufacturerName} className="border-t border-slate-200">
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {entry.manufacturerName}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {formatPercent(entry.shareOfWallet)}
                      </td>
                      <td className="px-5 py-4 text-slate-700">{entry.trend}</td>
                      <td className="px-5 py-4 text-slate-700">{entry.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <div className="border-b border-slate-300 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">Your Product Position</h2>
            <p className="text-sm text-slate-600">
              Full product-line visibility for your company only, with migration shown inside your wallet mix and current planning metrics kept at company level.
            </p>
          </div>
          <div className="pt-5">
            <FamilyProductMigrationChart
              data={detail.yourProductSeries}
              colors={yourProductColors}
            />
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Brand / Product Line</th>
                  <th className="px-5 py-3 font-semibold">Package Size</th>
                  <th className="px-5 py-3 font-semibold">Current On-Hand</th>
                  <th className="px-5 py-3 font-semibold">Current Ordered</th>
                  <th className="px-5 py-3 font-semibold">Recent Depletion</th>
                  <th className="px-5 py-3 font-semibold">Depletion Rate</th>
                  <th className="px-5 py-3 font-semibold">Trend</th>
                  <th className="px-5 py-3 font-semibold">Share of Your Wallet</th>
                  <th className="px-5 py-3 font-semibold">Share of Family Wallet</th>
                </tr>
              </thead>
              <tbody>
                {detail.yourProducts.map((product) => (
                  <tr key={`${product.productLineName}-${product.packageSize}`} className="border-t border-slate-200">
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {product.productLineName}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{product.packageSize}</td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(product.onHandValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(product.onHandQty)} units
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(product.orderedValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(product.orderedQty)} units
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(product.recentDepletionValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(product.recentDepletionQty)} units / 30d
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(product.depletionRateValue)}/day
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {formatQuantity(product.depletionRateQty)} units / day
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{product.trend}</td>
                    <td className="px-5 py-4 text-slate-700">
                      {formatPercent(product.shareOfYourWallet)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {formatPercent(product.shareOfFamilyWallet)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Competitive Context</h2>
            <p className="text-sm text-slate-600">
              Named competitors only. No competitor product, package, or location detail is exposed.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Competitor</th>
                  <th className="px-5 py-3 font-semibold">Share of Wallet</th>
                  <th className="px-5 py-3 font-semibold">Trend</th>
                  <th className="px-5 py-3 font-semibold">Position</th>
                </tr>
              </thead>
              <tbody>
                {detail.competition.map((entry) => (
                  <tr key={entry.manufacturerName} className="border-t border-slate-200">
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {entry.manufacturerName}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {formatPercent(entry.shareOfWallet)}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{entry.trend}</td>
                    <td className="px-5 py-4 text-slate-700">{entry.position}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div
          id="opportunity"
          className="mt-8 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Opportunity</h2>
              <p className="text-sm text-slate-600">
                Manufacturer-facing interpretation of approved company-level family signals.
              </p>
            </div>
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${opportunityClasses(
                detail.opportunitySignal
              )}`}
            >
              {detail.opportunitySignal}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-700">
              {detail.opportunitySignal === "Defend"
                ? "Your company holds a strong share position, but the wallet trend is softening. Protect line migration and keep key products from slipping."
                : detail.opportunitySignal === "Expand"
                  ? "Your company has a meaningful position in a large family wallet. This family supports share growth if product migration keeps moving your direction."
                  : detail.opportunitySignal === "Recover"
                    ? "Your share is softening in a material family. Rebuild momentum through product-line recovery rather than broad family presence alone."
                    : "The family is visible and approved, but current movement does not suggest an urgent sourcing response."}
            </p>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
