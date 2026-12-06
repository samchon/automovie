import type {
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureLayoutProps,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planCaptureLayout } from "./planCaptureLayout";

describe("planCaptureLayout", (): void => {
  function plan(patch: Partial<IAutoMovieCaptureLayoutProps>): IAutoMovieCaptureLayout {
    return planCaptureLayout({
      width: 1280,
      height: 720,
      count: 50,
      group: 1,
      budget: { longest: 1568, smallest: 200, reduction: "area" },
      captions: ["f30 1.000s"],
      ...patch,
    });
  }

  function assertWithinBudget(layout: IAutoMovieCaptureLayout, longest: number): void {
    assert.ok(layout.columns * layout.cell.width <= longest, "sheet width");
    assert.ok(layout.rows * (layout.cell.height + layout.caption) <= longest, "sheet height");
  }

  test("spreads cells evenly over the fewest sheets within the longest edge", (): void => {
    // The documented reader budget: 4 x 7 grid of 366 x 206 cells, each with
    // an 18 px strip, fills 1464 x 1568; 50 stills need two sheets of 25.
    const layout: IAutoMovieCaptureLayout = plan({});
    assert.deepEqual(
      [layout.cell, layout.caption, layout.columns, layout.rows, layout.perSheet, layout.sheets],
      [{ width: 366, height: 206 }, 18, 4, 7, 25, 2],
    );
    assert.equal(layout.reduction, "area");
    assertWithinBudget(layout, 1568);
  });

  test("never enlarges a still and keeps its proportions", (): void => {
    const lone: IAutoMovieCaptureLayout = plan({ width: 100, height: 50, count: 1, captions: [] });
    assert.deepEqual([lone.cell, lone.columns, lone.rows, lone.sheets], [{ width: 100, height: 50 }, 1, 1, 1]);
    const portrait: IAutoMovieCaptureLayout = plan({ width: 720, height: 1280, count: 6 });
    assert.ok(portrait.cell.height > portrait.cell.width);
    assertWithinBudget(portrait, 1568);
  });

  test("keeps groups that fit a row whole on rows and sheets", (): void => {
    // Ten groups of three, at most seven groups to a sheet: two sheets of five
    // whole groups, each row starting a group.
    const grouped: IAutoMovieCaptureLayout = plan({ count: 30, group: 3 });
    assert.equal(grouped.columns % 3, 0);
    assert.deepEqual([grouped.perSheet, grouped.sheets], [15, 2]);
    assertWithinBudget(grouped, 1568);
    // At 1000 px a row holds two readable cells, so a group of three is not kept.
    const split: IAutoMovieCaptureLayout = plan({ count: 30, group: 3, budget: { longest: 1000, smallest: 200, reduction: "nearest" } });
    assert.ok(split.columns <= 2);
    assertWithinBudget(split, 1000);
  });

  test("shrinks a still too elongated for one readable cell below the smallest edge", (): void => {
    // A 10000 x 10 strip fits 1568 px only at a tenth of its size.
    const strip: IAutoMovieCaptureLayout = plan({ width: 10_000, height: 10, count: 1, captions: [] });
    assert.deepEqual(strip.cell, { width: 1000, height: 1 });
  });

  test("refuses a raster, count or group that is not positive", (): void => {
    const refusals: readonly (readonly [Partial<IAutoMovieCaptureLayoutProps>, RegExp])[] = [
      [{ width: 0 }, /width 0 is not a positive whole number/u],
      [{ height: -1 }, /height -1 is not a positive whole number/u],
      [{ count: 0 }, /count 0 is not a positive whole number/u],
      [{ group: 0 }, /group 0 is not a positive whole number/u],
    ];
    for (const [patch, message] of refusals) assert.throws((): unknown => plan(patch), message);
  });
});
