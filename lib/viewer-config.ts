export type ViewerRole = "retailer" | "manufacturer";

export type ViewerContext = {
  role: ViewerRole;
  manufacturerName: string | null;
};

export const DEMO_MANUFACTURER_OPTIONS = [
  { value: "SYNGENTA", label: "Syngenta" },
  { value: "BAYER", label: "Bayer" },
  { value: "BASF", label: "BASF" },
  { value: "WINFIELD", label: "Winfield" },
] as const;
