import type { IAutoMovieCaptureLayout } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { planCaptureLayout } from "./planCaptureLayout";

test("planCaptureLayout lays captured stills into contact sheets within a longest-edge budget", (): void => {
  const single: IAutoMovieCaptureLayout = planCaptureLayout({
    width: 100,
    height: 50,
    count: 1,
    group: 1,
    captions: [],
    budget: { longest: 4096, smallest: 16, reduction: "area" },
  });
  assert.deepEqual(
    [single.cell, single.columns, single.rows, single.perSheet, single.sheets],
    [{ width: 100, height: 50 }, 1, 1, 1, 1],
    "single",
  );

  const many: IAutoMovieCaptureLayout = planCaptureLayout({
    width: 100,
    height: 50,
    count: 8,
    group: 1,
    captions: [],
    budget: { longest: 200, smallest: 16, reduction: "nearest" },
  });
  assert.equal(
    many.columns * many.cell.width <= 200 &&
      many.rows * (many.cell.height + many.caption) <= 200,
    true,
    "inside the budget",
  );
  assert.equal(
    many.sheets * many.perSheet >= 8 && many.perSheet <= 8,
    true,
    "holds every still",
  );
  assert.equal(
    many.cell.width <= 100 && many.cell.height <= 50,
    true,
    "cell not larger than the still",
  );
  assert.deepEqual(many.reduction, "nearest", "reduction carried");
});
