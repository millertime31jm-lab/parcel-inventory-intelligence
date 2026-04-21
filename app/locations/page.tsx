import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { primaryBlueActionClasses } from "@/lib/button-styles";

export default async function LocationsPage() {
  const locations = await prisma.location.findMany({
    include: {
      retailer: true,
      signals: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  const rows = locations
    .map((location) => {
      const signals = location.signals.map((signal) => {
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

        return {
          ...signal,
          excessDos,
          carryBurden,
          pendingInboundQty,
          pendingInboundValue,
        };
      });

      const availableValue = signals.reduce(
        (sum, signal) => sum + (signal.onHandValue ?? 0),
        0
      );

      const pendingInboundValue = signals.reduce(
        (sum, signal) => sum + signal.pendingInboundValue,
        0
      );

      const carryBurden = signals.reduce(
        (sum, signal) => sum + signal.carryBurden,
        0
      );

      const averageDos =
        signals.length > 0
          ? signals.reduce((sum, signal) => sum + signal.daysOfSupply, 0) /
            signals.length
          : 0;

      const understockCount = signals.filter(
        (signal) => signal.daysOfSupply < signal.targetDos
      ).length;

      const overstockCount = signals.filter(
        (signal) => signal.daysOfSupply > signal.targetDos
      ).length;

      const urgentCount = signals.filter(
        (signal) => signal.severity === "Urgent"
      ).length;

      const actionSoonCount = signals.filter(
        (signal) => signal.severity === "Action soon"
      ).length;

      const agedOverstockPressure = carryBurden >= 500000 ? 1 : 0;

      let healthLabel = "Healthy";

      if (urgentCount > 0 || agedOverstockPressure > 0) {
        healthLabel = "Urgent";
      } else if (understockCount > 0 || actionSoonCount > 0) {
        healthLabel = "Action Soon";
      } else if (overstockCount > 0) {
        healthLabel = "Watch";
      }

      const riskScore =
        (urgentCount + agedOverstockPressure) * 1000000 +
        understockCount * 100000 +
        actionSoonCount * 10000 +
        carryBurden / 100;

      return {
        id: location.id,
        name: location.name,
        retailer: location.retailer.name,
        region: location.region ?? "N/A",
        address: location.address ?? "N/A",
        availableValue,
        pendingInboundValue,
        carryBurden,
        averageDos,
        understockCount,
        overstockCount,
        urgentCount,
        actionSoonCount,
        healthLabel,
        riskScore,
      };
    })
    .sort((a, b) => {
      if (a.riskScore !== b.riskScore) {
        return b.riskScore - a.riskScore;
      }
      return a.name.localeCompare(b.name);
    });

  const totalAvailableValue = rows.reduce(
    (sum, row) => sum + row.availableValue,
    0
  );

  const totalPendingInboundValue = rows.reduce(
    (sum, row) => sum + row.pendingInboundValue,
    0
  );

  const understockedLocations = rows.filter(
    (row) => row.understockCount > 0
  ).length;

  const overstockedLocations = rows.filter(
    (row) => row.overstockCount > 0
  ).length;

  return (
    <DashboardShell>
      <DashboardHeader
        title="Locations"
        subtitle="Network view of location-level inventory health, financial position, and pressure."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <form
          action="/locations/select"
          method="get"
          className="mb-6 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm"
        >
          <label
            htmlFor="locationId"
            className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Jump to location
          </label>

          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <select
              id="locationId"
              name="locationId"
              defaultValue=""
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none md:max-w-sm"
            >
              <option value="" disabled>
                Select a location
              </option>
              {rows.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className={primaryBlueActionClasses(
                "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold"
              )}
            >
              Go to location
            </button>
          </div>
        </form>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Available Value</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              $
              {totalAvailableValue.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1 text-sm text-slate-600">Visible on-hand inventory</p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Pending Inbound Value</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              $
              {totalPendingInboundValue.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Drafted or ordered, not yet available
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Understocked Locations</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {understockedLocations}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              One or more products below target DOS
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Overstocked Locations</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {overstockedLocations}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              One or more products above target DOS
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Location Health Ranking
            </h2>
            <p className="text-sm text-slate-600">
              Focused on financial position, overstock, understock, and local health
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="w-[24%] px-4 py-3 font-semibold">Location</th>
                  <th className="w-[28%] px-4 py-3 font-semibold">
                    Financial Position
                  </th>
                  <th className="w-[28%] px-4 py-3 font-semibold">
                    Inventory Position
                  </th>
                  <th className="w-[20%] px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200 align-top">
                    <td className="px-4 py-4">
                      <div className="font-medium text-slate-900">{row.name}</div>
                      <div className="text-sm text-slate-600">{row.retailer}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {row.region} · {row.address}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      <div>
                        <span className="font-medium text-slate-900">
                          Available value:
                        </span>{" "}
                        $
                        {row.availableValue.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">
                          Pending inbound:
                        </span>{" "}
                        $
                        {row.pendingInboundValue.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">
                          Carry burden:
                        </span>{" "}
                        $
                        {row.carryBurden.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      <div>
                        <span className="font-medium text-slate-900">Urgent:</span>{" "}
                        {row.urgentCount}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">Avg DOS:</span>{" "}
                        {row.averageDos ? row.averageDos.toFixed(1) : "N/A"}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">
                          Understock products:
                        </span>{" "}
                        {row.understockCount}
                      </div>
                      <div>
                        <span className="font-medium text-slate-900">
                          Overstock products:
                        </span>{" "}
                        {row.overstockCount}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <Link
                        href={`/locations/${row.id}`}
                        className={primaryBlueActionClasses(
                          "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold"
                        )}
                      >
                        View detail
                      </Link>
                    </td>
                  </tr>
                ))}

                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No locations found.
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
