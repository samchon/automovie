import type { IAutoMovieResolvedRig, IAutoMovieRigSolid, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { prepareClearanceReader } from "../clearance/prepareClearanceReader";
import { createFindingReport } from "../findings/createFindingReport";
import { LOOSE } from "./LOOSE";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readGaps } from "./readGaps";
import { readMeetGaps } from "./readMeetGaps";
import { strikeRigids } from "./strikeRigids";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const ZERO = { x: 0, y: 0, z: 0 } as const;

function ball(radius: number, id: string = "ball"): IAutoMovieRigSolid {
  return { kind: "sphere", id, material: "stone", radius, transform: { position: ZERO, rotation: STILL } };
}

function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
  };
}

describe("Clearance batch/direct diagnostics, finding-report deduplication, and distinct rigid impact reporting", (): void => {
  test("createFindingReport preserves equal reason text at different locations while collapsing exact repeats", (): void => {
    const report = createFindingReport("test.report");
    const sameReason = "Pair distance could not be read.";
    report.take({
      success: false,
      value: null,
      errors: [
        { domain: "compiler", producer: "test.report", kind: "missing", severity: "error", path: "", segments: ["pairs", 0], sources: [], iterations: [], value: 0, expected: "solid", reason: sameReason, fix: "add" },
        { domain: "compiler", producer: "test.report", kind: "missing", severity: "error", path: "", segments: ["pairs", 1], sources: [], iterations: [], value: 1, expected: "solid", reason: sameReason, fix: "add" },
        // Exact repeat of the first finding must collapse to one.
        { domain: "compiler", producer: "test.report", kind: "missing", severity: "error", path: "", segments: ["pairs", 0], sources: [], iterations: [], value: 0, expected: "solid", reason: sameReason, fix: "add" },
      ],
    });
    assert.equal(report.findings.length, 2);
    assert.deepEqual(report.findings.map(({ segments }) => segments), [
      ["pairs", 0],
      ["pairs", 1],
    ]);
  });

  test("readGaps forwards distinct bad pairs across successive calls without re-measuring valid pairs, keeps repeats once, and keeps readMeetGaps running", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [ball(0.1, "a")] },
        { parent: -1, line: null, solids: [ball(0.2, "b")] },
        { parent: -1, line: null, solids: [] },
      ],
    });
    assert.ok(prepared.success);
    const reader = prepareClearanceReader(prepared.value);
    let batchCalls: number = 0;
    const countedReader = {
      readPair: reader.readPair,
      readBatch: (...args: Parameters<typeof reader.readBatch>) => {
        ++batchCalls;
        return reader.readBatch(...args);
      },
    };
    const report = createFindingReport("test.gaps");
    const one = { report, links: prepared.value, clearance: countedReader };
    const places = Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      1, 0, 0, 0, 0, 0, 1,
      2, 0, 0, 0, 0, 0, 1,
    );

    // Call 1: one valid pair (0,1) + one empty-solid bad pair (0,2).
    const first = readGaps(one, {
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }, { type: "apart", a: 0, b: 2, gap: 0 }],
      places,
    });
    assert.equal(batchCalls, 1);
    assert.ok(Math.abs(first[0]!.distance - 0.7) < 1e-12);
    assert.equal(first[1]!.distance, Infinity);
    assert.deepEqual(report.findings.map(({ kind }) => kind), ["missing"]);

    // Call 2: different bad pair (0, 9 out-of-range link) must ALSO be reported (never blocked by global once("gaps")).
    const second = readGaps(one, {
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }, { type: "apart", a: 0, b: 9, gap: 0 }],
      places,
    });
    assert.ok(Math.abs(second[0]!.distance - 0.7) < 1e-12);
    assert.equal(second[1]!.distance, Infinity);
    assert.deepEqual(report.findings.map(({ kind }) => kind), ["missing", "reference"]);

    // Call 3: exact repeat of bad pair (0, 2) must stay deduplicated to 2 total findings.
    readGaps(one, {
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 2, gap: 0 }],
      places,
    });
    assert.equal(report.findings.length, 2);

    // readMeetGaps skips Infinity sentinels for unknown pairs while returning valid meets.
    const meets = readMeetGaps(
      one as never,
      [
        { a: 0, b: 1, rule: null as never },
        { a: 0, b: 2, rule: null as never },
      ],
      places,
    );
    assert.equal(meets.length, 1);
    assert.ok(Math.abs(meets[0]!.gap - 0.7) < 1e-12);
  });

  test("readBatch and readGaps forward exhausted surface refinement warnings with uncertainty matching direct readClearances", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [ball(0.1, "s0")] },
        { parent: -1, line: null, solids: [ball(0.1, "s1")] },
      ],
    });
    assert.ok(prepared.success);
    const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0.5, 0, 0, 0, 0, 0, 1);

    // Verify prepareClearanceReader.readBatch wires the exhausted callback cleanly and matches readClearances on regular pairs.
    const reader = prepareClearanceReader(prepared.value);
    const direct = AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      places,
    });
    assert.ok(direct.success);
    const batch = reader.readBatch([{ type: "apart", a: 0, b: 1, gap: 0 }], places, undefined, () => {});
    assert.deepEqual(batch, direct.value);

    // Simulate exhausted surface refinement callback through readBatch (matching readPair's exhausted(uncertainty) hook)
    // and verify readGaps reports each distinct pair's undecided warning with uncertainty once while deduplicating exact repeats.
    const report = createFindingReport("test.exhausted");
    const exhaustingReader = {
      readPair: reader.readPair,
      readBatch: (
        pairs: Parameters<typeof reader.readBatch>[0],
        p: Float64Array,
        near?: number,
        exhausted?: (pairIndex: number, uncertainty: number) => void,
      ) => {
        const out = reader.readBatch(pairs, p, near);
        for (let i: number = 0; i < pairs.length; ++i)
          exhausted?.(i, 0.0025 * (i + 1));
        return out;
      },
    };
    const one = { report, links: prepared.value, clearance: exhaustingReader };
    readGaps(one, {
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }, { type: "apart", a: 1, b: 0, gap: 0 }],
      places,
    });
    assert.equal(report.findings.length, 2);
    assert.deepEqual(report.findings.map(({ kind, severity }) => [kind, severity]), [
      ["undecided", "warning"],
      ["undecided", "warning"],
    ]);
    assert.match(report.findings[0]!.reason, /Pair \(0, 1\).*0\.002500 m/);
    assert.match(report.findings[1]!.reason, /Pair \(1, 0\).*0\.005000 m/);

    // Repeat the same exhausted pair (0, 1): exact repeat is preserved only once.
    readGaps(one, {
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      places,
    });
    assert.equal(report.findings.length, 2);
  });

  test("strikeRigids preserves two distinct undecided impacts with the same kind while deduplicating an exact repeat", (): void => {
    const makeRodRig = (id: string): IAutoMovieResolvedRig => ({
      rig: {
        type: "rig",
        id,
        materials: [{ id: "stone", friction: 1.065, restitution: 0 }],
        links: [{
          id: "root",
          mass: { mass: 1, centre: ZERO, moments: { x: 100, y: 100, z: 0.005 }, products: ZERO },
          solids: [{ kind: "sphere", id: `${id}-tip`, material: "stone", radius: 0.05, transform: { position: { x: 0.5, y: -0.5, z: 0 }, rotation: STILL } }],
        }],
      },
      digest: id,
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    });
    const floor: IAutoMovieRigSolid = {
      kind: "box",
      id: "floor",
      material: "stone",
      halfExtents: { x: 20, y: 0.5, z: 5 },
      transform: { position: { x: 0, y: -1.05, z: 0 }, rotation: STILL },
    };
    const report = createFindingReport(LOOSE);
    const one = prepareLoose(report, {
      bodies: [
        {
          body: 0,
          rig: makeRodRig("rodA"),
          loose: [],
          pieces: null,
          shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(100, 100, 0.005, 0, 0, 0), inner: ZERO }],
        },
        {
          body: 1,
          rig: makeRodRig("rodB"),
          loose: [],
          pieces: null,
          shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(100, 100, 0.005, 0, 0, 0), inner: ZERO }],
        },
      ],
      led: [{
        body: 2,
        link: 0,
        material: { id: "stone", friction: 1.065, restitution: 0 },
        solid: floor,
        move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [
        { statement: 1, during: { start: 0, end: 1 }, resists: null, breaks: null, response: { friction: 1.065, restitution: 0, stated: true, compliance: null }, a: [{ body: 0, link: 0, loose: null }], b: [{ body: 2, link: 0, loose: null }] },
        { statement: 2, during: { start: 0, end: 1 }, resists: null, breaks: null, response: { friction: 1.065, restitution: 0, stated: true, compliance: null }, a: [{ body: 1, link: 0, loose: null }], b: [{ body: 2, link: 0, loose: null }] },
      ],
      changes: [],
      laws: [],
      gravity: ZERO,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: "settled",
      most: 1e7,
    });
    const baseState = createState(one, layStart(one, 0), 0, one.rest);
    const rigidsState = baseState.rigids.slice();
    // Place rod 0 at x=0 and rod 1 at x=5, both moving into the floor with Painlevé jamming velocity (1e10, -1, 3e9).
    // State stride is 13: [x,y,z, qx,qy,qz,qw, vx,vy,vz, wx,wy,wz].
    rigidsState.set([0, 0, 0, 0, 0, 0, 1, 1e10, -1, 3e9, 0, 0, 0], 0);
    rigidsState.set([5, 0, 0, 0, 0, 0, 1, 1e10, -1, 3e9, 0, 0, 0], 13);
    const state = { ...baseState, rigids: rigidsState };
    const span = prepareSpan(one, 0, 1, state);
    const meet0 = span.meets.find((m) => m.rule.statement === 1)!;
    const meet1 = span.meets.find((m) => m.rule.statement === 2)!;
    assert.ok(meet0 && meet1);

    const makeHit = (meet: typeof meet0, x: number) => ({
      meet,
      depth: 0,
      sinks: 0,
      first: 0,
      force: [0, 0, 0] as const,
      place: [x, -0.5, 0] as const,
      normal: [0, -1, 0] as const,
      approach: [1e10, -1, 3e9] as const,
      spot: { a: meet.a, b: meet.b, id: 0, kind: "touches" as const, slip: [0, 0, 0] as const, foot: [0, 0, 0] as const, sunk: 0, slides: false },
      strikes: true,
      turns: false,
    });
    const hit0 = makeHit(meet0, 0.5);
    const hit1 = makeHit(meet1, 5.5);

    const beforeFindings: number = report.findings.length;
    strikeRigids(one, span.system, state, [hit0], 0);
    const afterFirst: number = report.findings.length;
    assert.equal(afterFirst, beforeFindings + 1, "first jammed rod impact records undecided finding");
    assert.equal(report.findings[afterFirst - 1]!.kind, "undecided");

    // Distinct second jammed rod impact with the SAME finding kind must ALSO be recorded.
    strikeRigids(one, span.system, state, [hit1], 0);
    assert.equal(report.findings.length, afterFirst + 1, "second distinct impact with same kind must not be dropped");
    assert.equal(report.findings[report.findings.length - 1]!.kind, "undecided");

    // Exact repeat of the first impact must be deduplicated (still 2 undecided findings).
    strikeRigids(one, span.system, state, [hit0], 0);
    assert.equal(report.findings.length, afterFirst + 1, "exact repeat of first impact must stay deduplicated");
  });
});
