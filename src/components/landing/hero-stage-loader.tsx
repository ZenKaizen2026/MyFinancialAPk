"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

const LazyHeroScene3D = dynamic(() => import("./HeroScene3D"), {
  ssr: false,
  loading: () => (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-modal)] surface-acrylic">
      <Image
        src="/images/hero-3d-fallback-light.webp"
        alt="Pratinjau 3D antarmuka MyFinancial"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 672px"
        className="object-cover dark:hidden"
      />
      <Image
        src="/images/hero-3d-fallback-dark.webp"
        alt="Pratinjau 3D antarmuka MyFinancial Dark Mode"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 672px"
        className="hidden object-cover dark:block"
      />
    </div>
  ),
});

export function HeroStageLoader() {
  return <LazyHeroScene3D />;
}
