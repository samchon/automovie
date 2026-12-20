import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { cellAllowance } from "./cellAllowance";

test("takes the least whole-body allowance covering the cell for the pair, either way round", () => {
  const allowances: IAutoMovieSceneCollision.IAllowance[] = [
    { first: "a", second: "b", startSeconds: 0, endSeconds: 10, maxPenetration: 0.03 },
    { first: "b", second: "a", startSeconds: 1, endSeconds: 5, maxPenetration: 0.01 },
    { first: "a", second: "c", startSeconds: 0, endSeconds: 10, maxPenetration: 0.001 },
    { first: "a", second: "b", startSeconds: 0, endSeconds: 10, maxPenetration: 0.0001, firstJoints: ["hand"] },
  ];
  assert.equal(cellAllowance(allowances, ["a", "b"], 2, 4), 0.01);
  assert.equal(cellAllowance(allowances, ["b", "a"], 6, 8), 0.03);
});

test("allows nothing when no allowance meets the cell", () => {
  const allowances: IAutoMovieSceneCollision.IAllowance[] = [
    { first: "a", second: "b", startSeconds: 5, endSeconds: 6, maxPenetration: 0.03 },
  ];
  assert.equal(cellAllowance(allowances, ["a", "b"], 0, 4), 0);
  assert.equal(cellAllowance(allowances, ["a", "b"], 6, 7), 0);
});

test("splits a cell that an allowance only partly covers", () => {
  const allowances: IAutoMovieSceneCollision.IAllowance[] = [
    { first: "a", second: "b", startSeconds: 1, endSeconds: 3, maxPenetration: 0.03 },
  ];
  assert.equal(cellAllowance(allowances, ["a", "b"], 0, 2), "split");
  assert.equal(cellAllowance(allowances, ["a", "b"], 2, 3), "split");
  assert.equal(cellAllowance(allowances, ["a", "b"], 1, 2.5), 0.03);
});

test("includes the closing left limit without extending the window", () => {
  const terminal = { first: "a", second: "b", startSeconds: 1, endSeconds: 2, maxPenetration: 0.03, endInclusive: true };
  assert.equal(cellAllowance([terminal], ["a", "b"], 1, 2), 0.03);
  assert.equal(cellAllowance([terminal], ["a", "b"], 2, 3), "split");
  assert.equal(cellAllowance([terminal], ["a", "b"], 2.0000000000000004, 3), 0);
});
