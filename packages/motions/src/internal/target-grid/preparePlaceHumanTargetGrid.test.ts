import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGridGrid,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTargetGridHeight } from "./prepareHumanTargetGridHeight";
import { preparePlaceHumanTargetGrid } from "./preparePlaceHumanTargetGrid";

const BODY: Pick<IAutoMovieMotionHumanBody, "measure"> = {
  measure: {
    stature: 2,
    mass: 85,
    hipHeight: 1,
    hipHalfWidth: 0.17,
    waistHeight: 1.2,
    chestHeight: 1.4,
    neckHeight: 1.6,
    headHeight: 1.75,
    eyeHeight: 1.8,
    headRadius: 0.1,
    shoulderHeight: 1.5,
    shoulderHalfWidth: 0.25,
    upperArm: 0.4,
    forearm: 0.35,
    hand: 0.2,
    thigh: 0.5,
    shank: 0.41,
    ankleHeight: 0.09,
    footLength: 0.28,
    heel: 0.07,
    footBreadth: 0.11,
    handBreadth: 0.09,
    chestDepth: 0.22,
    chestBreadth: 0.43,
    upperArmRadius: 0.05,
    forearmRadius: 0.04,
    thighRadius: 0.08,
    shankRadius: 0.05,
  },
};
const GRID: IAutoMovieMotionHumanTargetGridGrid = {
  height: "chest",
  lateral: "shoulder",
  distance: "near",
};
const TOLERANCE: number = 1e-12;

test("reads heights as a share of stature", () => {
  const height = prepareHumanTargetGridHeight(BODY);
  assert.equal(height("floor"), 0);
  assert.equal(height("knee"), 0.25);
  assert.equal(height("chest"), 0.7);
  assert.equal(height("crown"), 1);
});

test("mirrors saved grids and retains named and explicit places", () => {
  const placeLeft = preparePlaceHumanTargetGrid(BODY, "left");
  const placeRight = preparePlaceHumanTargetGrid(BODY, "right");
  assert.deepEqual(placeLeft({ ...GRID, type: "grid" }), {
    height: 0.7,
    range: 0.25,
    lateral: 1,
    facing: "performer",
  });
  assert.deepEqual(placeRight(GRID), {
    height: 0.7,
    range: 0.25,
    lateral: -1,
    facing: "performer",
  });
  assert.deepEqual(placeLeft({ type: "named", name: "ahead" }), {
    height: 0.72,
    range: 0.8,
    facing: "performer",
  });
  const explicit: IAutoMovieMotionHumanTarget.IDefault = {
    height: 0.6,
    range: 0.5,
    facing: "up",
  };
  assert.equal(placeLeft({ explicit, source: "score" }), explicit);
});

test("scales nudges and blends same-facing places before applying a nudge", () => {
  const nudge = preparePlaceHumanTargetGrid(BODY, "right")({
    type: "nudged",
    at: { ...GRID, type: "grid" },
    nudge: { forward: 0.2, out: 0.1, up: 0.15 },
  });
  // The 0.75 m arm raises the chest target by 0.1125 m and moves it out 0.075 m.
  assert.ok(nclose(nudge.height, 0.75625, TOLERANCE));
  assert.ok(nclose(nudge.range, 0.45, TOLERANCE));
  assert.ok(nclose(nudge.lateral!, -1.3, TOLERANCE));

  const between = preparePlaceHumanTargetGrid(BODY, "left")({
    type: "between",
    between: ["ahead", { ...GRID, type: "grid" }],
    share: 0.25,
    nudge: { forward: 0.1 },
  });
  assert.equal(between.facing, "performer");
  assert.ok(nclose(between.height, 0.715, TOLERANCE));
  assert.ok(nclose(between.range, 0.7625, TOLERANCE));
});

test("refuses incompatible facings and a nudge past its named radius", () => {
  const place = preparePlaceHumanTargetGrid(BODY, "left");
  assert.throws(
    () => place({ between: ["ahead", "desk"], share: 0.5 }),
    /two facings/u,
  );
  assert.equal(place({ at: GRID, nudge: { forward: 0.25 } }).range, 0.5);
  assert.throws(
    () => place({ at: GRID, nudge: { forward: 0.3 } }),
    /exceeds 0\.25 arm lengths; use the name mid/u,
  );
});
