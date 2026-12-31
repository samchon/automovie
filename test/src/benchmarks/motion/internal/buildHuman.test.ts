import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "vitest";

import { buildHuman } from "./buildHuman.ts";
import { constructionSources } from "./constructionSources.ts";
import { consumeMesh } from "./consumeMesh.ts";
import { verifySeekOrder } from "./verifySeekOrder.ts";

test("construction consumes every component only after materialization and compiler closure", () => {
  const mesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    input: { waist: 610 },
    boundaries: { jaw: Int32Array.of(0, 1, 2) },
    diagnostics: [
      { node: "jaw", contract: "width", detail: "first" },
      { node: "jaw", contract: "width", detail: "second" },
    ],
  };
  const phases: string[] = [];
  const edits: number[] = [];
  const build = buildHuman(<Module>(name: string): Module => {
    phases.push(name);
    return {
      inspectHumanStageMesh(stage: string, surface: unknown) {
        assert.equal(stage, "sealedTrimmed");
        assert.equal(surface, mesh);
        assert.equal(phases.at(-1), "inspect");
        return { vertices: 3, triangles: 1, findings: [{ kind: "openEdge" }] };
      },
      profileHumanConstruction(_: unknown, mark: (phase: string) => void, added: number) {
        edits.push(added);
        mark("preparation");
        mark("materialized");
        phases.push("closed");
        return mesh;
      },
    } as Module;
  }, (phase) => phases.push(phase));
  const result = build();
  assert.deepEqual(phases, [
    "@automovie/compiler", "@automovie/human", "preparation", "materialized", "closed", "consume", "inspect", "complete",
  ]);
  build();
  assert.deepEqual(edits, [0, 1], "a later call must construct another input");
  assert.equal(phases.filter((phase) => phase === "preparation").length, 2);
  assert.deepEqual([result.vertices, result.triangles, result.normals], [3, 1, 3]);
  const { inspection, ...consumed } = result;
  assert.deepEqual(consumeMesh(mesh), consumed);
  assert.deepEqual(inspection.findings, [{ kind: "openEdge" }]);
  assert.deepEqual(result.diagnostics, mesh.diagnostics);
  assert.notEqual(consumeMesh({ ...mesh, input: { waist: 611 } }).inputHash, result.inputHash);
  assert.notEqual(consumeMesh({ ...mesh, boundaries: { jaw: Int32Array.of(0, 2, 1) } }).boundaryHash,
    result.boundaryHash);
  assert.notEqual(consumeMesh({ ...mesh, openBoundaries: new Set(["jaw"]) }).boundaryHash, result.boundaryHash);
  assert.throws(() => consumeMesh({ ...mesh, boundaries: { jaw: Int32Array.of(0, 1, 3) } }), /boundary index/u);
  for (const key of ["positions", "indices", "normals"] as const) {
    const changed = [...mesh[key].slice(0, -1), key === "indices" ? 1 : 0.5];
    assert.notEqual(consumeMesh({ ...mesh, [key]: changed }).digest, result.digest);
  }
  assert.throws(() => consumeMesh({ ...mesh, indices: [0, 1, 3] }), /index/u);
  assert.throws(() => consumeMesh({ ...mesh, normals: mesh.normals.map(() => NaN) }), /finite/u);
});

test("construction counts the assembly only in the diagnostic bundle", () => {
  const file = "packages/geometry/src/internal/loft-solid/composeLoftNodes.ts";
  const source = readFileSync(resolve(__dirname, "../../../../..", file), "utf8");
  assert.equal(constructionSources(false)(file, source), source);
  const marked = constructionSources(true)(file, source);
  assert.match(marked, /\+\+counts\[type\]/u);
  assert.match(marked, /counts\.placements \+= stands\.length/u);
  assert.match(marked, /built: solids\.size/u);
  assert.throws(() => constructionSources(true)(file, source + source), /ambiguous/u);
});

test("seek attribution preserves all forward, shuffled and repeated reverse reads", () => {
  const phases: [string, number, number][] = [];
  const times: number[] = [];
  const hash = verifySeekOrder((time) => {
    times.push(time);
    return String(time);
  }, 4, [0, 1, 2, 3, 4], 307, (order, reads) => phases.push([order, reads, times.length]));
  assert.deepEqual(phases, [
    ["forward", 5, 0], ["shuffle", 5, 5], ["reverseRepeated", 10, 10], ["digest", 0, 20],
  ]);
  assert.deepEqual(times.slice(10), [4, 4, 3, 3, 2, 2, 1, 1, 0, 0]);
  assert.equal(hash, verifySeekOrder(String, 4, [], 307));
});
