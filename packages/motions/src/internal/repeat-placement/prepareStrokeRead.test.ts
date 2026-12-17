import { requireMotionValue } from "../test/motions/requireMotionValue";
import { qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { local } from "./local";
import { entry } from "./entry";
import { observeStrokeGoal } from "./observeStrokeGoal";
import type { IHumanStrokeArm } from "./IHumanStrokeArm";
import type { IStrokeRead } from "./IStrokeRead";
import { prepareCarried } from "./prepareCarried";
import { prepareStrokeRead } from "./prepareStrokeRead";

describe("prepareStrokeRead", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const clock = {
    bounds: [0, 1.0],
    amplitudes: [1.0],
    variations: [],
  };

  test("a wrist-centred target refuses at binding or at the live observation time", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const base = entry(context, "right");
    const site = base(context.entry.posture, 0).point;
    const target = { type: "world", transform: { position: site, rotation: identity } } as const;
    const common = {
      type: "aim",
      effector: { type: "hand", side: "right", surface: "palm" },
      axis: { x: 0, y: 0, z: 1 },
    } as const;
    const centered = { ...common, mode: "centered", target, span: 30 } as const;
    const props: IHumanStrokeArm = {
      stroke: centered,
      count: 1,
      start: 0,
      end: 1,
      reader: () => ({ success: true, value: base }),
    };
    const fixed = prepareStrokeRead(context, props, clock);
    assert.ok(!fixed.success);
    assert.equal(fixed.errors[0]?.axis, "stroke.target");
    assert.equal(fixed.errors[0]?.location?.filmTime, context.offset);
    for (const stroke of [centered, { ...common, between: [target, target] }] as const) {
      const live = requireMotionValue(prepareStrokeRead(context, { ...props, base, stroke }, clock));
      const sampled = observeStrokeGoal(live.read, context.entry.posture, 0.75);
      assert.ok(!sampled.success);
      assert.equal(sampled.errors.length, stroke === centered ? 1 : 2);
      assert.equal(sampled.errors[0]?.location?.filmTime, context.offset + 0.75);
    }
  });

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

    const bend = { x: -0.35, y: 0.9, z: 0.1 };
    const baseGoal = { point: { x: -0.2, y: 1.0, z: 0.3 }, rotation: identity, bend };
    const betweenRead: IStrokeRead = requireMotionValue(prepareStrokeRead(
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
        base: () => baseGoal,
        reader: (goal: IAutoMovieMotionHumanEffectorGoal): ReturnType<IHumanStrokeArm["reader"]> => ({
          success: true,
          value: (): IAutoMovieHumanLimbGoal => ({
            point: goal.target.type === "world" ? goal.target.transform.position : { x: 0, y: 0, z: 0 },
            rotation: identity,
            bend,
          }),
        }),
      },
      clock,
    ));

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

    const twistRead: IStrokeRead = requireMotionValue(prepareStrokeRead(
      ctx,
      {
        stroke: { type: "twist", effector: palm, angle: 90 },
        effector: palm,
        count: 1,
        start: 0,
        end: 1.0,
        base: () => baseGoal,
        reader: (): ReturnType<IHumanStrokeArm["reader"]> => ({ success: true, value: (): IAutoMovieHumanLimbGoal => baseGoal }),
      },
      clock,
    ));
    const carried: ReturnType<ReturnType<typeof prepareCarried>> = prepareCarried(requireMotionValue(local(ctx, palm, 0)))(baseGoal);
    const twistAxis = AutoMovieCoreQuaternion.rotateVector(carried.rotation, { x: 0, y: 1, z: 0 });
    const expectedTwist = AutoMovieCoreQuaternion.prepareAxisAngle(twistAxis)(90);
    assert.ok(qclose(twistRead.read(ctx.entry.posture, 0).rotation!, identity, 1e-12));
    assert.ok(qclose(twistRead.read(ctx.entry.posture, 0.5).rotation!, expectedTwist, 1e-6));
  });
});
