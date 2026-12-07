import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { humanStrokeTraceLoop } from "./humanStrokeTraceLoop";

describe("humanStrokeTraceLoop", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const frame = {
    type: "world" as const,
    transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: identity },
  };

  test("appends the start point to open paths and leaves already-closed loops unextended", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});

    const effector = { type: "hand" as const, side: "right" as const, surface: "palm" as const };
    const openLoop = humanStrokeTraceLoop(ctx, {
      type: "trace",
      effector,
      frame,
      path: {
        type: "polyline",
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0.1, y: 0, z: 0 },
          { x: 0.1, y: 0.1, z: 0 },
        ],
      },
    });
    assert.equal(openLoop.length, 4);
    assert.ok(vclose(openLoop[0]!, openLoop.at(-1)!, 1e-12));

    const circleLoop = humanStrokeTraceLoop(ctx, {
      type: "trace",
      effector,
      frame,
      path: { type: "circle", radius: 0.08 },
    });
    assert.ok(vclose(circleLoop[0]!, circleLoop.at(-1)!, 1e-12));
  });
});
