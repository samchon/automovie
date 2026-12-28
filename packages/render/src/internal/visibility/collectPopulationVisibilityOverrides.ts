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
      worldBounds = representative.boundingSphere
        .clone()
        .applyMatrix4(representative.matrixWorld);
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
