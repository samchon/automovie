import * as THREE from "three";

import { CARTOON_NORMAL } from "./CARTOON_NORMAL";
import type { ICartoonUnit } from "./ICartoonUnit";
import type { ISmoothCartoonNormalsPiece } from "./ISmoothCartoonNormalsPiece";
import { smoothCartoonNormals } from "./smoothCartoonNormals";

/**
 * Give a unit's geometries their averaged normals, once, and say whether every
 * piece has them.
 *
 * They lie in the rest pose beside the mesh's own normals, so skinning turns
 * them with the surface. A geometry whose normals are written as it plays, such
 * as moving cloth, keeps its own, because averaging every frame would cost more
 * than drawing it.
 */
export function prepareCartoonNormals({ form, pieces }: ICartoonUnit): boolean {
  const radius: number = form.form === "surface" ? (form.smoothing ?? 0) : 0;
  if (radius === 0) return false;
  const geometries: THREE.BufferGeometry[] = [
    ...new Set(pieces.map(({ geometry }: THREE.Mesh) => geometry)),
  ];
  if (geometries.every(isSmoothed)) return true;
  if (!geometries.every(isStill)) return false;
  const smoothed: Float32Array[] = smoothCartoonNormals(
    geometries.map(
      (geometry: THREE.BufferGeometry): ISmoothCartoonNormalsPiece => ({
        positions: readTriples(geometry.getAttribute("position")),
        normals: readTriples(geometry.getAttribute("normal")),
        indices: geometry.index?.array ?? null,
      }),
    ),
    radius,
  );
  geometries.forEach((geometry: THREE.BufferGeometry, index: number): void => {
    geometry.setAttribute(
      CARTOON_NORMAL,
      new THREE.BufferAttribute(smoothed[index]!, 3),
    );
  });
  return true;
}

function isSmoothed(geometry: THREE.BufferGeometry): boolean {
  return geometry.hasAttribute(CARTOON_NORMAL);
}

function isStill(geometry: THREE.BufferGeometry): boolean {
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
