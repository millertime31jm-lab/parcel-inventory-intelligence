import type { ManufacturerPosition } from "@/lib/families/detailMetrics";

export type FamilyTrendPoint = {
  familyId: string;
  familyName: string;
  period: string;
  manufacturerId: string;
  manufacturerName: string;
  productLineKey: string;
  productLineName: string;
  packageSize: string | null;
  inventoryValue: number;
  purchasedValue: number;
  purchasedUnits: number;
  shareOfFamilyWallet: number;
  shareOfManufacturerWalletInFamily: number;
};

export type ProductMigrationSeriesPoint = {
  period: string;
  [productLineName: string]: number | string;
};

export type ProductLineTrendSummary = {
  productLineName: string;
  manufacturerName: string;
  latestShareOfFamilyWallet: number;
  trend: "Rising" | "Stable" | "Softening";
};

type TrendSeed = {
  productLineKey: string;
  productLineName: string;
  manufacturerName: string;
  packageSize: string | null;
  purchasedValueByPeriod: Record<string, number>;
  purchasedUnitsByPeriod: Record<string, number>;
};

const PERIODS = ["2024", "2025", "2026"];

function deriveTrendLabel(values: number[]): "Rising" | "Stable" | "Softening" {
  if (values.length < 2) {
    return "Stable";
  }

  const delta = values[values.length - 1] - values[0];

  if (delta > 0.04) {
    return "Rising";
  }

  if (delta < -0.04) {
    return "Softening";
  }

  return "Stable";
}

function normalizeManufacturerId(name: string, positions: ManufacturerPosition[]) {
  return (
    positions.find((position) => position.manufacturerName === name)?.manufacturerId ??
    `derived-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`
  );
}

function buildPresetTrendSeeds(
  familyName: string,
  manufacturerPositions: ManufacturerPosition[]
): TrendSeed[] {
  if (familyName.toLowerCase() === "herbicide") {
    return [
      {
        productLineKey: "acuron",
        productLineName: "Acuron",
        manufacturerName: "Syngenta",
        packageSize: "2.5 gal jug",
        purchasedValueByPeriod: { "2024": 142000, "2025": 92000, "2026": 51000 },
        purchasedUnitsByPeriod: { "2024": 640, "2025": 390, "2026": 215 },
      },
      {
        productLineKey: "acuron-gt",
        productLineName: "Acuron GT",
        manufacturerName: "Syngenta",
        packageSize: "2.5 gal jug",
        purchasedValueByPeriod: { "2024": 26000, "2025": 71000, "2026": 104000 },
        purchasedUnitsByPeriod: { "2024": 110, "2025": 300, "2026": 445 },
      },
      {
        productLineKey: "storen",
        productLineName: "Storen",
        manufacturerName: "Syngenta",
        packageSize: "2.5 gal jug",
        purchasedValueByPeriod: { "2024": 8000, "2025": 36000, "2026": 83000 },
        purchasedUnitsByPeriod: { "2024": 30, "2025": 142, "2026": 315 },
      },
      {
        productLineKey: "roundup-powermax",
        productLineName: "Roundup PowerMAX",
        manufacturerName: "Bayer",
        packageSize: "2.5 gal jug",
        purchasedValueByPeriod: { "2024": 118000, "2025": 109000, "2026": 101000 },
        purchasedUnitsByPeriod: { "2024": 510, "2025": 470, "2026": 445 },
      },
      {
        productLineKey: "liberty-280-sl",
        productLineName: "Liberty 280 SL",
        manufacturerName: "Bayer",
        packageSize: "2.5 gal jug",
        purchasedValueByPeriod: { "2024": 69000, "2025": 76000, "2026": 72000 },
        purchasedUnitsByPeriod: { "2024": 280, "2025": 308, "2026": 292 },
      },
      {
        productLineKey: "degree-xtra",
        productLineName: "Degree Xtra",
        manufacturerName: "Corteva",
        packageSize: "2.5 gal jug",
        purchasedValueByPeriod: { "2024": 54000, "2025": 57000, "2026": 60000 },
        purchasedUnitsByPeriod: { "2024": 238, "2025": 245, "2026": 258 },
      },
    ];
  }

  const fallbackPositions = manufacturerPositions.slice(0, Math.max(manufacturerPositions.length, 1));

  if (fallbackPositions.length === 0) {
    return [];
  }

  return fallbackPositions.map((manufacturer, index) => {
    const baseline = manufacturer.inventoryValue > 0 ? manufacturer.inventoryValue * 2.2 : 40000;
    const direction = index % 3 === 0 ? 1 : index % 3 === 1 ? 0 : -1;

    return {
      productLineKey: `${manufacturer.manufacturerId}-core`,
      productLineName: `${manufacturer.manufacturerName} Core`,
      manufacturerName: manufacturer.manufacturerName,
      packageSize: null,
      purchasedValueByPeriod: {
        "2024": baseline * (direction === -1 ? 1.18 : direction === 1 ? 0.86 : 1),
        "2025": baseline,
        "2026": baseline * (direction === 1 ? 1.16 : direction === -1 ? 0.84 : 1.02),
      },
      purchasedUnitsByPeriod: {
        "2024": Math.max(Math.round(baseline / 320), 12),
        "2025": Math.max(Math.round(baseline / 300), 12),
        "2026": Math.max(Math.round(baseline / 285), 12),
      },
    };
  });
}

