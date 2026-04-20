"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";

export async function approveTransfer(formData: FormData) {
  const signalId = formData.get("signalId");

  if (!signalId || typeof signalId !== "string") {
    throw new Error("Missing signalId");
  }

  await prisma.reorderSignal.update({
    where: { id: signalId },
    data: {
      transferStatus: "approved",
    },
  });

  revalidatePath("/transfers");
  revalidatePath("/company");
}

export async function reviewTransfer(formData: FormData) {
  const signalId = formData.get("signalId");

  if (!signalId || typeof signalId !== "string") {
    throw new Error("Missing signalId");
  }

  await prisma.reorderSignal.update({
    where: { id: signalId },
    data: {
      transferStatus: "in_review",
    },
  });

  revalidatePath("/transfers");
  revalidatePath("/company");
}

export async function rejectTransfer(formData: FormData) {
  const signalId = formData.get("signalId");

  if (!signalId || typeof signalId !== "string") {
    throw new Error("Missing signalId");
  }

  await prisma.reorderSignal.update({
    where: { id: signalId },
    data: {
      transferStatus: "rejected",
    },
  });

  revalidatePath("/transfers");
  revalidatePath("/company");
}