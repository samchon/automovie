import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { allowanceLaw } from "./allowanceLaw";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";

const allowances: IAutoMovieSceneCollision.IAllowance[] = [
  { first: "hand", second: "cup", startSeconds: 1, endSeconds: 2, maxPenetration: 0.01 },
  { first: "cup", second: "hand", startSeconds: 0, endSeconds: 3, maxPenetration: 0.004 },
  { first: "hand", second: "cup", startSeconds: 0, endSeconds: 3, maxPenetration: 0.02, firstJoints: ["thumb"], secondJoints: ["rim"] },
  { first: "hand", second: "door", startSeconds: 0, endSeconds: 3, maxPenetration: 0.5 },
];

test("takes the least penetration of the pair's allowances active at the second", () => {
  const law: IFindCollisionWitnessProps["allowance"] = allowanceLaw(allowances, 1.5, { first: "cup", second: "hand" });
  assert.equal(law("hand", undefined, undefined), 0.004);
  assert.equal(law("cup", "rim", "thumb"), 0.004);
});

test("allows nothing outside every active span", () => {
  const law: IFindCollisionWitnessProps["allowance"] = allowanceLaw(allowances, 3, { first: "hand", second: "cup" });
  assert.equal(law("hand", "thumb", "rim"), 0);
});

test("admits a joint-scoped allowance only for the named joints on each side", () => {
  const scoped: IAutoMovieSceneCollision.IAllowance[] = [allowances[2]!];
  const law: IFindCollisionWitnessProps["allowance"] = allowanceLaw(scoped, 1, { first: "hand", second: "cup" });
  assert.equal(law("hand", "thumb", "rim"), 0.02);
  assert.equal(law("cup", "rim", "thumb"), 0.02);
  assert.equal(law("hand", "index", "rim"), 0);
  assert.equal(law("hand", "thumb", undefined), 0);
});
