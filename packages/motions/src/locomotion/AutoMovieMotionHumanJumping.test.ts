import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanJumping,
  AutoMovieMotionHumanPerformance,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";

describe("AutoMovieMotionHumanJumping.jump", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  async function take(
    params: IAutoMovieMotionHumanJump.IParams,
  ): Promise<AutoMovieMotionHumanPerformance> {
    body ??= humanFixtureBody("m-average");
    const performer: IAutoMovieMotionHumanPerformer = {
      subject: "actor",
      body: await body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    };
    return new AutoMovieMotionHumanPerformance({
      seed: "jump",
      performers: [performer],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "jump",
        template: AutoMovieMotionHumanJumping.jump,
        params,
      }).node,
    });
  }

  test("rises to its apex in the ballistic time the apex gives", async () => {
    // The centre leaves at sqrt(2 g apex) and stops rising sqrt(2 apex / g)
    // after the take-off, whatever the landing height.
    const apex: number = 0.15;
    const played = await take({ to: { x: 0, y: 0, z: 1 }, apex });
    const events = played.schedule.entries[0]!.events ?? [];
    const at = (name: string): number =>
      events.find((event) => event.name === name)!.time;
    assert.ok(at("takeoff") < at("apex"));
    assert.ok(at("apex") < at("touchdown"));
    assert.ok(at("touchdown") < at("settled"));
    assert.ok(
      nclose(at("apex") - at("takeoff"), Math.sqrt((2 * apex) / 9.80665), 1e-6),
    );
  });

  test("returns the authored turning refusal before any part is prepared", async (): Promise<void> => {
    body ??= humanFixtureBody("m-average");
    const result: ReturnType<typeof AutoMovieMotionHumanJumping.jump> =
      AutoMovieMotionHumanJumping.jump(motionActionContext(
        await body,
        { to: { x: 0, y: 0, z: 1 }, rotation: { somersault: 0.5 } },
        { subject: "actor", offset: 2 },
      ));
    const finding: IAutoMovieMotionError = readMotionFinding(result);
    assert.equal(result.value, null);
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.path, "turns");
    assert.deepEqual(finding.location, { subject: "actor", filmTime: 2 });
  });
});
