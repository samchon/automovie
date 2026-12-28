import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IImageProxy } from "./IImageProxy";

const RAD_TO_DEG: number = 180 / Math.PI;

/**
 * Evaluate whether a baked image proxy preserves all required observations AND
 * strictly reduces total work compared against both the full mesh and any
 * `#8763` certified reduced mesh (#8764).
 *
 * Refuses one-use loss cases, atlas budget overflows, exact/auxiliary passes
 * (`shadow`, `probe`, `reflection`, `structural`, `mask`, `flow`, `collision`,
 * `exchange`), unsupported views (`panorama`), parallax/angle violations,
 * depth-scale violations, temporal discontinuities, alpha/deformation
 * uncertainty and dynamic relighting.
 */
export function planImageProxy(props: IImageProxy.IPlanProps): IImageProxy.IPlan {
  const { source, uses, atlas } = props;
  const fullTriangles: number = Math.max(0, source.fullTriangles);
  const reducedTriangles: number =
    source.reducedTriangles !== undefined &&
    source.reducedTriangles >= 0 &&
    source.reducedTriangles < fullTriangles
      ? source.reducedTriangles
      : fullTriangles;

  const bytesPerPixel: number = atlas.bytesPerPixel ?? 4;
  const rawAtlasBytes: number =
    atlas.width > 0 && atlas.height > 0 && bytesPerPixel > 0
      ? atlas.width * atlas.height * bytesPerPixel
      : 0;
  const bakeWork: number = atlas.bakeWork ?? fullTriangles;
  const uploadWork: number =
    atlas.uploadWork ?? Math.ceil(rawAtlasBytes / 64);
  const proxyQuadTriangles: number = atlas.proxyQuadTriangles ?? 2;
  const maxStepDeg: number =
    atlas.maxTemporalAngleStepDegrees ?? atlas.maxParallaxAngleDegrees;
  const maxRollDeg: number = atlas.maxRollDegrees ?? 0.5;
  const maxRadialParallaxRatio: number = atlas.maxRadialParallaxRatio ?? 0.005;
  const radius: number = Math.max(0, source.bounds.radius);

  const decisions: IImageProxy.IViewDecision[] = [];
  let eligibleUses: number = 0;
  let rejectedUses: number = 0;
  let refDir: { readonly x: number; readonly y: number; readonly z: number } | null =
    null;
  let refUp: { readonly x: number; readonly y: number; readonly z: number } | null =
    null;
  let prevDir: { readonly x: number; readonly y: number; readonly z: number } | null =
    null;
  let refDistance: number | null = null;

  for (const sample of uses) {
    if (
      sample.pass !== "beauty" ||
      sample.requiresExact === true ||
      sample.requiresDepth === true
    ) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "exact-pass-required",
      });
      ++rejectedUses;
      continue;
    }

    if (
      sample.projection === "panorama" ||
      !isPositiveFinite(sample.distance) ||
      sample.distance <= source.bounds.radius
    ) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "unsupported-view",
      });
      ++rejectedUses;
      continue;
    }

    if (
      source.deforming === true ||
      source.hasAlphaHoles === true ||
      source.transparent === true
    ) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "observation-unpreserved",
      });
      ++rejectedUses;
      continue;
    }

    if (source.dynamicRelighting === true) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "relighting-invalidated",
      });
      ++rejectedUses;
      continue;
    }

    const dir = normalizeDir(sample.viewDirection);
    if (dir === null) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "unsupported-view",
      });
      ++rejectedUses;
      continue;
    }

    const up = projectRollUp(sample.viewUp ?? { x: 0, y: 1, z: 0 }, dir);
    if (up === null) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "unsupported-view",
      });
      ++rejectedUses;
      continue;
    }

    if (refDir === null || refDistance === null || refUp === null) {
      refDir = dir;
      refUp = up;
      prevDir = dir;
      refDistance = sample.distance;
      decisions.push({ id: sample.id, useProxy: true, reason: "admitted" });
      ++eligibleUses;
      continue;
    }

    const angleFromRef: number = angleBetweenDegrees(refDir, dir);
    const rollFromRef: number = angleBetweenDegrees(refUp, up);
    if (angleFromRef > atlas.maxParallaxAngleDegrees || rollFromRef > maxRollDeg) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "parallax-exceeded",
      });
      ++rejectedUses;
      continue;
    }

    const scaleRatio: number = Math.max(
      sample.distance / refDistance,
      refDistance / sample.distance,
    );
    // On-axis radial parallax: moving toward/away along zero angle still shifts
    // front (d - R) vs rear (d + R) depth magnification differently.
    const radialParallax: number = computeRadialParallaxRatio(
      radius,
      refDistance,
      sample.distance,
    );
    if (
      scaleRatio > atlas.maxScaleRatio ||
      radialParallax > maxRadialParallaxRatio
    ) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "depth-scale-exceeded",
      });
      ++rejectedUses;
      continue;
    }

    const stepAngle: number = angleBetweenDegrees(prevDir!, dir);
    if (stepAngle > maxStepDeg) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "temporal-continuity-exceeded",
      });
      ++rejectedUses;
      continue;
    }

    prevDir = dir;
    decisions.push({ id: sample.id, useProxy: true, reason: "admitted" });
    ++eligibleUses;
  }

  const fullWork: number = uses.length * fullTriangles;
  const reducedWork: number = uses.length * reducedTriangles;
  const bestMeshWork: number = Math.min(fullWork, reducedWork);
  const proxyDrawWork: number = eligibleUses * proxyQuadTriangles;
  const fallbackWork: number = rejectedUses * fullTriangles;
  const proxyTotalWork: number =
    bakeWork + uploadWork + proxyDrawWork + fallbackWork;

  let admitted: boolean = true;
  let reason: IImageProxy.IPlan["reason"] = "admitted";
  if (
    source.deforming === true ||
    source.hasAlphaHoles === true ||
    source.transparent === true ||
    source.dynamicRelighting === true ||
    eligibleUses === 0
  ) {
    admitted = false;
    reason = "observation-unpreserved";
  } else if (eligibleUses < 2) {
    admitted = false;
    reason = "one-use-unprofitable";
  } else if (
    atlas.maxAtlasBytes !== undefined &&
    rawAtlasBytes > atlas.maxAtlasBytes
  ) {
    admitted = false;
    reason = "atlas-budget-exceeded";
  } else if (proxyTotalWork >= bestMeshWork) {
    admitted = false;
    reason = "unprofitable-vs-mesh";
  }

  return {
    admitted,
    reason,
    eligibleUses,
    rejectedUses,
    fullWork,
    reducedWork,
    bestMeshWork,
    bakeWork: admitted ? bakeWork : 0,
    uploadWork: admitted ? uploadWork : 0,
    proxyDrawWork: admitted ? proxyDrawWork : 0,
    fallbackWork: admitted ? fallbackWork : fullWork,
    proxyTotalWork: admitted ? proxyTotalWork : bestMeshWork,
    atlasStorageBytes: admitted ? rawAtlasBytes : 0,
    uploadBytes: admitted ? rawAtlasBytes : 0,
    referenceDirection: admitted ? refDir : null,
    referenceUp: admitted ? refUp : null,
    referenceDistance: admitted ? refDistance : null,
    decisions,
  };
}

