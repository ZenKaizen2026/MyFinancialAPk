"use client";

import * as React from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  createArrowGeometry,
  createDonutArcGeometry,
  createRoundedRimGeometry,
  createRoundedSlabGeometry,
  type HeroMaterialSet,
} from "./GlassMaterials";

interface InteractivePanelProps {
  basePosition: [number, number, number];
  width: number;
  depth: number;
  radius?: number;
  phaseOffset: number;
  reducedMotion: boolean;
  materials: HeroMaterialSet;
  children: React.ReactNode;
}

/**
 * Reusable frosted-glass panel wrapper with idle floating and hover lift + rim glow.
 */
function InteractivePanel({
  basePosition,
  width,
  depth,
  radius = 0.24,
  phaseOffset,
  reducedMotion,
  materials,
  children,
}: InteractivePanelProps) {
  const groupRef = React.useRef<THREE.Group>(null);
  const [hovered, setHovered] = React.useState(false);

  const slabGeo = React.useMemo(
    () => createRoundedSlabGeometry(width, depth, 0.11, radius, 0.025),
    [width, depth, radius]
  );
  const rimGeo = React.useMemo(
    () => createRoundedRimGeometry(width, depth, radius, 0.03, 0.024),
    [width, depth, radius]
  );

  // Per-panel cloned rim material so hovering one panel only boosts its own glow.
  const rimMaterial = React.useMemo(
    () => materials.rimBase.clone(),
    [materials.rimBase]
  );

  React.useEffect(() => {
    return () => {
      slabGeo.dispose();
      rimGeo.dispose();
      rimMaterial.dispose();
    };
  }, [slabGeo, rimGeo, rimMaterial]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const bob = reducedMotion
      ? 0
      : Math.sin(state.clock.elapsedTime * 1.05 + phaseOffset) * 0.075;
    const hoverLift = hovered ? 0.24 : 0;
    const targetY = basePosition[1] + bob + hoverLift;

    const lerpSpeed = Math.min(1, delta * 7.5);
    group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, lerpSpeed);

    const targetScale = hovered ? 1.025 : 1;
    const nextScale = THREE.MathUtils.lerp(group.scale.x, targetScale, lerpSpeed);
    group.scale.setScalar(nextScale);

    const baseEmissive = materials.rimBase.emissiveIntensity;
    const targetEmissive = hovered ? baseEmissive + 0.65 : baseEmissive;
    rimMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      rimMaterial.emissiveIntensity,
      targetEmissive,
      lerpSpeed
    );
  });

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = "auto";
  };

  return (
    <group
      ref={groupRef}
      position={basePosition}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <mesh geometry={slabGeo} material={materials.frostedPanel} castShadow receiveShadow />
      <mesh geometry={rimGeo} material={rimMaterial} position={[0, 0.048, 0]} />
      {children}
    </group>
  );
}

interface PanelProps {
  materials: HeroMaterialSet;
  reducedMotion: boolean;
}

/**
 * 1. Center Panel (Analytics Hub — Largest):
 *    6 ascending bar columns with glowing mint tops, rising 3D TubeGeometry trend line
 *    with cone arrowhead, segmented 3D donut chart, and UI skeleton pill bars.
 */
