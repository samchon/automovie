import type {
  IAutoMovieStagedSample,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

import { THROWN } from "./THROWN";

/**
 * Prepare a player from the motion the host compiled, and read seconds that no
 * module lists: one, an earlier one and the first again.
 *
 * @returns The interval, then the number of places read, those within the
 *   staging's own tolerance of free flight, and those that a repeat gives to the
 *   last bit.
 */
export async function readMotionStaging(
  url: string,
): Promise<readonly number[]> {
  const entry: { default: IAutoMovieStagingCompilation } = await import(url);
  const { motion } = entry.default;
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
  const place = (second: number): readonly number[] => {
    const sample: IAutoMovieStagedSample = prepared.value.read({ second });
    const ball = sample.bodies[0];
    if (ball?.type !== "present")
      throw new Error("The ball is absent at " + second);
    return [...ball.frames.subarray(0, 3)];
  };
  const seconds: readonly number[] = [1.2345, 0.1234, 1.2345];
  const places: readonly (readonly number[])[] = seconds.map(place);
  const near: number = places.filter((read, index): boolean => {
    const t: number = seconds[index]!;
    return Math.hypot(...(["x", "y", "z"] as const).map((axis, at): number =>
      read[at]! - (THROWN.place[axis] + THROWN.velocity[axis] * t + THROWN.gravity[axis] * t ** 2 / 2),
    )) <= THROWN.distance;
  }).length;
  const again: number = seconds.filter((second, index): boolean =>
    place(second).every((value, at): boolean =>
      Object.is(value, places[index]![at]),
    ),
  ).length;
  return [
    motion.interval.start,
    motion.interval.end,
    places.length,
    near,
    again,
  ];
}
