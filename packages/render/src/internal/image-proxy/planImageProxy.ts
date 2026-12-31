import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import * as THREE from "three";

import type { IImageProxy } from "./IImageProxy";

const CANONICAL_MAX_ROTATION_DEGREES: number =
  AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;

/**
 * Evaluate whether a baked image proxy preserves all required observations AND
 * strictly reduces total work compared against both the full mesh and any
 * `#8763` certified reduced mesh (#8764).
 *
 * - Enforces combined 3D shortest-frame orientation error (catching combined
 *   yaw + roll via `AutoMovieGeometryTolerance.withinRotation`) capped at the
 *   canonical `<= 0.5 deg` inclusive policy (and tighter caller limits).
 * - Rejects projection kind switches (perspective <-> orthographic), non-finite
 *   cost inputs (e.g. NaN bakeWork), one-use loss cases, atlas budget overflows,
 *   exact/auxiliary passes, on-axis radial parallax, depth-scale violations,
 *   temporal discontinuities, alpha/deformation uncertainty and relighting.
 */
export function planImageProxy(props: IImageProxy.IPlanProps): IImageProxy.IPlan {
  const { source, uses, atlas } = props;

  const invalidCost = (
    reason: IImageProxy.IPlan["reason"] = "unprofitable-vs-mesh",
  ): IImageProxy.IPlan => ({
    admitted: false,
    reason,
    eligibleUses: 0,
    rejectedUses: uses.length,
    fullWork: source.fullTriangles >= 0 ? uses.length * source.fullTriangles : Infinity,
    reducedWork: Infinity,
    bestMeshWork: Infinity,
    bakeWork: 0,
    uploadWork: 0,
    proxyDrawWork: 0,
    fallbackWork: Infinity,
    proxyTotalWork: Infinity,
    atlasStorageBytes: 0,
    uploadBytes: 0,
    referenceDirection: null,
    referenceUp: null,
    referenceProjection: null,
    referenceDistance: null,
    decisions: uses.map((s) => ({
      id: s.id,
      useProxy: false,
      reason: "observation-unpreserved",
    })),
  });

  // Positive domain acceptance so invalid or overflowed bounds fail cleanly.
  const validDomain: boolean =
    source.fullTriangles >= 0 &&
    source.fullTriangles < Infinity &&
    (source.reducedTriangles === undefined ||
      (source.reducedTriangles >= 0 && source.reducedTriangles < Infinity)) &&
    source.bounds.radius > 0 &&
    source.bounds.radius < Infinity &&
    atlas.width > 0 &&
    atlas.width < Infinity &&
    atlas.height > 0 &&
    atlas.height < Infinity &&
    atlas.maxParallaxAngleDegrees >= 0 &&
    atlas.maxScaleRatio >= 1 &&
    (atlas.bytesPerPixel === undefined ||
      (atlas.bytesPerPixel > 0 && atlas.bytesPerPixel < Infinity)) &&
    (atlas.bakeWork === undefined ||
      (atlas.bakeWork >= 0 && atlas.bakeWork < Infinity)) &&
    (atlas.uploadWork === undefined ||
      (atlas.uploadWork >= 0 && atlas.uploadWork < Infinity)) &&
    (atlas.proxyQuadTriangles === undefined ||
      (atlas.proxyQuadTriangles >= 0 && atlas.proxyQuadTriangles < Infinity)) &&
    (atlas.maxRollDegrees === undefined || atlas.maxRollDegrees >= 0) &&
    (atlas.maxRadialParallaxRatio === undefined ||
      atlas.maxRadialParallaxRatio >= 0) &&
    (atlas.maxTemporalAngleStepDegrees === undefined ||
      atlas.maxTemporalAngleStepDegrees >= 0) &&
    (atlas.maxAtlasBytes === undefined || atlas.maxAtlasBytes >= 0);
  if (!validDomain) {
    return invalidCost("unprofitable-vs-mesh");
  }

  const fullTriangles: number = source.fullTriangles;
  const reducedTriangles: number =
    source.reducedTriangles !== undefined &&
    source.reducedTriangles < fullTriangles
      ? source.reducedTriangles
      : fullTriangles;

  const bytesPerPixel: number = atlas.bytesPerPixel ?? 4;
  const rawAtlasBytes: number = atlas.width * atlas.height * bytesPerPixel;
  const bakeWork: number = atlas.bakeWork ?? fullTriangles;
  const uploadWork: number =
    atlas.uploadWork ?? Math.ceil(rawAtlasBytes / 64);
  const proxyQuadTriangles: number = atlas.proxyQuadTriangles ?? 2;
  const effectiveMaxRotationDeg: number = Math.min(
    CANONICAL_MAX_ROTATION_DEGREES,
    atlas.maxParallaxAngleDegrees,
    atlas.maxRollDegrees ?? CANONICAL_MAX_ROTATION_DEGREES,
  );
  const maxStepDeg: number = Math.min(
    effectiveMaxRotationDeg,
    atlas.maxTemporalAngleStepDegrees ?? effectiveMaxRotationDeg,
  );
  const maxRadialParallaxRatio: number =
    atlas.maxRadialParallaxRatio ??
    AutoMovieGeometryTolerance.POLICY.maxRelativeSize;
  const radius: number = source.bounds.radius;

  const decisions: IImageProxy.IViewDecision[] = [];
  let eligibleUses: number = 0;
  let rejectedUses: number = 0;
  let refDir: { readonly x: number; readonly y: number; readonly z: number } | null =
    null;
  let refUp: { readonly x: number; readonly y: number; readonly z: number } | null =
    null;
  let refQuat: THREE.Quaternion | null = null;
  let refProjection: "perspective" | "orthographic" | null = null;
  let prevQuat: THREE.Quaternion | null = null;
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
      sample.distance <= radius ||
      sample.distance === Infinity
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

    const viewQuat: THREE.Quaternion = frameQuaternion(dir, up);

    if (
      refDir === null ||
      refDistance === null ||
      refUp === null ||
      refQuat === null ||
      refProjection === null
    ) {
      refDir = dir;
      refUp = up;
      refQuat = viewQuat;
      refProjection = sample.projection;
      prevQuat = viewQuat;
      refDistance = sample.distance;
      decisions.push({ id: sample.id, useProxy: true, reason: "admitted" });
      ++eligibleUses;
      continue;
    }

    // Projection kind switch (perspective <-> orthographic) cannot reuse a baked proxy.
    if (sample.projection !== refProjection) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "unsupported-view",
      });
      ++rejectedUses;
      continue;
    }

    // Combined 3D shortest orientation error catches coupled yaw + roll
    // (e.g. 0.4 deg yaw + 0.4 deg roll = 0.566 deg > 0.5 deg).
    if (
      !AutoMovieGeometryTolerance.withinRotation(
        viewQuat,
        refQuat,
        effectiveMaxRotationDeg,
      )
    ) {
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
    const radialParallax: number = computeRadialParallaxRatio(
      radius,
      refDistance,
      sample.distance,
    );
    const withinDepthAndParallax: boolean =
      scaleRatio <= atlas.maxScaleRatio &&
      radialParallax <= maxRadialParallaxRatio;
    if (!withinDepthAndParallax) {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "depth-scale-exceeded",
      });
      ++rejectedUses;
      continue;
    }

    const stepDeg: number = AutoMovieGeometryTolerance.rotationErrorDegrees(
      prevQuat!,
      viewQuat,
    );
    if (stepDeg <= maxStepDeg) {
      prevQuat = viewQuat;
      decisions.push({ id: sample.id, useProxy: true, reason: "admitted" });
      ++eligibleUses;
    } else {
      decisions.push({
        id: sample.id,
        useProxy: false,
        reason: "temporal-continuity-exceeded",
      });
      ++rejectedUses;
    }
  }

  const fullWork: number = uses.length * fullTriangles;
  const reducedWork: number = uses.length * reducedTriangles;
  const bestMeshWork: number = Math.min(fullWork, reducedWork);
  const proxyDrawWork: number = eligibleUses * proxyQuadTriangles;
  const fallbackWork: number = rejectedUses * fullTriangles;
  const proxyTotalWork: number =
    bakeWork + uploadWork + proxyDrawWork + fallbackWork;

  let admitted: boolean = false;
  let reason: IImageProxy.IPlan["reason"] = "unprofitable-vs-mesh";
  if (
    source.deforming === true ||
    source.hasAlphaHoles === true ||
    source.transparent === true ||
    source.dynamicRelighting === true ||
    eligibleUses === 0
  ) {
    reason = "observation-unpreserved";
  } else if (eligibleUses < 2) {
    reason = "one-use-unprofitable";
  } else if (
    atlas.maxAtlasBytes !== undefined &&
    rawAtlasBytes > atlas.maxAtlasBytes
  ) {
    reason = "atlas-budget-exceeded";
  } else if (
    proxyTotalWork < bestMeshWork &&
    rawAtlasBytes < Infinity &&
    bestMeshWork < Infinity
  ) {
    admitted = true;
    reason = "admitted";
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
    referenceProjection: admitted ? refProjection : null,
    referenceDistance: admitted ? refDistance : null,
    decisions,
  };
}

