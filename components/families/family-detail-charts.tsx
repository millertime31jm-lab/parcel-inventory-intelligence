"use client";

import {
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { ManufacturerPosition } from "@/lib/families/detailMetrics";
import type { ProductMigrationSeriesPoint } from "@/lib/families/trends";

function percentLabel(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function FamilyManufacturerShareChart({
  data,
  colors,
}: {
  data: ManufacturerPosition[];
  colors: Record<string, string>;
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="inventoryValue"
            nameKey="manufacturerName"
            innerRadius={62}
            outerRadius={94}
            paddingAngle={2}
          >
            {data.map((entry) => (
              <Cell
                key={entry.manufacturerId}
                fill={colors[entry.manufacturerName] ?? "#1d4ed8"}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, _name, payload) => [
              `${payload?.payload?.manufacturerName ?? ""}: ${Math.round(
                payload?.payload?.shareOfFamilyWallet * 100
              )}% | ${new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
                notation: Number(value) >= 1000 ? "compact" : "standard",
              }).format(Number(value))}`,
              "Current Position",
            ]}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FamilyProductMigrationChart({
  data,
  colors,
}: {
  data: ProductMigrationSeriesPoint[];
  colors: Record<string, string>;
}) {
  const lineKeys = Object.keys(data[0] ?? {}).filter((key) => key !== "period");

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 4, right: 20, top: 8, bottom: 0 }}>
          <XAxis dataKey="period" stroke="#64748b" tickLine={false} axisLine={false} />
          <YAxis
            stroke="#64748b"
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={(value: number) => percentLabel(value)}
          />
          <Tooltip
            formatter={(value: number, name: string) => [percentLabel(Number(value)), name]}
            labelFormatter={(label) => `Period: ${label}`}
          />
          <Legend />
          {lineKeys.map((key) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={colors[key] ?? "#1d4ed8"}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
