import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import type { ILooseStep } from "./ILooseStep";
import { collectLoads } from "./collectLoads";
import { createState } from "./createState";
import { findMeshCrossing } from "./findMeshCrossing";
import { findRigidCrossing } from "./findRigidCrossing";
import { fitReach } from "./fitReach";
import { fitRows } from "./fitRows";
import { flyFrame } from "./flyFrame";
import { layStart } from "./layStart";
import { measurePassing } from "./measurePassing";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareLagMover } from "./prepareLagMover";
import { prepareLoose } from "./prepareLoose";
import { prepareNearing } from "./prepareNearing";
import { preparePointTravel } from "./preparePointTravel";
import { prepareSpan } from "./prepareSpan";
import { readMeetGaps } from "./readMeetGaps";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";
import { readRigidFrame } from "./readRigidFrame";
import { searchMeshes } from "./searchMeshes";
import { stepFrame } from "./stepFrame";
import { storeStates } from "./storeStates";
import { tellContactFit } from "./tellContactFit";
import { tellFaults } from "./tellFaults";
import { tellImpulseDrift } from "./tellImpulseDrift";
import { tellMassDrift } from "./tellMassDrift";
import { turnsEvenly } from "./turnsEvenly";
import { unpackMemory } from "./unpackMemory";
import { withLooseWorkspace } from "./withLooseWorkspace";

