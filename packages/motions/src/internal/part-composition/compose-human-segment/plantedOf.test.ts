import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";
import { plantedOf } from "./plantedOf";

test("plantedOf", async (t) => {
  const early: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 0, z: 0 },
    bend: { x: 0, y: 0.5, z: 0.1 },
  };
  const late: IAutoMovieHumanLimbGoal = {
    point: { x: 1, y: 0, z: 0 },
    bend: { x: 1, y: 0.5, z: 0.1 },
  };
  function closed(
    plants: IPreparedPostureClosed["plants"],
  ): IPreparedPostureClosed {
    return { slot: 0, goals: {}, plants, seeds: {}, bare: true, weight: 1 };
  }

  await t.test("places a later set's plant over an earlier one's", () => {
    assert.deepEqual(
      plantedOf([
        closed({ leftLeg: early }),
        closed({ leftLeg: late, rightLeg: early }),
      ]),
      { leftLeg: late, rightLeg: early },
    );
  });

  await t.test("plants nothing for no set", () => {
    assert.deepEqual(plantedOf([]), {});
  });
});
