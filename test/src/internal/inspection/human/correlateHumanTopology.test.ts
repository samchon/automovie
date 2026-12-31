import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanInspectionView } from "./IHumanInspectionView";
import type { IHumanTopologySource } from "./IHumanTopologySource";
import { correlateHumanTopology } from "./correlateHumanTopology";

const view: IHumanInspectionView = {
  subject: "sample.shape", view: "front", direction: "front", region: "body", pass: "mask",
  pose: "rest", width: 5, height: 5, projectionKey: "orthographic", metresPerPixel: 0.001,
  sha256: "a".repeat(64), landmarks: {},
};
const observations = {
  islands: [{ x: 1, y: 1, width: 3, height: 3, area: 8, touchesEdge: false }],
  holes: [{ x: 2, y: 2, width: 1, height: 1, area: 1, touchesEdge: false }],
};
const mesh: IAutoMovieMesh = {
  positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
  indices: [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3],
  normals: null, skin: null, uvs: null,
};
const labels = Int32Array.of(
  0, 0, 0, 0, 0,
  0, 1, 1, 1, 0,
  0, 1, -1, 1, 0,
  0, 1, 1, 1, 0,
  0, 0, 0, 0, 0,
);
const source: IHumanTopologySource = { view, mesh, mask: "silhouette", labels };
const opening = {
  type: "opening", x: 2, y: 2, name: "interdigital gap",
  source: "same-camera gap annotation", borderingFaces: [0, 2],
} as const;

test("an enclosed background pixel alone cannot diagnose a mesh opening", () => {
  const missing = correlateHumanTopology(view, observations);
  assert.equal(missing.mesh, null);
  assert.deepEqual(missing.missing, ["source mesh"]);
  const result = correlateHumanTopology(view, observations, { ...source, witnesses: [opening] });
  assert.equal(result.mesh!.components, 1);
  assert.equal(result.mesh!.welded.watertight, true);
  assert.deepEqual(result.mesh!.indexed, { open: 0, inconsistent: 0, "non-manifold": 0 });
  assert.deepEqual(result.findings[1]!.evidence, [opening]);
  assert.deepEqual(result.findings[0]!.evidence, []);
  assert.ok(result.findings[0]!.missing.length);
});

test("mismatched capture, label population and clipped boxes cannot localize an opening", () => {
  for (const change of [{ subject: "other" }, { projectionKey: "elsewhere" }, { pose: "flex" },
    { sha256: "b".repeat(64) }, { width: 4 }, { pass: "normal" }]) {
    const report = correlateHumanTopology({ ...view, ...change }, observations, source);
    assert.equal(report.mesh, null);
    assert.ok(report.missing.length);
  }
  const stale = labels.slice();
  stale[12] = 1;
  const result = correlateHumanTopology(view, observations, { ...source, labels: stale, witnesses: [opening] });
  assert.ok(result.mesh && result.missing.length);
  assert.deepEqual(result.findings[1]!.evidence, []);
  const crop = correlateHumanTopology(view, {
    islands: [], holes: [{ ...observations.holes[0]!, x: 0, touchesEdge: true }],
  }, { ...source, labels: new Int32Array(25).fill(-1, 10, 11), witnesses: [{ ...opening, x: 0 }] });
  assert.deepEqual(crop.findings[0]!.evidence, []);
  assert.ok(crop.findings[0]!.missing.includes("unclipped component"));
});

test("ordered face depths explain a part mask gap only at its recorded pixel", () => {
  const hidden = {
    type: "occlusion", x: 2, y: 2, source: "recorded face depth layers",
    visibleFace: 1, hiddenFace: 3, visibleDepth: 1, hiddenDepth: 2,
  } as const;
  const result = correlateHumanTopology(view, observations, {
    ...source, mask: "part", witnesses: [hidden, { ...hidden, visibleDepth: 2 }, { ...hidden, hiddenFace: 9 }],
  });
  assert.deepEqual(result.findings[1]!.evidence, [hidden]);
  assert.ok(result.findings[1]!.missing.length);
  const whole = correlateHumanTopology(view, observations, { ...source, witnesses: [hidden] });
  assert.deepEqual(whole.findings[1]!.evidence, []);
});

test("a reversed face is reported independently of closure and only linked to an incident sample", () => {
  const reversed = { ...mesh, indices: [0, 1, 2, 0, 1, 3, 1, 2, 3, 2, 0, 3] };
  const edge = { type: "edge", face: 0, vertices: [0, 1], x: 1, y: 1, source: "projected edge" } as const;
  const result = correlateHumanTopology(view, observations, {
    ...source, mesh: reversed, witnesses: [edge, { ...edge, face: 2 }, opening],
  });
  assert.equal(result.mesh!.welded.watertight, true);
  assert.equal(result.mesh!.welded.inconsistent, 3);
  assert.equal(result.mesh!.indexed.inconsistent, 3);
  assert.deepEqual(result.findings[0]!.evidence, [{ ...edge, defect: "inconsistent" }]);
  assert.deepEqual(result.findings[1]!.evidence, [opening]);
});

test("opposed coincident sheets retain distinct indexed components and edges", () => {
  const sheets = {
    ...mesh, positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2, 5, 4, 3],
  };
  const result = correlateHumanTopology(view, { islands: [], holes: [] }, {
    view, mesh: sheets, mask: "silhouette",
  });
  assert.equal(result.mesh!.components, 2);
  assert.equal(result.mesh!.indexed.open, 6);
  assert.equal(result.mesh!.welded.boundaryEdges, 0);
  assert.deepEqual(result.findings, []);
});
