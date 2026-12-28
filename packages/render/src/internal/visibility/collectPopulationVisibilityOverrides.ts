import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IConservativeVisibilityPlan } from "./IConservativeVisibilityPlan";
import { planConservativeVisibility } from "./planConservativeVisibility";

/**
 * Inspect a scene for population batches hidden by a prior view cull, plan
 * their conservative visibility for `camera` and `pass`, and return the scoped
 * overrides to pass into `withScopedVisibility` (#8762).
 */
export function collectPopulationVisibilityOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  pass: IConservativeVisibilityPlan.PassKind,
): readonly {
  readonly object: THREE.Object3D;
  readonly visible: boolean;
  readonly frustumCulled?: boolean;
}[] {
  const batches: Map<object, THREE.Object3D[]> = new Map();
  scene.traverse((object: THREE.Object3D): void => {
    if (
      object.userData.automovieSlots === undefined ||
      object.userData.automoviePrototype === undefined
    )
      return;
    if (!areAncestorsVisible(object, scene)) return;
    // Group tiers by their real batch identity object (never by string name, so
    // two identical population roots mounted in one scene stay strictly distinct).
    const token: unknown = object.userData.automoviePopulationBatch;
    const batchIdentity: object =
      typeof token === "object" && token !== null
        ? token
        : object instanceof THREE.InstancedMesh
          ? object.instanceMatrix
          : object;
    const list: THREE.Object3D[] | undefined = batches.get(batchIdentity);
    if (list !== undefined) list.push(object);
    else batches.set(batchIdentity, [object]);
  });
  if (batches.size === 0) return [];

  const candidates: IConservativeVisibilityPlan.ICandidate[] = [];
  let batchIndex: number = 0;
  for (const tiers of batches.values()) {
    const id: string = `population-batch:${batchIndex++}`;
    if (tiers.some((tier): boolean => tier.visible)) continue;
    const representative: THREE.Object3D | undefined = tiers[0];
    if (representative === undefined) continue;
    let worldBounds: THREE.Sphere | null = null;
    if (
      representative instanceof THREE.InstancedMesh &&
      representative.boundingSphere !== null
    ) {
      updateWorldPlacement(representative);
      const stretch: number = conservativeStretch(representative.matrixWorld);
      // Guard against overflow when scaling local sphere radius by Frobenius matrix stretch.
      if (stretch < Infinity) {
        const center: THREE.Vector3 = representative.boundingSphere.center
          .clone()
          .applyMatrix4(representative.matrixWorld);
        worldBounds = new THREE.Sphere(
          center,
          representative.boundingSphere.radius * stretch,
        );
      }
    }
    candidates.push({
      id,
      object: representative,
      bounds: worldBounds,
      castShadow: representative.castShadow,
    });
  }
  if (candidates.length === 0) return [];

  const plan: IConservativeVisibilityPlan = planConservativeVisibility(
    camera,
    pass,
    candidates,
  );
  const overrides: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
    readonly frustumCulled?: boolean;
  }[] = [];
  for (const decision of plan.decisions) {
    if (decision.object === undefined) continue;
    if (decision.beauty) {
      overrides.push({
        object: decision.object,
        visible: true,
        frustumCulled: false,
      });
    } else if (decision.shadow) {
      overrides.push({
        object: decision.object,
        visible: true,
        frustumCulled: true,
      });
    }
  }
  return overrides;
}

function areAncestorsVisible(
  object: THREE.Object3D,
  stopAt: THREE.Object3D,
): boolean {
  let cursor: THREE.Object3D | null = object.parent;
  while (cursor !== null) {
    if (!cursor.visible) return false;
    if (cursor === stopAt) break;
    cursor = cursor.parent;
  }
  return true;
}

function conservativeStretch(matrix: THREE.Matrix4): number {
  const e = matrix.elements;
  const c0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const c1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const c2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  return AutoMovieGeometryMath.hypot(c0, c1, c2);
}
