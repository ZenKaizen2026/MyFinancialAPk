import { cn } from "@/lib/utils";

export type MyFinancialIconName =
  | "nav-dashboard"
  | "nav-transactions"
  | "nav-cashflow"
  | "nav-wallets"
  | "nav-expenses"
  | "nav-reports"
  | "nav-ai-assistant"
  | "nav-recommendations"
  | "act-add-plus"
  | "act-transfer"
  | "act-calendar"
  | "act-notification"
  | "act-settings"
  | "act-sun"
  | "act-moon"
  | "act-download"
  | "act-logout"
  | "cat-salary"
  | "cat-food"
  | "cat-transport"
  | "cat-bills"
  | "cat-shopping"
  | "cat-health"
  | "wallet-bank"
  | "wallet-ewallet"
  | "wallet-shopeepay"
  | "wallet-gopay";

type MyFinancialIconProps = {
  name: MyFinancialIconName;
  size?: 16 | 20 | 24 | 32;
  className?: string;
  "aria-label"?: string;
};

const SIZE_CLASS: Record<NonNullable<MyFinancialIconProps["size"]>, string> = {
  16: "size-4",
  20: "size-5",
  24: "size-6",
  32: "size-8",
};

/**
 * Merender 24 ikon kustom MyFinancial (`public/icons/*.svg`) menggunakan CSS mask
 * sehingga warna ikon otomatis mengikuti `currentColor` (Light Mode, Dark Mode, Active Teal).
 */
export function MyFinancialIcon({
  name,
  size = 20,
  className,
  "aria-label": ariaLabel,
}: MyFinancialIconProps) {
  const iconUrl = `/icons/${name}.svg`;

  return (
    <span
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={cn("inline-block shrink-0 bg-current", SIZE_CLASS[size], className)}
      style={{
        maskImage: `url(${iconUrl})`,
        maskRepeat: "no-repeat",
        maskPosition: "center",
        maskSize: "contain",
        WebkitMaskImage: `url(${iconUrl})`,
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        WebkitMaskSize: "contain",
      }}
    />
  );
}
