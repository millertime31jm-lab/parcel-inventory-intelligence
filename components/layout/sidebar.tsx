import Link from "next/link";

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
      </div>

      <nav className="flex-1 space-y-1 px-4 py-6">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}