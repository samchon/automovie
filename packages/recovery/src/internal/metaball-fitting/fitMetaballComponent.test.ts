import type {
  AutoMovieVector3Tuple as Point,
  IAutoMovieRecoveryMetaball as Artifact,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballSurface } from "./IMetaballSurface";
import { fitMetaballComponent } from "./fitMetaballComponent";

describe("fitMetaballComponent", (): void => {
  test("tries the same four unreachable seeds once while still polling every iteration", (): void => {
    for (const limit of [1, 3, 8]) {
      let seeds: number = 0;
      let polls: number = 0;
      let distances: number = 0;
      let centroids: number = 0;
      let normals: number = 0;
      // An isolated sample lies outside the initial support. Its Jacobian
      // vanishes and none of the four inward seeds passes admission.
      const surface: IMetaballSurface = {
        faces: [{
          a: [10, -1, -1], b: [10, 1, -1], c: [10, 0, 2],
          area: 3,
          get centroid(): Point { ++centroids; return [10, 0, 0]; },
          get normal(): Point { ++normals; return [1, 0, 0]; },
        }],
        shells: 1, euler: 2, area: 3, diameter: 12, center: [0, 0, 0],
        low: [-1, -1, -1], high: [10, 1, 2], diagnostics: [],
        distance(): number {
          ++distances;
          return 1;
        },
        ray: (): number => 1,
        inside(point: Point): boolean {
          if (point[0] > 5) ++seeds;
          return point[0] < 5;
        },
      };
      const result: Artifact.IPart = fitMetaballComponent("component", surface, {
        exactCoordinateAliases: false, sourceOrientationSign: 1, toleranceMm: 4,
        maxElements: 2, maxIterations: 8, maxSamples: 1,
      }, (): boolean => ++polls > limit);
      assert.equal(seeds, 4);
      assert.equal(distances, 1);
      // The injected ray reader ignores the face, isolating fitting reads.
      assert.equal(centroids, 1);
      assert.equal(normals, 1);
      assert.equal(result.coverage, 0);
      assert.equal(result.residual, 1);
      assert.equal(result.field!.balls.length, 1);
      assert.equal(result.termination, limit < 5 ? "cancelled" : "stagnation");
      assert.equal(polls, Math.min(5, limit + 1));
      assert.equal(result.iterations, Math.min(5, limit));

      if (limit !== 8) continue;
      // A near-surface sample allows a downhill step. The distant sample
      // remains uncovered, so a new field must retry the four seeds.
      seeds = 0;
      surface.area = 6;
      surface.faces.push({
        a: [1.001, -1, -1], b: [1.001, 1, -1], c: [1.001, 0, 2],
        area: 3, centroid: [1.001, 0, 0], normal: [1, 0, 0],
      });
      const moved: Artifact.IPart = fitMetaballComponent("component", surface, {
        exactCoordinateAliases: false, sourceOrientationSign: 1, toleranceMm: 4,
        maxElements: 2, maxIterations: 2, maxSamples: 2,
      }, (): boolean => false);
      assert.equal(moved.termination, "iteration-limit");
      assert.equal(seeds, 8);
      assert.equal(centroids, 2);
      assert.equal(normals, 2);
      assert.equal(moved.coverage, 0.5);
      // The initial sphere has density (2 - x²)³ at the near sample.
      const q: number = 2 - 1.001 * 1.001;
      const error: number = 1 - q * q * q;
      assert.ok(moved.residual !== null &&
        moved.residual < Math.sqrt((1 + error * error) / 2));
      assert.ok(moved.field!.balls[0]!.center[0] > 0);
    }
  });
});
