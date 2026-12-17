import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { heldToolContext } from "../test/motions/heldToolContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("prepareHumanCutWithKnifeAndFork", (): void => {
  function cutlery(
    fixture: heldToolContext.IFixture,
    path: AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork["path"],
  ): AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork {
    return {
      knife: "tool",
      knifeSide: "right",
      blade: "tip",
      fork: "resting",
      forkSide: "left",
      course: fixture.surface,
      path,
      seconds: 0.5,
    };
  }
  const course: AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork["path"] = {
    type: "polyline",
    points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: -0.004, z: 0.008 }],
  };
  // A refused grip never reaches the cut, so its points are never read.
  const untraced: AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork["path"] = Object.defineProperty(
    { type: "polyline" },
    "points",
    {
      enumerable: true,
      get(): never {
        throw new Error("A refused grip cannot trace the cut.");
      },
    },
  ) as AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork["path"];

  test("both grips admitted trace the cut to its decisive end", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const plan: Parameters<typeof fixture.grips>[0] = requireMotionValue(
      AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork(fixture.context(cutlery(fixture, course))),
    );
    assert.equal(plan.decisive, "cutEnd");
    assert.equal(plan.family, "cutWithKnifeAndFork");
    assert.ok(fixture.grips(plan, "tool", "right"), "the knife stays gripped");
    assert.ok(fixture.grips(plan, "resting", "left"), "the fork stays gripped");
  });

  test("a refused knife keeps the admitted fork and skips the cut", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const result: ReturnType<typeof AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork> =
      AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork(fixture.context({
        ...cutlery(fixture, untraced), knife: "missing",
      }));
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(result.errors.map(({ value }: IAutoMovieMotionError): unknown => value), ["missing"]);
    assert.equal(result.value.decisive, undefined);
    assert.ok(!result.value.events.some(({ name }): boolean => name === "cutEnd"));
    assert.ok(fixture.grips(result.value, "resting", "left"), "the admitted fork grip is retained");
  });

  test("both refused grips are attempted and published in authored order", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const result: ReturnType<typeof AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork> =
      AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork(fixture.context({
        ...cutlery(fixture, untraced), fork: "absentFork", knife: "absentKnife",
      }));
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ value }: IAutoMovieMotionError): unknown => value),
      ["absentFork", "absentKnife"],
    );
  });
});
