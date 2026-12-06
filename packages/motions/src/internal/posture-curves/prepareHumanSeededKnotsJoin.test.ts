import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanKnot } from "./IHumanKnot";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";
import { prepareHumanSeededKnotsJoin } from "./prepareHumanSeededKnotsJoin";

test("joins the seeded values at their own seconds without dwelling", () => {
  const times: readonly number[] = [0, 0.5, 1.25];
  const values: readonly (readonly number[])[] = [
    [0, 1],
    [0.4, 1.2],
    [1, 0.8],
  ];
  const joined: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanSeededKnotsJoin(times, values);
  const direct: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    values.map((position: readonly number[]): IHumanKnot => ({ position: [...position], dwell: 0 })),
    { kind: "fixed", times: [...times] },
  );
  assert.equal(joined.start, direct.start);
  assert.equal(joined.end, direct.end);
  for (const t of [0, 0.3, 0.5, 0.9, 1.25]) assert.deepEqual(joined.position(t), direct.position(t));
  for (const [index, t] of times.entries())
    for (const [axis, value] of values[index]!.entries())
      assert.ok(Math.abs(joined.position(t)[axis]! - value) <= 1e-9);
});

test("leaves the given arrays untouched", () => {
  const times: number[] = [0, 1];
  const values: number[][] = [[0], [2]];
  prepareHumanSeededKnotsJoin(times, values);
  assert.deepEqual(times, [0, 1]);
  assert.deepEqual(values, [[0], [2]]);
});
