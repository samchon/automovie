import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { ICordCurve } from "./ICordCurve";
import type { ICordFrame } from "./ICordFrame";

/**
 * Give each point of a cord a cross section that turns about the cord from one
 * point to the next by nothing but the stated twist. On a closed cord the angle
 * that is left between the last and the first section without a twist is spread
 * evenly over the length.
 *
 * The first normal is a smooth function of the first tangent in every direction
 * but -z, so a moving cord keeps its texture in place.
 *
 * @reference W. Wang, B. Juettler, D. Zheng, Y. Liu, "Computation of Rotation
 *   Minimizing Frames", ACM Transactions on Graphics 27(1), 2008: the double
 *   reflection method.
 * @reference J. R. Frisvad, "Building an Orthonormal Basis from a 3D Unit Vector
 *   Without Normalization", Journal of Graphics Tools 16(3), 2012.
 */
export function frameCord(
  { points, twists, closed }: ICordCurve,
): ICordFrame[] {
  const count: number = points.length / 3;
  const places: THREE.Vector3[] = Array.from(
    { length: count },
    (_: unknown, i: number): THREE.Vector3 =>
      new THREE.Vector3().fromArray(points, i * 3),
  );
  const lengths: number[] = [0];
  for (let i: number = 1; i < count; ++i)
    lengths.push(lengths[i - 1]! + places[i]!.distanceTo(places[i - 1]!));
  const tangents: THREE.Vector3[] = places.map(
    (place: THREE.Vector3, i: number): THREE.Vector3 => {
      const inward: THREE.Vector3 | undefined =
        places[i > 0 ? i - 1 : closed ? count - 2 : -1];
      const outward: THREE.Vector3 | undefined =
        places[i + 1 < count ? i + 1 : closed ? 1 : -1];
      const from: THREE.Vector3 = new THREE.Vector3();
      const to: THREE.Vector3 = new THREE.Vector3();
      if (inward !== undefined) from.subVectors(place, inward).normalize();
      if (outward !== undefined) to.subVectors(outward, place).normalize();
      const tangent: THREE.Vector3 = from.clone().add(to);
      // A cord that turns straight back has no mean direction there.
      return tangent.lengthSq() === 0 ? to : tangent.normalize();
    },
  );
  const first: THREE.Vector3 = tangents[0]!;
  const normals: THREE.Vector3[] = [
    first.z === -1
      ? new THREE.Vector3(0, -1, 0)
      : new THREE.Vector3(
          1 - (first.x * first.x) / (1 + first.z),
          (-first.x * first.y) / (1 + first.z),
          -first.x,
        ),
  ];
  const across: THREE.Vector3 = new THREE.Vector3();
  const along: THREE.Vector3 = new THREE.Vector3();
  function reflect(target: THREE.Vector3, axis: THREE.Vector3): THREE.Vector3 {
    const square: number = axis.lengthSq();
    return square === 0
      ? target
      : target.addScaledVector(axis, (-2 * axis.dot(target)) / square);
  }
  for (let i: number = 1; i < count; ++i) {
    across.subVectors(places[i]!, places[i - 1]!);
    const normal: THREE.Vector3 = reflect(normals[i - 1]!.clone(), across);
    reflect(along.copy(tangents[i - 1]!), across);
    normals.push(reflect(normal, across.subVectors(tangents[i]!, along)));
  }
  const total: number = lengths[count - 1]!;
  const last: THREE.Vector3 = normals[count - 1]!;
  const left: number = closed
    ? AutoMovieGeometryMath.atan2(
        across.crossVectors(last, normals[0]!).dot(first),
        last.dot(normals[0]!),
      )
    : 0;
  return places.map((place: THREE.Vector3, i: number): ICordFrame => {
    const tangent: THREE.Vector3 = tangents[i]!;
    const normal: THREE.Vector3 = normals[i]!;
    // Rounding is taken off the direction of the cord.
    normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    const turn: number = twists[i]! + (left === 0 ? 0 : (left * lengths[i]!) / total);
    if (turn !== 0) normal.applyAxisAngle(tangent, turn);
    return {
      place,
      tangent,
      normal,
      binormal: new THREE.Vector3().crossVectors(tangent, normal),
      length: lengths[i]!,
    };
  });
}
