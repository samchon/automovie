import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
} from "@automovie/interface";
import * as THREE from "three";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { InspectionSurfacesResult } from "../collision-inspection/InspectionSurfacesResult";
import { drawsOpaque } from "../collision-inspection/drawsOpaque";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import type { IRigidPartRanges } from "../formation-instancing/IRigidPartRanges";
import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import type { IInstancePickObservation } from "./IInstancePickObservation";
import type { IPickInspectionOrdered } from "./IPickInspectionOrdered";
import type { IPickInspectionProps } from "./IPickInspectionProps";
import { describePickHit } from "./describePickHit";
import { frameInspectionRay } from "./frameInspectionRay";
import { pickSurfaceHits } from "./pickSurfaceHits";
import { readSurfacePoint } from "./readSurfacePoint";
import { visitInstancePickSurfaces } from "./visitInstancePickSurfaces";

/**
 * Report every drawn surface under one point of a camera's frame, nearest
 * first.
 *
 * The ray through the point runs from the near plane to the far plane. Each
 * visible mesh on the camera's layers whose posed world box the ray meets is
 * snapshotted by `snapshotInspectionSurfaces`, transparent triangles included,
 * and its drawn sides are collected in one traversal. A ray across an
 * edge meets both triangles at one travel; two hits of one mesh within 32 ulps
 * of travel count once, keeping the first. Hits are ordered by view depth,
 * then path, then triangle, so every host reports one sequence.
 *
 * Each hit carries what the built-in describers and then the subject's tell of
 * it. A describer that fails is named beside the hits.
 */
export function pickInspection(
  props: IPickInspectionProps,
  observe?: (
    surface: IInspectionSurface,
    instance?: IInstancePickObservation,
  ) => void,
): IAutoMovieInspectionPick {
  const { scene, camera, point, describers = [] }: IPickInspectionProps = props;
  const ray: IInspectionFrameRay | null = frameInspectionRay(
    camera,
    2 * point.u - 1,
    1 - 2 * point.v,
  );
  if (ray === null) return { point: { ...point }, hits: [], skipped: [] };

  const line: THREE.Ray = new THREE.Ray(
    new THREE.Vector3(...ray.origin),
    new THREE.Vector3(...ray.direction),
  );
  const entry: (
    low: readonly number[],
    high: readonly number[],
  ) => number | null =
    AutoMovieGeometryMeshRayQueryOperations.prepareBoxRay(
      ray.origin,
      ray.direction,
      ray.travel,
    ).entry;
  const low: number[] = [];
  const high: number[] = [];
  const admit: (box: THREE.Box3) => boolean = (box: THREE.Box3): boolean =>
    entry(box.min.toArray(low), box.max.toArray(high)) !== null;
  const hits: IPickInspectionOrdered[] = [];
  const failures: IAutoMovieInspectionPick.IFailure[] = [];
  const at: THREE.Vector3 = new THREE.Vector3();
  const collect: (
    surface: IInspectionSurface,
    instance?: IInstancePickObservation,
  ) => void = (
    surface: IInspectionSurface,
    instance?: IInstancePickObservation,
  ): void => {
    const before: number = hits.length;
    for (const hit of pickSurfaceHits(surface, ray)) {
      line.at(hit.distance, at);
      const { triangle, barycentric }: typeof hit = hit;
      const material: THREE.Material = surface.materials[triangle]!;
      const spot: Pick<IAutoMovieInspectionPickHit, "path" | "point" | "surface"> = {
        path: surface.path,
        point: { x: at.x, y: at.y, z: at.z },
        surface: readSurfacePoint(surface, hit),
      };
      const first: number = 3 * triangle;
      hits.push({
        triangle,
        hit: {
          ...spot,
          opaque: drawsOpaque(material),
          depth: ray.depth(at),
          attributes: describePickHit(
            {
              ...spot,
              object: surface.object,
              node: surface.node,
              ...(instance === undefined ? {} : { instance: instance.member }),
              material,
              vertices: [
                surface.vertices[first]!,
                surface.vertices[first + 1]!,
                surface.vertices[first + 2]!,
              ],
              corners: surface.positions.slice(3 * first, 3 * first + 9),
              barycentric,
            },
            describers,
            failures,
          ),
        },
      });
    }
    if (hits.length !== before) observe?.(surface, instance);
  };
  const bounds: Map<IRigidPartRanges, THREE.Box3 | null> = new Map();
  const snapshot: InspectionSurfacesResult = snapshotInspectionSurfaces({
    scene,
    camera,
    admit,
    opaqueOnly: false,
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
  if (!snapshot.success) return { point: { ...point }, hits: [], skipped: [] };
  for (const surface of snapshot.value.surfaces) collect(surface);
  hits.sort(
    (a: IPickInspectionOrdered, b: IPickInspectionOrdered): number =>
      a.hit.depth - b.hit.depth ||
      AutoMovieGeometryText.compareCodeUnits(a.hit.path, b.hit.path) ||
      a.triangle - b.triangle,
  );
  return {
    point: { ...point },
    hits: hits.map(
      (entry: IPickInspectionOrdered): IAutoMovieInspectionPickHit => entry.hit,
    ),
    skipped: snapshot.value.skipped,
    ...(failures.length === 0 ? {} : { failures }),
  };
}
