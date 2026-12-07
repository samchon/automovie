import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";
import { plantedOf } from "./plantedOf";

describe("plantedOf", () => {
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

  test("places a later set's plant over an earlier one's", () => {
    assert.deepEqual(
      plantedOf([
        closed({ leftLeg: early }),
        closed({ leftLeg: late, rightLeg: early }),
      ]),
      { leftLeg: late, rightLeg: early },
    );
  });

  test("plants nothing for no set", () => {
    assert.deepEqual(plantedOf([]), {});
  });
});
