import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IConservativeVisibilityPlan } from "./IConservativeVisibilityPlan";
import { collectPopulationVisibilityOverrides } from "./collectPopulationVisibilityOverrides";
import { planConservativeVisibility } from "./planConservativeVisibility";

/**
 * Plan conservative visibility across BOTH population batches and ordinary
 * scene occurrences for one camera view and pass (`beauty`, `structural`,
 * `reflection`, `probe`, `shadow`, or `PanoramaCamera`), returning scoped
 * overrides for `withScopedVisibility` (#8762).
 *
 * - Never drops visible geometry by distance.
 * - Preserves all ordinary occurrences and populations for `probe`,
 *   `reflection`, `shadow` and `PanoramaCamera` passes (`pass-requires-all`).
 * - Omits an ordinary non-caster occurrence in `beauty` / `structural` only
 *   when proven outside the camera frustum (or explicitly certified with both
 *   complete opaque coverage and conservative depth in `beauty`), and keeps
 *   off-camera shadow casters active (`visible: true, frustumCulled: true`) for
 *   `WebGLShadowMap`.
 * - Unknown, skinned, morphed or non-finite bounds always remain drawn.
 */
export function collectSceneVisibilityOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  pass: IConservativeVisibilityPlan.PassKind,
): readonly {
  readonly object: THREE.Object3D;
  readonly visible: boolean;
  readonly frustumCulled?: boolean;
}[] {
  const populationOverrides = collectPopulationVisibilityOverrides(
    scene,
    camera,
    pass,
  );
  const candidates: IConservativeVisibilityPlan.ICandidate[] = [];
  let ordinaryIndex: number = 0;

  scene.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    if (!object.visible) return;
    // Skip population batches (handled by collectPopulationVisibilityOverrides).
    if (
      object.userData.automovieSlots !== undefined &&
      object.userData.automoviePrototype !== undefined
    )
      return;
    // Skip hidden/managed image proxy quads.
    if (object.name.endsWith(":image-proxy")) return;

    const id: string =
      typeof object.userData.automovieInstancePath === "string"
        ? object.userData.automovieInstancePath
        : object.name || `ordinary-mesh:${ordinaryIndex++}`;

    const opaqueOcclusion = object.userData.automovieOpaqueOcclusion as
      | IConservativeVisibilityPlan.ICandidate["opaqueOcclusion"]
      | undefined;
    const deformationPadding: number | undefined =
      typeof object.userData.automovieDeformationPadding === "number"
        ? object.userData.automovieDeformationPadding
        : undefined;

    const deforming: boolean =
      object instanceof THREE.SkinnedMesh ||
      (object.morphTargetInfluences !== undefined &&
        object.morphTargetInfluences.length > 0);
    if (deforming && deformationPadding === undefined) {
      candidates.push({
        id,
        object,
        bounds: null,
        unknownBounds: true,
        castShadow: object.castShadow,
      });
      return;
    }

    const geometry: THREE.BufferGeometry = object.geometry;
    if (geometry.boundingSphere === null && geometry.getAttribute("position") !== undefined) {
      geometry.computeBoundingSphere();
    }
    const localSphere: THREE.Sphere | null = geometry.boundingSphere;
    if (localSphere === null) {
      candidates.push({
        id,
        object,
        bounds: null,
        unknownBounds: true,
        castShadow: object.castShadow,
      });
      return;
    }

    updateWorldPlacement(object);
    const stretch: number = conservativeStretch(object.matrixWorld);
    if (!Number.isFinite(stretch) || !(stretch >= 0)) {
      candidates.push({
        id,
        object,
        bounds: null,
        unknownBounds: true,
        castShadow: object.castShadow,
      });
      return;
    }
    const worldCenter: THREE.Vector3 = localSphere.center
      .clone()
      .applyMatrix4(object.matrixWorld);
    const worldBounds: THREE.Sphere = new THREE.Sphere(
      worldCenter,
      localSphere.radius * stretch,
    );

    candidates.push({
      id,
      object,
      bounds: worldBounds,
      castShadow: object.castShadow,
      ...(deformationPadding === undefined ? {} : { deformationPadding }),
      ...(opaqueOcclusion === undefined ? {} : { opaqueOcclusion }),
    });
  });

  if (candidates.length === 0) return populationOverrides;

  const plan: IConservativeVisibilityPlan = planConservativeVisibility(
    camera,
    pass,
    candidates,
  );
  const overrides: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
    readonly frustumCulled?: boolean;
  }[] = [...populationOverrides];

  for (const decision of plan.decisions) {
    if (decision.object === undefined) continue;
    if (!decision.beauty && !decision.shadow) {
      overrides.push({ object: decision.object, visible: false });
    } else if (!decision.beauty && decision.shadow) {
      overrides.push({
        object: decision.object,
        visible: true,
        frustumCulled: true,
      });
    }
  }
  return overrides;
}

function conservativeStretch(matrix: THREE.Matrix4): number {
  const e = matrix.elements;
  const c0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const c1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const c2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  return AutoMovieGeometryMath.hypot(c0, c1, c2);
}
