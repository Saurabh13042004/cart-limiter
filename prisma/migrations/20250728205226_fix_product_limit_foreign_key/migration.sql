/*
  Warnings:

  - A unique constraint covering the columns `[shop]` on the table `Session` will be added. If there are existing duplicate values, this will fail.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProductLimit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "limitName" TEXT NOT NULL,
    "applyTo" TEXT NOT NULL,
    "productGids" TEXT NOT NULL,
    "minQty" INTEGER NOT NULL,
    "maxQty" INTEGER NOT NULL,
    "sellInMultiples" BOOLEAN NOT NULL DEFAULT false,
    "applyToEachVariant" BOOLEAN NOT NULL DEFAULT false,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "notifyWhen" TEXT NOT NULL DEFAULT 'reached',
    "rePurchaseLimit" TEXT NOT NULL DEFAULT 'none',
    "contactButtonText" TEXT NOT NULL,
    "contactButtonMsg" TEXT NOT NULL,
    "minQtyMsg" TEXT NOT NULL,
    "maxQtyMsg" TEXT NOT NULL,
    "minWeightMsg" TEXT NOT NULL,
    "maxWeightMsg" TEXT NOT NULL,
    "breakMultipleMsg" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProductLimit_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Session" ("shop") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ProductLimit" ("applyTo", "applyToEachVariant", "breakMultipleMsg", "contactButtonMsg", "contactButtonText", "createdAt", "endDate", "id", "limitName", "maxQty", "maxQtyMsg", "maxWeightMsg", "minQty", "minQtyMsg", "minWeightMsg", "notifyWhen", "productGids", "rePurchaseLimit", "sellInMultiples", "shopId", "startDate", "updatedAt") SELECT "applyTo", "applyToEachVariant", "breakMultipleMsg", "contactButtonMsg", "contactButtonText", "createdAt", "endDate", "id", "limitName", "maxQty", "maxQtyMsg", "maxWeightMsg", "minQty", "minQtyMsg", "minWeightMsg", "notifyWhen", "productGids", "rePurchaseLimit", "sellInMultiples", "shopId", "startDate", "updatedAt" FROM "ProductLimit";
DROP TABLE "ProductLimit";
ALTER TABLE "new_ProductLimit" RENAME TO "ProductLimit";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Session_shop_key" ON "Session"("shop");
