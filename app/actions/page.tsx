import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { DashboardHeader } from "@/components/layout/header";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { primaryBlueActionClasses } from "@/lib/button-styles";

type SearchParams = Promise<{
  tab?: string;
  status?: string;
  actionType?: string;
}>;

type TabKey = "open" | "progress" | "history";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(value);
}

function actionTypeLabel(signal: {
  suggestedAction: string;
  orderProgress: string;
  transferStatus: string;
}) {
  if (
    signal.suggestedAction.toLowerCase().includes("transfer") ||
    signal.transferStatus === "in_review"
  ) {
    return "Transfer review";
  }

  if (
    signal.orderProgress === "draft_created" ||
    signal.orderProgress === "awaiting_checkout" ||
    signal.orderProgress === "order_submitted" ||
    signal.orderProgress === "pending_fulfillment" ||
    signal.orderProgress === "fulfilled"
  ) {
    return "Reorder";
  }

  return "Reorder approval";
}

function statusBadgeVariant(
  status: string
): "open" | "review" | "approved" | "neutral" | "warning" {
  if (status === "Urgent") return "warning";
  if (
    status === "draft_created" ||
    status === "awaiting_checkout" ||
    status === "order_submitted" ||
    status === "pending_fulfillment" ||
    status === "in_review"
  ) {
    return "review";
  }
  if (status === "approved" || status === "fulfilled" || status === "completed") {
    return "approved";
  }
  return "neutral";
}

function statusLabel(signal: {
  actionStatus: string;
  orderProgress: string;
  transferStatus: string;
}) {
  if (signal.orderProgress === "draft_created") return "Draft Created";
  if (signal.orderProgress === "awaiting_checkout") return "Awaiting Checkout";
  if (signal.orderProgress === "order_submitted") return "Order Submitted";
  if (signal.orderProgress === "pending_fulfillment") return "Pending Fulfillment";
  if (signal.orderProgress === "fulfilled") return "Fulfilled";
  if (signal.transferStatus === "in_review") return "Transfer In Review";
  if (signal.actionStatus === "approved") return "Approved";
  if (signal.actionStatus === "in_review") return "In Review";
  return "Open";
}

function buildHref(
  tab: TabKey,
  selectedStatus: string,
  selectedActionType: string
) {
  const params = new URLSearchParams();
  params.set("tab", tab);
  if (selectedStatus !== "all") params.set("status", selectedStatus);
  if (selectedActionType !== "all") params.set("actionType", selectedActionType);
  return `/actions?${params.toString()}`;
}

