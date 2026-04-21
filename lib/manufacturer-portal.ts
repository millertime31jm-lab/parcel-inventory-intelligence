import type { ProductMigrationSeriesPoint } from "@/lib/families/trends";
import { deriveLine } from "@/lib/families/detailMetrics";
import { buildFamilyTrendPoints } from "@/lib/families/trends";

type PortalSignalInput = {
  id: string;
  retailerId: string;
  productFamilyId: string;
  productName: string | null;
  productDesc: string | null;
  packageSize: string | null;
  productId: string | null;
  itemNumber: string | null;
  onHandQty: number | null;
  onHandValue: number | null;
  acquisitionCost: number | null;
  recommendedOrderQty: number | null;
  orderProgress: string;
  trend: string;
  productFamily: {
    id: string;
    name: string;
    manufacturer: {
      id: string;
      name: string;
    };
  };
};

type TrendDirection = "Rising" | "Stable" | "Softening";

type ViewerProductAggregate = {
  productLineKey: string;
  productLineName: string;
  packageSize: string;
  unitValue: number;
  onHandQty: number;
  onHandValue: number;
  orderedQty: number;
  orderedValue: number;
  trendVotes: TrendDirection[];
};

type InventoryMovementPoint = {
  period: string;
  productLineName: string;
  packageSize: string;
  beginningOnHandQty: number;
  purchasedQty: number;
  endingOnHandQty: number;
  beginningOnHandValue: number;
  purchasedValue: number;
  endingOnHandValue: number;
};

type ViewerProductHistoryPoint = {
  period: string;
  productLineName: string;
  packageSize: string;
  depletionValue: number;
  depletionQty: number;
  shareOfYourWallet: number;
};

export type ManufacturerPortalRow = {
  retailerId: string;
  retailerName: string;
  familyId: string;
  familyName: string;
  familyValue: number;
  yourShareOfWallet: number;
  yourValue: number;
  yourOnHandQty: number;
  yourOnHandValue: number;
  yourOrderedQty: number;
  yourOrderedValue: number;
  recentDepletionQty: number;
  recentDepletionValue: number;
  depletionRateQty: number;
  depletionRateValue: number;
  shareTrend: TrendDirection;
  potentialValue: number;
  competition: {
    manufacturerName: string;
    shareOfWallet: number;
    trend: TrendDirection;
  }[];
  sharingStatus: "On" | "Off";
  opportunity: "Defend" | "Expand" | "Recover" | "Monitor";
};

export type ManufacturerFamilyDetail = {
  retailerId: string;
  retailerName: string;
  familyId: string;
  familyName: string;
  familyValue: number;
  yourValue: number;
  yourShareOfWallet: number;
  yourOnHandQty: number;
  yourOnHandValue: number;
  yourOrderedQty: number;
  yourOrderedValue: number;
  recentDepletionQty: number;
  recentDepletionValue: number;
  depletionRateQty: number;
  depletionRateValue: number;
  yourShareTrend: TrendDirection;
  potentialValue: number;
  marketStructure: {
    manufacturerName: string;
    shareOfWallet: number;
    trend: TrendDirection;
    isViewer: boolean;
    notes: string;
  }[];
  yourProducts: {
    productLineName: string;
    packageSize: string;
    onHandQty: number;
    onHandValue: number;
    orderedQty: number;
    orderedValue: number;
    recentDepletionQty: number;
    recentDepletionValue: number;
    depletionRateQty: number;
    depletionRateValue: number;
    trend: TrendDirection;
    shareOfYourWallet: number;
    shareOfFamilyWallet: number;
  }[];
  yourProductSeries: ProductMigrationSeriesPoint[];
  competition: {
    manufacturerName: string;
    shareOfWallet: number;
    trend: TrendDirection;
    position: "Leading" | "Mid-tier" | "Emerging" | "Minor";
  }[];
  opportunitySignal: "Defend" | "Expand" | "Recover" | "Monitor";
};

const NAMED_COMPETITOR_ORDER = [
  "Bayer",
  "Syngenta",
  "Corteva",
  "BASF",
  "AMVAC",
  "Brandt",
  "FMC",
  "Verdesian",
  "Winfield",
  "CHS",
] as const;

