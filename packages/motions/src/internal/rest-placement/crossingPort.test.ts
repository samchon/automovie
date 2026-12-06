import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { crossingPort } from "./crossingPort";

const context = motionActionContext(motionHumanBody("m-average"), {});
const elbow = { type: "site", site: "elbowLeft" } as never;
const { forearm, forearmRadius, handBreadth } = context.body.measure;

test("sets the right wrist half a forearm and a hand breadth along the crossed forearm, on its outer side", () => {
  const right = crossingPort(context, "right", elbow);
  assert.ok(right.target.type === "offset");
  assert.deepEqual(right.target.transform.position, { x: -forearmRadius, y: 0, z: forearm / 2 + handBreadth });
  assert.equal(right.approach, undefined);
});

test("brings the left wrist in on a unit approach from its setback, clearing the other forearm", () => {
  const left = crossingPort(context, "left", elbow);
  assert.ok(left.target.type === "offset");
  assert.deepEqual(left.target.transform.position, { x: forearmRadius, y: 0, z: forearm / 2 });
  const a = left.approach!;
  assert.ok(nclose(Math.hypot(a.x, a.y, a.z), 1, 1e-12));
  assert.ok(nclose(left.setback!, Math.hypot(forearm / 2, (3 * forearmRadius) / 4, forearmRadius), 1e-12));
});
