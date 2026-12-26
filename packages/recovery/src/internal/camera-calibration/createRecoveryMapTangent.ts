import { AutoMovieGeometryMath } from "@automovie/geometry";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/** Create two unit directions across a translation of any nonzero length. */
export function createRecoveryMapTangent(
  translation: readonly [number, number, number],
): [number, number, number][] {
  const length: number = AutoMovieGeometryMath.hypot(
    translation[0],
    translation[1],
    translation[2],
  );
  if (length > 0 && length < Infinity) {
    // Finite nonzero translation.
  } else
    throw new RecoverySolverRefusal("singular", "camera-map: a zero translation has no direction");
  const t: readonly number[] = translation.map(
    (value: number): number => value / length,
  );
  let least: number = 0;
  for (let at: number = 1; at < 3; at++)
    if (Math.abs(t[at]!) < Math.abs(t[least]!)) least = at;
  const a: [number, number, number] = [0, 0, 0];
  for (let at: number = 0; at < 3; at++)
    a[at] = (at === least ? 1 : 0) - t[at]! * t[least]!;
  const norm: number = AutoMovieGeometryMath.hypot(a[0], a[1], a[2]);
  for (let at: number = 0; at < 3; at++) a[at] = a[at]! / norm;
  return [
    a,
    [
      t[1]! * a[2] - t[2]! * a[1],
      t[2]! * a[0] - t[0]! * a[2],
      t[0]! * a[1] - t[1]! * a[0],
    ],
  ];
}