function CenterAnalyticsPanel({ materials, reducedMotion }: PanelProps) {
  const barHeights = [0.22, 0.34, 0.48, 0.62, 0.82, 1.06];

  const { innerCardGeo, trendGeo, donutArcs, pillGeos } = React.useMemo(() => {
    const innerCard = createRoundedSlabGeometry(1.55, 0.72, 0.045, 0.14, 0.012);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.18, 0.32, -0.35),
      new THREE.Vector3(-0.72, 0.48, -0.35),
      new THREE.Vector3(-0.22, 0.6, -0.35),
      new THREE.Vector3(0.32, 0.86, -0.35),
      new THREE.Vector3(0.84, 1.24, -0.35),
    ]);
    const trend = new THREE.TubeGeometry(curve, 28, 0.034, 10, false);

    const arcs = [
      createDonutArcGeometry(0.22, 0.44, 0.08, Math.PI * 0.92, 0.13),
      createDonutArcGeometry(0.22, 0.44, Math.PI * 1.0, Math.PI * 1.56, 0.11),
      createDonutArcGeometry(0.22, 0.44, Math.PI * 1.64, Math.PI * 1.98, 0.09),
    ];

    const pills = [
      createRoundedSlabGeometry(0.92, 0.09, 0.035, 0.045, 0.008),
      createRoundedSlabGeometry(0.68, 0.09, 0.035, 0.045, 0.008),
      createRoundedSlabGeometry(0.46, 0.09, 0.035, 0.045, 0.008),
    ];

    return { innerCardGeo: innerCard, trendGeo: trend, donutArcs: arcs, pillGeos: pills };
  }, []);

  React.useEffect(() => {
    return () => {
      innerCardGeo.dispose();
      trendGeo.dispose();
      donutArcs.forEach((g) => g.dispose());
      pillGeos.forEach((g) => g.dispose());
    };
  }, [innerCardGeo, trendGeo, donutArcs, pillGeos]);

  return (
    <InteractivePanel
      basePosition={[0, 0.12, 0]}
      width={3.55}
      depth={2.35}
      radius={0.28}
      phaseOffset={0}
      reducedMotion={reducedMotion}
      materials={materials}
    >
      {/* 6 Ascending 3D Bar-Chart Columns with Glowing Mint Tops */}
      <group position={[-0.18, 0.06, -0.22]}>
        {barHeights.map((height, idx) => {
          const x = -0.95 + idx * 0.37;
          return (
            <group key={idx} position={[x, 0, 0]}>
              <mesh
                position={[0, height / 2, 0]}
                material={idx >= 4 ? materials.glowMint : materials.frostedInner}
              >
                <boxGeometry args={[0.24, height, 0.24]} />
              </mesh>
              <mesh
                position={[0, height + 0.022, 0]}
                material={materials.glowMintBright}
              >
                <boxGeometry args={[0.245, 0.04, 0.245]} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Smooth 3D Rising Trend Line + Arrowhead */}
      <mesh geometry={trendGeo} material={materials.glowMintBright} />
      <mesh
        position={[0.88, 1.29, -0.35]}
        rotation={[0, 0, -0.68]}
        material={materials.glowMintBright}
      >
        <coneGeometry args={[0.095, 0.22, 12]} />
      </mesh>

      {/* Segmented 3D Donut Chart */}
      <group position={[0.92, 0.08, 0.45]}>
        <mesh geometry={donutArcs[0]} material={materials.glowMint} />
        <mesh geometry={donutArcs[1]} material={materials.frostedInner} />
        <mesh geometry={donutArcs[2]} material={materials.glowMintBright} />
      </group>

      {/* Minimalist UI Skeleton Pill Card (Bottom-Left) */}
      <group position={[-0.78, 0.08, 0.56]}>
        <mesh geometry={innerCardGeo} material={materials.frostedInner} />
        <mesh
          geometry={pillGeos[0]}
          material={materials.glowMint}
          position={[-0.18, 0.045, -0.17]}
        />
        <mesh
          geometry={pillGeos[1]}
          material={materials.skeletonPill}
          position={[-0.3, 0.045, 0.0]}
        />
        <mesh
          geometry={pillGeos[2]}
          material={materials.skeletonPill}
          position={[-0.41, 0.045, 0.17]}
        />
      </group>
    </InteractivePanel>
  );
}

/**
 * 2. Top-Left Panel (Virtual Card):
 *    Beveled EMV chip, 4 horizontal rounded pill dashes, and corner coin stack.
 */
function TopLeftVirtualCardPanel({ materials, reducedMotion }: PanelProps) {
  const { chipGeo, dashGeo, badgeGeo } = React.useMemo(
    () => ({
      chipGeo: createRoundedSlabGeometry(0.42, 0.34, 0.055, 0.07, 0.012),
      dashGeo: createRoundedSlabGeometry(0.44, 0.095, 0.038, 0.045, 0.008),
      badgeGeo: createRoundedSlabGeometry(0.76, 0.16, 0.04, 0.08, 0.008),
    }),
    []
  );

  React.useEffect(() => {
    return () => {
      chipGeo.dispose();
      dashGeo.dispose();
      badgeGeo.dispose();
    };
  }, [chipGeo, dashGeo, badgeGeo]);

  return (
    <InteractivePanel
      basePosition={[-2.6, 0.28, -2.05]}
      width={2.65}
      depth={1.68}
      radius={0.24}
      phaseOffset={1.1}
      reducedMotion={reducedMotion}
      materials={materials}
    >
      {/* EMV Chip */}
      <group position={[-0.82, 0.09, -0.25]}>
        <mesh geometry={chipGeo} material={materials.coinMetal} />
        <mesh position={[0, 0.032, 0]} material={materials.glowMintBright}>
          <boxGeometry args={[0.26, 0.012, 0.025]} />
        </mesh>
        <mesh position={[0, 0.032, 0]} material={materials.glowMintBright}>
          <boxGeometry args={[0.025, 0.012, 0.2]} />
        </mesh>
      </group>

      {/* Top Accent Pill */}
      <mesh
        geometry={badgeGeo}
        material={materials.frostedInner}
        position={[0.65, 0.09, -0.45]}
      />

      {/* 4 Horizontal Card Digit Pill Dashes */}
      {[-0.82, -0.28, 0.26, 0.8].map((x, idx) => (
        <mesh
          key={idx}
          geometry={dashGeo}
          material={idx === 0 ? materials.glowMint : materials.skeletonPill}
          position={[x, 0.085, 0.38]}
        />
      ))}

      {/* Corner Stack of Beveled Cylinder Coins */}
      <group position={[0.72, 0.09, -0.18]}>
        {[0, 0.075, 0.15, 0.225, 0.3].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} material={materials.coinMetal}>
            <cylinderGeometry args={[0.24, 0.24, 0.055, 22]} />
          </mesh>
        ))}
      </group>
    </InteractivePanel>
  );
}