function projectRollUp(
  rawUp: { readonly x: number; readonly y: number; readonly z: number },
  dir: { readonly x: number; readonly y: number; readonly z: number },
): { readonly x: number; readonly y: number; readonly z: number } | null {
  const dot: number = rawUp.x * dir.x + rawUp.y * dir.y + rawUp.z * dir.z;
  return normalizeDir({
    x: rawUp.x - dot * dir.x,
    y: rawUp.y - dot * dir.y,
    z: rawUp.z - dot * dir.z,
  });
}

function computeRadialParallaxRatio(
  radius: number,
  refDistance: number,
  distance: number,
): number {
  if (radius <= 0) return 0;
  const d0Front: number = refDistance - radius;
  const dFront: number = distance - radius;
  if (d0Front <= 0 || dFront <= 0) return Infinity;
  // Relative front-plane magnification mismatch when scaling a flat proxy at center depth:
  const frontRatio: number = (refDistance / distance) * (dFront / d0Front);
  const rearRatio: number =
    (refDistance / distance) * ((distance + radius) / (refDistance + radius));
  return Math.max(Math.abs(frontRatio - 1), Math.abs(rearRatio - 1));
}

function isFiniteNum(value: number): boolean {
  return Number.isFinite(value);
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function normalizeDir(v: {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}): { readonly x: number; readonly y: number; readonly z: number } | null {
  if (!isFiniteNum(v.x) || !isFiniteNum(v.y) || !isFiniteNum(v.z)) return null;
  const len: number = AutoMovieGeometryMath.hypot(v.x, v.y, v.z);
  if (!isPositiveFinite(len)) return null;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function angleBetweenDegrees(
  a: { readonly x: number; readonly y: number; readonly z: number },
  b: { readonly x: number; readonly y: number; readonly z: number },
): number {
  const dot: number = Math.max(
    -1,
    Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z),
  );
  return AutoMovieGeometryMath.acos(dot) * RAD_TO_DEG;
}
