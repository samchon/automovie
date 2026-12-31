import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { fluidStateDigest } from "../fluid-digest/fluidStateDigest";
import { validateFluidDomain } from "../fluid-validation/validateFluidDomain";
import { FOUNTAIN_LEDGER_DRAIN } from "../test/engine/FOUNTAIN_LEDGER_DRAIN";
import { FOUNTAIN_LEDGER_SOURCE } from "../test/engine/FOUNTAIN_LEDGER_SOURCE";
import { createFountainLedgerDomain } from "../test/engine/createFountainLedgerDomain";
import { flatBasin } from "../test/motions/flatBasin";
import { fluidDomain } from "../test/motions/fluidDomain";
import { simulateFluidDomain } from "./simulateFluidDomain";

/** Unit cells in one row at dt = 0.1, g = 10, walled, over a level bed. */
function row(depth: number[], partial: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: depth.length, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: depth.map(() => 0),
    depth,
    solid: depth.map(() => false),
    sources: [],
    drains: [],
    emitters: [],
    ...partial,
  };
}

test("returns the authored depths with still faces at step zero", () => {
  assert.deepEqual(simulateFluidDomain(row([1, 0.5]), 0), {
    domain: "pond",
    step: 0,
    time: 0,
    depth: [1, 0.5],
    velocityX: [0, 0, 0],
    velocityZ: [0, 0, 0, 0],
    volume: 1.5,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  });
});

test("keeps a level walled lake still", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(row([1, 1]), 3);
  assert.deepEqual(state.depth, [1, 1]);
  assert.deepEqual(state.velocityX, [0, 0, 0]);
  assert.equal(state.time, 0.30000000000000004);
});

test("moves one upwind flux across a dam in one step", () => {
  // Face speed -dt g (0 - 1) = 1; flux = 1 * h_donor 1 * dz 1 * dt 0.1.
  const state: IAutoMovieFluidState = simulateFluidDomain(row([1, 0]), 1);
  assert.deepEqual(state.velocityX, [0, 1, 0]);
  assert.deepEqual(state.depth, [1 - 0.1, 0.1]);
  assert.equal(state.volume, 1 - 0.1 + 0.1);
});

test("spills over an open edge into the outflow ledger", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { boundaries: { xMin: "wall", xMax: "open", zMin: "wall", zMax: "wall" } }),
    1,
  );
  assert.deepEqual(state.velocityX, [0, 1]);
  assert.deepEqual(state.depth, [1 - 0.1]);
  assert.equal(state.outflowVolume, 0.1);
});

test("blocks faces touching a solid cell", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(
    row([1, 0], { solid: [false, true] }),
    1,
  );
  assert.deepEqual(state.velocityX, [0, 0, 0]);
  assert.deepEqual(state.depth, [1, 0]);
});

test("adds a source only on steps that start inside its window", () => {
  // Steps start at 0 and 0.1; the window [0, 0.1) admits the first only.
  const state: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { sources: [{ id: "tap", column: 0, row: 0, flowRate: 0.5, start: 0, end: 0.1 }] }),
    2,
  );
  assert.equal(state.sourceVolume, 0.5 * 0.1);
  assert.deepEqual(state.depth, [1 + 0.5 * 0.1]);
});

test("drains only above the sill, scaled down to the held volume", () => {
  const drain = { id: "plug", column: 0, row: 0, flowRate: 0.5, start: 0, end: null };
  assert.deepEqual(simulateFluidDomain(row([1], { drains: [{ ...drain, sillLevel: 1 }] }), 1).depth, [1]);
  const drained: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { drains: [{ ...drain, sillLevel: 0 }] }),
    1,
  );
  assert.deepEqual(drained.depth, [1 - 0.5 * 0.1]);
  assert.equal(drained.drainVolume, 0.5 * 0.1);
  // A 2 m³ request against 1 m³ held is scaled by one half and empties the cell.
  const emptied: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { drains: [{ ...drain, flowRate: 20, sillLevel: 0 }] }),
    1,
  );
  assert.deepEqual(emptied.depth, [0]);
  assert.equal(emptied.drainVolume, 1);
});

