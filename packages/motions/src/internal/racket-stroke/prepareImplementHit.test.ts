import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareImplementHit } from "./prepareImplementHit";

describe("prepareImplementHit", (): void => {
  // A tool with no declared sites: neither a face nor a support grip.
  const tool: IAutoMovieMotionHumanProp = {
    subject: "tool",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
    points: {},
  };
  const stage: AutoMovieMotionHumanSport.IImplementImpact = {
    tool: tool.subject,
    ball: "ball",
    support: { site: "supportGrip", freedom: { type: "fixed" } },
    target: { type: "world", transform: tool.frame },
    ready: 0.25,
    swing: 0.125,
    recovery: 0.5,
    speed: 3,
    follow: 0.1,
    velocity: { x: 0, y: 0, z: 3 },
  };

  async function context(
    params: AutoMovieMotionHumanSport.ImplementHit,
  ): Promise<IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanSport.ImplementHit>> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    return motionActionContext(body, params, { holds: { right: tool.subject }, props: [tool] });
  }

  function findings(result: ReturnType<typeof prepareImplementHit>): [string, string][] {
    assert.ok(!result.success);
    return result.errors.map(({ kind, axis }: IAutoMovieMotionError): [string, string] => [kind, axis]);
  }

  test("a strike at a missing face keeps the stroke's family and leaves the grip, carry and ball unread", async (): Promise<void> => {
    const refused: ReturnType<typeof prepareImplementHit> = prepareImplementHit(
      await context({ ...stage, kind: "golfPutt" }),
    );
    // The missing support site and ball would each refuse if they were read.
    assert.deepEqual(findings(refused), [["affordance", "target.site"]]);
    assert.ok(refused.value !== null);
    assert.equal(refused.value.family, "golfPutt");
    assert.deepEqual(refused.value.launches, []);
  });

  test("a refused lean suppresses a separate finish-time refusal on the same shot", async (): Promise<void> => {
    const denied: ReturnType<typeof prepareImplementHit> = prepareImplementHit(
      await context({
        ...stage,
        kind: "golfDrive",
        lean: -1,
        windup: {},
        turn: { backswing: -30, finish: 30, finishAfter: 0.5 },
      }),
    );
    assert.deepEqual(findings(denied), [["parameter", "angle"]]);
    assert.ok(denied.value !== null);
    assert.equal(denied.value.family, "golfDrive");
    assert.equal(denied.value.launches.length, 0);
  });

  test("a refused finishing turn follows the fitted lean and keeps the stroke's family", async (): Promise<void> => {
    // The finish must start strictly inside the 0.5 s recovery.
    const refused: ReturnType<typeof prepareImplementHit> = prepareImplementHit(
      await context({
        ...stage,
        kind: "golfDrive",
        lean: 10,
        windup: {},
        turn: { backswing: -30, finish: 30, finishAfter: 0.5 },
      }),
    );
    assert.deepEqual(findings(refused), [["parameter", "turn.finishAfter"]]);
    assert.ok(refused.value !== null);
    assert.equal(refused.value.family, "golfDrive");
    assert.deepEqual(refused.value.launches, []);
  });
});
