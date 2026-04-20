import Link from "next/link";

type FilterOption = {
  label: string;
  value: string;
};

export function FilterBar({
  basePath,
  locationOptions,
  manufacturerOptions,
  statusOptions,
  selectedLocation,
  selectedManufacturer,
  selectedStatus,
}: {
  basePath: string;
  locationOptions: FilterOption[];
  manufacturerOptions: FilterOption[];
  statusOptions: FilterOption[];
  selectedLocation: string;
  selectedManufacturer: string;
  selectedStatus: string;
}) {
  const buildHref = (
    nextLocation: string,
    nextManufacturer: string,
    nextStatus: string
  ) => {
    const params = new URLSearchParams();

    if (nextLocation && nextLocation !== "all") {
      params.set("location", nextLocation);
    }

    if (nextManufacturer && nextManufacturer !== "all") {
      params.set("manufacturer", nextManufacturer);
    }

    if (nextStatus && nextStatus !== "all") {
      params.set("status", nextStatus);
    }

    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  return (
    <div className="mb-6 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Location
          </p>
          <div className="flex flex-wrap gap-2">
            {locationOptions.map((option) => {
              const active = selectedLocation === option.value;

              return (
                <Link
                  key={option.value}
                  href={buildHref(
                    option.value,
                    selectedManufacturer,
                    selectedStatus
                  )}
                  className={
                    active
                      ? "rounded-full bg-blue-700 px-3 py-2 text-xs font-semibold text-white"
                      : "rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                >
                  {option.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Manufacturer
          </p>
          <div className="flex flex-wrap gap-2">
            {manufacturerOptions.map((option) => {
              const active = selectedManufacturer === option.value;

              return (
                <Link
                  key={option.value}
                  href={buildHref(
                    selectedLocation,
                    option.value,
                    selectedStatus
                  )}
                  className={
                    active
                      ? "rounded-full bg-blue-700 px-3 py-2 text-xs font-semibold text-white"
                      : "rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                >
                  {option.label}
                </Link>
              );
            })}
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
                <Link
                  key={option.value}
                  href={buildHref(
                    selectedLocation,
                    selectedManufacturer,
                    option.value
                  )}
                  className={
                    active
                      ? "rounded-full bg-blue-700 px-3 py-2 text-xs font-semibold text-white"
                      : "rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                >
                  {option.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}