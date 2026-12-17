import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { heldToolContext } from "../test/motions/heldToolContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanSewStitch } from "./prepareHumanSewStitch";

describe("prepareHumanSewStitch", () => {
  const params = (fixture: heldToolContext.IFixture): AutoMovieMotionHumanTasks.ISewStitch => ({
    needle: "tool",
    tip: "tip",
    fabric: fixture.surface,
    ready: { x: 0, y: 0, z: 0 },
    pierced: { x: 0.015, y: -0.004, z: 0 },
    underFabric: { x: 0.015, y: -0.008, z: 0.008 },
    emerged: { x: 0.015, y: -0.004, z: 0.015 },
    drawn: { x: 0.015, y: 0.008, z: 0.025 },
    insertSeconds: 0.25,
    passSeconds: 0.25,
    emergeSeconds: 0.25,
    drawSeconds: 0.25,
    side: "right",
    digits: [],
  });

  test("keeps the needle in the needle hand through the stitch", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: Parameters<typeof fixture.grips>[0] = requireMotionValue(prepareHumanSewStitch(
      fixture.context<AutoMovieMotionHumanTasks.ISewStitch>(params(fixture)),
    ));
    assert.ok(fixture.grips(plan, "tool", "right"), "the right hand grips the needle over the act");
  });

  test("keys the needle hand's digits over the trace and keeps its grip", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: Parameters<typeof fixture.grips>[0] = requireMotionValue(prepareHumanSewStitch(
      fixture.context<AutoMovieMotionHumanTasks.ISewStitch>({
        ...params(fixture),
        digits: [{ time: "emerged", digits: [{ type: "pose", digit: "thumb", flexion: [10, 5, 2] }] }],
      }),
    ));
    assert.equal(plan.decisive, "pierced");
    assert.ok(fixture.grips(plan, "tool", "right"), "the digit keys keep the needle grip");
  });

  test("an unheld needle refuses with its grip alone and never reads the digit keys", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    // Not even the key count is read once the grip refuses.
    const digits: AutoMovieMotionHumanTasks.ISewStitch["digits"] = Object.create(Array.prototype, {
      length: {
        get(): never {
          throw new Error("A refused grip cannot key the fingers.");
        },
      },
    });
    const result: ReturnType<typeof prepareHumanSewStitch> = prepareHumanSewStitch(
      fixture.context<AutoMovieMotionHumanTasks.ISewStitch>({
        ...params(fixture),
        needle: "missing",
        digits,
      }),
    );
    assert.ok(!result.success);
    assert.equal(result.value?.decisive, undefined);
  });
});