export function buildFamilyTrendPoints({
  familyId,
  familyName,
  manufacturerPositions,
}: {
  familyId: string;
  familyName: string;
  manufacturerPositions: ManufacturerPosition[];
}): FamilyTrendPoint[] {
  const seeds = buildPresetTrendSeeds(familyName, manufacturerPositions);

  return PERIODS.flatMap((period) => {
    const totalFamilyValue = seeds.reduce(
      (sum, seed) => sum + (seed.purchasedValueByPeriod[period] ?? 0),
      0
    );

    const manufacturerTotals = seeds.reduce<Record<string, number>>((acc, seed) => {
      const currentValue = seed.purchasedValueByPeriod[period] ?? 0;
      acc[seed.manufacturerName] = (acc[seed.manufacturerName] ?? 0) + currentValue;
      return acc;
    }, {});

    return seeds.map((seed) => {
      const inventoryValue = seed.purchasedValueByPeriod[period] ?? 0;
      const manufacturerTotal = manufacturerTotals[seed.manufacturerName] ?? 0;

      return {
        familyId,
        familyName,
        period,
        manufacturerId: normalizeManufacturerId(seed.manufacturerName, manufacturerPositions),
        manufacturerName: seed.manufacturerName,
        productLineKey: seed.productLineKey,
        productLineName: seed.productLineName,
        packageSize: seed.packageSize,
        inventoryValue,
        purchasedValue: inventoryValue,
        purchasedUnits: seed.purchasedUnitsByPeriod[period] ?? 0,
        shareOfFamilyWallet: totalFamilyValue > 0 ? inventoryValue / totalFamilyValue : 0,
        shareOfManufacturerWalletInFamily:
          manufacturerTotal > 0 ? inventoryValue / manufacturerTotal : 0,
      };
    });
  });
}

export function buildProductMigrationSeries(points: FamilyTrendPoint[]) {
  const grouped = new Map<string, ProductMigrationSeriesPoint>();

  for (const point of points) {
    const current = grouped.get(point.period) ?? { period: point.period };
    current[point.productLineName] = Number(
      point.shareOfFamilyWallet.toFixed(4)
    );
    grouped.set(point.period, current);
  }

  return Array.from(grouped.values()).sort((a, b) =>
    String(a.period).localeCompare(String(b.period))
  );
}

export function buildProductLineTrendSummaries(points: FamilyTrendPoint[]) {
  const grouped = new Map<string, FamilyTrendPoint[]>();

  for (const point of points) {
    const bucket = grouped.get(point.productLineKey) ?? [];
    bucket.push(point);
    grouped.set(point.productLineKey, bucket);
  }

  return Array.from(grouped.values())
    .map((group) => {
      const ordered = group.sort((a, b) => a.period.localeCompare(b.period));
      const values = ordered.map((point) => point.shareOfFamilyWallet);
      const latest = ordered[ordered.length - 1];

      return {
        productLineName: latest.productLineName,
        manufacturerName: latest.manufacturerName,
        latestShareOfFamilyWallet: latest.shareOfFamilyWallet,
        trend: deriveTrendLabel(values),
      };
    })
    .sort((a, b) => {
      if (b.latestShareOfFamilyWallet !== a.latestShareOfFamilyWallet) {
        return b.latestShareOfFamilyWallet - a.latestShareOfFamilyWallet;
      }

      return a.productLineName.localeCompare(b.productLineName);
    });
}
