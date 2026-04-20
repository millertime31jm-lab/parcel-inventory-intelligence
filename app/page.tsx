import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-16">
        <div className="w-full rounded-2xl border bg-white p-10 shadow-sm">
          <div className="mb-6">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
              Parcel Inventory Intelligence
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight">
              Retailer-powered demand, depletion, and reorder intelligence
            </h1>
            <p className="mt-4 max-w-3xl text-base text-slate-600">
              Thin-slice MVP foundation for company-wide days-of-supply visibility,
              product-family forecasting, and sourcing action workflows.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Link
              href="/company"
              className="rounded-xl border bg-slate-900 px-5 py-4 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Open Company Overview
            </Link>

            <div className="rounded-xl border bg-slate-50 px-5 py-4 text-sm text-slate-600">
              Initial build mode: synthetic data, Parcel-style dashboard shell,
              company-first workflow.
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}