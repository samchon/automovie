import {
  AutoMovieArchetypeCanineAttention,
  AutoMovieArchetypeDog,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedBody,
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeRide,
} from "@automovie/archetypes";
import type { IAutoMovieTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * A dog's cued attention turns only its neck and head toward the scripted
 * target and keeps its travel; an authored no response is the base ride.
 *
 * Scenarios:
 *
 * 1. No cue returns the base ride itself.
 * 2. Inside the window the head turns toward a target beside the dog while the
 *    trunk and paws keep the base ride's frames; outside it the sample is the
 *    base ride's own.
 * 3. A horse, overlapping windows and an ease longer than half a window refuse.
 */
export function test_archetypes_animals_canine_attention(): void {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create({ mass: 22, cohort: "pet", tempo: 0 }, 43);
  const ride: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = AutoMovieArchetypeRide.along(dog, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0.8,
    cruise: 0.8,
    endSpeed: 0.8,
    legs: [{ kind: "straight", length: 3 }],
  });
  TestValidator.predicate(
    "no cue is the base ride",
    AutoMovieArchetypeCanineAttention.layer(dog, ride, []) === ride,
  );

  const cue: AutoMovieArchetypeCanineAttention.IAttend = {
    from: 1,
    to: 2.5,
    ease: 0.3,
    target: { kind: "point", point: { x: 3, y: 0.5, z: 1.2 } },
  };
  const layered: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = AutoMovieArchetypeCanineAttention.layer(dog, ride, [cue]);
  function part(
    sample: AutoMovieArchetypeRide.IPose<string, string>,
    id: string,
  ): IAutoMovieTransform {
    return sample.archetype.parts.find(
      (candidate: { id: string }): boolean => candidate.id === id,
    )!.transform!;
  }
  const held: number = 1.75;
  const base: AutoMovieArchetypeRide.ISample<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = ride.at(held);
  const turned: AutoMovieArchetypeRide.ISample<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = layered.at(held);
  TestValidator.predicate(
    "the head turns while the trunk keeps the ride",
    !qclose(part(turned, "head").rotation, part(base, "head").rotation, 1e-4) &&
      qclose(part(turned, "trunk").rotation, part(base, "trunk").rotation) &&
      vclose(turned.placement.translation, base.placement.translation),
  );
  TestValidator.predicate(
    "outside the window the sample is the base ride's",
    layered.at(0.5) !== undefined &&
      qclose(
        part(layered.at(0.5), "head").rotation,
        part(ride.at(0.5), "head").rotation,
      ),
  );
  const marks: number[] = layered.instants
    .filter(
      (instant: { label: string }): boolean =>
        instant.label === "attendOn" || instant.label === "attendOff",
    )
    .map((instant: { seconds: number }): number => instant.seconds);
  TestValidator.predicate(
    "the fully held turn is marked",
    marks.length === 2 && nclose(marks[0]!, 1.3) && nclose(marks[1]!, 2.2),
  );

  for (const [label, run] of [
    [
      "a horse",
      (): unknown =>
        AutoMovieArchetypeCanineAttention.layer(
          AutoMovieArchetypeHorse.create({ tack: "bare" }),
          AutoMovieArchetypeRide.along(
            AutoMovieArchetypeHorse.create({ tack: "bare" }),
            {
              start: { x: 0, z: 0, heading: 0 },
              startSpeed: 1,
              cruise: 1,
              endSpeed: 1,
              legs: [{ kind: "straight", length: 2 }],
            },
          ),
          [cue],
        ),
    ],
    [
      "overlapping windows",
      (): unknown =>
        AutoMovieArchetypeCanineAttention.layer(dog, ride, [
          cue,
          { ...cue, from: 2, to: 3 },
        ]),
    ],
    [
      "an ease longer than half the window",
      (): unknown =>
        AutoMovieArchetypeCanineAttention.layer(dog, ride, [
          { ...cue, ease: 1 },
        ]),
    ],
  ] as const) {
    let refused: boolean = false;
    try {
      run();
    } catch (error: unknown) {
      refused = error instanceof AutoMovieArchetypeRefusal;
    }
    TestValidator.predicate(`${label} refuses`, refused);
  }
}
