import type { IAutoMovieMotionInterval, IAutoMovieRig, IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";

/**
 * Write a motion of one body whose root stands at the origin.
 *
 * @param curves Seconds and cubic coefficients of each coordinate, in the order of
 *   the rig. Every curve covers the whole motion.
 * @param exists When the body exists. Absent, all the time.
 */
export function stageOne(
  { links, ...rig }: Pick<IAutoMovieRig, "joints" | "channels"> & { readonly links: readonly string[] },
  curves: readonly { readonly times: readonly number[]; readonly coefficients: readonly number[] }[],
  exists?: IAutoMovieMotionInterval,
): IAutoMovieStagedMotion {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "body", location: { file: "rigs.ts", line: 1, column: 1 }, ...rig,
    links: links.map((id) => ({ id, mass: null, solids: [] })),
  } });
  assert.ok(admitted.success);
  const interval: IAutoMovieMotionInterval = { start: curves[0]!.times[0]!, end: curves[0]!.times.at(-1)! };
  const life: IAutoMovieMotionInterval = exists ?? interval;
  const whole: Float64Array = Float64Array.of(interval.start, interval.end);
  const [place, attitude]: readonly [number, number] = [curves.length, curves.length + 1];
  return {
    type: "staged-motion", staging: "test", digest: "", interval, relations: [], events: [], instants: [],
    curves: [
      ...curves.map(({ times, coefficients }) =>
        ({ kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) }) as const),
      { kind: "place", width: 3, times: whole, coefficients: new Float64Array(12) },
      { kind: "attitude", width: 4, times: whole, coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    ],
    orders: [{ interval, bodies: Int32Array.of(0) }],
    bodies: [{
      id: "body", rig: admitted.value, exists: [life], loose: [],
      coordinates: Int32Array.from(curves.keys()), still: new Float64Array(curves.length),
      placements: [{ type: "free", interval: life, place, attitude }],
    }],
  };
}
