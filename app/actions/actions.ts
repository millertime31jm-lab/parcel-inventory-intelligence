"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";

export async function approveSignal(formData: FormData) {
  const signalId = formData.get("signalId");

  if (!signalId || typeof signalId !== "string") {
    throw new Error("Missing signalId");
  }

  await prisma.reorderSignal.update({
    where: { id: signalId },
    data: {
      actionStatus: "approved",
    },
  });

  revalidatePath("/actions");
  revalidatePath("/company");
}

export async function sendSignalToReview(formData: FormData) {
  const signalId = formData.get("signalId");

  if (!signalId || typeof signalId !== "string") {
    throw new Error("Missing signalId");
  }

  await prisma.reorderSignal.update({
    where: { id: signalId },
    data: {
      actionStatus: "in_review",
    },
  });

  revalidatePath("/actions");
  revalidatePath("/company");
}