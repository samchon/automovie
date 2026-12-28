import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFormationLodInput } from "@automovie/interface";
import * as THREE from "three";

import { ShiftedCamera } from "../scene-assembly/ShiftedCamera";

const PROJECTION_MATCH_EPSILON: number = 1e-5;

/**
 * Read a camera once, then measure how tall in pixels each population member
 * looks, the reading `selectFormationLod` takes.
 *
 * Computes the effective projection without mutating `camera.projectionMatrix`:
 * native camera properties such as live `zoom`, `filmOffset`, `setViewOffset`
 * delivery crops and `ShiftedCamera` shifts are honored, while manually written
 * custom `makePerspective` or `makeOrthographic` projection matrices remain
 * authoritative and bit-for-bit untouched.
 *
 * @returns A reader of a sphere's world centre and radius, metres. A group that
 *   shares one level gives the centre of all and how far its members spread from it,
 *   and is measured where a member may stand nearest, so none is drawn too coarse.
 */
export function preparePopulationView(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  viewportHeight: number,
): {
  (
    center: THREE.Vector3,
    radius: number,
    spread?: number,
  ): Pick<IAutoMovieFormationLodInput, "projectedPixels">;
  readonly at: (
    center: THREE.Vector3,
    spread?: number,
  ) => (radius: number) => Pick<IAutoMovieFormationLodInput, "projectedPixels">;
  readonly projectionMatrix: THREE.Matrix4;
} {
  const projectionMatrix: THREE.Matrix4 = readEffectiveProjection(camera);
  const { elements }: THREE.Matrix4 = projectionMatrix;
  // The fourth row divides by the depth in a perspective only.
  const perspective: boolean = elements[11] !== 0;
  // Pixels of one metre, at one metre of depth in a perspective.
  const scale: number = (elements[5]! * viewportHeight) / 2;
  const local: THREE.Vector3 = new THREE.Vector3();
  const at = (
    center: THREE.Vector3,
    spread: number = 0,
  ): ((radius: number) => Pick<IAutoMovieFormationLodInput, "projectedPixels">) => {
    const depth: number = perspective
      ? Math.max(
          camera.near,
          -local.copy(center).applyMatrix4(camera.matrixWorldInverse).z - spread,
        )
      : 1;
    return (radius: number): Pick<IAutoMovieFormationLodInput, "projectedPixels"> => ({
      projectedPixels: (2 * radius * scale) / depth,
    });
  };
  return Object.assign(
    (
      center: THREE.Vector3,
      radius: number,
      spread: number = 0,
    ): Pick<IAutoMovieFormationLodInput, "projectedPixels"> =>
      at(center, spread)(radius),
    { at, projectionMatrix },
  );
}

/**
 * Derive an up-to-date projection matrix for `camera` without mutating
 * `camera.projectionMatrix`.
 *
 * Verifies whether `camera.projectionMatrix` was produced by the camera's own
 * native parameters (at its current or prior `zoom`, including `filmOffset`,
 * `setViewOffset` and `ShiftedCamera` shifts):
 * - If native, evaluates the projection at the live `camera.zoom` into a fresh
 *   `THREE.Matrix4` without touching `camera.projectionMatrix`.
 * - If custom (e.g. direct `makePerspective` or `makeOrthographic` overriding
 *   native frustum or offsets at elements 8/9 or 12/13), preserves
 *   `camera.projectionMatrix` bit-for-bit.
 */
function readEffectiveProjection(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
): THREE.Matrix4 {
  const current: number[] = camera.projectionMatrix.elements;
  const unitNative: THREE.Matrix4 = computeNativeProjection(camera, 1);
  const unitY: number = unitNative.elements[5]!;
  // Guard against division by zero or overflow when inferring prior zoom.
  if (unitY === 0 || Math.abs(unitY) === Infinity) return camera.projectionMatrix;

  const inferredZoom: number = current[5]! / unitY;
  // Guard against overflowed zoom ratio before re-evaluating native projection.
  if (inferredZoom <= 0 || inferredZoom === Infinity) return camera.projectionMatrix;

  const expectedAtInferred: THREE.Matrix4 =
    inferredZoom === 1
      ? unitNative
      : computeNativeProjection(camera, inferredZoom);
  if (!matricesMatch(current, expectedAtInferred.elements)) {
    return camera.projectionMatrix;
  }

  return computeNativeProjection(camera, camera.zoom);
}

function matricesMatch(a: readonly number[], b: readonly number[]): boolean {
  for (let i: number = 0; i < 16; ++i) {
    const va: number = a[i]!;
    const vb: number = b[i]!;
    const scale: number = Math.max(1, Math.abs(va), Math.abs(vb));
    if (Math.abs(va - vb) > PROJECTION_MATCH_EPSILON * scale) return false;
  }
  return true;
}

function computeNativeProjection(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  zoom: number,
): THREE.Matrix4 {
  const hasEnabledView: boolean = camera.view !== null && camera.view.enabled;
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  if (camera instanceof THREE.PerspectiveCamera) {
    const near: number = camera.near;
    let top: number =
      (near *
        AutoMovieGeometryMath.tan(THREE.MathUtils.degToRad(0.5 * camera.fov))) /
      zoom;
    let height: number = 2 * top;
    let width: number = camera.aspect * height;
    let left: number = -0.5 * width;
    if (hasEnabledView && camera.view !== null) {
      const fullWidth: number = camera.view.fullWidth;
      const fullHeight: number = camera.view.fullHeight;
      left += (camera.view.offsetX * width) / fullWidth;
      top -= (camera.view.offsetY * height) / fullHeight;
      width *= camera.view.width / fullWidth;
      height *= camera.view.height / fullHeight;
    }
    const skew: number = camera.filmOffset;
    if (skew !== 0) left += (near * skew) / camera.getFilmWidth();
    matrix.makePerspective(
      left,
      left + width,
      top,
      top - height,
      near,
      camera.far,
      camera.coordinateSystem,
      camera.reversedDepth,
    );
    if (camera instanceof ShiftedCamera) {
      const shiftHeight: number =
        (2 *
          AutoMovieGeometryMath.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) /
        zoom;
      const e: number[] = matrix.elements;
      e[8] = e[8]! + camera.shiftX * shiftHeight * e[0]!;
      e[9] = e[9]! + camera.shiftY * shiftHeight * e[5]!;
    }
    return matrix;
  }

  const dx: number = (camera.right - camera.left) / (2 * zoom);
  const dy: number = (camera.top - camera.bottom) / (2 * zoom);
  const cx: number = (camera.right + camera.left) / 2;
  const cy: number = (camera.top + camera.bottom) / 2;
  let left: number = cx - dx;
  let right: number = cx + dx;
  let top: number = cy + dy;
  let bottom: number = cy - dy;
  if (hasEnabledView && camera.view !== null) {
    const scaleW: number =
      (camera.right - camera.left) / camera.view.fullWidth / zoom;
    const scaleH: number =
      (camera.top - camera.bottom) / camera.view.fullHeight / zoom;
    left += scaleW * camera.view.offsetX;
    right = left + scaleW * camera.view.width;
    top -= scaleH * camera.view.offsetY;
    bottom = top - scaleH * camera.view.height;
  }
  matrix.makeOrthographic(
    left,
    right,
    top,
    bottom,
    camera.near,
    camera.far,
    camera.coordinateSystem,
    camera.reversedDepth,
  );
  return matrix;
}
