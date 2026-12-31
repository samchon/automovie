import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { upperSum } from "./upperSum";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

function sphere(id: string, radius: number): IAutoMovieRigSolid {
  return {
    kind: "sphere",
    id,
    material: "wood",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
  };
}

describe("AutoMoviePhysicsClearanceProof.proveOpeningPieces (#8813)", (): void => {
  test("preserves ordered blocked pieces across two distinct interruptions of different depth", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphere("traveler", 0.1)] },
        { parent: -1, line: null, solids: [sphere("door", 0.1)] },
      ],
    });
    assert.equal(prepared.success, true);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);

    // Over [0, 3) s: door dips twice toward traveler at x = 0:
    // - Interruption 1 centered at t = 0.6 s (deepest clearance -0.10 m over ~[0.5, 0.7] s).
    // - Interruption 2 centered at t = 2.0 s (shallower clearance -0.02 m over ~[1.9, 2.1] s).
    // Both separate interruptions MUST produce ordered blocked pieces with witnesses < gap.
    const yOf = (t: number): number => {
      const dip1: number = Math.max(0, 0.3 - 2 * Math.abs(t - 0.6)); // peak 0.3 -> y=0.1 (dist -0.1)
      const dip2: number = Math.max(0, 0.22 - 2 * Math.abs(t - 2)); // peak 0.22 -> y=0.18 (dist -0.02)
      return 0.4 - Math.max(dip1, dip2);
    };

    const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask,
      pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 3 },
      gap: 0.01,
      slacks: [1e-3, 1e-5],
      resolution: 1e-3,
      place: ([t], out) => {
        out.set([0, 0, 0, 0, 0, 0, 1, 0, yOf(t!), 0, 0, 0, 0, 1]);
      },
      vary: ([a], [b], out) => {
        out.fill(0);
        out[3] = 2 * (b! - a!);
      },
    });

    assert.equal(pieces.undecided.length, 0);
    assert.equal(pieces.blocked.length, 2);
    assert.ok(pieces.minimumLowerBound >= 0.01);
    const [first, second] = pieces.blocked;
    assert.ok(first!.start < first!.end && first!.end < second!.start && second!.start < second!.end);
    assert.ok(Math.abs(first!.worst.at[0]! - 0.6) <= 0.01 && first!.gapUpperBound < -0.08);
    assert.ok(Math.abs(second!.worst.at[0]! - 2.0) <= 0.01 && second!.gapUpperBound < -0.01);
  });

  test("returns clear lower bound, budget undecided brackets, unsupported isolation, and empty fast-path", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphere("a", 0.1)] },
        { parent: -1, line: null, solids: [sphere("b", 0.1)] },
        { parent: -1, line: null, solids: [] },
      ],
    });
    assert.equal(prepared.success, true);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);

    const exhausted = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask: () => { throw new Error("A zero budget cannot query a pose."); },
      pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 2 },
      gap: 0.05,
      slacks: [1e-3],
      resolution: 1e-3,
      most: () => 0,
      place: () => { throw new Error("No budget"); },
      vary: () => { throw new Error("No budget"); },
    });
    assert.deepEqual(exhausted.undecided, [{ start: 0, end: 2, pair: 0, reason: "budget" }]);

    // 1. Empty pairs list invokes ask zero times.
    let askCalls: number = 0;
    const empty = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask: (asked) => {
        ++askCalls;
        return ask(asked);
      },
      pairs: [],
      domain: { from: 0, to: 2 },
      gap: 0.05,
      slacks: [1e-3, 1e-5],
      resolution: 1e-3,
      place: (_at, out) => {
        out.fill(0);
        out[6] = 1;
        out[13] = 1;
        out[20] = 1;
      },
      vary: (_a, _b, out) => {
        out.fill(0);
      },
    });
    assert.equal(askCalls, 0);
    assert.deepEqual(empty, { minimumLowerBound: Infinity, blocked: [], undecided: [] });

    // 2. Clear pair + unsupported empty link pair preserve clear lower bound and isolate unsupported span.
    const mixed = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask,
      pairs: [{ a: 0, b: 1 }, { a: 0, b: 2 }],
      domain: { from: 0, to: 2 },
      gap: 0.05,
      slacks: [1e-3, 1e-5],
      resolution: 1e-3,
      place: (_at, out) => {
        out.set([0, 0, 0, 0, 0, 0, 1, 0, 0.5, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
      },
      vary: (_a, _b, out) => {
        out.fill(0);
      },
    });
    assert.equal(mixed.blocked.length, 0);
    assert.ok(mixed.minimumLowerBound >= 0.29);
    assert.deepEqual(mixed.undecided, [{ start: 0, end: 2, pair: 1, reason: "unsupported" }]);

    // 3. Exhausted pose budget produces ordered budget undecided brackets (never falsely clear)
    //    and strictly enforces the custom `most` pose cap.
    let cappedPlaces: number = 0;
    const spent = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask,
      pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 2 },
      gap: 0.05,
      slacks: [1e-3],
      resolution: 1e-3,
      most: () => 2,
      place: (_at, out) => {
        ++cappedPlaces;
        out.set([0, 0, 0, 0, 0, 0, 1, 0, 0.3, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
      },
      vary: ([a], [b], out) => {
        out.fill(0);
        out[3] = 5 * (b! - a!);
      },
    });
    assert.equal(spent.blocked.length, 0);
    assert.ok(spent.undecided.length >= 1);
    assert.ok(spent.undecided.every((u) => u.reason === "budget" && u.pair === 0));
    assert.ok(cappedPlaces <= 2, `custom most=2 cap allowed ${cappedPlaces} places`);
  });

  test("preserves unresolved opening intervals for unavailable motion and derivative bounds", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({ parent: -1, line: null, solids: [sphere(id, 0.1)] })),
    });
    assert.equal(prepared.success, true);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
    const run = (props: {
      readonly gap: number;
      readonly y: number;
      readonly slide: number;
      readonly turn?: number;
      readonly bend?: boolean;
      readonly most?: () => number;
    }) => AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask,
      pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 1 },
      gap: props.gap,
      slacks: [0.001],
      resolution: 0.25,
      ...(props.most === undefined ? {} : { most: props.most }),
      place: (_at, out) => {
        out.fill(0);
        out[6] = 1;
        out[7] = 0; out[8] = 0; out[9] = 0; out[10] = 0; out[11] = 0; out[12] = 0; out[13] = 1;
        out[7] = 0; out[8] = props.y; out[9] = 0; out[13] = 1;
      },
      vary: (_from, _to, out) => {
        out.fill(0);
        out[0] = props.slide;
        if (props.turn !== undefined) out[1] = props.turn;
      },
      ...(props.bend === true ? { bend: (_from, _to, out) => { out.fill(0); } } : {}),
    });
    // Unavailable rotation bound: the whole domain is unsupported.
    const unbounded = run({ gap: 0.01, y: 0.3, slide: 0, turn: Infinity });
    assert.deepEqual(unbounded.undecided, [{ start: 0, end: 1, pair: 0, reason: "unsupported" }]);
    assert.deepEqual(unbounded.blocked, []);
    // Travel-only clearance with no bend remains clear.
    const clear = run({ gap: 0.01, y: 0.3, slide: 0.1 });
    assert.deepEqual(clear.blocked, []);
    assert.deepEqual(clear.undecided, []);
    assert.ok(clear.minimumLowerBound >= 0.01);
    // Missing bend at a zero-width interval leaves a finite unresolved refinement, not budget.
    const instant = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphere("a", 0.1)] },
        { parent: -1, line: null, solids: [sphere("b", 0.1)] },
      ],
    });
    assert.equal(instant.success, true);
    const instantAsk = AutoMoviePhysicsClearanceProof.prepare()(instant.value);
    const unresolved = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask: instantAsk, pairs: [{ a: 0, b: 1 }], domain: { from: 1, to: 1 + Number.EPSILON }, gap: 0.01,
      slacks: [0.001], resolution: 0.25,
      place: (_at, out) => { out.fill(0); out[6] = 1; out[8] = 0.3; out[13] = 1; },
      vary: (_from, _to, out) => { out.fill(0); out[0] = 1; },
    });
    assert.ok(unresolved.undecided.length > 0, JSON.stringify(unresolved));
    assert.ok(unresolved.undecided.every(({ reason }) => reason === "unresolved"), JSON.stringify(unresolved));
    assert.deepEqual(unresolved.blocked, []);
    // A spent pose budget reports budget, not ordinary unresolved refinement.
    const spent = run({ gap: 0.01, y: 0.3, slide: 1, most: () => 2 });
    assert.deepEqual(spent.undecided, [{ start: 0, end: 1, pair: 0, reason: "budget" }]);
    // A witnessed breach with missing bend still retains its blocked witness.
    const breach = run({ gap: 0.01, y: 0.15, slide: 0.1, most: () => 512 });
    assert.ok(breach.blocked.length > 0);
    assert.ok(breach.blocked.every(({ worst }) => worst.gapUpperBound < 0.01));
  });

  test("rejects fractional pose budgets before starting an interval proof", () => {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({ parent: -1, line: null, solids: [sphere(id, 1 / 8)] })),
    });
    assert.ok(bodies.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies.value);
    let calls = 0;
    const result = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask: (input) => { ++calls; return ask(input); },
      pairs: [{ a: 0, b: 1 }], domain: { from: 0, to: 1 }, gap: 0,
      slacks: [0.01], resolution: 0.01, most: () => 1.5,
      place: (_, out) => { out.set([0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1]); },
      vary: (_, __, out) => { out.fill(0); },
    });
    assert.equal(calls, 0);
    assert.equal(result.minimumLowerBound, -Infinity);
    assert.deepEqual(result.blocked, []);
    assert.deepEqual(result.undecided, [{ start: 0, end: 1, pair: 0, reason: "budget" }]);
  });

  test("keeps a budget witness at its pose without blocking the unproved remainder", () => {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null, solids: [sphere(id, 1 / 8)],
      })),
    });
    assert.ok(bodies.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies.value);
    const gap = 1 / 64;
    const slack = 1 / 1024;
    const domain = { from: 0, to: 2 };
    const vary: AutoMoviePhysicsClearanceProof.Vary = ([a], [b], out) => {
      out.fill(0);
      out[3] = b! - a!;
    };
    for (const budget of [1, 3]) {
      const at = budget === 1 ? 0 : 1;
      let poses = 0;
      const place: AutoMoviePhysicsClearanceProof.Place = ([t], out) => {
        ++poses;
        out.set([0, 0, 0, 0, 0, 0, 1, 0, 0.25 + Math.abs(t! - at), 0, 0, 0, 0, 1]);
      };
      const whole = ask({
        pairs: [{ type: "apart", a: 0, b: 1, gap: gap + slack }],
        domain: [domain], slack, resolution: Float64Array.of(slack),
        place, vary, most: budget, until: "whole",
      });
      assert.ok(whole.success);
      assert.equal(whole.value[0]!.type, "below");
      assert.equal(whole.value[0]!.spans[0]!.worst!.at[0], at);
      poses = 0;
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask, pairs: [{ a: 0, b: 1 }], domain, gap, slacks: [slack],
        resolution: slack, place, vary, most: () => budget,
      });
      assert.equal(poses, budget);
      assert.deepEqual(pieces.blocked.map(({ start, end, worst, gapUpperBound }) =>
        [start, end, worst.at[0], gapUpperBound]), [[at, at, at, 0]]);
      assert.deepEqual(pieces.undecided, [{ start: 0, end: 2, pair: 0, reason: "budget" }]);
    }
  });

  test("retains interior budget witnesses when the deepest pose is the excluded end", () => {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null, solids: [sphere(id, 1 / 8)],
      })),
    });
    assert.ok(bodies.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies.value);
    const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask, pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 2 }, gap: 1 / 64, slacks: [1 / 1024],
      resolution: 1 / 1024, most: () => 3,
      place([t], out) {
        out.set([0, 0, 0, 0, 0, 0, 1, 0, 0.25 - t! / 16, 0, 0, 0, 0, 1]);
      },
      vary([a], [b], out) {
        out.fill(0);
        out[3] = b! - a!;
      },
    });
    assert.deepEqual(pieces.blocked.map(({ start, end, worst }) =>
      [start, end, worst.at[0], worst.distance]), [[0, 0, 0, 0], [1, 1, 1, -1 / 16]]);
    assert.deepEqual(pieces.undecided, [{ start: 0, end: 2, pair: 0, reason: "budget" }]);
  });

  test("keeps a proven interruption separate from its unfinished neighbor at the pose cap", () => {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null, solids: [sphere(id, 1 / 8)],
      })),
    });
    assert.ok(bodies.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies.value);
    for (const count of [8, 16]) {
      let poses = 0;
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask, pairs: Array.from({ length: count }, () => ({ a: 0, b: 1 })),
        domain: { from: 0, to: 2 }, gap: 1 / 64, slacks: [1 / 1024],
        resolution: 1 / 1024, most: () => 3,
        place([t], out) {
          ++poses;
          out.set([0, 0, 0, 0, 0, 0, 1, 0, 0.25 + Math.max(0, t! - 1), 0, 0, 0, 0, 1]);
        },
        vary([a], [b], out) {
          out.fill(0);
          out[3] = Math.max(1, b!) - Math.max(1, a!);
        },
      });
      assert.equal(poses, 3);
      assert.deepEqual(pieces.blocked.filter((part) => part.end > part.start)
        .map(({ start, end, pair }) => [start, end, pair]),
      Array.from({ length: count }, (_, pair) => [0, 1, pair]));
      assert.deepEqual(pieces.undecided, Array.from({ length: count }, (_, pair) =>
        ({ start: 1, end: 2, pair, reason: "budget" })));
    }
  });

  test("proves the requested gap from both ends and detects either hidden approach", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null, solids: [sphere(id, 0.125)],
      })),
    });
    assert.ok(prepared.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
    const gap: number = 1 / 64;
    const run = (
      distance: (offset: number) => number,
      slacks: readonly number[] = [1 / 32, 1 / 1024],
    ) => {
      let places: number = 0;
      let asks: number = 0;
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask: (request) => {
          ++asks;
          return ask(request);
        },
        pairs: [{ a: 0, b: 1 }],
        domain: { from: 0, to: 2 },
        gap,
        slacks,
        resolution: 1 / 1024,
        place: ([t], out) => {
          ++places;
          out.set([0, 0, 0, 0, 0, 0, 1, 0, 9 / 32 + distance(t! - 1) / 2, 0, 0, 0, 0, 1]);
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = (b! - a!) / 2;
        },
      });
      return { pieces, places, asks };
    };
    // Each ramp agrees with the clear V throughout one half, but crosses
    // the traveler in the other half with the very same travel bound.
    for (const sign of [-1, 1]) {
      const crossed = run((offset) => sign * offset);
      assert.equal(crossed.pieces.blocked.length, 1);
      assert.ok(crossed.pieces.blocked[0]!.gapUpperBound < gap);
      assert.ok(crossed.places > 2);
    }
    // Even a small positive clearance between two interruptions must
    // keep their witnesses separate at the coarse slack.
    const separate = run((offset) => -Math.abs(offset));
    assert.equal(separate.pieces.blocked.length, 2);
    assert.ok(separate.pieces.blocked[0]!.end < 1 && separate.pieces.blocked[1]!.start > 1);
    assert.deepEqual(separate.pieces.undecided, []);
    const safe = run(Math.abs);
    assert.deepEqual(safe.pieces.undecided, []);
    assert.deepEqual(safe.pieces.blocked, []);
    assert.ok(safe.pieces.minimumLowerBound >= gap && safe.pieces.minimumLowerBound <= 1 / 32);
    assert.equal(safe.places, 2);
    assert.equal(safe.asks, 1);

    // A shallow V below the gap needs a deeper search for a tighter
    // witness when the travel bound overestimates its speed.
    const below = (offset: number): number => Math.abs(offset) / 64 - 1 / 8;
    const coarse = run(below);
    const fine = run(below, [1 / 1024]);
    for (const { pieces } of [coarse, fine]) {
      assert.deepEqual(pieces.undecided, []);
      assert.equal(pieces.blocked.length, 1);
      assert.equal(pieces.minimumLowerBound, Infinity);
      assert.equal(pieces.blocked[0]!.start, 0);
      assert.equal(pieces.blocked[0]!.end, 2);
      assert.equal(pieces.blocked[0]!.worst.at[0], 1);
      assert.equal(pieces.blocked[0]!.gapUpperBound, -1 / 32);
    }
    assert.ok(coarse.places < fine.places);
  });

  test("coarse-to-fine slacks reduce poses vs fine-only control and pair batching shares poses at N=8 and 2N=16", (): void => {
    // 1. Original clear V: d(t) = 0.012 + 0.5|t - 1| on [0, 2] with vary = 0.5(b - a), gap = 0.01.
    //    Endpoint Lipschitz bound (0.512 + 0.512 - 1.0)/2 = 0.012 >= 0.01 proves clearance in 2 poses
    //    on BOTH schedules; any 1-pose query at u in [0, 2] admits y'(t) = max(0.2, 0.212 + 0.5|u - 1| - 0.5|t - u|)
    //    reaching zero clearance (< 0.01) at the farther endpoint, so 2 poses is the exact minimum.
    const runSafeV = (
      slacks: readonly number[],
      yOf: (t: number) => number = (t) => 0.212 + 0.5 * Math.abs(t - 1),
    ): { pieces: AutoMoviePhysicsClearanceProof.IOpeningPieces; places: number } => {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [sphere("a", 0.1)] },
          { parent: -1, line: null, solids: [sphere("b", 0.1)] },
        ],
      });
      assert.equal(prepared.success, true);
      const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
      let places: number = 0;
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask,
        pairs: [{ a: 0, b: 1 }],
        domain: { from: 0, to: 2 },
        gap: 0.01,
        slacks,
        resolution: 1e-4,
        place: ([t], out) => {
          ++places;
          out.set([0, 0, 0, 0, 0, 0, 1, 0, yOf(t!), 0, 0, 0, 0, 1]);
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = 0.5 * (b! - a!);
        },
      });
      return { pieces, places };
    };
    let safeFinerReads: number = 0;
    const safeSlacks: number[] = [1e-2, 1e-4];
    Object.defineProperty(safeSlacks, 1, {
      get(): number {
        ++safeFinerReads;
        return 1e-4;
      },
    });
    const safeCoarseToFine = runSafeV(safeSlacks);
    const safeFineOnly = runSafeV([1e-4]);
    const { binary64SumProductsSign } = AutoMovieGeometryBinary64Operations;
    for (const run of [safeCoarseToFine, safeFineOnly]) {
      assert.equal(run.pieces.blocked.length, 0);
      assert.equal(run.pieces.undecided.length, 0);
      // Certify BOTH the exact real-valued analytic ceiling (0.012 m) AND the actual binary64
      // placed center separation at t = 1 (0.212 - 0.1 - 0.1 = 0.011999999999999983 m).
      assert.ok(
        run.pieces.minimumLowerBound >= 0.01 && run.pieces.minimumLowerBound <= 0.012,
        `safe V lower bound ${run.pieces.minimumLowerBound} outside [0.01, 0.012]`,
      );
      const placedSign = binary64SumProductsSign([
        [0.212],
        [-0.1],
        [-0.1],
        [-run.pieces.minimumLowerBound],
      ]);
      assert.ok(
        placedSign !== undefined && placedSign >= 0,
        `safe V lower bound ${run.pieces.minimumLowerBound} exceeds placed separation ${0.212 - 0.2}`,
      );
      assert.equal(run.places, 2);
    }
    assert.equal(safeFinerReads, 0);
    // Analytic vs binary64-placed Lipschitz contrast: at y0 = 0.25 + 3 * 2^-54, fl(y0 + 0.5) rounds
    // up to 0.75 + 4 * 2^-54 so fl(y0 + 0.5) - y0 = 0.5 + 2^-54 > 0.5; real-valued vary = 0.5(b - a)
    // only bounds the exact real curve while outward vary = upperSum(0.5(b - a), 2^-54) bounds the
    // placed binary64 callback strictly below placed center clearance y0 - 0.2.
    {
      const y0: number = 0.25 + 3 * (Number.EPSILON / 4);
      assert.equal(binary64SumProductsSign([[y0 + 0.5], [-y0], [-0.5]]), 1);
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [sphere("a", 0.1)] },
          { parent: -1, line: null, solids: [sphere("b", 0.1)] },
        ],
      });
      assert.equal(prepared.success, true);
      const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
      const runPlacedBound = (pad: number) =>
        AutoMoviePhysicsClearanceProof.proveOpeningPieces({
          ask,
          pairs: [{ a: 0, b: 1 }],
          domain: { from: 0, to: 2 },
          gap: 0.01,
          slacks: [1e-2, 1e-4],
          resolution: 1e-4,
          place: ([t], out) => {
            out.set([0, 0, 0, 0, 0, 0, 1, 0, y0 + 0.5 * Math.abs(t! - 1), 0, 0, 0, 0, 1]);
          },
          vary: ([a], [b], out) => {
            out.fill(0);
            out[3] = pad === 0 ? 0.5 * (b! - a!) : upperSum(0.5 * (b! - a!), pad);
          },
        });
      const paddedBound = runPlacedBound(Number.EPSILON / 2);
      assert.equal(paddedBound.blocked.length, 0);
      assert.equal(paddedBound.undecided.length, 0);
      const paddedPlacedSign = binary64SumProductsSign([
        [y0],
        [-0.1],
        [-0.1],
        [-paddedBound.minimumLowerBound],
      ]);
      assert.ok(paddedPlacedSign !== undefined && paddedPlacedSign >= 0);
    }
    // Counterexample witness: matching the safe V at any single pose u in {0, 1, 2} with the
    // same 0.5 Lipschitz bound still reaches 0 m clearance (< 0.01 m) toward the farther endpoint(s)
    // (1 breach for u = 0 or u = 2; 2 separate breaches flanking the clear peak at u = 1).
    for (const u of [0, 1, 2]) {
      const adversary = runSafeV([1e-2, 1e-4], (t) =>
        Math.max(0.2, 0.212 + 0.5 * Math.abs(u - 1) - 0.5 * Math.abs(t - u)),
      );
      assert.equal(adversary.pieces.undecided.length, 0);
      assert.equal(adversary.pieces.blocked.length, u === 1 ? 2 : 1);
      for (const piece of adversary.pieces.blocked)
        assert.ok(piece.gapUpperBound < 0.01 && Math.abs(piece.gapUpperBound) <= 1e-12);
      assert.ok(adversary.places > 2);
    }

    // 2. Distinct discriminatory smooth parabolic dip on the same geometry/slacks at N=8 and 2N=16:
    //    y(t) = 0.18 + 0.04(t - 1)^2 -> d(t) = -0.02 + 0.04(t - 1)^2, |d'(t)| <= 0.08 <= 0.5.
    //    Clear at both endpoints (d(0)=d(2)=+0.02 > 0.01), unique breach minimum d(1)=-0.02 on
    //    (1 - sqrt(3)/2, 1 + sqrt(3)/2). Coarse-to-fine [1e-2, 1e-4] uses strictly fewer poses than
    //    fine-only [1e-4], skips the finer slack (finerReads === 0), and shares poses identically
    //    across all N=8 and 2N=16 traveler/post pairs.
    const runSmoothDip = (
      count: number,
      slacks: readonly number[],
    ): { pieces: AutoMoviePhysicsClearanceProof.IOpeningPieces; places: number } => {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [sphere("traveler", 0.1)] },
          ...Array.from({ length: count }, (_, i) => ({
            parent: -1,
            line: null,
            solids: [sphere(`post-${i}`, 0.1)],
          })),
        ],
      });
      assert.equal(prepared.success, true);
      const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
      const pairs = Array.from({ length: count }, (_, i) => ({ a: 0, b: i + 1 }));
      let places: number = 0;
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask,
        pairs,
        domain: { from: 0, to: 2 },
        gap: 0.01,
        slacks,
        resolution: 1e-4,
        place: ([t], out) => {
          ++places;
          out.fill(0);
          out[6] = 1;
          const dt: number = t! - 1;
          const y: number = 0.18 + 0.04 * dt * dt;
          for (let i: number = 1; i <= count; ++i) {
            out[7 * i + 1] = y;
            out[7 * i + 6] = 1;
          }
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          const travel: number = 0.5 * (b! - a!);
          for (let i: number = 1; i <= count; ++i) out[3 * i] = travel;
        },
      });
      return { pieces, places };
    };
    const dipYAt = (t: number): number => {
      const dt: number = t - 1;
      return 0.18 + 0.04 * dt * dt;
    };
    // Exact dyadic certification of BOTH the real-valued parabola d(t) = 0.04(t - 1)^2 - 0.02
    // (expanded in t as (2t^2 - 4t + 1) / 50 with exact integer coefficients, avoiding t - 1
    // rounding) AND the actual placed sphere separation y(t) - 0.1 - 0.1.
    const clearsDipExact = (t: number, floor: number): boolean => {
      const analyticSign = binary64SumProductsSign([
        [2, t, t],
        [-4, t],
        [1],
        [-50, floor],
      ]);
      const placedSign = binary64SumProductsSign([
        [dipYAt(t)],
        [-0.1],
        [-0.1],
        [-floor],
      ]);
      return (
        analyticSign !== undefined &&
        analyticSign >= 0 &&
        placedSign !== undefined &&
        placedSign >= 0
      );
    };
    const assertSmoothDip = (
      run: { pieces: AutoMoviePhysicsClearanceProof.IOpeningPieces; places: number },
      count: number,
      label: string,
    ): void => {
      assert.equal(run.pieces.undecided.length, 0);
      assert.equal(run.pieces.blocked.length, count);
      const minLower: number = run.pieces.minimumLowerBound;
      assert.ok(minLower >= 0.01, `${label}: clear lower bound ${minLower} below gap 0.01`);
      for (let i: number = 0; i < count; ++i) {
        const piece = run.pieces.blocked[i]!;
        assert.equal(piece.pair, i);
        // Both endpoints must lie strictly inside (0, 1) and (1, 2) AND clear both gap 0.01
        // and the claimed minimumLowerBound under exact analytic AND actual placed separation.
        assert.ok(
          piece.start > 0 && piece.start < 1 && clearsDipExact(piece.start, 0.01),
          `${label} pair ${i}: start ${piece.start} does not cover full analytic/placed unsafe left side`,
        );
        assert.ok(
          piece.end > 1 && piece.end < 2 && clearsDipExact(piece.end, 0.01),
          `${label} pair ${i}: end ${piece.end} does not cover full analytic/placed unsafe right side`,
        );
        assert.ok(
          clearsDipExact(piece.start, minLower) && clearsDipExact(piece.end, minLower),
          `${label} pair ${i}: clear lower bound ${minLower} exceeds exact analytic or placed clearance at [${piece.start}, ${piece.end}]`,
        );
        assert.equal(piece.worst.at[0], 1);
        assert.equal(piece.worst.distance, piece.gapUpperBound);
        assert.ok(piece.gapUpperBound < 0.01 && Math.abs(piece.gapUpperBound - (-0.02)) <= 1e-12);
      }
    };
    let soloFinerReads: number = 0;
    const soloSlacks: number[] = [1e-2, 1e-4];
    Object.defineProperty(soloSlacks, 1, {
      get(): number {
        ++soloFinerReads;
        return 1e-4;
      },
    });
    const soloCoarse = runSmoothDip(1, soloSlacks);
    const soloFine = runSmoothDip(1, [1e-4]);
    assertSmoothDip(soloCoarse, 1, "solo coarse");
    assertSmoothDip(soloFine, 1, "solo fine");
    assert.equal(soloFinerReads, 0);
    assert.ok(
      soloCoarse.places < soloFine.places,
      `solo coarse-to-fine (${soloCoarse.places}) must use strictly fewer poses than fine-only (${soloFine.places})`,
    );
    for (const count of [8, 16]) {
      let dipFinerReads: number = 0;
      const dipSlacks: number[] = [1e-2, 1e-4];
      Object.defineProperty(dipSlacks, 1, {
        get(): number {
          ++dipFinerReads;
          return 1e-4;
        },
      });
      const coarseToFine = runSmoothDip(count, dipSlacks);
      const fineOnly = runSmoothDip(count, [1e-4]);
      assertSmoothDip(coarseToFine, count, `N=${count} coarse`);
      assertSmoothDip(fineOnly, count, `N=${count} fine`);
      assert.equal(dipFinerReads, 0);
      assert.ok(
        coarseToFine.places < fineOnly.places,
        `N=${count}: coarse-to-fine (${coarseToFine.places}) must use strictly fewer poses than fine-only (${fineOnly.places})`,
      );
      assert.equal(coarseToFine.places, soloCoarse.places);
      assert.equal(fineOnly.places, soloFine.places);
      assert.ok(coarseToFine.places < count * soloCoarse.places);
    }
  });

  test.each([8, 16])("reuses a pair request across %i repeated marginal openings", (count) => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null, solids: [sphere(id, 0.125)],
      })),
    });
    assert.ok(prepared.success);
    const run = (offset: number, ask: AutoMoviePhysicsClearanceProof.Prove) => {
      const lists = new Set<AutoMoviePhysicsClearanceProof.IAsked["pairs"]>();
      let refinements: number = 0;
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask: (request) => {
          if (request.slack === 1 / 1024) {
            ++refinements;
            lists.add(request.pairs);
          }
          return ask(request);
        },
        pairs: [{ a: 0, b: 1 }],
        domain: { from: 0, to: count },
        gap: 1 / 64,
        slacks: [1 / 32, 1 / 1024],
        resolution: 1 / 64,
        place: ([t], out) => {
          const y: number = 17 / 64 + offset + Math.abs(t! % 1 - 0.5) / 16;
          out.set([0, 0, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1]);
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = (b! - a!) / 8;
        },
      });
      return { pieces, refinements, lists: lists.size };
    };
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
    const first = run(0, ask);
    assert.equal(first.pieces.blocked.length, 0);
    assert.equal(first.refinements, count);
    assert.equal(first.lists, 1);
    const edited = run(-1 / 128, ask);
    assert.equal(edited.pieces.blocked.length, count);
    assert.deepEqual(edited, run(-1 / 128, AutoMoviePhysicsClearanceProof.prepare()(prepared.value)));
    assert.deepEqual(run(0, ask), first);
  });

  test("pair batching shares poses at N=8 and 2N=16", (): void => {
    for (const count of [8, 16]) {
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [sphere("traveler", 0.1)] },
          ...Array.from({ length: count }, (_, i) => ({
            parent: -1,
            line: null,
            solids: [sphere(`post-${i}`, 0.1)],
          })),
        ],
      });
      assert.equal(prepared.success, true);
      const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
      const pairs = Array.from({ length: count }, (_, i) => ({ a: 0, b: i + 1 }));
      let batchedPlaces: number = 0;
      let finerReads: number = 0;
      const slacks: number[] = [1e-2, 1e-4];
      Object.defineProperty(slacks, 1, {
        get(): number {
          ++finerReads;
          return 1e-4;
        },
      });
      const runBatch = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask,
        pairs,
        domain: { from: 0, to: 1 },
        gap: 0.01,
        slacks,
        resolution: 1e-3,
        place: ([t], out) => {
          ++batchedPlaces;
          out.fill(0);
          out[6] = 1;
          for (let i: number = 1; i <= count; ++i) {
            out[7 * i + 1] = 0.212 + 0.5 * Math.abs(t! - 0.5);
            out[7 * i + 6] = 1;
          }
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          for (let i: number = 1; i <= count; ++i) out[3 * i] = 0.5 * (b! - a!);
        },
      });
      assert.equal(runBatch.blocked.length, 0);
      assert.equal(runBatch.undecided.length, 0);
      let singlePlaces: number = 0;
      AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask,
        pairs: [{ a: 0, b: 1 }],
        domain: { from: 0, to: 1 },
        gap: 0.01,
        slacks: [1e-2, 1e-4],
        resolution: 1e-3,
        place: ([t], out) => {
          ++singlePlaces;
          out.fill(0);
          out[6] = 1;
          out[8] = 0.212 + 0.5 * Math.abs(t! - 0.5);
          out[13] = 1;
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = 0.5 * (b! - a!);
        },
      });
      assert.equal(
        batchedPlaces,
        singlePlaces,
        `N=${count}: batched pairs (${batchedPlaces}) must share poses identically to 1 pair (${singlePlaces})`,
      );
      assert.equal(batchedPlaces, 2);
      assert.equal(finerReads, 0);
    }
  });

  test("guards invalid budgets/inputs with zero ask calls and reuses askPairs without aliasing across N=8 and 2N=16", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: ["a", "b"].map((id) => ({
        parent: -1, line: null, solids: [sphere(id, 0.125)],
      })),
    });
    assert.equal(prepared.success, true);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);

    // 1. Invalid pose budgets (0, -1, NaN, 1.5) and invalid domain/gap/resolution/slacks invoke ask 0 times.
    let zeroCalls: number = 0;
    const guardAsk: AutoMoviePhysicsClearanceProof.Prove = (req) => {
      ++zeroCalls;
      return ask(req);
    };
    const stillPlace: AutoMoviePhysicsClearanceProof.Place = (_at, out) => {
      out.set([0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1]);
    };
    const zeroVary: AutoMoviePhysicsClearanceProof.Vary = (_a, _b, out) => {
      out.fill(0);
    };
    for (const badBudget of [0, -1, NaN, 1.5]) {
      const res = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask: guardAsk,
        pairs: [{ a: 0, b: 1 }],
        domain: { from: 0, to: 1 },
        gap: 0.01,
        slacks: [0.01],
        resolution: 0.01,
        most: () => badBudget,
        place: stillPlace,
        vary: zeroVary,
      });
      assert.equal(res.minimumLowerBound, -Infinity);
      assert.deepEqual(res.blocked, []);
      assert.deepEqual(res.undecided, [{ start: 0, end: 1, pair: 0, reason: "budget" }]);
    }
    const invalidConfigs: readonly Partial<AutoMoviePhysicsClearanceProof.IOpeningPiecesProps>[] = [
      { domain: { from: -1e308, to: 1e308 } },
      { gap: -0.01 },
      { resolution: 0 },
      { slacks: [] },
      { slacks: [0] },
      { gap: Number.MAX_VALUE, slacks: [Number.MAX_VALUE] },
    ];
    for (const override of invalidConfigs) {
      const res = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask: guardAsk,
        pairs: [{ a: 0, b: 1 }],
        domain: { from: 0, to: 1 },
        gap: 0.01,
        slacks: [0.01],
        resolution: 0.01,
        place: stillPlace,
        vary: zeroVary,
        ...override,
      });
      assert.equal(res.minimumLowerBound, -Infinity);
      assert.deepEqual(res.blocked, []);
      assert.equal(res.undecided.length, 1);
      assert.equal(res.undecided[0]!.reason, "unsupported");
    }
    assert.equal(zeroCalls, 0);

    // Valid Infinity budget proceeds normally and clears in 2 poses.
    let infPlaces: number = 0;
    const infRes = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask,
      pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 1 },
      gap: 0.01,
      slacks: [0.01],
      resolution: 0.01,
      most: () => Infinity,
      place: (at, out) => {
        ++infPlaces;
        stillPlace(at, out);
      },
      vary: zeroVary,
    });
    assert.equal(infRes.blocked.length, 0);
    assert.equal(infRes.undecided.length, 0);
    assert.equal(infPlaces, 2);

    // 2. Multi-pair (N=8, 2N=16) askPairs reuse on consecutive identical subsets and non-aliasing
    //    when an adjacent interval narrows to a different subset within the same fine slack.
    for (const count of [8, 16]) {
      const multiPrep = AutoMoviePhysicsClearancePreparing.prepare({
        links: [
          { parent: -1, line: null, solids: [sphere("traveler", 0.125)] },
          ...Array.from({ length: count }, (_, i) => ({
            parent: -1,
            line: null,
            solids: [sphere(`gate-${i}`, 0.125)],
          })),
        ],
      });
      assert.equal(multiPrep.success, true);
      const multiAsk = AutoMoviePhysicsClearanceProof.prepare()(multiPrep.value);
      const pairs = Array.from({ length: count }, (_, i) => ({ a: 0, b: i + 1 }));
      const fineRequests: { readonly pairs: AutoMoviePhysicsClearanceProof.IAsked["pairs"]; readonly len: number }[] = [];
      const res = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask: (req) => {
          if (req.slack === 1 / 1024)
            fineRequests.push({ pairs: req.pairs, len: req.pairs.length });
          return multiAsk(req);
        },
        pairs,
        domain: { from: 0, to: 4 },
        gap: 1 / 64,
        slacks: [1 / 32, 1 / 1024],
        resolution: 1 / 64,
        place: ([t], out) => {
          out.fill(0);
          out[6] = 1;
          const phase: number = Math.abs((t! % 1) - 0.5) / 16;
          // Intervals [0,1], [1,2], [2,3] leave all N pairs marginal at coarse slack;
          // pair 0 lifts smoothly on [2.875, 3] so [3,4] clears pair 0 at coarse slack
          // while leaving pairs 1..N-1 marginal.
          const lift: number = Math.max(0, Math.min(1, 8 * (t! - 2.875)));
          for (let i: number = 0; i < count; ++i) {
            out[7 * (i + 1) + 1] = 17 / 64 + phase + (i === 0 ? lift : 0);
            out[7 * (i + 1) + 6] = 1;
          }
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          const d: number = (b! - a!) / 8;
          const liftSpan: number = Math.max(0, Math.min(3, b!) - Math.max(2.875, a!));
          for (let i: number = 0; i < count; ++i)
            out[3 * (i + 1)] = d + (i === 0 ? 8 * liftSpan : 0);
        },
      });
      assert.equal(res.blocked.length, 0);
      assert.equal(res.undecided.length, 4 * count - 1);
      assert.deepEqual(fineRequests.map((r) => r.len), [count, count, count, count - 1]);
      // Consecutive intervals with the identical full N-pair subset reuse the exact askPairs reference.
      assert.equal(fineRequests[0]!.pairs, fineRequests[1]!.pairs);
      assert.equal(fineRequests[1]!.pairs, fineRequests[2]!.pairs);
      // Fourth interval narrows to N-1 pairs -> distinct askPairs list, never mutating earlier requests.
      assert.notEqual(fineRequests[3]!.pairs, fineRequests[0]!.pairs);
      assert.equal(fineRequests[0]!.pairs.length, count);
    }
  });
});
