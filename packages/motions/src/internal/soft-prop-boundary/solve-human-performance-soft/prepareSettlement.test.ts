import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanSoftGripAnchor } from "../IHumanSoftGripAnchor";
import type { ISimulated } from "./ISimulated";
import type { ISoftSettlement } from "./ISoftSettlement";
import { prepareSettlement } from "./prepareSettlement";

const DT: number = 1 / 64;
const COUNT: number = 32;

/** A four-particle compliant cord, its first particle pinned to the world. */
function cord(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "cord",
    units: "meter",
    lattice: { columns: 1, rows: 4 },
    solver: {
      fixedStepDuration: DT,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 8,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      compliance: { structural: 1e-5, shear: 1e-5, bend: 1e-5 },
      referenceSpeed: 1,
      maxSteps: 1000,
    },
    rest: [0, 1, 0, 0.25, 1, 0, 0.5, 1, 0, 0.75, 1, 0],
    mass: [1, 1, 1, 1],
    anchors: [{ id: "peg", particle: 0, position: null }],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

/** A hand that moves at 1 m/s up from its particle's rest while it holds. */
function grip(
  particle: number,
  side: "left" | "right",
  start: number,
  end: number,
  reads: number[] = [],
): IHumanSoftGripAnchor {
  return {
    particle,
    person: "porter",
    side,
    start,
    end,
    place: (k: number): IAutoMovieVector3 => {
      reads.push(k);
      return { x: particle / 4, y: 1 + Math.max(0, k * DT - start), z: 0 };
    },
  };
}

/** Settle one cord over the declared grip windows. */
function settlement(grips: readonly IHumanSoftGripAnchor[]): ISoftSettlement {
  return prepareSettlement(
    // No binding or body capsule of this cord reads the performance.
    {} as IHumanPerformanceState,
    cord(),
    new Set([0]),
    () => () => [],
    DT,
    COUNT,
    undefined,
    grips.map(({ person, side, start, end }) => ({ subject: person, side, start, end })),
    undefined,
  );
}

/** Assert two settlements hold the same numbers, signed zero included. */
function assertSame(actual: ISimulated, expected: ISimulated): void {
  assert.deepEqual(actual.hands, expected.hands);
  assert.equal(actual.steps.length, COUNT + 1);
  assert.deepStrictEqual(actual.steps, expected.steps);
  assert.deepStrictEqual(actual.loads, expected.loads);
}

describe("prepareSettlement", () => {
  /** The settlement told of every grip before it solves a step. */
  function told(grips: readonly IHumanSoftGripAnchor[]): ISimulated {
    const all: ISoftSettlement = settlement(grips);
    for (const held of grips) all.hold(held);
    return all.finish(COUNT);
  }

  test("settles a grip found at the step its close rounds to as one known from the start", () => {
    const reads: number[] = [];
    const first: IHumanSoftGripAnchor = grip(3, "right", 4 * DT, 20 * DT, reads);
    const second: IHumanSoftGripAnchor = grip(2, "left", 9.5 * DT, 25 * DT);
    const found: ISoftSettlement = settlement([first, second]);
    found.at(4);
    found.hold(first);
    // The close at 9.5 steps rounds to step 10, which the grip already holds.
    found.at(10);
    found.hold(second);
    const settled: ISimulated = found.finish(COUNT);
    assertSame(settled, told([first, second]));
    // Every step but the one found late is solved once.
    assert.deepEqual(
      reads.slice(0, 17).sort((a: number, b: number): number => a - b),
      [4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    );
    assert.ok(settled.loads[12]!.every((load) => load !== undefined));
    assert.deepEqual(settled.loads[30], [undefined, undefined]);
  });

  test("solves again only from the step an earlier close changes", () => {
    const reads: number[] = [];
    const first: IHumanSoftGripAnchor = grip(3, "right", 2 * DT, 40 * DT, reads);
    const second: IHumanSoftGripAnchor = grip(1, "left", 12 * DT, 40 * DT);
    const found: ISoftSettlement = settlement([first, second]);
    found.hold(first);
    found.at(24);
    reads.length = 0;
    found.hold(second);
    const settled: ISimulated = found.finish(COUNT);
    assert.deepEqual(reads, Array.from({ length: COUNT - 11 }, (_, at: number): number => 12 + at));
    assertSame(settled, told([first, second]));
  });

  test("keeps the settled steps when a late grip ends before any of them", () => {
    const reads: number[] = [];
    const first: IHumanSoftGripAnchor = grip(3, "right", 0, 40 * DT, reads);
    const missed: IHumanSoftGripAnchor = grip(1, "left", 5.25 * DT, 5.75 * DT);
    const found: ISoftSettlement = settlement([first, missed]);
    found.hold(first);
    found.at(COUNT);
    reads.length = 0;
    found.hold(missed);
    found.finish(COUNT);
    assert.deepEqual(reads, []);
  });

  test("settles again from zero when a grip replaces an authored pin", () => {
    const reads: number[] = [];
    const first: IHumanSoftGripAnchor = grip(3, "right", 0, 40 * DT, reads);
    const pin: IHumanSoftGripAnchor = grip(0, "left", 10 * DT, 40 * DT);
    const found: ISoftSettlement = settlement([first, pin]);
    found.hold(first);
    found.at(10);
    reads.length = 0;
    found.hold(pin);
    const settled: ISimulated = found.finish(COUNT);
    assert.equal(reads[0], 0);
    assertSame(settled, told([first, pin]));
    // Without its peg the first particle falls until the hand takes it.
    assert.ok(settled.steps[5]![1]! < 1);
    assert.equal(settled.steps[10]![1], 1);
  });
});
