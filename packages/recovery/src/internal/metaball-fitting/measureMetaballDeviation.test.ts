import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple as Point,
  IAutoMovieRecoveryMetaball as Artifact,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballFace } from "./IMetaballFace";
import type { IMetaballSurface } from "./IMetaballSurface";
import { measureMetaballDeviation } from "./measureMetaballDeviation";

describe("measureMetaballDeviation", (): void => {
  test("visits six probes per face using one point and weights quantiles by area", (): void => {
    for (const count of [2, 5, 16]) {
      const identities: Set<Point> = new Set();
      const samples: number[] = [];
      const faces: IMetaballFace[] = Array.from({ length: count },
        (_: unknown, index: number): IMetaballFace => {
          const x: number = index === count - 1 ? 1 : 2;
          const height: number = index === count - 1 ? 24 * (count - 1) : 1;
          return {
            a: [x, 0, 0], b: [x, 2, 0], c: [x, 0, height],
            centroid: [x, 2 / 3, height / 3], normal: [1, 0, 0], area: height,
          };
        });
      const source: Pick<IMetaballSurface, "faces" | "area"> = {
        faces, area: 25 * (count - 1),
      };
      const target: Pick<IMetaballSurface, "distance"> = {
        distance(point: Point): number {
          identities.add(point);
          samples.push(point[0]);
          return point[0];
        },
      };
      const result: Artifact.IDeviation | null = measureMetaballDeviation(source, target, 1500);
      assert.ok(result);
      assert.equal(identities.size, 1);
      assert.equal(samples.length, 6 * count);
      assert.equal(result.p95Mm, 1000);
      assert.equal(result.maximumMm, 2000);
      assert.ok(nclose(result.uncoveredMm2, 1e6 * (count - 1), 1e-6));
      assert.ok(nclose(result.rmsMm!, Math.sqrt(1.12e6), 1e-9));
      assert.equal(measureMetaballDeviation(source, undefined, 1)!.uncoveredMm2, source.area * 1e6);
      assert.equal(samples.length, 6 * count);
    }
  });
});
