"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/company", label: "Company Overview" },
  { href: "/families", label: "Product Families" },
  { href: "/locations", label: "Locations" },
  { href: "/transfers", label: "Transfers" },
  { href: "/actions", label: "Action Center" },
  { href: "/manufacturer", label: "Manufacturer Portal" },
  { href: "/admin", label: "Admin / Data Health" },
];

export function Sidebar() {
  const pathname = usePathname();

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
          Retailer-powered demand, depletion, and reorder intelligence
        </p>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Current Retailer
          </p>
          <p className="mt-1 text-sm font-medium text-white">
            Central Prairie Cooperative
          </p>
          <p className="mt-1 text-xs text-slate-400">
            South Central network demo
          </p>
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