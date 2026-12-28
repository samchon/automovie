import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureLayoutProps,
} from "@automovie/interface";

import { measureRasterSheetCaption } from "../raster-processing/measureRasterSheetCaption";
import { captureRefusalReason } from "../test/captureRefusalReason";
import { requireVideoValue } from "../test/requireVideoValue";
import { planCaptureLayout } from "./planCaptureLayout";

describe("planCaptureLayout", (): void => {
  function plan(patch: Partial<IAutoMovieCaptureLayoutProps>): IAutoMovieCaptureLayout {
    return requireVideoValue(layout(patch));
  }

  function layout(patch: Partial<IAutoMovieCaptureLayoutProps>): ReturnType<typeof planCaptureLayout> {
    return planCaptureLayout({
      width: 1280,
      height: 720,
      count: 50,
      group: 1,
      budget: { longest: 1568, pixels: 1176000, smallest: 200, reduction: "area" },
      captions: ["f30 1.000s"],
      ...patch,
    });
  }

  function assertWithinBudget(layout: IAutoMovieCaptureLayout, longest: number, pixels: number = 1176000): void {
    const sheetWidth: number = layout.columns * layout.cell.width;
    const sheetHeight: number = layout.rows * (layout.cell.height + layout.caption);
    assert.ok(sheetWidth <= longest, "sheet width");
    assert.ok(sheetHeight <= longest, "sheet height");
    assert.ok(sheetWidth * sheetHeight <= pixels, "sheet area");
  }

  test("spreads cells evenly over the fewest sheets within the longest edge and the area", (): void => {
    // The documented reader budget: 1568 px edges and 1,568 visual tokens of
    // 750 px each. A 1464 x 1568 sheet of 25 cells is within both edges yet
    // 2.3 Mpx, which the reader would shrink. A 2 x 7 grid of the same cells
    // fills 732 x 1568, 1.15 Mpx, so 50 stills spread over four sheets of 13.
    const layout: IAutoMovieCaptureLayout = plan({});
    assert.deepEqual(
      [layout.cell, layout.caption, layout.columns, layout.rows, layout.perSheet, layout.sheets],
      [{ width: 366, height: 206 }, 18, 2, 7, 13, 4],
    );
    assert.equal(layout.reduction, "area");
    assertWithinBudget(layout, 1568);
  });

  test("counts the lines of the captions only for cells that may fit", (): void => {
    // The area bound lowers the 13 rows of the first grid pixel by pixel. Their
    // letters keep their size, so none of these cells needs a count before it fits
    // with the lines of the wider one.
    let counts: number = 0;
    const captions: string[] = ["f30 1.000s"];
    captions[Symbol.iterator] = function* (): ArrayIterator<string> {
      ++counts;
      yield "f30 1.000s";
    };
    const layout: IAutoMovieCaptureLayout = plan({ captions });
    assert.deepEqual([layout.cell, layout.lines], [{ width: 366, height: 206 }, 1]);
    assert.ok(counts <= 30, `${counts} counts`);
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
    const split: IAutoMovieCaptureLayout = plan({ count: 30, group: 3, budget: { longest: 1000, pixels: 1176000, smallest: 200, reduction: "nearest" } });
    assert.ok(split.columns <= 2);
    assertWithinBudget(split, 1000);
  });

  test("shrinks a still too elongated for one readable cell below the smallest edge", (): void => {
    // A 10000 x 10 strip fits 1568 px only at a tenth of its size.
    const strip: IAutoMovieCaptureLayout = plan({ width: 10_000, height: 10, count: 1, captions: [] });
    assert.deepEqual(strip.cell, { width: 1000, height: 1 });
  });

  test("bounds an extreme panorama after its shorter edge rounds up to one pixel", (): void => {
    const layout: IAutoMovieCaptureLayout = plan({
      width: 10_000, height: 20, count: 1, captions: ["Panorama"],
      budget: { longest: 200, pixels: 40_000, smallest: 200, reduction: "area" },
    });
    assert.deepEqual(layout.cell, { width: 200, height: 1 });
    assertWithinBudget(layout, 200, 40_000);
  });

  test("splits cells over more sheets when the area, not an edge, binds", (): void => {
    const edges: IAutoMovieCaptureLayout = plan({ budget: { longest: 1568, pixels: 1568 * 1568, smallest: 200, reduction: "area" } });
    const tokens: IAutoMovieCaptureLayout = plan({});
    assert.ok(tokens.sheets > edges.sheets);
    assert.ok(tokens.cell.height >= 200);
  });

  test("uses the raster's rounded width for the minimum readable cell", (): void => {
    // At 200 px high a 16:9 raster has 355 whole columns. Two of those
    // cells fit exactly across the sheet, with three captioned rows.
    const layout: IAutoMovieCaptureLayout = plan({
      count: 6,
      budget: { longest: 710, pixels: 710 * 710, smallest: 200, reduction: "area" },
    });
    assert.equal(layout.sheets, 1);
    assert.deepEqual(layout.cell, { width: 355, height: 200 });
    assertWithinBudget(layout, 710, 710 * 710);
  });

  test.each([1, 2])("skips infeasible caption bands at %ix source resolution", (scale): void => {
    let probes: number = 0;
    const found: IAutoMovieCaptureLayout = plan({
      width: 3840 * scale,
      height: 2160 * scale,
      count: 1,
      budget: {
        longest: 4096 * scale,
        get pixels(): number {
          ++probes;
          return 1_176_000;
        },
        smallest: 200,
        reduction: "area",
      },
      captions: ["f001 0.042s"],
    });
    // One more row requires 1376 * (774 + 81) = 1,176,480 pixels.
    assert.deepEqual(found.cell, { width: 1374, height: 773 });
    assert.equal(found.caption, 81);
    assertWithinBudget(found, 4096 * scale);
    assert.ok(probes < 150, `${probes} area probes`);
  });

  test("counts the blank end of a captioned row before choosing the sheet count", (): void => {
    // A 200 px square with one 18 px caption uses 43,600 pixels. The
    // area admits five, but neither edge admits five in a line. Every
    // rectangle holding five needs at least six slots. The same applies
    // to five pairs when only two pairs fit across and three rows fit.
    for (const group of [1, 2]) {
      const longest: number = group === 1 ? 660 : 840;
      const pixels: number = group * 218_000;
      const layout: IAutoMovieCaptureLayout = plan({
        width: 400,
        height: 400,
        count: 5 * group,
        group,
        budget: { longest, pixels, smallest: 200, reduction: "area" },
      });
      assert.equal(layout.sheets, 2);
      assert.equal(layout.perSheet, 3 * group);
      assert.equal(layout.columns % group, 0);
      assert.ok(Math.min(layout.cell.width, layout.cell.height) >= 200);
      assertWithinBudget(layout, longest, pixels);
    }
  });

  test("gives a reader with wider limits larger cells", (): void => {
    const wide: IAutoMovieCaptureLayout = plan({
      count: 13,
      budget: { longest: 4096, pixels: 4096 * 4096, smallest: 200, reduction: "area" },
    });
    assert.ok(wide.cell.width > plan({ count: 13 }).cell.width);
    assertWithinBudget(wide, 4096, 4096 * 4096);
  });

  test("rounds a cell as exact whole numbers do", (): void => {
    for (const [width, height] of [[1280, 720], [1998, 1080], [4096, 1716], [1080, 1920], [1001, 999], [3840, 1607]] as const)
      for (let longest: number = 150; longest <= 5000; longest += 97) {
        const { cell, lines } = plan({
          width, height, count: 1, captions: [],
          budget: { longest, pixels: longest * longest, smallest: 100, reduction: "area" },
        });
        const exact = (tall: number): number =>
          Number((BigInt(width) * BigInt(tall)) / BigInt(height));
        assert.equal(cell.width, exact(cell.height));
        // One pixel more in height would not fit, unless the still is whole.
        assert.ok(
          cell.height === height ||
            exact(cell.height + 1) > longest ||
            cell.height + 1 + measureRasterSheetCaption(cell.height + 1, lines) > longest,
        );
      }
  });

  test("refuses a raster, count or group that is not positive", (): void => {
    const refusals: readonly (readonly [Partial<IAutoMovieCaptureLayoutProps>, RegExp])[] = [
      [{ width: 0 }, /width 0 is not a positive whole number/u],
      [{ height: -1 }, /height -1 is not a positive whole number/u],
      [{ count: 0 }, /count 0 is not a positive whole number/u],
      [{ group: 0 }, /group 0 is not a positive whole number/u],
    ];
    for (const [patch, message] of refusals)
      assert.match(captureRefusalReason(layout(patch)), message);
  });
});