test("gives the nearest step that it has for one that it has not", () => {
  const dam: IAutoMovieFluidDomain = row([1, 0.5]);
  for (const [asked, given] of [[-1, 0], [1.5, 1], [11, 10], [Infinity, 10]] as const)
    assert.deepEqual(simulateFluidDomain(dam, asked), simulateFluidDomain(dam, given));
});

const STEPS: number = 400;
const DT: number = createFountainLedgerDomain({}).solver.fixedStepDuration;
const ONE_SECOND: number = Math.round(1 / DT);
const near = (actual: number, expected: number, tolerance: number): void => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);

test("closes a 6 x 6 circulation's volume with its source and drain and books no walled outflow", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(createFountainLedgerDomain({ sources: [FOUNTAIN_LEDGER_SOURCE], drains: [FOUNTAIN_LEDGER_DRAIN] }), STEPS);
  // 36 half-metre cells (0.25 m^2 each) at 0.25 m depth.
  near(state.volume, 36 * 0.25 * 0.25 + state.sourceVolume - state.drainVolume, 1e-9);
  assert.ok(Object.is(state.outflowVolume, 0));
  near(state.sourceVolume, FOUNTAIN_LEDGER_SOURCE.flowRate * DT * STEPS, 1e-12);
  assert.ok(state.drainVolume > 0);
});

test("books no drain over a sill above the fluid while the source still delivers", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(createFountainLedgerDomain({ sources: [FOUNTAIN_LEDGER_SOURCE], drains: [{ ...FOUNTAIN_LEDGER_DRAIN, sillLevel: 0.5 }] }), STEPS);
  assert.ok(Object.is(state.drainVolume, 0));
  assert.ok(state.sourceVolume > 0);
});

test("books nothing from a source or drain after its window closes or before it opens", () => {
  const source = createFountainLedgerDomain({ sources: [{ ...FOUNTAIN_LEDGER_SOURCE, end: 1 }] });
  const sourceAtClose: IAutoMovieFluidState = simulateFluidDomain(source, ONE_SECOND);
  assert.ok(sourceAtClose.sourceVolume > 0);
  assert.ok(Object.is(simulateFluidDomain(source, STEPS).sourceVolume, sourceAtClose.sourceVolume));
  assert.ok(Object.is(simulateFluidDomain(createFountainLedgerDomain({ sources: [{ ...FOUNTAIN_LEDGER_SOURCE, start: 1_000 }] }), STEPS).sourceVolume, 0));
  const drain = createFountainLedgerDomain({ drains: [{ ...FOUNTAIN_LEDGER_DRAIN, end: 1 }] });
  const drainAtClose: IAutoMovieFluidState = simulateFluidDomain(drain, ONE_SECOND);
  assert.ok(drainAtClose.drainVolume > 0);
  assert.ok(Object.is(simulateFluidDomain(drain, STEPS).drainVolume, drainAtClose.drainVolume));
  assert.ok(Object.is(simulateFluidDomain(createFountainLedgerDomain({ drains: [{ ...FOUNTAIN_LEDGER_DRAIN, start: 1_000 }] }), STEPS).drainVolume, 0));
});

test("keeps an over-eager drain's one-cell sump exactly empty after it is drained", () => {
  // 0.5 m^3 in a 1 m x 1 m cell against a 64 m^3/s drain.
  const sump = flatBasin({
    columns: 1,
    rows: 1,
    depth: 0.5,
    overrides: {
      id: "sump",
      grid: { columns: 1, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
      drains: [{ id: "sump-drain", column: 0, row: 0, flowRate: 64, sillLevel: 0, start: 0, end: null }],
    },
  });
  for (const step of [1, 200]) {
    const state: IAutoMovieFluidState = simulateFluidDomain(sump, step);
    assert.ok(Object.is(state.depth[0], 0), `step ${step} depth`);
    assert.ok(Object.is(state.drainVolume, 0.5), `step ${step} drain`);
  }
});

/** A disturbed 6 x 4 basin with a live jet, return and drag, capped at step 64. */
function seekable(): IAutoMovieFluidDomain {
  const depth: number[] = new Array<number>(24).fill(0.25);
  depth[9] = 0.5;
  return flatBasin({
    columns: 6,
    rows: 4,
    depth: 0.25,
    overrides: {
      id: "seekable",
      depth,
      solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0.5, dryDepth: 0, referenceDepth: 0.5, maxSteps: 64 },
      sources: [{ id: "jet", column: 1, row: 1, flowRate: 0.05, start: 0, end: null }],
      drains: [{ id: "return", column: 4, row: 2, flowRate: 0.02, sillLevel: 0.1, start: 0, end: null }],
    },
  });
}

