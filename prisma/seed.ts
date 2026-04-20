import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.sharingPermission.deleteMany();
  await prisma.reorderSignal.deleteMany();
  await prisma.productFamily.deleteMany();
  await prisma.location.deleteMany();
  await prisma.manufacturer.deleteMany();
  await prisma.retailer.deleteMany();

  const brandt = await prisma.manufacturer.create({
    data: { name: "Brandt" },
  });

  const syngenta = await prisma.manufacturer.create({
    data: { name: "Syngenta" },
  });

  const basf = await prisma.manufacturer.create({
    data: { name: "BASF" },
  });

  const retailer = await prisma.retailer.create({
    data: {
      name: "Central Prairie Cooperative",
      regions: "South Central",
    },
  });

  const hutch = await prisma.location.create({
    data: {
      retailerId: retailer.id,
      name: "Hutchinson",
      region: "South Central",
      address: "Hutchinson, KS",
    },
  });

  const sterling = await prisma.location.create({
    data: {
      retailerId: retailer.id,
      name: "Sterling",
      region: "South Central",
      address: "Sterling, KS",
    },
  });

  const lyons = await prisma.location.create({
    data: {
      retailerId: retailer.id,
      name: "Lyons",
      region: "South Central",
      address: "Lyons, KS",
    },
  });

  const adjuvant = await prisma.productFamily.create({
    data: {
      name: "Adjuvant",
      category: "Adjuvant",
      manufacturerId: brandt.id,
    },
  });

  const herbicide = await prisma.productFamily.create({
    data: {
      name: "Herbicide",
      category: "Herbicide",
      manufacturerId: syngenta.id,
    },
  });

  const surfactant = await prisma.productFamily.create({
    data: {
      name: "Surfactant",
      category: "Surfactant",
      manufacturerId: brandt.id,
    },
  });

  const fungicide = await prisma.productFamily.create({
    data: {
      name: "Fungicide",
      category: "Fungicide",
      manufacturerId: basf.id,
    },
  });

  const insecticide = await prisma.productFamily.create({
    data: {
      name: "Insecticide",
      category: "Insecticide",
      manufacturerId: syngenta.id,
    },
  });

  await prisma.reorderSignal.createMany({
    data: [
      {
        retailerId: retailer.id,
        locationId: hutch.id,
        productFamilyId: adjuvant.id,
        availableQty: 18200,
        dailyForecast: 280,
        daysOfSupply: 65.0,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: sterling.id,
        productFamilyId: adjuvant.id,
        availableQty: 7200,
        dailyForecast: 300,
        daysOfSupply: 24.0,
        trend: "Down",
        severity: "Action soon",
        suggestedAction: "Review reorder",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "in_review",
      },
      {
        retailerId: retailer.id,
        locationId: lyons.id,
        productFamilyId: adjuvant.id,
        availableQty: 14800,
        dailyForecast: 260,
        daysOfSupply: 56.9,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "approved",
      },

      {
        retailerId: retailer.id,
        locationId: hutch.id,
        productFamilyId: herbicide.id,
        availableQty: 16400,
        dailyForecast: 310,
        daysOfSupply: 52.9,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: sterling.id,
        productFamilyId: herbicide.id,
        availableQty: 8120,
        dailyForecast: 355,
        daysOfSupply: 22.9,
        trend: "Down",
        severity: "Action soon",
        suggestedAction: "Review reorder",
        confidence: "Medium",
        freshnessStatus: "Fresh",
        actionStatus: "in_review",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: lyons.id,
        productFamilyId: herbicide.id,
        availableQty: 13800,
        dailyForecast: 295,
        daysOfSupply: 46.8,
        trend: "Stable",
        severity: "Watch",
        suggestedAction: "Review transfer",
        confidence: "Medium",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "open",
      },

      {
        retailerId: retailer.id,
        locationId: hutch.id,
        productFamilyId: surfactant.id,
        availableQty: 14900,
        dailyForecast: 310,
        daysOfSupply: 48.1,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "approved",
      },
      {
        retailerId: retailer.id,
        locationId: sterling.id,
        productFamilyId: surfactant.id,
        availableQty: 5400,
        dailyForecast: 270,
        daysOfSupply: 20.0,
        trend: "Down",
        severity: "Action soon",
        suggestedAction: "Review reorder",
        confidence: "Medium",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "in_review",
      },
      {
        retailerId: retailer.id,
        locationId: lyons.id,
        productFamilyId: surfactant.id,
        availableQty: 12800,
        dailyForecast: 240,
        daysOfSupply: 53.3,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "approved",
        transferStatus: "approved",
      },

      {
        retailerId: retailer.id,
        locationId: hutch.id,
        productFamilyId: fungicide.id,
        availableQty: 9300,
        dailyForecast: 220,
        daysOfSupply: 42.3,
        trend: "Stable",
        severity: "Watch",
        suggestedAction: "Review transfer",
        confidence: "Medium",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: sterling.id,
        productFamilyId: fungicide.id,
        availableQty: 4100,
        dailyForecast: 250,
        daysOfSupply: 16.4,
        trend: "Down",
        severity: "Urgent",
        suggestedAction: "Review reorder",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: lyons.id,
        productFamilyId: fungicide.id,
        availableQty: 11800,
        dailyForecast: 210,
        daysOfSupply: 56.2,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "approved",
      },

      {
        retailerId: retailer.id,
        locationId: hutch.id,
        productFamilyId: insecticide.id,
        availableQty: 6200,
        dailyForecast: 180,
        daysOfSupply: 34.4,
        trend: "Down",
        severity: "Watch",
        suggestedAction: "Review reorder",
        confidence: "Medium",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: sterling.id,
        productFamilyId: insecticide.id,
        availableQty: 2600,
        dailyForecast: 165,
        daysOfSupply: 15.8,
        trend: "Down",
        severity: "Urgent",
        suggestedAction: "Review reorder",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "in_review",
        transferStatus: "open",
      },
      {
        retailerId: retailer.id,
        locationId: lyons.id,
        productFamilyId: insecticide.id,
        availableQty: 7100,
        dailyForecast: 150,
        daysOfSupply: 47.3,
        trend: "Stable",
        severity: "Healthy",
        suggestedAction: "Monitor",
        confidence: "Medium",
        freshnessStatus: "Fresh",
        actionStatus: "open",
        transferStatus: "approved",
      },
    ],
  });

  await prisma.sharingPermission.createMany({
    data: [
      {
        retailerId: retailer.id,
        manufacturerId: brandt.id,
        productFamilyId: adjuvant.id,
        status: "on",
      },
      {
        retailerId: retailer.id,
        manufacturerId: brandt.id,
        productFamilyId: surfactant.id,
        status: "on",
      },
      {
        retailerId: retailer.id,
        manufacturerId: syngenta.id,
        productFamilyId: herbicide.id,
        status: "on",
      },
      {
        retailerId: retailer.id,
        manufacturerId: syngenta.id,
        productFamilyId: insecticide.id,
        status: "off",
      },
      {
        retailerId: retailer.id,
        manufacturerId: basf.id,
        productFamilyId: fungicide.id,
        status: "on",
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });