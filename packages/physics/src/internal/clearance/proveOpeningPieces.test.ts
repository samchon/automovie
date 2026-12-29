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

    // Pair coalescing at N=8 and 2N=16 shares pose evaluations across all pairs on the same interval.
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
      const runBatch = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask,
        pairs,
        domain: { from: 0, to: 1 },
        gap: 0.01,
        slacks: [1e-2, 1e-4],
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
    }
  });
});
