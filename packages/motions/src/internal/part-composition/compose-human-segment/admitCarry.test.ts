import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitCarry } from "./admitCarry";

let bones: IAutoMovieResolvedBones;
/** The right hand's place in the right forearm's frame, metres. */
let held: IAutoMovieVector3;
before(async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  bones = context.body.poseResolution.resolveMap(context.entry.pose);
  const forearm: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.rightLowerArm]!;
  const hand: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.rightHand]!;
  held = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(forearm.worldRotation),
    AutoMovieEngineVector3.subtract(hand.worldPosition, forearm.worldPosition),
  );
});

test("admits a hand within a millimetre of its carried place on the frame bone", () => {
  admitCarry("right", { frame: "rightLowerArm", position: held }, bones);
  admitCarry(
    "right",
    { frame: "rightLowerArm", position: AutoMovieEngineVector3.add(held, { x: 0.0005, y: 0, z: 0 }) },
    bones,
  );
});

test("refuses a hand farther off on carry, reporting the miss in millimetres", () => {
  assert.throws(
    () =>
      admitCarry(
        "right",
        { frame: "rightLowerArm", position: AutoMovieEngineVector3.add(held, { x: 0, y: 0.002, z: 0 }) },
        bones,
      ),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "reach");
      assert.equal(error.axis, "carry");
      const miss: unknown = error.value;
      assert.ok(typeof miss === "number" && Math.abs(miss - 2) < 1e-6, `${miss}`);
      assert.deepEqual(error.feasible, { kind: "range", minimum: 0, maximum: 1, unit: "mm" });
      return true;
    },
  );
  // The other hand is far from this hand's carried place.
  assert.throws(
    () => admitCarry("left", { frame: "rightLowerArm", position: held }, bones),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "carry",
  );
});
