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

  await prisma.reorderSignal.createMany({
    data: [
      {
        retailerId: retailer.id,
        locationId: hutch.id,
        productFamilyId: adjuvant.id,
        availableQty: 12450,
        dailyForecast: 420,
        daysOfSupply: 29.6,
        trend: "Down",
        severity: "Watch",
        suggestedAction: "Review reorder",
        confidence: "High",
        freshnessStatus: "Fresh",
        actionStatus: "open",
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
      },
    ],
  });

  await prisma.sharingPermission.create({
    data: {
      retailerId: retailer.id,
      manufacturerId: brandt.id,
      productFamilyId: adjuvant.id,
      status: "on",
    },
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