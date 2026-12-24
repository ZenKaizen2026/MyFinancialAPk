"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

const LazyHeroStage = dynamic(() => import("./hero-stage"), {
  ssr: false,
  loading: () => (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-modal)] surface-acrylic">
      <Image
        src="/images/hero-3d-fallback-light.webp"
        alt="Pratinjau antarmuka MyFinancial"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover dark:hidden"
      />
      <Image
        src="/images/hero-3d-fallback-dark.webp"
        alt="Pratinjau antarmuka MyFinancial Dark Mode"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="hidden object-cover dark:block"
      />
    </div>
  ),
});

export function HeroStageLoader() {
  return <LazyHeroStage />;
}
