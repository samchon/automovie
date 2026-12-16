import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { heldToolContext } from "../test/motions/heldToolContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { prepareHumanDrill } from "./prepareHumanDrill";

describe("prepareHumanDrill", () => {
  test("neither drives the trigger nor feeds the bit when the named hand lacks the drill", async () => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    // The drill is in the right hand; the left hand holds another tool.
    const prepared: ReturnType<typeof prepareHumanDrill> = prepareHumanDrill(
      fixture.context<AutoMovieMotionHumanUtensilTasks.IDrill>({
        drill: "tool",
        side: "left",
        trigger: "tip",
        bit: "tip",
        work: fixture.surface,
        ready: { x: 0, y: 0, z: 0 },
        depth: { x: 0, y: -0.01, z: 0 },
        squeezeSeconds: 0.2,
        feedSeconds: 0.4,
        withdrawSeconds: 0.3,
        releaseSeconds: 0.2,
      }),
    );
    assert.equal(readMotionFinding(prepared).value, "tool");
    assert.ok(!prepared.success);
    assert.equal(prepared.errors.length, 1, "only the carry refusal is reported");
    assert.ok(prepared.value !== null, "the entered base and refused carry remain as the prefix");
    assert.equal(prepared.value.family, undefined);
    assert.equal(prepared.warnings, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }) => name.startsWith("trace.")));
  });
});
