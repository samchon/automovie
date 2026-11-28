import { AutoMovieEngineQuaternion } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { MOTION_HUMAN_PEOPLE } from "../internal/people/MOTION_HUMAN_PEOPLE";

/**
 * A body's display prepared once places it exactly as a fresh display does at
 * every pose, so a take can prepare its bodies once per figure.
 *
 * Scenarios:
 *
 * 1. Two body morphs at the T-pose, a turned and moved root with bent limbs, and
 *    its mirrored articulation give the same placements, read out of order.
 * 2. The prepared rest bones equal the fresh display's.
 * 3. Two different bodies prepared under one skeleton id keep their own
 *    placements.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the exact equality the prepared display keeps and the scenarios list the poses, order and bodies it holds for.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares real stock bodies through Human and reads both public display paths.
 * @evidence contracts/development/testing.md#independent-expectations The fresh display is the reference; every coordinate must be the identical double, since the prepared path claims to compute the same operations.
 */
export function test_human_canonical_prepared_display(): void {
  const bodies: IAutoMovieHumanCanonicalBody.IBody[] = (
    ["f-small", "m-large"] as const
  ).map(
    (name): IAutoMovieHumanCanonicalBody.IBody =>
      AutoMovieHumanCanonicalBody.prepare(MOTION_HUMAN_PEOPLE[name].params, {
        mass: MOTION_HUMAN_PEOPLE[name].mass,
        id: "shared",
      }),
  );
  const turned: IAutoMoviePose = {
    skeleton: "shared",
    root: {
      translation: { x: 0.3, y: 0.02, z: -1.2 },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 1, z: 0 },
        0.7,
      ),
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [
      { bone: "leftUpperArm", flexion: 0.6, abduction: 0.3, twist: null },
      { bone: "rightLowerLeg", flexion: 0.9, abduction: null, twist: null },
      { bone: "spine", flexion: null, abduction: null, twist: 0.2 },
    ],
  };
  const mirrored: IAutoMoviePose = {
    ...turned,
    joints: [
      { bone: "rightUpperArm", flexion: 0.6, abduction: 0.3, twist: null },
      { bone: "leftLowerLeg", flexion: 0.9, abduction: null, twist: null },
      { bone: "spine", flexion: null, abduction: null, twist: -0.2 },
    ],
  };
  const rest: IAutoMoviePose = { skeleton: "shared", root: null, joints: [] };
  const poses: readonly IAutoMoviePose[] = [turned, rest, mirrored, turned];

  for (const body of bodies) {
    const prepared: IAutoMovieHumanCanonicalBody.IDisplay =
      AutoMovieHumanCanonicalBody.prepareDisplay(body);
    for (const pose of poses)
      TestValidator.predicate(
        "prepared placements equal a fresh display",
        same(
          prepared.posed(pose),
          AutoMovieHumanCanonicalBody.display(body, pose).posed,
        ),
      );
    TestValidator.predicate(
      "prepared rest bones equal a fresh display",
      JSON.stringify(prepared.bones) ===
        JSON.stringify(AutoMovieHumanCanonicalBody.display(body).bones),
    );
  }

  const [small, large]: IAutoMovieHumanCanonicalBody.IDisplay[] = bodies.map(
    (
      body: IAutoMovieHumanCanonicalBody.IBody,
    ): IAutoMovieHumanCanonicalBody.IDisplay =>
      AutoMovieHumanCanonicalBody.prepareDisplay(body),
  );
  TestValidator.predicate(
    "each body keeps its own placements",
    same(
      small!.posed(turned),
      AutoMovieHumanCanonicalBody.display(bodies[0]!, turned).posed,
    ) && !same(small!.posed(turned), large!.posed(turned)),
  );
}

/* Whether two placement lists hold the same bones and identical numbers. */
function same(
  a: readonly IAutoMovieHumanBonePlacement[],
  b: readonly IAutoMovieHumanBonePlacement[],
): boolean {
  return (
    a.length === b.length &&
    a.every(
      (p: IAutoMovieHumanBonePlacement, i: number): boolean =>
        p.bone === b[i]!.bone &&
        p.position.every((v: number, k: number): boolean =>
          Object.is(v, b[i]!.position[k]),
        ) &&
        p.rotation.every((v: number, k: number): boolean =>
          Object.is(v, b[i]!.rotation[k]),
        ),
    )
  );
}
