import type {
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionHumanTouchSiteSite,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { admitHumanTouchSite } from "./admitHumanTouchSite";

test("borrows all four explicitly tagged sites", (): void => {
  const sites: readonly IAutoMovieMotionHumanTouchSiteSite[] = [
    { type: "offset", up: 0.02, out: -0.01 },
    { type: "draw", draw: 0.03 },
    { type: "reach", within: 0.04 },
    { type: "along", along: -0.25 },
  ];
  for (const site of sites) assert.equal(admitHumanTouchSite(site), site);
});

test("owns normalized legacy sites and keeps absent offsets absent", (): void => {
  const sites: readonly (readonly [
    IAutoMovieMotionHumanTouchSite.ISite,
    IAutoMovieMotionHumanTouchSiteSite,
  ])[] = [
    [{}, { type: "offset" }],
    [{ out: 0 }, { type: "offset", out: 0 }],
    [{ up: -0.02 }, { type: "offset", up: -0.02 }],
    [{ draw: 0.03 }, { type: "draw", draw: 0.03 }],
    [{ rule: "reach", within: 0.04 }, { type: "reach", within: 0.04 }],
    [{ along: -0.25 }, { type: "along", along: -0.25 }],
  ];
  for (const [legacy, expected] of sites) {
    const normalized = admitHumanTouchSite(Object.freeze(legacy));
    assert.deepEqual(normalized, expected);
    assert.notEqual(normalized, legacy);
  }
});
