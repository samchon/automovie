import type {
  IAutoMovieMesh,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryResult,
} from "../contracts";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryReconstruction,
} from "../../index";
import { createMetaballSource } from "../test/createMetaballSource";

function pair(): IAutoMovieRecoveryMetaball.ISource {
  const source: IAutoMovieRecoveryMetaball.ISource = createMetaballSource();
  // The two registered components leave a 0.25 mm gap.
  source.components.push({ ...createMetaballSource(50, 100.25).components[0]!, id: "cap" });
  return source;
}

function fit(source: IAutoMovieRecoveryMetaball.ISource): IAutoMovieRecoveryMetaball {
  const result: IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball> = AutoMovieRecoveryObservation.observeMetaballs(source, {
    exactCoordinateAliases: false, sourceOrientationSign: 1, toleranceMm: 4,
    maxElements: 4, maxIterations: 12, maxSamples: 128,
  });
  assert.ok(result.success && result.type === "complete");
  return result.value;
}

function read(json: string, spacing: number): IAutoMovieRecoveryMetaball.IReplay {
  const replay = AutoMovieRecoveryReconstruction.reconstructMetaballs(json, { spacing });
  assert.ok(replay.success);
  for (const part of replay.value.parts) {
    assert.ok(part.mesh?.indices?.length);
    // Density runs from zero to at most the sum of the strengths. The surface is at one.
    const balls = replay.value.artifact.parts.find(({ id }) => id === part.id)!.field!.balls;
    const peak = balls.reduce((sum, ball) => sum + ball.strength, 0);
    assert.ok(part.extractionResidual !== null && part.extractionResidual >= 0);
    assert.ok(part.extractionResidual <= Math.max(1, peak - 1));
  }
  return replay.value;
}

function bounds(mesh: IAutoMovieMesh): [number, number] {
  const xs: number[] = Array.from(mesh.positions).filter((_, i) => i % 3 === 0);
  return [Math.min(...xs), Math.max(...xs)];
}

