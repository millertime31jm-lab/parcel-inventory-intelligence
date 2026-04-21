"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { primaryBlueActionClasses } from "@/lib/button-styles";

type FilterOption = {
  label: string;
  value: string;
};

export function TransferFilterBar({
  manufacturerOptions,
  statusOptions,
  priorityOptions,
}: {
  manufacturerOptions: FilterOption[];
  statusOptions: FilterOption[];
  priorityOptions: FilterOption[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedManufacturer = searchParams.get("manufacturer") ?? "all";
  const selectedStatus = searchParams.get("transferStatus") ?? "all";
  const selectedPriority = searchParams.get("priority") ?? "all";

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (!value || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    const query = params.toString();
    router.push(query ? `?${query}` : window.location.pathname);
  };

  const resetFilters = () => {
    router.push(window.location.pathname);
  };

  return (
    <div className="mb-6 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="transfer-manufacturer-filter"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Manufacturer
            </label>
            <select
              id="transfer-manufacturer-filter"
              value={selectedManufacturer}
              onChange={(e) => updateParam("manufacturer", e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-600"
            >
              {manufacturerOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="transfer-status-filter"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Transfer Status
            </label>
            <select
              id="transfer-status-filter"
              value={selectedStatus}
              onChange={(e) => updateParam("transferStatus", e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-600"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Priority
          </p>
          <div className="flex flex-wrap gap-2">
            {priorityOptions.map((option) => {
              const active = selectedPriority === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateParam("priority", option.value)}
                  className={
                    active
                      ? primaryBlueActionClasses(
                          "rounded-full px-3 py-2 text-xs font-semibold"
                        )
                      : "rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:justify-self-end">
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-w-[110px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Reset filters
          </button>
        </div>
      </div>
    </div>
  );
}
