import { AutoMovieEngineText } from "@automovie/engine";
import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
  IAutoMovieMeshRayHit,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import {
  frameInspectionRay,
  type IInspectionFrameRay,
} from "./frameInspectionRay";
import {
  snapshotInspectionSurfaces,
  type IInspectionSurface,
  type InspectionSurfacesResult,
  isInspectionTriangleDrawn,
  isOpaqueInspectionMaterial,
} from "../collision-inspection/snapshotInspectionSurfaces";

/*
 * Report every drawn surface under one point of a camera's frame, nearest
 * first.
 *
 * The ray through the point runs from the near plane to the far plane. Each
 * visible mesh on the camera's layers whose posed world box the ray meets is
 * snapshotted by `snapshotInspectionSurfaces`, transparent triangles included,
 * and its hits are enumerated by asking the engine's ray caster for the nearest
 * triangle again with every triangle already hit excluded. A triangle its
 * material culls from the ray's side is not drawn there and is passed. A ray across an
 * edge meets both triangles at one travel; two hits of one mesh within 32 ulps
 * of travel count once, keeping the first. Hits are ordered by view depth,
 * then path, then triangle, so every host reports one sequence.
 *
 * A skinned mesh's hit names the bone whose skin weights, blended across the
 * hit triangle by the barycentric coordinates of the hit, are largest, the
 * lower bone index winning a tie.
 */
export function pickInspection(
  props: IPickInspectionProps,
): IAutoMovieInspectionPick {
  const { scene, camera, point }: IPickInspectionProps = props;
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
  const snapshot: InspectionSurfacesResult =
    snapshotInspectionSurfaces({
      scene,
      camera,
      admit: (box: THREE.Box3): boolean => line.intersectsBox(box),
      opaqueOnly: false,
      triangleBudget: Number.MAX_SAFE_INTEGER,
    });
  // An unbounded budget never refuses.
  if (!snapshot.success) return { point: { ...point }, hits: [], skipped: [] };

  const hits: IPickInspectionOrdered[] = [];
  const at: THREE.Vector3 = new THREE.Vector3();
  for (const surface of snapshot.value.surfaces) {
    const excluded: Set<number> = new Set<number>();
    let previous: number | null = null;
    for (;;) {
      const hit: IAutoMovieMeshRayHit | null = surface.caster.nearestHit(
        ray.origin,
        ray.direction,
        ray.travel,
        0,
        { excludedTriangles: excluded },
      );
      if (hit === null) break;
      excluded.add(hit.triangle);
      // A triangle culled from this side is not drawn at the point.
      if (
        !isInspectionTriangleDrawn(surface, hit.triangle, ray.direction)
      )
        continue;
      if (
        previous !== null &&
        hit.distance - previous <=
          32 * Number.EPSILON * Math.max(1, hit.distance)
      )
        continue;
      previous = hit.distance;
      line.at(hit.distance, at);
      const material: THREE.Material = surface.materials[hit.triangle]!;
      hits.push({
        triangle: hit.triangle,
        hit: {
          path: surface.path,
          node: surface.node,
          bone: boneAt(surface, hit.triangle, at),
          material: material.name === "" ? null : material.name,
          materialType: material.type,
          opaque: isOpaqueInspectionMaterial(material),
          depth: ray.depth(at),
          point: { x: at.x, y: at.y, z: at.z },
        },
      });
    }
  }
  hits.sort(
    (a: IPickInspectionOrdered, b: IPickInspectionOrdered): number =>
      a.hit.depth - b.hit.depth ||
      AutoMovieEngineText.compareCodeUnits(a.hit.path, b.hit.path) ||
      a.triangle - b.triangle,
  );
  return {
    point: { ...point },
    hits: hits.map(
      (entry: IPickInspectionOrdered): IAutoMovieInspectionPickHit => entry.hit,
    ),
    skipped: snapshot.value.skipped,
  };
}

/*
 * Types of the pick query.
 */
/*
 * The settled scene, the camera the frame is drawn through and the point.
 */
export interface IPickInspectionProps {
  /*
   * The settled scene, before inspection overlays are installed.
   */
  scene: THREE.Scene;

  /*
   * The camera the frame is drawn through, with current matrices.
   */
  camera: THREE.Camera;

  /*
   * The point, as fractions of the frame from its top-left corner.
   */
  point: IAutoMovieInspectionPickPoint;
}

/*
 * The dominant bone at a hit on a skinned mesh, or null for a mesh without a
 * skin.
 */
function boneAt(
  surface: IInspectionSurface,
  triangle: number,
  point: THREE.Vector3,
): IAutoMovieInspectionPickHit.IBone | null {
  const mesh: THREE.Mesh = surface.object;
  if (!AutoMovieRenderThreeKind.isSkinnedMesh(mesh)) return null;
  const indices: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("skinIndex");
  const weights: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("skinWeight");
  const corners: number[] = barycentric(surface.positions, triangle, point);
  const blend: Map<number, number> = new Map<number, number>();
  for (let k: number = 0; k < 3; ++k) {
    const vertex: number = surface.vertices[triangle * 3 + k]!;
    for (let j: number = 0; j < weights.itemSize; ++j) {
      const weight: number = weights.getComponent(vertex, j) * corners[k]!;
      if (weight === 0) continue;
      const bone: number = indices.getComponent(vertex, j);
      blend.set(bone, (blend.get(bone) ?? 0) + weight);
    }
  }
  let best: number | null = null;
  for (const [bone, weight] of blend)
    if (
      best === null ||
      weight > blend.get(best)! ||
      (weight === blend.get(best)! && bone < best)
    )
      best = bone;
  if (best === null) return null;
  return {
    name: mesh.skeleton.bones[best]?.name ?? String(best),
    weight: blend.get(best)!,
  };
}

/*
 * Barycentric coordinates of a point on a triangle of a snapshot, by the
 * projection onto the triangle's plane. A triangle with no area gives its
 * first corner the whole weight.
 */
function barycentric(
  positions: readonly number[],
  triangle: number,
  point: THREE.Vector3,
): number[] {
  const at: number = triangle * 9;
  const a: THREE.Vector3 = new THREE.Vector3(
    positions[at]!,
    positions[at + 1]!,
    positions[at + 2]!,
  );
  const ab: THREE.Vector3 = new THREE.Vector3(
    positions[at + 3]!,
    positions[at + 4]!,
    positions[at + 5]!,
  ).sub(a);
  const ac: THREE.Vector3 = new THREE.Vector3(
    positions[at + 6]!,
    positions[at + 7]!,
    positions[at + 8]!,
  ).sub(a);
  const ap: THREE.Vector3 = new THREE.Vector3().subVectors(point, a);
  const d00: number = ab.dot(ab);
  const d01: number = ab.dot(ac);
  const d11: number = ac.dot(ac);
  const d20: number = ap.dot(ab);
  const d21: number = ap.dot(ac);
  const denominator: number = d00 * d11 - d01 * d01;
  if (denominator === 0) return [1, 0, 0];
  const v: number = (d11 * d20 - d01 * d21) / denominator;
  const w: number = (d00 * d21 - d01 * d20) / denominator;
  return [1 - v - w, v, w];
}

/*
 * A hit with the triangle that breaks ties.
 */
interface IPickInspectionOrdered {
  /*
   * Triangle ordinal within its surface.
   */
  triangle: number;

  /*
   * The reported hit.
   */
  hit: IAutoMovieInspectionPickHit;
}
