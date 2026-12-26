import { AutoMovieGeometryVesselContents } from "@automovie/geometry";
import type { IAutoMovieModelOutputFill } from "@automovie/interface";
import * as THREE from "three";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import type { IRedrawnShape } from "./IRedrawnShape";
import { creasedNormals } from "./creasedNormals";
import { prepareRedrawnShape } from "./prepareRedrawnShape";
import { upOf } from "./upOf";

/** Change of the share or of the way up below which the contents are not drawn anew. */
const STILL: number = 1e-6;

/** Empty cut reused whenever the fill share is zero. */
const EMPTY_CUT: AutoMovieGeometryVesselContents.ICut = {
  walls: new Float64Array(0),
  lid: new Float64Array(0),
};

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
  const { rest, show }: IRedrawnShape = prepareRedrawnShape(mesh, own);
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
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  let cornersBuffer: Float32Array = new Float32Array(0);
  let normalsBuffer: Float32Array = new Float32Array(0);
  let posAttr: THREE.BufferAttribute = new THREE.BufferAttribute(cornersBuffer, 3);
  let normAttr: THREE.BufferAttribute = new THREE.BufferAttribute(normalsBuffer, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  normAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", posAttr);
  geometry.setAttribute("normal", normAttr);
  show(geometry);

  let hasDrawn: boolean = false;
  let drawnShare: number = 0;
  const drawnUp: THREE.Vector3 = new THREE.Vector3();
  let activeFloats: number = -1;

  return {
    rest: share,
    write: (value): void => {
      const full: number = Math.min(1, Math.max(0, value));
      const up: THREE.Vector3 = upOf(mesh);
      if (hasDrawn && Math.abs(drawnShare - full) < STILL && drawnUp.distanceTo(up) < STILL)
        return;
      hasDrawn = true;
      drawnShare = full;
      drawnUp.copy(up);
      const { walls, lid }: AutoMovieGeometryVesselContents.ICut = full === 0
        ? EMPTY_CUT
        : room.cut(room.surface({ up, share: full, repose }));
      const total: number = walls.length + lid.length;
      if (cornersBuffer.length < total) {
        cornersBuffer = new Float32Array(total);
        normalsBuffer = new Float32Array(total);
        activeFloats = -1;
      }
      if (walls.length > 0) {
        cornersBuffer.set(walls, 0);
        normalsBuffer.set(creasedNormals(walls), 0);
      }
      if (lid.length > 0) {
        cornersBuffer.set(lid, walls.length);
        normalsBuffer.set(creasedNormals(lid), walls.length);
      }
      if (total !== activeFloats) {
        // Release GPU VBOs owned by the prior attribute instances before replacing them.
        geometry.dispose();
        activeFloats = total;
        posAttr = new THREE.BufferAttribute(cornersBuffer.subarray(0, total), 3);
        normAttr = new THREE.BufferAttribute(normalsBuffer.subarray(0, total), 3);
        posAttr.setUsage(THREE.DynamicDrawUsage);
        normAttr.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute("position", posAttr);
        geometry.setAttribute("normal", normAttr);
      } else {
        posAttr.needsUpdate = true;
        normAttr.needsUpdate = true;
      }
      geometry.boundingBox = null;
      geometry.computeBoundingSphere();
    },
  };
}
