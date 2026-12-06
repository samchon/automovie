import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBeneathFrame } from "./prepareBeneathFrame";

describe("prepareBeneathFrame", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("evaluates world and live posture-relative frames and defers missing-entity refusals until read time", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});

    const worldRead = prepareBeneathFrame(ctx, {
      type: "world",
      transform: { position: { x: 1, y: 2, z: 3 }, rotation: identity },
    });
    assert.ok(vclose(worldRead(ctx.entry.posture, 0).position, { x: 1, y: 2, z: 3 }, 1e-12));

    const rootRead = prepareBeneathFrame(ctx, { type: "root" });
    const shifted = { ...ctx.entry.posture, root: { x: 0.4, y: 0.9, z: -0.2 } };
    assert.ok(vclose(rootRead(shifted, 0.5).position, { x: 0.4, y: 0.9, z: -0.2 }, 1e-12));

    const missingPropRead = prepareBeneathFrame(ctx, {
      type: "root",
      entity: "nonexistentProp",
    });
    assert.throws(
      () => missingPropRead(ctx.entry.posture, 0),
      (err: unknown) => err instanceof AutoMovieMotionHumanRefusal || err instanceof Error,
    );
  });
});
