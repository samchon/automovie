import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanGraspTarget } from "../../../../../packages/motions/src/internal/grasp-target/HumanGraspTarget";
import { prepareCloseHumanGrip } from "../../../../../packages/motions/src/internal/grasp-target/prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "../../../../../packages/motions/src/internal/grasp-target/prepareHumanGraspHand";
import { prepareInitialPropHolds } from "../../../../../packages/motions/src/internal/human-contact-windows/prepareInitialPropHolds";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { prepareOffset as humanHandPrepareOffset } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareOffset";

/**
 * `prepareInitialPropHolds` resolves the props a performer holds from the
 * film's start (`IAutoMovieMotionHumanProp.held`) through the grasp of the
 * gripped affordance.
 *
 * Scenarios, on an m-average performer and a carton with side handles held by
 * its right handle in the right hand:
 *
 * 1. Wherever the carton lies, the grip frame of the hand its grasp lays on
 *    the handle (the grip socket's point with the hand's rotation), composed
 *    with the resolved offset, gives the carton's own frame: the offset is the
 *    carton in the hand, independent of where either is.
 * 2. The closed digits are the closure `prepareCloseHumanGrip` gives at that grasp.
 * 3. Another performer's held prop is not this performer's.
 * 4. Refusals by kind and axis: a held prop also worn (`parameter`,
 *    `props.carton.held`), an affordance the carton does not declare
 *    (`affordance`, `props.carton.held.site`), and two props in one hand
 *    (`parameter`, `props.<second>.held`).
 * 5. Resolving twice gives the same records.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the rigid-offset identity, the closure identity, the holder filter and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves the holds on a stored body and a stock carton, then recomposes the carton through the grasp at an unrelated placement.
 * @evidence contracts/development/testing.md#independent-expectations A rigid hold's offset is the inverse of the grip frame in the prop's frame, so the grip frame at any placement composed with it returns that placement; 1e-9 m and 1e-9 of a unit quaternion absorb the composed rotations' binary64 rounding.
 */
export async function test_motions_perform_initial_holds(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "carton",
      AutoMovieArchetypeBox.create({
        width: 0.43,
        height: 0.33,
        depth: 0.36,
        sideHandles: true,
      }),
      { type: "floor", at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
    ),
    held: { subject: "ann", side: "right", site: "right" },
  };

  // 1. The offset is the carton in the hand.
  const [held] = prepareInitialPropHolds(body, "ann", [carton]);
  TestValidator.predicate(
    "one hold of the carton in the right hand",
    held !== undefined && held.prop === "carton" && held.side === "right",
  );
  const placement: IAutoMovieRigidTransform = {
    position: { x: 0.7, y: 1.1, z: -0.3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0.3,
      y: 1,
      z: -0.2,
    })(65),
  };
  const grasp: ReturnType<typeof HumanGraspTarget> = HumanGraspTarget(
    carton,
    "right",
  );
  const hand: ReturnType<typeof prepareHumanGraspHand> = prepareHumanGraspHand(
    body,
    "right",
  );
  const wrist: IAutoMovieMotionHumanHand.IWrist = hand(grasp.at(placement));
  const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    wrist.point,
    AutoMovieEngineQuaternion.rotateVector(
      wrist.rotation,
      humanHandPrepareOffset(body, "right", "grip")().point,
    ),
  );
  const composed: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      socket,
      AutoMovieEngineQuaternion.rotateVector(
        wrist.rotation,
        held!.offset.position,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      wrist.rotation,
      held!.offset.rotation,
    ),
  };
  TestValidator.predicate(
    "the grip frame with the offset gives the carton's frame",
    vclose(composed.position, placement.position, 1e-9) &&
      qclose(composed.rotation, placement.rotation, 1e-9),
  );

  // 2. The closed digits.
  const local: IAutoMovieMotionHumanGrasp.ITarget = grasp.at({
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  TestValidator.equals(
    "the digits are the grasp's closure",
    held!.fingers,
    prepareCloseHumanGrip(body, "right", local.grip)(hand(local), local.colliders)
      .joints,
  );

  // 3. Another performer's prop.
  TestValidator.equals(
    "another performer holds nothing of it",
    prepareInitialPropHolds(body, "bob", [carton]),
    [],
  );

  // 4. Refusals.
  TestValidator.equals(
    "a held prop also worn refuses",
    refusal(() =>
      prepareInitialPropHolds(body, "ann", [
        {
          ...carton,
          worn: {
            subject: "ann",
            bone: "head",
            offset: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
      ]),
    ),
    ["parameter", "props.carton.held"],
  );
  TestValidator.equals(
    "an undeclared affordance refuses",
    refusal(() =>
      prepareInitialPropHolds(body, "ann", [
        { ...carton, held: { subject: "ann", side: "right", site: "spout" } },
      ]),
    ),
    ["affordance", "props.carton.held.site"],
  );
  TestValidator.equals(
    "two props in one hand refuse",
    refusal(() =>
      prepareInitialPropHolds(body, "ann", [
        carton,
        { ...carton, subject: "crate" },
      ]),
    ),
    ["parameter", "props.crate.held"],
  );

  // 5. Determinism.
  TestValidator.equals(
    "resolving twice gives the same records",
    JSON.stringify(prepareInitialPropHolds(body, "ann", [carton])),
    JSON.stringify([held]),
  );
}

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}
