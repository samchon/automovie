import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeFramed } from "./humanStrokeFramed";

describe("humanStrokeFramed", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("maps hand, foot, and held-prop effectors to site or local offset frame targets and refuses unknown prop sites", async () => {
    const body = await humanFixtureBody("m-average");
    const brush: IAutoMovieMotionHumanProp = {
      subject: "brush",
      frame: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
      points: {
        tip: { point: { x: 0, y: 0.18, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
      },
    };
    const ctx = motionActionContext(
      body,
      {},
      {
        props: [brush],
        holds: { right: "brush" },
        carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
      },
    );

    assert.deepEqual(
      humanStrokeFramed(ctx, { type: "hand", side: "left", surface: "palm" }),
      { type: "site", site: "palmLeft" },
    );
    assert.deepEqual(
      humanStrokeFramed(ctx, { type: "foot", side: "right", point: "heel" }),
      { type: "site", site: "heelRight" },
    );
    assert.deepEqual(
      humanStrokeFramed(ctx, { type: "held", prop: "brush" }),
      { type: "held", prop: "brush" },
    );

    const tipTarget = humanStrokeFramed(ctx, {
      type: "held",
      prop: "brush",
      site: "tip",
    });
    assert.equal(tipTarget.type, "offset");
    if (tipTarget.type === "offset") {
      assert.deepEqual(tipTarget.of, { type: "held", prop: "brush" });
      assert.ok(vclose(tipTarget.transform.position, { x: 0, y: 0.18, z: 0 }, 1e-12));
    }

    assert.throws(
      () =>
        humanStrokeFramed(ctx, {
          type: "held",
          prop: "brush",
          site: "missing",
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "effector.site",
    );
  });
});
