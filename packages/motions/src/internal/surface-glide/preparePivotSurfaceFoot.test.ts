import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";

import { preparePivotSurfaceFoot } from "./preparePivotSurfaceFoot";

/** Rounding of a few rotations, metres. */
const ROUNDING: number = 1e-12;

describe("preparePivotSurfaceFoot", () => {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const support: IAutoMovieVector3 = { x: 0, y: 0, z: 0.2 };
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 0.08, z: 0 },
    bend: { x: 0, y: 0.5, z: 0.1 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };

  test("turns the foot a quarter about a contact 0.2 m ahead of the ankle", () => {
    const turned: IAutoMovieHumanLimbGoal = preparePivotSurfaceFoot(support, up)(goal, 90);
    // The ankle swings from (0, ., 0) to (-0.2, ., 0.2) about the held point (0, ., 0.2).
    assert.ok(vclose(turned.point, { x: -0.2, y: 0.08, z: 0.2 }, ROUNDING));
    assert.ok(vclose(turned.bend, { x: -0.2, y: 0.5, z: 0.3 }, ROUNDING));
    assert.ok(qclose(turned.rotation!, AutoMovieEngineQuaternion.prepareAxisAngle(up)(90), ROUNDING));
  });

  test("holds the world contact point through any turn", () => {
    const pivot = preparePivotSurfaceFoot(support, up);
    const held: IAutoMovieVector3 = AutoMovieEngineVector3.add(goal.point, support);
    for (const degrees of [-135, -30, 0, 45, 170]) {
      const turned: IAutoMovieHumanLimbGoal = pivot(goal, degrees);
      assert.ok(
        vclose(
          AutoMovieEngineVector3.add(turned.point, AutoMovieEngineQuaternion.rotateVector(turned.rotation!, turned.contact!)),
          held,
          ROUNDING,
        ),
      );
    }
  });

  test("leaves the goal in place at zero turn", () => {
    const turned: IAutoMovieHumanLimbGoal = preparePivotSurfaceFoot(support, up)(goal, 0);
    assert.ok(vclose(turned.point, goal.point, ROUNDING));
    assert.ok(vclose(turned.bend, goal.bend, ROUNDING));
  });
});