const DISPLAY_NAME_MAP: Record<string, string> = {
  BAYER: "Bayer",
  SYNGENTA: "Syngenta",
  CORTEVA: "Corteva",
  BASF: "BASF",
  AMVAC: "AMVAC",
  BRANDT: "Brandt",
  FMC: "FMC",
  VERDESIAN: "Verdesian",
  WINFIELD: "Winfield",
  "WINFIELD UNITED": "Winfield",
  CHS: "CHS",
  OTHER: "Other",
};

const MOVEMENT_PERIODS = ["2026-01", "2026-02", "2026-03"] as const;
const DAYS_IN_PERIOD = 30;

function toDisplayManufacturerName(name: string) {
  const normalized = name.trim().toUpperCase();
  return DISPLAY_NAME_MAP[normalized] ?? name;
}

function normalizeSignalTrend(trend: string): TrendDirection {
  const normalized = trend.trim().toLowerCase();

  if (normalized.includes("up") || normalized.includes("rise")) {
    return "Rising";
  }

  if (normalized.includes("down") || normalized.includes("soft")) {
    return "Softening";
  }

  return "Stable";
}

function normalizeShareTrend(values: number[]): TrendDirection {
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

function normalizeValueTrend(values: number[]): TrendDirection {
  if (values.length < 2) {
    return "Stable";
  }

  const baseline = Math.max(Math.abs(values[0]), 1);
  const change = (values[values.length - 1] - values[0]) / baseline;

  if (change > 0.08) {
    return "Rising";
  }

  if (change < -0.08) {
    return "Softening";
  }

  return "Stable";
}

function getOpportunitySignal({
  yourShare,
  shareTrend,
  familyValue,
}: {
  yourShare: number;
  shareTrend: TrendDirection;
  familyValue: number;
}): "Defend" | "Expand" | "Recover" | "Monitor" {
  if (yourShare >= 0.35 && shareTrend === "Softening") {
    return "Defend";
  }

  if (yourShare >= 0.15 && familyValue >= 100000) {
    return "Expand";
  }

  if (shareTrend === "Softening" && familyValue >= 75000) {
    return "Recover";
  }

  return "Monitor";
}

function getCompetitivePosition(share: number) {
  if (share >= 0.3) return "Leading";
  if (share >= 0.15) return "Mid-tier";
  if (share >= 0.05) return "Emerging";
  return "Minor";
}

function getUnitValue(signal: PortalSignalInput) {
  if ((signal.acquisitionCost ?? 0) > 0) {
    return signal.acquisitionCost ?? 0;
  }

  if ((signal.onHandQty ?? 0) > 0 && (signal.onHandValue ?? 0) > 0) {
    return (signal.onHandValue ?? 0) / Math.max(signal.onHandQty ?? 0, 1);
  }

  return 0;
}

function isOpenOrder(signal: PortalSignalInput) {
  return signal.orderProgress !== "fulfilled";
}

function getTrendMultipliers(trend: TrendDirection) {
  if (trend === "Rising") {
    return [0.78, 0.9, 1.02];
  }

  if (trend === "Softening") {
    return [1.06, 0.92, 0.78];
  }

  return [0.92, 0.95, 0.98];
}

function buildCurrentManufacturerBreakdown(signals: PortalSignalInput[]) {
  const familyValue = signals.reduce((sum, signal) => sum + (signal.onHandValue ?? 0), 0);
  const byManufacturer = new Map<
    string,
    { manufacturerName: string; value: number; productLines: Set<string> }
  >();

  for (const signal of signals) {
    const line = deriveLine(signal);
    const manufacturerName = toDisplayManufacturerName(line.manufacturerName);
    const entry = byManufacturer.get(manufacturerName) ?? {
      manufacturerName,
      value: 0,
      productLines: new Set<string>(),
    };
    entry.value += signal.onHandValue ?? 0;
    entry.productLines.add(`${line.productLineKey}:${signal.packageSize ?? "n/a"}`);
    byManufacturer.set(manufacturerName, entry);
  }

  return {
    familyValue,
    manufacturers: Array.from(byManufacturer.values())
      .map((entry) => ({
        manufacturerName: entry.manufacturerName,
        value: entry.value,
        shareOfWallet: familyValue > 0 ? entry.value / familyValue : 0,
        productCount: entry.productLines.size,
      }))
      .sort((a, b) => b.shareOfWallet - a.shareOfWallet),
  };
}

function buildManufacturerShareTrends({
  familyId,
  familyName,
  manufacturerNames,
}: {
  familyId: string;
  familyName: string;
  manufacturerNames: string[];
}) {
  const positions = manufacturerNames.map((manufacturerName) => ({
    manufacturerId: `portal-${manufacturerName.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`,
    manufacturerName,
    inventoryValue: 1,
    shareOfFamilyWallet: 0,
    productCount: 1,
  }));

  const trendPoints = buildFamilyTrendPoints({
    familyId,
    familyName,
    manufacturerPositions: positions,
  });

  const byManufacturer = new Map<string, number[]>();

  for (const point of trendPoints) {
    const manufacturerName = toDisplayManufacturerName(point.manufacturerName);
    const bucket = byManufacturer.get(manufacturerName) ?? [];
    bucket.push(point.shareOfFamilyWallet);
    byManufacturer.set(manufacturerName, bucket);
  }

  return {
    trendPoints,
    manufacturerTrends: Array.from(byManufacturer.entries()).reduce<Record<string, TrendDirection>>(
      (acc, [manufacturerName, values]) => {
        acc[manufacturerName] = normalizeShareTrend(values);
        return acc;
      },
      {}
    ),
  };
}

function aggregateNamedCompetitors(
  manufacturers: {
    manufacturerName: string;
    shareOfWallet: number;
    trend: TrendDirection;
  }[],
  viewerManufacturerName: string
) {
  const named = [];
  let otherShare = 0;
  const otherTrends: number[] = [];

  for (const manufacturer of manufacturers) {
    if (manufacturer.manufacturerName === viewerManufacturerName) {
      continue;
    }

    if (NAMED_COMPETITOR_ORDER.includes(manufacturer.manufacturerName as never)) {
      named.push(manufacturer);
    } else {
      otherShare += manufacturer.shareOfWallet;
      otherTrends.push(
        manufacturer.trend === "Rising"
          ? 1
          : manufacturer.trend === "Softening"
            ? -1
            : 0
      );
    }
  }

  if (otherShare > 0) {
    const trendScore = otherTrends.reduce((sum, value) => sum + value, 0);
    named.push({
      manufacturerName: "Other",
      shareOfWallet: otherShare,
      trend:
        trendScore > 0
          ? "Rising"
          : trendScore < 0
            ? "Softening"
            : "Stable",
    });
  }

  return named.sort((a, b) => b.shareOfWallet - a.shareOfWallet);
}

function buildViewerProductAggregates({
  signals,
  viewerManufacturerName,
}: {
  signals: PortalSignalInput[];
  viewerManufacturerName: string;
}) {
  const grouped = new Map<string, ViewerProductAggregate>();

  for (const signal of signals) {
    const line = deriveLine(signal);
    const manufacturerName = toDisplayManufacturerName(line.manufacturerName);

    if (manufacturerName !== viewerManufacturerName) {
      continue;
    }

    const key = `${line.productLineKey}:${signal.packageSize ?? "N/A"}`;
    const unitValue = getUnitValue(signal);
    const orderedQty = isOpenOrder(signal) ? Math.max(signal.recommendedOrderQty ?? 0, 0) : 0;
    const aggregate = grouped.get(key) ?? {
      productLineKey: line.productLineKey,
      productLineName: line.productLineName,
      packageSize: signal.packageSize ?? "N/A",
      unitValue,
      onHandQty: 0,
      onHandValue: 0,
      orderedQty: 0,
      orderedValue: 0,
      trendVotes: [],
    };

    aggregate.unitValue = aggregate.unitValue > 0 ? aggregate.unitValue : unitValue;
    aggregate.onHandQty += signal.onHandQty ?? 0;
    aggregate.onHandValue += signal.onHandValue ?? 0;
    aggregate.orderedQty += orderedQty;
    aggregate.orderedValue += orderedQty * unitValue;
    aggregate.trendVotes.push(normalizeSignalTrend(signal.trend));
    grouped.set(key, aggregate);
  }

  return Array.from(grouped.values()).sort((a, b) => b.onHandValue - a.onHandValue);
}

function deriveSyntheticTrend(values: TrendDirection[]) {
  const score = values.reduce((sum, value) => {
    if (value === "Rising") return sum + 1;
    if (value === "Softening") return sum - 1;
    return sum;
  }, 0);

  if (score > 0) {
    return "Rising";
  }

  if (score < 0) {
    return "Softening";
  }

  return "Stable";
}

function buildMovementHistoryForProduct({
  product,
  purchasedValues,
  purchasedQtys,
  movementTrend,
}: {
  product: ViewerProductAggregate;
  purchasedValues: number[];
  purchasedQtys: number[];
  movementTrend: TrendDirection;
}): InventoryMovementPoint[] {
  const ratios = getTrendMultipliers(movementTrend);
  const points: InventoryMovementPoint[] = [];
  let endingQty = Math.max(product.onHandQty, 0);
  let endingValue = Math.max(product.onHandValue, 0);

  for (let index = MOVEMENT_PERIODS.length - 1; index >= 0; index -= 1) {
    const purchasedQty = Math.max(purchasedQtys[index] ?? 0, 0);
    const purchasedValue = Math.max(purchasedValues[index] ?? 0, 0);
    const unitValue =
      purchasedQty > 0 && purchasedValue > 0
        ? purchasedValue / purchasedQty
        : product.unitValue;
    const depletionQty = Math.max(purchasedQty * ratios[index], 0);
    const depletionValue = Math.max(depletionQty * unitValue, 0);
    const beginningQty = Math.max(endingQty + depletionQty - purchasedQty, endingQty * 0.4);
    const beginningValue = Math.max(
      endingValue + depletionValue - purchasedValue,
      endingValue * 0.4
    );

    points.unshift({
      period: MOVEMENT_PERIODS[index],
      productLineName: product.productLineName,
      packageSize: product.packageSize,
      beginningOnHandQty: beginningQty,
      purchasedQty,
      endingOnHandQty: endingQty,
      beginningOnHandValue: beginningValue,
      purchasedValue,
      endingOnHandValue: endingValue,
    });

    endingQty = beginningQty;
    endingValue = beginningValue;
  }

  return points;
}

function buildViewerProductHistory({
  familyId,
  familyName,
  viewerManufacturerName,
  manufacturerNames,
  products,
}: {
  familyId: string;
  familyName: string;
  viewerManufacturerName: string;
  manufacturerNames: string[];
  products: ViewerProductAggregate[];
}) {
  const positions = manufacturerNames.map((manufacturerName) => ({
    manufacturerId: `portal-${manufacturerName.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`,
    manufacturerName,
    inventoryValue: 1,
    shareOfFamilyWallet: 0,
    productCount: 1,
  }));

  const presetPoints = buildFamilyTrendPoints({
    familyId,
    familyName,
    manufacturerPositions: positions,
  }).filter((point) => toDisplayManufacturerName(point.manufacturerName) === viewerManufacturerName);

  const presetByLine = presetPoints.reduce<Map<string, typeof presetPoints>>((acc, point) => {
    const bucket = acc.get(point.productLineName) ?? [];
    bucket.push(point);
    acc.set(point.productLineName, bucket);
    return acc;
  }, new Map());

  const movementHistory = products.flatMap((product) => {
    const preset = presetByLine
      .get(product.productLineName)
      ?.sort((a, b) => a.period.localeCompare(b.period));
    const productTrend = deriveSyntheticTrend(product.trendVotes);

    if (preset && preset.length > 0) {
      return buildMovementHistoryForProduct({
        product,
        // Demo proxy: we use purchased history when true received history is unavailable.
        purchasedValues: preset.map((point) => point.purchasedValue / 12),
        purchasedQtys: preset.map((point) => point.purchasedUnits / 12),
        movementTrend: normalizeValueTrend(preset.map((point) => point.purchasedValue)),
      });
    }

    const latestPurchasedQty = Math.max(
      product.orderedQty,
      product.onHandQty * 0.55,
      4
    );
    const latestPurchasedValue = Math.max(
      product.orderedValue,
      latestPurchasedQty * product.unitValue,
      500
    );
    const purchaseMultipliers =
      productTrend === "Rising"
        ? [0.78, 0.9, 1]
        : productTrend === "Softening"
          ? [1.08, 0.94, 0.82]
          : [0.94, 0.98, 1];

    return buildMovementHistoryForProduct({
      product,
      purchasedValues: purchaseMultipliers.map(
        (multiplier) => latestPurchasedValue * multiplier
      ),
      purchasedQtys: purchaseMultipliers.map((multiplier) => latestPurchasedQty * multiplier),
      movementTrend: productTrend,
    });
  });

  const history = movementHistory.map((point) => ({
    period: point.period,
    productLineName: point.productLineName,
    packageSize: point.packageSize,
    depletionQty: Math.max(
      point.beginningOnHandQty + point.purchasedQty - point.endingOnHandQty,
      0
    ),
    depletionValue: Math.max(
      point.beginningOnHandValue + point.purchasedValue - point.endingOnHandValue,
      0
    ),
    shareOfYourWallet: 0,
  }));

  const totalsByPeriod = history.reduce<Record<string, number>>((acc, point) => {
    acc[point.period] = (acc[point.period] ?? 0) + point.depletionValue;
    return acc;
  }, {});

  const historyWithShare = history.map((point) => ({
    ...point,
    shareOfYourWallet:
      (totalsByPeriod[point.period] ?? 0) > 0
        ? point.depletionValue / Math.max(totalsByPeriod[point.period] ?? 0, 1)
        : 0,
  }));

  const seriesMap = new Map<string, ProductMigrationSeriesPoint>();

  for (const point of historyWithShare) {
    const current = seriesMap.get(point.period) ?? { period: point.period };
    current[point.productLineName] = Number(point.shareOfYourWallet.toFixed(4));
    seriesMap.set(point.period, current);
  }

  return {
    history: historyWithShare,
    series: Array.from(seriesMap.values()).sort((a, b) =>
      String(a.period).localeCompare(String(b.period))
    ),
  };
}

export function buildManufacturerPortalRow({
  retailerId,
  retailerName,
  familyId,
  familyName,
  sharingStatus,
  viewerManufacturerName,
  signals,
}: {
  retailerId: string;
  retailerName: string;
  familyId: string;
  familyName: string;
  sharingStatus: "On" | "Off";
  viewerManufacturerName: string;
  signals: PortalSignalInput[];
}): ManufacturerPortalRow {
  const { familyValue, manufacturers } = buildCurrentManufacturerBreakdown(signals);
  const { manufacturerTrends } = buildManufacturerShareTrends({
    familyId,
    familyName,
    manufacturerNames: manufacturers.map((manufacturer) => manufacturer.manufacturerName),
  });
  const ownProducts = buildViewerProductAggregates({
    signals,
    viewerManufacturerName,
  });
  const { history } = buildViewerProductHistory({
    familyId,
    familyName,
    viewerManufacturerName,
    manufacturerNames: manufacturers.map((manufacturer) => manufacturer.manufacturerName),
    products: ownProducts,
  });
  const latestPeriod = MOVEMENT_PERIODS[MOVEMENT_PERIODS.length - 1];
  const recentHistory = history.filter((point) => point.period === latestPeriod);

  const yourManufacturer =
    manufacturers.find(
      (manufacturer) => manufacturer.manufacturerName === viewerManufacturerName
    ) ?? {
      manufacturerName: viewerManufacturerName,
      value: 0,
      shareOfWallet: 0,
      productCount: 0,
    };

  const competition = aggregateNamedCompetitors(
    manufacturers.map((manufacturer) => ({
      manufacturerName: manufacturer.manufacturerName,
      shareOfWallet: manufacturer.shareOfWallet,
      trend: manufacturerTrends[manufacturer.manufacturerName] ?? "Stable",
    })),
    viewerManufacturerName
  );

  const shareTrend = manufacturerTrends[viewerManufacturerName] ?? "Stable";
  const potentialValue = Math.max(familyValue - yourManufacturer.value, 0);

  return {
    retailerId,
    retailerName,
    familyId,
    familyName,
    familyValue,
    yourShareOfWallet: yourManufacturer.shareOfWallet,
    yourValue: yourManufacturer.value,
    yourOnHandQty: ownProducts.reduce((sum, product) => sum + product.onHandQty, 0),
    yourOnHandValue: ownProducts.reduce((sum, product) => sum + product.onHandValue, 0),
    yourOrderedQty: ownProducts.reduce((sum, product) => sum + product.orderedQty, 0),
    yourOrderedValue: ownProducts.reduce((sum, product) => sum + product.orderedValue, 0),
    recentDepletionQty: recentHistory.reduce((sum, point) => sum + point.depletionQty, 0),
    recentDepletionValue: recentHistory.reduce((sum, point) => sum + point.depletionValue, 0),
    depletionRateQty:
      recentHistory.reduce((sum, point) => sum + point.depletionQty, 0) / DAYS_IN_PERIOD,
    depletionRateValue:
      recentHistory.reduce((sum, point) => sum + point.depletionValue, 0) / DAYS_IN_PERIOD,
    shareTrend,
    potentialValue,
    competition,
    sharingStatus,
    opportunity: getOpportunitySignal({
      yourShare: yourManufacturer.shareOfWallet,
      shareTrend,
      familyValue,
    }),
  };
}

export function buildManufacturerFamilyDetail({
  retailerId,
  retailerName,
  familyId,
  familyName,
  viewerManufacturerName,
  signals,
}: {
  retailerId: string;
  retailerName: string;
  familyId: string;
  familyName: string;
  viewerManufacturerName: string;
  signals: PortalSignalInput[];
}): ManufacturerFamilyDetail {
  const portalRow = buildManufacturerPortalRow({
    retailerId,
    retailerName,
    familyId,
    familyName,
    sharingStatus: "On",
    viewerManufacturerName,
    signals,
  });

  const { manufacturerTrends } = buildManufacturerShareTrends({
    familyId,
    familyName,
    manufacturerNames: buildCurrentManufacturerBreakdown(signals).manufacturers.map(
      (manufacturer) => manufacturer.manufacturerName
    ),
  });

  const current = buildCurrentManufacturerBreakdown(signals);
  const marketStructure = aggregateNamedCompetitors(
    current.manufacturers.map((manufacturer) => ({
      manufacturerName: manufacturer.manufacturerName,
      shareOfWallet: manufacturer.shareOfWallet,
      trend: manufacturerTrends[manufacturer.manufacturerName] ?? "Stable",
    })),
    ""
  ).map((manufacturer) => ({
    manufacturerName: manufacturer.manufacturerName,
    shareOfWallet: manufacturer.shareOfWallet,
    trend: manufacturer.trend,
    isViewer: manufacturer.manufacturerName === viewerManufacturerName,
    notes:
      manufacturer.manufacturerName === viewerManufacturerName
        ? "Your approved company-level position"
        : manufacturer.manufacturerName === "Other"
          ? "Long-tail competitors grouped to protect detail"
          : "Named competitor view only",
  }));

  if (!marketStructure.some((entry) => entry.manufacturerName === viewerManufacturerName)) {
    const viewerCurrent =
      current.manufacturers.find(
        (manufacturer) => manufacturer.manufacturerName === viewerManufacturerName
      ) ?? {
        manufacturerName: viewerManufacturerName,
        value: 0,
        shareOfWallet: 0,
        productCount: 0,
      };

    marketStructure.unshift({
      manufacturerName: viewerManufacturerName,
      shareOfWallet: viewerCurrent.shareOfWallet,
      trend: portalRow.shareTrend,
      isViewer: true,
      notes: "Your approved company-level position",
    });
  }

  const ownProducts = buildViewerProductAggregates({
    signals,
    viewerManufacturerName,
  });
  const { history, series } = buildViewerProductHistory({
    familyId,
    familyName,
    viewerManufacturerName,
    manufacturerNames: current.manufacturers.map((manufacturer) => manufacturer.manufacturerName),
    products: ownProducts,
  });
  const productHistoryByLine = history.reduce<Map<string, ViewerProductHistoryPoint[]>>(
    (acc, point) => {
      const key = `${point.productLineName}:${point.packageSize}`;
      const bucket = acc.get(key) ?? [];
      bucket.push(point);
      acc.set(key, bucket);
      return acc;
    },
    new Map()
  );
  const yourWalletValue = Math.max(
    ownProducts.reduce((sum, product) => sum + product.onHandValue, 0),
    1
  );

  const yourProducts = ownProducts.map((product) => {
    const lineHistory =
      productHistoryByLine
        .get(`${product.productLineName}:${product.packageSize}`)
        ?.sort((a, b) => a.period.localeCompare(b.period)) ?? [];
    const latestPoint = lineHistory.at(-1);
    const values = lineHistory.map((point) => point.depletionValue);

    return {
      productLineName: product.productLineName,
      packageSize: product.packageSize,
      onHandQty: product.onHandQty,
      onHandValue: product.onHandValue,
      orderedQty: product.orderedQty,
      orderedValue: product.orderedValue,
      recentDepletionQty: latestPoint?.depletionQty ?? 0,
      recentDepletionValue: latestPoint?.depletionValue ?? 0,
      depletionRateQty: (latestPoint?.depletionQty ?? 0) / DAYS_IN_PERIOD,
      depletionRateValue: (latestPoint?.depletionValue ?? 0) / DAYS_IN_PERIOD,
      trend: normalizeValueTrend(values.length > 0 ? values : [0]),
      shareOfYourWallet: product.onHandValue / yourWalletValue,
      shareOfFamilyWallet:
        portalRow.familyValue > 0 ? product.onHandValue / portalRow.familyValue : 0,
    };
  });

  const competition = marketStructure
    .filter((entry) => !entry.isViewer)
    .map((entry) => ({
      manufacturerName: entry.manufacturerName,
      shareOfWallet: entry.shareOfWallet,
      trend: entry.trend,
      position: getCompetitivePosition(entry.shareOfWallet),
    }));

  return {
    retailerId,
    retailerName,
    familyId,
    familyName,
    familyValue: portalRow.familyValue,
    yourValue: portalRow.yourValue,
    yourShareOfWallet: portalRow.yourShareOfWallet,
    yourOnHandQty: portalRow.yourOnHandQty,
    yourOnHandValue: portalRow.yourOnHandValue,
    yourOrderedQty: portalRow.yourOrderedQty,
    yourOrderedValue: portalRow.yourOrderedValue,
    recentDepletionQty: portalRow.recentDepletionQty,
    recentDepletionValue: portalRow.recentDepletionValue,
    depletionRateQty: portalRow.depletionRateQty,
    depletionRateValue: portalRow.depletionRateValue,
    yourShareTrend: portalRow.shareTrend,
    potentialValue: portalRow.potentialValue,
    marketStructure,
    yourProducts,
    yourProductSeries: series,
    competition,
    opportunitySignal: portalRow.opportunity,
  };
}

export function getManufacturerPortalChartColors(labels: string[]) {
  const palette = [
    "#1d4ed8",
    "#0f766e",
    "#b45309",
    "#7c3aed",
    "#be123c",
    "#475569",
    "#0284c7",
    "#059669",
  ];

  return labels.reduce<Record<string, string>>((acc, label, index) => {
    acc[label] = palette[index % palette.length];
    return acc;
  }, {});
}

export function getViewerDisplayName(manufacturerName: string | null) {
  return manufacturerName ? toDisplayManufacturerName(manufacturerName) : "Manufacturer";
}
