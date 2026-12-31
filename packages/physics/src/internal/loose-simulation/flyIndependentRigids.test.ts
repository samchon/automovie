import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve, IAutoMovieWorkObserver } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { createState } from "./createState";
import { flyFrame } from "./flyFrame";
import { flyIndependentRigids } from "./flyIndependentRigids";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { runLoose } from "./runLoose";
import { stepFrame } from "./stepFrame";
import { storeRigids } from "./storeRigids";
import { sweepMeshes } from "./sweepMeshes";

describe("flyIndependentRigids mechanical-island gating", (): void => {
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeMixedCase(withMeshHoldOnRigid: boolean) {
    const clothRig: IAutoMovieResolvedRig = {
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
            fixed: [{ link: "root", points: Uint32Array.of(0) }],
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
    const rigidRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "box",
        links: [{ id: "root", mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } }, solids: [] }],
        materials: [],
      },
      digest: "box",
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
    const one = prepareLoose(createFindingReport("flyIndependentRigids"), {
      bodies: [
        {
          body: 0,
          rig: clothRig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            place: stillCurve("place", [0, 2, 0]),
            attitude: stillCurve("attitude", [0, 0, 0, 1]),
            coordinates: [],
            still: new Float64Array(0),
          },
        },
        {
          body: 1,
          rig: rigidRig,
          loose: [],
          shape: [],
          pieces: null,
        },
      ],
      led: [],
      holds: withMeshHoldOnRigid
        ? [
            {
              statement: 5,
              during: { start: 0, end: 1 },
              a: { type: "points", body: 0, part: 0, points: Uint32Array.of(1), weights: Float64Array.of(1) },
              b: { type: "link", body: 1, link: 0, at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
              directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
              turns: false,
              breaks: null,
            },
          ]
        : [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: [],
      most: 1e7,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    return { one, span, state };
  }

  test("rejects independent flight when a mesh hold attaches to a dynamic rigid body, and allows it when decoupled", (): void => {
    const coupled = makeMixedCase(true);
    assert.equal(flyIndependentRigids(coupled.one, coupled.span, coupled.state, 0, 1 / 60), null);

    const decoupled = makeMixedCase(false);
    const reader = flyIndependentRigids(decoupled.one, decoupled.span, decoupled.state, 0, 1 / 60);
    assert.ok(reader !== null);
  });

  test("regression guard C: decoupled rigid + triangle skips span.arrange completely and follows exact analytic flight", (): void => {
    const { one, span, state } = makeMixedCase(false);
    const dt: number = 1 / 60;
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
    assert.equal(arrangeCalls, 0, "decoupled rigid + pinned triangle must not call span.arrange");
    const y0: number = state.rigids[1]!;
    const yEnd: number = frame.state.rigids[1]!;
    const vyEnd: number = frame.state.rigids[8]!;
    assert.ok(Math.abs(yEnd - (y0 - 0.5 * 9.81 * dt * dt)) < 1e-12, `yEnd=${yEnd}`);
    assert.ok(Math.abs(vyEnd - -9.81 * dt) < 1e-12, `vyEnd=${vyEnd}`);
  });

  test("regression guard C: gates off independent flight when an impulse law or breaking limit acts on the rigid", (): void => {
    const { one, span, state } = makeMixedCase(false);
    // Impulse law on the rigid gates off flyIndependentRigids.
    const withPush = {
      ...span,
      pushes: [{ rigid: 0, push: { second: 0, statement: 1, read: () => {} } }],
    } as unknown as typeof span;
    assert.equal(flyIndependentRigids(one, withPush, state, 0, 1 / 60), null);

    // Outside limit on the rigid that trips (> 0) gates off flyIndependentRigids, while an untripped limit (<= 0) allows it.
    const untrippedLimit = {
      ...span,
      outside: [{ read: () => {}, jumps: [], pushes: [], even: true, release: null, limits: [{ type: "parts" as const, statement: 1, over: () => 0 }] }],
    } as unknown as typeof span;
    assert.ok(flyIndependentRigids(one, untrippedLimit, state, 0, 1 / 60) !== null);
    const trippedLimit = {
      ...span,
      outside: [{ read: () => {}, jumps: [], pushes: [], even: true, release: null, limits: [{ type: "parts" as const, statement: 1, over: () => 1 }] }],
    } as unknown as typeof span;
    assert.equal(flyIndependentRigids(one, trippedLimit, state, 0, 1 / 60), null);

    // Active watcher on the rigid gates off flyIndependentRigids.
    const watchedOne = {
      ...one,
      rigids: one.rigids.map((r) => ({ ...r, watch: () => {} })),
    };
    assert.equal(flyIndependentRigids(watchedOne, span, state, 0, 1 / 60), null);
  });

  test("a free rotor keeps its turns between mesh steps without advancing the sheet again", (): void => {
    const h: number = 1 / 60;
    const { one, span, state } = makeMixedCase(false);
    const control = stepFrame(one, span, state, 0, h, false, { left: 1e9 });
    assert.ok(control);
    const rate: number = 2 * Math.PI * control.count / h;
    const rigids = state.rigids.slice();
    rigids[12] = rate;
    const frame = stepFrame(one, span, { ...state, rigids }, 0, h, false, { left: 1e9 });
    assert.ok(frame);
    assert.equal(frame.count, control.count);
    assert.deepEqual(frame.state.places, control.state.places);
    const attitude = storeRigids(one, [frame])[1]!.attitude!;
    const { times, coefficients } = attitude;
    let piece: number = 0;
    for (let i: number = 1; i < 257; ++i) {
      const second: number = i * h / 257;
      while (times[piece + 1]! < second) ++piece;
      const z = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 16 * piece + 8, second - times[piece]!);
      const w = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 16 * piece + 12, second - times[piece]!);
      const half: number = rate * second / 2;
      const error = 2 * Math.atan2(Math.abs(z * Math.cos(half) - w * Math.sin(half)),
        Math.abs(w * Math.cos(half) + z * Math.sin(half)));
      assert.ok(Math.hypot(z, w) > 0 && error <= one.angle, `missed by ${error} radians at ${second}`);
    }
  });

  test("a field centre crosses a rigid during mixed flight only on an accepted path", (): void => {
    const h: number = 1 / 60;
    for (const reject of [true, false]) {
      const { one, state, span } = makeMixedCase(false);
      const outside: NonNullable<(typeof span.outside)[number]> = {
        read: () => {}, jumps: [], pushes: [], even: true, release: () => outside,
        limits: [
          { type: "inside", statement: 71, over: (t) => 1 - 16 * (t / h - 0.5) ** 2 },
          { type: "parts", statement: 72, over: () => reject ? 1 : -Infinity },
        ],
      };
      const frame = flyIndependentRigids(one, { ...span, outside: [outside] }, state, 0, h);
      assert.equal(frame === null, reject);
      assert.equal(one.report.findings.some(({ reason }) => reason.includes("statement 71")), false);
      if (!reject) {
        runLoose({
          ...one,
          props: { ...one.props, interval: { start: 0, end: h } },
          rigids: one.rigids.map((rigid) => ({ ...rigid, outside })),
        }, state, true, { left: 1e9 });
        const centre = one.report.findings.find(({ kind, reason }) => kind === "missing" && reason.includes("statement 71"));
        assert.ok(centre && Array.isArray(centre.value));
        assert.equal(centre.value[0], 71);
        assert.ok(centre.value[1] > h / 4 && centre.value[1] < 3 * h / 4);
      }
    }
  });

  test("rejects flight on interior-peaking over(t) in both flyIndependentRigids and flyFrame and snaps at first violating nominal step", (): void => {
    const H: number = 1 / 60;
    const { one, span, state } = makeMixedCase(false);
    // Parabolic over(t) = 1 - 16 * (t/H - 0.5)^2: negative at t=0 and t=H (-3), positive (+1) at t=H/2!
    let released: boolean = false;
    const makeOutside = (isReleased: boolean): NonNullable<(typeof span.outside)[number]> => ({
      read: () => {},
      jumps: [],
      pushes: [],
      even: true,
      release: (stmt: number) => {
        if (stmt === 42) {
          released = true;
          return makeOutside(true);
        }
        return makeOutside(isReleased);
      },
      limits: isReleased
        ? []
        : [{
            type: "parts" as const,
            statement: 42,
            over: (t: number) => 1 - 16 * (t / H - 0.5) ** 2,
          }],
    });
    const oneWithOutside = {
      ...one,
      rigids: one.rigids.map((r) => ({ ...r, outside: makeOutside(false) })),
    };
    const spanWithLimit = prepareSpan(oneWithOutside, 0, H, state);
    assert.equal(flyIndependentRigids(oneWithOutside, spanWithLimit, state, 0, H), null);

    // Stepping the frame catches the interior snap once at the first violating nominal step and releases continuation.
    const frame = stepFrame(oneWithOutside, spanWithLimit, state, 0, H, false, { left: 1e9 });
    assert.ok(frame !== null && frame.fault === null);
    const snappedSteps = frame.steps.filter((s) => s.snapped.length > 0);
    assert.equal(snappedSteps.length, 1, "expected exactly one snapped step");
    assert.equal(snappedSteps[0]!.snapped[0]!.statement, 42);
    assert.ok(frame.state.gone.includes(42));
    assert.equal(released, true, "span rebuild must release the snapped statement");

    // Straight uncut rigid-only trajectory in flyFrame must also reject interior-peaking over(t).
    const rigidOnlyOne = prepareLoose(createFindingReport("flyFrame-interior-limit"), {
      bodies: [{
        body: 0,
        rig: {
          rig: {
            type: "rig",
            id: "box",
            links: [{ id: "root", mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } }, solids: [] }],
            materials: [],
          },
          digest: "box",
          links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
          coordinates: [],
          sites: [],
          shares: [],
          couplings: [],
          ends: [],
          carriers: [],
          symmetries: [],
          mass: null,
        },
        loose: [],
        shape: [],
        pieces: null,
      }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: H },
      start: [],
      most: 1e7,
    });
    const rState = createState(rigidOnlyOne, layStart(rigidOnlyOne, 0), 0, rigidOnlyOne.rest);
    const rSpan = {
      ...prepareSpan(rigidOnlyOne, 0, H, rState),
      outside: [makeOutside(false)],
    };
    assert.equal(flyFrame(rigidOnlyOne, rSpan, rState, 0, H, { left: 1e7 }), null);
  });

  test("E6 & W18: mesh frames skip turnsEvenly in chooseStepCount and flight limit checks read constant body shape once without duplicate end check", (): void => {
    const H: number = 1 / 60;
    // E6: mixed cloth + watched rigid never calls shape.stands in chooseStepCount or flyIndependentRigids.
    const mixed = makeMixedCase(false);
    let standsCalls: number = 0;
    const origShape = mixed.one.rigids[0]!.shape;
    const countedShape = {
      ...origShape,
      stands: (a: number, b: number): boolean => {
        ++standsCalls;
        return origShape.stands(a, b);
      },
    };
    const watchedMixed = {
      ...mixed.one,
      rigids: [{ ...mixed.one.rigids[0]!, shape: countedShape, watch: () => {} }],
    };
    const mixedFrame = stepFrame(watchedMixed, mixed.span, mixed.state, 0, H, false, { left: 1e9 });
    assert.ok(mixedFrame !== null && mixedFrame.fault === null);
    assert.equal(standsCalls, 0, `expected 0 shape.stands calls on watched mixed mesh frame, got ${standsCalls}`);

    // W18: untripped "parts" limit reads constant shape once across all checkSteps and does not re-evaluate over(endStop) in marks.
    let shapeReads: number = 0;
    let overCalls: number = 0;
    const countingShape = {
      ...origShape,
      read: (second: number, out: Float64Array): void => {
        ++shapeReads;
        origShape.read(second, out);
      },
    };
    const untrippedOutside = {
      read: () => {},
      jumps: [],
      pushes: [],
      even: true,
      release: null,
      limits: [{
        type: "parts" as const,
        statement: 7,
        over: (): number => {
          ++overCalls;
          return -1;
        },
      }],
    };
    const countedMixedOne = {
      ...mixed.one,
      rigids: [{ ...mixed.one.rigids[0]!, shape: countingShape }],
    };
    const countedMixedSpan = {
      ...mixed.span,
      outside: [untrippedOutside],
    } as unknown as typeof mixed.span;
    const reader = flyIndependentRigids(countedMixedOne, countedMixedSpan, mixed.state, 0, H);
    assert.ok(reader !== null);
    const readsAt16: number = shapeReads;
    assert.equal(overCalls, 16, `expected 16 checkSteps limit checks for 1/60s at 960Hz, got ${overCalls}`);
    // Halving checkSteps via one.time = 1/480 (8 vs 16 checks over the same dt) keeps shapeReads identical (O(1)).
    shapeReads = 0;
    overCalls = 0;
    const halfOne = { ...countedMixedOne, time: 1 / 480 };
    const readerHalf = flyIndependentRigids(halfOne, countedMixedSpan, mixed.state, 0, H);
    assert.ok(readerHalf !== null);
    assert.equal(overCalls, 8);
    assert.equal(shapeReads, readsAt16, `flyIndependentRigids shapeReads must be O(1) independent of checkSteps (${readsAt16} vs ${shapeReads})`);

    // Same W18 check on flyFrame (rigid-only): shape read once for checkSteps + once for readMomenta at end; over called 16 times (no duplicate end check).
    const rigidOnly = prepareLoose(createFindingReport("flyFrame-w18"), {
      bodies: [{
        body: 0,
        rig: {
          rig: {
            type: "rig",
            id: "box",
            links: [{ id: "root", mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } }, solids: [] }],
            materials: [],
          },
          digest: "box",
          links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
          coordinates: [],
          sites: [],
          shares: [],
          couplings: [],
          ends: [],
          carriers: [],
          symmetries: [],
          mass: null,
        },
        loose: [],
        shape: [],
        pieces: null,
      }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: H },
      start: [],
      most: 1e7,
    });
    const rState = createState(rigidOnly, layStart(rigidOnly, 0), 0, rigidOnly.rest);
    const rOrigShape = rigidOnly.rigids[0]!.shape;
    shapeReads = 0;
    overCalls = 0;
    const rOne = {
      ...rigidOnly,
      rigids: [{
        ...rigidOnly.rigids[0]!,
        shape: {
          ...rOrigShape,
          read: (second: number, out: Float64Array): void => {
            ++shapeReads;
            rOrigShape.read(second, out);
          },
        },
      }],
    };
    const rSpan = {
      ...prepareSpan(rOne, 0, H, rState),
      outside: [untrippedOutside],
    } as unknown as ReturnType<typeof prepareSpan>;
    const flown = flyFrame(rOne, rSpan, rState, 0, H, { left: 1e7 });
    assert.ok(flown !== null);
    assert.equal(overCalls, 16, `flyFrame must not double-check over(endStop), got ${overCalls}`);
    const flyReadsAt16: number = shapeReads;
    shapeReads = 0;
    overCalls = 0;
    const flownHalf = flyFrame({ ...rOne, time: 1 / 480 }, rSpan, rState, 0, H, { left: 1e7 });
    assert.ok(flownHalf !== null);
    assert.equal(overCalls, 8);
    assert.equal(shapeReads, flyReadsAt16, `flyFrame shapeReads must be O(1) independent of checkSteps (${flyReadsAt16} vs ${shapeReads})`);
  });

  test("E7: sweepMeshes reuses isotropic pullSheet residual without re-running missMeshes when no post-solve contact moves places", (): void => {
    const H: number = 1 / 60;
    const makeSheetCase = (contraction: number | undefined, across?: number) => {
      const clothRig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig",
          id: "cloth",
          links: [{ id: "root", mass: null, solids: [] }],
          materials: [{ id: "linen" }],
          loose: [{
            type: "sheet",
            id: "sheet",
            triangles: Uint32Array.of(0, 1, 2),
            thickness: 0.001,
            density: 0.2,
            stretch: 1000,
            ...(across !== undefined ? { across } : {}),
            ...(contraction !== undefined ? { contraction } : {}),
            shear: 500,
            bend: 1e-5,
            material: "linen",
            damping: 0.1,
            rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1),
            fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
          }],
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
      const one = prepareLoose(createFindingReport("sweep-e7"), {
        bodies: [{
          body: 0,
          rig: clothRig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            place: stillCurve("place", [0, 2, 0]),
            attitude: stillCurve("attitude", [0, 0, 0, 1]),
            coordinates: [],
            still: new Float64Array(0),
          },
        }],
        led: [],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: H },
        start: [],
        most: 1e7,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, H, state);
      return { one, span, state };
    };
    const wrapShape = (span: ReturnType<typeof prepareSpan>, onRead: () => void) => {
      const origShape = span.meshes!.shape;
      return {
        ...span,
        meshes: {
          ...span.meshes!,
          shape: (second: number) => {
            const s = origShape(second);
            const sh = s.sheets[0]!;
            return {
              ...s,
              sheets: [{
                ...sh,
                get slopes(): Float64Array {
                  onRead();
                  return sh.slopes;
                },
              }],
            };
          },
        },
      };
    };
    const iso = makeSheetCase(0.25);
    const step0 = {
      second: H / 16,
      length: H / 16,
      state: iso.state,
      touches: [],
      laps: [],
      unlapped: [],
      hits: [],
      strikes: [],
      loads: [],
      pushes: [],
      left: 0,
      way: 0,
      missed: 0,
      depth: 0,
      parted: [],
      dropped: [],
      snapped: [],
      loosened: [],
      freed: [],
    };
    let readsSilent: number = 0;
    const resSilent = sweepMeshes(iso.one, wrapShape(iso.span, () => { ++readsSilent; }), iso.state, step0, 0, null, { left: 1e7 }, false, false);
    let readsTells: number = 0;
    const resTells = sweepMeshes(iso.one, wrapShape(iso.span, () => { ++readsTells; }), iso.state, step0, 0, null, { left: 1e7 }, false, true);
    assert.equal(readsTells, readsSilent, `E7: tells=true must reuse pullSheet residual with 0 extra slopes reads (${readsTells} vs ${readsSilent})`);
    assert.ok(resTells.step.missed >= 0 && resSilent.step.missed === 0);

    // Positive control: orthotropic sheet without holds (pullSheet does not run missMeshes) MUST run missMeshes when tells=true.
    const ortho = makeSheetCase(undefined, 500);
    const orthoStep0 = { ...step0, state: ortho.state };
    let orthoSilent: number = 0;
    sweepMeshes(ortho.one, wrapShape(ortho.span, () => { ++orthoSilent; }), ortho.state, orthoStep0, 0, null, { left: 1e7 }, false, false);
    let orthoTells: number = 0;
    sweepMeshes(ortho.one, wrapShape(ortho.span, () => { ++orthoTells; }), ortho.state, orthoStep0, 0, null, { left: 1e7 }, false, true);
    assert.ok(orthoTells > orthoSilent, `positive control: orthotropic tells=true must run missMeshes (${orthoTells} vs ${orthoSilent})`);

    const stopped = new Error("interrupted mesh residual");
    let operations = 0, peak = 0, live = 0, stop = Infinity;
    const work: IAutoMovieWorkObserver = {
      debit(resource, count = 1) {
        if (resource === "operations") operations += count;
        if (operations > stop) throw stopped;
      },
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
    };
    function observed(tells: boolean) {
      const { one, span, state } = makeSheetCase(undefined, 500);
      operations = 0;
      return sweepMeshes({ ...one, work }, span, state, { ...step0, state }, 0, null, { left: 1e7 }, false, tells);
    }
    const silent = observed(false);
    const base = operations;
    assert.ok(base >= 3, "the three point predictions are charged");
    assert.equal(live, 0);
    const told = observed(true);
    assert.deepEqual(told.step.state.places, silent.step.state.places);
    assert.ok(operations >= base + 3, "one triangle in all three residual passes");
    assert.ok(peak >= 3 * 3 * 8);
    assert.equal(live, 0);
    stop = base;
    assert.throws(() => observed(true), (error) => error === stopped);
    assert.equal(live, 0);
  });
});
