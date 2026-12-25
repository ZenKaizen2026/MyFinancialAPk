import * as THREE from "three";

export type HeroThemeMode = "light" | "dark";

export interface HeroMaterialSet {
  frostedPanel: THREE.MeshPhysicalMaterial;
  frostedInner: THREE.MeshPhysicalMaterial;
  crystalAccent: THREE.MeshPhysicalMaterial;
  glowMint: THREE.MeshPhysicalMaterial;
  glowMintBright: THREE.MeshStandardMaterial;
  skeletonPill: THREE.MeshPhysicalMaterial;
  coinMetal: THREE.MeshPhysicalMaterial;
  rimBase: THREE.MeshStandardMaterial;
}

/**
 * Shared procedural glass & mint materials for the MyFinancial 3D Hero Scene.
 *
 * Quick Tweak Guide:
 * - Glass transparency/frost: adjust `transmission` (0.55–0.85) & `roughness` (0.15–0.32)
 * - Mint data vibrancy: adjust `emissiveIntensity` on `glowMint` / `glowMintBright`
 * - Theme colors: tweak the `palette` object below for Light vs Dark mode
 */
export function createHeroMaterials(theme: HeroThemeMode): HeroMaterialSet {
  const isDark = theme === "dark";

  const palette = isDark
    ? {
        panelColor: "#ccfbf1",
        innerColor: "#a7f3d0",
        attenuation: "#14b8a6",
        mint: "#2dd4bf",
        mintBright: "#5eead4",
        emissiveMint: "#14b8a6",
        pillColor: "#99f6e4",
        coinColor: "#a7f3d0",
        rimColor: "#5eead4",
        rimEmissive: "#2dd4bf",
      }
    : {
        panelColor: "#eefaf7",
        innerColor: "#d5f0ea",
        attenuation: "#2c7f75",
        mint: "#236d64",
        mintBright: "#2c9e90",
        emissiveMint: "#1f7a6e",
        pillColor: "#b8ded7",
        coinColor: "#8bd3c7",
        rimColor: "#2c7f75",
        rimEmissive: "#2c9e90",
      };

  const frostedPanel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.panelColor),
    roughness: isDark ? 0.22 : 0.24,
    metalness: 0.05,
    transmission: isDark ? 0.72 : 0.66,
    thickness: 0.4,
    ior: 1.45,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
    attenuationColor: new THREE.Color(palette.attenuation),
    attenuationDistance: isDark ? 2.4 : 2.8,
    transparent: true,
    opacity: isDark ? 0.92 : 0.94,
  });

  const frostedInner = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.innerColor),
    roughness: 0.26,
    metalness: 0.06,
    transmission: isDark ? 0.62 : 0.54,
    thickness: 0.28,
    ior: 1.44,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
    transparent: true,
    opacity: isDark ? 0.88 : 0.9,
  });

  const crystalAccent = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isDark ? "#e6fffb" : "#f2fffd"),
    roughness: 0.05,
    metalness: 0.02,
    transmission: 0.9,
    thickness: 0.7,
    ior: 1.6,
    iridescence: 0.8,
    iridescenceIOR: 1.32,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    attenuationColor: new THREE.Color(isDark ? "#5eead4" : "#3fb2a4"),
    attenuationDistance: 1.8,
  });

  const glowMint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.mint),
    emissive: new THREE.Color(palette.emissiveMint),
    emissiveIntensity: isDark ? 0.45 : 0.18,
    roughness: 0.18,
    metalness: 0.08,
    transmission: isDark ? 0.48 : 0.36,
    thickness: 0.35,
    ior: 1.46,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.94,
  });

  const glowMintBright = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.mintBright),
    emissive: new THREE.Color(palette.mintBright),
    emissiveIntensity: isDark ? 0.72 : 0.28,
    roughness: 0.2,
    metalness: 0.12,
  });

  const skeletonPill = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.pillColor),
    roughness: 0.3,
    metalness: 0.05,
    transmission: isDark ? 0.42 : 0.32,
    thickness: 0.15,
    ior: 1.42,
    transparent: true,
    opacity: isDark ? 0.78 : 0.82,
  });

  const coinMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.coinColor),
    emissive: new THREE.Color(palette.emissiveMint),
    emissiveIntensity: isDark ? 0.22 : 0.08,
    roughness: 0.18,
    metalness: 0.35,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transmission: 0.28,
    thickness: 0.2,
    ior: 1.5,
  });

  const rimBase = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.rimColor),
    emissive: new THREE.Color(palette.rimEmissive),
    emissiveIntensity: isDark ? 0.32 : 0.14,
    roughness: 0.25,
    metalness: 0.2,
    transparent: true,
    opacity: isDark ? 0.65 : 0.45,
  });

  return {
    frostedPanel,
    frostedInner,
    crystalAccent,
    glowMint,
    glowMintBright,
    skeletonPill,
    coinMetal,
    rimBase,
  };
}

export function disposeHeroMaterials(set: HeroMaterialSet): void {
  Object.values(set).forEach((material) => {
    material.dispose();
  });
}

/**
 * Creates a centered 2D rounded rectangle THREE.Shape.
 */
export function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const r = Math.min(radius, width / 2, height / 2);
  const x = -width / 2;
  const y = -height / 2;

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * Creates a horizontal beveled rounded-rectangle glass slab lying flat on the XZ plane.
 */
export function createRoundedSlabGeometry(
  width: number,
  depthZ: number,
  thicknessY = 0.12,
  radius = 0.24,
  bevelSize = 0.03
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(width, depthZ, radius);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, thicknessY - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.center();
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/**
 * Creates a thin glowing rim outline matching a rounded-rectangle slab.
 */
export function createRoundedRimGeometry(
  width: number,
  depthZ: number,
  radius = 0.24,
  borderWidth = 0.032,
  heightY = 0.025
): THREE.ExtrudeGeometry {
  const outer = createRoundedRectShape(width + borderWidth, depthZ + borderWidth, radius + borderWidth * 0.5);
  const inner = createRoundedRectShape(
    Math.max(0.1, width - borderWidth),
    Math.max(0.1, depthZ - borderWidth),
    Math.max(0.04, radius - borderWidth * 0.5)
  );
  outer.holes.push(inner);

  const geometry = new THREE.ExtrudeGeometry(outer, {
    depth: heightY,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geometry.center();
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/**
 * Creates an extruded 3D donut arc segment lying flat on the XZ plane.
 */
export function createDonutArcGeometry(
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
  heightY = 0.16
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, startAngle, endAngle, false);
  shape.absarc(0, 0, innerRadius, endAngle, startAngle, true);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: heightY,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/**
 * Creates an extruded 3D directional arrow lying flat on the XZ plane pointing along +X.
 */
export function createArrowGeometry(
  length = 0.56,
  shaftWidth = 0.12,
  headLength = 0.22,
  headWidth = 0.28,
  heightY = 0.06
): THREE.ExtrudeGeometry {
  const halfShaft = shaftWidth / 2;
  const halfHead = headWidth / 2;
  const shaftEnd = length - headLength;

  const shape = new THREE.Shape();
  shape.moveTo(0, -halfShaft);
  shape.lineTo(shaftEnd, -halfShaft);
  shape.lineTo(shaftEnd, -halfHead);
  shape.lineTo(length, 0);
  shape.lineTo(shaftEnd, halfHead);
  shape.lineTo(shaftEnd, halfShaft);
  shape.lineTo(0, halfShaft);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: heightY,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geometry.center();
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}
