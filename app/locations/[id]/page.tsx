import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { primaryBlueActionClasses } from "@/lib/button-styles";

export default async function LocationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const location = await prisma.location.findUnique({
    where: { id },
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
      },
    },
  });

  if (!location) {
    notFound();
  }

  const signals = location.signals
    .map((signal) => {
      const excessDos = Math.max(signal.daysOfSupply - signal.targetDos, 0);
      const carryBurden = (signal.onHandValue ?? 0) * excessDos;

      const pendingInboundQty =
        signal.orderProgress !== "recommended" &&
        signal.orderProgress !== "fulfilled" &&
        (signal.recommendedOrderQty ?? 0) > 0
          ? signal.recommendedOrderQty ?? 0
          : 0;

      const pendingInboundValue =
        pendingInboundQty * (signal.acquisitionCost ?? 0);

      const fulfilled = signal.orderProgress === "fulfilled";

      let orderProgressLabel = "Recommended";
      let orderProgressVariant: "open" | "review" | "approved" | "neutral" =
        "open";

      if (signal.orderProgress === "draft_created") {
        orderProgressLabel = "Draft Created";
        orderProgressVariant = "neutral";
      } else if (signal.orderProgress === "awaiting_checkout") {
        orderProgressLabel = "Awaiting Checkout";
        orderProgressVariant = "review";
      } else if (signal.orderProgress === "order_submitted") {
        orderProgressLabel = "Order Submitted";
        orderProgressVariant = "review";
      } else if (signal.orderProgress === "pending_fulfillment") {
        orderProgressLabel = "Pending Fulfillment";
        orderProgressVariant = "review";
      } else if (signal.orderProgress === "fulfilled") {
        orderProgressLabel = "Fulfilled";
        orderProgressVariant = "approved";
      }

      return {
        ...signal,
        excessDos,
        carryBurden,
        pendingInboundQty,
        pendingInboundValue,
        fulfilled,
        orderProgressLabel,
        orderProgressVariant,
      };
    })
    .sort((a, b) => {
      if (a.daysOfSupply !== b.daysOfSupply) {
        return a.daysOfSupply - b.daysOfSupply;
      }
      return (b.onHandValue ?? 0) - (a.onHandValue ?? 0);
    });

  const totalOnHandValue = signals.reduce(
    (sum, signal) => sum + (signal.onHandValue ?? 0),
    0
  );

  const averageDos =
    signals.length > 0
      ? signals.reduce((sum, signal) => sum + signal.daysOfSupply, 0) /
        signals.length
      : 0;

  const belowTargetDos = signals.filter(
    (signal) => signal.daysOfSupply < signal.targetDos
  ).length;

  const aboveTargetDos = signals.filter(
    (signal) => signal.daysOfSupply > signal.targetDos
  ).length;

  const excessInventoryValue = signals
    .filter((signal) => signal.excessDos > 0)
    .reduce((sum, signal) => sum + (signal.onHandValue ?? 0), 0);

  const highCarryBurdenProducts = signals.filter(
    (signal) => signal.carryBurden > 100000
  ).length;

  const pendingInboundValue = signals.reduce(
    (sum, signal) => sum + signal.pendingInboundValue,
    0
  );

  const pendingInboundProducts = signals.filter(
    (signal) => signal.pendingInboundQty > 0 && !signal.fulfilled
  ).length;

  const severityCounts = {
    urgent: signals.filter((signal) => signal.severity === "Urgent").length,
    actionSoon: signals.filter(
      (signal) => signal.severity === "Action soon"
    ).length,
    watch: signals.filter((signal) => signal.severity === "Watch").length,
    healthy: signals.filter((signal) => signal.severity === "Healthy").length,
  };

  return (
    <DashboardShell>
      <DashboardHeader
        title={location.name}
        subtitle={`${location.retailer.name} local operating view with product-specific inventory, order progress, and carry burden.`}
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Link
            href="/locations"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Locations
          </Link>

          <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
            Region: {location.region ?? "N/A"}
          </div>

          <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
            Address: {location.address ?? "N/A"}
          </div>
        </div>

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
            <p className="text-sm text-slate-500">Pending Inbound Value</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              $
              {pendingInboundValue.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Drafted or ordered, not yet available
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending Inbound Products</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {pendingInboundProducts}
            </p>
            <p className="mt-1 text-sm text-slate-600">Awaiting fulfillment</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Location Health Summary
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
            <h2 className="text-lg font-semibold text-slate-900">
              Product Leaderboard
            </h2>
            <p className="text-sm text-slate-600">
              Product-specific local view ranked by lowest days of supply first
            </p>
          </div>

          <div className="overflow-x-auto md:overflow-visible">
            <table className="min-w-full table-fixed text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="w-[28%] px-4 py-3 font-semibold">Product</th>
                  <th className="w-[18%] px-4 py-3 font-semibold">Inventory</th>
                  <th className="w-[18%] px-4 py-3 font-semibold">Status</th>
                  <th className="w-[18%] px-4 py-3 font-semibold">Risk</th>
                  <th className="w-[18%] px-4 py-3 font-semibold">Next Step</th>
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
                      <div className="mt-1 text-xs text-slate-500">
                        SKU: {signal.itemNumber ?? "N/A"}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      <div>
                        <span className="font-medium text-slate-900">Available:</span>{" "}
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
                        <span className="font-medium text-slate-900">Pending inbound:</span>{" "}
                        {signal.pendingInboundQty > 0
                          ? `${signal.pendingInboundQty.toLocaleString()} ${
                              signal.recommendedOrderUnit ?? ""
                            }`
                          : "None"}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-2">
                        <StatusBadge variant={signal.orderProgressVariant}>
                          {signal.orderProgressLabel}
                        </StatusBadge>

                        {signal.pendingInboundQty > 0 && !signal.fulfilled ? (
                          <StatusBadge variant="review">Pending Inbound</StatusBadge>
                        ) : signal.fulfilled ? (
                          <StatusBadge variant="approved">Available</StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral">No Inbound</StatusBadge>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      <div>
                        <span className="font-medium text-slate-900">Carry:</span>{" "}
                        $
                        {signal.carryBurden.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">Excess DOS:</span>{" "}
                        {signal.excessDos.toFixed(1)}
                      </div>
                      <div className="mt-2">
                        {signal.severity === "Urgent" ? (
                          <StatusBadge variant="warning">Urgent Risk</StatusBadge>
                        ) : signal.severity === "Action soon" ? (
                          <StatusBadge variant="review">Action Soon</StatusBadge>
                        ) : signal.severity === "Watch" ? (
                          <StatusBadge variant="neutral">Watch</StatusBadge>
                        ) : (
                          <StatusBadge variant="approved">Healthy</StatusBadge>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="space-y-3">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Recommended
                          </div>
                          <div className="mt-1 text-sm font-semibold text-slate-900">
                            {signal.recommendedOrderQty && signal.recommendedOrderQty > 0
                              ? `${signal.recommendedOrderQty.toLocaleString()} ${
                                  signal.recommendedOrderUnit ?? ""
                                }`
                              : "No buy suggested"}
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <Link
                            href={`/parcel-handoff/${signal.id}`}
                            className={primaryBlueActionClasses(
                              "inline-flex w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold"
                            )}
                          >
                            Create Draft Order
                          </Link>
                          <Link
                            href={`/parcel-handoff/${signal.id}`}
                            className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View Order Setup
                          </Link>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}

                {signals.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No products found for this location.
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
