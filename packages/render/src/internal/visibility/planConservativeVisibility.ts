import * as THREE from "three";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IConservativeVisibilityPlan } from "./IConservativeVisibilityPlan";

/**
 * Plan conservative visibility for one camera view or precomputed frustum and
 * pass without ever dropping visible geometry by distance (#8762).
 *
 * - Perspective, telephoto, orthographic, cropped and near-plane-crossing views
 *   all derive frustum planes solely from `camera.projectionMatrix` (never
 *   calling `updateProjectionMatrix()`, so custom cropped projections stay
 *   unchanged) combined with `updateWorldPlacement(camera)` (honoring moved
 *   parents).
 * - Unknown, missing or non-finite bounds always draw (`beauty: true`).
 * - Probe, reflection, panorama and shadow passes never discard off-camera
 *   contributors by main-camera frustum alone.
 * - Off-camera shadow casters stay active for shadow passes (`shadow: true`).
 * - Opaque occlusion skips beauty only when both complete conservative coverage
 *   and conservative depth are explicitly certified.
 */
export function planConservativeVisibility(
  view: THREE.Camera | THREE.Frustum,
  pass: IConservativeVisibilityPlan.PassKind,
  candidates: readonly IConservativeVisibilityPlan.ICandidate[],
): IConservativeVisibilityPlan {
  const requireAll: boolean =
    pass === "probe" ||
    pass === "reflection" ||
    pass === "shadow" ||
    view instanceof PanoramaCamera;

  let frustum: THREE.Frustum | undefined;
  if (!requireAll) {
    if (view instanceof THREE.Frustum) {
      frustum = view;
    } else {
      updateWorldPlacement(view);
      const inverseWorld: THREE.Matrix4 = new THREE.Matrix4()
        .copy(view.matrixWorld)
        .invert();
      const matrix: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
        view.projectionMatrix,
        inverseWorld,
      );
      frustum = new THREE.Frustum().setFromProjectionMatrix(matrix);
    }
  }

  const scratchSphere: THREE.Sphere = new THREE.Sphere();
  const scratchBox: THREE.Box3 = new THREE.Box3();
  const decisions: IConservativeVisibilityPlan.IDecision[] = [];
  let beautyVisible: number = 0;
  let shadowOnly: number = 0;
  let culled: number = 0;

  for (const candidate of candidates) {
    const castShadow: boolean = candidate.castShadow === true;
    const base =
      candidate.object === undefined
        ? { id: candidate.id }
        : { id: candidate.id, object: candidate.object };

    if (requireAll) {
      decisions.push({
        ...base,
        beauty: pass !== "shadow",
        shadow: castShadow || pass === "shadow",
        reason: "pass-requires-all",
      });
      if (pass === "shadow") ++shadowOnly;
      else ++beautyVisible;
      continue;
    }

    const padding: number = candidate.deformationPadding ?? 0;
    // Treat infinite padding as unbounded so sphere/box expansion cannot meet opposite infinities.
    if (
      candidate.unknownBounds === true ||
      candidate.bounds === null ||
      padding < 0 ||
      padding === Infinity
    ) {
      decisions.push({
        ...base,
        beauty: true,
        shadow: castShadow,
        reason: "unknown-bounds",
      });
      ++beautyVisible;
      continue;
    }

    let inView: boolean;
    if (candidate.bounds instanceof THREE.Sphere) {
      const { center, radius } = candidate.bounds;
      if (!hasBoundedSphere(center, radius)) {
        decisions.push({
          ...base,
          beauty: true,
          shadow: castShadow,
          reason: "unknown-bounds",
        });
        ++beautyVisible;
        continue;
      }
      scratchSphere.center.copy(center);
      scratchSphere.radius = radius + padding;
      inView = frustum!.intersectsSphere(scratchSphere);
    } else {
      const { min, max } = candidate.bounds;
      if (!hasBoundedBox(min, max)) {
        decisions.push({
          ...base,
          beauty: true,
          shadow: castShadow,
          reason: "unknown-bounds",
        });
        ++beautyVisible;
        continue;
      }
      scratchBox.min.set(min.x - padding, min.y - padding, min.z - padding);
      scratchBox.max.set(max.x + padding, max.y + padding, max.z + padding);
      inView = frustum!.intersectsBox(scratchBox);
    }

    if (!inView) {
      if (castShadow) {
        decisions.push({
          ...base,
          beauty: false,
          shadow: true,
          reason: "shadow-only",
        });
        ++shadowOnly;
      } else {
        decisions.push({
          ...base,
          beauty: false,
          shadow: false,
          reason: "outside-frustum",
        });
        ++culled;
      }
      continue;
    }

    const occluded: boolean =
      pass === "beauty" &&
      candidate.opaqueOcclusion?.completeCoverage === true &&
      candidate.opaqueOcclusion?.conservativeDepth === true;
    if (occluded) {
      decisions.push({
        ...base,
        beauty: false,
        shadow: castShadow,
        reason: "occluded",
      });
      if (castShadow) ++shadowOnly;
      else ++culled;
      continue;
    }

    decisions.push({
      ...base,
      beauty: true,
      shadow: castShadow,
      reason: "in-view",
    });
    ++beautyVisible;
  }

  return {
    pass,
    decisions,
    beautyVisible,
    shadowOnly,
    culled,
  };
}

// Treat infinite sphere bounds as unbounded before plane-distance subtraction can meet opposite infinities.
function hasBoundedSphere(center: THREE.Vector3, radius: number): boolean {
  return (
    radius >= 0 &&
    radius < Infinity &&
    Math.abs(center.x) < Infinity &&
    Math.abs(center.y) < Infinity &&
    Math.abs(center.z) < Infinity
  );
}

// Treat infinite box bounds as unbounded before plane-distance subtraction can meet opposite infinities.
function hasBoundedBox(min: THREE.Vector3, max: THREE.Vector3): boolean {
  return (
    min.x <= max.x &&
    min.y <= max.y &&
    min.z <= max.z &&
    Math.abs(min.x) < Infinity &&
    Math.abs(min.y) < Infinity &&
    Math.abs(min.z) < Infinity &&
    Math.abs(max.x) < Infinity &&
    Math.abs(max.y) < Infinity &&
    Math.abs(max.z) < Infinity
  );
}
