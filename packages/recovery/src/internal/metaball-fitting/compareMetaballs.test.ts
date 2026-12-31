import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMetaball } from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compareMetaballs } from "./compareMetaballs";

describe("compareMetaballs", () => {
  test("reads each replay mesh once for comparison and indexes only overlapping parts", (): void => {
    for (const count of [2, 4, 8]) {
      const source: IAutoMovieRecoveryMetaball.ISource = {
        source: "tetrahedra", components: [],
        registration: {
          frame: "table", metresPerUnit: 0.001, handedness: "right-handed", uncertainty: [],
          evaluatedPose: "rest", componentPolicy: "all-evaluated",
          sourceToRegistered: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
        },
      };
      const artifact: IAutoMovieRecoveryMetaball = {
        source: source.source, registration: source.registration, version: 1, units: "m",
        policy: {
          toleranceMm: 1, maxElements: 2, maxIterations: 8, maxSamples: 8,
          exactCoordinateAliases: false, sourceOrientationSign: 1,
        },
        parts: [],
      };
      const replay: IAutoMovieRecoveryMetaball.IReplay = { artifact, parts: [] };
      const triangles: AutoMovieVector3Tuple[] = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]];
      const buffers: number[][] = [];
      let reads: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const x: number = i * 2;
        const id: string = String(i);
        const vertices: AutoMovieVector3Tuple[] = [[x, 0, 0], [x + 1, 0, 0], [x, 1, 0], [x, 0, 1]];
        source.components.push({
          id, triangles,
          vertices: vertices.map(([a, b, c]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [a * 1000, b * 1000, c * 1000]),
        });
        const positions: number[] = vertices.flat();
        buffers.push(positions);
        const mesh: IAutoMovieMesh = {
          get positions(): number[] {
            ++reads;
            return positions;
          },
          indices: triangles.flat(), normals: null, skin: null, uvs: null,
        };
        artifact.parts.push({
          id, termination: "tolerance", coverage: 1, iterations: 1, residual: 0,
          diagnostics: [], field: { version: 1, balls: [] },
        });
        replay.parts.push({ id, mesh, extraction: [], extractionResidual: null });
      }
      const apart: ReturnType<typeof compareMetaballs> = compareMetaballs(source, replay, 1);
      assert.ok(apart.success);
      for (const row of apart.value) assert.deepEqual(row.topology, []);
      assert.equal(reads, count);
      // A tolerance without a meaning is taken as one millimetre and named.
      const assumed: ReturnType<typeof compareMetaballs> = compareMetaballs(source, replay, 0);
      assert.deepEqual(assumed.value, apart.value);
      assert.ok(assumed.warnings?.some(({ reason }): boolean => reason.startsWith("$input.toleranceMm is 0.")));
      for (let i: number = 0; i < count; ++i)
        for (let j: number = 0; j < 12; ++j)
          buffers[i]![j] = buffers[i]![j]! - (j % 3 === 0 ? 2 * i : 0) + i / 32;
      reads = 0;
      const overlap: ReturnType<typeof compareMetaballs> = compareMetaballs(source, replay, 1);
      assert.ok(overlap.success);
      for (const row of overlap.value)
        assert.deepEqual(row.topology, artifact.parts
          .filter((p: IAutoMovieRecoveryMetaball.IPart): boolean => p.id !== row.id)
          .map((p: IAutoMovieRecoveryMetaball.IPart): string => "Intersects " + p.id));
      // Reading the flat buffer, admitting XYZ, copying and recording length.
      assert.ok(reads <= 5 * count);
      if (count !== 2) continue;
      // Equal Z bounds meet at a plane. The second tetrahedron points down
      // with its base inside the first base, a strict coplanar overlap.
      buffers[1]!.splice(0, 12,
        0.1, 0.1, 0, 0.1, 0.3, 0, 0.3, 0.1, 0, 0.1, 0.1, -1);
      const coplanar: ReturnType<typeof compareMetaballs> = compareMetaballs(source, replay, 1);
      assert.ok(coplanar.success);
      assert.deepEqual(coplanar.value[0]!.topology, ["Intersects 1"]);
      assert.deepEqual(coplanar.value[1]!.topology, ["Intersects 0"]);
    }
  });
});