function normalizeDir(v: {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}): { readonly x: number; readonly y: number; readonly z: number } | null {
  const len: number = AutoMovieGeometryMath.hypot(v.x, v.y, v.z);
  // Guard against zero vector or hypot overflow before normalization division.
  if (len > 0 && len < Infinity) {
    return { x: v.x / len, y: v.y / len, z: v.z / len };
  }
  return null;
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

function frameQuaternion(
  dir: { readonly x: number; readonly y: number; readonly z: number },
  up: { readonly x: number; readonly y: number; readonly z: number },
): THREE.Quaternion {
  const zAxis: THREE.Vector3 = new THREE.Vector3(dir.x, dir.y, dir.z).normalize();
  const yAxis: THREE.Vector3 = new THREE.Vector3(up.x, up.y, up.z).normalize();
  const xAxis: THREE.Vector3 = new THREE.Vector3()
    .crossVectors(yAxis, zAxis)
    .normalize();
  yAxis.crossVectors(zAxis, xAxis).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis),
  );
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
  const frontRatio: number = (refDistance / distance) * (dFront / d0Front);
  const rearRatio: number =
    (refDistance / distance) * ((distance + radius) / (refDistance + radius));
  return Math.max(Math.abs(frontRatio - 1), Math.abs(rearRatio - 1));
}
