"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import {
  DEMO_MANUFACTURER_OPTIONS,
  type ViewerContext,
} from "@/lib/viewer-config";

const retailerNavItems = [
  { href: "/company", label: "Company Overview" },
  { href: "/actions", label: "Action Center" },
  { href: "/locations", label: "Locations" },
  { href: "/transfers", label: "Transfers" },
  { href: "/families", label: "Product Families" },
  { href: "/admin", label: "Admin / Data Health" },
];

const manufacturerNavItems = [
  { href: "/manufacturer", label: "Manufacturer Portal" },
];

export function Sidebar({ viewerContext }: { viewerContext: ViewerContext }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQuery = searchParams.toString();
  const redirectTarget = currentQuery ? `${pathname}?${currentQuery}` : pathname;
  const navItems =
    viewerContext.role === "manufacturer" ? manufacturerNavItems : retailerNavItems;
  const manufacturerLabel =
    DEMO_MANUFACTURER_OPTIONS.find(
      (option) => option.value === viewerContext.manufacturerName
    )?.label ?? viewerContext.manufacturerName ?? "Manufacturer";

  const isActive = (href: string) => {
    if (href === "/company") {
      return pathname === "/company";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="flex min-h-screen w-72 flex-col border-r border-slate-800 bg-slate-950 text-white">
      <div className="border-b border-slate-800 px-6 py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Parcel
        </p>

        <h1 className="mt-2 text-3xl font-semibold leading-tight text-white">
          Inventory Intelligence
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-300">
          {viewerContext.role === "manufacturer"
            ? "Retailer-approved portfolio visibility for manufacturer planning"
            : "Retailer-powered demand, depletion, and reorder intelligence"}
        </p>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-2">
            <Image
              src="/central-prairie-logo.png"
              alt="Central Prairie Cooperative logo"
              width={32}
              height={32}
              className="h-full w-full object-contain"
            />
          </div>
          <p className="text-sm font-semibold text-white">
            {viewerContext.role === "manufacturer"
              ? manufacturerLabel
              : "Central Prairie Cooperative"}
          </p>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Demo Viewer
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/viewer?role=retailer&redirect=${encodeURIComponent(redirectTarget)}`}
              className={
                viewerContext.role === "retailer"
                  ? "rounded-full bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
              }
            >
              Retailer
            </Link>
            {DEMO_MANUFACTURER_OPTIONS.map((option) => (
              <Link
                key={option.value}
                href={`/viewer?role=manufacturer&manufacturer=${encodeURIComponent(
                  option.value
                )}&redirect=${encodeURIComponent("/manufacturer")}`}
                className={
                  viewerContext.role === "manufacturer" &&
                  viewerContext.manufacturerName === option.value
                    ? "rounded-full bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
                }
              >
                {option.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-4 py-6">
        {navItems.map((item) => {
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "block rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-semibold text-white shadow-sm"
                  : "block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
