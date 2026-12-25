"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

export interface LandingFeatureCard {
  label: string;
  image: string;
  imageAlt: string;
  prefix: string;
  emphasis1: string;
  middle: string;
  emphasis2: string;
}

interface FeatureCardsGridProps {
  features: LandingFeatureCard[];
}

/**
 * Grid 3 kartu fitur utama Landing Page dengan animasi scroll-reveal bertahap
 * dan hover micro-interaction ringan (menghormati `prefers-reduced-motion`).
 */
export function FeatureCardsGrid({ features }: FeatureCardsGridProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {features.map((feat, index) => (
        <motion.article
          key={feat.label}
          initial={
            prefersReducedMotion
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 26, scale: 0.98 }
          }
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  duration: 0.55,
                  delay: index * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }
          }
          whileHover={
            prefersReducedMotion
              ? undefined
              : {
                  y: -6,
                  transition: { type: "spring", stiffness: 320, damping: 24 },
                }
          }
          className="group flex flex-col rounded-[28px] p-3 bg-[linear-gradient(180deg,var(--surface-subtle)_0%,var(--bg-canvas)_100%)] border border-[var(--glass-pill-border)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:border-[var(--primary)]/35 transition-[box-shadow,border-color] duration-300"
        >
          {/* Inset Media Window (16:10) */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-hover)]">
            <Image
              src={feat.image}
              alt={feat.imageAlt}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-white/35 dark:ring-white/10 transition-opacity duration-300 group-hover:ring-[var(--primary)]/30"
            />
          </div>

          {/* Editorial Highlight Copy */}
          <div className="px-3 pt-4 pb-3 space-y-2">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--primary)] transition-transform duration-300 group-hover:translate-x-0.5">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-[var(--primary)] transition-transform duration-300 group-hover:scale-125"
              />
              <span>{feat.label}</span>
            </p>
            <p className="text-base sm:text-[17px] leading-[1.45] tracking-[-0.01em] text-[var(--muted-foreground)]">
              {feat.prefix}
              <strong className="font-semibold text-[var(--foreground)]">
                {feat.emphasis1}
              </strong>
              {feat.middle}
              <strong className="font-semibold text-[var(--foreground)]">
                {feat.emphasis2}
              </strong>
            </p>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