/**
 * 3. Top-Right Panel (Savings Vault — Geometric Replacement):
 *    Minimalist frosted-glass vault cube with cylindrical dial,
 *    two coin stacks of different heights, and a small rising curved line.
 */
function TopRightSavingsVaultPanel({ materials, reducedMotion }: PanelProps) {
  const { subPadGeo, curveGeo, vaultBodyGeo } = React.useMemo(() => {
    const pad = createRoundedSlabGeometry(0.95, 0.72, 0.04, 0.12, 0.01);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.08, 0.18),
      new THREE.Vector3(-0.1, 0.14, 0.04),
      new THREE.Vector3(0.14, 0.12, -0.04),
      new THREE.Vector3(0.36, 0.24, -0.2),
    ]);
    const tube = new THREE.TubeGeometry(curve, 18, 0.025, 8, false);
    const vault = createRoundedSlabGeometry(0.76, 0.76, 0.68, 0.14, 0.025);
    return { subPadGeo: pad, curveGeo: tube, vaultBodyGeo: vault };
  }, []);

  React.useEffect(() => {
    return () => {
      subPadGeo.dispose();
      curveGeo.dispose();
      vaultBodyGeo.dispose();
    };
  }, [subPadGeo, curveGeo, vaultBodyGeo]);

  return (
    <InteractivePanel
      basePosition={[2.55, 0.22, -2.0]}
      width={2.55}
      depth={1.72}
      radius={0.24}
      phaseOffset={2.2}
      reducedMotion={reducedMotion}
      materials={materials}
    >
      {/* Minimalist Frosted-Glass Vault Cube + Cylindrical Dial */}
      <group position={[0.56, 0.4, -0.05]}>
        <mesh geometry={vaultBodyGeo} material={materials.frostedInner} />
        {/* Front Vault Dial */}
        <mesh
          position={[0, 0.02, 0.36]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.glowMint}
        >
          <cylinderGeometry args={[0.17, 0.17, 0.06, 20]} />
        </mesh>
        <mesh
          position={[0, 0.02, 0.4]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.glowMintBright}
        >
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
        </mesh>
      </group>

      {/* Two Neat Stacks of Cylinder Coins (Different Heights) */}
      <group position={[-0.78, 0.09, -0.35]}>
        {[0, 0.072, 0.144, 0.216, 0.288].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} material={materials.coinMetal}>
            <cylinderGeometry args={[0.21, 0.21, 0.054, 20]} />
          </mesh>
        ))}
      </group>
      <group position={[-0.32, 0.09, -0.25]}>
        {[0, 0.072, 0.144].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} material={materials.glowMint}>
            <cylinderGeometry args={[0.17, 0.17, 0.054, 20]} />
          </mesh>
        ))}
      </group>

      {/* Rising Curved Growth Line Pad */}
      <group position={[-0.58, 0.08, 0.36]}>
        <mesh geometry={subPadGeo} material={materials.frostedInner} />
        <mesh geometry={curveGeo} material={materials.glowMintBright} />
      </group>
    </InteractivePanel>
  );
}

