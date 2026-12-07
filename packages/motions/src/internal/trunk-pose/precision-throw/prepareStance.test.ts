import { assert, test } from "../../../../../../test/src/support/unit";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../../test/src/support/human/motionHumanBody";
import { prepareStance } from "./prepareStance";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("lowers only a bowling throw from the floor", () => {
  assert.equal(prepareStance(context, "overarm"), undefined);
  assert.equal(
    prepareStance(
      {
        ...context,
        carrier: {
          name: "walk",
          posture: () => context.entry.posture,
          frame: () => ({
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
            velocity: { x: 0, y: 0, z: 0 },
            angularVelocity: { x: 0, y: 0, z: 0 },
            acceleration: { x: 0, y: 0, z: 0 },
          }),
        },
      },
      "bowling",
    ),
    undefined,
  );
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
