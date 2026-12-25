"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

const LazyHeroScene3D = dynamic(() => import("./HeroScene3D"), {
  ssr: false,
  loading: () => (
    <div className="relative h-[300px] sm:h-[440px] lg:h-[540px] w-full overflow-hidden [mask-image:radial-gradient(ellipse_74%_72%_at_50%_50%,black_52%,transparent_100%)]">
      <Image
        src="/images/hero-3d-fallback-light.webp"
        alt="Pratinjau 3D antarmuka MyFinancial"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 896px"
        className="object-contain dark:hidden"
      />
      <Image
        src="/images/hero-3d-fallback-dark.webp"
        alt="Pratinjau 3D antarmuka MyFinancial Dark Mode"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 896px"
        className="hidden object-contain dark:block"
      />
    </div>
  ),
});

export function HeroStageLoader() {
  return <LazyHeroScene3D />;
}
