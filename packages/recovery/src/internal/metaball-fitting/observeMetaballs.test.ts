import type {
  AutoMovieVector3Tuple as Point,
  IAutoMovieRecoveryMetaball as Artifact,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieRecoveryObservation as Observation,
  AutoMovieRecoveryReconstruction as Reconstruction,
} from "../../index";
import { createMetaballSource } from "../test/createMetaballSource";

const policy: Artifact.IPolicy = {
  exactCoordinateAliases: false, sourceOrientationSign: 1, toleranceMm: 4,
  maxElements: 4, maxIterations: 24, maxSamples: 128,
};

describe("observeMetaballs", () => {
  test("recovers translated spheres at two scales without depending on face density", () => {
    for (const r of [25, 50]) {
      const source: Artifact.ISource = createMetaballSource(r, 152);
      const part: Artifact.IComponent = source.components[0]!;
      // Split one face into three without changing its plane or its boundary.
      const [a, b, c] = part.triangles.pop()!;
      const center: Point = [0, 0, 0];
      for (const j of [a, b, c])
        for (let d: number = 0; d < 3; ++d)
          center[d] = center[d]! + part.verticesMm[j]![d]! / 3;
      const i: number = part.verticesMm.push(center) - 1;
      part.triangles.push([a, b, i], [b, c, i], [c, a, i]);
      const before: string = JSON.stringify(source);
      const outcome: IAutoMovieRecoveryResult<Artifact> = Observation.observeMetaballs(source, policy);
      assert.ok(outcome.success && outcome.type === "complete");
      assert.equal(JSON.stringify(source), before);
      const json: string = JSON.stringify(outcome.value);
      assert.equal(json, JSON.stringify(Observation.observeMetaballs(source, policy).value));
      assert.ok(!json.includes("triangles") && !json.includes("verticesMm"));
      const replay: IAutoMovieRecoveryResult<Artifact.IReplay> =
        Reconstruction.reconstructMetaballs(json, { spacing: r / 6000 });
      assert.ok(replay.value);
      assert.equal(replay.value.artifact.registration.sourceToRegistered[12], 152);
      const mesh = replay.value.parts[0]!.mesh;
      assert.ok(mesh?.indices?.length && mesh.normals);
      // Two octahedron refinements leave a 5.72% radial sag at face centres.
      // Allow an additional 3% for interpolation on the r/6 grid.
      for (let j: number = 0; j < mesh.positions.length; j += 3) {
        const p: Point = [
          mesh.positions[j]! - 0.152, mesh.positions[j + 1]!, mesh.positions[j + 2]!,
        ];
        assert.ok(Math.abs(1000 * Math.hypot(...p) - r) < r * 0.09);
        assert.ok(p[0] * mesh.normals[j]! + p[1] * mesh.normals[j + 1]! +
          p[2] * mesh.normals[j + 2]! > 0);
      }
    }
  });

  test("grows new supports for a blended pair and reports a restricted fit", () => {
    const pair: Artifact.ISource = createMetaballSource(50, 0, true);
    const single = Observation.observeMetaballs(pair, {
      ...policy, maxElements: 1, maxIterations: 1,
    });
    assert.ok(single.success && single.type === "partial");
    assert.equal(single.value.parts[0]!.termination, "iteration-limit");
    assert.ok(single.value.parts[0]!.coverage < 1);
    const result = Observation.observeMetaballs(pair, policy);
    assert.ok(result.success);
    const part: Artifact.IPart = result.value.parts[0]!;
    assert.ok(part.field && part.field.balls.length > 1);
    assert.ok(Number.isFinite(part.residual));
    assert.ok(part.iterations <= policy.maxIterations);
    const replay = Reconstruction.reconstructMetaballs(JSON.stringify(single.value), { spacing: 0.009 });
    assert.equal(replay.type, "partial");
    assert.ok(replay.value);
    const comparison = Reconstruction.compareMetaballs(pair, replay.value, 4);
    assert.ok(comparison.success && comparison.type === "partial");
    assert.ok(comparison.value[0]!.sourceToMesh!.uncoveredMm2 > 0);
  });

  test("rejects invalid geometry while retaining other IDs and exact aliases", () => {
    const source: Artifact.ISource = createMetaballSource();
    const part: Artifact.IComponent = source.components[0]!;
    const vertex: number = part.triangles[0]![0];
    part.triangles[0]![0] = part.verticesMm.push([...part.verticesMm[vertex]!]) - 1;
    assert.equal(Observation.observeMetaballs(source, policy).type, "refused");
    const aliases: Artifact.IPolicy = { ...policy, exactCoordinateAliases: true };
    assert.equal(Observation.observeMetaballs(source, aliases).type, "complete");
    const other: Artifact.IComponent = createMetaballSource(50, 200).components[0]!;
    other.id = "cap";
    source.components.push(other);
    for (const invalid of [
      (): void => { part.triangles[0]!.reverse(); },
      (): void => { part.triangles.push(part.triangles[1]!); },
      (): void => { part.triangles[0]![0] = -1; },
      (): void => {
        const [a, b] = part.triangles[0]!;
        part.verticesMm[a] = [...part.verticesMm[b]!];
      },
      // Drive the north pole through a face of the opposite hemisphere.
      (): void => { part.verticesMm[4] = [4, 7, -75]; },
    ]) {
      const original: Artifact.IComponent = structuredClone(part);
      invalid();
      const result = Observation.observeMetaballs(source, aliases);
      assert.ok(result.success && result.type === "partial");
      assert.equal(result.value.parts[0]!.termination, "invalid");
      assert.equal(result.value.parts[1]!.id, "cap");
      assert.ok(result.value.parts[1]!.field);
      Object.assign(part, original);
    }
    for (const t of part.triangles) t.reverse();
    source.components.pop();
    assert.equal(Observation.observeMetaballs(source, aliases).type, "refused");
    assert.equal(Observation.observeMetaballs(source, { ...aliases, sourceOrientationSign: -1 }).type, "complete");
  });

  test("retains a cancellation checkpoint and distinguishes probe failure", () => {
    const source: Artifact.ISource = createMetaballSource();
    let polls: number = 0;
    const result = Observation.observeMetaballs(source, policy, { cancelled: () => ++polls === 2 });
    assert.equal(result.type, "cancelled");
    assert.ok(result.value?.parts[0]!.field);
    assert.equal(Reconstruction.reconstructMetaballs(JSON.stringify(result.value), { spacing: 0.01 }).type,
      "cancelled");
    assert.equal(Observation.observeMetaballs(source, policy, {
      cancelled: () => { throw new Error("caller"); },
    }).type, "failed");
  });
});
