import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanTrunkYaw,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { readHumanBone } from "../../../../../packages/motions/src/internal/body-kinematics/readHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { preparedMotion } from "../../internal/prepared/preparedMotion";
import { vclose } from "../../internal/vclose";

/**
 * A trunk turn twists the lumbar and thoracic joints 0.4 to 0.6 within their
 * ranges, gives a joint that fills its range's remainder to the other, sums to
 * the asked yaw, and with righting turns the neck and the head back half each.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * from `start` to `end`, read at `contact` on the plateau, each joint's room
 * read from the rig's own range (`AutoMovieEngineKinematics.getConstraint`):
 *
 * 1. A yaw of 20 degrees to the left twists the lumbar joint by 8 and the
 *    thoracic by 12, and leaves the neck and the head.
 * 2. A yaw of 20 to the right mirrors it: -8 and -12.
 * 3. A yaw of 0.95 of the two joints' summed room toward the left twists them
 *    by the water-filled shares: each takes 0.4 or 0.6 of the yaw unless that
 *    passes its room, then its room and the other the rest; the two sum to the
 *    yaw.
 * 4. With righting, a yaw of 20 turns the neck and the head back by 10 each.
 * 5. A yaw of 1.05 of the summed room is refused on `by.degrees`, with the
 *    summed room as the feasible maximum.
 * 6. A turn over a step retains the base's contact windows and swing path.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the twist shares, redistribution, righting, refusal and support ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Builds turn parts through the public command, reads displayed postures and checks the composed contact windows.
 * @evidence contracts/development/testing.md#independent-expectations The twist shares are capped by the rig's range and the righting is half the turned yaw. The same step without a spinal turn supplies the contact windows and displayed foot path.
 */
