import * as THREE from "three";

import type { viewAngles } from "./viewAngles";

/**
 * How near and how far a camera that turns about a subject may stand, the depth
 * it draws and the floor grid it stands on, each a share of the subject's size.
 * A ring and a ship are framed, approached and measured alike.
 */
export namespace ViewReach {
  /** Share of the radius that fills half the picture from the nearest distance. */
  const CLOSEST: number = 0.01;

  /** Radii that fill half the picture from the farthest distance. */
  const FARTHEST: number = 10;

  /** Radii drawn before and behind the subject's middle: the subject, and the floor a cell past it. */
  const DEPTH: number = 3;

  /** Nearest drawn depth as a share of the distance, which keeps the depth buffer fine. */
  const NEAREST: number = 0.01;

  /**
   * The distance from which the whole subject just fits the picture, whichever
   * way it is turned.
   *
   * @param camera The camera, for its lens and the picture's shape.
   * @param radius The subject's radius, metres.
   * @returns The distance from the subject's middle, metres.
   */
  export function whole(camera: THREE.PerspectiveCamera, radius: number): number {
    const upright: number = THREE.MathUtils.degToRad(camera.fov / 2);
    const across: number = Math.atan(Math.tan(upright) * camera.aspect);
    return radius / Math.sin(Math.min(upright, across));
  }

  /**
   * Stand a camera at a distance from a point and turn it to that point.
   *
   * @param camera The camera.
   * @param target The point, world metres.
   * @param angles Where the camera stands about the point.
   * @param away Its distance from the point, metres.
   */
  export function stand(
    camera: THREE.PerspectiveCamera,
    target: THREE.Vector3,
    angles: viewAngles.IAngles,
    away: number,
  ): void {
    camera.position
      .setFromSphericalCoords(
        away,
        THREE.MathUtils.degToRad(90 - angles.elevation),
        THREE.MathUtils.degToRad(angles.azimuth),
      )
      .add(target);
    // At the pole the default +Y up vector is parallel to the view; use a stable in-plane up
    // vector there and restore the ordinary up vector when leaving the pole.
    camera.up.set(0, Math.abs(angles.elevation) >= 89.999999 ? 0 : 1,
      Math.abs(angles.elevation) >= 89.999999 ? -1 : 0);
    camera.lookAt(target);
  }

  /**
   * The distance nearest to a wanted one from which a subject may be seen.
   *
   * @param camera The camera, for its lens.
   * @param radius The subject's radius, metres.
   * @param wanted The wanted distance from the subject's middle, metres.
   * @returns The allowed distance.
   */
  export function distance(
    camera: THREE.PerspectiveCamera,
    radius: number,
    wanted: number,
  ): number {
    const whole: number = radius / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.min(whole * FARTHEST, Math.max(whole * CLOSEST, wanted));
  }

  /**
   * Fit a camera's near and far planes to a subject at a distance.
   *
   * @param camera The camera, whose projection is updated.
   * @param radius The subject's radius, metres.
   * @param away The camera's distance from the subject's middle, metres.
   */
  export function fitDepth(
    camera: THREE.PerspectiveCamera,
    radius: number,
    away: number,
  ): void {
    camera.near = Math.max(away * NEAREST, away - DEPTH * radius);
    camera.far = away + DEPTH * radius;
    camera.updateProjectionMatrix();
  }

  /**
   * Side of one cell of the floor grid: the largest power of ten, in metres,
   * that is no longer than the subject's radius.
   *
   * @param radius The subject's radius, metres.
   * @returns The side, metres.
   */
  export function cell(radius: number): number {
    // A logarithm can round up to the next integer just before a boundary.
    if (!(radius > 0) || !Number.isFinite(radius)) return radius < 0 ? NaN : radius;
    const exponent = Math.round(Math.log10(radius));
    const nearest = Number("1e" + exponent);
    const cell = nearest <= radius ? nearest : Number("1e" + (exponent - 1));
    return cell || Number.MIN_VALUE;
  }

  /**
   * The lines of a floor grid under a box: every multiple of the cell's side,
   * out to one cell past the box.
   *
   * @param box The box, world metres.
   * @param side One cell's side, metres.
   * @returns The ends of the lines, as triples of world metres.
   */
  export function floor(box: THREE.Box3, side: number): number[] {
    const reach: THREE.Box3 = box.clone().expandByScalar(side);
    const lines: number[] = [];
    // Counting the multiples keeps a small cell's last line in place.
    for (let k: number = Math.ceil(reach.min.x / side); k * side <= reach.max.x; ++k)
      lines.push(k * side, 0, reach.min.z, k * side, 0, reach.max.z);
    for (let k: number = Math.ceil(reach.min.z / side); k * side <= reach.max.z; ++k)
      lines.push(reach.min.x, 0, k * side, reach.max.x, 0, k * side);
    return lines;
  }
}
