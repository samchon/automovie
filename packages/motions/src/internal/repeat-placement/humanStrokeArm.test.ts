import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { humanStrokeArm } from "./humanStrokeArm";

describe("humanStrokeArm", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("uses equal un-scattered shared cycle bounds on meeting strokes and varied cycle bounds on individual strokes", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {}, { subject: "a", seed: "stroke-arm" });
    const roleFrame = { position: { x: 0, y: 1.0, z: 0.35 }, rotation: identity };
    const shared: IAutoMovieMotionHumanMeeting.IShared = {
      meeting: {
        kind: "handshake",
        frame: { origin: { x: 0, y: 0, z: 0.35 }, yaw: 0 },
        contacts: { first: { x: 0, y: 1.0, z: 0 } },
        instants: { ready: 0.2, stroke: 0.4, relax: 1.6 },
        roles: [{ name: "first", subject: "a" }],
        solid: true,
      },
      frames: { first: roleFrame },
      time: 0.4,
    };

    const baseGoal = {
      point: { x: -0.2, y: 1.0, z: 0.35 },
      rotation: identity,
      bend: { x: -0.35, y: 0.9, z: 0.15 },
    };
    const meetingStroked = humanStrokeArm(ctx, {
      stroke: { type: "meeting", meeting: shared, amplitude: 0.1 },
      effector: { type: "hand", side: "right", surface: "palm" },
      count: 2,
      start: 0.4,
      end: 1.6,
      events: "pump",
      base: () => baseGoal,
      reader: () => () => baseGoal,
    });

    // Shared meeting strokes divide [0.4, 1.6] into exact equal halves [0.4, 1.0, 1.6] with zero variations.
    assert.deepEqual(meetingStroked.clock.bounds, [0.4, 1.0, 1.6]);
    assert.deepEqual(meetingStroked.variations, []);
    assert.deepEqual(
      meetingStroked.events.map((e) => [e.name, Number(e.time.toFixed(6))]),
      [
        ["pump1", 0.7],
        ["pump2", 1.3],
      ],
    );
    // At first cycle apex t = 0.7, vertical displacement equals +amplitude (0.1 m).
    const atApex = meetingStroked.hold.read(ctx.entry.posture, 0.7);
    assert.ok(nclose(atApex.point.y - baseGoal.point.y, 0.1, 1e-9));
    assert.ok(vclose(meetingStroked.hold.read(ctx.entry.posture, 0.4).point, baseGoal.point, 1e-9));
  });
});
