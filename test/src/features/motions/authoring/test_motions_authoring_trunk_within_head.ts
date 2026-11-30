import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { authoredHumanTrunkPose } from "../../../../../packages/motions/src/posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The act's lean carries a head point onto a goal by the least hinge about
 * the hip joints, the neck unused: a peek past a wall's end.
 *
 * On a trained m-average performer standing facing +Z, each goal held from
 * 0.6 s to 1.0 s with ramps from 0.2 s and to 1.4 s, the hip axis read as the
 * line through both hip joints:
 *
 * 1. A goal on the forehead's own circle about the hip axis, 20 degrees
 *    forward of where it stands, is reached by the least hinge: on the hold
 *    the forehead lies exactly the `contact.point` default from the goal
 *    (its tolerance), and short of the full 20 degrees.
 * 2. The neck and the head joints are as the posture before it held them.
 * 3. A goal that no hinge reaches (0.5 m beyond the forehead's circle) is
 *    refused with `reach` on `leans[0].goal.target`, `value` 0 and a feasible
 *    range open below whose maximum is negative: the goal must come nearer.
 * 4. The same goal moved by that maximum (a tenth of a millimetre further
 *    in) along the line from the forehead at the nearest hinge toward it is
 *    admitted.
 * 5. A foot goal is refused with `parameter` on `leans[0].goal.effector`.
 * 6. A head goal without a tolerance reports `contact.point` and no
 *    `reach.margin`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the least hinge, the untouched neck, the refusal's feasible offset and its check, the effector refusal and the defaults report.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the act's lean through the owner and reads its modifier's postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The goal is placed by rotating the standing forehead about the hip axis, so the needed hinge is known; the feasible offset is checked by moving the goal by it and preparing again.
 */
export async function test_motions_authoring_trunk_within_head(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.point",
  }).value;

  function joint(
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): { position: IAutoMovieVector3; rotation: { x: number; y: number; z: number; w: number } } {
    const read = poseBones(
      body,
      authoredHumanTrunkPose(body, posture, posture.joints),
      undefined,
      new Set<AutoMovieHumanoidBone>([bone]),
    ).get(bone)!;
    return { position: read.worldPosition, rotation: read.worldRotation };
  }
  function forehead(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const region = body.surfaces.regions.forehead;
    const frame = joint(posture, region.bone);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, region.point),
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
  function within(
    g: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanTrunk.within(context, {
      leans: [{ goal: g, from: 0.2, at: 0.6, until: 1.0, to: 1.4 }],
    });
  }

  // The forehead turned forward about the hip axis (right joint to left).
  const left: IAutoMovieVector3 = joint(entry, "leftUpperLeg").position;
  const right: IAutoMovieVector3 = joint(entry, "rightUpperLeg").position;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(left, right, 0.5);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(left, right),
  );
  const start: IAutoMovieVector3 = forehead(entry);
  function turned(degrees: number, out: number = 0): IAutoMovieVector3 {
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(start, centre);
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(arm),
      out,
    );
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.fromAxisAngle(axis, degrees),
        AutoMovieEngineVector3.add(arm, radial),
      ),
    );
  }

  const peek: IAutoMovieVector3 = turned(20);
  const part: IAutoMovieMotionHumanAuthoring.IPart = within(goal(peek));
  const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
  modifier.prepare?.({ before });
  const held: IAutoMovieMotionHumanPosture = modifier.write({
    posture: entry,
    seconds: 0.8,
    before,
  });
  const gap: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(forehead(held), peek),
  );
  TestValidator.predicate(
    "on the hold the forehead lies the contact point from the goal, short of the full turn",
    nclose(gap, tolerance, 1e-6) && held.pitch - entry.pitch < 20,
  );
  TestValidator.predicate(
    "the neck and the head joints are untouched",
    (["neck", "head"] as const).every(
      (bone: AutoMovieHumanoidBone): boolean =>
        JSON.stringify(held.joints[bone]) === JSON.stringify(entry.joints[bone]),
    ),
  );

  const beyond: IAutoMovieVector3 = turned(20, 0.5);
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => within(goal(beyond)).modifiers[0]!.prepare?.({ before }),
  );
  const feasible = refused?.feasible;
  const maximum: number | null =
    feasible?.kind === "range" ? feasible.maximum : null;
  TestValidator.predicate(
    "a goal no hinge reaches is refused with a negative feasible offset",
    refused?.kind === "reach" &&
      refused.axis === "leans[0].goal.target" &&
      refused.value === 0 &&
      feasible?.kind === "range" &&
      feasible.minimum === null &&
      maximum !== null &&
      maximum < 0,
  );
  // Moved by the offset along the line the refusal reports on: from the
  // forehead at the nearest hinge (20 degrees, on its circle) toward the goal.
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(beyond, peek),
  );
  const moved: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    beyond,
    AutoMovieEngineVector3.scale(toward, (maximum ?? 0) - 1e-4),
  );
  TestValidator.equals(
    "the goal moved by the feasible offset is admitted",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      within(goal(moved)).modifiers[0]!.prepare?.({ before }),
    ),
    null,
  );

  const foot: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => within(goal(peek, { type: "foot", side: "right" })),
  );
  TestValidator.equals(
    "a foot goal is refused",
    [foot?.kind, foot?.axis],
    ["parameter", "leans[0].goal.effector"],
  );

  TestValidator.equals(
    "a head goal reports contact.point and no reach.margin",
    part.defaults.map((use: IAutoMovieMotionHumanDefault.IUse): string => use.key),
    ["contact.point"],
  );
}
