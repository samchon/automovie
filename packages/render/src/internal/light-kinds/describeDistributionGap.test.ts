import assert from "node:assert/strict";
import { test } from "vitest";

import { describeDistributionGap } from "./describeDistributionGap";

test("a complete table of one or several azimuths leaves nothing out", (): void => {
  assert.equal(describeDistributionGap({ polar: [0, 90], shares: [[1, 0]] }), undefined);
  assert.equal(
    describeDistributionGap({ polar: [0, 90], azimuth: [0, 180], shares: [[1, 0], [0.5, 0]] }),
    undefined,
  );
});

test("a table without polar angles, short rows and missing rows are named", (): void => {
  assert.match(describeDistributionGap({ polar: [], shares: [[1]] })!, /no polar angle/u);
  assert.match(describeDistributionGap({ polar: [0, 45, 90], shares: [[1]] })!, /2 of 3 shares/u);
  assert.match(describeDistributionGap({ polar: [0, 90], shares: [] })!, /2 of 2 shares/u);
  // The second row lacks one share and the third all three.
  assert.match(
    describeDistributionGap({ polar: [0, 45, 90], azimuth: [0, 120, 240], shares: [[1, 1, 0], [1, 1]] })!,
    /4 of 9 shares/u,
  );
});
