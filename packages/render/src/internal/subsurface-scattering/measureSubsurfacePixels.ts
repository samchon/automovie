import * as THREE from "three";

/**
 * How many pixels a length covers at the nearest place an object may reach.
 *
 * The object may bend, so it is taken to reach two radii of its resting bounds
 * from their centre. One that may reach the eye covers any number of pixels.
 */
export function measureSubsurfacePixels(
  object: THREE.Mesh,
  metres: number,
  camera: THREE.Camera,
  height: number,
): number {
  const projection: number[] = camera.projectionMatrix.elements;
  const pixels: number = 0.5 * projection[5]! * height * metres;
  if (projection[15] === 1) return pixels;
  const own: THREE.Sphere | null | undefined = (
    object as THREE.Mesh & { boundingSphere?: THREE.Sphere | null }
  ).boundingSphere;
  if ((own ?? null) === null && object.geometry.boundingSphere === null)
    object.geometry.computeBoundingSphere();
  const sphere: THREE.Sphere = (own ?? object.geometry.boundingSphere!)
    .clone()
    .applyMatrix4(object.matrixWorld);
  const depth: number =
    -sphere.center.applyMatrix4(camera.matrixWorldInverse).z -
    2 * sphere.radius;
  return depth > 0 ? pixels / depth : Infinity;
}
