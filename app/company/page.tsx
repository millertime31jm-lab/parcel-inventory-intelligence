import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FilterBar } from "@/components/layout/filter-bar";
import { PrimaryButton } from "@/components/ui/primary-button";
import { StatusBadge } from "@/components/ui/status-badge";

type SearchParams = Promise<{
  location?: string;
  manufacturer?: string;
  status?: string;
  leaderboard?: string;
}>;

export default async function CompanyOverviewPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  const selectedLocation = params.location ?? "all";
  const selectedManufacturer = params.manufacturer ?? "all";
  const selectedStatus = params.status ?? "all";
  const selectedLeaderboard = params.leaderboard ?? "reorder";

  const allSignals = await prisma.reorderSignal.findMany({
    include: {
      retailer: true,
      location: true,
      productFamily: {
        include: {
          manufacturer: true,
        },
      },
    },
  });

  const locationOptions = [
    { label: "All locations", value: "all" },
    ...Array.from(
      new Map(
        allSignals
          .filter((signal) => signal.location)
          .map((signal) => [signal.location!.id, signal.location!.name])
      ).entries()
    ).map(([value, label]) => ({ value, label })),
  ];

  const manufacturerOptions = [
    { label: "All manufacturers", value: "all" },
    ...Array.from(
      new Map(
        allSignals.map((signal) => [
          signal.productFamily.manufacturer.id,
          signal.productFamily.manufacturer.name,
        ])
      ).entries()
    ).map(([value, label]) => ({ value, label })),
  ];

  const statusOptions = [
    { label: "All", value: "all" },
    { label: "Open", value: "open" },
    { label: "In Review", value: "in_review" },
    { label: "Approved", value: "approved" },
  ];

  const filteredSignals = allSignals
    .filter((signal) => {
      const matchesLocation =
        selectedLocation === "all" || signal.location?.id === selectedLocation;

      const matchesManufacturer =
        selectedManufacturer === "all" ||
        signal.productFamily.manufacturer.id === selectedManufacturer;

      const matchesStatus =
        selectedStatus === "all" || signal.actionStatus === selectedStatus;

      return matchesLocation && matchesManufacturer && matchesStatus;
    })
    .map((signal) => {
      const excessDos = Math.max(signal.daysOfSupply - signal.targetDos, 0);
      const carryBurden = (signal.onHandValue ?? 0) * excessDos;

      return {
        ...signal,
        excessDos,
        carryBurden,
      };
    });

  const reorderSortedSignals = [...filteredSignals].sort((a, b) => {
    if (a.daysOfSupply !== b.daysOfSupply) {
      return a.daysOfSupply - b.daysOfSupply;
    }
    return (b.onHandValue ?? 0) - (a.onHandValue ?? 0);
  });

  const carrySortedSignals = [...filteredSignals].sort((a, b) => {
    if (a.carryBurden !== b.carryBurden) {
      return b.carryBurden - a.carryBurden;
    }
    return a.daysOfSupply - b.daysOfSupply;
  });

  const signals =
    selectedLeaderboard === "carry" ? carrySortedSignals : reorderSortedSignals;

  const totalOnHandValue = filteredSignals.reduce(
    (sum, signal) => sum + (signal.onHandValue ?? 0),
    0
  );

  const averageDos =
    filteredSignals.length > 0
      ? filteredSignals.reduce((sum, signal) => sum + signal.daysOfSupply, 0) /
        filteredSignals.length
      : 0;

  const belowTargetDos = filteredSignals.filter(
    (signal) => signal.daysOfSupply < signal.targetDos
  ).length;

  const aboveTargetDos = filteredSignals.filter(
    (signal) => signal.daysOfSupply > signal.targetDos
  ).length;

  const excessInventoryValue = filteredSignals
    .filter((signal) => signal.excessDos > 0)
    .reduce((sum, signal) => sum + (signal.onHandValue ?? 0), 0);

  const highCarryBurdenProducts = filteredSignals.filter(
    (signal) => signal.carryBurden > 100000
  ).length;

  const openActions = filteredSignals.filter(
    (signal) => signal.actionStatus === "open"
  ).length;

  const openTransfers = filteredSignals.filter(
    (signal) => signal.transferStatus === "open"
  ).length;

  const severityCounts = {
    urgent: filteredSignals.filter((signal) => signal.severity === "Urgent")
      .length,
    actionSoon: filteredSignals.filter(
      (signal) => signal.severity === "Action soon"
    ).length,
    watch: filteredSignals.filter((signal) => signal.severity === "Watch")
      .length,
    healthy: filteredSignals.filter((signal) => signal.severity === "Healthy")
      .length,
  };

  const makeLeaderboardHref = (leaderboard: "reorder" | "carry") => {
    const params = new URLSearchParams();

    if (selectedLocation !== "all") params.set("location", selectedLocation);
    if (selectedManufacturer !== "all")
      params.set("manufacturer", selectedManufacturer);
    if (selectedStatus !== "all") params.set("status", selectedStatus);
    params.set("leaderboard", leaderboard);

    return `/company?${params.toString()}`;
  };

  return (
    <DashboardShell>
      <DashboardHeader
        title="Company Overview"
        subtitle="Company-wide inventory view with product-specific risk and carry burden."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <FilterBar
          locationOptions={locationOptions}
          manufacturerOptions={manufacturerOptions}
          statusOptions={statusOptions}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total On-Hand Value</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              $
              {totalOnHandValue.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1 text-sm text-slate-600">Visible inventory value</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Average DOS</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {averageDos.toFixed(1)}
            </p>
            <p className="mt-1 text-sm text-slate-600">Across visible products</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Below Target DOS</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {belowTargetDos}
            </p>
            <p className="mt-1 text-sm text-slate-600">Products under target</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Above Target DOS</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {aboveTargetDos}
            </p>
            <p className="mt-1 text-sm text-slate-600">Products above target</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Excess Inventory Value</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              $
              {excessInventoryValue.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1 text-sm text-slate-600">Value above target DOS</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">High Carry Burden</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {highCarryBurdenProducts}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Products with high excess carry
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Actions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {openActions}
            </p>
            <p className="mt-1 text-sm text-slate-600">Ready for review</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Transfers</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {openTransfers}
            </p>
            <p className="mt-1 text-sm text-slate-600">Awaiting transfer review</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Inventory Health Summary
              </h2>
              <p className="text-sm text-slate-600">
                Severity mix across visible product signals
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusBadge variant="warning">
                Urgent: {severityCounts.urgent}
              </StatusBadge>
              <StatusBadge variant="review">
                Action Soon: {severityCounts.actionSoon}
              </StatusBadge>
              <StatusBadge variant="neutral">
                Watch: {severityCounts.watch}
              </StatusBadge>
              <StatusBadge variant="approved">
                Healthy: {severityCounts.healthy}
              </StatusBadge>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Product Leaderboard
                </h2>
                <p className="text-sm text-slate-600">
                  Switch between reorder urgency and carry burden ranking
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={makeLeaderboardHref("reorder")}
                  className={
                    selectedLeaderboard === "reorder"
                      ? "rounded-full bg-blue-700 px-3 py-2 text-xs font-semibold text-white"
                      : "rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                >
                  Reorder Risk
                </Link>
                <Link
                  href={makeLeaderboardHref("carry")}
                  className={
                    selectedLeaderboard === "carry"
                      ? "rounded-full bg-blue-700 px-3 py-2 text-xs font-semibold text-white"
                      : "rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                >
                  Carry Burden
                </Link>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="w-[28%] px-4 py-3 font-semibold">Product</th>
                  <th className="w-[10%] px-4 py-3 font-semibold">Location</th>
                  <th className="w-[18%] px-4 py-3 font-semibold">Inventory</th>
                  <th className="w-[16%] px-4 py-3 font-semibold">Status</th>
                  <th className="w-[12%] px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {signals.map((signal) => (
                  <tr key={signal.id} className="border-t border-slate-200 align-top">
                    <td className="px-4 py-4">
                      <div className="font-medium text-slate-900">
                        {signal.productName ?? "Unknown product"}
                      </div>
                      <div className="text-sm text-slate-600">
                        {signal.packageSize ?? "N/A"} ·{" "}
                        {signal.productFamily.manufacturer.name}
                      </div>
                      {signal.productDesc ? (
                        <div className="mt-1 text-xs text-slate-500">
                          {signal.productDesc}
                        </div>
                      ) : null}
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      {signal.location?.name ?? "Company-wide"}
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      <div>
                        <span className="font-medium text-slate-900">Value:</span>{" "}
                        $
                        {(signal.onHandValue ?? 0).toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">DOS:</span>{" "}
                        {signal.daysOfSupply.toFixed(1)} /{" "}
                        {signal.targetDos.toFixed(0)}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">Excess:</span>{" "}
                        {signal.excessDos.toFixed(1)}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">Carry:</span>{" "}
                        $
                        {signal.carryBurden.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-2">
                        {signal.actionStatus === "approved" ? (
                          <StatusBadge variant="approved">
                            Action Approved
                          </StatusBadge>
                        ) : signal.actionStatus === "in_review" ? (
                          <StatusBadge variant="review">
                            Action In Review
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="open">Action Open</StatusBadge>
                        )}

                        {signal.transferStatus === "approved" ? (
                          <StatusBadge variant="approved">
                            Transfer Approved
                          </StatusBadge>
                        ) : signal.transferStatus === "in_review" ? (
                          <StatusBadge variant="review">
                            Transfer In Review
                          </StatusBadge>
                        ) : signal.transferStatus === "rejected" ? (
                          <StatusBadge variant="disabled">
                            Transfer Rejected
                          </StatusBadge>
                        ) : (
                          <StatusBadge variant="open">Transfer Open</StatusBadge>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <PrimaryButton type="button" className="min-w-[110px]">
                        {signal.suggestedAction}
                      </PrimaryButton>
                    </td>
                  </tr>
                ))}

                {signals.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No records match the selected filters.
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