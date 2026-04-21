import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { primaryBlueActionClasses } from "@/lib/button-styles";

export default async function ParcelOrderSetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ signalId: string }>;
  searchParams: Promise<{
    qty?: string;
    location?: string;
    package?: string;
    submitted?: string;
  }>;
}) {
  const { signalId } = await params;
  const query = await searchParams;

  const signal = await prisma.reorderSignal.findUnique({
    where: { id: signalId },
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

  if (!signal) notFound();

  const allLocations = await prisma.location.findMany({
    where: {
      retailerId: signal.retailerId,
      active: true,
    },
    orderBy: { name: "asc" },
  });

  const packageOptions = [
    signal.packageSize ?? "Default package",
    ...(signal.packageSize === "2.5 gal jug"
      ? ["250 gal tote", "1 gal bulk"]
      : signal.packageSize === "1 gal jug"
        ? ["2.5 gal jug", "1 gal bulk"]
        : ["2.5 gal jug"]),
  ].filter((value, index, arr) => arr.indexOf(value) === index);

  const selectedPackage = query.package ?? signal.packageSize ?? packageOptions[0];
  const selectedLocationId =
    query.location ?? signal.locationId ?? allLocations[0]?.id ?? "";
  const selectedLocation =
    allLocations.find((location) => location.id === selectedLocationId) ??
    signal.location ??
    null;

  const defaultQty =
    signal.recommendedOrderQty && signal.recommendedOrderQty > 0
      ? signal.recommendedOrderQty
      : 1;

  const parsedQty = Number(query.qty);
  const selectedQty =
    Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : defaultQty;

  const isSubmitted = query.submitted === "1";

  const packageMultiplier =
    selectedPackage === "250 gal tote"
      ? 100
      : selectedPackage === "1 gal bulk"
        ? 0.4
        : 1;

  const estimatedUnitCost = (signal.acquisitionCost ?? 0) * packageMultiplier;
  const estimatedLineValue = selectedQty * estimatedUnitCost;

  const mockDraftId = `OD-${signal.id.slice(-6).toUpperCase()}`;
  const orderProgress = isSubmitted ? "Draft Created" : "Recommended";

  const buildHref = (
    updates: Record<string, string | number | undefined>,
    includeSubmitted = false
  ) => {
    const nextParams = new URLSearchParams();

    const nextQty =
      updates.qty !== undefined ? String(updates.qty) : String(selectedQty);
    const nextLocation =
      updates.location !== undefined
        ? String(updates.location)
        : selectedLocationId;
    const nextPackage =
      updates.package !== undefined
        ? String(updates.package)
        : selectedPackage;

    if (nextQty) nextParams.set("qty", nextQty);
    if (nextLocation) nextParams.set("location", nextLocation);
    if (nextPackage) nextParams.set("package", nextPackage);
    if (includeSubmitted) nextParams.set("submitted", "1");

    return `/parcel-handoff/${signal.id}?${nextParams.toString()}`;
  };

  const payload = {
    signalId: signal.id,
    retailer: signal.retailer.name,
    deliveryLocation: selectedLocation?.name ?? "Company-wide",
    deliveryLocationId: selectedLocation?.id ?? null,
    manufacturer: signal.productFamily.manufacturer.name,
    productName: signal.productName,
    productDesc: signal.productDesc,
    packageSize: selectedPackage,
    sku: signal.itemNumber,
    productId: signal.productId,
    recommendedOrderQty: selectedQty,
    recommendedOrderUnit: signal.recommendedOrderUnit,
    suggestedAction: signal.suggestedAction,
    orderDraftId: isSubmitted ? mockDraftId : null,
    progress: orderProgress,
  };

  return (
    <DashboardShell>
      <DashboardHeader
        title="Order Setup"
        subtitle="Prepare a draft order, then track progress in Parcel after it is created."
      />

      <div className="mx-auto w-full max-w-6xl px-6 py-8">
        {isSubmitted ? (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Draft Created
                </p>
                <h2 className="mt-1 text-xl font-semibold text-emerald-950">
                  Order progress now lives in Parcel
                </h2>
                <p className="mt-2 text-sm text-emerald-900">
                  Continue the order workflow in Parcel. Inventory stays pending inbound
                  until the order reaches Fulfilled.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm text-slate-700">
                <div>
                  <span className="font-semibold text-slate-900">Draft ID:</span>{" "}
                  {mockDraftId}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Qty:</span>{" "}
                  {selectedQty.toLocaleString()} {signal.recommendedOrderUnit ?? ""}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Location:</span>{" "}
                  {selectedLocation?.name ?? "Company-wide"}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-slate-300 bg-white shadow-sm">
            <div className="border-b border-slate-300 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Order Intent
              </h2>
              <p className="text-sm text-slate-600">
                Confirm package, quantity, and destination before creating the draft order
              </p>
            </div>

            <div className="grid gap-4 px-5 py-5 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Product
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {signal.productName ?? "Unknown product"}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {signal.productDesc ?? "No description"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Manufacturer
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {signal.productFamily.manufacturer.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Package
                </p>
                <form action={`/parcel-handoff/${signal.id}`} method="get" className="mt-1 space-y-2">
                  <input type="hidden" name="qty" value={selectedQty} />
                  <input type="hidden" name="location" value={selectedLocationId} />
                  <select
                    name="package"
                    defaultValue={selectedPackage}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                  >
                    {packageOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Update package
                  </button>
                </form>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  SKU / Item Number
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {signal.itemNumber ?? "N/A"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Quantity
                </p>
                <div className="mt-2 flex items-start gap-2">
                  <Link
                    href={buildHref({ qty: Math.max(selectedQty - 1, 1) })}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    -
                  </Link>

                  <form
                    action={`/parcel-handoff/${signal.id}`}
                    method="get"
                    className="flex-1 space-y-2"
                  >
                    <input type="hidden" name="location" value={selectedLocationId} />
                    <input type="hidden" name="package" value={selectedPackage} />
                    <input
                      type="number"
                      min={1}
                      step={1}
                      name="qty"
                      defaultValue={selectedQty}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Update order setup
                    </button>
                  </form>

                  <Link
                    href={buildHref({ qty: selectedQty + 1 })}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-lg font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    +
                  </Link>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Unit: {signal.recommendedOrderUnit ?? "units"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Delivery Location
                </p>
                <form action={`/parcel-handoff/${signal.id}`} method="get" className="mt-1 space-y-2">
                  <input type="hidden" name="qty" value={selectedQty} />
                  <input type="hidden" name="package" value={selectedPackage} />
                  <select
                    name="location"
                    defaultValue={selectedLocationId}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                  >
                    {allLocations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Update location
                  </button>
                </form>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Retailer Context
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {signal.retailer.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Suggested Action
                </p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {signal.suggestedAction}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Order Status
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {isSubmitted ? (
                  <StatusBadge variant="approved">Draft Created</StatusBadge>
                ) : (
                  <StatusBadge variant="open">Recommended</StatusBadge>
                )}
                <StatusBadge variant="neutral">Track Progress In Orders</StatusBadge>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                After draft creation, follow order progress in Orders. Available inventory
                updates after Fulfilled.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Order Snapshot
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">
                $
                {estimatedLineValue.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Estimated draft value based on selected quantity and package
              </p>
              <div className="mt-4 space-y-1 text-sm text-slate-700">
                <div>
                  <span className="font-medium text-slate-900">Package:</span>{" "}
                  {selectedPackage}
                </div>
                <div>
                  <span className="font-medium text-slate-900">Qty:</span>{" "}
                  {selectedQty.toLocaleString()} {signal.recommendedOrderUnit ?? ""}
                </div>
                <div>
                  <span className="font-medium text-slate-900">Destination:</span>{" "}
                  {selectedLocation?.name ?? "Company-wide"}
                </div>
                {isSubmitted ? (
                  <div>
                    <span className="font-medium text-slate-900">Draft ID:</span>{" "}
                    {mockDraftId}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Inventory Timing
              </p>
              <p className="mt-2 text-sm text-slate-700">
                Ordered quantity should stay pending inbound until the order reaches
                Fulfilled. At Fulfilled, the product can move from pending to available.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Draft Payload
              </p>
              <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
{JSON.stringify(payload, null, 2)}
              </pre>
            </div>

            <div className="flex flex-col gap-3">
              <Link
                href={buildHref({}, true)}
                className={primaryBlueActionClasses(
                  "inline-flex items-center justify-center rounded-lg px-4 py-3 text-sm font-semibold"
                )}
              >
                Create Draft Order
              </Link>

              <Link
                href="/company"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Company Overview
              </Link>
            </div>
          </div>
        </div>

        {isSubmitted ? (
          <div className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Draft Confirmation
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  Draft created, continue progress in Orders
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  The next steps happen in the Orders workflow. This page is only for
                  setting up and sending the draft.
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <div>
                  <span className="font-semibold text-slate-900">Draft ID:</span>{" "}
                  {mockDraftId}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Status:</span>{" "}
                  Draft Created
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Ordered Qty
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {selectedQty.toLocaleString()} {signal.recommendedOrderUnit ?? ""}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Destination
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {selectedLocation?.name ?? "Company-wide"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Inventory Update
                </p>
                <p className="mt-2 text-sm font-medium text-slate-900">
                  Move from pending inbound to available when fulfilled
                </p>
              </div>
            </div>

            <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
{JSON.stringify(payload, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>
    </DashboardShell>
  );
}
