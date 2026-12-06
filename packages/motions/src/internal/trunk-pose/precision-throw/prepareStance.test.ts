import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { prepareStance } from "./prepareStance";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("lowers only a bowling throw from the floor", () => {
  assert.equal(prepareStance(context, "overhand" as never), undefined);
  assert.equal(prepareStance({ ...context, carrier: {} as never }, "bowling"), undefined);
});

test("keeps the posture at no ratio and sinks the root up to a fifth of the leg with the feet planted", () => {
  const stance = prepareStance(context, "bowling")!;
  const posture = context.entry.posture;
  assert.equal(stance(posture, 0), posture);
  const low = stance(posture, 1);
  const depth: number = 0.2 * (context.body.measure.thigh + context.body.measure.shank);
  assert.ok(Math.abs(posture.root.y - depth - low.root.y) < 1e-9);
  assert.ok(low.limbs.leftLeg !== undefined && low.limbs.rightLeg !== undefined);
});
