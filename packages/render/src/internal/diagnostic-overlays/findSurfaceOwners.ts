import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import { readDrawnRanges } from "../camera-inspection/readDrawnRanges";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { ITopologyInput } from "../collision-inspection/ITopologyInput";
import { digestSurfaceTopology } from "../collision-inspection/digestSurfaceTopology";
import { matchesTopologyInput } from "../collision-inspection/matchesTopologyInput";
import { readTopologyInput } from "../collision-inspection/readTopologyInput";
import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { matchesStockDisplayShader } from "../displayed-geometry/matchesStockDisplayShader";
import type { IRigidPartRanges } from "../formation-instancing/IRigidPartRanges";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IInstancePickObservation } from "./IInstancePickObservation";
import type { ISurfaceOwner } from "./ISurfaceOwner";
import { visitInstancePickSurfaces } from "./visitInstancePickSurfaces";

/**
 * Find the drawn object at each wanted inspection path, as a pick names it.
 *
 * A path maps to null when two drawn objects share it, and is absent when none
 * has it or the page cannot place its vertices on the CPU. A found skinned mesh
 * has its current pose. World matrices must be current.
 */
export function findSurfaceOwners(
  scene: THREE.Scene,
  camera: THREE.Camera,
  wanted: ReadonlySet<string>,
): Map<string, ISurfaceOwner | null> {
  const owners: Map<string, ISurfaceOwner | null> = new Map();
  const bounds: Map<IRigidPartRanges, THREE.Box3 | null> = new Map();
  const digests: Map<THREE.BufferGeometry, IDigest> = new Map();
  function own(path: string, owner: ISurfaceOwner): void {
    owners.set(path, owners.has(path) ? null : owner);
  }
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      !isMesh(object) ||
      !object.layers.test(camera.layers) ||
      isBatchedMesh(object) ||
      object.geometry.getAttribute("position") === undefined
    )
      return;
    const path: string | undefined = isInstancedMesh(object)
      ? undefined
      : readRenderInspectionPath({ root: scene, object });
    if (path !== undefined && !wanted.has(path)) return;
    const ranges: IDrawnMaterialRange[] = readDrawnRanges(object).filter(
      (range: IDrawnMaterialRange): boolean => range.end - range.start >= 3,
    );
    if (
      ranges.length === 0 ||
      ranges.some(
        ({ material }: IDrawnMaterialRange): boolean =>
          hasMaterialDisplacement(material) ||
          !matchesStockDisplayShader(object, material, "ray"),
      )
    )
      return;
    // An ambiguous path or a point outside the drawn ranges needs no digest.
    // All instances using the same buffers share it for this settled frame.
    const topology = (): string => {
      const geometry: THREE.BufferGeometry = object.geometry;
      const known: IDigest | undefined = digests.get(geometry);
      if (known !== undefined && matchesTopologyInput(known.input, geometry, "buffers"))
        return known.value;
      const input: ITopologyInput | null = readTopologyInput(geometry);
      const value: string = digestSurfaceTopology(geometry);
      digests.set(geometry, { input, value });
      return value;
    };
    if (path !== undefined) {
      if (isAutoMovieSkinnedMesh(object)) {
        object.computeBoundingBox();
        if (!object.decides("picture")) return;
      }
      own(path, { object, ranges, topology, world: object.matrixWorld });
    } else if (isInstancedMesh(object))
      visitInstancePickSurfaces(
        scene,
        object,
        ranges,
        (): boolean => true,
        (
          surface: IInspectionSurface,
          { world }: IInstancePickObservation,
        ): void =>
          own(surface.path, {
            object,
            topology,
            ranges: surface.ranges,
            world: world.clone(),
          }),
        bounds,
        wanted,
      );
  });
  return owners;
}

interface IDigest {
  input: ITopologyInput | null;
  value: string;
}
