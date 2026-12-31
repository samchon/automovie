import type { AutoMovieVector3Tuple, IAutoMovieMetaball } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballObjective } from "./IMetaballObjective";
import type { IMetaballProbe } from "./IMetaballProbe";
import { createMetaball } from "./createMetaball";
import { measureMetaballField } from "./measureMetaballField";
import { prepareMetaballTrials } from "./prepareMetaballTrials";
import { refineMetaballField } from "./refineMetaballField";

describe("refineMetaballField", (): void => {
  test("rechecks the nearest sphere on a tie and after a moving support arrives", (): void => {
    const balls: IAutoMovieMetaball.IBall[] = [
      createMetaball("moving", [0, 0, 0], 1, 8),
      createMetaball("fixed", [10, 0, 0], 1, 8),
    ];
    const objective: IMetaballObjective = {
      probes: [{
        centroid: [12, 0, 0], normal: [1, 0, 0],
        inside: [11, 0, 0], outside: [13, 0, 0], thickness: 1, weight: 1,
      }],
      tolerance: 0.01, hardness: 8, bound: 30,
    };
    const measured = measureMetaballField(balls, objective);
    assert.ok(measured);
    assert.deepEqual(measured.distances[0], { type: "ball", ball: 1, value: 1 });
    const trials = prepareMetaballTrials(balls, [0], measured, objective);
    for (const x of [14, 12.5, 0]) {
      const state = [createMetaball("moving", [x, 0, 0], 1, 8), balls[1]!];
      const result = measureMetaballField(state, objective, trials(state));
      assert.deepEqual(result, measureMetaballField(state, objective));
      if (x === 14)
        assert.deepEqual(result?.distances[0], { type: "ball", ball: 0, value: 1 });
    }
  });

  for (const count of [16, 32])
    test(`leaves ${count} far probes with their stationary supports`, (): void => {
      const balls: IAutoMovieMetaball.IBall[] = [
        createMetaball("west", [-10, 0, 0], 1, 8),
        createMetaball("centre", [0, 0, 0], 1, 8),
        createMetaball("east", [10, 0, 0], 1, 8),
        createMetaball("north", [0, 10, 0], 1, 8),
      ];
      let reads: number = 0;
      function probe(point: AutoMovieVector3Tuple, far: boolean): IMetaballProbe {
        return {
          get centroid(): AutoMovieVector3Tuple {
            if (far) ++reads;
            return point;
          },
          weight: 1 / (count + 6),
          normal: [1, 0, 0], inside: point, outside: point, thickness: 1,
        };
      }
      const sites: AutoMovieVector3Tuple[] = [
        [-9, 0, 0], [11.125, 0, 0], [0, 10.875, 0], [10, 10, 0],
      ];
      const probes: IMetaballProbe[] = Array.from(
        { length: count }, (_, i) => probe(sites[i % sites.length]!, true),
      );
      for (const axis of [0, 1, 2])
        for (const side of [-1, 1]) {
          const point: AutoMovieVector3Tuple = [0, 0, 0];
          point[axis] = 1.2 * side;
          probes.push(probe(point, false));
        }
      const objective: IMetaballObjective = {
        probes, tolerance: 0.01, hardness: 8, bound: 30,
      };
      const initial = measureMetaballField(balls, objective);
      assert.ok(initial);
      reads = 0;
      const fit = refineMetaballField(
        balls, initial, [1], objective,
        { distance: () => 20, inside: () => true },
        12, 0, () => false,
      );
      const work: number = reads;
      assert.ok(fit.acceptedSteps >= 2);
      assert.ok(fit.evaluation.cost < initial.cost);
      assert.deepEqual(fit.evaluation, measureMetaballField(fit.state, objective));
      assert.deepEqual(fit.evaluation.distances.slice(0, count), initial.distances.slice(0, count));
      assert.ok(work <= 2 * count, `${work} far probe reads`);
    });
});
