import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanGraspUse } from "../../../../../packages/motions/src/handling/internal/HumanGraspUse";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * One prepared use presentation serves every candidate grasp of a pickup: the
 * key it gives a wrist is the key a fresh presentation gives that wrist,
 * whatever candidates came before it.
 *
 * Scenarios:
 *
 * 1. A phone's screen presented square ahead of the body and at the right ear is
 *    keyed for three candidate wrists in shuffled order, one twice, and each
 *    key equals a fresh presentation's: the same goal, wrist and judgement of
 *    the entry's bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the equality the shared preparation keeps and the scenario lists the uses and the order.
 * @evidence contracts/development/testing.md#behavioral-verification Presents a real stock phone for a stored body through the pickup's own presentation owner.
 * @evidence contracts/development/testing.md#independent-expectations A fresh presentation per wrist is the reference; every number must be the identical double.
 */
export async function test_motions_handling_grasp_use_prepared(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
  const phone = AutoMovieArchetypePhone.create({ id: "device" });
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const bones: ReturnType<typeof poseBones> = poseBones(body, entry.entry.pose);
  const shoulder: IAutoMovieVector3 = bones.get("rightUpperArm")!.worldPosition;
  const device: IAutoMovieMotionHumanProp = {
    subject: "device",
    frame: {
      position: {
        x: shoulder.x,
        y: shoulder.y - 0.84 * body.measure.upperArm,
        z: shoulder.z + 0.76 * (body.measure.upperArm + body.measure.forearm),
      },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: phone.shapes(),
    affordances: phone.affordances,
    body: phone.body,
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [device] },
  );
  const hand: IAutoMovieResolvedBone = bones.get("rightHand")!;
  const wrists: IAutoMovieMotionHumanHand.IWrist[] = [
    { point: hand.worldPosition, rotation: hand.worldRotation },
    {
      point: hand.worldPosition,
      rotation: AutoMovieEngineQuaternion.multiply(
        hand.worldRotation,
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 30),
      ),
    },
    {
      point: hand.worldPosition,
      rotation: AutoMovieEngineQuaternion.multiply(
        hand.worldRotation,
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, -45),
      ),
    },
  ];
  const uses: readonly IAutoMovieMotionHumanGraspUse.IUse[] = [
    { tip: "screen", line: "square" },
    { tip: "screen", at: { region: "earRight" }, line: "square" },
  ];
  for (const use of uses) {
    const request: Omit<
      IAutoMovieMotionHumanGraspUse.IPresentedProps,
      "wrist"
    > = { context, prop: "device", handle: "grip", side: "right", use };
    const present: (
      wrist: IAutoMovieMotionHumanHand.IWrist,
    ) => IAutoMovieMotionHumanGrasp.IKey = HumanGraspUse.prepare(request);
    for (const index of [1, 0, 2, 1]) {
      const wrist: IAutoMovieMotionHumanHand.IWrist = wrists[index]!;
      const shared: IAutoMovieMotionHumanGrasp.IKey = present(wrist);
      const fresh: IAutoMovieMotionHumanGrasp.IKey = HumanGraspUse.presented({
        ...request,
        wrist,
      });
      TestValidator.predicate(
        `${use.at === undefined ? "ahead" : "at the ear"}, wrist ${index}`,
        JSON.stringify(shared) === JSON.stringify(fresh) &&
          Object.is(shared.judge?.(bones), fresh.judge?.(bones)),
      );
    }
  }
}