describe("reconstructMetaballs", () => {
  // The saved document is the input to replay. Each edit starts from its own copy.
  let saved: string;
  beforeAll(() => {
    saved = JSON.stringify(fit(pair()));
  });

  test("replays the JSON alone at two spacings and changes only the edited part", () => {
    const json = saved;
    const coarse: IAutoMovieRecoveryMetaball.IReplay = read(json, 0.014);
    const fine: IAutoMovieRecoveryMetaball.IReplay = read(json, 0.01);
    for (const [spacing, replay] of [[0.014, coarse], [0.01, fine]] as const) {
      assert.equal(JSON.stringify(read(json, spacing)), JSON.stringify(replay));
      assert.deepEqual(replay.parts.map(p => p.id), ["body", "cap"]);
      assert.ok(bounds(replay.parts[0]!.mesh!)[1] < bounds(replay.parts[1]!.mesh!)[0]);
    }
    assert.ok(fine.parts[0]!.mesh!.indices!.length > coarse.parts[0]!.mesh!.indices!.length);
    const comparison = AutoMovieRecoveryReconstruction.compareMetaballs(pair(), fine, 6);
    assert.ok(comparison.success);
    for (const row of comparison.value) {
      assert.deepEqual(row.topology, []);
      for (const direction of [row.sourceToMesh, row.meshToSource]) {
        assert.ok(direction && direction.areaMm2 > 0 && direction.rmsMm! > 0);
        assert.ok(direction.p95Mm! <= direction.maximumMm! && direction.maximumMm! < 6);
        assert.equal(direction.uncoveredMm2, 0);
      }
    }
    const edit: IAutoMovieRecoveryMetaball = JSON.parse(json);
    edit.parts[0]!.field!.balls[0]!.radius *= 1.35;
    const changed: IAutoMovieRecoveryMetaball.IReplay = read(JSON.stringify(edit), 0.01);
    assert.equal(JSON.stringify(changed.parts[1]), JSON.stringify(fine.parts[1]));
    assert.ok(bounds(changed.parts[0]!.mesh!)[1] > 0.06);
    const overlap = AutoMovieRecoveryReconstruction.compareMetaballs(pair(), changed, 6);
    assert.ok(overlap.success && overlap.type === "partial");
    assert.ok(overlap.value.every(row => row.topology.some(s => s.includes("Intersects"))));
    assert.ok(overlap.value[0]!.meshToSource!.uncoveredMm2 > 0);
  });

  test("reads a document whose registration names millimetres by a word", () => {
    const artifact: IAutoMovieRecoveryMetaball = JSON.parse(saved);
    function named(units: string): string {
      return JSON.stringify({
        ...artifact, registration: { ...artifact.registration, metresPerUnit: undefined, units },
      });
    }
    const current: IAutoMovieRecoveryMetaball.IReplay = read(JSON.stringify(artifact), 0.014);
    const older: IAutoMovieRecoveryMetaball.IReplay = read(named("mm"), 0.014);
    assert.equal(older.artifact.registration.metresPerUnit, 0.001);
    assert.deepEqual(older, current);
    assert.equal(AutoMovieRecoveryReconstruction.reconstructMetaballs(named("inch"), { spacing: 0.014 }).type, "refused");
  });

  test("refuses empty lists but reports missing coefficients when replay meshes survive", () => {
    const source: IAutoMovieRecoveryMetaball.ISource = pair();
    // Exact copies isolate the saved IDs from extraction and sampling errors.
    const replay: IAutoMovieRecoveryMetaball.IReplay = {
      artifact: JSON.parse(saved),
      parts: source.components.map((component: IAutoMovieRecoveryMetaball.IComponent): IAutoMovieRecoveryMetaball.ISurface => ({
        id: component.id,
        mesh: {
          positions: component.vertices.flat().map((mm: number): number => mm / 1000),
          indices: component.triangles.flat(),
          normals: null, uvs: null, skin: null,
        },
        extraction: [], extractionResidual: null,
      })),
    };
    const [body, cap] = replay.artifact.parts;
    assert.ok(body && cap);
    for (const result of [
      AutoMovieRecoveryReconstruction.compareMetaballs({ ...source, components: [] }, replay, 6),
      AutoMovieRecoveryReconstruction.compareMetaballs(source, {
        ...replay, artifact: { ...replay.artifact, parts: [] },
      }, 6),
    ]) {
      assert.ok(!result.success);
      assert.equal(result.type, "refused");
      assert.equal(result.value, null);
      assert.ok(result.errors.length > 0);
    }
    const unresolved: IAutoMovieRecoveryMetaball.IPart = {
      ...cap, field: null, termination: "invalid", coverage: 0, residual: null,
    };
    for (const [parts, expected] of [
      [[cap, body], []],
      [[body], ["Missing saved component."]],
      [[unresolved, body], ["Missing saved field."]],
    ] as const) {
      const result: IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IComparison[]> =
        AutoMovieRecoveryReconstruction.compareMetaballs(source, {
          ...replay, artifact: { ...replay.artifact, parts: [...parts] },
        }, 6);
      assert.ok(result.success);
      assert.equal(result.type, expected.length ? "partial" : "complete");
      const [base, cover] = result.value;
      assert.ok(base && cover);
      assert.equal(base.id, "body");
      assert.deepEqual(base.topology, []);
      assert.equal(cover.id, "cap");
      assert.deepEqual(cover.topology, expected);
      assert.equal(cover.sourceToMesh?.uncoveredMm2, 0);
      assert.equal(cover.meshToSource?.uncoveredMm2, 0);
    }
  });

  test("reports missing parts and added sheets even where another surface is close", () => {
    const source: IAutoMovieRecoveryMetaball.ISource = pair();
    const replay: IAutoMovieRecoveryMetaball.IReplay = read(saved, 0.014);
    const extra: IAutoMovieMesh = replay.parts.pop()!.mesh!;
    const body: IAutoMovieMesh = replay.parts[0]!.mesh!;
    const offset: number = body.positions.length / 3;
    body.positions = [...body.positions, ...extra.positions];
    body.indices = [...body.indices!, ...Array.from(extra.indices!, (i) => i + offset)];
    const result = AutoMovieRecoveryReconstruction.compareMetaballs(source, replay, 4);
    assert.ok(result.success && result.type === "partial");
    assert.ok(result.value[0]!.topology.some(s => s.includes("shell")));
    const missing: IAutoMovieRecoveryMetaball.IDeviation = result.value[1]!.sourceToMesh!;
    assert.equal(missing.uncoveredMm2, missing.areaMm2);
    assert.equal(missing.maximumMm, null);
    assert.equal(result.value[1]!.meshToSource, null);
  });

  test("draws every readable field of a document with malformed parts", () => {
    const artifact: IAutoMovieRecoveryMetaball = JSON.parse(saved);
    const [first, second] = artifact.parts;
    const field = first!.field!;
    const ball = field.balls[0]!;
    const sound: IAutoMovieMesh = read(JSON.stringify(artifact), 0.014).parts[1]!.mesh!;
    function replay(...parts: unknown[]): IAutoMovieRecoveryMetaball.IReplay {
      const result = AutoMovieRecoveryReconstruction.reconstructMetaballs(
        JSON.stringify({ ...artifact, parts: [...parts, second] }), { spacing: 0.014 },
      );
      assert.ok(result.success && result.type === "partial");
      assert.deepEqual(result.value.parts.at(-1)!.mesh, sound);
      return result.value;
    }
    // A repeated or missing name gets a stand-in.
    assert.deepEqual(replay(first, first).artifact.parts.map((p) => p.id), ["body", "part-1", "cap"]);
    assert.equal(replay({ ...first, id: 3 }).parts[0]!.id, "part-0");
    // A wrong fit record does not cost the shape.
    for (const change of [
      { coverage: -1 }, { coverage: "1" }, { residual: false }, { residual: "0" }, { diagnostics: [1] },
      { iterations: 1.5 },
    ]) {
      const result: IAutoMovieRecoveryMetaball.IReplay = replay({ ...first, ...change });
      const part: IAutoMovieRecoveryMetaball.IPart = result.artifact.parts[0]!;
      assert.deepEqual([part.termination, part.residual, part.diagnostics], ["invalid", null, ["Malformed fit record."]]);
      assert.ok(result.parts[0]!.mesh?.indices?.length, JSON.stringify(change));
    }
    // A wrong element is left out, and a field without any other has no surface.
    const doubled: IAutoMovieRecoveryMetaball.IPart = replay({ ...first, field: { ...field, balls: [ball, ball] } }).artifact.parts[0]!;
    assert.deepEqual(doubled.field!.balls, [ball]);
    assert.deepEqual(doubled.diagnostics, ["Malformed or repeated elements left out: 1 of 2."]);
    for (const saved of [
      { ...field, version: 9 },
      ...[
        [{ ...ball, id: null }],
        ...[[0, 0], [0, 0, 0, 0], [0, null, 0], [0, 0, "0"], null].map(center => [{ ...ball, center }]),
        ...[null, "8", true, 0, -1].flatMap(value => [
          [{ ...ball, radius: value }], [{ ...ball, strength: value }],
        ]),
      ].map(balls => ({ ...field, balls })),
    ]) {
      const result: IAutoMovieRecoveryMetaball.IReplay = replay({ ...first, field: saved });
      assert.equal(result.artifact.parts[0]!.termination, "invalid");
      assert.deepEqual([result.artifact.parts[0]!.field, result.parts[0]!.mesh], [null, null], JSON.stringify(saved));
    }
  });

  test("distinguishes exhausted work, cancellation and an unreadable document", () => {
    const json = saved;
    const limited = AutoMovieRecoveryReconstruction.reconstructMetaballs(json, { spacing: 0.01, maxCells: 1 });
    assert.ok(!limited.success && limited.type === "partial");
    assert.ok(limited.value !== null);
    assert.ok(limited.errors.length === limited.value.parts.length);
    assert.ok(
      limited.errors.every(
        (error, i) =>
          error.severity === "error" &&
          error.path.endsWith(`.${limited.value!.parts[i]!.id}`) &&
          error.reason.includes("budget"),
      ),
    );
    assert.ok(limited.value.parts.every(p => p.mesh === null && p.extraction[0]!.includes("budget")));
    const missing = AutoMovieRecoveryReconstruction.compareMetaballs(pair(), limited.value, 1);
    assert.ok(missing.success && missing.value.every(row => row.sourceToMesh!.uncoveredMm2 > 0));
    let polls: number = 0;
    const stop = AutoMovieRecoveryReconstruction.reconstructMetaballs(json, {
      spacing: 0.01, cancelled: () => ++polls === 2,
    });
    assert.equal(stop.type, "cancelled");
    assert.ok(stop.value?.parts[0]!.mesh && !stop.value.parts[1]!.mesh);
    // Cancellation after an earlier part with an extraction error retains both the error and cancellation.
    let limitedPolls: number = 0;
    const limitedStop = AutoMovieRecoveryReconstruction.reconstructMetaballs(json, {
      spacing: 0.01,
      maxCells: 1,
      cancelled: () => ++limitedPolls === 2,
    });
    assert.ok(!limitedStop.success && limitedStop.type === "cancelled");
    assert.ok(limitedStop.errors.some((error) => error.reason.includes("budget")));
    assert.ok(limitedStop.errors.some((error) => error.kind === "cancelled"));
    const artifact: IAutoMovieRecoveryMetaball = JSON.parse(json);
    const matrix: number[] = artifact.registration.sourceToRegistered;
    for (const bad of [
      null,
      { ...artifact, version: 2 },
      { ...artifact, units: "mm" },
      ...[
        { metresPerUnit: "0.001" }, { handedness: "left-handed" }, { componentPolicy: "selected" },
        { uncertainty: [false] }, { frame: null }, { evaluatedPose: 1 },
        { sourceToRegistered: matrix.slice(1) },
        { sourceToRegistered: ["1", ...matrix.slice(1)] },
      ].map(change => ({ ...artifact, registration: { ...artifact.registration, ...change } })),
      ...[
        { toleranceMm: "4" }, { sourceOrientationSign: 0 },
        { maxIterations: null }, { exactCoordinateAliases: 1 },
      ].map(change => ({ ...artifact, policy: { ...artifact.policy, ...change } })),
      { ...artifact, parts: [] },
    ])
      assert.equal(AutoMovieRecoveryReconstruction.reconstructMetaballs(JSON.stringify(bad), { spacing: 0.01 }).type, "refused");
    // A limit without a meaning concerns the fit, which the replay does not repeat.
    const sound: IAutoMovieRecoveryMetaball.IReplay = read(json, 0.01);
    for (const [name, value] of [["toleranceMm", Number.MIN_VALUE], ["maxElements", -1], ["maxSamples", 0]] as const) {
      const unsettled = AutoMovieRecoveryReconstruction.reconstructMetaballs(
        JSON.stringify({ ...artifact, policy: { ...artifact.policy, [name]: value } }),
        { spacing: 0.01 },
      );
      assert.ok(unsettled.success && unsettled.type === "partial", name);
      assert.ok(unsettled.warnings?.some(({ reason }): boolean => reason.startsWith(`policy.${name} is ${value}.`)), name);
      assert.deepEqual(unsettled.value.parts, sound.parts, name);
    }
    // The entire document must be admitted before the first cancellation poll.
    const malformed: string = JSON.stringify({ ...artifact, units: "mm" });
    assert.equal(AutoMovieRecoveryReconstruction.reconstructMetaballs(malformed, {
      spacing: 0.01, cancelled: () => true,
    }).type, "refused");
  });

  test("recomputes millimetre sections after a concave blend and reports missing stations", () => {
    const artifact: IAutoMovieRecoveryMetaball = JSON.parse(saved);
    const first: IAutoMovieRecoveryMetaball.IReplay = read(JSON.stringify(artifact), 0.016);
    const balls = artifact.parts[0]!.field!.balls;
    const prototype = balls[0]!;
    // A hardness of eight and a visible radius of 48 mm keep the waist concave.
    prototype.strength = 8;
    prototype.radius = 0.048 * Math.SQRT2;
    prototype.center[0] = -0.038;
    balls.push({ ...prototype, id: "lobe", center: [0.038, 0, 0] });
    const edited: IAutoMovieRecoveryMetaball.IReplay = read(JSON.stringify(artifact), 0.014);
    const lobe: IAutoMovieMesh = edited.parts[0]!.mesh!;
    const far: number[] = [];
    const waist: number[] = [];
    for (let i: number = 0; i < lobe.positions.length; i += 3) {
      const x: number = Math.abs(lobe.positions[i]!);
      const y: number = Math.hypot(lobe.positions[i + 1]!, lobe.positions[i + 2]!);
      if (x < 0.006) waist.push(y);
      if (Math.abs(x - 0.038) < 0.006) far.push(y);
    }
    assert.ok(waist.length && far.length && Math.max(...waist) < Math.max(...far));
    // Place a nominal cross-section at z = 1 mm, off the lattice plane.
    const blend: IAutoMovieRecoveryMetaball.IComponent = AutoMovieRecoveryObservation.metaballComponent(edited.parts[0]!, 0.001);
    const bottom: number = Math.min(...blend.vertices.map(p => p[2]));
    const cuts = AutoMovieRecoveryObservation.observeMesh({
      verticesMm: blend.vertices, triangles: blend.triangles, axis: [0, 0, 1], reference: [1, 0, 0],
      stepMm: 2 * (1 - bottom), toleranceMm: 0.5, chordToleranceMm: 0.25,
      maxSections: 256, maxSpans: 128, exactCoordinateAliases: false,
      sourceOrientationSign: 1, cornerDegrees: 60,
    });
    const station = cuts.value?.loft.sections.find(s => Math.abs(s.coordinateMm - 1) < 1e-8);
    assert.ok(station && station.loops.length === 1);
    const widths: number[][] = [[], []];
    for (const span of station.loops[0]!.curve.spans)
      for (let i: number = 0; i <= 32; ++i) {
        const u: number = i / 32;
        const v: number = 1 - u;
        const basis: number[] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
        const x: number = Math.abs(span.reduce((sum, p, j) => sum + basis[j]! * p[0], 0));
        const y: number = Math.abs(span.reduce((sum, p, j) => sum + basis[j]! * p[1], 0));
        if (x < 6) widths[0]!.push(y);
        if (Math.abs(x - 38) < 6) widths[1]!.push(y);
      }
    assert.ok(widths.every(row => row.length > 0));
    assert.ok(Math.max(...widths[0]!) < Math.max(...widths[1]!));
    for (const part of [...first.parts, edited.parts[0]!]) {
      const component: IAutoMovieRecoveryMetaball.IComponent = AutoMovieRecoveryObservation.metaballComponent(part, 0.001);
      assert.equal(component.triangles.length * 3, part.mesh!.indices!.length);
      const prepared = AutoMovieRecoveryObservation.prepareInput({
        ...component, registration: artifact.registration,
        policy: { axis: [1, 0, 0], reference: [0, 1, 0], stepMm: 20, toleranceMm: 1,
          chordToleranceMm: 1, maxSections: 256, maxSpans: 128,
          exactCoordinateAliases: false, sourceOrientationSign: 1, cornerDegrees: 60 },
      });
      assert.ok(prepared.success);
      // Include a nominal cut after the two possible end brackets.
      const bundle = AutoMovieRecoveryObservation.observeMesh(prepared.value.observation, { sectionLimit: 4 });
      assert.ok(bundle.value?.coverage && bundle.type === "partial");
      assert.ok(bundle.value.coverage.missingSourceRangeMm);
      assert.ok(bundle.value.summary.observations > 0);
      const [low, high] = bundle.value.coverage.sourceRangeMm;
      const [x0, x1] = bounds(part.mesh!);
      assert.ok(Math.abs(low - 1000 * x0) < 1e-9 && Math.abs(high - 1000 * x1) < 1e-9);
      assert.ok(high - low > (part === edited.parts[0] ? 150 : 80));
    }
  });
});
