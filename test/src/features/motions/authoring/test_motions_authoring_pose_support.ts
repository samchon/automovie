import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersLowest } from "../../../../../packages/motions/src/internal/collider-placement/bounds/prepareHumanCollidersLowest";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * The pose owner's lying attitude, its rest on a support and its pivot.
 *
 * On a trained m-average performer, over a reach's phases (keys at `start`
 * and `end`, with an interior `contact` for the held-joint case):
 *
 * 1. `lain` inverts `lying` for headings and turns around the circle, the
 *    turn read in (-180, 180].
 * 2. Keys with a lying attitude roll the body about its long axis: halfway
 *    between turns of 0 and 180 degrees the body lies on its left side, its
 *    attitude exactly `lying` at a turn of 90, which a chart of yaw, pitch and
 *    roll interpolated between the two keys does not reach.
 * 3. With the floor's surface as the support, every written posture's lowest
 *    collider lies at height zero to film precision, whatever root height
 *    the keys state. The endpoints and the side-lying key touch exactly.
 * 4. With the hips as the pivot, the keys' root X and Z are the hips' place:
 *    every written posture stands its hips there.
 * 5. The rested samples read forward and shuffled are identical.
 * 6. A joint held over the last two keys stays exactly at its value between
 *    them and never passes it on the way in, while the root, still moving,
 *    passes the middle key at a non-zero rate.
 * 7. Keys refuse a lying attitude given in one key and not another, on
 *    `keys[1].lying`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the inverse attitude, the roll, the rest and the pivot.
 * @evidence contracts/development/testing.md#behavioral-verification Builds pose parts through the owner and reads their writers' postures, colliders and bones.
 * @evidence contracts/development/testing.md#independent-expectations The rest is the lowest displayed collider at y = 0 and the pivot the keys' stated place, both measured on the posed bones.
 */
