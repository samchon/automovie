import type { IAutoMovieBone, IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanSecondaryChain } from "./requireHumanSecondaryChain";

let body: IAutoMovieMotionHumanBody;
before(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

/** Whether a call refuses the chain at `axis` naming `value` for `reason`. */
function refuses(
  axis: string,
  value: unknown,
  reason: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.equal(error.kind, "parameter");
    assert.equal(error.axis, axis);
    assert.deepEqual(error.value, value);
    assert.equal(error.reason, reason);
    return true;
  };
}

test("admits a chain whose bones each hang from the one before, the first from the driver", () => {
  // The humanoid arm: upper arm → forearm → hand.
  requireHumanSecondaryChain(body, "leftLowerArm", ["leftHand"]);
  requireHumanSecondaryChain(body, "leftUpperArm", ["leftLowerArm", "leftHand"]);
});

test("refuses an empty chain, a broken link and a bone the body lacks", () => {
  assert.throws(
    () => requireHumanSecondaryChain(body, "leftLowerArm", []),
    refuses("chain", [], "a follow needs at least one bone to swing"),
  );
  assert.throws(
    () => requireHumanSecondaryChain(body, "leftUpperArm", ["leftHand"]),
    refuses(
      "chain[0]",
      "leftHand",
      "leftHand hangs from leftLowerArm, not from leftUpperArm",
    ),
  );
  assert.throws(
    () => requireHumanSecondaryChain(body, "leftUpperArm", ["leftLowerArm", "rightHand"]),
    refuses(
      "chain[1]",
      "rightHand",
      "rightHand hangs from rightLowerArm, not from leftLowerArm",
    ),
  );
  const handless: IAutoMovieMotionHumanBody = {
    ...body,
    skeleton: {
      ...body.skeleton,
      bones: body.skeleton.bones.filter(
        (bone: IAutoMovieBone): boolean => bone.bone !== "leftHand",
      ),
    },
  };
  assert.throws(
    () => requireHumanSecondaryChain(handless, "leftLowerArm", ["leftHand"]),
    refuses("chain[0]", "leftHand", "the body has no bone leftHand"),
  );
});
