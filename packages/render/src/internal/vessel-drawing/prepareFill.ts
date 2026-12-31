import { AutoMovieGeometryVesselContents } from "@automovie/geometry";
import type { IAutoMovieModelOutputFill } from "@automovie/interface";
import * as THREE from "three";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import type { IRedrawnShape } from "./IRedrawnShape";
import { STANDARD_FALL } from "./STANDARD_FALL";
import { creasedNormals } from "./creasedNormals";
import { prepareRedrawnShape } from "./prepareRedrawnShape";
import { upOf } from "./upOf";

/** Empty cut reused whenever the fill share is zero. */
const EMPTY_CUT: AutoMovieGeometryVesselContents.ICut = {
  walls: new Float64Array(0),
  lid: new Float64Array(0),
};

/**
 * Prepare the contents of a vessel: of the closed shape of a part, what lies below the
 * plane under which the driven share fits.
 *
 * The plane lies square to the free fall where the vessel stands in each sample. What is drawn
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
    indices: rest.index?.array ?? Uint32Array.from({ length: count }, (
      _,
      point,
    ): number => point),
  });
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  let cornersBuffer: Float32Array = new Float32Array(0);
  let normalsBuffer: Float32Array = new Float32Array(0);
  let posAttr: THREE.BufferAttribute = new THREE.BufferAttribute(
    cornersBuffer,
    3,
  );
  let normAttr: THREE.BufferAttribute = new THREE.BufferAttribute(
    normalsBuffer,
    3,
  );
  posAttr.setUsage(THREE.DynamicDrawUsage);
  normAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", posAttr);
  geometry.setAttribute("normal", normAttr);
  show(geometry);

  let drawnShare: number | undefined;
  let drawnUp: THREE.Vector3 | null = null;

  return {
    rest: share,
    write: (value, gravity = STANDARD_FALL): void => {
      const full: number = Math.min(1, Math.max(0, value));
      const up: THREE.Vector3 | null = full === 0 ? null : upOf(mesh, gravity);
      // A nearby cut can differ at a vertex. Reusing it would make the picture depend on seek order.
      if (Object.is(drawnShare, full) && (up === null || (
        drawnUp !== null && Object.is(drawnUp.x, up.x) &&
        Object.is(drawnUp.y, up.y) && Object.is(drawnUp.z, up.z)
      ))) return;
      const surface = up === null ? null : room.surface({ up, share: full, repose });
      const { walls, lid }: AutoMovieGeometryVesselContents.ICut =
        surface === null ? EMPTY_CUT : room.cut(surface);
      const total: number = walls.length + lid.length;
      drawnShare = undefined;
      // The buffers keep the largest cut so far, and the draw range shows this one.
      if (cornersBuffer.length < total) {
        // Release the GPU buffers of the smaller attributes before replacing them.
        geometry.dispose();
        cornersBuffer = new Float32Array(total);
        normalsBuffer = new Float32Array(total);
        posAttr = new THREE.BufferAttribute(cornersBuffer, 3);
        normAttr = new THREE.BufferAttribute(normalsBuffer, 3);
        posAttr.setUsage(THREE.DynamicDrawUsage);
        normAttr.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute("position", posAttr);
        geometry.setAttribute("normal", normAttr);
      }
      if (walls.length > 0) {
        cornersBuffer.set(walls, 0);
        normalsBuffer.set(creasedNormals(walls), 0);
      }
      if (lid.length > 0) {
        cornersBuffer.set(lid, walls.length);
        // Every triangle closing the cut lies on the same plane.
        const { x, y, z } = surface!.normal;
        for (let at: number = walls.length; at < total; at += 3) {
          normalsBuffer[at] = x;
          normalsBuffer[at + 1] = y;
          normalsBuffer[at + 2] = z;
        }
      }
      // The arrays may hold more than this cut. Count only its corners, so that bounds,
      // picking and copies meet no earlier cut. The upload still takes the whole array.
      Object.assign(posAttr, { count: total / 3 });
      Object.assign(normAttr, { count: total / 3 });
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
      geometry.setDrawRange(0, total / 3);
      if (total === 0) {
        geometry.boundingBox = new THREE.Box3();
        geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), -1);
      } else {
        geometry.boundingBox = null;
        geometry.computeBoundingSphere();
      }
      drawnShare = full;
      drawnUp = up;
    },
  };
}
