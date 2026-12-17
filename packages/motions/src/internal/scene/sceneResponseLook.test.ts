import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRandom,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { sceneResponseLook } from "./sceneResponseLook";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("sceneResponseLook", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("prepares an overlay head-look plan with full-span inertialize cuts on stand, walk, and look", (): void => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(sceneResponseLook(
      motionActionContext(body, {
        target: { kind: "point", at: { x: 0.4, y: 1.55, z: 1.4 }, frame: "world" },
      }),
    ));
    assert.equal(plan.overlay, true);
    assert.ok(plan.end > 0.6);
    for (const key of ["stand", "walk", "look"] as const)
      assert.deepEqual(plan.interrupts[key], [{
        window: { start: 0, end: 1 },
        kind: "inertialize",
        entry: 0,
        ...(key === "walk" ? { blend: 0.3 } : {}),
      }]);
    assert.equal(plan.events[0]!.name, "gazeOn");
    assert.equal(plan.events[1]!.name, "settled");
  });

  test("a lateral speaker recruits the head after the heard cue without drawing standing sway", (): void => {
    const context: Parameters<typeof sceneResponseLook>[0] = motionActionContext(body, {
      target: { kind: "point", at: { x: 3, y: 1.6, z: 0 }, frame: "world" },
    });
    const draws: string[] = [];
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(sceneResponseLook({
      ...context,
      random(channel: string): IAutoMovieRandom {
        draws.push(channel);
        return context.random(channel);
      },
    }));
    assert.deepEqual(draws, [
      "variation/variation.reaction.heard:look.cue/0",
      "variation/look.hold/0",
    ]);
    const [reaction, dwell]: typeof plan.variations = plan.variations;
    assert.ok(reaction?.key === "variation.reaction.heard" && dwell?.key === "look.hold");
    // At 90 degrees the eyes move 30 degrees and the head moves 60.
    const settled: number = reaction.value + 0.0325 + 0.39;
    assert.ok(nclose(plan.events[0]!.time, reaction.value + 0.087));
    assert.ok(nclose(plan.events[1]!.time, settled));
    assert.ok(nclose(plan.end, settled + dwell.value));
    assert.ok(plan.tracks.some(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.type === "joint" && track.bone === "head" && track.angles.degree > 0,
    ));
  });

  test("a missing speaker refuses before the reaction and dwell draws", (): void => {
    const result: ReturnType<typeof sceneResponseLook> = sceneResponseLook({
      ...motionActionContext(body, { target: { kind: "none" } as const }),
      random(): never {
        throw new Error("The missing speaker cannot cue a turn");
      },
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]!.axis, "target");
  });
});
