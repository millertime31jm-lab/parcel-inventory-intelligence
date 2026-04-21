import { type ClassValue } from "clsx";

import { cn } from "@/lib/utils";

const primaryBlueActionTextClassName =
  "bg-blue-700 !text-white hover:bg-blue-800 hover:!text-white visited:!text-white";

export function primaryBlueActionClasses(...inputs: ClassValue[]) {
  return cn(...inputs, primaryBlueActionTextClassName);
}
