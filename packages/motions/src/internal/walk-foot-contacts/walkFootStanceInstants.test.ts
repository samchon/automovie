import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { WALK_FOOT_STANCE_HEEL_SHARE } from "./WALK_FOOT_STANCE_HEEL_SHARE";
import { WALK_FOOT_STANCE_RISE } from "./WALK_FOOT_STANCE_RISE";
import { walkFootStanceInstants } from "./walkFootStanceInstants";

/** Rounding of a few products and sums of seconds. */
const SECONDS: number = 1e-12;

function same(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length, `${actual} vs ${expected}`);
  actual.forEach((v: number, i: number): void =>
    assert.ok(Math.abs(v - expected[i]!) <= SECONDS, `${actual} vs ${expected}`),
  );
}

describe("walkFootStanceInstants", () => {
  test("hands a walking stance over at its heel rocker's end and its push's start", () => {
    // 0.12 and 0.5 of the 1 s stance from 1 s to 2 s.
    same(walkFootStanceInstants(1, 2, 1, 0, false, 1), [1.12, 1.5]);
  });

  test("hands a raised cruising stance over only to its push", () => {
    // The push takes the second half of the 0.2 s stance.
    same(walkFootStanceInstants(1, 1.2, 0.2, 20, false, 0.2), [1.1]);
  });

  test("lets a raised opening stance rise onto its ball, then push", () => {
    same(walkFootStanceInstants(-Infinity, 0.5, 0.2, 20, false, 0.2), [WALK_FOOT_STANCE_RISE, 0.4]);
  });

  test("lands a raised closing stance heel first, flat at a walking heel rocker's end", () => {
    same(walkFootStanceInstants(2, Infinity, 0.15, 20, false, 0.36), [
      2 + WALK_FOOT_STANCE_HEEL_SHARE * 0.36,
    ]);
  });

  test("keeps only the instants strictly inside the stance", () => {
    // A 0.1 s stance on a 1 s cruising stance: both rocker instants fall outside it.
    same(walkFootStanceInstants(-Infinity, 0.05, 1, 0, false, 1), []);
  });
});
