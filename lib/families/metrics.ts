type SignalInput = {
  id: string;
  productFamilyId: string;
  productName: string | null;
  packageSize: string | null;
  productId: string | null;
  itemNumber: string | null;
  onHandValue: number | null;
  daysOfSupply: number;
  targetDos: number;
  productFamily: {
    name: string;
    manufacturer: {
      id: string;
      name: string;
    };
  };
};

export type StrategicSignal =
  | "At Risk"
  | "Overweight"
  | "Concentrated"
  | "Fragmented"
  | "White Space"
  | "Balanced";

export type FamilyRow = {
  id: string;
  familyName: string;
  totalInventoryValue: number;
  productCount: number;
  manufacturerMix: {
    manufacturerId: string;
    manufacturerName: string;
    inventoryValue: number;
    shareOfWallet: number;
    productCount: number;
  }[];
  topManufacturerName: string | null;
  topManufacturerShare: number;
  activeManufacturerCount: number;
  excessInventoryValue: number;
  excessInventoryPercent: number;
  understockCount: number;
  understockPercent: number;
  strategicSignal: StrategicSignal;
  isMaterial: boolean;
};

function getProductIdentity(signal: SignalInput) {
  if (signal.productId) {
    return `product:${signal.productId}`;
  }

  if (signal.itemNumber) {
    return `item:${signal.itemNumber}`;
  }

  return `name:${signal.productName ?? "unknown"}|package:${signal.packageSize ?? "unknown"}`;
}

function classifyStrategicSignal({
  understockPercent,
  excessInventoryPercent,
  topManufacturerShare,
  activeManufacturerCount,
  isMaterial,
}: {
  understockPercent: number;
  excessInventoryPercent: number;
  topManufacturerShare: number;
  activeManufacturerCount: number;
  isMaterial: boolean;
}): StrategicSignal {
  if (
    understockPercent > 0.4 ||
    excessInventoryPercent > 0.35 ||
    (topManufacturerShare > 0.75 && isMaterial)
  ) {
    return "At Risk";
  }

  if (excessInventoryPercent >= 0.25) {
    return "Overweight";
  }

  if (topManufacturerShare >= 0.7) {
    return "Concentrated";
  }

  if (topManufacturerShare <= 0.35 && activeManufacturerCount >= 4) {
    return "Fragmented";
  }

  if (isMaterial && activeManufacturerCount <= 2) {
    return "White Space";
  }

  return "Balanced";
}

export function buildFamilyRows(signals: SignalInput[]): FamilyRow[] {
  const groups = new Map<string, SignalInput[]>();

  for (const signal of signals) {
    const group = groups.get(signal.productFamilyId) ?? [];
    group.push(signal);
    groups.set(signal.productFamilyId, group);
  }

  return Array.from(groups.entries())
    .map(([familyId, familySignals]) => {
      const productIdentities = new Set<string>();
      const understockedProductIdentities = new Set<string>();
      const manufacturerProductSets = new Map<string, Set<string>>();
      const manufacturerValueById = new Map<
        string,
        { manufacturerName: string; inventoryValue: number }
      >();

      let totalInventoryValue = 0;
      let excessInventoryValue = 0;

      for (const signal of familySignals) {
        const productIdentity = getProductIdentity(signal);
        const inventoryValue = signal.onHandValue ?? 0;
        const manufacturerId = signal.productFamily.manufacturer.id;
        const manufacturerName = signal.productFamily.manufacturer.name;

        productIdentities.add(productIdentity);

        if (signal.daysOfSupply < signal.targetDos) {
          understockedProductIdentities.add(productIdentity);
        }

        totalInventoryValue += inventoryValue;

        if (signal.daysOfSupply > signal.targetDos && signal.daysOfSupply > 0) {
          excessInventoryValue +=
            inventoryValue *
            ((signal.daysOfSupply - signal.targetDos) / signal.daysOfSupply);
        }

        const manufacturerEntry = manufacturerValueById.get(manufacturerId) ?? {
          manufacturerName,
          inventoryValue: 0,
        };
        manufacturerEntry.inventoryValue += inventoryValue;
        manufacturerValueById.set(manufacturerId, manufacturerEntry);

        const manufacturerProducts =
          manufacturerProductSets.get(manufacturerId) ?? new Set<string>();
        manufacturerProducts.add(productIdentity);
        manufacturerProductSets.set(manufacturerId, manufacturerProducts);
      }

      const productCount = productIdentities.size;
      const understockCount = understockedProductIdentities.size;

      const manufacturerMix = Array.from(manufacturerValueById.entries())
        .map(([manufacturerId, manufacturerEntry]) => ({
          manufacturerId,
          manufacturerName: manufacturerEntry.manufacturerName,
          inventoryValue: manufacturerEntry.inventoryValue,
          shareOfWallet:
            totalInventoryValue > 0
              ? manufacturerEntry.inventoryValue / totalInventoryValue
              : 0,
          productCount: manufacturerProductSets.get(manufacturerId)?.size ?? 0,
        }))
        .sort((a, b) => {
          if (b.shareOfWallet !== a.shareOfWallet) {
            return b.shareOfWallet - a.shareOfWallet;
          }

          if (b.inventoryValue !== a.inventoryValue) {
            return b.inventoryValue - a.inventoryValue;
          }

          return a.manufacturerName.localeCompare(b.manufacturerName);
        });

      const topManufacturer = manufacturerMix[0];
      const topManufacturerShare = topManufacturer?.shareOfWallet ?? 0;
      const activeManufacturerCount = manufacturerMix.filter(
        (manufacturer) => manufacturer.inventoryValue > 0
      ).length;
      const excessInventoryPercent =
        totalInventoryValue > 0 ? excessInventoryValue / totalInventoryValue : 0;
      const understockPercent =
        productCount > 0 ? understockCount / productCount : 0;
      const isMaterial = totalInventoryValue >= 25000 || productCount >= 5;

      return {
        id: familyId,
        familyName: familySignals[0].productFamily.name,
        totalInventoryValue,
        productCount,
        manufacturerMix,
        topManufacturerName: topManufacturer?.manufacturerName ?? null,
        topManufacturerShare,
        activeManufacturerCount,
        excessInventoryValue,
        excessInventoryPercent,
        understockCount,
        understockPercent,
        strategicSignal: classifyStrategicSignal({
          understockPercent,
          excessInventoryPercent,
          topManufacturerShare,
          activeManufacturerCount,
          isMaterial,
        }),
        isMaterial,
      };
    })
    .sort((a, b) => {
      if (b.totalInventoryValue !== a.totalInventoryValue) {
        return b.totalInventoryValue - a.totalInventoryValue;
      }

      return a.familyName.localeCompare(b.familyName);
    });
}
