import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryResult,
} from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryReconstruction,
} from "../../index";
import { createMetaballSource } from "../test/createMetaballSource";

const policy: IAutoMovieRecoveryMetaball.IPolicy = {
  exactCoordinateAliases: false, sourceOrientationSign: 1, toleranceMm: 4,
  maxElements: 4, maxIterations: 24, maxSamples: 128,
};

describe("observeMetaballs", () => {
  test("recovers translated spheres at two scales without depending on face density", () => {
    for (const r of [25, 50]) {
      const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource(r, 152);
      const part: IAutoMovieRecoveryMetaball.IComponent = source.components[0]!;
      // Split one face into three without changing its plane or its boundary.
      const [a, b, c] = part.triangles.pop()!;
      const center: AutoMovieVector3Tuple = [0, 0, 0];
      for (const j of [a, b, c])
        for (let d: number = 0; d < 3; ++d)
          center[d] = center[d]! + part.vertices[j]![d]! / 3;
      const i: number = part.vertices.push(center) - 1;
      part.triangles.push([a, b, i], [b, c, i], [c, a, i]);
      const before: string = JSON.stringify(source);
      const outcome: IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball> = AutoMovieRecoveryObservation.observeMetaballs(source, policy);
      assert.ok(outcome.success && outcome.type === "complete");
      assert.equal(JSON.stringify(source), before);
      const json: string = JSON.stringify(outcome.value);
      assert.equal(json, JSON.stringify(AutoMovieRecoveryObservation.observeMetaballs(source, policy).value));
      assert.ok(!json.includes("triangles") && !json.includes("vertices"));
      const replay: IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IReplay> =
        AutoMovieRecoveryReconstruction.reconstructMetaballs(json, { spacing: r / 6000 });
      assert.ok(replay.value);
      assert.equal(replay.value.artifact.registration.sourceToRegistered[12], 152);
      const mesh = replay.value.parts[0]!.mesh;
      assert.ok(mesh?.indices?.length && mesh.normals);
      // Two octahedron refinements leave a 5.72% radial sag at face centres.
      // Allow an additional 3% for interpolation on the r/6 grid.
      for (let j: number = 0; j < mesh.positions.length; j += 3) {
        const p: AutoMovieVector3Tuple = [
          mesh.positions[j]! - 0.152, mesh.positions[j + 1]!, mesh.positions[j + 2]!,
        ];
        assert.ok(Math.abs(1000 * Math.hypot(...p) - r) < r * 0.09);
        assert.ok(p[0] * mesh.normals[j]! + p[1] * mesh.normals[j + 1]! +
          p[2] * mesh.normals[j + 2]! > 0);
      }
    }
  });

  test("fits the same field to one surface in millimetres, inches and metres", () => {
    const reference = AutoMovieRecoveryObservation.observeMetaballs(createMetaballSource(), policy);
    assert.ok(reference.success && reference.type === "complete");
    const expected = reference.value.parts[0]!.field!.balls;
    for (const metresPerUnit of [0.0254, 1]) {
      const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
      source.registration.metresPerUnit = metresPerUnit;
      const part: IAutoMovieRecoveryMetaball.IComponent = source.components[0]!;
      part.vertices = part.vertices.map(
        ([x, y, z]): AutoMovieVector3Tuple => [x * 0.001 / metresPerUnit, y * 0.001 / metresPerUnit, z * 0.001 / metresPerUnit],
      );
      const result = AutoMovieRecoveryObservation.observeMetaballs(source, policy);
      assert.ok(result.success && result.type === "complete");
      const balls = result.value.parts[0]!.field!.balls;
      assert.equal(balls.length, expected.length);
      for (const [index, { center, radius }] of expected.entries()) {
        // The fit itself ends within the declared 4 mm of the surface.
        assert.ok(Math.abs(balls[index]!.radius - radius) <= 0.004);
        for (const axis of [0, 1, 2] as const)
          assert.ok(Math.abs(balls[index]!.center[axis] - center[axis]) <= 0.004);
      }
    }
    // A unit without a length is read as millimetres and named.
    const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
    source.registration.metresPerUnit = 0;
    const assumed = AutoMovieRecoveryObservation.observeMetaballs(source, policy);
    assert.ok(assumed.success && assumed.type === "partial");
    assert.deepEqual(assumed.value, reference.value);
    assert.ok(assumed.warnings?.some(({ reason }): boolean => reason.startsWith("registration.metresPerUnit is 0.")));
  });

  test("grows new supports for a blended pair and reports a restricted fit", () => {
    const pair: IAutoMovieRecoveryMetaball.ISource = createMetaballSource(50, 0, true);
    const single = AutoMovieRecoveryObservation.observeMetaballs(pair, {
      ...policy, maxElements: 1, maxIterations: 1,
    });
    assert.ok(single.success && single.type === "partial");
    assert.equal(single.value.parts[0]!.termination, "iteration-limit");
    assert.ok(single.value.parts[0]!.coverage < 1);
    const result = AutoMovieRecoveryObservation.observeMetaballs(pair, policy);
    assert.ok(result.success);
    const part: IAutoMovieRecoveryMetaball.IPart = result.value.parts[0]!;
    assert.ok(part.field && part.field.balls.length > 1);
    // A weighted RMS cannot exceed the largest error from the unit surface.
    const peak = part.field.balls.reduce((sum, ball) => sum + ball.strength, 0);
    assert.ok(part.residual !== null && part.residual >= 0);
    assert.ok(part.residual <= Math.max(1, peak - 1));
    assert.ok(part.iterations <= policy.maxIterations);
    const replay = AutoMovieRecoveryReconstruction.reconstructMetaballs(JSON.stringify(single.value), { spacing: 0.009 });
    assert.equal(replay.type, "partial");
    assert.ok(replay.value);
    const comparison = AutoMovieRecoveryReconstruction.compareMetaballs(pair, replay.value, 4);
    assert.ok(comparison.success && comparison.type === "partial");
    assert.ok(comparison.value[0]!.sourceToMesh!.uncoveredMm2 > 0);
  });

  test("keeps a stated hardness in the record and fits one that shows no surface", () => {
    const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
    const stated = AutoMovieRecoveryObservation.observeMetaballs(source, { ...policy, hardness: 8 });
    assert.ok(stated.success && stated.type === "complete");
    assert.equal(stated.value.policy.hardness, 8);
    assert.deepEqual(stated.value.parts[0]!.field!.balls.map((ball) => ball.strength), [8]);
    const replay = AutoMovieRecoveryReconstruction.reconstructMetaballs(JSON.stringify(stated.value), { spacing: 0.01 });
    assert.equal(replay.value!.artifact.policy.hardness, 8);
    const hollow = AutoMovieRecoveryObservation.observeMetaballs(source, { ...policy, hardness: 1 });
    assert.ok(hollow.success && hollow.type === "partial");
    assert.ok(!("hardness" in hollow.value.policy));
    assert.ok(hollow.value.parts[0]!.field!.balls.every((ball) => ball.strength > 1));
    assert.ok(hollow.warnings!.some((warning) => JSON.stringify(warning).includes("hardness of 1")));
  });

  test("fits a faulty surface, names each fault and joins exact aliases", () => {
    const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
    const part: IAutoMovieRecoveryMetaball.IComponent = source.components[0]!;
    const vertex: number = part.triangles[0]![0];
    part.triangles[0]![0] = part.vertices.push([...part.vertices[vertex]!]) - 1;
    // The torn corner opens its two edges on both sides.
    const torn = AutoMovieRecoveryObservation.observeMetaballs(source, policy);
    assert.ok(torn.success && torn.type === "partial");
    assert.ok(torn.value.parts[0]!.field);
    assert.ok(torn.value.parts[0]!.diagnostics.includes("Open edges: 4."));
    const aliases: IAutoMovieRecoveryMetaball.IPolicy = { ...policy, exactCoordinateAliases: true };
    assert.equal(AutoMovieRecoveryObservation.observeMetaballs(source, aliases).type, "complete");
    const other: IAutoMovieRecoveryMetaball.IComponent = createMetaballSource(50, 200).components[0]!;
    other.id = "cap";
    source.components.push(other);
    for (const [invalid, expected] of [
      [(): void => { part.triangles[0]!.reverse(); }, "Edges with inconsistent winding: 3."],
      [(): void => { part.triangles.push(part.triangles[1]!); }, "Edges shared by more than two triangles: 3."],
      [(): void => { part.triangles[0]![0] = -1; }, "Triangles left out for a missing or repeated corner: 1."],
      [(): void => {
        const [a, b] = part.triangles[0]!;
        part.vertices[a] = [...part.vertices[b]!];
      }, "Triangles left out for a missing or repeated corner: 1."],
      // Drive the north pole through a face of the opposite hemisphere.
      [(): void => { part.vertices[4] = [4, 7, -75]; }, "Self-crossing surface."],
    ] as const) {
      const original: IAutoMovieRecoveryMetaball.IComponent = structuredClone(part);
      invalid();
      const result = AutoMovieRecoveryObservation.observeMetaballs(source, aliases);
      assert.ok(result.success && result.type === "partial");
      assert.ok(result.value.parts[0]!.field, expected);
      assert.ok(result.value.parts[0]!.diagnostics.includes(expected), expected);
      assert.equal(result.value.parts[1]!.id, "cap");
      assert.ok(result.value.parts[1]!.field);
      Object.assign(part, original);
    }
    source.components.pop();
    const outward = AutoMovieRecoveryObservation.observeMetaballs(source, aliases);
    for (const t of part.triangles) t.reverse();
    const inward = AutoMovieRecoveryObservation.observeMetaballs(source, aliases);
    assert.ok(outward.success && inward.success && inward.type === "partial");
    assert.equal(inward.value.parts[0]!.termination, outward.value.parts[0]!.termination);
    assert.equal(inward.value.parts[0]!.field!.balls.length, outward.value.parts[0]!.field!.balls.length);
    assert.deepEqual(inward.value.parts[0]!.diagnostics, ["The surface pointed inward and was turned."]);
    assert.equal(AutoMovieRecoveryObservation.observeMetaballs(source, { ...aliases, sourceOrientationSign: -1 }).type, "complete");
    // Without a triangle that has an area nothing can be fitted.
    part.triangles = [[0, 0, 1], [0, 1, part.vertices.length]];
    const empty = AutoMovieRecoveryObservation.observeMetaballs(source, aliases);
    assert.ok(empty.type === "refused" && empty.value === null);
  });

  test("fits components without a name of their own and compares them with their source", () => {
    const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
    source.components.push(createMetaballSource(50, 200).components[0]!);
    source.registration.frame = " ";
    const result = AutoMovieRecoveryObservation.observeMetaballs(source, policy);
    assert.ok(result.success && result.type === "partial");
    assert.deepEqual(result.value.parts.map((p) => p.id), ["body", "part-1"]);
    assert.equal(result.value.registration.frame, "unnamed-frame");
    const replay = AutoMovieRecoveryReconstruction.reconstructMetaballs(JSON.stringify(result.value), { spacing: 0.01 });
    assert.ok(replay.success && replay.type === "complete");
    const comparison = AutoMovieRecoveryReconstruction.compareMetaballs(source, replay.value, 6);
    assert.ok(comparison.success);
    assert.deepEqual(comparison.value.map((row) => [row.id, row.topology]), [["body", []], ["part-1", []]]);
    for (const row of comparison.value) assert.equal(row.sourceToMesh!.uncoveredMm2, 0);
  });

  test("retains a cancellation checkpoint and distinguishes probe failure", () => {
    const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
    let polls: number = 0;
    const result = AutoMovieRecoveryObservation.observeMetaballs(source, policy, { cancelled: () => ++polls === 2 });
    assert.equal(result.type, "cancelled");
    assert.ok(result.value?.parts[0]!.field);
    assert.equal(AutoMovieRecoveryReconstruction.reconstructMetaballs(JSON.stringify(result.value), { spacing: 0.01 }).type,
      "cancelled");
    assert.equal(AutoMovieRecoveryObservation.observeMetaballs(source, policy, {
      cancelled: () => { throw new Error("caller"); },
    }).type, "failed");
  });
});
