import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEffector } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTrunkWithinReach } from "./prepareHumanTrunkWithinReach";

describe("prepareHumanTrunkWithinReach", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const at = (z: number) => ({ type: "world" as const, transform: { position: { x: -0.2, y: 1.1, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
  const within = (effector: IAutoMovieMotionHumanEffector, z: number) =>
    prepareHumanTrunkWithinReach(context, { leans: [{ goal: { effector, target: at(z) }, start: 0, time: 0.5, end: 1.5 }] });

  test("prepares nothing without a goal", () => {
    assert.equal(prepareHumanTrunkWithinReach(context, { leans: [] }).tracks.length, 0);
  });

  test("refuses an effector a hinge cannot carry, naming the ones it can", () => {
    const refused = captureRefusal(AutoMovieMotionHumanRefusal, () => within({ type: "foot", side: "left" } as IAutoMovieMotionHumanEffector, 0.4));
    assert.equal(refused?.kind, "parameter");
    assert.equal(refused?.axis, "leans[0].goal.effector");
    assert.deepEqual(refused?.feasible, { kind: "alternatives", values: ["hand", "head", "held", "back", "chest"] });
  });

  test("refuses a goal no hinge within the hips' flexion brings into reach", () => {
    const refused = captureRefusal(AutoMovieMotionHumanRefusal, () => within({ type: "hand", side: "left" }, 4));
    assert.equal(refused?.kind, "reach");
    assert.equal(refused?.axis, "leans[0].goal.target");
  });

  test("cites the shared reach margin for a hand goal that names none", () => {
    const part = within({ type: "hand", side: "left" }, 0.4);
    assert.deepEqual(part.defaults.map((use) => use.key), ["reach.margin"]);
  });
});
