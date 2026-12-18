import type { IAutoMovieMeshRayQueryOptions } from "@automovie/interface";
import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { InspectionSurfacesResult } from "../collision-inspection/InspectionSurfacesResult";
import { inspectionRayOptions } from "../collision-inspection/inspectionRayOptions";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import type { IRigidPartRanges } from "../formation-instancing/IRigidPartRanges";
import type { ITrackRay } from "./ITrackRay";
import { visitInstancePickSurfaces } from "./visitInstancePickSurfaces";

/**
 * Tell which rays an opaque drawn surface blocks before their point, by the
 * rays' indices.
 *
 * `hidden` holds the blocked ones. `doubtful` holds the others that meet a
 * cutout card, whose holes only the GPU samples, or a mesh the page cannot read
 * on the CPU. All rays share one snapshot. Only when that snapshot skipped a
 * mesh is each open ray asked alone, because the list names no ray.
 */
export function hideTrackRays(
  scene: THREE.Scene,
  camera: THREE.Camera,
  rays: readonly ITrackRay[],
): IHiddenTrackRays {
  const hidden: Set<number> = new Set();
  const doubtful: Set<number> = new Set();
  if (rays.length === 0) return { hidden, doubtful };
  const low: number[] = [];
  const high: number[] = [];
  function admit(box: THREE.Box3): boolean {
    box.min.toArray(low);
    box.max.toArray(high);
    return rays.some((ray: ITrackRay): boolean => ray.meets(low, high));
  }
  function collect(surface: IInspectionSurface): void {
    const drawn: IAutoMovieMeshRayQueryOptions = inspectionRayOptions(
      surface.materials,
      surface.mirrored,
    );
    const cutout: boolean = surface.materials.some(isCutout);
    const solid: IAutoMovieMeshRayQueryOptions = !cutout
      ? drawn
      : {
          acceptTriangle: (triangle: number, frontFacing: boolean): boolean =>
            !isCutout(surface.materials[triangle]!) &&
            drawn.acceptTriangle!(triangle, frontFacing),
        };
    for (const { index, ray, travel } of rays) {
      if (hidden.has(index)) continue;
      if (
        surface.caster.blocked(ray.origin, ray.direction, travel, 0, solid)
      )
        hidden.add(index);
      else if (
        cutout &&
        surface.caster.blocked(ray.origin, ray.direction, travel, 0, drawn)
      )
        doubtful.add(index);
    }
  }
  const bounds: Map<IRigidPartRanges, THREE.Box3 | null> = new Map();
  const snapshot: InspectionSurfacesResult = snapshotInspectionSurfaces({
    scene,
    camera,
    admit,
    opaqueOnly: true,
    query: {
      type: "pick",
      consume: (
        mesh: THREE.InstancedMesh,
        ranges: readonly IDrawnMaterialRange[],
      ): ReturnType<typeof visitInstancePickSurfaces> =>
        visitInstancePickSurfaces(scene, mesh, ranges, admit, collect, bounds),
    },
  });
  // An unbounded budget never refuses.
  if (snapshot.success) {
    for (const surface of snapshot.value.surfaces) collect(surface);
    if (snapshot.value.skipped.length !== 0)
      for (const ray of rays) {
        if (hidden.has(ray.index)) continue;
        if (
          rays.length === 1 ||
          hideTrackRays(scene, camera, [ray]).doubtful.has(ray.index)
        )
          doubtful.add(ray.index);
      }
  }
  for (const index of hidden) doubtful.delete(index);
  return { hidden, doubtful };
}

/** The indices of blocked rays, and of those that may be. */
interface IHiddenTrackRays {
  readonly hidden: ReadonlySet<number>;
  readonly doubtful: ReadonlySet<number>;
}

function isCutout(material: THREE.Material): boolean {
  return material.alphaTest > 0 || material.alphaHash;
}
