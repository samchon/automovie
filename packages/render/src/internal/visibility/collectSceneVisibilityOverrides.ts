import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { SCENE_CARTOONS } from "../cartoon-drawing/SCENE_CARTOONS";
import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { matchesStockDisplayShader } from "../displayed-geometry/matchesStockDisplayShader";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IConservativeVisibilityPlan } from "./IConservativeVisibilityPlan";
import { certifyBoxOcclusion } from "./certifyBoxOcclusion";
import { collectPopulationVisibilityOverrides } from "./collectPopulationVisibilityOverrides";
import { planConservativeVisibility } from "./planConservativeVisibility";

/**
 * Plan conservative visibility across BOTH population batches and ordinary
 * scene occurrences for one camera view and pass (`beauty`, `structural`,
 * `reflection`, `probe`, `shadow`, or `PanoramaCamera`), returning scoped
 * overrides for `withScopedVisibility` (#8762).
 *
 * - Traverses only effectively visible subtrees (`traverseVisible`).
 * - Never drops visible geometry by distance.
 * - Never sets `visible = false` on a `Mesh` that has children (so Three's
 *   `WebGLRenderer.projectObject` always visits descendants and their shadows).
 * - Treats non-population `InstancedMesh`, `BatchedMesh`, `frustumCulled = false`,
 *   unpadded skins/morphs/vertex deformations, GPU displacement maps, custom
 *   shaders and non-finite/missing bounds as `unknownBounds: true` (always drawn).
 * - Never mutates caller-owned `geometry.boundingSphere`.
 * - Preserves all occurrences and populations for `probe`, `reflection`,
 *   `shadow` and `PanoramaCamera` passes (`pass-requires-all`).
 * - In a `beauty` pass also skips a non-caster that {@link certifyBoxOcclusion}
 *   proves hidden, unless the caller turns `occlusion` off or the scene draws
 *   with an override material or a cartoon outline that reaches past a surface.
 */
export function collectSceneVisibilityOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  pass: IConservativeVisibilityPlan.PassKind,
  unboundedByMaterial?: ReadonlySet<THREE.Object3D>,
  occlusion: boolean = true,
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
  // Every drawn ordinary mesh may hide another; only bounded stock ones hide.
  const meshes: THREE.Mesh[] = [];
  const bounded: THREE.Mesh[] = [];
  const scratchBox: THREE.Box3 = new THREE.Box3();
  const scratchSphere: THREE.Sphere = new THREE.Sphere();
  let ordinaryIndex: number = 0;

  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    // Skip population batches (handled by collectPopulationVisibilityOverrides).
    if (
      object.userData.automovieSlots !== undefined &&
      object.userData.automoviePrototype !== undefined
    )
      return;
    // Skip hidden/managed image proxy quads.
    if (object.name.endsWith(":image-proxy")) return;
    meshes.push(object);

    const id: string =
      typeof object.userData.automovieInstancePath === "string"
        ? object.userData.automovieInstancePath
        : object.name || `ordinary-mesh:${ordinaryIndex++}`;

    // Never hide or override frustumCulled on meshes with children (hiding a
    // parent Mesh skips all descendants in WebGLRenderer.projectObject),
    // non-population InstancedMesh, BatchedMesh, or explicit frustumCulled=false.
    if (
      object.children.length > 0 ||
      object instanceof THREE.InstancedMesh ||
      isBatchedMesh(object) ||
      object.frustumCulled === false
    ) {
      candidates.push({
        id,
        object,
        bounds: null,
        unknownBounds: true,
        castShadow: object.castShadow,
      });
      return;
    }

    const opaqueOcclusion = object.userData.automovieOpaqueOcclusion as
      | IConservativeVisibilityPlan.ICandidate["opaqueOcclusion"]
      | undefined;
    const deformationPadding: number | undefined =
      typeof object.userData.automovieDeformationPadding === "number"
        ? object.userData.automovieDeformationPadding
        : undefined;

    let hasUnsupportedShaderOrDisplacement: boolean;
    if (unboundedByMaterial !== undefined) {
      hasUnsupportedShaderOrDisplacement = unboundedByMaterial.has(object);
    } else {
      const materials: readonly THREE.Material[] = Array.isArray(object.material)
        ? object.material
        : [object.material];
      hasUnsupportedShaderOrDisplacement = materials.some(
        (material: THREE.Material): boolean =>
          hasMaterialDisplacement(material) ||
          !matchesStockDisplayShader(object, material, "ray"),
      );
    }
    if (hasUnsupportedShaderOrDisplacement) {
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
    const deforming: boolean =
      object instanceof THREE.SkinnedMesh ||
      (object.morphTargetInfluences !== undefined &&
        object.morphTargetInfluences.length > 0) ||
      Object.keys(geometry.morphAttributes).length > 0 ||
      readVertexDeformations(object).length > 0;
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

    // Read local bounds without mutating caller-owned geometry.boundingSphere.
    let localSphere: THREE.Sphere | null = geometry.boundingSphere;
    if (localSphere === null) {
      const posAttr = geometry.getAttribute("position");
      if (!(posAttr instanceof THREE.BufferAttribute) || posAttr.count === 0) {
        candidates.push({
          id,
          object,
          bounds: null,
          unknownBounds: true,
          castShadow: object.castShadow,
        });
        return;
      }
      scratchBox.setFromBufferAttribute(posAttr);
      if (scratchBox.isEmpty()) {
        candidates.push({
          id,
          object,
          bounds: null,
          unknownBounds: true,
          castShadow: object.castShadow,
        });
        return;
      }
      scratchBox.getBoundingSphere(scratchSphere);
      localSphere = scratchSphere;
    }

    updateWorldPlacement(object);
    const stretch: number = conservativeStretch(object.matrixWorld);
    // Guard against overflow when scaling local sphere radius by Frobenius matrix stretch.
    if (stretch === Infinity) {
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

    bounded.push(object);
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

  const hidden: ReadonlySet<THREE.Object3D> =
    occlusion &&
    pass === "beauty" &&
    !(camera instanceof PanoramaCamera) &&
    !(
      scene instanceof THREE.Scene &&
      (scene.overrideMaterial !== null || SCENE_CARTOONS.has(scene))
    )
      ? certifyBoxOcclusion(camera, meshes, bounded)
      : new Set();
  const plan: IConservativeVisibilityPlan = planConservativeVisibility(
    camera,
    pass,
    candidates.map(
      (
        candidate: IConservativeVisibilityPlan.ICandidate,
      ): IConservativeVisibilityPlan.ICandidate =>
        candidate.object !== undefined && hidden.has(candidate.object)
          ? {
              ...candidate,
              opaqueOcclusion: {
                completeCoverage: true,
                conservativeDepth: true,
              },
            }
          : candidate,
    ),
  );
  const overrides: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
    readonly frustumCulled?: boolean;
  }[] = [...populationOverrides];

  for (const decision of plan.decisions) {
    if (decision.object === undefined) continue;
    // Double guard: never hide a node with descendants or override frustumCulled=false.
    if (!decision.beauty && !decision.shadow) {
      if (decision.object.children.length === 0) {
        overrides.push({ object: decision.object, visible: false });
      }
    } else if (!decision.beauty && decision.shadow) {
      if (decision.object.frustumCulled !== false) {
        overrides.push({
          object: decision.object,
          visible: true,
          frustumCulled: true,
        });
      }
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
