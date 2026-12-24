import { AutoMovieGeometryVesselContents } from "@automovie/geometry";
import type { IAutoMovieModelOutputFill } from "@automovie/interface";
import type * as THREE from "three";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import type { IRedrawnShape } from "./IRedrawnShape";
import { creasedNormals } from "./creasedNormals";
import { prepareRedrawnShape } from "./prepareRedrawnShape";
import { upOf } from "./upOf";

/** Change of the share or of the way up below which the contents are not drawn anew. */
const STILL: number = 1e-6;

/**
 * Prepare the contents of a vessel: of the closed shape of a part, what lies below the
 * plane under which the driven share fits.
 *
 * The plane is level in the world where the vessel stands in each sample. What is drawn
 * has no texture coordinates.
 */
export function prepareFill(
  { share, repose }: IAutoMovieModelOutputFill,
  mesh: THREE.Mesh,
  own?: (resource: IOwnedResource) => void,
): IDrivenNumber {
  const { rest, draw }: IRedrawnShape = prepareRedrawnShape(mesh, own);
  const { position }: THREE.NormalBufferAttributes = rest.attributes;
  const count: number = position?.count ?? 0;
  const positions: Float64Array = new Float64Array(3 * count);
  for (let point: number = 0; point < count; ++point)
    for (const axis of [0, 1, 2])
      positions[3 * point + axis] = position!.getComponent(point, axis);
  const room: AutoMovieGeometryVesselContents.IPrepared = AutoMovieGeometryVesselContents.prepare({
    positions,
    indices: rest.index?.array ?? Uint32Array.from({ length: count }, (_, point): number => point),
  });
  let drawn: { readonly share: number; readonly up: THREE.Vector3 } | null = null;
  return {
    rest: share,
    write: (value): void => {
      const full: number = Math.min(1, Math.max(0, value));
      const up: THREE.Vector3 = upOf(mesh);
      if (drawn && Math.abs(drawn.share - full) < STILL && drawn.up.distanceTo(up) < STILL)
        return;
      drawn = { share: full, up };
      const { walls, lid }: AutoMovieGeometryVesselContents.ICut = full === 0
        ? { walls: new Float64Array(), lid: new Float64Array() }
        : room.cut(room.surface({ up, share: full, repose }));
      const corners: Float32Array = new Float32Array(walls.length + lid.length);
      corners.set(walls);
      corners.set(lid, walls.length);
      const normals: Float32Array = new Float32Array(corners.length);
      normals.set(creasedNormals(walls));
      normals.set(creasedNormals(lid), walls.length);
      draw(corners, normals);
    },
  };
}