export async function test_motions_authoring_pose_support(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.8, hold: 0.2, release: 0.4 },
  );
  function reader(part: IAutoMovieMotionHumanPreparedPart) {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number) => read(time, [], undefined, entry);
  }
  const start: number = phases.time("start");
  const contact: number = phases.time("contact");
  const end: number = phases.time("end");
  const middle: number = (start + end) / 2;

  // The round trip passes the yaw, pitch and roll chart at its singular pitch
  // of -90 degrees on the back and face down (turns 0 and 180), where the
  // chart reads the whole turn as yaw; the heading still comes back exactly.
  let inverse: boolean = true;
  for (const yaw of [-170, -60, 0, 45, 120])
    for (const turn of [-150, -90, 0, 30, 90, 179]) {
      const read = AutoMovieMotionHumanPose.lain(
        AutoMovieMotionHumanPose.lying({ yaw, turn }),
      );
      inverse &&= nclose(read.yaw, yaw, 1e-9) && nclose(read.turn, turn, 1e-9);
    }
  TestValidator.predicate("lain inverts lying", inverse);

  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const lowest = prepareHumanCollidersLowest(body);
  const bones = (posture: IAutoMovieMotionHumanPosture) => body.poseResolution.resolveMap(
    display(posture),
  );
  // The keys' root heights differ and are not the rest; the support decides.
  const lying = (y: number): IAutoMovieMotionHumanPosture => ({
    ...entry,
    root: { x: 0.5, y, z: -0.2 },
    joints: {},
    limbs: {},
  });
  const rolled: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanPose.keys(context, {
      phases,
      keys: [
        { time: "start", lying: { yaw: 30, turn: 0 }, posture: lying(0.4) },
        { time: "end", lying: { yaw: 30, turn: 180 }, posture: lying(-0.3) },
      ],
      support: { type: "surface", under: { x: 0.5, y: 0, z: -0.2 } },
      pivot: "hips",
    });
  const write = reader(rolled);
  const side = AutoMovieMotionHumanPose.lying({ yaw: 30, turn: 90 });
  TestValidator.predicate(
    "lying keys roll the body onto its side halfway",
    nclose(write(middle).yaw, side.yaw, 1e-9) &&
      nclose(write(middle).pitch, side.pitch, 1e-9) &&
      nclose(write(middle).roll, side.roll, 1e-9),
  );
  for (const seconds of [end, start, middle]) {
    const shown: IAutoMovieResolvedBones = bones(write(seconds));
    TestValidator.predicate(
      `the support rests the lowest collider on the floor at ${seconds} s`,
      nclose(lowest(shown), 0, 1e-9),
    );
    const hips: IAutoMovieResolvedBone = shown[AutoMovieEngineBoneIndex.hips]!;
    TestValidator.predicate(
      `the pivot stands the hips on the keys' place at ${seconds} s`,
      nclose(hips.worldPosition.x, 0.5, 1e-9) &&
        nclose(hips.worldPosition.z, -0.2, 1e-9),
    );
  }

  // Determinism: the samples read forward and in a shuffled order are bit
  // identical, since each write is a closed form of its second.
  const seconds: number[] = Array.from(
    { length: 12 },
    (_: unknown, i: number): number => start + ((end - start) * i) / 11,
  );
  for (const t of seconds) {
    const shown: IAutoMovieResolvedBones = bones(write(t));
    const hip: IAutoMovieVector3 = shown[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    TestValidator.predicate(
      `support and pivot stay within film precision at ${t} s`,
      nclose(lowest(shown), 0, AutoMovieEngineFilmTolerance.REFINEMENT) &&
        nclose(hip.x, 0.5, AutoMovieEngineFilmTolerance.REFINEMENT) &&
        nclose(hip.z, -0.2, AutoMovieEngineFilmTolerance.REFINEMENT),
    );
  }
  const forward: string[] = seconds.map((s: number): string =>
    JSON.stringify(write(s)),
  );
  const shuffled: string[] = new Array<string>(seconds.length);
  for (let i: number = 0; i < seconds.length; ++i) {
    const j: number = (i * 5) % seconds.length;
    shuffled[j] = JSON.stringify(write(seconds[j]!));
  }
  TestValidator.equals("samples read in any order agree", shuffled, forward);

  // A joint held over two keys stays exactly there between them, and the
  // move into the held value never passes it, though the root keeps moving
  // through the middle key.
  const held: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanPose.keys(context, {
      phases,
      keys: [
        { time: "start", posture: { ...entry, joints: { spine: [0, 0, 0] } } },
        {
          time: "contact",
          posture: {
            ...entry,
            root: { ...entry.root, z: entry.root.z + 0.4 },
            joints: { spine: [40, 0, 0] },
          },
        },
        {
          time: "end",
          posture: {
            ...entry,
            root: { ...entry.root, z: entry.root.z + 1.2 },
            joints: { spine: [40, 0, 0] },
          },
        },
      ],
    });
  const readHeld = reader(held);
  const spine = (seconds: number): number =>
    readHeld(seconds).joints.spine![0];
  let holds: boolean = true;
  let bounded: boolean = true;
  for (let i: number = 0; i <= 16; ++i) {
    const between: number = i === 16
      ? end * (1 - Number.EPSILON)
      : contact + ((end - contact) * i) / 16;
    holds &&= nclose(spine(between), 40, 1e-9);
    const rising: number = start + ((contact - start) * i) / 16;
    bounded &&= spine(rising) <= 40 + 1e-9 && spine(rising) >= -1e-9;
  }
  const z = (seconds: number): number =>
    readHeld(seconds).root.z;
  TestValidator.predicate(
    "a held joint stays put between its keys and never overshoots into them",
    holds && bounded && (z(contact + 1e-4) - z(contact)) / 1e-4 > 0.1,
  );

  let refused: boolean = false;
  try {
    AutoMovieMotionHumanPose.keys(context, {
      phases,
      keys: [
        { time: "start", lying: { yaw: 0, turn: 0 }, posture: entry },
        { time: "contact", posture: entry },
      ],
    });
  } catch (error) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "keys[1].lying";
  }
  TestValidator.predicate(
    "a lying attitude in one key only is refused",
    refused,
  );
}
