import {
  buildFamilyRows,
  type StrategicSignal,
} from "@/lib/families/metrics";

type DetailSignalInput = {
  id: string;
  productFamilyId: string;
  productName: string | null;
  productDesc: string | null;
  packageSize: string | null;
  productId: string | null;
  itemNumber: string | null;
  onHandQty: number | null;
  onHandValue: number | null;
  trend: string;
  daysOfSupply: number;
  targetDos: number;
  location: {
    id: string;
    name: string;
  } | null;
  productFamily: {
    id: string;
    name: string;
    manufacturer: {
      id: string;
      name: string;
    };
  };
};

export type ManufacturerPosition = {
  manufacturerId: string;
  manufacturerName: string;
  inventoryValue: number;
  shareOfFamilyWallet: number;
  productCount: number;
};

export type ProductSourcingRow = {
  id: string;
  locationName: string;
  manufacturerName: string;
  brandOrProductLine: string;
  packageSize: string | null;
  onHandQty: number;
  onHandValue: number;
  trend: "Rising" | "Stable" | "Softening";
  shareWithinFamily: number;
};

export type FamilyDetailMetrics = {
  familyId: string;
  familyName: string;
  familyInventoryValue: number;
  activeManufacturers: number;
  topManufacturerShare: number;
  strategicSignal: StrategicSignal;
  manufacturerPositions: ManufacturerPosition[];
  sourcingRows: ProductSourcingRow[];
};

export type DerivedLine = {
  manufacturerId: string;
  manufacturerName: string;
  productLineKey: string;
  productLineName: string;
};

const DERIVED_MANUFACTURERS = [
  { key: "syngenta", id: "demo-syngenta", name: "Syngenta" },
  { key: "bayer", id: "demo-bayer", name: "Bayer" },
  { key: "basf", id: "demo-basf", name: "BASF" },
  { key: "corteva", id: "demo-corteva", name: "Corteva" },
  { key: "winfield", id: "demo-winfield", name: "WinField United" },
  { key: "private", id: "demo-private", name: "Central Prairie Private Label" },
] as const;

function lookupManufacturer(key: (typeof DERIVED_MANUFACTURERS)[number]["key"]) {
  return DERIVED_MANUFACTURERS.find((manufacturer) => manufacturer.key === key)!;
}

function normalizeText(value: string | null | undefined) {
  return (value ?? "").toLowerCase();
}

export function deriveLine(signal: DetailSignalInput): DerivedLine {
  const text = `${normalizeText(signal.productName)} ${normalizeText(signal.productDesc)}`;

  if (text.includes("acuron gt")) {
    const manufacturer = lookupManufacturer("syngenta");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "acuron-gt",
      productLineName: "Acuron GT",
    };
  }

  if (text.includes("acuron")) {
    const manufacturer = lookupManufacturer("syngenta");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "acuron",
      productLineName: "Acuron",
    };
  }

  if (text.includes("storen")) {
    const manufacturer = lookupManufacturer("syngenta");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "storen",
      productLineName: "Storen",
    };
  }

  if (text.includes("roundup")) {
    const manufacturer = lookupManufacturer("bayer");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "roundup-powermax",
      productLineName: "Roundup PowerMAX",
    };
  }

  if (text.includes("liberty")) {
    const manufacturer = lookupManufacturer("bayer");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "liberty-280-sl",
      productLineName: "Liberty 280 SL",
    };
  }

  if (text.includes("degree xtra")) {
    const manufacturer = lookupManufacturer("corteva");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "degree-xtra",
      productLineName: "Degree Xtra",
    };
  }

  if (text.includes("sterling blue")) {
    const manufacturer = lookupManufacturer("private");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "sterling-blue",
      productLineName: "Sterling Blue",
    };
  }

  if (text.includes("priaxor")) {
    const manufacturer = lookupManufacturer("basf");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "priaxor",
      productLineName: "Priaxor",
    };
  }

  if (text.includes("minecto")) {
    const manufacturer = lookupManufacturer("syngenta");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "minecto-pro",
      productLineName: "Minecto Pro",
    };
  }

  if (text.includes("class act")) {
    const manufacturer = lookupManufacturer("winfield");
    return {
      manufacturerId: manufacturer.id,
      manufacturerName: manufacturer.name,
      productLineKey: "class-act-ng",
      productLineName: "Class Act NG",
    };
  }

  return {
    manufacturerId: signal.productFamily.manufacturer.id,
    manufacturerName: signal.productFamily.manufacturer.name,
    productLineKey:
      signal.productId ??
      signal.itemNumber ??
      normalizeText(signal.productName) ??
      signal.id,
    productLineName: signal.productName ?? "Unspecified line",
  };
}