export default async function ActionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  const selectedTab = (params.tab as TabKey) || "open";
  const selectedStatus = params.status ?? "all";
  const selectedActionType = params.actionType ?? "all";

  const signals = await prisma.reorderSignal.findMany({
    include: {
      retailer: true,
      location: true,
      productFamily: {
        include: {
          manufacturer: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const rows = signals.map((signal) => {
    const actionType = actionTypeLabel(signal);
    const status = statusLabel(signal);

    let tab: TabKey = "open";
    if (
      signal.orderProgress === "draft_created" ||
      signal.orderProgress === "awaiting_checkout" ||
      signal.orderProgress === "order_submitted" ||
      signal.orderProgress === "pending_fulfillment"
    ) {
      tab = "progress";
    } else if (
      signal.orderProgress === "fulfilled" ||
      signal.actionStatus === "approved" ||
      signal.transferStatus === "approved"
    ) {
      tab = "history";
    }

    const reasonCodes: string[] = [];
    if (signal.daysOfSupply < signal.targetDos) reasonCodes.push("Low DOS");
    if (signal.severity === "Urgent") reasonCodes.push("Urgent risk");
    if (signal.orderProgress === "awaiting_checkout")
      reasonCodes.push("Awaiting checkout");
    if (signal.orderProgress === "pending_fulfillment")
      reasonCodes.push("Pending fulfillment");
    if (signal.transferStatus === "in_review")
      reasonCodes.push("Transfer option");
    if (reasonCodes.length === 0) reasonCodes.push("Inventory review");

    return {
      id: signal.id,
      createdAt: signal.createdAt,
      createdDate: formatDate(signal.createdAt),
      product: signal.productName ?? signal.productFamily.name,
      packageSize: signal.packageSize ?? "N/A",
      manufacturer: signal.productFamily.manufacturer.name,
      location: signal.location?.name ?? "Company-wide",
      actionType,
      recommendedQty:
        signal.recommendedOrderQty && signal.recommendedOrderQty > 0
          ? `${signal.recommendedOrderQty.toLocaleString()} ${signal.recommendedOrderUnit ?? ""}`.trim()
          : "None",
      reasonCodes,
      status,
      statusVariant: statusBadgeVariant(
        status === "Open"
          ? "open"
          : status === "Approved"
            ? "approved"
            : status.toLowerCase().replaceAll(" ", "_")
      ),
      severity: signal.severity,
      sourceScreen:
        actionType === "Transfer review"
          ? "Transfers"
          : signal.location
            ? "Location Detail"
            : "Company Overview",
      tab,
      orderProgress: signal.orderProgress,
      suggestedAction: signal.suggestedAction,
    };
  });

  const filtered = rows
    .filter((row) => row.tab === selectedTab)
    .filter((row) => {
      if (selectedStatus === "all") return true;
      return row.status.toLowerCase().replaceAll(" ", "_") === selectedStatus;
    })
    .filter((row) => {
      if (selectedActionType === "all") return true;
      return row.actionType.toLowerCase().replaceAll(" ", "_") === selectedActionType;
    });

  const openCount = rows.filter((row) => row.tab === "open").length;
  const progressCount = rows.filter((row) => row.tab === "progress").length;
  const historyCount = rows.filter((row) => row.tab === "history").length;
  const urgentOpenCount = rows.filter(
    (row) => row.tab === "open" && row.severity === "Urgent"
  ).length;
  const pendingFulfillmentCount = rows.filter(
    (row) => row.orderProgress === "pending_fulfillment"
  ).length;

  return (
    <DashboardShell>
      <DashboardHeader
        title="Action Center"
        subtitle="Single queue for approvals, in-progress work, and action history."
      />

      <div className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Open Actions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {openCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Awaiting action
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Urgent Open Actions</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {urgentOpenCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Highest priority work
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">In Progress</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {progressCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Accepted and moving through workflow
            </p>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">History</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {historyCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Approved, fulfilled, or completed
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              <Link
                href={buildHref("open", selectedStatus, selectedActionType)}
                className={
                  selectedTab === "open"
                    ? primaryBlueActionClasses(
                        "rounded-lg px-4 py-2 text-sm font-semibold"
                      )
                    : "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                }
              >
                Open Actions
              </Link>

              <Link
                href={buildHref("progress", selectedStatus, selectedActionType)}
                className={
                  selectedTab === "progress"
                    ? primaryBlueActionClasses(
                        "rounded-lg px-4 py-2 text-sm font-semibold"
                      )
                    : "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                }
              >
                In Progress
              </Link>

              <Link
                href={buildHref("history", selectedStatus, selectedActionType)}
                className={
                  selectedTab === "history"
                    ? primaryBlueActionClasses(
                        "rounded-lg px-4 py-2 text-sm font-semibold"
                      )
                    : "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                }
              >
                History
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusBadge variant="warning">Urgent: {urgentOpenCount}</StatusBadge>
              <StatusBadge variant="review">
                Pending Fulfillment: {pendingFulfillmentCount}
              </StatusBadge>
            </div>
          </div>

          <form method="get" className="mt-5 grid gap-3 md:grid-cols-3">
            <input type="hidden" name="tab" value={selectedTab} />

            <select
              name="status"
              defaultValue={selectedStatus}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
            >
              <option value="all">Status</option>
              <option value="open">Open</option>
              <option value="in_review">In Review</option>
              <option value="approved">Approved</option>
              <option value="draft_created">Draft Created</option>
              <option value="awaiting_checkout">Awaiting Checkout</option>
              <option value="order_submitted">Order Submitted</option>
              <option value="pending_fulfillment">Pending Fulfillment</option>
              <option value="fulfilled">Fulfilled</option>
            </select>

            <select
              name="actionType"
              defaultValue={selectedActionType}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
            >
              <option value="all">Action Type</option>
              <option value="reorder_approval">Reorder approval</option>
              <option value="reorder">Reorder</option>
              <option value="transfer_review">Transfer review</option>
            </select>

            <button
              type="submit"
              className={primaryBlueActionClasses(
                "rounded-lg px-4 py-2 text-sm font-semibold"
              )}
            >
              Apply filters
            </button>
          </form>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {selectedTab === "open"
                ? "Open Action Queue"
                : selectedTab === "progress"
                  ? "In Progress Queue"
                  : "Action History"}
            </h2>
            <p className="text-sm text-slate-600">
              {selectedTab === "open"
                ? "All active recommendations awaiting action."
                : selectedTab === "progress"
                  ? "Accepted work moving through the order workflow."
                  : "Closed, approved, fulfilled, or completed actions."}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-700">
                <tr>
                  <th className="px-5 py-3 font-semibold">Created</th>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Action Type</th>
                  <th className="px-5 py-3 font-semibold">Recommended Qty</th>
                  <th className="px-5 py-3 font-semibold">Reason</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Source</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200 align-top">
                    <td className="px-5 py-4 text-slate-700">
                      {row.createdDate}
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">{row.product}</div>
                      <div className="text-sm text-slate-600">
                        {row.packageSize} · {row.manufacturer}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {row.location}
                    </td>

                    <td className="px-5 py-4 text-slate-700">{row.actionType}</td>

                    <td className="px-5 py-4 text-slate-700">
                      {row.recommendedQty}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex max-w-xs flex-wrap gap-2">
                        {row.reasonCodes.map((reason) => (
                          <span
                            key={`${row.id}-${reason}`}
                            className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge variant={row.statusVariant}>
                        {row.status}
                      </StatusBadge>
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {row.sourceScreen}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-2">
                        {selectedTab === "open" ? (
                          <>
                            <Link
                              href={`/parcel-handoff/${row.id}`}
                              className={primaryBlueActionClasses(
                                "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold"
                              )}
                            >
                              Accept
                            </Link>
                            <button
                              type="button"
                              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Defer
                            </button>
                          </>
                        ) : selectedTab === "progress" ? (
                          <>
                            <Link
                              href={`/parcel-handoff/${row.id}`}
                              className={primaryBlueActionClasses(
                                "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold"
                              )}
                            >
                              Review
                            </Link>
                            <button
                              type="button"
                              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Add Note
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={primaryBlueActionClasses(
                              "inline-flex items-center justify-center rounded-lg px-3 py-2 text-sm font-semibold"
                            )}
                          >
                            Reopen
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No actions match the current filters.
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
