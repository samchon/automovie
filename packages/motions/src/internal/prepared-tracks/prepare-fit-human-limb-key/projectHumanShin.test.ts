import { vclose } from "@automovie/config";
import type { IAutoMovieHumanLimbGoal, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { projectHumanShin } from "./projectHumanShin";

test("the new pole moves the knee around the material axis without changing either length", (): void => {
  const hip: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
  const mark: IAutoMovieVector3 = { x: 2, y: 3, z: 5 };
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 2, y: 2.5, z: 5.5 },
    bend: { x: 2, y: 3.5, z: 4.5 },
    bendPlaced: true,
  };
  // A quarter turn around +Z maps +Y to -X. Neither the observed
  // knee's shorter radius nor its shifted depth changes the triangle.
  const shown: IAutoMovieVector3 = { x: 1.75, y: 3, z: 4.75 };
  const result: IAutoMovieHumanLimbGoal | undefined =
    projectHumanShin(goal, hip, mark, shown, 0.5);
  assert.ok(result);
  assert.ok(vclose(result.bend, { x: 1.5, y: 3, z: 4.5 }, 0));
  assert.ok(vclose(result.point, { x: 2.5, y: 3, z: 5.5 }, 0));
  assert.equal(result.bendPlaced, true);
  assert.equal(projectHumanShin(goal, hip, mark, goal.bend, 0.5), undefined);
  assert.equal(projectHumanShin(goal, hip, mark, mark, 0.5), undefined);
  assert.equal(projectHumanShin(goal, hip, hip, shown, 0.5), undefined);
  assert.equal(projectHumanShin(goal, hip, mark, shown, 0), undefined);
  assert.equal(projectHumanShin(goal, hip, mark, shown, 1), undefined);
});
