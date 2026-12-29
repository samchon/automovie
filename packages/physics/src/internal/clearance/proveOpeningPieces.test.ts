import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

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
    const runSlacks = (slacks: readonly number[]): { pieces: AutoMoviePhysicsClearanceProof.IOpeningPieces; places: number } => {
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
          // Passes closest at t = 1 with clearance 0.012 m (just above gap 0.01, within coarse slack 0.01!).
          const y: number = 0.212 + 0.5 * Math.abs(t! - 1);
          out.set([0, 0, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1]);
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = 0.5 * (b! - a!);
        },
      });
      return { pieces, places };
    };
    const coarseToFine = runSlacks([1e-2, 1e-4]);
    const fineOnly = runSlacks([1e-4]);
    assert.equal(coarseToFine.pieces.blocked.length, 0);
    assert.equal(coarseToFine.pieces.undecided.length, 0);
    assert.equal(fineOnly.pieces.blocked.length, 0);
    assert.equal(fineOnly.pieces.undecided.length, 0);
    assert.ok(
      coarseToFine.places < fineOnly.places,
      `coarse-to-fine (${coarseToFine.places}) must use fewer poses than fine-only (${fineOnly.places})`,
    );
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
});
