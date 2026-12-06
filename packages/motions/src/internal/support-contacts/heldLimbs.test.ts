import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import { heldLimbs } from "./heldLimbs";

describe("heldLimbs", (): void => {
  const contact = (
    part: ISupportContactPlaced["part"],
    limb: number,
    identity: number,
  ): ISupportContactPlaced => ({ part, limb, identity, placed: 0, kind: "bear" });

  test("keeps hands and feet only, the first contact of each limb, in contact order", (): void => {
    const leftKnee: ISupportContactPlaced = contact("leftKnee", 0, 0);
    const leftFoot: ISupportContactPlaced = contact("leftFoot", 0, 1);
    const rightHand: ISupportContactPlaced = contact("rightHand", 3, 2);
    const rightHandAgain: ISupportContactPlaced = contact("rightHand", 3, 3);
    const seat: ISupportContactPlaced = contact("seat", 4, 4);
    const rightFoot: ISupportContactPlaced = contact("rightFoot", 1, 5);
    assert.deepEqual(
      heldLimbs([leftKnee, leftFoot, rightHand, rightHandAgain, seat, rightFoot]),
      [leftFoot, rightHand, rightFoot],
    );
  });

  test("holds nothing when no hand or foot is in contact", (): void => {
    assert.deepEqual(heldLimbs([contact("seat", 4, 0)]), []);
  });
});