/**
 * 4. Bottom-Left Panel (Transfer & Flow — Geometric Replacement):
 *    Two overlapping rounded card plates (geometric wallet),
 *    3 extruded 3D directional arrows, and 2 floating flat glass coins.
 */
function BottomLeftTransferFlowPanel({ materials, reducedMotion }: PanelProps) {
  const { walletBackGeo, walletFrontGeo, arrowGeo, pillGeo } = React.useMemo(
    () => ({
      walletBackGeo: createRoundedSlabGeometry(0.92, 0.64, 0.07, 0.12, 0.015),
      walletFrontGeo: createRoundedSlabGeometry(0.86, 0.56, 0.065, 0.11, 0.014),
      arrowGeo: createArrowGeometry(0.56, 0.11, 0.2, 0.26, 0.055),
      pillGeo: createRoundedSlabGeometry(0.82, 0.09, 0.035, 0.045, 0.008),
    }),
    []
  );

  React.useEffect(() => {
    return () => {
      walletBackGeo.dispose();
      walletFrontGeo.dispose();
      arrowGeo.dispose();
      pillGeo.dispose();
    };
  }, [walletBackGeo, walletFrontGeo, arrowGeo, pillGeo]);

  return (
    <InteractivePanel
      basePosition={[-2.55, -0.05, 2.05]}
      width={2.55}
      depth={1.72}
      radius={0.24}
      phaseOffset={3.3}
      reducedMotion={reducedMotion}
      materials={materials}
    >
      {/* Minimalist Geometric Wallet (Two Overlapping Rounded Card Plates) */}
      <group position={[-0.58, 0.12, -0.15]}>
        <mesh
          geometry={walletBackGeo}
          material={materials.frostedInner}
          position={[0, 0, 0]}
          rotation={[0, 0.1, 0]}
        />
        <mesh
          geometry={walletFrontGeo}
          material={materials.glowMint}
          position={[0.1, 0.085, 0.08]}
          rotation={[0, -0.06, 0]}
        />
      </group>

      {/* 3 Extruded 3D Directional Arrows Showing Money Flow */}
      <mesh
        geometry={arrowGeo}
        material={materials.glowMintBright}
        position={[0.42, 0.12, -0.38]}
        rotation={[0, 0.25, 0]}
      />
      <mesh
        geometry={arrowGeo}
        material={materials.glowMint}
        position={[0.56, 0.12, 0.0]}
        rotation={[0, -0.15, 0]}
      />
      <mesh
        geometry={arrowGeo}
        material={materials.glowMintBright}
        position={[0.38, 0.12, 0.36]}
        rotation={[0, Math.PI - 0.18, 0]}
      />

      {/* 2 Floating Flat Glass Coins */}
      <mesh
        position={[-0.82, 0.34, -0.52]}
        rotation={[0.28, 0.2, 0.15]}
        material={materials.coinMetal}
      >
        <cylinderGeometry args={[0.19, 0.19, 0.048, 20]} />
      </mesh>
      <mesh
        position={[0.92, 0.26, 0.38]}
        rotation={[-0.2, 0.15, -0.22]}
        material={materials.crystalAccent}
      >
        <cylinderGeometry args={[0.16, 0.16, 0.045, 20]} />
      </mesh>

      {/* Bottom UI Pill Bar */}
      <mesh
        geometry={pillGeo}
        material={materials.skeletonPill}
        position={[-0.45, 0.085, 0.52]}
      />
    </InteractivePanel>
  );
}

/**
 * 5. Bottom-Right Panel (Cashflow & Candlesticks):
 *    4 vertical 3D candlestick shapes (thin cylinder wick + thicker glass prism body),
 *    a small donut ring, and a subtle rising wave tube.
 */
