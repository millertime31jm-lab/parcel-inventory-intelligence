import type { ButtonHTMLAttributes, ReactNode } from "react";

import { primaryBlueActionClasses } from "@/lib/button-styles";

export function PrimaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
}) {
  return (
    <button
      {...props}
      className={primaryBlueActionClasses(
        "inline-flex min-w-[120px] items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition",
        className
      )}
    >
      {children}
    </button>
  );
}
