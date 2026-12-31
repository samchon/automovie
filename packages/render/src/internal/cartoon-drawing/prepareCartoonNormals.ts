import * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { startSurfaceDrawing } from "../draw-faults/startSurfaceDrawing";
import { CARTOON_NORMAL } from "./CARTOON_NORMAL";
import type { ICartoonUnit } from "./ICartoonUnit";
import type { ISmoothCartoonNormalsPiece } from "./ISmoothCartoonNormalsPiece";
import { smoothCartoonNormals } from "./smoothCartoonNormals";

/**
 * Give a unit's geometries their averaged normals, once for each rest shape, and
 * say whether every piece has them.
 *
 * They lie in the rest pose beside the mesh's own normals, so skinning turns
 * them with the surface. A geometry whose normals are written as it plays, such
 * as moving cloth, keeps its own, because averaging every frame would cost more
 * than drawing it. An edit of the rest shape counts itself on the geometry, so
 * its normals are averaged again although they are written. When the RKL1 stage
 * cap narrows the requested smoothing radius on a fine mesh, each affected mesh
 * receives a `cartoon-smoothing-truncated` warning naming the requested and
 * achieved radii.
 */
export function prepareCartoonNormals(
  { form, pieces }: ICartoonUnit,
  report?: ReturnType<typeof startSurfaceDrawing>,
): boolean {
  const radius: number = form.form === "surface" ? (form.smoothing ?? 0) : 0;
  if (radius === 0) {
    if (report === undefined) {
      for (const mesh of pieces)
        clearDrawFaults(mesh, TRUNCATED_CODE);
    }
    return false;
  }
  const geometries: THREE.BufferGeometry[] = [
    ...new Set(pieces.map(({ geometry }: THREE.Mesh) => geometry)),
  ];
  if (geometries.every((geometry) => isSmoothed(geometry, radius))) {
    reportTruncations(pieces, report);
    return true;
  }
  if (!geometries.every(isStill)) return false;
  let truncation: ISmoothingTruncation | null = null;
  const smoothed: Float32Array[] = smoothCartoonNormals(
    geometries.map(
      (geometry: THREE.BufferGeometry): ISmoothCartoonNormalsPiece => ({
        positions: readTriples(geometry.getAttribute("position")),
        normals: readTriples(geometry.getAttribute("normal")),
        indices: geometry.index?.array ?? null,
      }),
    ),
    radius,
    (summary): void => {
      truncation = summary;
    },
  );
  geometries.forEach((geometry: THREE.BufferGeometry, index: number): void => {
    // An edit removes an attribute that is shared with the template, so one that
    // is still here belongs to this geometry alone.
    const own: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
      geometry.getAttribute(CARTOON_NORMAL);
    if (own === undefined)
      geometry.setAttribute(
        CARTOON_NORMAL,
        new THREE.BufferAttribute(smoothed[index]!, 3),
      );
    else {
      own.array.set(smoothed[index]!);
      own.needsUpdate = true;
    }
    geometry.userData.automovieCartoonRevision = readRestRevision(geometry);
    geometry.userData.automovieCartoonSmoothingRadius = radius;
    geometry.userData.automovieCartoonSmoothingTruncated = truncation;
  });
  reportTruncations(pieces, report);
  return true;
}

const TRUNCATED_CODE: string = "cartoon-smoothing-truncated";

interface ISmoothingTruncation {
  readonly requested: number;
  readonly achieved: number;
  readonly clampedVertices: number;
  readonly totalVertices: number;
}

function reportTruncations(
  pieces: readonly THREE.Mesh[],
  report?: ReturnType<typeof startSurfaceDrawing>,
): void {
  for (const mesh of pieces) {
    const truncated: ISmoothingTruncation | null | undefined =
      mesh.geometry.userData.automovieCartoonSmoothingTruncated;
    if (truncated === null || truncated === undefined) {
      if (report === undefined) clearDrawFaults(mesh, TRUNCATED_CODE);
      continue;
    }
    const fault = {
      code: TRUNCATED_CODE,
      category: "warning" as const,
      message: `Cartoon normal smoothing on "${mesh.name}" was capped from ${truncated.requested.toPrecision(3)} m to ${truncated.achieved.toPrecision(3)} m across ${truncated.clampedVertices} of ${truncated.totalVertices} welded vertices.`,
    };
    if (report !== undefined) report(mesh, fault);
    else setDrawFault(mesh, fault);
  }
}

function isSmoothed(geometry: THREE.BufferGeometry, radius: number): boolean {
  return (
    geometry.hasAttribute(CARTOON_NORMAL) &&
    geometry.userData.automovieCartoonRevision === readRestRevision(geometry) &&
    geometry.userData.automovieCartoonSmoothingRadius === radius
  );
}

/** How often the rest shape of a geometry was edited since it was built. */
function readRestRevision(geometry: THREE.BufferGeometry): number {
  return geometry.userData.automovieRestRevision ?? 0;
}

function isStill(geometry: THREE.BufferGeometry): boolean {
  if (readRestRevision(geometry) > 0) return true;
  const normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
    geometry.getAttribute("normal");
  return (
    normal !== undefined &&
    (!(normal instanceof THREE.BufferAttribute) ||
      normal.usage === THREE.StaticDrawUsage)
  );
}

/** Read an attribute in metres or unit lengths, whatever it is packed in. */
function readTriples(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): Float32Array {
  const out: Float32Array = new Float32Array(3 * attribute.count);
  for (let i: number = 0; i < attribute.count; ++i) {
    out[3 * i] = attribute.getX(i);
    out[3 * i + 1] = attribute.getY(i);
    out[3 * i + 2] = attribute.getZ(i);
  }
  return out;
}
