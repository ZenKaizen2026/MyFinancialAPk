"use client";

import * as React from "react";
import Image from "next/image";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useTheme } from "next-themes";
import * as THREE from "three";
import { DashboardPanels } from "./DashboardPanels";
import {
  createHeroMaterials,
  disposeHeroMaterials,
  type HeroThemeMode,
} from "./GlassMaterials";

/**
 * Interactive 3D Fintech Hero Scene (100% Procedural Geometry — Landing Page `/` only).
 *
 * Quick Tweak Guide:
 * - Camera zoom / framing: edit `CAMERA_POSITION` & `CAMERA_FOV` below (lower FOV = more isometric)
 * - Background gradient: edit `containerBgClass` in `HeroScene3D`
 * - Glass opacity & colors: edit `createHeroMaterials` in `./GlassMaterials.ts`
 */
const CAMERA_POSITION: [number, number, number] = [10.4, 9.2, 10.4];
const CAMERA_FOV = 28;
const MAX_PARALLAX_RAD = THREE.MathUtils.degToRad(6);

interface WebGLErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends React.Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function StaticHeroFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[var(--radius-modal)]">
      <Image
        src="/images/hero-3d-fallback-light.webp"
        alt="Pratinjau 3D antarmuka MyFinancial bergaya kaca akrilik"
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
  );
}

interface SceneContentProps {
  theme: HeroThemeMode;
  reducedMotion: boolean;
}

function ParallaxSceneRig({ theme, reducedMotion }: SceneContentProps) {
  const rigRef = React.useRef<THREE.Group>(null);
  const materials = React.useMemo(() => createHeroMaterials(theme), [theme]);

  React.useEffect(() => {
    return () => {
      disposeHeroMaterials(materials);
    };
  }, [materials]);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;

    const targetRotX = reducedMotion ? 0 : -state.pointer.y * MAX_PARALLAX_RAD;
    const targetRotY = reducedMotion ? 0 : state.pointer.x * MAX_PARALLAX_RAD;
    const lerpSpeed = Math.min(1, delta * 3.8);

    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, targetRotX, lerpSpeed);
    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, targetRotY, lerpSpeed);
  });

  const isDark = theme === "dark";

  return (
    <>
      {/* Studio Lighting — 100% Procedural Lightformers (No External HDRI) */}
      <ambientLight intensity={isDark ? 0.42 : 0.72} color={isDark ? "#99f6e4" : "#eefaf7"} />
      <directionalLight
        position={[7, 11, 6]}
        intensity={isDark ? 1.4 : 1.75}
        color={isDark ? "#ccfbf1" : "#ffffff"}
      />
      <directionalLight
        position={[-8, 5, -6]}
        intensity={isDark ? 0.85 : 0.65}
        color="#2dd4bf"
      />
      <pointLight
        position={[0, 4.5, 0]}
        intensity={isDark ? 1.15 : 0.55}
        distance={14}
        color="#5eead4"
      />

      <Environment resolution={256}>
        {/* Overhead Soft Mint Strip */}
        <Lightformer
          form="rect"
          intensity={isDark ? 2.6 : 2.1}
          color="#5eead4"
          scale={[12, 3, 1]}
          position={[0, 7, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Left Soft Cyan Accent */}
        <Lightformer
          form="rect"
          intensity={isDark ? 2.2 : 1.6}
          color="#2dd4bf"
          scale={[8, 4, 1]}
          position={[-8, 3, 3]}
          rotation={[0, Math.PI / 2.4, 0]}
        />
        {/* Right Crisp White Rim Strip */}
        <Lightformer
          form="rect"
          intensity={isDark ? 3.0 : 2.5}
          color="#ffffff"
          scale={[8, 2.4, 1]}
          position={[8, 4, -3]}
          rotation={[0, -Math.PI / 2.3, 0]}
        />
        {/* Back Rim Accent */}
        <Lightformer
          form="ring"
          intensity={isDark ? 1.5 : 1.1}
          color="#99f6e4"
          scale={5}
          position={[0, 3, -9]}
        />
      </Environment>

      {/* Main Isometric Dashboard Group */}
      <group ref={rigRef} scale={0.76} position={[0, -0.15, 0]}>
        <DashboardPanels materials={materials} reducedMotion={reducedMotion} />
      </group>
    </>
  );
}

export default function HeroScene3D() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => {
      mq.removeEventListener("change", handler);
      document.body.style.cursor = "auto";
    };
  }, []);

  const activeTheme: HeroThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  return (
    <div
      className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-modal)] border border-[var(--glass-pill-border)] shadow-[var(--shadow-acrylic)] select-none bg-[radial-gradient(circle_at_50%_35%,#f2fbf9_0%,#d4ece7_58%,#bfe0da_100%)] dark:bg-[radial-gradient(circle_at_50%_35%,#0f3830_0%,#08221e_55%,#061a17_100%)]"
      aria-label="Visualisasi 3D interaktif dashboard kaca akrilik MyFinancial"
    >
      <WebGLErrorBoundary fallback={<StaticHeroFallback />}>
        <React.Suspense fallback={<StaticHeroFallback />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{
              fov: CAMERA_FOV,
              position: CAMERA_POSITION,
              near: 0.1,
              far: 100,
            }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
            }}
            onCreated={({ camera }) => {
              camera.lookAt(0, 0, 0);
            }}
          >
            <ParallaxSceneRig theme={activeTheme} reducedMotion={reducedMotion} />
          </Canvas>
        </React.Suspense>
      </WebGLErrorBoundary>

      {/* Subtle interactive hint badge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-3 rounded-[var(--radius-pill)] border border-[var(--glass-pill-border)] bg-[var(--glass-pill-bg)] px-3 py-1 text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--muted-foreground)] backdrop-blur-md"
      >
        Interactive 3D · Hover Panels
      </div>
    </div>
  );
}
