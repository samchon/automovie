import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryIndexedCrease, IAutoMovieRecoveryObservedMeshTopology } from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { labelRecoveryFeatureChartFans } from "./labelRecoveryFeatureChartFans";

describe("labelRecoveryFeatureChartFans", (): void => {
  // A fan of three faces around vertex 0: f0=(0,1,2), f1=(0,2,3), f2=(0,3,4).
  // Interior edges 0:2 (f0,f1) and 0:3 (f1,f2); the rim vertices see one face each.
  const triangles: [number, number, number][] = [[0, 1, 2], [0, 2, 3], [0, 3, 4]];
  const keys: string[] = ["hub", "p1", "p2", "p3", "p4"];
  const row = (a: number, b: number, face: number): { a: number; b: number; face: number } => ({ a, b, face });
  const topology: IAutoMovieRecoveryObservedMeshTopology = {
    edges: new Map([
      [keyRecoveryMeshEdge(0, 1), [row(0, 1, 0)]],
      [keyRecoveryMeshEdge(0, 2), [row(2, 0, 0), row(0, 2, 1)]],
      [keyRecoveryMeshEdge(0, 3), [row(3, 0, 1), row(0, 3, 2)]],
      [keyRecoveryMeshEdge(0, 4), [row(4, 0, 2)]],
    ]),
    vertexEdges: [[1, 2, 3, 4].map((rim: number): number => keyRecoveryMeshEdge(0, rim)), [], [], [], []],
    incident: [[0, 1, 2], [0], [0, 1], [1, 2], [2]],
    components: [[0, 1, 2]],
    faceComponent: Int32Array.of(0, 0, 0),
    cycles: [[0, 1, 2, 3, 4]],
    areas: [1, 1, 1],
    normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1]],
  };
  // Face words chosen so face 2 sorts first, then face 1, then face 0.
  const words: string[] = ["c", "b", "a"];
  const fans = labelRecoveryFeatureChartFans(
    (): string[] => words,
    (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0),
  );
  const crease: IAutoMovieRecoveryIndexedCrease = { a: 0, b: 2, sourceEdge: "hub|p2", sourceFaces: [0, 1], angleDegrees: 90 };

  test("labels an uncut fan by the word of its least face", (): void => {
    const labels: Map<number, string>[] = fans(topology, keys, triangles, new Map());
    assert.deepEqual([...labels[0]].sort(), [[0, "a"], [1, "a"], [2, "a"]]);
    assert.deepEqual([...labels[2]].sort(), [[0, "c"], [1, "b"]]);
  });

  test("splits the fan at a declared feature edge into two labelled sectors", (): void => {
    const labels: Map<number, string>[] = fans(topology, keys, triangles, new Map([[keyRecoveryMeshEdge(0, 2), crease]]));
    assert.deepEqual([...labels[0]].sort(), [[0, "c"], [1, "a"], [2, "a"]]);
  });
});
