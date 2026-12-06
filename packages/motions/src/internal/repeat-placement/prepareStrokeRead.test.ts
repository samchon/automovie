import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { prepareStrokeRead } from "./prepareStrokeRead";

describe("prepareStrokeRead", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const clock = {
    bounds: [0, 1.0],
    amplitudes: [1.0],
    variations: [],
  };

  test("interpolates between, slide, and twist stroke limb goals cleanly from start to cycle apex and back", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const palm = { type: "hand" as const, side: "right" as const, surface: "palm" as const };
    const startFrame = {
      type: "world" as const,
      transform: { position: { x: -0.2, y: 1.0, z: 0.3 }, rotation: identity },
    };
    const endFrame = {
      type: "world" as const,
      transform: { position: { x: 0.2, y: 1.2, z: 0.3 }, rotation: identity },
    };

    const betweenRead = prepareStrokeRead(
      ctx,
      {
        stroke: {
          type: "between",
          from: { effector: palm, target: startFrame },
          to: { effector: palm, target: endFrame },
        },
        count: 1,
        start: 0,
        end: 1.0,
        base: () => ({ point: { x: -0.2, y: 1.0, z: 0.3 }, rotation: identity }),
        reader: (goal) => () => ({
          point: goal.target.type === "world" ? goal.target.transform.position : { x: 0, y: 0, z: 0 },
          rotation: identity,
        }),
      },
      clock,
    );

    assert.ok(
      vclose(
        betweenRead.read(ctx.entry.posture, 0).point,
        { x: -0.2, y: 1.0, z: 0.3 },
        1e-12,
      ),
    );
    assert.ok(
      vclose(
        betweenRead.read(ctx.entry.posture, 0.5).point,
        { x: 0.2, y: 1.2, z: 0.3 },
        1e-12,
      ),
    );
    assert.ok(
      vclose(
        betweenRead.read(ctx.entry.posture, 1.0).point,
        { x: -0.2, y: 1.0, z: 0.3 },
        1e-12,
      ),
    );

    const twistRead = prepareStrokeRead(
      ctx,
      {
        stroke: { type: "twist", angle: 90, axis: { x: 0, y: 0, z: 1 } },
        effector: palm,
        count: 1,
        start: 0,
        end: 1.0,
        base: () => ({ point: { x: -0.2, y: 1.0, z: 0.3 }, rotation: identity }),
        reader: () => () => ({ point: { x: -0.2, y: 1.0, z: 0.3 }, rotation: identity }),
      },
      clock,
    );
    const quarterZ = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, Math.PI / 2);
    assert.ok(qclose(twistRead.read(ctx.entry.posture, 0).rotation!, identity, 1e-12));
    assert.ok(qclose(twistRead.read(ctx.entry.posture, 0.5).rotation!, quarterZ, 1e-6));
  });
});
