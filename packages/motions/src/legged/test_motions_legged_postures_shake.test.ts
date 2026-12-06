import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../test/src/features/internal/qclose";

/**
 * A bounded roll on a supported dog's free head link.
 *
 * Scenarios:
 *
 * 1. One quarter of a 1 Hz roll gives the full sinusoid multiplied by the
 *    squared sine envelope, half the authored 20-degree amplitude.
 * 2. Both ends of the window return to the authored pose.
 */
export function test_motions_legged_postures_shake(): void {
  const dog = AutoMovieArchetypeDog.create({ cohort: "pet", mass: 22 }, 43);
  const entity = AutoMovieArchetypeQuadrupedEntity.of(dog);
  const result = AutoMovieMotionLegged.pose({
    entity,
    table: AutoMovieArchetypeQuadruped.species(dog).table,
    body: {
      withers: dog.dimensions.withersHeight!,
      hip: dog.dimensions.withersHeight!,
      mass: dog.properties.mass,
    },
    keys: [
      { time: 0, posture: "stand" },
      { time: 2, posture: "stand" },
    ],
    shakes: [
      { links: ["head"], start: 0.25, end: 1.25, rate: 1, amplitude: 20 },
    ],
  });
  if (!result.success) throw new Error(`Shake refused: ${result.reason}`);
  const halfTurn: number = (10 * Math.PI) / 360;
  const expected: IAutoMovieQuaternion = {
    x: 0,
    y: Math.sin(halfTurn),
    z: 0,
    w: Math.cos(halfTurn),
  };
  const pose = result.value.pose;
  TestValidator.predicate(
    "the head rolls by 10 degrees at the first quarter cycle",
    qclose(pose(0.5).links.head!, expected),
  );
  const rest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  TestValidator.predicate(
    "the head rests at each window boundary",
    [0.25, 1.25].every((time: number): boolean =>
      qclose(pose(time).links.head ?? rest, rest),
    ),
  );
}