function normalizeTrend(value: string): "Rising" | "Stable" | "Softening" {
  const normalized = value.toLowerCase();

  if (normalized.includes("down") || normalized.includes("soft")) {
    return "Softening";
  }

  if (normalized.includes("up") || normalized.includes("rise")) {
    return "Rising";
  }

  return "Stable";
}

function getProductIdentity(signal: DetailSignalInput) {
  if (signal.productId) {
    return `product:${signal.productId}`;
  }

  if (signal.itemNumber) {
    return `item:${signal.itemNumber}`;
  }

  return `name:${signal.productName ?? "unknown"}|package:${signal.packageSize ?? "unknown"}`;
}

export function buildFamilyDetailMetrics(
  familyId: string,
  signals: DetailSignalInput[]
): FamilyDetailMetrics {
  const familyName = signals[0]?.productFamily.name ?? "Unknown family";
  const familyInventoryValue = signals.reduce(
    (sum, signal) => sum + (signal.onHandValue ?? 0),
    0
  );

  const manufacturerMap = new Map<
    string,
    {
      manufacturerName: string;
      inventoryValue: number;
      productIdentities: Set<string>;
    }
  >();

  const sourcingRows = signals
    .map((signal) => {
      const line = deriveLine(signal);
      const productIdentity = getProductIdentity(signal);
      const manufacturerEntry = manufacturerMap.get(line.manufacturerId) ?? {
        manufacturerName: line.manufacturerName,
        inventoryValue: 0,
        productIdentities: new Set<string>(),
      };

      manufacturerEntry.inventoryValue += signal.onHandValue ?? 0;
      manufacturerEntry.productIdentities.add(productIdentity);
      manufacturerMap.set(line.manufacturerId, manufacturerEntry);

      return {
        id: signal.id,
        locationName: signal.location?.name ?? "Company-wide",
        manufacturerName: line.manufacturerName,
        brandOrProductLine: line.productLineName,
        packageSize: signal.packageSize,
        onHandQty: signal.onHandQty ?? 0,
        onHandValue: signal.onHandValue ?? 0,
        trend: normalizeTrend(signal.trend),
        shareWithinFamily:
          familyInventoryValue > 0 ? (signal.onHandValue ?? 0) / familyInventoryValue : 0,
      };
    })
    .sort((a, b) => {
      if (a.locationName !== b.locationName) {
        return a.locationName.localeCompare(b.locationName);
      }

      if (b.onHandValue !== a.onHandValue) {
        return b.onHandValue - a.onHandValue;
      }

      return a.brandOrProductLine.localeCompare(b.brandOrProductLine);
    });

  const manufacturerPositions = Array.from(manufacturerMap.entries())
    .map(([manufacturerId, entry]) => ({
      manufacturerId,
      manufacturerName: entry.manufacturerName,
      inventoryValue: entry.inventoryValue,
      shareOfFamilyWallet:
        familyInventoryValue > 0 ? entry.inventoryValue / familyInventoryValue : 0,
      productCount: entry.productIdentities.size,
    }))
    .sort((a, b) => {
      if (b.shareOfFamilyWallet !== a.shareOfFamilyWallet) {
        return b.shareOfFamilyWallet - a.shareOfFamilyWallet;
      }

      return a.manufacturerName.localeCompare(b.manufacturerName);
    });

  const strategicSignal =
    buildFamilyRows(
      signals.map((signal) => ({
        id: signal.id,
        productFamilyId: signal.productFamilyId,
        productName: signal.productName,
        packageSize: signal.packageSize,
        productId: signal.productId,
        itemNumber: signal.itemNumber,
        onHandValue: signal.onHandValue,
        daysOfSupply: signal.daysOfSupply,
        targetDos: signal.targetDos,
        productFamily: signal.productFamily,
      }))
    )[0]?.strategicSignal ?? "Balanced";

  return {
    familyId,
    familyName,
    familyInventoryValue,
    activeManufacturers: manufacturerPositions.filter(
      (manufacturer) => manufacturer.inventoryValue > 0
    ).length,
    topManufacturerShare: manufacturerPositions[0]?.shareOfFamilyWallet ?? 0,
    strategicSignal,
    manufacturerPositions,
    sourcingRows,
  };
}

export function getDetailManufacturerColors(manufacturers: ManufacturerPosition[]) {
  const palette = [
    "#1d4ed8",
    "#0f766e",
    "#b45309",
    "#7c3aed",
    "#be123c",
    "#475569",
  ];

  return manufacturers.reduce<Record<string, string>>((acc, manufacturer, index) => {
    acc[manufacturer.manufacturerName] = palette[index % palette.length];
    return acc;
  }, {});
}
