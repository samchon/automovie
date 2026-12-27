import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IPlanSunShadowProps } from "./IPlanSunShadowProps";
import type { ISunShadowPart } from "./ISunShadowPart";
import { SUN_SHADOW_PARTS } from "./SUN_SHADOW_PARTS";

/**
 * Fit the shadow maps of a sun to what a camera sees.
 *
 * The depth range is that of the receivers before the camera, by their distance. It is split at
 * `m n (f/n)^(i/k) + (1 - m)(n + (f - n) i/k)` into `k` parts, more the larger
 * `f/n` is. Each map is a square around the sphere of its piece of the view, or
 * around all receivers where they are smaller, so turning the camera changes
 * neither its size nor its direction. The size is rounded up to an eighth of an
 * octave and the middle to whole texels, so a still edge keeps its texels while
 * the camera moves. Along the light a map runs from the highest caster over it
 * down to the lowest receiver.
 *
 * @reference F. Zhang et al., "Parallel-Split Shadow Maps for Large-scale Virtual Environments", VRCIA 2006
 * @reference [three.js](https://github.com/mrdoob/three.js): cascaded sun-shadow frustum matrix updates
 */
export function planSunShadow(props: IPlanSunShadowProps): ISunShadowPart[] {
  const { nearCorners, farCorners, casters, receivers, resolution } = props;
  function viewDepth(point: THREE.Vector3): number {
    return point.clone().sub(props.eye).dot(props.forward);
  }
  const cameraNear: number = viewDepth(nearCorners[0]!);
  const cameraFar: number = viewDepth(farCorners[0]!);
  let near: number = cameraNear;
  let far: number = cameraFar;
  // Distances from the eye bound the depths and stay while the camera turns.
  const seen: THREE.Sphere[] = (receivers ?? []).filter((
    { center, radius }: THREE.Sphere,
  ): boolean =>
    viewDepth(center) + radius > cameraNear && viewDepth(center) - radius < cameraFar);
  if (receivers !== null && seen.length > 0) {
    let least: number = Infinity;
    let most: number = -Infinity;
    for (const { center, radius } of seen) {
      const distance: number = center.distanceTo(props.eye);
      least = Math.min(least, distance - radius);
      most = Math.max(most, distance + radius);
    }
    near = Math.min(far, Math.max(near, least));
    far = Math.min(far, most);
  }

  const everywhere: THREE.Box3 = new THREE.Box3();
  for (const { center, radius } of receivers ?? []) {
    everywhere.expandByPoint(center.clone().addScalar(radius));
    everywhere.expandByPoint(center.clone().addScalar(-radius));
  }
  const known: boolean = receivers !== null && receivers.length > 0;
  const middle: THREE.Vector3 = everywhere.getCenter(new THREE.Vector3());
  const extent: THREE.Vector3 = everywhere.getSize(new THREE.Vector3());

  // An orthographic camera may begin at or behind its own plane.
  const ratio: number = near > 0 ? far / near : 1;
  const count: number = Math.min(
    SUN_SHADOW_PARTS,
    Math.max(
      1,
      Math.ceil(
        AutoMovieGeometryMath.log(ratio) / AutoMovieGeometryMath.log(PART_RATIO),
      ),
    ),
  );
  function split(index: number): number {
    const amount: number = index / count;
    const even: number = near + (far - near) * amount;
    return near > 0
      ? LOGARITHMIC * near * AutoMovieGeometryMath.pow(ratio, amount) + (1 - LOGARITHMIC) * even
      : even;
  }
  const parts: ISunShadowPart[] = [];
  for (let index: number = 0; index < count; ++index) {
    const last: boolean = index === count - 1;
    // The air before the nearest receiver belongs to the first part.
    const start: number = index === 0 ? cameraNear : parts[index - 1]!.fade;
    const end: number = last ? far : split(index + 1);
    const corners: THREE.Vector3[] = [start, end].flatMap(
      (depth: number): THREE.Vector3[] =>
        nearCorners.map((corner: THREE.Vector3, side: number): THREE.Vector3 =>
          corner.clone().lerp(
            farCorners[side]!,
            (depth - cameraNear) / (cameraFar - cameraNear),
          ),
        ),
    );
    let centre: THREE.Vector3 = corners
      .reduce((sum: THREE.Vector3, corner: THREE.Vector3): THREE.Vector3 => sum.add(corner), new THREE.Vector3())
      .divideScalar(corners.length);
    let half: number = corners.reduce(
      (most: number, corner: THREE.Vector3): number =>
        Math.max(most, corner.distanceTo(centre)),
      0,
    );
    if (known && 0.5 * Math.max(extent.x, extent.y) < half) {
      centre = middle.clone();
      half = 0.5 * Math.max(extent.x, extent.y);
    }
    half =
      AutoMovieGeometryMath.pow(2, Math.ceil((AutoMovieGeometryMath.log(Math.max(half, 1e-6)) / Math.LN2) * 8) / 8);
    // Rounding the middle moves it by up to half a texel.
    half /= 1 - 1 / resolution;
    const texel: number = (2 * half) / resolution;
    centre.x = Math.round(centre.x / texel) * texel;
    centre.y = Math.round(centre.y / texel) * texel;

    const heights: number[] = corners.map(({ z }: THREE.Vector3): number => z);
    const floor: number = Math.max(
      Math.min(...heights),
      known ? everywhere.min.z : -Infinity,
    );
    const over: number[] = casters === null
      ? [Math.max(...heights) + cameraFar]
      : casters
          .filter(({ center, radius }: THREE.Sphere): boolean =>
            Math.abs(center.x - centre.x) <= half + radius &&
            Math.abs(center.y - centre.y) <= half + radius)
          .map(({ center, radius }: THREE.Sphere): number => center.z + radius);
    const top: number = over.reduce(
      (most: number, value: number): number => Math.max(most, value),
      floor,
    );
    centre.z = top + texel;
    parts.push({
      begin: index === 0 ? -1e10 : start,
      fade: last ? 1e9 : end - FADE * (end - Math.max(start, near)),
      end: last ? 1e10 : end,
      centre,
      half,
      depth: top - floor + 2 * texel,
      texel,
    });
  }
  return parts;
}

/** Ratio of farthest to nearest depth that one part covers before one is added. */
const PART_RATIO: number = 4;

/** Weight of the logarithmic split against the even one. */
const LOGARITHMIC: number = 0.9;

/** Share of a part over which the next one takes over. */
const FADE: number = 0.1;
