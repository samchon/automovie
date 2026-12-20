import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";
import type { ISoftCordBuffers } from "./ISoftCordBuffers";
import { prepareSoftCordPoint } from "./prepareSoftCordPoint";

const closestPackedSegments = AutoMovieGeometrySegmentGeometryOperations.closestPackedSegments;

/**
 * Prepare the projection of one pair of segments apart, with friction between
 * them; it returns whether they were in contact.
 */
export function prepareSeparateSoftCordSegments(
  reach: number,
  friction: number,
): (moment: ISoftCordBuffers, a: number, b: number) => boolean {
  const shares: Float64Array = new Float64Array(2);
  return (moment: ISoftCordBuffers, a: number, b: number): boolean => {
    const { predicted, position, inverseMass }: typeof moment = moment;
    closestPackedSegments(
      predicted,
      a * 3,
      a * 3 + 3,
      predicted,
      b * 3,
      b * 3 + 3,
      shares,
    );
    const s: number = shares[0]!;
    const t: number = shares[1]!;
    const pointA: (
      buffer: Float64Array<ArrayBufferLike>,
      axis: number,
    ) => number = prepareSoftCordPoint(a, s);
    const pointB: (
      buffer: Float64Array<ArrayBufferLike>,
      axis: number,
    ) => number = prepareSoftCordPoint(b, t);
    const dx: number = pointA(predicted, 0) - pointB(predicted, 0);
    const dy: number = pointA(predicted, 1) - pointB(predicted, 1);
    const dz: number = pointA(predicted, 2) - pointB(predicted, 2);
    const length: number = Math.hypot(dx, dy, dz);
    if (length >= reach || length === 0) return false;
    const n: number[] = [dx / length, dy / length, dz / length];

    // The four particles with their gradient weights along n.
    const ids: readonly number[] = [a, a + 1, b, b + 1];
    const weights: readonly number[] = [1 - s, s, -(1 - t), -t];
    const denominator: number = ids.reduce(
      (sum: number, id: number, i: number): number =>
        sum + inverseMass[id] * weights[i]! * weights[i]!,
      0,
    );
    if (denominator === 0) return true;
    const depth: number = reach - length;
    const normal: number = depth / denominator;
    for (const [i, id] of ids.entries())
      for (let axis: number = 0; axis < 3; ++axis)
        predicted[id * 3 + axis] +=
          inverseMass[id] * weights[i]! * normal * n[axis]!;

    // Coulomb friction on the closest points' relative tangential travel.
    const travel: number[] = [0, 1, 2].map(
      (axis: number): number =>
        pointA(predicted, axis) -
        pointA(position, axis) -
        (pointB(predicted, axis) - pointB(position, axis)),
    );
    const along: number =
      travel[0]! * n[0]! + travel[1]! * n[1]! + travel[2]! * n[2]!;
    const tangent: number[] = travel.map(
      (v: number, axis: number): number => v - along * n[axis]!,
    );
    const slide: number = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
    if (slide === 0) return true;
    const keep: number =
      slide < friction * depth ? 1 : Math.min((friction * depth) / slide, 1);
    for (const [i, id] of ids.entries())
      for (let axis: number = 0; axis < 3; ++axis)
        predicted[id * 3 + axis] -=
          (inverseMass[id] * weights[i]! * keep * tangent[axis]!) / denominator;
    return true;
  };
}
