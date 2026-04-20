-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ReorderSignal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "retailerId" TEXT NOT NULL,
    "locationId" TEXT,
    "productFamilyId" TEXT NOT NULL,
    "productName" TEXT,
    "productDesc" TEXT,
    "packageSize" TEXT,
    "productId" TEXT,
    "itemNumber" TEXT,
    "onHandQty" REAL,
    "onHandUnit" TEXT NOT NULL DEFAULT 'units',
    "availableQty" REAL NOT NULL,
    "availableUnit" TEXT NOT NULL DEFAULT 'gal eq',
    "acquisitionCost" REAL,
    "onHandValue" REAL,
    "dailyForecast" REAL NOT NULL,
    "daysOfSupply" REAL NOT NULL,
    "targetDos" REAL NOT NULL DEFAULT 30,
    "recommendedOrderQty" REAL,
    "recommendedOrderUnit" TEXT,
    "trend" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "suggestedAction" TEXT NOT NULL,
    "confidence" TEXT NOT NULL,
    "freshnessStatus" TEXT NOT NULL,
    "actionStatus" TEXT NOT NULL DEFAULT 'open',
    "transferStatus" TEXT NOT NULL DEFAULT 'open',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ReorderSignal_retailerId_fkey" FOREIGN KEY ("retailerId") REFERENCES "Retailer" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ReorderSignal_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ReorderSignal_productFamilyId_fkey" FOREIGN KEY ("productFamilyId") REFERENCES "ProductFamily" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ReorderSignal" ("actionStatus", "availableQty", "confidence", "createdAt", "dailyForecast", "daysOfSupply", "freshnessStatus", "id", "locationId", "productFamilyId", "retailerId", "severity", "suggestedAction", "transferStatus", "trend", "updatedAt") SELECT "actionStatus", "availableQty", "confidence", "createdAt", "dailyForecast", "daysOfSupply", "freshnessStatus", "id", "locationId", "productFamilyId", "retailerId", "severity", "suggestedAction", "transferStatus", "trend", "updatedAt" FROM "ReorderSignal";
DROP TABLE "ReorderSignal";
ALTER TABLE "new_ReorderSignal" RENAME TO "ReorderSignal";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
