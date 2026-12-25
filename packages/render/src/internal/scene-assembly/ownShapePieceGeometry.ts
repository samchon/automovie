import type * as THREE from "three";

import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";

/**
 * The geometry of a drawn piece that its instance may write: a copy of the
 * template's, made at the first write and released with the instance.
 *
 * @param owned The instance's geometries, which a made copy joins.
 */
export function ownShapePieceGeometry(
  piece: IPreparedShapePiece,
  owned: THREE.BufferGeometry[],
): THREE.BufferGeometry {
  if (piece.mesh.geometry !== piece.geometry) return piece.mesh.geometry;
  const geometry: THREE.BufferGeometry = createContactGeometry(
    piece.geometry,
    false,
  );
  piece.mesh.geometry = geometry;
  owned.push(geometry);
  return geometry;
}
