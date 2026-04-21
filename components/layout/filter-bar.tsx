"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { primaryBlueActionClasses } from "@/lib/button-styles";

type FilterOption = {
  label: string;
  value: string;
};

export function FilterBar({
  locationOptions,
  manufacturerOptions,
  statusOptions,
}: {
  locationOptions: FilterOption[];
  manufacturerOptions: FilterOption[];
  statusOptions: FilterOption[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedLocation = searchParams.get("location") ?? "all";
  const selectedManufacturer = searchParams.get("manufacturer") ?? "all";
  const selectedStatus = searchParams.get("status") ?? "all";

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
              htmlFor="location-filter"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Location
            </label>
            <select
              id="location-filter"
              value={selectedLocation}
              onChange={(e) => updateParam("location", e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-600"
            >
              {locationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="manufacturer-filter"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Manufacturer
            </label>
            <select
              id="manufacturer-filter"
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
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Action Status
          </p>
          <div className="flex flex-wrap gap-2">
            {statusOptions.map((option) => {
              const active = selectedStatus === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => updateParam("status", option.value)}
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
