import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareStrikingRollShoulder } from "./prepareStrikingRollShoulder";

describe("prepareStrikingRollShoulder", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;

  test("resolves the shoulder world position symmetrically and follows root translation", () => {
    const left = prepareStrikingRollShoulder({ body }, "left");
    const right = prepareStrikingRollShoulder({ body }, "right");
    const l0 = left(entry);
    const r0 = right(entry);
    assert.ok(Math.abs(l0.x + r0.x) < 1e-4);
    assert.ok(Math.abs(l0.y - r0.y) < 1e-4);
    assert.ok(Math.abs(l0.y - body.measure.shoulderHeight) < 0.15);

    const shifted = left({
      ...entry,
      root: { x: entry.root.x + 1.5, y: entry.root.y + 0.2, z: entry.root.z - 0.5 },
    });
    assert.ok(Math.abs(shifted.x - (l0.x + 1.5)) < 1e-9);
    assert.ok(Math.abs(shifted.y - (l0.y + 0.2)) < 1e-9);
    assert.ok(Math.abs(shifted.z - (l0.z - 0.5)) < 1e-9);
  });
});