test("returns the same state for a step regardless of earlier requests and repeats bit-exactly", () => {
  const domain: IAutoMovieFluidDomain = seekable();
  const digestAt = (step: number): string => fluidStateDigest(simulateFluidDomain(domain, step));
  const ascending: string[] = Array.from({ length: 17 }, (_: unknown, step: number): string => digestAt(step));
  assert.equal(new Set(ascending).size, ascending.length, "every step moves the state");
  for (const step of [13, 0, 7, 16, 2, 11, 4, 9, 15, 1, 6, 12, 3, 10, 5, 8, 14]) assert.equal(digestAt(step), ascending[step]);
  assert.deepEqual(simulateFluidDomain(domain, 40), simulateFluidDomain(domain, 40));
  assert.equal(simulateFluidDomain(domain, 64).step, 64);
});

test("stands before the first step whose face velocity overflows", () => {
  // dt g 1 / 1e-310 exceeds binary64.
  const narrow: IAutoMovieFluidDomain = row([1, 0], { grid: { columns: 2, rows: 1, cellX: 1e-310, cellZ: 1, origin: { x: 0, y: 0, z: 0 } } });
  assert.deepEqual(simulateFluidDomain(narrow, 1), simulateFluidDomain(narrow, 0));
});

describe("shallow-water flow over many steps", () => {
  /** A one-row solver clock of 1/64 s under g = 8 and no drag. */
  const solver = (referenceDepth: number, dryDepth: number = 0): IAutoMovieFluidDomain["solver"] => ({
    fixedStepDuration: 0.015625,
    gravity: 8,
    drag: 0,
    dryDepth,
    referenceDepth,
    maxSteps: 5_000,
  });
  const at = (domain: IAutoMovieFluidDomain, steps: number[]): IAutoMovieFluidState[] => steps.map((step: number): IAutoMovieFluidState => simulateFluidDomain(domain, step));
  const wet = (state: IAutoMovieFluidState): boolean => state.depth.every((value: number): boolean => value >= 0);
  const authoredVolume = (domain: IAutoMovieFluidDomain): number => domain.depth.reduce((sum: number, value: number): number => sum + value * domain.grid.cellX * domain.grid.cellZ, 0);

  test.each(["x", "z"])("a standing wave follows the gravity period along %s", (axis) => {
    // At rest in a closed basin the first mode is cos(pi*x/L) cos(2*pi*t/T).
    // The linear staggered grid advances it by theta = 2 asin(C sin(pi/2N))
    // per tick. Starting with zero face speed adds -tan(theta/2) sin(k theta).
    // At C = 1/2, sin(x) >= x-x^3/6 and asin(C sin x) <= C*x bound the lag.
    for (const [length, mean, gravity] of [[1, 1, 1], [2, 0.25, 4], [1, 1, 4]] as const) {
      const period = 2 * length / Math.sqrt(gravity * mean);
      const amplitude = 1 / 67108864;
      let previous = Infinity;
      for (const n of [16, 32]) {
        const mode = Array.from({ length: n }, (_, i) => AutoMovieGeometryMath.cos(Math.PI * (i + 0.5) / n));
        const cell = length / n;
        const domain = row(mode.map((value) => mean * (1 + amplitude * value)), {
          grid: {
            columns: axis === "x" ? n : 1, rows: axis === "z" ? n : 1,
            cellX: cell, cellZ: cell, origin: { x: 0, y: -mean, z: 0 },
          },
          solver: {
            fixedStepDuration: period / (4 * n), gravity, drag: 0,
            dryDepth: 0, referenceDepth: 1.5 * mean, maxSteps: 4 * n,
          },
        });
        assert.ok(validateFluidDomain({ domain }).success);
        let worst = 0;
        for (const [quarter, expected] of [[1, 0], [2, -1], [4, 1]] as const) {
          const ticks = n * quarter;
          const state = simulateFluidDomain(domain, ticks);
          assert.equal(state.step, ticks);
          assert.equal(state.time, quarter * period / 4);
          const projection = state.depth.reduce((sum, depth, i) =>
            sum + (depth / mean - 1) * mode[i]!, 0) * 2 / (n * amplitude);
          const phase = quarter * Math.PI / 2;
          const x = Math.PI / (2 * n);
          const lag = phase * x * x / 6;
          const offset = x / (2 - x * x);
          // Depth and velocity in units of H and sqrt(gH) stay within
          // 2 sqrt(N) amplitudes in joint L2. At C=1/2 the linear energy
          // eigenvalues lie in [1/2,3/2], so perturbations grow by <2.
          // The donor product then costs <=4*N*A^2 per tick. Project by
          // sqrt(2/N)/A and include rounding in the depth and face updates.
          const residual = 16 * (ticks + 1) * (Math.sqrt(n) * amplitude + Number.EPSILON / amplitude);
          const bound = quarter === 1 ? lag + offset : lag * (lag / 2 + offset);
          const error = Math.abs(projection - expected);
          assert.ok(error <= bound + residual, `${axis}, ${n} cells, ${ticks} ticks: ${projection}`);
          worst = Math.max(worst, error);
        }
        assert.ok(worst < previous);
        previous = worst;
      }
    }
  });

  test("pins every wall face and keeps a symmetric slosh exactly mirrored", () => {
    const depth: number[] = new Array<number>(8).fill(0.25);
    depth[3] = depth[4] = 0.5;
    const domain: IAutoMovieFluidDomain = flatBasin({ columns: 8, rows: 1, depth: 0.25, overrides: { id: "sloshing", depth } });
    const states: IAutoMovieFluidState[] = at(domain, [40, 160, 400]);
    for (const state of states) {
      assert.ok(Object.is(state.velocityX[0], 0) && Object.is(state.velocityX.at(-1), 0));
      assert.ok(state.velocityZ.every((value: number): boolean => value === 0));
      assert.deepEqual([state.sourceVolume, state.drainVolume, state.outflowVolume], [0, 0, 0]);
      near(state.volume, authoredVolume(domain), 1e-12);
      // Opposite gradients and paired fluxes keep the authored mirror bit-exact.
      assert.deepEqual(state.depth, [...state.depth].reverse());
    }
    assert.ok(states[0]!.depth.some((value: number, i: number): boolean => value !== depth[i]), "the field moved");
  });

  test("spills an upper pool over a 1 m bed ledge by its free-surface head", () => {
    const ledge = (overrides: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain =>
      flatBasin({
        columns: 6,
        rows: 1,
        depth: 0,
        overrides: { id: "water-wall", bed: [1, 1, 1, 0, 0, 0], depth: [0.5, 0.5, 0.5, 0, 0, 0], solid: new Array<boolean>(6).fill(false), solver: solver(1.5), ...overrides },
      });
    const states: IAutoMovieFluidState[] = at(ledge(), [1, 60, 400]);
    const last: IAutoMovieFluidState = states.at(-1)!;
    assert.ok(last.depth[3]! > 0 && last.depth[5]! > 0);
    assert.ok(last.depth[0]! < 0.5);
    assert.ok(last.velocityX[3]! > 0, "the lip velocity points downhill");
    // Three 0.5 m x 0.25 m cells at 0.5 m depth.
    for (const state of states) {
      near(state.volume, 3 * 0.5 * 0.25, 1e-12);
      assert.ok(wet(state));
    }
    assert.ok(Object.is(last.outflowVolume, 0));
    assert.equal(simulateFluidDomain(ledge({ bed: [Infinity, 1, 1, 0, 0, 0] }), 8).step, 0);
  });

  test("holds a lake at rest over an uneven bed exactly and moves it one drop out of level", () => {
    const BED: number[] = [0, 0, 0.25, 0.5, 0, 0.25, 0.5, 0.75, 0.25, 0.5, 0.75, 0.75, 0.5, 0.75, 0.75, 0.75];
    // A common free surface at 0.5 m; tied or higher shore stays dry.
    const DEPTH: number[] = BED.map((bed: number): number => (bed < 0.5 ? 0.5 - bed : 0));
    const pond = (depth: number[]): IAutoMovieFluidDomain =>
      fluidDomain({
        id: "still-pond",
        grid: { columns: 4, rows: 4, cellX: 0.5, cellZ: 0.5, origin: { x: 0, y: 0, z: 0 } },
        solver: solver(0.5),
        bed: BED,
        depth,
        solid: new Array<boolean>(16).fill(false),
      });
    const settled: IAutoMovieFluidState = simulateFluidDomain(pond(DEPTH), 300);
    assert.deepEqual(settled.depth, DEPTH);
    assert.ok(settled.velocityX.every((value: number): boolean => Object.is(value, 0)));
    assert.ok(settled.velocityZ.every((value: number): boolean => Object.is(value, 0)));
    // Hand sum of the wet depths times 0.25 m^2.
    assert.deepEqual([settled.volume, settled.outflowVolume, settled.sourceVolume, settled.drainVolume], [0.5625, 0, 0, 0]);
    const tilted: number[] = DEPTH.slice();
    tilted[0] = DEPTH[0]! + 0.0625;
    const disturbed: IAutoMovieFluidState = simulateFluidDomain(pond(tilted), 1);
    assert.notDeepEqual(disturbed.depth, tilted);
    assert.ok(disturbed.velocityX.some((value: number): boolean => value !== 0));
    assert.ok(disturbed.velocityZ.some((value: number): boolean => value !== 0));
  });

  test("wets reachable dry cells, keeps a raised shore dry and honours the dry-depth threshold", () => {
    const strand = (bed: number[], depth: number[], dryDepth: number = 0): IAutoMovieFluidDomain =>
      flatBasin({ columns: bed.length, rows: 1, depth: 0, overrides: { id: "strand", bed, depth, solid: new Array<boolean>(bed.length).fill(false), solver: solver(1, dryDepth) } });
    const states: IAutoMovieFluidState[] = at(strand([0, 0, 0, 0], [0.5, 0, 0, 0]), [1, 20, 120, 600]);
    assert.ok(states.at(-1)!.depth.every((value: number): boolean => value > 0));
    near(states.at(-1)!.volume, 0.5 * 0.25, 1e-12);
    assert.ok(states.every(wet));
    const stepped: IAutoMovieFluidState = simulateFluidDomain(strand([0, 0, 2, 2], [0.5, 0.5, 0, 0]), 600);
    assert.ok(Object.is(stepped.depth[2], 0) && Object.is(stepped.depth[3], 0));
    assert.ok(Object.is(stepped.velocityX[2], 0));
    near(stepped.volume, 0.25, 1e-12);
    // A 0.05 m film under a 0.1 m threshold receives but does not pass fluid.
    const filmed: IAutoMovieFluidState = simulateFluidDomain(strand([0, 0, 0, 0], [0.5, 0.05, 0, 0], 0.1), 1);
    assert.ok(filmed.depth[1]! > 0.05);
    assert.ok(Object.is(filmed.depth[2], 0));
    assert.ok(Object.is(filmed.velocityX[2], 0));
  });

  test("drains an open rim with a closed ledger while its walled twin holds still", () => {
    const spillway = (open: boolean): IAutoMovieFluidDomain =>
      flatBasin({ columns: 8, rows: 2, depth: 0.5, overrides: { id: open ? "spillway" : "tank", boundaries: { xMin: "wall", xMax: open ? "open" : "wall", zMin: "wall", zMax: "wall" } } });
    const open: IAutoMovieFluidDomain = spillway(true);
    const authored: number = authoredVolume(open);
    near(authored, 2, 1e-12);
    const states: IAutoMovieFluidState[] = at(open, [1, 40, 200, 600]);
    const last: IAutoMovieFluidState = states.at(-1)!;
    assert.ok(last.volume < authored * 0.5);
    assert.ok(last.outflowVolume > 0);
    for (const state of states) {
      near(state.volume, authored + state.sourceVolume - state.drainVolume - state.outflowVolume, 1e-9);
      assert.ok(Object.is(state.sourceVolume, 0) && Object.is(state.drainVolume, 0));
      assert.ok(wet(state));
    }
    const walled: IAutoMovieFluidState = simulateFluidDomain(spillway(false), 600);
    assert.ok(Object.is(walled.outflowVolume, 0));
    near(walled.volume, authored, 1e-12);
    assert.ok(walled.depth.every((value: number): boolean => value === 0.5));
  });

  test("keeps a solid pillar dry with still faces while a jet flows round it", () => {
    const [side, row, column]: number[] = [6, 3, 3];
    const pillar: number = row! * side! + column!;
    const solid: boolean[] = new Array<boolean>(side! * side!).fill(false);
    solid[pillar] = true;
    const depth: number[] = new Array<number>(side! * side!).fill(0.25);
    depth[pillar] = 0;
    const domain: IAutoMovieFluidDomain = flatBasin({
      columns: side!,
      rows: side!,
      depth: 0.25,
      overrides: { id: "pillared-pond", solid, depth, sources: [{ id: "inlet", column: 0, row: row!, flowRate: 0.05, start: 0, end: null }] },
    });
    const authored: number = authoredVolume(domain);
    const states: IAutoMovieFluidState[] = at(domain, [1, 60, 400]);
    for (const state of states) {
      assert.ok(Object.is(state.depth[pillar], 0));
      // West, east, south and north faces of the pillar.
      assert.ok(Object.is(state.velocityX[row! * (side! + 1) + column!], 0));
      assert.ok(Object.is(state.velocityX[row! * (side! + 1) + column! + 1], 0));
      assert.ok(Object.is(state.velocityZ[row! * side! + column!], 0));
      assert.ok(Object.is(state.velocityZ[(row! + 1) * side! + column!], 0));
      near(state.volume, authored + state.sourceVolume - state.drainVolume, 1e-9);
    }
    const last: IAutoMovieFluidState = states.at(-1)!;
    assert.ok(last.depth[pillar + 1]! > 0.25, "fluid reaches the cell behind");
    assert.ok(Object.is(last.outflowVolume, 0));
  });

  test("circulates a symmetric channel round a dry island from feed to a sill-gated return", () => {
    const [side, mid]: number[] = [7, 3];
    const solid: boolean[] = new Array<boolean>(side! * side!).fill(false);
    const depth: number[] = new Array<number>(side! * side!).fill(0.25);
    for (let row: number = 2; row <= 4; ++row)
      for (let column: number = 2; column <= 4; ++column) {
        solid[row * side! + column] = true;
        depth[row * side! + column] = 0;
      }
    const domain: IAutoMovieFluidDomain = flatBasin({
      columns: side!,
      rows: side!,
      depth: 0.25,
      overrides: {
        id: "courtyard-channel",
        solid,
        depth,
        solver: { ...solver(0.5), drag: 0.25 },
        sources: [{ id: "feed", column: 0, row: mid!, flowRate: 0.04, start: 0, end: null }],
        drains: [{ id: "return", column: side! - 1, row: mid!, flowRate: 0.04, sillLevel: 0.25, start: 0, end: null }],
      },
    });
    const authored: number = authoredVolume(domain);
    const states: IAutoMovieFluidState[] = at(domain, [40, 200, 800]);
    const last: IAutoMovieFluidState = states.at(-1)!;
    assert.ok(last.depth[mid! * side! + side! - 2]! > 0.25);
    assert.ok(last.drainVolume > 0);
    assert.ok(last.velocityZ.some((value: number): boolean => value !== 0));
    assert.ok(last.velocityX.some((value: number): boolean => value !== 0));
    assert.ok(Object.is(last.depth[mid! * side! + mid!], 0));
    for (const state of states) {
      for (let row: number = 0; row < side!; ++row)
        for (let column: number = 0; column < side!; ++column) assert.ok(Object.is(state.depth[row * side! + column], state.depth[(side! - 1 - row) * side! + column]));
      near(state.volume, authored + state.sourceVolume - state.drainVolume, 1e-9);
    }
    assert.ok(Object.is(last.outflowVolume, 0));
  });
});
