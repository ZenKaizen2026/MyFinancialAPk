"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { MyFinancialIcon } from "@/components/icons/my-financial-icon";
import { Button } from "@/components/ui/button";

/**
 * Tombol pengalih Light Mode / Dark Mode memakai ikon kustom `act-sun` & `act-moon`.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <Button
      variant="icon"
      size="icon"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Beralih ke Light Mode" : "Beralih ke Dark Mode"}
      title={isDark ? "Light Mode" : "Dark Mode"}
      className={className}
    >
      <MyFinancialIcon name={isDark ? "act-sun" : "act-moon"} size={20} />
    </Button>
  );
}
