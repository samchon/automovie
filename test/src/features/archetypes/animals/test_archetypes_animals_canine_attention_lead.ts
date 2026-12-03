import {
  AutoMovieArchetypeCanineAttention,
  AutoMovieArchetypeDog,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeQuadruped,
} from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A walking dog's fitted lead carries its grasp through an attention turn. At
 * the cue's exact end, the grasp returns to the ordinary gait.
 *
 * Scenarios:
 *
 * 1. Midway through a held head turn the grasp leaves the ordinary ride's grasp by
 *    more than 0.1 m, stays on the displayed lead rod's midpoint, and keeps its
 *    orientation relative to that rod.
 * 2. At the cue's exact end the lead frame equals the ordinary ride's.
 * 3. Reading the held second again after the release gives the same grasp.
 */
export function test_archetypes_animals_canine_attention_lead(): void {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create(
      {
        mass: 22,
        cohort: "pet",
        tempo: 0,
        collar: {
          width: 0.02,
          thickness: 0.003,
          leadLength: 0.6,
          leadRadius: 0.004,
        },
      },
      43,
    );
  const ride = AutoMovieArchetypeQuadruped.ride(dog, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0.8,
    cruise: 0.8,
    endSpeed: 0.8,
    legs: [{ kind: "straight", length: 3, gait: "walk" }],
  });
  const end: number = 2.5;
  const attention = AutoMovieArchetypeCanineAttention.layer(dog, ride, [
    {
      from: 1,
      to: end,
      ease: 0.3,
      target: { kind: "point", point: { x: 3, y: 0.5, z: 1.2 } },
    },
  ]);
  const held: number = 1.75;
  const original: IAutoMovieTransform = ride.frame("lead", held);
  const turned: IAutoMovieTransform = attention.frame("lead", held);
  const ordinaryRod: IAutoMovieTransform = rod(ride, held);
  const turnedRod: IAutoMovieTransform = rod(attention, held);
  TestValidator.predicate(
    "the grasp follows the moving rod's midpoint and orientation",
    !vclose(turned.translation, original.translation, 0.1) &&
      vclose(turned.translation, turnedRod.translation, 1e-12) &&
      qclose(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(turnedRod.rotation),
          turned.rotation,
        ),
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(ordinaryRod.rotation),
          original.rotation,
        ),
      ),
  );
  TestValidator.equals(
    "the exact release restores the ordinary lead frame",
    attention.frame("lead", end),
    ride.frame("lead", end),
  );
  TestValidator.equals(
    "seeking back reconstructs the same carried grasp",
    attention.frame("lead", held),
    turned,
  );

  function rod(source: typeof ride, seconds: number): IAutoMovieTransform {
    const { archetype, placement } = source.at(seconds);
    const part = archetype.parts.find(({ id }): boolean => id === "lead");
    if (part === undefined || part.transform === null)
      throw new Error("Expected the fitted lead rod");
    return AutoMovieArchetypeFrame.compose(placement, part.transform);
  }
}