describe("stepFrame TR-BDF2 startup weighting, substep gating, and failure guards", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };

  test("a rejected fit costs one candidate and one probe and reuses its coefficients", () => {
    const rows = [0, 1, 0].map((x) => Float64Array.of(x, 0));
    const stopped = new Error("interrupted fit");
    let operations = 0, live = 0, peak = 0, stop = Infinity;
    const work: IAutoMovieWorkObserver = {
      debit(resource, count = 1) {
        if (resource === "operations") operations += count;
        if (operations === stop) throw stopped;
      },
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
    };
    const fit = () => withLooseWorkspace(work, (workspace) =>
      fitRows([0, 1, 2], rows, (_found, _row, error) => error[0] < 0.01, undefined, workspace));
    const result = fit();
    assert.deepEqual([...result.times], [0, 1, 2]);
    assert.deepEqual(result.pieces.map((piece) => [...piece]), [[0, 0, 3, -2], [1, 0, -3, 2]]);
    assert.equal(operations, 4);
    assert.equal(peak, 8 * (3 + 2 * 4));
    assert.equal(live, 0);
    stop = 3;
    operations = 0;
    assert.throws(fit, (error) => error === stopped);
    assert.equal(live, 0);
  });

  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 1 | 3 | 4,
      times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeBoxRig(id: string, mass: number, withSolid: boolean = false): IAutoMovieResolvedRig {
    const solids: readonly IAutoMovieRigSolid[] = withSolid
      ? [{ kind: "box", id: "box", material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } }]
      : [];
    return {
      rig: {
        type: "rig",
        id,
        links: [{ id: "root", solids, mass: { mass, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero } }],
        materials: [{ id: "wood", friction: 0.5, restitution: 0 }],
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
    };
  }

  function makePinnedTriangleRig(pins: Uint32Array = Uint32Array.of(0, 1, 2)): IAutoMovieResolvedRig {
    return {
      rig: {
        type: "rig",
        id: "cloth",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen" }],
        loose: [
          {
            type: "sheet",
            id: "sheet",
            triangles: Uint32Array.of(0, 1, 2),
            thickness: 0.001,
            density: 0.2,
            stretch: 1000,
            shear: 500,
            bend: 1e-5,
            material: "linen",
            damping: 0.1,
            rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1),
            fixed: [{ link: "root", points: pins }],
          },
        ],
      },
      digest: "cloth",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
  }

  test.each(["standing", "speed", "rounding"])("single carried frame matches ordinary storage after %s", (mode) => {
    const end = 1 / 1024;
    const place = stillCurve("place", [0, 0, 0]);
    place.coefficients[1] = 1;
    const one = prepareLoose(createFindingReport("standing-frame"), {
      bodies: [{
        body: 0, rig: makePinnedTriangleRig(Uint32Array.of(0)), loose: [0], shape: [],
        pieces: {
          body: 0, interval: { start: 0, end }, holder: -1, place,
          attitude: stillCurve("attitude", [0, 0, 1, 0]), coordinates: [], still: new Float64Array(0),
        },
      }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, end, state);
    const frame = stepFrame(one, span, state, 0, end, false, { left: 1e9 });
    assert.ok(frame && !frame.fault);
    const states = [0, end].map((second) => {
      const places = Float64Array.of(second, -0, 0, second - 1, 0, 0, second, 0, 1);
      const speeds = Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0);
      // The last point alone rejects the rest test or the rounded knot.
      if (mode === "rounding") places[8] = 2 ** 15 + 2 ** -9;
      else if (second === end) {
        places[8]! += 2 ** -20;
        if (mode === "speed") speeds[8] = 1;
      }
      return { ...frame.states[0]!, second, places, speeds };
    });
    const spans = [[{ ...frame, states }]];
    const original = states.map(({ places, speeds }) => [places.slice(), speeds.slice()]);
    const expected = storeStates(one, spans, one, null);
    const reads: [number, string][] = [];
    const movers = one.movers.map((mover) => {
      const reader = prepareLagMover(mover, new Float64Array(32));
      return { ...reader, readFrame(t: number, side: "left" | "right", out: Float64Array) {
        reads.push([t, side]);
        reader.readFrame!(t, side, out);
      } };
    });
    const scratch = new Float64Array(21).fill(Infinity);
    let retired = 0;
    const actual = storeStates({ ...one, movers }, spans, one, null, {
      scratch, retire: () => { ++retired; },
    });
    scratch.fill(-1);
    assert.deepEqual(reads, [[0, "right"], [end, "left"]]);
    assert.equal(retired, mode === "standing" ? 0 : 1);
    assert.deepEqual(actual, expected);
    assert.deepEqual(states.map(({ places, speeds }) => [places, speeds]), original);
    const block = actual[0]![0]!;
    assert.equal(block.places.length, mode === "standing" ? 9 : 18);
    if (mode === "standing") {
      assert.equal(block.places[8], 1 + 2 ** -20);
      assert.ok(block.error >= 2 ** -20);
      assert.ok(block.speeds.every((x) => Object.is(x, 0)));
    }
  });

  test("shared world rows reuse a local knot only when both carrier frames agree", () => {
    const end = 1 / 1024;
    for (const speed of [0, 1, 0]) {
      const place = stillCurve("place", [0, 0, 0]);
      place.coefficients[1] = speed;
      const one = prepareLoose(createFindingReport("shared-frame"), {
        bodies: [{
          body: 0, rig: makePinnedTriangleRig(Uint32Array.of(0)), loose: [0], shape: [],
          pieces: {
            body: 0, interval: { start: 0, end }, holder: -1, place,
            attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
          },
        }],
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end }, start: [], most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const frame = stepFrame(one, prepareSpan(one, 0, end, state), state, 0, end, false, { left: 1e9 });
      assert.ok(frame && !frame.fault);
      const places = Float64Array.of(0, -0, 0, 1, 0, 0, 0, 0, 1);
      const speeds = new Float64Array(9);
      const first = { ...frame.states[0]!, second: 0, places, speeds };
      const last = { ...first, second: end };
      const independent = { ...last, places: places.slice(), speeds: speeds.slice() };
      const expected = storeStates(one, [[{ ...frame, states: [first, independent] }]], one, null);
      let operations = 0, retired = 0;
      const work: IAutoMovieWorkObserver = {
        reserve: () => () => {},
        debit(resource, amount = 1) {
          if (resource === "operations") operations += amount;
        },
      };
      const scratch = new Float64Array(21);
      const actual = storeStates({ ...one, work }, [[{ ...frame, states: [first, last] }]], one, null, {
        scratch, retire: () => { ++retired; },
      });
      scratch.fill(Infinity);
      assert.deepEqual(actual, expected);
      assert.equal(retired, speed);
      assert.equal(actual[0]![0]!.places.length, speed === 0 ? 9 : 18);
      if (speed === 0) assert.equal(operations, 2 + places.length / 3);
      assert.deepEqual(places, independent.places);
      assert.deepEqual(speeds, independent.speeds);
    }
  });

  test.each([8, 16])("retains all %i mesh steps of a translating clamp before fitting", (count): void => {
    const end: number = count / 960;
    const place = stillCurve("place", [0, 0, 0]);
    place.coefficients[2] = 1;
    const one = prepareLoose(createFindingReport("moving-clamp"), {
      bodies: [{
        body: 0, rig: makePinnedTriangleRig(), loose: [0], shape: [],
        pieces: {
          body: 0, interval: { start: 0, end }, holder: -1, place,
          attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
        },
      }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, end, state);
    const frame = stepFrame(one, span, state, 0, end, false, { left: 1e9 });
    assert.ok(frame && !frame.fault);
    assert.equal(frame.steps.length, count);
    assert.equal(frame.states.length, count + 1);
    let operations = 0, live = 0, peak = 0;
    const work: IAutoMovieWorkObserver = {
      debit(resource, n = 1) {
        if (resource === "operations") operations += n;
      },
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
    };
    const fitted = storeStates({ ...one, work }, [[frame]], one, null);
    assert.deepEqual(fitted, storeStates(one, [[frame]], one, null));
    assert.ok(operations >= 2 * (count + 1), "every state is read and tested");
    assert.ok(peak >= 2 * 3 * 3 * Float32Array.BYTES_PER_ELEMENT);
    assert.equal(live, 0);
    for (const [i, sample] of frame.states.entries()) {
      const t: number = i / 960;
      assert.ok(Math.abs(sample.second - t) <= Number.EPSILON);
      assert.ok(Math.abs(sample.places[0] - t * t) <= Number.EPSILON);
      assert.ok(Math.abs(sample.speeds[0] - 2 * t) <= Number.EPSILON);
    }
  });

  test.each([false, true])("the incoming motion of tied sheets bounds their common centre, pinned %s", (pinned) => {
    const base = makePinnedTriangleRig();
    const sheet = base.rig.loose![0];
    assert.ok(sheet.type === "sheet");
    const rig = { ...base, rig: { ...base.rig, loose: [{
      ...sheet, triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
      rest: Float64Array.of(...sheet.rest, 0, 1, 0, 1, 1, 0, 0, 1, 1),
      fixed: pinned ? sheet.fixed : [], ties: Uint32Array.of(0, 3, 1, 4, 2, 5),
    }] } };
    const h = 1 / 128;
    const one = prepareLoose(createFindingReport("mass-interval"), {
      bodies: [{
        body: 0, rig, loose: [0], shape: [],
        pieces: {
          body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
        },
      }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { ...zero, y: -8 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 3 * h }, start: [], most: 1e9,
    });
    assert.equal(one.holds.length, 3);
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 3 * h, state);
    const frame = stepFrame(one, span, state, 0, h, false, { left: 1e9 });
    assert.ok(frame);
    for (const incoming of [0, 2]) {
      const report = createFindingReport("centre-controls");
      const states = [0, h, h, 3 * h].map((second, i) => {
        const places = one.rest.slice(), speeds = new Float64Array(places.length);
        for (let k = 1; k < places.length; k += 3) {
          places[k] -= 4 * second * second;
          speeds[k] = -8 * second + (i === 1 ? incoming : 0);
        }
        return { ...frame.states[0], second, places, speeds };
      });
      tellMassDrift({ ...one, report }, [{ ...frame, states, end: 3 * h }]);
      if (pinned || !incoming) assert.deepEqual(report.findings, []);
      else {
        // Endpoints match the parabola. At the first midpoint the
        // velocity error alone displaces the common centre by h v / 8.
        assert.ok(h * incoming / 8 > one.distance);
        assert.equal(report.findings.length, 1);
        const [finding] = report.findings;
        assert.equal(finding.kind, "undecided");
        assert.ok(Array.isArray(finding.value));
        assert.equal(finding.value[0], h);
        assert.ok(Math.abs(finding.value[1] - h * incoming / 3) < Number.EPSILON);
      }
    }
  });

  test("a rigid pair sliding past a narrow gap is clear but a returning cubic can cross it", (): void => {
    const inertia = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const one = prepareLoose(createFindingReport("sliding-box"), {
      bodies: [0, 1].map((body) => ({
        body, rig: makeBoxRig(`box${body}`, 1, true), loose: [],
        shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const rows = state.rigids;
    rows.set([0, 0, 0, 0, 0, 0, 1], 0);
    rows.set([0.201, 0, 0, 0, 0, 0, 1, 0, 0.012, 0], STATE);
    const span = prepareSpan(one, 0, 1, state);
    const gaps = readMeetGaps(one, span.meets, placeLooseLinks(one, state.places, rows, 0));
    assert.equal(gaps.length, 1);
    const after = rows.slice();
    after[STATE + 1] = 0.012;
    const surfaces = new Float64Array(2);
    assert.ok(findRigidCrossing(one, gaps, [], rows, after, 0, 1, surfaces, { left: 0 }));
    assert.equal(findRigidCrossing(one, gaps, [], rows, after, 0, 1, surfaces), null);
    // A 0.1 mm gap grows by 80 mm/s with 160 mm/s tangential motion.
    // The speed bound on the first sixteenth still reaches the surface,
    // while its later siblings are clear. Only the start needs finer cuts.
    const begin = rows.slice();
    begin[STATE] = 0.2001;
    begin[STATE + 7] = 0.08;
    begin[STATE + 8] = 0.16;
    const finish = begin.slice();
    finish[STATE] += 0.08;
    finish[STATE + 1] += 0.16;
    const opening = readMeetGaps(one, span.meets, placeLooseLinks(one, state.places, begin, 0));
    assert.equal(opening.length, 1);
    const budget = { left: 31 * 4000 };
    assert.equal(findRigidCrossing(one, opening, [], begin, finish, 0, 1, surfaces, budget), null);
    const probes = 31 - budget.left / 4000;
    assert.ok(probes > 4 && probes <= 31);
    assert.ok(findRigidCrossing(one, opening, [], begin, finish, 0, 1, surfaces, { left: (probes - 1) * 4000 }));
    // x(t) = 0.201 - 0.016 t (1 - t) penetrates by 3 mm halfway.
    rows[STATE + 7] = -0.016;
    after[STATE + 7] = 0.016;
    assert.ok(findRigidCrossing(one, gaps, [], rows, after, 0, 1, surfaces));
  });

  test("a common turn preserves a narrow gap unless a centre also approaches", () => {
    const inertia = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const end = 1 / 320;
    const one = prepareLoose(createFindingReport("common-turn"), {
      bodies: [0, 1].map((body) => ({
        body, rig: makeBoxRig(`box${body}`, 1, true), loose: [],
        shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    // Both centres translate at 10 m/s. The second orbits the first at
    // 2 rad/s. The facing planes are 50 micrometres apart throughout.
    const radius = 0.20005;
    function pose(t: number): Float64Array {
      const x = radius * Math.cos(2 * t), y = radius * Math.sin(2 * t);
      const attitude = [0, 0, Math.sin(t), Math.cos(t)];
      return Float64Array.of(
        10 * t, 0, 0, ...attitude, 10, 0, 0, 0, 0, 2,
        10 * t + x, y, 0, ...attitude, 10 - 2 * y, 2 * x, 0, 0, 0, 2,
      );
    }
    const before = pose(0), after = pose(end);
    const span = prepareSpan(one, 0, end, { ...state, rigids: before });
    const gaps = readMeetGaps(one, span.meets, placeLooseLinks(one, state.places, before, 0));
    assert.equal(gaps.length, 1);
    const surfaces = Float64Array.of(0.002, 0.002);
    const read = () => findRigidCrossing(one, gaps, [], before, after, 0, end, surfaces);
    assert.equal(read(), null);
    // An added -0.8 t (1 - t/T) in world x moves it inward by
    // 0.625 mm at the middle, with identical endpoint positions.
    before[STATE + 7] -= 0.8;
    after[STATE + 7] += 0.8;
    assert.ok(read());
  });

  test("a box can leave contact and return, including before a new endpoint response", (): void => {
    const inertia = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const one = prepareLoose(createFindingReport("returning-box"), {
      bodies: [0, 1].map((body) => ({
        body, rig: makeBoxRig(`box${body}`, 1, true), loose: [],
        shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const rows = state.rigids;
    rows.set([0, 0, 0, 0, 0, 0, 1], 0);
    const surfaces = new Float64Array(2);
    const stopped = new Error("interrupted interval");
    let live = 0, peak = 0, operations = 0, interrupt = false;
    const observed: typeof one = {
      ...one,
      work: {
        reserve(bytes) {
          live += bytes;
          peak = Math.max(peak, live);
          return () => { live -= bytes; };
        },
        debit(resource, count = 1) {
          if (resource === "operations") operations += count;
          if (interrupt && live > 0) throw stopped;
        },
      },
    };
    for (const direction of [1, -1]) {
      // The tangent term is 32 t(1-t)(1-2t) mm, or its negative.
      // At the quarters it is +3 and -3 mm. The chord adds at most 0.1 mm to the gap.
      rows.set([0.2 - direction * 0.0001, 0, 0, 0, 0, 0, 1, direction * 0.032, 0, 0], STATE);
      const after = rows.slice();
      after[STATE] = 0.1999;
      const span = prepareSpan(one, 0, 1, state);
      const gaps = readMeetGaps(one, span.meets, placeLooseLinks(one, state.places, rows, 0));
      assert.equal(gaps.length, 1);
      const hits = [{ meet: gaps[0]!.meet }];
      const budget = { left: 1e9 };
      const read = () => findRigidCrossing(observed, gaps, hits, rows, after, 0, 1, surfaces, budget);
      operations = 0;
      assert.ok(read());
      const probes = (1e9 - budget.left) / 4000;
      assert.ok(probes > 0 && probes <= 31);
      assert.equal(operations, 1 + 3 * probes);
      assert.equal(peak, (14 + 26 + 15 + 9 + 2 + 56) * 8);
      assert.equal(live, 0);
      interrupt = true;
      assert.throws(read, (error) => error === stopped);
      assert.equal(live, 0);
      interrupt = false;
      // The chord alone never uses the permitted millimetre.
      rows[STATE + 7] = 0;
      after[STATE + 7] = 0;
      operations = 0;
      assert.equal(read(), null);
      assert.equal(operations, 1);
    }
    // A shallow initial overlap without a response can deepen before
    // separation. Searching only after separation misses this excursion.
    rows[STATE] = 0.1999;
    rows[STATE + 7] = -0.032;
    const after = rows.slice();
    after[STATE] = 0.2001;
    const gaps = readMeetGaps(one, prepareSpan(one, 0, 1, state).meets, placeLooseLinks(one, state.places, rows, 0));
    assert.ok(findRigidCrossing(one, gaps, [], rows, after, 0, 1, surfaces));
  });

  test("free roots include both surface errors and a sliding link in their sweep", (): void => {
    const inertia = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const one = prepareLoose(createFindingReport("surface-travel"), {
      bodies: [0, 1].map((body) => ({
        body, rig: makeBoxRig(`box${body}`, 1, true), loose: [],
        shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const items = { first: 0, last: 0, rigids: true };
    const to = { ...state, flown: [0.00075, 0.00075] };
    assert.equal(prepareNearing(one, state, 0, 1, items)(to), 0.0015);
    // x(t) = 0.04 t(1-t) returns to the origin after travelling 10 mm out.
    const place = stillCurve("place", [0, 0, 0]);
    place.coefficients.set([0, 0.04, -0.04, 0]);
    const shifted = {
      ...one,
      solids: one.solids.map((solid) => solid.rigid === 0 ? { ...solid, shift: 0 } : solid),
      shifts: [{ rigid: 0, link: 1, move: { place, attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
    };
    const surfaces = new Float64Array(2);
    const sweep = prepareNearing(shifted, state, 0, 1, items, surfaces)(to);
    assert.ok(surfaces[0] >= 0.01075);
    assert.equal(surfaces[1], 0.00075);
    assert.ok(sweep >= 0.0115);

    const cut = 1 / 4_294_967_296;
    function pulse(kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve {
      const base = stillCurve(kind, kind === "place" ? [0, 0, 0] : [0, 0, 0, 1]);
      return {
        ...base, times: Float64Array.of(0, cut, 2 * cut, 1),
        coefficients: Float64Array.of(...base.coefficients, ...stillCurve(kind, values).coefficients, ...base.coefficients),
      };
    }
    const jump = { ...shifted.shifts[0], move: { ...shifted.shifts[0].move, place: pulse("place", [1, 0, 0]) } };
    const moved = { ...shifted, shifts: [jump] };
    assert.ok(prepareNearing(moved, state, 0, 1, items, surfaces)(to) >= 2.0015);
    assert.ok(surfaces[0] >= 2.00075);
    assert.ok(prepareNearing(moved, state, cut, 2 * cut, items)(to) < 0.00151);
    assert.equal(readRigidFrame(moved, state.rigids, 0, cut, 0, "left")[0], 0);
    assert.equal(readRigidFrame(moved, state.rigids, 0, cut, 0, "right")[0], 1);
    for (const sign of [false, true]) {
      const attitude = pulse("attitude", sign ? [0, 0, 0, -1] : [0, 0, 1, 0]);
      const turn = { ...jump, move: { place: stillCurve("place", [0, 0, 0]), attitude } };
      const way = prepareNearing({ ...shifted, shifts: [turn] }, state, 0, 1, items)(to);
      if (sign) assert.ok(way < 0.00151);
      else assert.ok(way >= 0.4);
    }
  });

  test("the interior turn of either box can cross a gap with equal endpoint poses", (): void => {
    const inertia = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const one = prepareLoose(createFindingReport("turning-box"), {
      bodies: [0, 1].map((body) => ({
        body, rig: makeBoxRig(`box${body}`, 1, true), loose: [],
        shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const rows = state.rigids;
    rows.set([0, 0, 0, 0, 0, 0, 1], 0);
    rows.set([0.22, 0, 0, 0, 0, 0, 1], STATE);
    const span = prepareSpan(one, 0, 1, state);
    const gaps = readMeetGaps(one, span.meets, placeLooseLinks(one, state.places, rows, 0));
    assert.equal(gaps.length, 1);
    assert.ok(Math.abs(gaps[0].gap - 0.02) <= one.distance);
    // qz(t) = (omega/2) t(1-t)(1-2t), qw(t) = 1. At one
    // quarter their ratio is tan(pi/8), giving a 45 degree turn.
    // The corner on the x axis then lies inside the other box.
    assert.ok(0.1 * Math.SQRT2 > 0.22 - 0.1);
    for (const rotating of [-1, 0, 1]) {
      const rigids = rows.slice();
      if (rotating >= 0) rigids[STATE * rotating + 12] = 64 * (Math.SQRT2 - 1) / 3;
      const same = { ...state, rigids };
      const surfaces = new Float64Array(2);
      const travel = prepareNearing(one, same, 0, 1, { first: 0, last: 0, rigids: true }, surfaces)(same);
      const open = findRigidCrossing(one, gaps, [], rigids, rigids, 0, 1, surfaces);
      if (rotating < 0) {
        assert.equal(travel, 0);
        assert.equal(open, null);
      } else {
        assert.ok(open && open.way > 1);
        assert.deepEqual([open.a, open.b], [0, 1]);
        assert.ok(travel >= 0.1 * (Math.SQRT2 - 1));
      }
    }
  });

  test.each([false, true])("a self-crossing outside the chord watch, edge pair %s", (edges) => {
    const base = makePinnedTriangleRig();
    const sheet = base.rig.loose![0];
    assert.ok(sheet.type === "sheet");
    const h = 3 / 32;
    // In the first layout point 3 is inside the projection of the
    // lower face. In the second only the projected edges intersect.
    const upper = edges
      ? [-0.25, h, 0.25, 1.25, h, 0.25, 1.25, h, 0.375]
      : [0.25, h, 0.25, 0.375, h, 0.25, 0.25, h, 0.375];
    const rig = { ...base, rig: { ...base.rig, loose: [{
      ...sheet, triangles: Uint32Array.of(0, 1, 2, 3, 4, 5), fixed: [],
      rest: Float64Array.of(...sheet.rest, ...upper),
    }] } };
    const side = [{ body: 0, link: null, loose: 0 }];
    const one = prepareLoose(createFindingReport("self-crossing"), {
      bodies: [{
        body: 0, rig, loose: [0], shape: [],
        pieces: {
          body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
        },
      }],
      led: [], holds: [], changes: [], laws: [], gravity: zero,
      contacts: [{ statement: 0, during: always, a: side, b: side,
        response: { type: "meets", friction: 0, restitution: 0 }, resists: null, breaks: null }],
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    const from = createState(one, layStart(one, 0), 0, one.rest);
    const meshes = prepareSpan(one, 0, 1, from).meshes!;
    assert.equal(meshes.crosses.size, 1);
    const given = { one, meshes, from, sweep: { before: from.places }, radii: from.swept!.radii, glues: [] };
    const watch = searchMeshes(one, meshes, from.places, one.distance);
    assert.equal(watch.corners.length + watch.edges.length, 0);
    const known = { watch, drift: 0, way: 0, close: [] };
    const rates = new Float64Array(from.speeds.length);
    rates[10] = rates[13] = rates[16] = -1;
    const motion = { initial: rates, final: rates, start: 0, end: 1 };
    const budget = { left: one.props.most };
    const open = findMeshCrossing(given, from.places, motion, 0, known, budget);
    // y(t) = 3/32 - t(1-t)(1-2t). Factoring out t - 1/4
    // leaves the first root of 16t² - 20t + 3.
    const first = (5 - Math.sqrt(13)) / 8;
    assert.ok(open?.passes);
    assert.ok(open.value <= first && open.value + one.time >= first);
    assert.ok(budget.left < one.props.most);
    const wide = searchMeshes(one, meshes, from.places, 0.5);
    assert.deepEqual(findMeshCrossing(given, from.places, motion, 0, { ...known, watch: wide },
      { left: one.props.most }), open);
    rates[1] = rates[4] = rates[7] = -1;
    const still = { left: one.props.most };
    assert.equal(findMeshCrossing(given, from.places, motion, 0, known, still), null);
    assert.equal(still.left, one.props.most);
  });

  function sweptTriangle(x: number, radius: number = 0.005, height: number = 0.05, drop: number = 0.2) {
    const end: number = 1 / 960;
    const place = stillCurve("place", [x, height, 0.25]);
    place.coefficients[5] = -drop / end;
    const report = createFindingReport("swept-facet");
    const one = prepareLoose(report, {
      bodies: [{
        body: 0, rig: makePinnedTriangleRig(Uint32Array.of(0)), loose: [0], shape: [],
        pieces: {
          body: 0, interval: { start: 0, end }, holder: -1, place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
        },
      }],
      led: [{
        body: 1, link: 0, material: { id: "stone", friction: 0.5, restitution: 0 },
        solid: { kind: "sphere", id: "ball", radius, material: "stone", transform: { position: zero, rotation: still } },
        move: { place, attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end }, start: [], most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, end, state);
    return { end, one, report, span, state };
  }

  test("a sphere grazes the edge of a sheet in less than one radius of travel", (): void => {
    // The closest edge point is (0, 0, 1/4). Both ends clear the
    // sheet but the midpoint lies 1.5 mm inside the combined radii.
    const radius = 0.125, height = 0.025;
    assert.ok(2 * height < radius);
    assert.ok(0.124 ** 2 + height ** 2 > (radius + 0.0005) ** 2);
    for (const x of [-0.124, -0.25]) {
      const { end, one, span, state } = sweptTriangle(x, radius, height, 2 * height);
      const frame = stepFrame(one, span, state, 0, end, false, { left: 1e9 });
      assert.ok(frame);
      assert.equal(frame.steps.length, 1);
      assert.equal(frame.steps[0].touches.length, 0);
      if (x === -0.124) {
        assert.deepEqual(frame.steps[0].facetPassing, { facet: 0, solid: 0 });
        assert.equal(frame.fault?.passes, true);
      } else {
        assert.equal(frame.steps[0].facetPassing, undefined);
        assert.equal(frame.fault, null);
      }
    }
  });

  test("a point can pass through the sphere and return to the same side", (): void => {
    const { one, span, state, end } = sweptTriangle(0.25);
    const pair = span.meshes!.pairs.find(({ item }) => item === 1);
    assert.ok(pair);
    const mover = one.movers[one.carriers[0]];
    const frames = [[readMover(mover, null, 0, "right"), readMover(mover, null, end, "left")]] as const;
    const readings = readPairs(one, [pair], state.places, state.rigids, end);
    const first = readPairs(one, [pair], state.places, state.rigids, 0)[0];
    const a = first.normal, b = readings[0].normal;
    assert.ok(first.near > 0.75 && readings[0].near > 0.75);
    assert.ok(a.x * b.x + a.y * b.y + a.z * b.z > 0);
    const bound = prepareNearing(one, state, 0, end, { first: 0, last: 3, rigids: false });
    for (const returns of [false, true]) {
      const speeds = state.speeds.slice();
      // The end tangent contributes -h v/8 at the midpoint. This puts
      // (1,0,0) at the sphere centre (1/4,-1/20,1/4) at that instant.
      if (returns) speeds.set([6 / end, 0.4 / end, -2 / end], 3);
      const after = { ...state, speeds };
      const motion = preparePointTravel(one, state, after, frames, 0, end);
      const passing = measurePassing(one, [pair], readings, state, () => motion, frames, 0, 0, bound(after), { left: 1e9 });
      assert.equal(passing > 1, returns);
    }
  });

  test("reports a possible passage through a triangle away from every corner", (): void => {
    for (const x of [0.25, 2]) {
      // The centre crosses y = 0 at one quarter of the step. At
      // x = z = 1/4 its barycentric weights are (1/2, 1/4, 1/4).
      // Both endpoints and the midpoint are clear by at least 0.045 m.
      const { end, one, report, span, state } = sweptTriangle(x);
      const frame = stepFrame(one, span, state, 0, end, false, { left: 1e9 });
      assert.ok(frame);
      assert.equal(frame.steps.length, 1);
      assert.equal(frame.steps[0].touches.length, 0);
      tellFaults(one, [frame]);
      const errors = report.findings.filter(({ kind }) => kind === "undecided");
      if (x === 0.25) {
        assert.deepEqual(frame.steps[0].facetPassing, { facet: 0, solid: 0 });
        assert.equal(errors.length, 1);
        assert.match(errors[0].reason, /triangle 0 may have passed through solid 0/);
      } else {
        assert.equal(frame.steps[0].facetPassing, undefined);
        assert.deepEqual(errors, []);
      }
    }
  });

  test("pairs TR-BDF2 equal halves with 4h/3 and 2h/3 rigid load weights alongside h mesh loads and preserves momentum", (): void => {
    // Non-flown rigid (held on Y to led stand body 9) + pinned triangle mesh in a single nominal mesh substep (1/960 s).
    const dt: number = 1 / 960;
    const mass: number = 2;
    const g: number = 9.81;
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 11,
      during: always,
      a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      directions: Float64Array.of(0, 1, 0),
      turns: false,
      breaks: null,
    };
    const one = prepareLoose(createFindingReport("stepFrame-trbdf2"), {
      bodies: [
        { body: 0, rig: makeBoxRig("box", mass), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
        {
          body: 1,
          rig: makePinnedTriangleRig(),
          loose: [0],
          shape: [],
          pieces: { body: 1, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 3, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        },
      ],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [hold],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -g, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: dt },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, dt, state);
    let arrangeCalls: number = 0;
    const origArrange = span.arrange;
    const countedSpan = {
      ...span,
      arrange: (couplings: Parameters<typeof span.arrange>[0]) => {
        ++arrangeCalls;
        return origArrange(couplings);
      },
    };
    const frame = stepFrame(one, countedSpan, state, 0, dt, false, { left: 1e9 });
    assert.ok(frame !== null && frame.fault === null);
    // Single nominal turn splits into 2 smooth TR-BDF2 halves with zero discarded whole solve.
    assert.equal(frame.steps.length, 2);
    assert.equal(arrangeCalls, 2);
    const [first, second] = frame.steps;
    const h: number = dt / 2;
    assert.ok(Math.abs(first!.length - h) < 1e-12);
    assert.ok(Math.abs(second!.length - h) < 1e-12);
    assert.ok(Math.abs(first!.loadLength! - (4 * h) / 3) < 1e-12);
    assert.ok(Math.abs(second!.loadLength! - (2 * h) / 3) < 1e-12);
    // sweepMeshes sets meshLoadStart separating rigid loads from appended mesh loads.
    assert.ok(first!.meshLoadStart !== undefined && first!.meshLoadStart > 0);
    assert.ok(second!.meshLoadStart !== undefined && second!.meshLoadStart > 0);

    // Integrated hold force on led stand body 9 must satisfy exact linear momentum balance:
    // mass * (vy_end - vy_0) = (-mass * g - fy_on_stand) * dt.
    const { loads } = collectLoads(one, [frame]);
    const holdLoad = loads.find((l) => l.statement === 11);
    assert.ok(holdLoad !== undefined);
    const fy: number = holdLoad.force.coefficients[4]!;
    const dPy: number = mass * (frame.state.rigids[8]! - state.rigids[8]!);
    const impulseY: number = (-mass * g - fy) * dt;
    assert.ok(Math.abs(dPy - impulseY) < 1e-9, `dPy=${dPy} vs impulseY=${impulseY} (fy=${fy})`);
  });

  test("free flight reads no collision frames or cord endpoints without candidate pairs or cords", (): void => {
    for (const count of [8, 16]) {
      const box = makeBoxRig("box", 2, true);
      const link = box.rig.links[0]!;
      const solids = Array.from({ length: count }, (_, i) => ({ ...link.solids[0]!, id: String(i) }));
      const rig = { ...box, rig: { ...box.rig, links: [{ ...link, solids }] } };
      const end: number = 1 / 60;
      const one = prepareLoose(createFindingReport("free-flight"), {
        bodies: [{ body: 0, rig, loose: [], shape: [], pieces: null }],
        led: [], holds: [], contacts: [], changes: [], laws: [],
        gravity: { ...zero, y: -9 }, interval: { start: 0, end },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, start: [], most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, end, state);
      assert.equal(one.solids.length, count);
      assert.equal(span.meets.length, 0);
      let visits: number = 0;
      const watched = new Proxy(one.solids, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key);
        },
      });
      const frame = flyFrame({ ...one, solids: watched }, span, state, 0, end, { left: 1e9 });
      assert.ok(frame);
      assert.ok(Math.abs(frame.state.rigids[1]! + 4.5 * end * end) < 1e-12);
      let reads: number = 0;
      const times = Array.from({ length: count }, (_, i) => i * end / count);
      const points = { ...state, get places(): Float64Array { ++reads; return state.places; } };
      assert.equal(fitReach(one, span, points, times), state.lengths);
      assert.deepEqual({ visits, reads }, { visits: 0, reads: 0 });
    }
  });

  test("regression guard C: skips startup speculation on initial impulse, distinguishes budget exhaustion, and matches nominal turn counts", (): void => {
    const frameDt: number = 1 / 60;
    // 1. Quiet isolated rigid in 1/60 s -> 1 nominal turn (2 smooth startup halves at state.step=0, then 1 turn on next frame).
    const quiet = prepareLoose(createFindingReport("guardC-quiet"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 1), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 * frameDt },
      start: [],
      most: 1e9,
    });
    const qState = createState(quiet, layStart(quiet, 0), 0, quiet.rest);
    const qSpan = prepareSpan(quiet, 0, 2 * frameDt, qState);
    const f1 = stepFrame(quiet, qSpan, qState, 0, frameDt, false, { left: 1e9 });
    assert.ok(f1 !== null);
    assert.equal(f1.steps.length, 2, "startup splits 1 nominal turn into 2 TR-BDF2 halves");
    const f2 = stepFrame(quiet, qSpan, f1.state, frameDt, 2 * frameDt, false, { left: 1e9 });
    assert.ok(f2 !== null);
    assert.equal(f2.steps.length, 1, "steady quiet isolated rigid takes 1 nominal turn per 1/60 s");

    // 2. Ordinary constrained rigid (hold present) -> 4 nominal turns (240 Hz) in steady 1/60 s.
    const constrained = prepareLoose(createFindingReport("guardC-constrained"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 1), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{ statement: 1, during: always, a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } }, directions: Float64Array.of(0, 1, 0), turns: false, breaks: null }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 * frameDt },
      start: [],
      most: 1e9,
    });
    const cState = createState(constrained, layStart(constrained, 0), 0, constrained.rest);
    const cSpan = prepareSpan(constrained, 0, 2 * frameDt, cState);
    const cf1 = stepFrame(constrained, cSpan, cState, 0, frameDt, false, { left: 1e9 });
    assert.ok(cf1 !== null);
    assert.equal(cf1.steps.length, 5, "4 nominal turns + 1 startup half split = 5 steps on frame 0");
    const cf2 = stepFrame(constrained, cSpan, cf1.state, frameDt, 2 * frameDt, false, { left: 1e9 });
    assert.ok(cf2 !== null);
    assert.equal(cf2.steps.length, 4, "4 nominal 240 Hz turns on steady constrained rigid");

    // The first box supports a second one. Their clock is fixed by the
    // coupling before solving, even at rest and under different loads.
    for (const y of [0, -9.81]) {
      const hold = constrained.props.holds[0]!;
      const pair = prepareLoose(createFindingReport("coupled"), {
        ...constrained.props,
        bodies: [constrained.props.bodies[0]!, {
          ...constrained.props.bodies[0]!, body: 1, rig: makeBoxRig("second", 2),
        }],
        holds: [hold, {
          ...hold, statement: 2, b: { type: "link", body: 1, link: 0, at: { position: zero, rotation: still } },
        }],
        gravity: { ...zero, y },
      });
      const initial = createState(pair, layStart(pair, 0), 0, pair.rest);
      const span = prepareSpan(pair, 0, 2 * frameDt, initial);
      const first = stepFrame(pair, span, initial, 0, frameDt, false, { left: 1e9 });
      assert.ok(first);
      const next = stepFrame(pair, span, first.state, frameDt, 2 * frameDt, false, { left: 1e9 });
      assert.ok(next);
      assert.equal(next.steps.length, 16);
      for (const body of [0, 1])
        assert.ok(Math.abs(next.state.rigids[body * STATE + 1]!) <= pair.distance);
    }

    // 3. Mesh frame -> 16 nominal turns (960 Hz).
    const meshCase = prepareLoose(createFindingReport("guardC-mesh"), {
      bodies: [{
        body: 0,
        rig: makePinnedTriangleRig(),
        loose: [0],
        shape: [],
        pieces: { body: 0, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: frameDt },
      start: [],
      most: 1e9,
    });
    const mState = createState(meshCase, layStart(meshCase, 0), 0, meshCase.rest);
    const mSpan = prepareSpan(meshCase, 0, frameDt, mState);
    const mf = stepFrame(meshCase, mSpan, mState, 0, frameDt, false, { left: 1e9 });
    assert.ok(mf !== null);
    assert.equal(mf.steps.length, 16, "16 nominal 960 Hz mesh turns per 1/60 s");
    assert.equal(mf.states.length, 17);
    assert.equal(new Set(mf.states.map(({ places }) => places.buffer)).size, 1);
    assert.equal(new Set(mf.states.map(({ speeds }) => speeds.buffer)).size, 1);

    // 4. Initial impulse takes 1 full first turn (no TR-BDF2 startup split) and imparts J once.
    const impulseCase = prepareLoose(createFindingReport("guardC-impulse"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [
        {
          statement: 2,
          type: "impulse",
          during: { start: 0, end: 0 },
          size: null,
          moment: null,
          impulse: { x: 4, y: 0, z: 0 },
          at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
        },
      ],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 480 },
      start: [],
      most: 1e9,
    });
    const iState = createState(impulseCase, layStart(impulseCase, 0), 0, impulseCase.rest);
    const iSpan = prepareSpan(impulseCase, 0, 1 / 480, iState);
    const iFrame = stepFrame(impulseCase, iSpan, iState, 0, 1 / 480, false, { left: 1e9 });
    assert.ok(iFrame !== null);
    assert.equal(iFrame.steps.length, 1, "initial impulse skips TR-BDF2 startup speculation");
    assert.equal(iFrame.steps[0]!.loadLength, undefined);
    // Momentum change: J = 4 N*s on mass 2 kg => vx = 2 m/s.
    assert.ok(Math.abs(iFrame.state.rigids[7]! - 2) < 1e-6, `vx=${iFrame.state.rigids[7]}`);

    // 5. Exhausted budget returns null (distinct from a no-answer standStep).
    const exhausted = stepFrame(quiet, qSpan, qState, 0, frameDt, false, { left: 1 });
    assert.equal(exhausted, null);
    assert.ok(STATE === 13);
  });

  test("preserves exact power-of-two unit scaling, uninterrupted vs split clock parity, and cold A isolation after failed B", (): void => {
    const baseDt: number = 1 / 64;
    const baseG: number = 8;
    const baseM: number = 2;
    const baseV0: number = 1;

    function runScaled(sL: number, sT: number, sM: number) {
      const dt: number = baseDt * sT;
      const g: number = baseG * (sL / (sT * sT));
      const m: number = baseM * sM;
      const v0: number = baseV0 * (sL / sT);
      const inertia: number = 0.01 * sM * sL * sL;
      const one = prepareLoose(createFindingReport(`unit-${sL}-${sT}-${sM}`), {
        bodies: [{
          body: 0,
          rig: makeBoxRig("box", m),
          loose: [],
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: zero }],
          pieces: null,
        }],
        led: [],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: { x: 0, y: -g, z: 0 },
        tolerance: { distance: 0.001 * sL, angle: 0.1, time: 0.001 * sT },
        interval: { start: 0, end: dt },
        start: [{
          part: { body: 0, link: null, loose: null },
          places: Float64Array.of(0, 1 * sL, 0, 0, 0, 0, 1),
          speeds: Float64Array.of(v0, 0, 0, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        }],
        most: 1e9,
      });
      const st = createState(one, layStart(one, 0), 0, one.rest);
      st.rigids[1] = 1 * sL;
      st.rigids[7] = v0;
      st.rigidsBefore.set(st.rigids);
      const sp = prepareSpan(one, 0, dt, st);
      const fr = stepFrame(one, sp, st, 0, dt, false, { left: 1e9 });
      assert.ok(fr !== null);
      return {
        x: fr.state.rigids[0]! / sL,
        y: fr.state.rigids[1]! / sL,
        vx: fr.state.rigids[7]! / (sL / sT),
        vy: fr.state.rigids[8]! / (sL / sT),
        state: fr.state,
        one,
        sp,
      };
    }

    // 1. Power-of-two length/time/mass scaling produces identical dimensionless trajectories and analytic gravity kinematics.
    const ref = runScaled(1, 1, 1);
    const scaled = runScaled(4, 2, 8);
    assert.ok(Math.abs(ref.x - baseV0 * baseDt) < 1e-12);
    assert.ok(Math.abs(ref.y - (1 - 0.5 * baseG * baseDt * baseDt)) < 1e-12);
    assert.ok(Math.abs(ref.vy - -baseG * baseDt) < 1e-12);
    assert.ok(Math.abs(scaled.x - ref.x) < 1e-12);
    assert.ok(Math.abs(scaled.y - ref.y) < 1e-12);
    assert.ok(Math.abs(scaled.vx - ref.vx) < 1e-12);
    assert.ok(Math.abs(scaled.vy - ref.vy) < 1e-12);

    // 2. Unrelated failed solve B (budget exhaustion) leaves saved state A arrays untouched and cold A parity exact.
    const snapRigids = ref.state.rigids.slice();
    const failedB = stepFrame(ref.one, ref.sp, ref.state, baseDt, 2 * baseDt, false, { left: 0 });
    assert.equal(failedB, null);
    assert.deepEqual(ref.state.rigids, snapRigids, "failed B must not mutate A's saved arrays");
    const afterA = stepFrame(ref.one, ref.sp, ref.state, baseDt, 2 * baseDt, false, { left: 1e9 });
    const coldA = stepFrame(ref.one, ref.sp, { ...ref.state, rigids: snapRigids.slice() }, baseDt, 2 * baseDt, false, { left: 1e9 });
    assert.ok(afterA !== null && coldA !== null);
    assert.deepEqual(afterA.state.rigids, coldA.state.rigids);
  });

  test("gates TR-BDF2 startup on active breakable mesh pins and mesh holds while preserving BDF2 after startup", (): void => {
    const dt: number = 1 / 960;
    function makeFreeTriangleRig(): IAutoMovieResolvedRig {
      return {
        rig: {
          type: "rig",
          id: "cloth",
          links: [{ id: "root", mass: null, solids: [] }],
          materials: [{ id: "linen" }],
          loose: [
            {
              type: "sheet",
              id: "sheet",
              triangles: Uint32Array.of(0, 1, 2),
              thickness: 0.001,
              density: 0.2,
              stretch: 1000,
              shear: 500,
              bend: 1e-5,
              material: "linen",
              damping: 0,
              rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1),
              fixed: [],
            },
          ],
        },
        digest: "cloth-free",
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [],
        sites: [],
        shares: [],
        couplings: [],
        ends: [],
        carriers: [],
        symmetries: [],
        mass: null,
      };
    }

    const rigidHold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 10,
      during: always,
      a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      directions: Float64Array.of(0, 1, 0),
      turns: false,
      breaks: null,
    };

    function runWithMeshHold(
      directions: Float64Array,
      during: { readonly start: number; readonly end: number },
      alreadyParted: boolean,
      breaksFactor: number | null,
    ) {
      // First build to read vertex 0's lumped mass m so threshold = 1.5 * m / dt.
      const baseHold = (breaks: number | null): AutoMoviePhysicsLooseSimulation.IHold => ({
        statement: 20,
        during,
        a: { type: "points", body: 1, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
        b: { type: "link", body: 9, link: 0, at: { position: { x: 0, y: 3, z: 0 }, rotation: still } },
        directions,
        turns: false,
        breaks,
      });
      const probeOne = prepareLoose(createFindingReport("mesh-hold-probe"), {
        bodies: [
          { body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
          {
            body: 1,
            rig: makeFreeTriangleRig(),
            loose: [0],
            shape: [],
            pieces: { body: 1, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 3, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
          },
        ],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
        holds: [rigidHold, baseHold(null)],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 0.002, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 2 * dt },
        start: [],
        most: 1e9,
      });
      const m0: number = probeOne.masses[0]!;
      const threshold: number | null = breaksFactor === null ? null : (breaksFactor * m0) / dt;
      const one = prepareLoose(createFindingReport("mesh-hold-gate"), {
        bodies: [
          { body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null },
          {
            body: 1,
            rig: makeFreeTriangleRig(),
            loose: [0],
            shape: [],
            pieces: { body: 1, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 3, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
          },
        ],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
        holds: [rigidHold, baseHold(threshold)],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 0.002, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 2 * dt },
        start: [],
        most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      // Initial pinned point speed = 1 along X; other points at rest.
      state.speeds[0] = 1;
      if (alreadyParted) state.parted[1] = 1;
      const span = prepareSpan(one, 0, 2 * dt, state);
      let arrangeCalls: number = 0;
      const origArrange = span.arrange;
      const countedSpan = {
        ...span,
        arrange: (couplings: Parameters<typeof span.arrange>[0]) => {
          ++arrangeCalls;
          return origArrange(couplings);
        },
      };
      const frame = stepFrame(one, countedSpan, state, 0, dt, false, { left: 1e9 });
      return { one, span, state, frame, arrangeCalls };
    }

    // 1. Stationary breakable triangle pin (9-dir identity, node = -1): skips TR-BDF2 half-step,
    // stays intact under full-step reaction m/dt < 1.5*m/dt (whereas half-step 2*m/dt would break!).
    const pinRun = runWithMeshHold(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), always, false, 1.5);
    assert.ok(pinRun.frame !== null && pinRun.frame.fault === null);
    assert.equal(pinRun.frame.steps.length, 1, "active breakable mesh pin must take 1 full H step");
    assert.equal(pinRun.arrangeCalls, 1);
    assert.equal(pinRun.frame.steps[0]!.loadLength, undefined);
    assert.deepEqual(pinRun.frame.steps[0]!.parted, []);
    assert.equal(pinRun.frame.state.parted[1], 0);

    // 2. Ordinary breakable mesh level hold (3-dir along X, node = -1): same protection.
    const levelRun = runWithMeshHold(Float64Array.of(1, 0, 0), always, false, 1.5);
    assert.ok(levelRun.frame !== null && levelRun.frame.fault === null);
    assert.equal(levelRun.frame.steps.length, 1, "active breakable mesh level hold must take 1 full H step");
    assert.equal(levelRun.arrangeCalls, 1);
    assert.equal(levelRun.frame.steps[0]!.loadLength, undefined);
    assert.deepEqual(levelRun.frame.steps[0]!.parted, []);
    assert.equal(levelRun.frame.state.parted[1], 0);

    // 3. Inactive control (outside during) and already-parted control still allow TR-BDF2 startup (2 halves).
    const inactiveRun = runWithMeshHold(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), { start: 10, end: 20 }, false, 1.5);
    assert.ok(inactiveRun.frame !== null);
    assert.equal(inactiveRun.frame.steps.length, 2, "inactive breakable mesh hold must not suppress TR-BDF2");
    const partedRun = runWithMeshHold(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), always, true, 1.5);
    assert.ok(partedRun.frame !== null);
    assert.equal(partedRun.frame.steps.length, 2, "already parted mesh hold must not suppress TR-BDF2");

    // 4. Active rigid breakable hold skips startup split on step 1, then retains BDF2 (step > 0) on step 2.
    const rigidBreakOne = prepareLoose(createFindingReport("rigid-break-bdf2"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{ ...rigidHold, breaks: 1000 }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 2 / 240 },
      start: [],
      most: 1e9,
    });
    const rbState = createState(rigidBreakOne, layStart(rigidBreakOne, 0), 0, rigidBreakOne.rest);
    const rbSpan = prepareSpan(rigidBreakOne, 0, 2 / 240, rbState);
    const rbFrame = stepFrame(rigidBreakOne, rbSpan, rbState, 0, 2 / 240, false, { left: 1e9 });
    assert.ok(rbFrame !== null);
    assert.equal(rbFrame.steps.length, 2, "2 nominal steps with no startup split");
    assert.ok(rbFrame.steps[0]!.state.step > 0, "step 1 hands nonzero prior step to BDF2 on step 2");
  });

  test.each([0.47, 0.5, 0.61])("a box that goes past another one %d m away in one step is caught where they meet", (gap): void => {
    const [speed, end]: readonly [number, number] = [260, 1 / 240];
    const inertia: Float64Array = Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0);
    const one = prepareLoose(createFindingReport("passing"), {
      bodies: [1, 1000].map((mass, body) => ({
        body, rig: makeBoxRig(`box${body}`, mass, true), loose: [], shape: [{ second: 0, centre: zero, inertia, inner: zero }], pieces: null,
      })),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end },
      start: [[0, speed], [0.2 + gap, 0]].map(([x, v], body) => ({
        part: { body, link: null, loose: null }, places: Float64Array.of(x!, 0, 0, 0, 0, 0, 1), speeds: Float64Array.of(v!, 0, 0, 0, 0, 0), rest: null, memory: new Float64Array(0),
      })),
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    state.rigids.set([0, 0, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, 0], 0);
    state.rigids.set([0.2 + gap, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], STATE);
    const frame = stepFrame(one, prepareSpan(one, 0, end, state), state, 0, end, false, { left: 1e9 });
    assert.ok(frame !== null && frame.fault === null, frame?.fault?.reason);
    const struck = frame.steps.filter(({ strikes }) => strikes.length > 0);
    assert.equal(struck.length, 1);
    assert.ok(Math.abs(speed * struck[0]!.second - gap) <= one.distance + 1e-9, `after ${speed * struck[0]!.second} m`);
    const apart: number = frame.state.rigids[STATE]! - frame.state.rigids[0]!;
    assert.ok(apart >= 0.2 - one.distance - 1e-9, `${apart} m between their middles`);

    // At a bilateral impact a loss of d metres by the first mass
    // balances a gain of d/1000 by the other. A common drift in y
    // survives the sum, even when every increment is below tolerance
    // and both bodies return to their expected centre at the end.
    const origin = frame.states[0];
    for (const drift of [0, 0.0004]) {
      const report = createFindingReport("centre-of-mass");
      const states = [0, 1, 2, 3, 2, 1, 0].map((count, i) => {
        const second = i * end / 6;
        const rigids = origin.rigids.slice();
        const lost = speed * Math.max(0, second - gap / speed);
        rigids[0] += speed * second - lost;
        rigids[STATE] += lost / 1000;
        rigids[1] = rigids[STATE + 1] = count * drift;
        return { ...origin, rigids, second };
      });
      tellMassDrift({ ...one, report }, [{ ...frame, states }]);
      if (!drift) assert.deepEqual(report.findings, []);
      else {
        assert.equal(report.findings.length, 1);
        const [finding] = report.findings;
        assert.equal(finding.kind, "undecided");
        assert.ok(Array.isArray(finding.value));
        assert.equal(finding.value[0], states[3].second);
        assert.ok(Math.abs(finding.value[1] - 3 * drift) <= 4 * Number.EPSILON);
      }
    }

    // At that impact move the stored roots towards one another. Each
    // individual miss is less than the allowance. Their sum can exceed it.
    const impact = struck[0]!;
    const hit = impact.hits.find(({ strikes }) => strikes);
    assert.ok(hit);
    const meet = { ...hit.meet, rule: { ...hit.meet.rule, give: null, layers: [] } };
    // Equal and opposite mass errors are invisible to the group sum.
    // Send one newton second from the first box to the second, then
    // reverse that transfer in two steps of constant force. The first
    // centre has successive x speeds -1, 0, 1, 1, 1, 1, 1 m/s.
    const h = 1 / 1024;
    const initial = origin.rigids.slice();
    initial[7] = 0;
    assert.deepEqual([meet.a, meet.b], [0, 1]);
    for (const [drift, rate] of [[0, 0], [0.0004, 0], [0, 16]]) {
      const report = createFindingReport("reaction-transport");
      const rows: ILooseStep[] = [0, -0.5, 0, 1, 2, 3, 4].map((offset, i): ILooseStep => {
        const rigids = initial.slice();
        const shift = Math.min(i, 6 - i) * drift;
        rigids[0] += offset * h;
        rigids[STATE] -= offset * h / 1000;
        rigids[1] += shift;
        rigids[STATE + 1] -= shift / 1000;
        rigids[7] = Math.min(1, i - 1);
        rigids[STATE + 7] = -rigids[7] / 1000;
        const balance = i === 1 ? { far: 0, reach: h / 2, rate: h }
          : i === 2 ? { far: -1 / 3, reach: 2 * h / 3, rate: 2 * h / 3 }
          : { far: 0, reach: h, rate: h };
        const force = i === 1 || i === 2 ? 1 / h : 0;
        return {
          ...impact, second: (i + 1) * h, length: h, balance, state: { ...impact.state, rigids },
          hits: i > 2 ? [] : [{ ...hit, meet, strikes: i === 0, force: [force, 0, 0] as const }],
          strikes: i === 0 ? [{ ...impact.strikes[0], meet, impulse: [1, 0, 0] as const }] : [],
        };
      });
      // Opposite incoming y momenta cancel exactly in the centre.
      // The first position at h/2 misses by h v / 8, even though the
      // strike leaves a perfect outgoing rate and both positions agree.
      const incoming = initial.slice();
      incoming[8] = rate;
      incoming[STATE + 8] = -rate / 1000;
      const states = [{ ...origin, rigids: initial }, { ...origin, second: h, rigids: incoming },
        ...rows.map(({ second, state }) =>
        ({ ...origin, second, rigids: state.rigids }))];
      const sequence = [{ ...frame, states, steps: rows, state: rows.at(-1)!.state, end: 7 * h }];
      tellMassDrift({ ...one, report }, sequence);
      assert.deepEqual([...report.findings], []);
      tellImpulseDrift({ ...one, report }, sequence, initial);
      if (!rate && !drift) {
        // A support trial repeats the load without moving the boxes.
        // The next contact inherits the displacement error once, even
        // though the stop has projected both velocities to zero.
        const force = 0.0004 / (h * h);
        const state = { ...impact.state, rigids: initial };
        const load = { ...hit, meet, strikes: false, force: [0, force, 0] as const };
        const first = { ...rows[0], hits: [load], strikes: [], state };
        const last = { ...first, second: 4 * h, hits: [{ ...load, turns: true, force: [0, 0, 0] as const }] };
        const sample = (second: number) => ({ ...origin, second, rigids: initial });
        const resting = { ...frame, state, steps: [first], stopped: true as const };
        const history = tellImpulseDrift({ ...one, report }, [
          { ...frame, state, steps: [first], states: [sample(0), sample(h)], end: h },
          { ...resting, start: h, end: 2 * h, states: [sample(h), sample(2 * h)] },
          { ...resting, start: 2 * h, end: 3 * h, states: [sample(2 * h), sample(3 * h)] },
          { ...frame, state, steps: [last], states: [sample(3 * h), sample(4 * h)], start: 3 * h, end: 4 * h },
        ], initial);
        const after = history?.get(last.hits[0]);
        assert.ok(typeof after === "number" && Math.abs(after - 0.0004 * (1 + 1 / 1000)) < 1e-12);
        assert.deepEqual([...report.findings], []);

        // A new friction state after lift-off. A 0.4 mm centre error
        // and 0.2 mm of fitting leave just 0.4 mm for this contact.
        const row = rows[4];
        row.state.rigids[1] += 0.0004;
        const pieces = [0, 1].map((body) => {
          const at = STATE * body;
          const values = row.state.rigids;
          const place = Array.from(values.subarray(at, at + 3));
          place[1] += 0.0001;
          return {
            body, interval: { start: 0, end: 7 * h }, holder: -1,
            place: stillCurve("place", place),
            attitude: stillCurve("attitude", Array.from(values.subarray(at + 3, at + 7))),
            coordinates: [], still: new Float64Array(0),
          };
        });
        for (const depth of [0.0003, 0.0005]) {
          const reentry: ILooseStep = { ...row, hits: [{ ...hit, meet, depth, turns: true, strikes: false, force: [0, 0, 0] as const }] };
          const steps = rows.map((step) => step === row ? reentry : step);
          const track = { ...sequence[0], steps };
          const check = createFindingReport("re-entry");
          const errors = tellImpulseDrift({ ...one, report: check }, [track], initial);
          assert.deepEqual([...check.findings], []);
          if (depth < 0.0004) {
            // A prescribed support supplied a reaction without the discrete
            // balance weights. The later re-entry cannot start afresh.
            const interrupted = createFindingReport("interrupted support");
            const missing = { ...track, steps: steps.map((step, i) => i === 1 ? { ...step, balance: undefined } : step) };
            const bounds = tellImpulseDrift({ ...one, report: interrupted }, [missing], initial);
            assert.equal(bounds?.get(reentry.hits[0]), null);
            tellContactFit({ ...one, report: interrupted }, [{ ...track, steps: [reentry] }], [], pieces, undefined, bounds);
            assert.equal(interrupted.findings.length, 1);
            assert.equal(interrupted.findings[0].kind, "undecided");
            assert.deepEqual(interrupted.findings[0].value, [5 * h, meet.a, meet.b]);
          }
          tellContactFit({ ...one, report: check }, [{ ...track, steps: [reentry] }], [], pieces, undefined, errors);
          if (depth < 0.0004) assert.deepEqual(check.findings, []);
          else {
            assert.equal(check.findings.length, 1);
            const [finding] = check.findings;
            assert.equal(finding.kind, "undecided");
            assert.ok(Array.isArray(finding.value));
            assert.equal(finding.value[0], 5 * h);
            assert.ok(Math.abs(finding.value[1] - 0.0011) < 1e-12);
          }
        }
      }
      if (rate) {
        assert.ok(h * rate / 8 > one.distance);
        assert.equal(report.findings.length, 1);
        const [finding] = report.findings;
        assert.equal(finding.kind, "undecided");
        assert.ok(Array.isArray(finding.value));
        assert.deepEqual(finding.value.slice(0, 2), [h, 0]);
        assert.ok(Math.abs(finding.value[2] - h * rate / 3) <= 4 * Number.EPSILON);
      } else if (!drift) assert.deepEqual(report.findings, []);
      else {
        assert.equal(report.findings.length, 1);
        const [finding] = report.findings;
        assert.equal(finding.kind, "undecided");
        assert.ok(Array.isArray(finding.value));
        assert.deepEqual(finding.value.slice(0, 2), [4 * h, 0]);
        assert.ok(Math.abs(finding.value[2] - 3 * drift) <= 4 * Number.EPSILON);
      }
    }

    const steps = [{ ...impact, hits: [{ ...hit, meet, depth: 0 }] }];
    for (const share of [0.375, 0.625]) {
      const report = createFindingReport("both-roots");
      const pieces = [0, 1].map((body) => {
        const at = STATE * body;
        const values = impact.state.rigids;
        const place = Array.from(values.subarray(at, at + 3));
        place[0] += (body ? -1 : 1) * share * one.distance;
        return {
          body, interval: { start: 0, end }, holder: -1,
          place: stillCurve("place", place),
          attitude: stillCurve("attitude", Array.from(values.subarray(at + 3, at + 7))),
          coordinates: [], still: new Float64Array(0),
        };
      });
      tellContactFit({ ...one, report }, [{ ...frame, steps }], [], pieces);
      if (share < 0.5) assert.deepEqual(report.findings, []);
      else {
        assert.equal(report.findings.length, 1);
        const [finding] = report.findings;
        assert.equal(finding.kind, "undecided");
        assert.ok(Array.isArray(finding.value));
        assert.equal(finding.value[0], impact.second);
        assert.ok(Math.abs(finding.value[1] - 2 * share * one.distance) <= 4 * Number.EPSILON);
      }
    }
  });

  test.each([1.05, 1.3, 1.5, 1.77, 1.95])("a hold parts under a load that grows in step %d after few tries", (at): void => {
    const [breaks, parts, end]: readonly [number, number, number] = [100, at / 240, 1 / 60];
    const one = prepareLoose(createFindingReport("growing-load-tries"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{
        statement: 1, during: always, directions: Float64Array.of(0, 1, 0), turns: false, breaks,
        a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      }],
      contacts: [], changes: [], gravity: zero, start: [], most: 1e9,
      laws: [{
        type: "force", statement: 2, during: always, force: { x: 0, y: 1, z: 0 }, moment: null,
        size: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, breaks / parts, 0, 0) },
        at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
      }],
      tolerance: { distance: 0.001, angle: 0.1, time: 0.0001 },
      interval: { start: 0, end },
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, end, state);
    let solves: number = 0;
    const counted = { ...span, arrange: (couplings: Parameters<typeof span.arrange>[0]) => { ++solves; return span.arrange(couplings); } };
    const frame = stepFrame(one, counted, state, 0, end, false, { left: 1e9 });
    const last: number = frame!.steps.findIndex((step) => step.parted.length > 0);
    const [before, parting] = [frame!.steps[last - 1]!, frame!.steps[last]!];
    // It bears all of its load up to the begin of that step and less than its load at the end.
    assert.ok(before.loaded! <= 1 && parting.loaded! > 1, `${before.loaded} and ${parting.loaded}`);
    assert.ok(parting.length <= (1 / 240 / 16) * (1 + 1e-9), `a step of ${parting.length} s`);
    // Halving takes 6 or 7 for these seconds.
    assert.ok(solves <= 5, `${solves} steps were solved`);
    // The hold gives way a little, so its load lags behind.
    assert.ok(Math.abs(parting.second - parts) <= 0.001, `${parting.second - parts} s behind`);
  });

  test("a hold under a load that grows parts within the tolerance of a second", (): void => {
    // The box stands, so the hold bears all of the load, and it bears 100 N.
    const [breaks, parts, time, end]: readonly number[] = [100, 1.3 / 240, 0.001, 1 / 60];
    const one = prepareLoose(createFindingReport("growing-load"), {
      bodies: [{ body: 0, rig: makeBoxRig("box", 2), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
      holds: [{
        statement: 1, during: always, directions: Float64Array.of(0, 1, 0), turns: false, breaks: breaks!,
        a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      }],
      contacts: [], changes: [], gravity: zero, start: [], most: 1e9,
      laws: [{
        type: "force", statement: 2, during: always, force: { x: 0, y: 1, z: 0 }, moment: null,
        size: { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, breaks! / parts!, 0, 0) },
        at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
      }],
      tolerance: { distance: 0.001, angle: 0.1, time: time! },
      interval: { start: 0, end: end! },
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const frame = stepFrame(one, prepareSpan(one, 0, end!, state), state, 0, end!, false, { left: 1e9 });
    const parted = frame!.steps.filter((step) => step.parted.length > 0).map(({ second }) => second - parts!);
    assert.equal(parted.length, 1);
    assert.ok(parted[0]! >= 0 && parted[0]! <= time!, `${parted[0]} s behind`);
  });

  test("restarts via 2nd-order TR-BDF2 on >2x step-size increases and keeps rotated principal-axis spins in turnsEvenly (#8853)", (): void => {
    const g: number = 9.81;
    const fineDt: number = 1 / 960;
    const coarseDt: number = 1 / 240;
    const one = prepareLoose(createFindingReport("step-ratio-restart"), {
      bodies: [{ body: 0, rig: makeBoxRig("ball", 0.5), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(5e-4, 5e-4, 5e-4, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -g, z: 0 },
      tolerance: { distance: 1e-5, angle: 1e-3, time: 1e-4 },
      interval: { start: 0, end: 0.1 },
      start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 1, 0, -0.2705980500730985, -0.2705980500730985, -0.6532814824381883, 0.6532814824381883), speeds: Float64Array.of(0, 4.665, -4.665, -360, 0, 0), rest: null, memory: new Float64Array(0) }],
      most: 1e9,
    });
    const baseState = unpackMemory(one, one.props.start as readonly AutoMoviePhysicsLooseSimulation.IState[]).state;
    const span = prepareSpan(one, 0, 0.1, baseState);
    assert.ok(Math.abs(baseState.rigids[10]!) > 6, "sphere starts spinning at -2*pi rad/s");
    // 1. Rotated isotropic sphere has non-zero binary64 rounding in R*I*R^T*omega but still turns evenly.
    assert.equal(turnsEvenly(one, baseState, 0, 1 / 60), true, "rotated isotropic sphere turns evenly");
    // Off-axis asymmetric inertia must remain false so Euler precession is integrated.
    const asym = prepareLoose(createFindingReport("asym-precess"), {
      bodies: [{ body: 0, rig: makeBoxRig("asym", 1), loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.02, 0.03, 0, 0, 0), inner: zero }], pieces: null }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 1e-4, angle: 1e-3, time: 1e-4 }, interval: { start: 0, end: 0.1 },
      start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 0, 0, 0, 0, 0, 1), speeds: Float64Array.of(0, 0, 0, 10, 200, 5), rest: null, memory: new Float64Array(0) }],
      most: 1e9,
    });
    const asymState = unpackMemory(asym, asym.props.start as readonly AutoMoviePhysicsLooseSimulation.IState[]).state;
    assert.equal(turnsEvenly(asym, asymState, 0, 1 / 60), false, "off-axis asymmetric spin does not turn evenly");

    // 2. Transition from a 1/960 s prior step to a 1/240 s frame (4x > 2x BDF-2 ratio) must restart
    // via TR-BDF2 and stay exact under constant gravity instead of dropping ~8.5e-5 m in BDF-1.
    const fine = stepFrame(one, span, baseState, 0, fineDt, false, { left: 1e9 });
    assert.ok(fine !== null);
    const fineEnd = fine.state;
    const coarse = stepFrame(one, span, fineEnd, fineDt, fineDt + coarseDt, false, { left: 1e9 });
    assert.ok(coarse !== null);
    assert.equal(coarse.steps.length, 2, "4x step-size jump splits first turn into 2 TR-BDF2 halves");
    const totalT = fineDt + coarseDt;
    const expectedY = 1 + 4.665 * totalT - 0.5 * g * totalT * totalT;
    assert.ok(Math.abs(coarse.state.rigids[1]! - expectedY) < 1e-11, `y=${coarse.state.rigids[1]} vs ${expectedY}`);
    // Steady follow-up step of the same 1/240 s (ratio = 2 <= MAX_BDF2_RATIO) takes 1 BDF-2 step.
    const steady = stepFrame(one, span, coarse.state, totalT, totalT + coarseDt, false, { left: 1e9 });
    assert.ok(steady !== null);
    assert.equal(steady.steps.length, 1, "steady follow-up at ratio 2 takes 1 BDF-2 step");
    const nextT = totalT + coarseDt;
    const expectedNextY = 1 + 4.665 * nextT - 0.5 * g * nextT * nextT;
    assert.ok(Math.abs(steady.state.rigids[1]! - expectedNextY) < 1e-11, `next y=${steady.state.rigids[1]} vs ${expectedNextY}`);
    assert.ok(readMomenta(one.rigids, steady.state.rigids, nextT).length === 3);
  });
});
