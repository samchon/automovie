import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { clock } from "./clock";
import type { IStep } from "./IStep";

describe("clock", () => {
  test("lays crossing stances in order, aliases the final stance name to end, and marks the final stance at end", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const steps: IStep[] = [
      { stance: { time: "grip", holds: [] }, duration: 0.4, fixed: true },
      { stance: { time: "lock", holds: [] }, duration: 0.6, fixed: true },
      { stance: { time: "release", holds: [] }, duration: 0.5, fixed: true },
    ];

    const built = clock(context, steps, undefined);
    assert.ok(nclose(built.phases.time("grip"), 0.4, 1e-12));
    assert.ok(nclose(built.phases.time("lock"), 1.0, 1e-12));
    assert.ok(nclose(built.phases.time("release"), 1.5, 1e-12));
    assert.ok(nclose(built.phases.end, 1.5, 1e-12));
    assert.deepEqual(
      built.stances.map((s) => s.time),
      ["grip", "lock", "end"],
    );
  });
});
