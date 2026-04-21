import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { primaryBlueActionClasses } from "@/lib/button-styles";
import {
  buildFamilyRows,
  type FamilyRow,
  type StrategicSignal,
} from "@/lib/families/metrics";

type SearchParams = Promise<{
  manufacturer?: string;
  signal?: StrategicSignal | "all";
  materiality?: "all" | "material" | "non-material";
}>;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100000 ? 0 : 1,
    notation: value >= 100000 ? "compact" : "standard",
  }).format(value);
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: value >= 1000 ? "compact" : "standard",
  }).format(value);
}

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function strategicSignalClasses(signal: StrategicSignal) {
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

export default async function FamiliesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const selectedManufacturer = params.manufacturer ?? "all";
  const selectedSignal = params.signal ?? "all";
  const selectedMateriality = params.materiality ?? "all";

  const signals = await prisma.reorderSignal.findMany({
    select: {
      id: true,
      productFamilyId: true,
      productName: true,
      packageSize: true,
      productId: true,
      itemNumber: true,
      onHandValue: true,
      daysOfSupply: true,
      targetDos: true,
      productFamily: {
        select: {
          name: true,
          manufacturer: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
  const familyRows = buildFamilyRows(signals);
  const manufacturerOptions = Array.from(
    new Map(
      familyRows
        .flatMap((row) => row.manufacturerMix)
        .map((manufacturer) => [
          manufacturer.manufacturerId,
          manufacturer.manufacturerName,
        ])
    ).entries()
  )
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const filteredRows = familyRows.filter((row) => {
    const matchesManufacturer =
      selectedManufacturer === "all" ||
      row.manufacturerMix.some(
        (manufacturer) => manufacturer.manufacturerId === selectedManufacturer
      );

    const matchesSignal =
      selectedSignal === "all" || row.strategicSignal === selectedSignal;

    const matchesMateriality =
      selectedMateriality === "all" ||
      (selectedMateriality === "material" && row.isMaterial) ||
      (selectedMateriality === "non-material" && !row.isMaterial);

    return matchesManufacturer && matchesSignal && matchesMateriality;
  });

  const totalFamilyInventoryValue = filteredRows.reduce(
    (sum, row) => sum + row.totalInventoryValue,
    0
  );
  const concentratedFamilies = filteredRows.filter(
    (row) => row.strategicSignal === "Concentrated"
  ).length;
  const overweightOrAtRiskFamilies = filteredRows.filter(
    (row) =>
      row.strategicSignal === "Overweight" || row.strategicSignal === "At Risk"
  ).length;
  const balancedFamilies = filteredRows.filter(
    (row) => row.strategicSignal === "Balanced"
  ).length;

  return (
    <DashboardShell>
      <DashboardHeader
        title="Product Families"
        subtitle="Strategic family portfolio view for capital position, concentration, whitespace, and portfolio balance."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Family Inventory Value</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {formatCurrency(totalFamilyInventoryValue)}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Capital currently tied to visible families
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Concentrated Families</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {concentratedFamilies}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              One manufacturer dominates wallet share
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Overweight / At Risk Families</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {overweightOrAtRiskFamilies}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Portfolio pressure from excess, understock, or concentration
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Balanced Families</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {balancedFamilies}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Families holding a steadier portfolio posture
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <form className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto_auto] md:items-end">
            <div>
              <label
                htmlFor="manufacturer"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Manufacturer
              </label>
              <select
                id="manufacturer"
                name="manufacturer"
                defaultValue={selectedManufacturer}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All manufacturers</option>
                {manufacturerOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="signal"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Strategic Signal
              </label>
              <select
                id="signal"
                name="signal"
                defaultValue={selectedSignal}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All signals</option>
                <option value="At Risk">At Risk</option>
                <option value="Overweight">Overweight</option>
                <option value="Concentrated">Concentrated</option>
                <option value="Fragmented">Fragmented</option>
                <option value="White Space">White Space</option>
                <option value="Balanced">Balanced</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="materiality"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Materiality
              </label>
              <select
                id="materiality"
                name="materiality"
                defaultValue={selectedMateriality}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
              >
                <option value="all">All families</option>
                <option value="material">Material</option>
                <option value="non-material">Non-material</option>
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
              href="/families"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset
            </Link>
          </form>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Strategic Family Portfolio
            </h2>
            <p className="text-sm text-slate-600">
              Portfolio view of family value, manufacturer concentration, and retailer-facing balance.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="w-[18%] px-5 py-3 font-semibold">Family</th>
                  <th className="w-[14%] px-5 py-3 font-semibold">
                    Total Inventory Value
                  </th>
                  <th className="w-[10%] px-5 py-3 font-semibold">
                    Product Count
                  </th>
                  <th className="w-[30%] px-5 py-3 font-semibold">
                    Manufacturer Mix
                  </th>
                  <th className="w-[12%] px-5 py-3 font-semibold">
                    Top Manufacturer Share
                  </th>
                  <th className="w-[10%] px-5 py-3 font-semibold">
                    Strategic Signal
                  </th>
                  <th className="w-[6%] px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row: FamilyRow) => (
                  <tr key={row.id} className="border-t border-slate-200 align-top">
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">
                        {row.familyName}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {row.isMaterial ? "Material family" : "Emerging family"}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatCurrency(row.totalInventoryValue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Excess {formatPercent(row.excessInventoryPercent)} |{" "}
                        {formatCompactCurrency(row.excessInventoryValue)}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {row.productCount}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Understocked: {row.understockCount} (
                        {formatPercent(row.understockPercent)})
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      <div className="space-y-2">
                        {row.manufacturerMix.map((manufacturer) => (
                          <div key={manufacturer.manufacturerId}>
                            <span className="font-medium text-slate-900">
                              {manufacturer.manufacturerName}
                            </span>{" "}
                            <span className="text-slate-600">
                              {formatPercent(manufacturer.shareOfWallet)} |{" "}
                              {formatCompactCurrency(manufacturer.inventoryValue)} |{" "}
                              {manufacturer.productCount}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">
                        {formatPercent(row.topManufacturerShare)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {row.topManufacturerName ?? "N/A"}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${strategicSignalClasses(
                          row.strategicSignal
                        )}`}
                      >
                        {row.strategicSignal}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <Link
                        href={`/families/${row.id}`}
                        className={primaryBlueActionClasses(
                          "inline-flex min-w-[120px] items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition"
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
                      colSpan={7}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No families match the selected portfolio filters.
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
