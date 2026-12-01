import { AutoMovieArchetypeCamera } from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBend } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBend";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanHeldUse } from "../../../../../packages/motions/src/handling/internal/HumanHeldUse";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../../../../packages/motions/src/striking/internal/StrikingRoll";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A held tool's use is presented at a roll whose miss is judged on the roll
 * alone, never on the roll the chooser fitted before it, so whatever attitude
 * the tool enters the use with, the presentation holds its working point.
 *
 * A camera rides the right hand of a stored body as the photograph's pick-up
 * took it (the camera's frame in the hand's, stored), and the photograph's use
 * presents its screen at the nose bridge on the line across the body
 * (`HumanHeldUse.key`). The entry hand is turned about that line, with the
 * camera in it, through a full turn in steps of 30 degrees: each turn moves
 * where the roll chooser starts, and so the order it fits the rolls in.
 *
 * Scenarios:
 *
 * 1. At every turned entry the presented key, its arm fitted to its goal, holds
 *    the screen at the nose bridge within the held-tool bound
 *    (`StrikingRoll.MISS`). A roll fitted from the previous roll's arm instead
 *    left it 12.1 mm off at a turn of 240 degrees.
 */
export async function test_motions_handling_grasp_use_roll_order(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
  const camera = AutoMovieArchetypeCamera.create({ id: "camera" });
  const standing: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const hand: IAutoMovieResolvedBone = poseBones(
    body,
    resolveHumanPosture(body, standing),
  ).get("rightHand")!;
  const missed: string[] = [];
  for (let degrees: number = 0; degrees < 360; degrees += 30) {
    // The entry hand turned about the line across the body (+X at heading
    // 0) through the wrist, the camera riding it.
    const posture: IAutoMovieMotionHumanPosture = {
      ...standing,
      limbs: {
        ...standing.limbs,
        rightArm: {
          point: hand.worldPosition,
          rotation: AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.fromAxisAngle(
              { x: 1, y: 0, z: 0 },
              degrees,
            ),
            hand.worldRotation,
          ),
          bend: AutoMovieMotionHumanBend.hang(body, standing, "right"),
          elbow: "strain",
        },
      },
    };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture,
        props: [
          {
            subject: "camera",
            frame: {
              position: hand.worldPosition,
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            points: {},
            shapes: camera.shapes(),
            affordances: camera.affordances,
            body: camera.body,
          },
        ],
        holds: { right: "camera" },
        carried: {
          right: {
            position: { x: -0.075, y: -0.061, z: -0.031 },
            rotation: { x: 0.183, y: -0.683, z: -0.683, w: 0.183 },
          },
        },
      },
    );
    const key: IAutoMovieMotionHumanGrasp.IKey = HumanHeldUse.key(
      context,
      "right",
      "camera",
      "screen",
      { handle: "grip", line: "across" },
      "noseBridge",
    );
    const goal: IAutoMovieHumanLimbGoal = key.goal ?? {
      point: key.wrist.point,
      rotation: key.wrist.rotation,
      bend: key.bend,
      elbow: "strain",
    };
    const miss: number = key.judge!(
      poseBones(
        body,
        resolveHumanPosture(body, {
          ...key.posture,
          limbs: { ...key.posture.limbs, rightArm: goal },
        }),
      ),
    );
    if (!(miss <= StrikingRoll.MISS))
      missed.push(`${degrees} deg: ${(miss * 1000).toFixed(1)} mm`);
  }
  TestValidator.predicate(
    `every turned entry presents the screen at the nose bridge within ${StrikingRoll.MISS * 1000} mm${missed.length === 0 ? "" : `; missed ${missed.join(", ")}`}`,
    missed.length === 0,
  );
}
