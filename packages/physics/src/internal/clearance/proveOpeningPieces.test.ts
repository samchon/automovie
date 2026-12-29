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

    // 3. Exhausted pose budget produces ordered budget undecided brackets (never falsely clear).
    const spent = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
      ask,
      pairs: [{ a: 0, b: 1 }],
      domain: { from: 0, to: 2 },
      gap: 0.05,
      slacks: [1e-3],
      resolution: 1e-3,
      most: () => 2,
      place: (_at, out) => {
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
  });
});
