export default function CompanyOverviewPage() {
  const cards = [
    { label: "At-Risk Families", value: "14", note: "Below target DOS" },
    { label: "Open Actions", value: "9", note: "Pending review" },
    { label: "Transfer Opportunities", value: "6", note: "Intra-retailer only" },
    { label: "Freshness Coverage", value: "96%", note: "Last 24 hours" },
  ];

  const rows = [
    {
      family: "Adjuvant",
      manufacturer: "Brandt",
      availableQty: "12,450 gal eq",
      dailyForecast: "420 gal eq/day",
      dos: "29.6",
      trend: "Down",
      locationsAtRisk: "3",
      action: "Review reorder",
    },
    {
      family: "Herbicide",
      manufacturer: "Syngenta",
      availableQty: "8,120 gal eq",
      dailyForecast: "355 gal eq/day",
      dos: "22.9",
      trend: "Down",
      locationsAtRisk: "4",
      action: "Review reorder",
    },
    {
      family: "Surfactant",
      manufacturer: "Brandt",
      availableQty: "14,900 gal eq",
      dailyForecast: "310 gal eq/day",
      dos: "48.1",
      trend: "Stable",
      locationsAtRisk: "1",
      action: "Monitor",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-6 py-5">
          <p className="text-sm text-slate-500">
            Parcel Inventory Intelligence
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Company Overview
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Company-wide reorder and transfer decision surface ranked by days of supply.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-2xl border bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="mt-2 text-3xl font-semibold">{card.value}</p>
              <p className="mt-1 text-sm text-slate-600">{card.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border bg-white shadow-sm">
          <div className="border-b px-5 py-4">
            <h2 className="text-lg font-semibold">Family Risk Leaderboard</h2>
            <p className="text-sm text-slate-600">
              Sorted by lowest days of supply first
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-medium">Family</th>
                  <th className="px-5 py-3 font-medium">Manufacturer</th>
                  <th className="px-5 py-3 font-medium">Available Qty</th>
                  <th className="px-5 py-3 font-medium">Daily Forecast</th>
                  <th className="px-5 py-3 font-medium">DOS</th>
                  <th className="px-5 py-3 font-medium">Trend</th>
                  <th className="px-5 py-3 font-medium">Locations at Risk</th>
                  <th className="px-5 py-3 font-medium">Suggested Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row.family}-${row.manufacturer}`} className="border-t">
                    <td className="px-5 py-4 font-medium">{row.family}</td>
                    <td className="px-5 py-4">{row.manufacturer}</td>
                    <td className="px-5 py-4">{row.availableQty}</td>
                    <td className="px-5 py-4">{row.dailyForecast}</td>
                    <td className="px-5 py-4">{row.dos}</td>
                    <td className="px-5 py-4">{row.trend}</td>
                    <td className="px-5 py-4">{row.locationsAtRisk}</td>
                    <td className="px-5 py-4">
                      <button className="rounded-lg border bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800">
                        {row.action}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}