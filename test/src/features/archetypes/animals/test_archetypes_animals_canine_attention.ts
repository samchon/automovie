import {
  AutoMovieArchetypeCanineAttention,
  AutoMovieArchetypeDog,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedBody,
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeRide,
} from "@automovie/archetypes";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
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
 * 2. Adjacent cues supplied out of order publish their held markers in time order.
 *    The moving target is read only inside its own window and reads the
 *    requested seconds even when the camera seeks backward.
 * 3. At a footfall within the second cue, the head turns and the planted paw keeps
 *    the base ride's world frame. The bare dog has no lead.
 * 4. A horse, overlapping windows and an ease longer than half a window refuse.
 */
export function test_archetypes_animals_canine_attention(): void {
  const dog: ReturnType<typeof AutoMovieArchetypeDog.create> =
    AutoMovieArchetypeDog.create({ mass: 22, cohort: "pet", tempo: 0 }, 43);
  const ride: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = AutoMovieArchetypeQuadruped.ride(dog, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0.8,
    cruise: 0.8,
    endSpeed: 0.8,
    legs: [{ kind: "straight", length: 3, gait: "walk" }],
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
  const requested: number[] = [];
  const earlier: AutoMovieArchetypeCanineAttention.IAttend = {
    from: 0.25,
    to: 1,
    ease: 0.25,
    target: {
      kind: "track",
      at: (seconds: number): IAutoMovieVector3 => {
        requested.push(seconds);
        return { x: -3, y: 0.5, z: seconds };
      },
    },
  };
  const layered: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeDog.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  > = AutoMovieArchetypeCanineAttention.layer(dog, ride, [cue, earlier]);
  function world(
    sample: AutoMovieArchetypeRide.IPose<string, string>,
    id: string,
  ): IAutoMovieTransform {
    const part: IAutoMovieTransform = sample.archetype.parts.find(
      (candidate: { id: string }): boolean => candidate.id === id,
    )!.transform!;
    return AutoMovieArchetypeFrame.compose(sample.placement, part);
  }
  function equal(
    first: IAutoMovieTransform,
    second: IAutoMovieTransform,
  ): boolean {
    return (
      vclose(first.translation, second.translation) &&
      qclose(first.rotation, second.rotation) &&
      vclose(first.scale, second.scale)
    );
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
    !qclose(
      world(turned, "head").rotation,
      world(base, "head").rotation,
      1e-4,
    ) &&
      equal(world(turned, "trunk"), world(base, "trunk")) &&
      vclose(turned.placement.translation, base.placement.translation),
  );
  const mark = ({ label }: AutoMovieArchetypeRide.IRideInstant): boolean =>
    label === "attendOn" || label === "attendOff";
  const marks: readonly AutoMovieArchetypeRide.IRideInstant[] =
    layered.instants.filter(mark);
  TestValidator.predicate(
    "the two held turns are marked in film order",
    marks.length === 4 &&
      marks.every(
        ({ label, seconds }, index: number): boolean =>
          label === (index % 2 === 0 ? "attendOn" : "attendOff") &&
          nclose(seconds, [0.5, 0.75, 1.3, 2.2][index]!),
      ),
  );
  const own: readonly AutoMovieArchetypeRide.IRideInstant[] =
    layered.instants.filter(
      (instant: AutoMovieArchetypeRide.IRideInstant): boolean => !mark(instant),
    );
  TestValidator.equals(
    "attention preserves the ride's own instants",
    own,
    ride.instants,
  );

  const plant: AutoMovieArchetypeRide.IRideInstant | undefined =
    ride.instants.find(
      ({ label, seconds }): boolean =>
        label === "leftForeOn" && seconds > cue.from && seconds < cue.to,
    );
  if (plant === undefined)
    throw new Error("Expected a left fore footfall inside the second cue");
  const paw: AutoMovieArchetypeQuadrupedBody.Bone =
    AutoMovieArchetypeQuadrupedBody.BONES.leftFore[3];
  const plantPose: IAutoMovieTransform = world(ride.at(plant.seconds), paw);
  const firstPlant = layered.at(plant.seconds);
  const shown: IAutoMovieTransform = world(firstPlant, paw);
  TestValidator.predicate(
    "a bare dog's attention introduces no lead contact",
    !firstPlant.archetype.affordances.some(({ id }): boolean => id === "lead"),
  );
  const early: IAutoMovieTransform = world(layered.at(0.625), "head");
  for (const seconds of [cue.to, cue.from, earlier.from]) {
    TestValidator.predicate(
      "the exact inactive boundary uses the base head frame",
      equal(
        world(layered.at(seconds), "head"),
        world(ride.at(seconds), "head"),
      ),
    );
  }
  layered.at(0.5);
  TestValidator.predicate(
    "shuffled time reads keep the head and planted paw frames",
    equal(early, world(layered.at(0.625), "head")) &&
      equal(shown, plantPose) &&
      equal(world(layered.at(plant.seconds), paw), plantPose),
  );
  TestValidator.equals(
    "the moving target reads each active time and no inactive edge",
    requested,
    [0.625, 0.5, 0.625],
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
