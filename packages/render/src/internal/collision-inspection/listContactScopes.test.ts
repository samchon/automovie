import type { IAutoMovieSceneCollision } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listContactScopes } from "./listContactScopes";

const allowances: IAutoMovieSceneCollision.IAllowance[] = [
  { first: "hand", second: "cup", startSeconds: 1, endSeconds: 2, maxPenetration: 0.01 },
  { first: "cup", second: "hand", startSeconds: 0, endSeconds: 3, maxPenetration: 0.004 },
  { first: "hand", second: "cup", startSeconds: 0, endSeconds: 3, maxPenetration: 0.02, firstJoints: ["thumb"], secondJoints: ["rim"] },
  { first: "hand", second: "door", startSeconds: 0, endSeconds: 3, maxPenetration: 0.5 },
];

test("lists the active allowances of the pair alone, with the joints in the order of the pair", () => {
  assert.deepEqual(listContactScopes(allowances, 1.5, { first: "cup", second: "hand" }), [
    { first: undefined, second: undefined, maxPenetration: 0.01 },
    { first: undefined, second: undefined, maxPenetration: 0.004 },
    { first: ["rim"], second: ["thumb"], maxPenetration: 0.02 },
  ]);
  assert.deepEqual(
    listContactScopes(allowances, 0.5, { first: "hand", second: "cup" }).map(({ maxPenetration }) => maxPenetration),
    [0.004, 0.02],
  );
});

test("lists nothing outside every active span", () => {
  assert.deepEqual(listContactScopes(allowances, 3, { first: "hand", second: "cup" }), []);
});

test("keeps a terminal contact at its last instant only", () => {
  const terminal: IAutoMovieSceneCollision.IAllowance = { ...allowances[2]!, endInclusive: true };
  assert.equal(listContactScopes([terminal], 3, terminal).length, 1);
  assert.equal(listContactScopes([terminal], 3.0000000000000004, terminal).length, 0);
});
