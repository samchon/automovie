import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

/**
 * How many texels the longer side of a text's picture needs in a view: one to
 * two for each pixel it covers, in powers of two.
 *
 * The answer depends on the view alone, so a frame looks the same whichever
 * frame was drawn before it.
 *
 * @param corners The box of the text in the frame of `world`, in order around it.
 * @param viewport Width and height of the drawn picture, pixels.
 * @param limit The longest texture edge the device holds.
 */
export function readTextRasterEdge(
  corners: readonly THREE.Vector3[],
  world: THREE.Matrix4,
  camera: Pick<THREE.Camera, "matrixWorldInverse" | "projectionMatrix">,
  viewport: { readonly width: number; readonly height: number },
  limit: number,
): number {
  // Four times the picture's longer side: a text nearer than that is seen by a
  // part of a letter, whose edge may be soft.
  const most: number = Math.min(
    AutoMovieGeometryMath.pow(2, 31 - Math.clz32(limit)),
    AutoMovieGeometryMath.pow(
      2,
      32 - Math.clz32(4 * Math.max(viewport.width, viewport.height) - 1),
    ),
  );
  const clip: THREE.Matrix4 = new THREE.Matrix4()
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(world);
  const points: THREE.Vector4[] = corners.map(
    ({ x, y, z }: THREE.Vector3): THREE.Vector4 =>
      new THREE.Vector4(x, y, z, 1).applyMatrix4(clip),
  );
  if (points.some(({ w }: THREE.Vector4): boolean => w <= 0)) return most;
  const longest: number = Math.max(...points.map((
    point: THREE.Vector4,
    index: number,
  ): number => {
    const next: THREE.Vector4 = points[(index + 1) % points.length]!;
    return AutoMovieGeometryMath.hypot(
      ((next.x / next.w - point.x / point.w) * viewport.width) / 2,
      ((next.y / next.w - point.y / point.w) * viewport.height) / 2,
    );
  }));
  return Math.min(
    most,
    Math.max(
      LEAST_EDGE,
      AutoMovieGeometryMath.pow(
        2,
        32 - Math.clz32(Math.ceil(Math.min(longest, most)) - 1),
      ),
    ),
  );
}

/** A text smaller than this on the screen is not legible in any picture. */
const LEAST_EDGE: number = 64;
