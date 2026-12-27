import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartCutsSubdivide,
  IAutoMovieRecoveryIndexedCrease,
  IAutoMovieRecoveryObservedMeshTopology,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { inspectRecoveryFeatureChartTopology } from "./inspectRecoveryFeatureChartTopology";
import { subdivideRecoveryFeatureChartCuts } from "./subdivideRecoveryFeatureChartCuts";

describe("subdivideRecoveryFeatureChartCuts", (): void => {
  function fail(reason: string): never {
    throw new Error(reason);
  }
  function lex(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const analyze = inspectRecoveryFeatureChartTopology(fail);
  /** Two unit squares sharing the crease 1-4, here declared colliding. */
  const strip: IAutoMovieRecoveryFeatureChartCuts.IInput = {
    verticesMm: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]],
    triangles: [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]],
    physicalKeys: ["p0", "p1", "p2", "p3", "p4", "p5"],
    occurrenceKeys: ["o0", "o1", "o2", "o3", "o4", "o5"],
    triangleSourceFaces: [10, 11, 12, 13],
    featureEdges: [],
  };
  const crease: IAutoMovieRecoveryIndexedCrease = { a: 1, b: 4, sourceEdge: "crease", sourceFaces: [10, 13], angleDegrees: 90 };
  const source: IAutoMovieRecoveryObservedMeshTopology = analyze(strip.verticesMm, strip.triangles);
  function subdivide(
    input: IAutoMovieRecoveryFeatureChartCuts.IInput,
    collisions: number[],
  ): IAutoMovieRecoveryFeatureChartCutsSubdivide.IResult {
    const positions: Map<string, Readonly<AutoMovieVector3Tuple>> = new Map(
      input.physicalKeys.map((key: string, i: number): [string, Readonly<AutoMovieVector3Tuple>] => [key, input.verticesMm[i]]),
    );
    return subdivideRecoveryFeatureChartCuts(input, source, new Map([[keyRecoveryMeshEdge(1, 4), crease]]), new Set(collisions), positions, analyze, fail, lex);
  }

  test("leaves a source without collisions unchanged", (): void => {
    const plain = subdivide(strip, []);
    assert.equal(plain.subdivided, source);
    assert.deepEqual([plain.triangles, plain.owners, plain.parents], [strip.triangles, [10, 11, 12, 13], [0, 1, 2, 3]]);
    assert.deepEqual([...plain.expanded], [[keyRecoveryMeshEdge(1, 4), crease]]);
    assert.deepEqual([plain.insertions, plain.diagnostics, plain.observationDisplacementUpperMm], [[], [], 0]);
  });

  test("splits both incident triangles at the exact midpoint of a colliding crease", (): void => {
    const split = subdivide(strip, [keyRecoveryMeshEdge(1, 4)]);
    // The midpoint (1, 1/2, 0) is exact, so its rounding bound is zero.
    assert.deepEqual(split.vertices[6], [1, 0.5, 0]);
    assert.deepEqual(split.insertions, [
      { edgeKeys: ["p1", "p4"], fractionFromFirst: 0.5, key: 'feature-midpoint:["crease","p1","p4"]', pointMm: [1, 0.5, 0] },
    ]);
    assert.deepEqual([split.physical[6], split.occurrences[6]], ['feature-midpoint:["crease","p1","p4"]', 'feature-midpoint-occurrence:["crease","o1","o4"]']);
    assert.deepEqual(split.triangles, [[1, 6, 0], [6, 4, 0], [0, 4, 3], [1, 2, 5], [4, 6, 5], [6, 1, 5]]);
    assert.deepEqual([split.owners, split.parents], [[10, 10, 11, 12, 13, 13], [0, 0, 1, 2, 3, 3]]);
    assert.deepEqual([...split.expanded], [[keyRecoveryMeshEdge(1, 6), { ...crease, b: 6 }], [keyRecoveryMeshEdge(4, 6), { ...crease, a: 6 }]]);
    assert.equal(split.observationDisplacementUpperMm, 0);
    // Halving a triangle on a median keeps each area exactly, so only the rounding record remains.
    assert.equal(split.diagnostics.length, 1);
    const [diagnostic] = split.diagnostics;
    assert.ok(diagnostic.startsWith("midpoint-rounding:"));
    assert.deepEqual(JSON.parse(diagnostic.slice("midpoint-rounding:".length)), {
      key: 'feature-midpoint:["crease","p1","p4"]',
      coordinateUpperMm: [0, 0, 0],
      positionNormUpperMm: 0,
    });
  });

  test("refuses a midpoint that rounds onto an endpoint", (): void => {
    // 1 + 2^-53 lies halfway between 1 and its successor and rounds to even, back onto 1.
    const near: Readonly<AutoMovieVector3Tuple>[] = strip.verticesMm.map(
      (p: Readonly<AutoMovieVector3Tuple>, i: number): Readonly<AutoMovieVector3Tuple> => (i === 4 ? [1 + Number.EPSILON, 0, 0] : p),
    );
    assert.throws(() => subdivide({ ...strip, verticesMm: near }, [keyRecoveryMeshEdge(1, 4)]), /collapses to an endpoint/u);
  });
});
