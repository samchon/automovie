import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { authoredHumanTrunkPose } from "../../../../../packages/motions/src/posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A head point is carried onto a goal by the spine and the neck alone, under
 * their ranges, on the act's ramps.
 *
 * On a trained m-average performer standing facing +Z, over a reach's phases
 * (approach 0.6 s, hold 0.5 s, release 0.4 s), the forehead held to a world
 * goal from `contact` to `release`:
 *
 * 1. A goal 6 cm ahead of and 3 cm below the standing forehead is reached on
 *    the hold: the forehead, read back by forward kinematics of the written
 *    posture, lies within the `contact.point` default of the goal.
 * 2. The root and both legs are as the posture before it held them: the head
 *    is brought by the trunk's joints only.
 * 3. At `start` the weight is 0 and the posture is the one before it exactly.
 * 4. Writing the window's seconds forward, backward or shuffled gives the
 *    same postures, so a second's pose depends on that second alone.
 * 5. A goal a metre ahead is refused with `reach` on `goal.target` when the
 *    part prepares; a hand effector is refused with `parameter` on
 *    `goal.effector` when the part is built.
 * 6. The part is one primitive on the trunk and the head, reporting the
 *    `contact.point` default.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reach, the untouched legs, the ramp, the sampling order, the refusals and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part through the owner and reads its primitive's postures by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The forehead's place is read back from the body's own surface region on the written posture and compared with the goal under the owner's own default tolerance; the order check compares identical serialisations.
 */
export async function test_motions_authoring_trunk_head(): Promise<void> {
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
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.point",
  }).value;

  // The forehead's world place on a posture, from the body's own region.
  function forehead(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const region = body.surfaces.regions.forehead;
    const bone = poseBones(
      body,
      authoredHumanTrunkPose(body, posture, posture.joints),
      undefined,
      new Set<AutoMovieHumanoidBone>([region.bone]),
    ).get(region.bone)!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, region.point),
    );
  }
  function goal(
    point: IAutoMovieVector3,
    effector: IAutoMovieMotionHumanEffectorGoal["effector"] = {
      type: "head",
      point: "forehead",
    },
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector,
      target: {
        type: "world",
        transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    };
  }
  function build(
    g: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanTrunk.head(context, {
      phases,
      goal: g,
      from: "start",
      at: "contact",
      until: "release",
      to: "end",
    });
  }

  const start: IAutoMovieVector3 = forehead(entry);
  const near: IAutoMovieVector3 = AutoMovieEngineVector3.add(start, {
    x: 0,
    y: -0.03,
    z: 0.06,
  });
  const part: IAutoMovieMotionHumanAuthoring.IPart = build(goal(near));
  const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
  primitive.prepare?.(before);
  const hold: number = (phases.at("contact") + phases.at("release")) / 2;
  const held: IAutoMovieMotionHumanPosture = primitive.write(
    entry,
    hold,
    before,
  );
  TestValidator.predicate(
    "on the hold the forehead lies within the contact point of the goal",
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(forehead(held), near),
    ) <= tolerance,
  );

  const legs: readonly AutoMovieHumanoidBone[] = [
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ];
  TestValidator.predicate(
    "the root and the legs stay as the posture before it held them",
    JSON.stringify(held.root) === JSON.stringify(entry.root) &&
      held.yaw === entry.yaw &&
      held.pitch === entry.pitch &&
      held.roll === entry.roll &&
      JSON.stringify(held.limbs) === JSON.stringify(entry.limbs) &&
      legs.every(
        (bone: AutoMovieHumanoidBone): boolean =>
          JSON.stringify(held.joints[bone]) ===
          JSON.stringify(entry.joints[bone]),
      ),
  );

  TestValidator.equals(
    "at start the posture is the one before it",
    JSON.stringify(primitive.write(entry, phases.at("start"), before)),
    JSON.stringify(entry),
  );

  const seconds: readonly number[] = [0.1, 0.3, 0.6, 0.85, 1.1, 1.3, 1.45];
  const forward: string[] = seconds.map((s: number): string =>
    JSON.stringify(primitive.write(entry, s, before)),
  );
  const backward: string[] = [...seconds]
    .reverse()
    .map((s: number): string =>
      JSON.stringify(primitive.write(entry, s, before)),
    )
    .reverse();
  const order: readonly number[] = [3, 0, 6, 2, 5, 1, 4];
  const shuffled: string[] = new Array<string>(seconds.length);
  for (const i of order)
    shuffled[i] = JSON.stringify(primitive.write(entry, seconds[i]!, before));
  TestValidator.equals("backward sampling matches forward", backward, forward);
  TestValidator.equals("shuffled sampling matches forward", shuffled, forward);

  const far: IAutoMovieMotionHumanPrimitive = build(
    goal(AutoMovieEngineVector3.add(start, { x: 0, y: 0, z: 1 })),
  ).primitives[0]!;
  const reach: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => far.prepare?.(before),
  );
  TestValidator.equals(
    "a goal a metre ahead is refused as out of reach",
    [reach?.kind, reach?.axis],
    ["reach", "goal.target"],
  );
  const hand: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => build(goal(near, { type: "hand", side: "right" })),
  );
  TestValidator.equals(
    "a hand effector is refused",
    [hand?.kind, hand?.axis],
    ["parameter", "goal.effector"],
  );

  TestValidator.predicate(
    "the part is one trunk-and-head primitive reporting contact.point",
    part.primitives.length === 1 &&
      part.modifiers.length === 0 &&
      JSON.stringify(primitive.channels) === JSON.stringify(["trunk", "head"]) &&
      JSON.stringify(
        part.defaults.map(
          (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
        ),
      ) === JSON.stringify(["contact.point"]),
  );
}
