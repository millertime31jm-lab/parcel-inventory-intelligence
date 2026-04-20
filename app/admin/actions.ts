"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";

export async function toggleSharingPermission(formData: FormData) {
  const permissionId = formData.get("permissionId");

  if (!permissionId || typeof permissionId !== "string") {
    throw new Error("Missing permissionId");
  }

  const existing = await prisma.sharingPermission.findUnique({
    where: { id: permissionId },
  });

  if (!existing) {
    throw new Error("Permission not found");
  }

  const nextStatus = existing.status === "on" ? "off" : "on";

  await prisma.sharingPermission.update({
    where: { id: permissionId },
    data: {
      status: nextStatus,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/manufacturer");
}