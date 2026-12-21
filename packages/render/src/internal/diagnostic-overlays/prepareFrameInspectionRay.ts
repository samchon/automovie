import * as THREE from "three";

import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import type { IPreparedFrameInspectionRay } from "./IPreparedFrameInspectionRay";

/**
 * Prepare a reusable world-ray reader for one settled camera so multi-ray
 * callers hoist eye, forward and clip-depth conventions once per frame.
 *
 * The camera's world and projection matrices must remain current while this
 * reader is used.
 */
export function prepareFrameInspectionRay(
  camera: THREE.Camera,
): IPreparedFrameInspectionRay {
  const near: number = camera.reversedDepth
    ? 1
    : camera.coordinateSystem === THREE.WebGLCoordinateSystem
      ? -1
      : 0;
  const far: number = near === 1 ? 0 : 1;
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  const originVec: THREE.Vector3 = new THREE.Vector3();
  const endVec: THREE.Vector3 = new THREE.Vector3();
  const dirVec: THREE.Vector3 = new THREE.Vector3();
  const diffVec: THREE.Vector3 = new THREE.Vector3();
  const scratchOrigin: [number, number, number] = [0, 0, 0];
  const scratchDirection: [number, number, number] = [0, 0, 0];

  function depth(point: THREE.Vector3): number {
    return forward.dot(diffVec.subVectors(point, eye));
  }

  const reusable: {
    origin: [number, number, number];
    direction: [number, number, number];
    travel: number;
    depth: (point: THREE.Vector3) => number;
    along: number;
    originDepth: number;
  } = {
    origin: scratchOrigin,
    direction: scratchDirection,
    travel: 0,
    depth,
    along: 0,
    originDepth: 0,
  };

  function compute(x: number, y: number): number {
    originVec.set(x, y, near).unproject(camera);
    endVec.set(x, y, far).unproject(camera);
    dirVec.subVectors(endVec, originVec);
    const travel: number = dirVec.length();
    if (travel === 0) return 0;
    dirVec.divideScalar(travel);
    return travel;
  }

  return {
    ray(x: number, y: number): IInspectionFrameRay | null {
      const travel: number = compute(x, y);
      if (travel === 0) return null;
      return {
        origin: [originVec.x, originVec.y, originVec.z],
        direction: [dirVec.x, dirVec.y, dirVec.z],
        travel,
        depth,
        along: forward.dot(dirVec),
        originDepth: depth(originVec),
      };
    },
    scratch(x: number, y: number): IInspectionFrameRay | null {
      const travel: number = compute(x, y);
      if (travel === 0) return null;
      scratchOrigin[0] = originVec.x;
      scratchOrigin[1] = originVec.y;
      scratchOrigin[2] = originVec.z;
      scratchDirection[0] = dirVec.x;
      scratchDirection[1] = dirVec.y;
      scratchDirection[2] = dirVec.z;
      reusable.travel = travel;
      reusable.along = forward.dot(dirVec);
      reusable.originDepth = depth(originVec);
      return reusable;
    },
    depth,
  };
}
