import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { heldToolContext } from "../test/motions/heldToolContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("prepareHumanKnitStitch", (): void => {
  const params: AutoMovieMotionHumanTasks.IKnitStitch = {
    needle: "tool",
    tip: "tip",
    restingNeedle: { type: "held", prop: "resting" },
    ready: { x: 0, y: 0, z: 0 },
    inserted: { x: 0.005, y: 0, z: 0.005 },
    wrapped: { x: 0.01, y: 0.004, z: 0.01 },
    drawn: { x: 0.005, y: 0.008, z: 0.012 },
    slipped: { x: 0, y: 0.01, z: 0.015 },
    insertSeconds: 0.25,
    wrapSeconds: 0.25,
    drawSeconds: 0.25,
    slipSeconds: 0.25,
    side: "right",
    digits: [],
  };

  test("keeps the working needle and the resting needle in their hands through the stitch", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: Parameters<typeof fixture.grips>[0] = requireMotionValue(AutoMovieMotionHumanTasks.knitStitch(fixture.context(params)));
    assert.ok(fixture.grips(plan, "tool", "right"), "the right hand grips the working needle over the act");
    assert.ok(fixture.grips(plan, "resting", "left"), "the left hand grips the resting needle over the act");
  });

  test("holds the resting arm throughout the course read from its needle", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanTasks.knitStitch(fixture.context(params)),
    );
    // A grip alone keeps the tool attached but does not pose the support arm.
    for (const bone of ["leftUpperArm", "leftLowerArm"] as const)
      assert.ok(plan.tracks.some((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.type === "joint" && track.bone === bone &&
        track.start === 0 && track.end === plan.end,
      ), bone);
  });

  test("refuses a working needle used as its own resting frame before tracing", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const result: ReturnType<typeof AutoMovieMotionHumanTasks.knitStitch> =
      AutoMovieMotionHumanTasks.knitStitch(fixture.context<AutoMovieMotionHumanTasks.IKnitStitch>({
        ...params, restingNeedle: { type: "held", prop: params.needle },
      }));
    assert.equal(readMotionFinding(result).path, "restingNeedle.prop");
    assert.equal(result.value, null);
  });
});
