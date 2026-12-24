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
  let bounds: THREE.Sphere | null =
    (object as THREE.Mesh & { boundingSphere?: THREE.Sphere | null })
      .boundingSphere ?? null;
  if (bounds === null) {
    if (object.geometry.boundingSphere === null)
      object.geometry.computeBoundingSphere();
    bounds = object.geometry.boundingSphere;
  }
  const sphere: THREE.Sphere = bounds!
    .clone()
    .applyMatrix4(object.matrixWorld);
  const depth: number =
    -sphere.center.applyMatrix4(camera.matrixWorldInverse).z -
    2 * sphere.radius;
  return depth > 0 ? pixels / depth : Infinity;
}
