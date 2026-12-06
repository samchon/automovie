import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_VARIATION_ABOVE_KNEE } from "./HUMAN_VARIATION_ABOVE_KNEE";
import { HUMAN_VARIATION_BELOW_KNEE } from "./HUMAN_VARIATION_BELOW_KNEE";
import { HUMAN_VARIATION_CHILD } from "./HUMAN_VARIATION_CHILD";
import { HUMAN_VARIATION_ELDERLY } from "./HUMAN_VARIATION_ELDERLY";
import { HUMAN_VARIATION_OBESE } from "./HUMAN_VARIATION_OBESE";
import { HUMAN_VARIATION_PREGNANCY } from "./HUMAN_VARIATION_PREGNANCY";
import { HUMAN_VARIATION_TODDLER } from "./HUMAN_VARIATION_TODDLER";
import { humanVariationProfileRow } from "./humanVariationProfileRow";

/** Whether the read refuses on the axis. */
function refuses(read: () => unknown, axis: string): void {
  assert.throws(read, (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis);
}

test("picks a child's or an elder's cohort by the whole year or decade of the age", () => {
  assert.equal(humanVariationProfileRow({ kind: "child" }), HUMAN_VARIATION_CHILD[5]);
  assert.equal(humanVariationProfileRow({ kind: "child", age: 3 }), HUMAN_VARIATION_CHILD[0]);
  assert.equal(humanVariationProfileRow({ kind: "child", age: 4.9 }), HUMAN_VARIATION_CHILD[1]);
  assert.equal(humanVariationProfileRow({ kind: "elderly" }), HUMAN_VARIATION_ELDERLY[1]);
  assert.equal(humanVariationProfileRow({ kind: "elderly", age: 69.5 }), HUMAN_VARIATION_ELDERLY[0]);
});

test("picks a cohort by level, measured week or body-mass band", () => {
  assert.equal(humanVariationProfileRow({ kind: "toddler" }), HUMAN_VARIATION_TODDLER);
  assert.equal(humanVariationProfileRow({ kind: "prosthetic", level: "aboveKnee" }), HUMAN_VARIATION_ABOVE_KNEE);
  assert.equal(humanVariationProfileRow({ kind: "prosthetic" }), HUMAN_VARIATION_BELOW_KNEE);
  assert.equal(humanVariationProfileRow({ kind: "pregnant", week: 12 }), HUMAN_VARIATION_PREGNANCY[0]);
  assert.equal(humanVariationProfileRow({ kind: "pregnant", week: 27 }), HUMAN_VARIATION_PREGNANCY[1]);
  assert.equal(humanVariationProfileRow({ kind: "pregnant" }), HUMAN_VARIATION_PREGNANCY[2]);
  assert.equal(humanVariationProfileRow({ kind: "obese", bmi: 32 }), HUMAN_VARIATION_OBESE[0]);
  assert.equal(humanVariationProfileRow({ kind: "obese" }), HUMAN_VARIATION_OBESE[1]);
  assert.equal(humanVariationProfileRow({ kind: "obese", bmi: 45 }), HUMAN_VARIATION_OBESE[2]);
});

test("refuses an age, week or body mass no measured cohort covers", () => {
  refuses(() => humanVariationProfileRow({ kind: "toddler", age: 4 }), "age");
  refuses(() => humanVariationProfileRow({ kind: "child", age: 14 }), "age");
  refuses(() => humanVariationProfileRow({ kind: "elderly", age: 55 }), "age");
  refuses(() => humanVariationProfileRow({ kind: "pregnant", week: 20 }), "week");
  refuses(() => humanVariationProfileRow({ kind: "obese", bmi: 25 }), "bmi");
});