function BottomRightCashflowPanel({ materials, reducedMotion }: PanelProps) {
  const candlesticks = [
    { x: -0.92, bodyHeight: 0.34, yOffset: 0.22, wickHeight: 0.64, bullish: true },
    { x: -0.62, bodyHeight: 0.26, yOffset: 0.34, wickHeight: 0.58, bullish: false },
    { x: -0.32, bodyHeight: 0.44, yOffset: 0.42, wickHeight: 0.78, bullish: true },
    { x: -0.02, bodyHeight: 0.54, yOffset: 0.52, wickHeight: 0.88, bullish: true },
  ];

  const { waveGeo, pillGeo } = React.useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.14, 0.38),
      new THREE.Vector3(0.48, 0.22, 0.18),
      new THREE.Vector3(0.7, 0.18, 0.02),
      new THREE.Vector3(0.98, 0.34, -0.28),
    ]);
    return {
      waveGeo: new THREE.TubeGeometry(curve, 22, 0.028, 8, false),
      pillGeo: createRoundedSlabGeometry(0.68, 0.09, 0.035, 0.045, 0.008),
    };
  }, []);

  React.useEffect(() => {
    return () => {
      waveGeo.dispose();
      pillGeo.dispose();
    };
  }, [waveGeo, pillGeo]);

  return (
    <InteractivePanel
      basePosition={[2.55, 0.02, 2.02]}
      width={2.65}
      depth={1.72}
      radius={0.24}
      phaseOffset={4.4}
      reducedMotion={reducedMotion}
      materials={materials}
    >
      {/* 4 Vertical 3D Candlesticks */}
      <group position={[0, 0.08, -0.18]}>
        {candlesticks.map((candle, idx) => (
          <group key={idx} position={[candle.x, 0, 0]}>
            {/* Thin Center Cylinder Wick */}
            <mesh
              position={[0, candle.wickHeight / 2, 0]}
              material={materials.glowMintBright}
            >
              <cylinderGeometry args={[0.02, 0.02, candle.wickHeight, 10]} />
            </mesh>
            {/* Thicker Glass Prism Body */}
            <mesh
              position={[0, candle.yOffset, 0]}
              material={candle.bullish ? materials.glowMint : materials.frostedInner}
            >
              <boxGeometry args={[0.16, candle.bodyHeight, 0.16]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Small 3D Donut Ring */}
      <mesh
        position={[-0.68, 0.14, 0.46]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.glowMint}
      >
        <torusGeometry args={[0.2, 0.06, 12, 24]} />
      </mesh>

      {/* Subtle Rising Wave Tube */}
      <mesh geometry={waveGeo} material={materials.glowMintBright} />

      {/* Top-Right Accent Pill */}
      <mesh
        geometry={pillGeo}
        material={materials.skeletonPill}
        position={[0.64, 0.085, -0.46]}
      />
    </InteractivePanel>
  );
}

/**
 * 6. Floating Accent Props Around the Perimeter:
 *    4-sided pyramid, faceted octahedron, icosahedron, glass cube,
 *    2 smooth glass spheres, and 2 small square floating glass tiles with embossed coins.
 */
function FloatingCrystalProps({ materials, reducedMotion }: PanelProps) {
  const pyramidRef = React.useRef<THREE.Mesh>(null);
  const octaRef = React.useRef<THREE.Mesh>(null);
  const icosaRef = React.useRef<THREE.Mesh>(null);
  const cubeRef = React.useRef<THREE.Mesh>(null);
  const sphereARef = React.useRef<THREE.Mesh>(null);
  const sphereBRef = React.useRef<THREE.Mesh>(null);
  const tileARef = React.useRef<THREE.Group>(null);
  const tileBRef = React.useRef<THREE.Group>(null);

  const tileGeo = React.useMemo(
    () => createRoundedSlabGeometry(0.76, 0.76, 0.09, 0.16, 0.02),
    []
  );

  React.useEffect(() => {
    return () => {
      tileGeo.dispose();
    };
  }, [tileGeo]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;

    if (pyramidRef.current) {
      pyramidRef.current.rotation.y += delta * 0.42;
      pyramidRef.current.position.y = 0.85 + Math.sin(t * 1.3 + 0.4) * 0.1;
    }
    if (octaRef.current) {
      octaRef.current.rotation.y -= delta * 0.38;
      octaRef.current.rotation.x += delta * 0.22;
      octaRef.current.position.y = 0.55 + Math.sin(t * 1.15 + 1.6) * 0.09;
    }
    if (icosaRef.current) {
      icosaRef.current.rotation.y += delta * 0.35;
      icosaRef.current.rotation.z += delta * 0.2;
      icosaRef.current.position.y = 0.22 + Math.sin(t * 1.2 + 2.8) * 0.08;
    }
    if (cubeRef.current) {
      cubeRef.current.rotation.y += delta * 0.32;
      cubeRef.current.rotation.x += delta * 0.18;
      cubeRef.current.position.y = 0.52 + Math.sin(t * 1.1 + 3.7) * 0.09;
    }
    if (sphereARef.current) {
      sphereARef.current.position.y = 0.92 + Math.sin(t * 1.25 + 0.9) * 0.08;
    }
    if (sphereBRef.current) {
      sphereBRef.current.position.y = 0.12 + Math.sin(t * 1.35 + 4.1) * 0.08;
    }
    if (tileARef.current) {
      tileARef.current.position.y = 0.18 + Math.sin(t * 1.05 + 2.1) * 0.07;
    }
    if (tileBRef.current) {
      tileBRef.current.position.y = 0.05 + Math.sin(t * 1.05 + 5.0) * 0.07;
    }
  });

  return (
    <group>
      {/* 4-sided Pyramid */}
      <mesh
        ref={pyramidRef}
        position={[0.15, 0.85, -2.95]}
        material={materials.crystalAccent}
      >
        <coneGeometry args={[0.36, 0.56, 4]} />
      </mesh>

      {/* Faceted Octahedron */}
      <mesh
        ref={octaRef}
        position={[-4.25, 0.55, -0.55]}
        material={materials.crystalAccent}
      >
        <octahedronGeometry args={[0.32, 0]} />
      </mesh>

      {/* Icosahedron */}
      <mesh
        ref={icosaRef}
        position={[4.15, 0.22, 1.55]}
        material={materials.crystalAccent}
      >
        <icosahedronGeometry args={[0.32, 0]} />
      </mesh>

      {/* Glass Cube */}
      <mesh
        ref={cubeRef}
        position={[4.3, 0.52, -0.75]}
        rotation={[0.35, 0.6, 0.2]}
        material={materials.crystalAccent}
      >
        <boxGeometry args={[0.42, 0.42, 0.42]} />
      </mesh>

      {/* 2 Smooth Glass Spheres */}
      <mesh
        ref={sphereARef}
        position={[1.35, 0.92, -3.25]}
        material={materials.crystalAccent}
      >
        <sphereGeometry args={[0.2, 24, 24]} />
      </mesh>
      <mesh
        ref={sphereBRef}
        position={[-1.05, 0.12, 3.25]}
        material={materials.crystalAccent}
      >
        <sphereGeometry args={[0.25, 24, 24]} />
      </mesh>

      {/* 2 Small Square Floating Glass Tiles with Centered Embossed Cylinder Coins */}
      <group ref={tileARef} position={[-3.35, 0.18, 0.35]}>
        <mesh geometry={tileGeo} material={materials.frostedPanel} />
        <mesh position={[0, 0.08, 0]} material={materials.coinMetal}>
          <cylinderGeometry args={[0.23, 0.23, 0.06, 22]} />
        </mesh>
        <mesh position={[0, 0.115, 0]} material={materials.glowMintBright}>
          <cylinderGeometry args={[0.14, 0.14, 0.015, 18]} />
        </mesh>
      </group>

      <group ref={tileBRef} position={[0.05, 0.05, 2.85]}>
        <mesh geometry={tileGeo} material={materials.frostedPanel} />
        <mesh position={[0, 0.08, 0]} material={materials.coinMetal}>
          <cylinderGeometry args={[0.23, 0.23, 0.06, 22]} />
        </mesh>
        <mesh position={[0, 0.115, 0]} material={materials.glowMintBright}>
          <cylinderGeometry args={[0.14, 0.14, 0.015, 18]} />
        </mesh>
      </group>
    </group>
  );
}

export interface DashboardPanelsProps {
  materials: HeroMaterialSet;
  reducedMotion: boolean;
}

export function DashboardPanels({
  materials,
  reducedMotion,
}: DashboardPanelsProps) {
  return (
    <group>
      <CenterAnalyticsPanel materials={materials} reducedMotion={reducedMotion} />
      <TopLeftVirtualCardPanel materials={materials} reducedMotion={reducedMotion} />
      <TopRightSavingsVaultPanel materials={materials} reducedMotion={reducedMotion} />
      <BottomLeftTransferFlowPanel materials={materials} reducedMotion={reducedMotion} />
      <BottomRightCashflowPanel materials={materials} reducedMotion={reducedMotion} />
      <FloatingCrystalProps materials={materials} reducedMotion={reducedMotion} />
    </group>
  );
}
