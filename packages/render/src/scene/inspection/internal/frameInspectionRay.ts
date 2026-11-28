import * as THREE from "three";

/*
 * The world ray a camera draws through one point of its frame, from the near
 * plane to the far plane.
 *
 * `x` and `y` are normalized device coordinates, -1 to 1 from the left and the
 * bottom. The near and far points are unprojected at the clip depths of the
 * camera's coordinate system and depth direction, so the ray covers exactly the
 * depths the frame draws, for perspective and orthographic cameras alike.
 * `depth` gives a point's distance along the camera's view axis, the quantity
 * the clip planes and the depth pass measure.
 *
 * The camera's world and projection matrices must be current. Returns null for
 * a singular projection, whose near and far points coincide.
 */
export function frameInspectionRay(
  camera: THREE.Camera,
  x: number,
  y: number,
): frameInspectionRay.IRay | null {
  const near: number = camera.reversedDepth
    ? 1
    : camera.coordinateSystem === THREE.WebGLCoordinateSystem
      ? -1
      : 0;
  const far: number = near === 1 ? 0 : 1;
  const origin: THREE.Vector3 = new THREE.Vector3(x, y, near).unproject(camera);
  const end: THREE.Vector3 = new THREE.Vector3(x, y, far).unproject(camera);
  const direction: THREE.Vector3 = new THREE.Vector3().subVectors(end, origin);
  const travel: number = direction.length();
  if (travel === 0) return null;
  direction.divideScalar(travel);
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  return {
    origin: [origin.x, origin.y, origin.z],
    direction: [direction.x, direction.y, direction.z],
    travel,
    depth: (point: THREE.Vector3): number =>
      forward.dot(new THREE.Vector3().subVectors(point, eye)),
    along: forward.dot(direction),
    originDepth: forward.dot(new THREE.Vector3().subVectors(origin, eye)),
  };
}

/*
 * Types of the frame ray.
 */
export namespace frameInspectionRay {
  /*
   * One frame point's ray between the clip planes.
   */
  export interface IRay {
    /*
     * World point on the near plane, metres.
     */
    origin: [number, number, number];

    /*
     * Unit world direction toward the far plane.
     */
    direction: [number, number, number];

    /*
     * Metres from the near point to the far point.
     */
    travel: number;

    /*
     * A world point's depth along the camera's view axis, metres.
     */
    depth: (point: THREE.Vector3) => number;

    /*
     * Depth gained per metre of travel: the cosine between the ray and the
     * view axis, positive.
     */
    along: number;

    /*
     * Depth of the near point, metres.
     */
    originDepth: number;
  }
}
