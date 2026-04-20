import type { ReactNode } from "react";

export function StatusBadge({
  variant,
  children,
}: {
  variant: "open" | "review" | "approved" | "enabled" | "disabled" | "warning" | "neutral";
  children: ReactNode;
}) {
  const styles = {
    open: "bg-slate-200 text-slate-700",
    review: "bg-amber-100 text-amber-700",
    approved: "bg-emerald-100 text-emerald-700",
    enabled: "bg-emerald-100 text-emerald-700",
    disabled: "bg-slate-200 text-slate-700",
    warning: "bg-amber-100 text-amber-700",
    neutral: "bg-slate-200 text-slate-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[variant]}`}
    >
      {children}
    </span>
  );
}