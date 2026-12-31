import type { IAutoMovieResolvedRig, IAutoMovieRigSolid, IAutoMovieStagedCurve, IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { prepareClearanceReader } from "../clearance/prepareClearanceReader";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseMeet } from "./ILooseMeet";
import { LOOSE } from "./LOOSE";
import { createLooseTrees } from "./createLooseTrees";
import { createState } from "./createState";
import { findBoxes } from "./findBoxes";
import { fitBoxTree } from "./fitBoxTree";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readGaps } from "./readGaps";
import { readMeetGaps } from "./readMeetGaps";
import { strikeRigids } from "./strikeRigids";
import { withLooseWorkspace } from "./withLooseWorkspace";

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

  test.each([8, 16])("reuses %i exact rigid distances across frames and keeps the order of misses", (count): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: Array.from({ length: count + 1 }, (_, i) => ({
        parent: -1, line: null, solids: [ball(0.125, String(i))],
      })),
    });
    assert.ok(prepared.success);
    const links = prepared.value;
    const reader = prepareClearanceReader(links);
    const batches: number[] = [];
    const clearance = {
      ...reader,
      readBatch: (...args: Parameters<typeof reader.readBatch>) => {
        batches.push(args[0].length);
        return reader.readBatch(...args);
      },
    };
    const report = createFindingReport("test.stationary");
    const trees = createLooseTrees({
      meshes: null, masses: new Float64Array(0), pieces: new Uint32Array(0), lengths: new Float64Array(0),
    });
    const one = { links, clearance, report, trees };
    const poses = new Float64Array(7 * (count + 1));
    for (let i: number = 0; i <= count; ++i) {
      poses[7 * i] = i;
      poses[7 * i + 6] = 1;
    }
    const rule = {
      statement: -1, kind: "meets", friction: 0, sliding: 0, restitution: 0, guesses: [], stated: true,
      ratio: 0, give: null, layers: [], sides: null, rolling: 0, still: null, resists: 0, breaks: null,
    } as const;
    const meets: ILooseMeet[] = Array.from({ length: count }, (_, a) => ({ a, b: a + 1, rule }));
    const initial = readMeetGaps(one, meets, poses, 2);
    assert.equal(initial.length, count);
    assert.ok(initial.every(({ gap, reading }) => reading.exact && gap === 0.75));
    for (let frame: number = 1; frame < count; ++frame)
      assert.deepEqual(readMeetGaps(one, meets, poses.slice(), 2), initial);
    assert.deepEqual(batches, [count]);

    // Editing one link in place invalidates both ordered neighbours and no others.
    for (const position of [1 + Number.EPSILON, 1]) {
      poses[7] = position;
      const edited = readMeetGaps(one, meets, poses, 2);
      const fresh = readMeetGaps({ links, clearance: reader, report }, meets, poses, 2);
      assert.deepEqual(edited, fresh);
      assert.equal(edited[0].gap, position - 0.25);
      assert.equal(edited[1].gap, 1.75 - position);
    }
    assert.deepEqual(batches, [count, 2, 2]);
    const reversed = { a: 1, b: 0, rule };
    const mixed = [meets[0], reversed, meets[1], { a: 0, b: count + 1, rule }];
    const freshReport = createFindingReport("test.stationary");
    assert.deepEqual(readMeetGaps(one, mixed, poses, 2),
      readMeetGaps({ links, clearance: reader, report: freshReport }, mixed, poses, 2));
    assert.deepEqual(report.findings, freshReport.findings);
    assert.deepEqual(report.findings[0].segments.slice(0, 2), ["pairs", 3]);
    readMeetGaps(one, meets, poses, 3);
    readMeetGaps(one, meets, poses);
    assert.deepEqual(batches, [count, 2, 2, 2, count, count]);
    assert.equal(trees.rigidGaps?.size, count + 1);

    // A new reader must remeasure. Its undecided reverse pair cannot be
    // retained, and position one must survive compaction to a single miss.
    const warnings = createFindingReport("test.partial");
    const sizes: number[] = [];
    const partial = {
      ...reader,
      readBatch: (...args: Parameters<typeof reader.readBatch>) => {
        const [pairs, places, near, exhausted] = args;
        sizes.push(pairs.length);
        return reader.readBatch(pairs, places, near).map((entry, index) => {
          if (!entry || pairs[index].a !== 1 || pairs[index].b !== 0) return entry;
          exhausted?.(index, 0.0025);
          return { ...entry, exact: false };
        });
      },
    };
    const changed = { ...one, clearance: partial, report: warnings };
    readMeetGaps(changed, meets, poses, 3);
    for (let i: number = 0; i < 2; ++i) {
      const readings = readMeetGaps(changed, [meets[0], reversed, meets[1]], poses, 3);
      assert.deepEqual(readings.map(({ reading }) => reading.exact), [true, false, true]);
    }
    assert.deepEqual(sizes, [count, 1, 1]);
    assert.deepEqual(warnings.findings.map(({ segments }) => segments), [["pairs", 1]]);

    let live = 0, peak = 0, traversed = 0, operations = 0;
    const interrupted = new Error("cache interrupted");
    let stop = false;
    const work: IAutoMovieWorkObserver = {
      reserve(bytes) {
        live += bytes;
        peak = Math.max(live, peak);
        return () => { live -= bytes; };
      },
      debit(resource, amount = 1) {
        if (resource === "operations") operations += amount;
        if (resource === "traversed") {
          if (stop) throw interrupted;
          traversed += amount;
        }
      },
    };
    const bytes = count * 14 * Float64Array.BYTES_PER_ELEMENT;
    const repeat = () => withLooseWorkspace(work, (storage) => {
      const cached = { ...one, work, storage, trees: { ...trees, rigidGaps: undefined } };
      for (let frame = 0; frame < count; ++frame)
        assert.deepEqual(readMeetGaps(cached, meets, poses, 2), initial);
      assert.equal(live, bytes);
      assert.equal(peak, bytes);
      assert.equal(traversed, 2 * count * bytes);
      assert.equal(operations, count * count + count);
      for (const position of [1 + Number.EPSILON, 1]) {
        poses[7] = position;
        assert.deepEqual(readMeetGaps(cached, meets, poses, 2), readMeetGaps({ links, clearance: reader, report }, meets, poses, 2));
        assert.equal(live, bytes);
      }
    });
    batches.length = 0;
    for (let frame = 0; frame < count; ++frame)
      assert.deepEqual(readMeetGaps({ links, clearance, report }, meets, poses, 2), initial);
    assert.equal(batches.reduce((sum, size) => sum + size, 0), count * count);
    batches.length = 0;
    repeat();
    assert.deepEqual(batches, [count, 2, 2]);
    assert.equal(live, 0);
    stop = true;
    assert.throws(repeat, (error) => error === interrupted);
    assert.equal(live, 0);
  });

  test.each([8, 16])("a rigid tree of %i separated boxes refits without retaining a second tree", (count) => {
    const boxes = Float64Array.from(Array.from({ length: count }, (_, i) => [2 * i, 0, 0, 2 * i + 1, 1, 1]).flat());
    let live = 0, peak = 0, operations = 0;
    const work: IAutoMovieWorkObserver = {
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
      debit(resource, amount = 1) {
        if (resource === "operations") operations += amount;
      },
    };
    withLooseWorkspace(work, (storage) => {
      const cache = { tree: null };
      const tree = fitBoxTree(cache, boxes, storage);
      const nodes = count / 2 - 1;
      assert.equal(live, 4 * count + 64 * nodes);
      const build = operations;
      const query = Float64Array.of(-2, 0, 0, -1, 1, 1);
      operations = 0;
      assert.deepEqual(findBoxes(tree, boxes, query, 0, 0, work), []);
      assert.equal(operations, 1);
      boxes[0] = -1;
      operations = 0;
      assert.equal(fitBoxTree(cache, boxes, storage), tree);
      assert.equal(operations, nodes + nodes - 1 + count);
      assert.ok(operations < build);
      operations = 0;
      assert.deepEqual(findBoxes(tree, boxes, query, 0, 0, work), [0]);
      assert.equal(operations, 1 + 2 * (count === 8 ? 1 : 2) + 4);
      assert.ok(operations < nodes + count);
      assert.equal(peak, live);
    });
    assert.equal(live, 0);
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
      ...reader,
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
      ...reader,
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