export async function test_motions_authoring_trunk_turn(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const contact: number = phases.time("contact");

  function turned(
    by: IAutoMovieMotionHumanTrunk.ITurnAmount,
    righting?: boolean,
  ): IAutoMovieMotionHumanPosture {
    const part = AutoMovieMotionHumanTrunk.turn(context, {
      phases,
      start: "start",
      end: "end",
      by,
      ...(righting === undefined ? {} : { righting }),
    });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    return AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(
      contact,
      [],
      undefined,
      entry,
    );
  }
  function twist(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): number {
    return (posture.joints[bone]?.[2] ?? 0) - (entry.joints[bone]?.[2] ?? 0);
  }
  function room(bone: AutoMovieHumanoidBone): number {
    const range = AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    )?.twist;
    return range === null || range === undefined
      ? Infinity
      : range.max - (entry.joints[bone]?.[2] ?? 0);
  }
  const yaw = (degrees: number): IAutoMovieMotionHumanTrunkYaw => ({
    type: "yaw",
    degrees,
  });

  const left: IAutoMovieMotionHumanPosture = turned(yaw(20));
  TestValidator.predicate(
    "a yaw of 20 twists the lumbar joint by 8 and the thoracic by 12",
    nclose(twist(left, "spine"), 8) &&
      nclose(twist(left, "chest"), 12) &&
      nclose(twist(left, "neck"), 0) &&
      nclose(twist(left, "head"), 0),
  );

  const right: IAutoMovieMotionHumanPosture = turned(yaw(-20));
  TestValidator.predicate(
    "the other side mirrors the twist",
    nclose(twist(right, "spine"), -8) && nclose(twist(right, "chest"), -12),
  );

  const spineRoom: number = room("spine");
  const chestRoom: number = room("chest");
  const total: number = spineRoom + chestRoom;
  const large: number = 0.95 * total;
  // Two joints below their summed room: the one whose share overflows its
  // room takes the room and the other takes the rest, which fits.
  let spineTwist: number = 0.4 * large;
  let chestTwist: number = 0.6 * large;
  if (chestTwist > chestRoom) {
    chestTwist = chestRoom;
    spineTwist = large - chestRoom;
  } else if (spineTwist > spineRoom) {
    spineTwist = spineRoom;
    chestTwist = large - spineRoom;
  }
  const filled: IAutoMovieMotionHumanPosture = turned(yaw(large));
  TestValidator.predicate(
    "a joint that fills its room gives the rest to the other, and the twists sum to the yaw",
    nclose(twist(filled, "spine"), spineTwist) &&
      nclose(twist(filled, "chest"), chestTwist) &&
      nclose(twist(filled, "spine") + twist(filled, "chest"), large),
  );

  // The neck and the head each turn 10 back, which the rig's ranges allow.
  const back = (bone: AutoMovieHumanoidBone): number => {
    const range = AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    )?.twist;
    return range === null || range === undefined
      ? Infinity
      : (entry.joints[bone]?.[2] ?? 0) - range.min;
  };
  TestValidator.predicate(
    "the rig lets the neck and the head turn 10 degrees back",
    back("neck") >= 10 && back("head") >= 10,
  );
  const righted: IAutoMovieMotionHumanPosture = turned(yaw(20), true);
  TestValidator.predicate(
    "righting turns the neck and the head back half each",
    nclose(twist(righted, "neck"), -10) &&
      nclose(twist(righted, "head"), -10) &&
      nclose(twist(righted, "spine") + twist(righted, "chest"), 20),
  );

  TestValidator.predicate(
    "a yaw past the summed room is refused on by.degrees with that room",
    (() => {
      const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () => turned(yaw(1.05 * total)),
      );
      return (
        error?.kind === "parameter" &&
        error.axis === "by.degrees" &&
        error.feasible?.kind === "range" &&
        nclose(error.feasible.maximum ?? NaN, total)
      );
    })(),
  );

  const socket = body.surfaces.sockets.ballLeft;
  const footIndex: number = AutoMovieEngineBoneIndex[socket.bone];
  const foot = body.poseResolution.prepareBones([socket.bone]);
  const surface =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    );
  const entered: IAutoMovieResolvedBone = foot.map(
    context.entry.pose,
  )[footIndex]!;
  const mark: IAutoMovieVector3 = surface(entered);
  const step: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.footwork(
    context,
    {
      phases,
      start: "start",
      end: "end",
      steps: [
        {
          side: "left",
          time: "contact",
          point: "ball",
          target: {
            type: "world",
            transform: {
              position: { ...mark, z: mark.z + 0.12 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
        },
      ],
    },
  );
  const turn: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanTrunk.turn(
    AutoMovieMotionHumanAuthoring.over(context, [step]),
    { phases, start: "start", end: "end", by: yaw(20), righting: true },
  );
  const plain = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: step,
    parts: [],
  });
  const over = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: step,
    parts: [turn],
  });
  TestValidator.predicate(
    "the trunk turn keeps every contact window from the step",
    plain.contacts.length > 0 &&
      over.contacts.length === plain.contacts.length &&
      plain.contacts.every((expected, i) => {
        const actual = over.contacts[i]!;
        return (
          actual.part === expected.part &&
          actual.kind === expected.kind &&
          nclose(actual.start, expected.start, 1e-12) &&
          nclose(actual.end, expected.end, 1e-12)
        );
      }),
  );
  TestValidator.predicate(
    "the turn adds only joint tracks",
    turn.tracks.length > 0 && turn.tracks.every((track) => track.type === "joint"),
  );
  const readPlain = AutoMovieMotionHumanEvaluator.prepareRead(body, plain);
  const readOver = AutoMovieMotionHumanEvaluator.prepareRead(body, over);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function ball(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return surface(foot.map(display(posture))[footIndex]!);
  }
  for (const seconds of [
    contact / 4,
    contact / 2,
    contact,
    phases.time("release"),
  ]) {
    TestValidator.predicate(
      `the stepping foot retains its displayed path at ${seconds} s`,
      vclose(
        ball(readOver(seconds, [], undefined, entry)),
        ball(readPlain(seconds, [], undefined, entry)),
        1e-6,
      ),
    );
  }
}
