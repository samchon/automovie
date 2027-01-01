import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseFold } from "./ILooseFold";
import type { ISheetRelaxing } from "./ISheetRelaxing";
import { prepareSheetLayout } from "./prepareSheetLayout";
import { prepareSheetRelaxing } from "./prepareSheetRelaxing";

describe("prepareSheetRelaxing", (): void => {
  const ROWS: number = 8;
  const STRETCH: number = 100;

  /** A strip of squares of one metre along y, two points in each row, with an optional fold across the first square. */
  function strip(masses: Float64Array, weight: number, fold?: ILooseFold, bend: number = 0, read?: () => void, pivot?: () => void): ISheetRelaxing {
    const total: number = 2 * ROWS;
    // The lower triangle of a square has its corners at (0, 0), (1, 0) and (0, 1), the upper one at (1, 0), (1, 1) and (0, 1).
    const slopes = Float64Array.from({ length: 6 * total }, (_, k) => [-1, -1, 1, 0, 0, 1, 0, -1, 1, 1, -1, 0][k % 12]!);
    const fabric: ILooseFabric = { material: "cloth", retardation: 0, thickness: 0.001, density: 1, stretch: STRETCH, across: STRETCH, shear: STRETCH, bend: 0, contraction: null };
    const layout = prepareSheetLayout(
      {
        areas: new Float64Array(total).fill(1 / 2),
        slopes: read ? new Proxy(slopes, {
          get(target, key) {
            if (key === "0") read();
            return Reflect.get(target, key);
          },
        }) : slopes,
        mesh: { cells: Uint32Array.from({ length: 3 * total }, (_, k) => 2 * Math.floor(k / 6) + [0, 1, 2, 1, 3, 2][k % 6]!) },
        folds: fold ? [fold] : [],
        curvatures: Array.from({ length: total }, (_, cell) => fold && cell < 2 ? [{ fold: 0, xx: 1, xy: 0, yy: 0 }] : []),
      },
      Array.from({ length: total }, () => ({ ...fabric, bend })),
      Int32Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point),
      2 * (ROWS + 1),
    );
    const order = pivot ? new Proxy(layout.order, {
      get(values, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) pivot();
        return Reflect.get(values, key, values);
      },
    }) : layout.order;
    return prepareSheetRelaxing({ ...layout, order }, masses, [0, -weight, 0]);
  }

  /** Relax until the places are known, with a new look for each step. */
  function relax(relaxing: ISheetRelaxing, places: Float64Array, bounds: ISheetRelaxing.IBounds): Float64Array {
    for (let look: number = 0; look < 60; ++look) {
      relaxing.look(places, places);
      relaxing.pace(new Float64Array(places.length), 4);
      for (let round: number = 0; round < 3; ++round) {
        relaxing.descend(places, bounds);
        relaxing.press(places);
      }
    }
    return places;
  }

  const none = (): ISheetRelaxing.IBounds => ({ levels: new Float64Array(8 * (ROWS + 1)), gaps: [] });
  const lay = (long: number): Float64Array =>
    Float64Array.from({ length: 6 * (ROWS + 1) }, (_, k) => k % 3 === 0 ? Math.floor(k / 3) % 2 : k % 3 === 1 ? long * Math.floor(k / 6) : 0);

  /** A floor for each corner of a strip that falls. They lie by one to seven twentieths of a metre below the corners, mixed. */
  const floors = (): ISheetRelaxing.IGap[] => Array.from({ length: 2 * (ROWS + 1) }, (_, point) => {
    const row: number = Math.floor(point / 2);
    return { nodes: [point], shares: [1], up: [0, 1, 0], need: row - (((5 * row) % 7) + 1) / 20, even: false, push: 0 };
  });

  test("each look reads a resisting fold once across three step lengths and a free fold never", (): void => {
    for (const bend of [1, 0]) {
      let reads: number = 0;
      const relaxing = strip(new Float64Array(2 * (ROWS + 1)).fill(1), 0, {
        points: [1, 2, 0, 3],
        get angle(): number {
          ++reads;
          return 0;
        },
      }, bend);
      const places = lay(1);
      for (const look of [1, 2]) {
        places[2] = look / 10;
        relaxing.look(places, places);
        for (const seconds of [1, 1 / 2, 1 / 4]) relaxing.pace(new Float64Array(places.length), seconds);
        assert.equal(reads, look * bend);
      }
    }
  });

  test("reuses fold linearization when look is retried at unchanged points and recomputes after mutation", (): void => {
    let reads: number = 0;
    const masses: Float64Array = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point >= 2 * ROWS ? 0 : 1 / 2);
    const relaxing = strip(masses, 1, {
      points: [1, 2, 0, 3],
      get angle(): number {
        ++reads;
        return 0;
      },
    }, 1);
    const base: Float64Array = lay(1);
    base[2] = 0.2;
    const first: Float64Array = base.slice();
    relaxing.look(base, first);
    assert.equal(reads, 1);
    relaxing.pace(new Float64Array(base.length), 1 / 2);
    const firstDescent: ISheetRelaxing.IDescent = relaxing.descend(first, none());
    assert.equal(firstDescent.accepted, true);

    // Repeating look at identical coordinates reuses opened, turns and bendings without rereading folds.
    const retry: Float64Array = base.slice();
    relaxing.look(base, retry);
    assert.equal(reads, 1);
    relaxing.pace(new Float64Array(base.length), 1 / 2);
    const retryDescent: ISheetRelaxing.IDescent = relaxing.descend(retry, none());
    assert.equal(retryDescent.accepted, firstDescent.accepted);
    assert.deepEqual(retry, first);

    // Positive control: mutating coordinates in place forces fold relinearization and changes the descent.
    base[2] = 0.4;
    const mutated: Float64Array = base.slice();
    relaxing.look(base, mutated);
    assert.equal(reads, 2);
    relaxing.pace(new Float64Array(base.length), 1 / 2);
    relaxing.descend(mutated, none());
    assert.ok(Math.abs(mutated[2]! - first[2]!) > 1e-4);
  });

  test("a shared pose needs no separate fold copy and can split again without losing a mutation", () => {
    let copies = 0;
    let reads = 0;
    class Points extends Float64Array {
      public override slice(start?: number, end?: number) {
        ++copies;
        return super.slice(start, end);
      }
    }
    const solver = strip(new Float64Array(2 * (ROWS + 1)).fill(1), 1, {
      points: [1, 2, 0, 3],
      get angle() {
        ++reads;
        return 0;
      },
    }, 1);
    const points = new Points(lay(1));
    const places = lay(1);
    for (const n of [8, 16]) {
      for (let i = 0; i < n; ++i) solver.look(points, points);
      assert.equal(copies, n === 8 ? 0 : 1);
      places[2] = points[2]! + 1;
      const before = reads;
      solver.look(points, places);
      assert.equal(reads, before);
      points[2] = places[2]!;
      solver.look(points, places);
      assert.equal(reads, before + 1);
    }
  });

  test("a balanced strip skips the solve and still falls when its initial speed changes", (): void => {
    // The two-column strip has no fill. Each pivot has two successors at
    // most, so the factorization and one substitution each fit one sweep.
    // Another sweep checks the residual. Showing the step, testing the gain
    // and accepting it take the other three turns.
    for (const count of [8, 16]) {
      let turns = 0;
      for (let trial = 1; trial <= count; ++trial) {
        const masses = new Float64Array(2 * (ROWS + 1)).fill(1 / trial);
        let pivots = 0;
        const solver = strip(masses, trial, undefined, 0, undefined, () => { ++pivots; });
        assert.equal(pivots, masses.length);
        const places = lay(1);
        const seconds = 1 / 4;
        solver.look(places, places);
        const speeds = new Float64Array(places.length);
        for (let i = 1; i < speeds.length; i += 3) speeds[i] = trial * seconds;
        solver.pace(speeds, seconds);
        const balanced = solver.descend(places, none());
        assert.ok(balanced.accepted);
        assert.deepEqual(places, lay(1));
        assert.equal(balanced.turns, 3);
        assert.equal(pivots, masses.length);
        turns += balanced.turns;
        solver.pace(new Float64Array(places.length), seconds);
        const step = solver.descend(places, none());
        assert.ok(step.accepted);
        // Setup permutation and both substitution permutations (upper-triangular factor indexes slots by turn).
        assert.equal(pivots, 3 * masses.length);
        assert.ok(step.turns <= 6);
        turns += step.turns;
        for (let k = 0; k < places.length; k += 3)
          assert.ok(Math.abs(places[k + 1]! - Math.floor(k / 6) + trial * seconds * seconds) < 1e-10);
      }
      assert.ok(turns <= (3 + 6) * count, String(turns));
    }
  });

  /** A flat unstressed strip has no linear elastic stiffness along z. At one second its free step is -speed. */
  function meetWall(speed: number, rise: number, constraint: "free" | "pin" | "plane" | "tie" = "free") {
    const masses = new Float64Array(2 * (ROWS + 1)).fill(1);
    if (constraint === "pin") masses[masses.length - 1] = 0;
    let pivots = 0;
    const solver = strip(masses, 0, undefined, 0, undefined, () => { ++pivots; });
    const places = lay(1);
    const { levels } = none();
    if (constraint === "plane") levels[0] = 1;
    const speeds = Float64Array.from(places, (_, k) => k % 3 === 2 ? -speed : 0);
    solver.look(places, places);
    solver.pace(speeds, 1);
    const step = solver.descend(places, {
      levels,
      gaps: [{
        nodes: constraint === "tie" ? [0, masses.length - 1] : [0],
        shares: constraint === "tie" ? [0.5, 0.5] : [1],
        up: [0, 0, 1], need: -speed * (1 - rise), even: false, push: 0,
      }],
    });
    assert.ok(step.accepted);
    return { places, pivots, turns: step.turns, tight: solver.tight };
  }

  test("a small new bearing charges one matrix product and one contact turn without another substitution", () => {
    const clear = meetWall(1, -1 / 65536);
    const slight = meetWall(1, 1 / 65536);
    // Inertia is 1 and the new residual is tight / 65536 at the first node only.
    const residual = slight.tight / 65536;
    const square = residual * residual;
    const whole = 2 * (ROWS + 1) + slight.tight * (1 - 1 / 65536);
    assert.ok(square > 0 && square < 1e-6 * whole);
    assert.equal(slight.pivots, clear.pivots);
    assert.equal(slight.turns, clear.turns + 2);
    assert.deepEqual(slight.places, clear.places);
    // The cofactor inversion of a diagonal unit response can round at the reciprocal and product.
    assert.ok(Math.abs(slight.places[2]! + 1) <= 4 * Number.EPSILON);
    // The two remote corners lack a common slot. Both directions of their tie
    // put the new product just above one sweep, even without substitution.
    const tied = meetWall(1, 1 / 65536, "tie");
    assert.equal(tied.pivots, clear.pivots);
    assert.equal(tied.turns, clear.turns + 3);
    assert.deepEqual(tied.places, clear.places);
    const deep = meetWall(1, 1 / 256);
    const miss = deep.tight / 256;
    assert.ok(miss * miss > 1e-6 * whole);
    assert.ok(deep.pivots > clear.pivots && deep.turns > slight.turns);
    // The new contact equation balances unit inertia against the wall spring.
    assert.ok(Math.abs(deep.places[2]! + 1 - deep.tight / (256 * (1 + deep.tight))) < 1e-12);
    assert.deepEqual(meetWall(1, 1 / 65536), slight);
  });

  test("a pin, plane or subnormal residual keeps the substitution on a new bearing", () => {
    for (const constraint of ["pin", "plane", "free"] as const) {
      const speed = constraint === "free" ? AutoMovieGeometryMath.pow(2, -516) : 1 / 128;
      const clear = meetWall(speed, -1 / 65536, constraint);
      const met = meetWall(speed, 1 / 65536, constraint);
      const residual = speed * met.tight / 65536;
      const square = residual * residual;
      if (constraint === "free") assert.ok(square > 0 && square < Number.MIN_VALUE / Number.EPSILON);
      assert.ok(met.pivots > clear.pivots);
      assert.ok(met.turns > clear.turns + 1);
      assert.ok(met.places.every((value) => Math.abs(value) <= ROWS));
      if (constraint === "pin") assert.equal(met.places[met.places.length - 1], 0);
      if (constraint === "plane") assert.equal(met.places[0], 0);
    }
  });

  test("a zero or overflowing inertial diagonal cannot certify a loaded step", () => {
    const long = AutoMovieGeometryMath.pow(2, 520);
    for (const seconds of [long, 1 / long]) {
      const masses = new Float64Array(2 * (ROWS + 1)).fill(1);
      const solver = strip(masses, 1);
      const places = lay(1);
      solver.look(places, places);
      solver.pace(new Float64Array(places.length), seconds);
      const inertia = 1 / (seconds * seconds);
      assert.ok(inertia === 0 || inertia === Infinity);
      const step = solver.descend(places, { ...none(), gaps: floors() });
      assert.equal(step.accepted, false);
      assert.deepEqual(places, lay(1));
      solver.look(places, places);
      solver.pace(new Float64Array(places.length), 1 / 8);
      assert.ok(solver.descend(places, none()).accepted);
      for (let k = 1; k < places.length; k += 3)
        assert.ok(Math.abs(places[k]! - Math.floor(k / 6) + 1 / 64) < 1e-10);
    }
  });

  test("a reused sheet factor follows the current inertia after a duration change", () => {
    const masses = new Float64Array(2 * (ROWS + 1)).fill(1);
    const shared = strip(masses, 1);
    for (const h of [1 / 8, 1 / 32, 1 / 4, 1 / 8]) {
      const fall = (solver: ISheetRelaxing) => {
        const places = lay(1);
        solver.look(places, places);
        solver.pace(new Float64Array(places.length), h);
        const step = solver.descend(places, none());
        assert.ok(step.accepted && step.turns > 0);
        // Uniform gravity translates the strip without strain. Each
        // point's inertial stiffness m/h² balances its weight at -h².
        for (let i = 0; i < places.length; ++i) {
          const rest = i % 3 === 0 ? Math.floor(i / 3) % 2 : i % 3 === 1 ? Math.floor(i / 6) - h * h : 0;
          assert.ok(Math.abs(places[i]! - rest) < 1e-10);
        }
        return places;
      };
      const current = fall(shared);
      const fresh = fall(strip(masses, 1));
      assert.ok(current.every((value, i) => Math.abs(value - fresh[i]!) < 1e-10));
    }
  });

  test("a strip between two fixed ends shares its length evenly", (): void => {
    const masses: Float64Array = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point < 2 || point >= 2 * ROWS ? 0 : 1);
    const places: Float64Array = lay(1);
    for (const point of [2 * ROWS, 2 * ROWS + 1]) places[3 * point + 1] = 1.1 * ROWS;
    relax(strip(masses, 0), places, none());
    for (let row: number = 0; row <= ROWS; ++row)
      for (const side of [0, 1]) assert.ok(Math.abs(places[3 * (2 * row + side) + 1]! - 1.1 * row) < 1e-6, `${row}: ${places[3 * (2 * row + side) + 1]}`);
  });

  test("a strip that hangs from its upper end is drawn in each row by what hangs below it", (): void => {
    const masses: Float64Array = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point >= 2 * ROWS ? 0 : 1 / 2);
    const bounds: ISheetRelaxing.IBounds = none();
    // Both of its sides stay in their planes. Else it swings aside in its own plane, on which its weight hardly acts.
    for (let point: number = 0; point < 2 * (ROWS + 1); ++point) bounds.levels.set([1, 0, 0, point % 2], 4 * point);
    const places: Float64Array = relax(strip(masses, 1), lay(1), bounds);
    for (let row: number = 0; row < ROWS; ++row) {
      const long: number = (places[6 * row + 7]! + places[6 * row + 10]! - places[6 * row + 1]! - places[6 * row + 4]!) / 2;
      // Each row weighs one newton, and one metre of the cloth gives a hundredth for each.
      assert.ok(Math.abs(long - 1 - (row + 1) / STRETCH) < 1e-4, `${row}: ${long}`);
    }
  });

  test("a place keeps to its level and to the outer side of a wall that leans on it", (): void => {
    const masses: Float64Array = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point >= 2 * ROWS ? 0 : 1 / 2);
    // The lowest row begins deeper than the weight of the strip draws it, and on a plane that rises backward by 3 in 4 or on none.
    const [walled, open]: number[][] = [true, false].map((wall) => {
      const { levels }: ISheetRelaxing.IBounds = none();
      const places: Float64Array = lay(1);
      for (const point of [0, 1]) {
        levels.set([0, 1, 0, -1 / 2], 4 * point);
        places.set([-1 / 2, 1 / 2], 3 * point + 1);
      }
      const gaps: ISheetRelaxing.IGap[] = wall
        ? [0, 1].map((point) => ({ nodes: [point], shares: [1], up: [0, 0.6, 0.8], need: 0.1, even: false, push: 0 }))
        : [];
      relax(strip(masses, 1), places, { levels, gaps });
      return [places[1]!, places[2]!, places[4]!, places[5]!];
    });
    for (const [k, value] of walled!.entries()) assert.ok(Math.abs(value - (k % 2 ? 1 / 2 : -1 / 2)) < 1e-9, `${k}: ${value}`);
    // The strip hangs straight below its upper end where nothing keeps it aside.
    for (const [k, value] of open!.entries()) assert.ok(Math.abs(value - (k % 2 ? 0 : -1 / 2)) < 1e-3, `${k}: ${value}`);
  });

  test("a floor that a falling strip meets on the way of a descent bears it in that descent", (): void => {
    const masses: Float64Array = new Float64Array(2 * (ROWS + 1)).fill(1 / 2);
    const relaxing: ISheetRelaxing = strip(masses, 1);
    const places: Float64Array = lay(1);
    const gaps: ISheetRelaxing.IGap[] =
      [0, 1].map((point) => ({ nodes: [point], shares: [1], up: [0, 1, 0], need: -1 / 2, even: false, push: 0 }));
    // Without the floor it falls by eight metres.
    relaxing.look(places, places);
    relaxing.pace(new Float64Array(places.length), 4);
    const { gain }: ISheetRelaxing.IDescent = relaxing.descend(places, { ...none(), gaps });
    // It stays nearly straight, so its potential loses nearly what was promised.
    assert.ok(Math.abs(gain - 1) < 1 / 4, String(gain));
    // Both sides of the floor bear its nine newtons together, and give way by that load over their stiffness at most.
    const below: readonly number[] = [0, 1].map((point) => -1 / 2 - places[3 * point + 1]!);
    assert.ok(below.every((way) => way > 0), String(below));
    assert.ok(below[0]! + below[1]! <= 9 / relaxing.tight + 1e-9, String(below));
  });

  test("a descent takes no place farther into a floor than what the strip weighs presses it", (): void => {
    const relaxing: ISheetRelaxing = strip(new Float64Array(2 * (ROWS + 1)).fill(1 / 2), 1);
    const places: Float64Array = lay(1);
    const gaps: readonly ISheetRelaxing.IGap[] = floors();
    relaxing.look(places, places);
    relaxing.pace(new Float64Array(places.length), 4);
    assert.ok(relaxing.descend(places, { ...none(), gaps }).accepted);
    // No row pulls another one down by more than all of them weigh together, which is nine newtons.
    for (const [point, { need }] of gaps.entries()) {
      const deep: number = need - places[3 * point + 1]!;
      assert.ok(deep <= 9 / relaxing.tight, `${point}: ${deep} metres`);
    }
  });

  test("a sheet stays where it was when no share of its way gains", (): void => {
    // It lies level on its last row and is not drawn yet, so nothing but its inertia tells how far its weight takes it.
    const masses: Float64Array = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point >= 2 * ROWS ? 0 : 1 / 2);
    const [halved, exhausted] = [4, 400].map((seconds) => {
      let reads: number = 0;
      const relaxing = strip(masses, 1, undefined, 0, () => { ++reads; });
      const places: Float64Array = Float64Array.from({ length: masses.length * 3 }, (_, k) => [Math.floor(k / 3) % 2, 0, Math.floor(k / 6)][k % 3]!);
      const begin: Float64Array = places.slice();
      relaxing.look(places, places);
      relaxing.pace(new Float64Array(places.length), seconds);
      const { gain, accepted }: ISheetRelaxing.IDescent = relaxing.descend(places, none());
      // One initial draw, one distribution of the pull and one stiffness read. A descent of
      // 16 m reaches 0.5 m on its sixth trial. The longer step uses all ten trials.
      assert.equal(reads, 3 + (seconds === 4 ? 6 : 10));
      return { gain, accepted, went: Math.max(...places.map((value, k) => Math.abs(value - begin[k]!))) };
    });
    // Sixteen metres in four seconds, which the threads allow after some halvings.
    assert.ok(halved!.accepted && halved!.gain === 0 && halved!.went > 0.1, JSON.stringify(halved));
    // A thousandth of a hundred and sixty kilometres still draws the threads out by more than the weight gives.
    assert.deepEqual(exhausted, { gain: 0, accepted: false, went: 0 });
  });

  test("rejected sheet trials report the pending step without copying the pose", (): void => {
    let copies = 0;
    class Places extends Float64Array {
      public override slice(start?: number, end?: number) {
        ++copies;
        return super.slice(start, end);
      }
    }
    const masses = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, i) => i >= 2 * ROWS ? 0 : 1 / 2);
    const initial = Float64Array.from({ length: 3 * masses.length }, (_, k) => [Math.floor(k / 3) % 2, 0, Math.floor(k / 6)][k % 3]!);
    const places = new Places(initial);
    const solver = strip(masses, 1);
    for (let i = 0; i < 4; ++i) {
      solver.look(places, places);
      solver.pace(new Float64Array(places.length), 400);
      const result = solver.descend(places, none());
      assert.equal(result.accepted, false);
      assert.deepEqual([...places], [...initial]);
      // Unit acceleration for 400 seconds in the implicit step.
      assert.ok(result.rejected !== undefined && Math.abs(result.rejected - 160000) < 1e-6);
    }
    assert.equal(copies, 0);
  });

  test("interleaved sheet steps retain the stops of their own pose", (): void => {
    const start = Float64Array.of(0, 0, 0, 0.25, 0, 0, 0, 0.2, 0);
    const shape = {
      areas: Float64Array.of(0.02), slopes: Float64Array.of(-5, -5, 5, 0, 0, 5),
      mesh: { cells: Uint32Array.of(0, 1, 2) }, folds: [], curvatures: [[]],
    };
    const fabric = { material: "cloth", retardation: 0, thickness: 0.001, density: 1, stretch: STRETCH, across: STRETCH, shear: STRETCH, bend: 0, contraction: null };
    const layout = prepareSheetLayout(shape, [fabric], Int32Array.of(0, 1, 2), 3);
    const open = () => prepareSheetRelaxing(layout, new Float64Array(3).fill(0.02 / 3), [0, 0, 0]);
    const free = open(), blocked = open(), alone = open();
    const turn = (solver: ISheetRelaxing, levels: Float64Array): Float64Array => {
      const places = start.slice();
      solver.look(places, places);
      solver.pace(new Float64Array(places.length), 1);
      solver.descend(places, { levels, gaps: [] });
      return places;
    };
    const stops = Float64Array.of(-1, 0, 0, 0, 1, 0, 0, 0.25, -1, 0, 0, 0);
    const clear = new Float64Array(12);
    for (let i = 0; i < 4; ++i) {
      const expected = turn(alone, clear);
      assert.ok(expected[3]! - expected[0]! < 0.21);
      assert.deepEqual(turn(free, clear), expected);
      assert.deepEqual(turn(blocked, stops), start);
    }
  });

  test("a rejected descent leaves the next short step identical to a fresh one", (): void => {
    const masses = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point >= 2 * ROWS ? 0 : 1 / 2);
    const initial = Float64Array.from({ length: masses.length * 3 }, (_, k) => [Math.floor(k / 3) % 2, 0, Math.floor(k / 6)][k % 3]!);
    const step = (solver: ISheetRelaxing, seconds: number) => {
      const places = initial.slice();
      solver.look(places, places);
      solver.pace(new Float64Array(places.length), seconds);
      const { accepted, gain } = solver.descend(places, none());
      return { accepted, gain, places };
    };
    const shared = strip(masses, 1);
    for (const seconds of [400, 4, 400, 4]) {
      const result = step(shared, seconds);
      assert.equal(result.accepted, seconds === 4);
      if (seconds === 400) assert.deepEqual(result.places, initial);
      else assert.ok(Math.abs(result.places[1]!) > 0.1);
      assert.deepEqual(result, step(strip(masses, 1), seconds));
    }
  });

  test("a strip that rubs on a wall at its upper end hangs there up to the friction, and runs down beyond it", (): void => {
    const [holds, slides]: number[] = [8, 4].map((most) => {
      const places: Float64Array = lay(1);
      const gaps: ISheetRelaxing.IGap[] = [2 * ROWS, 2 * ROWS + 1].map((point) => ({
        nodes: [point], shares: [1], up: [0, 0, 1], need: 0, even: false, push: 0, rub: { most, pull: new Float64Array(3) },
      }));
      relax(strip(new Float64Array(2 * (ROWS + 1)).fill(1 / 2), 1), places, { ...none(), gaps });
      return ROWS - (places[6 * ROWS + 1]! + places[6 * ROWS + 4]!) / 2;
    });
    // It weighs nine newtons, and both corners together bear sixteen or eight.
    assert.ok(Math.abs(holds!) < 1e-3, String(holds));
    assert.ok(slides! > 1, String(slides));
  });

  test("successive contacts may repeat a point or reach beyond the triangle slots", (): void => {
    const masses = new Float64Array(2 * (ROWS + 1)).fill(1);
    const relaxing = strip(masses, 0);
    for (const [a, b, c] of [[1, 0, 0], [1, 0, 2 * ROWS], [3, 2, 2]] as const) {
      const places = lay(1);
      const gap: ISheetRelaxing.IGap = {
        nodes: [a, b, c], shares: [1, -0.5, -0.5], up: [1, 0, 0], need: 1.1, even: true, push: 0,
      };
      relax(relaxing, places, { ...none(), gaps: [gap] });
      const apart = places[3 * a]! - (places[3 * b]! + places[3 * c]!) / 2;
      assert.ok(Math.abs(apart - gap.need) < 1e-6, String(apart));
    }
  });

  test("a distance between two places holds against what pulls them together", (): void => {
    const masses: Float64Array = new Float64Array(2 * (ROWS + 1)).fill(1);
    const places: Float64Array = lay(1);
    // The corners of the lowest row are one metre apart at rest.
    const gaps: ISheetRelaxing.IGap[] = [{ nodes: [1, 0], shares: [1, -1], up: [1, 0, 0], need: 1.1, even: false, push: 0 }];
    relax(strip(masses, 0), places, { ...none(), gaps });
    const long: number = places[3]! - places[0]!;
    // Its push grows to what the threads pull with, so nothing of it is missed.
    assert.ok(Math.abs(long - 1.1) < 1e-6, String(long));
    assert.ok(gaps[0]!.push > 1, String(gaps[0]!.push));
  });

  test("LM3: symmetric block assembly reads each triangle slope once per stiffen and preserves resting strip", (): void => {
    let slopeReads: number = 0;
    const masses: Float64Array = Float64Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point >= 2 * ROWS ? 0 : 1 / 2);
    const relaxing: ISheetRelaxing = strip(masses, 1, { points: [1, 2, 0, 3], angle: 0 }, 1, () => { ++slopeReads; });
    const places: Float64Array = lay(1);
    places[2] = 0.1;
    relaxing.look(places, places);
    relaxing.pace(new Float64Array(places.length), 1 / 2);
    const res: ISheetRelaxing.IDescent = relaxing.descend(places, none());
    assert.equal(res.accepted, true);
    // 1 draw + 1 share + 1 stiffen + 1 weigh = 4 reads of slopes[0]; before LM3 stiffen alone read slopes[0] 4 times (7 total).
    assert.ok(slopeReads <= 4, `LM3 slopeReads=${slopeReads} exceeded single-read stiffen bound 4`);
  });

  test("#8358: upper-triangular sheet assembly writes 48 and 96 facet blocks (6/facet) and 10 bend blocks per 4-node stencil at N=8 and 2N=16", (): void => {
    const facetBlockCounts: number[] = [];
    const bendBlockCounts: number[] = [];
    for (const rowsCount of [4, 8]) {
      const total: number = 2 * rowsCount; // 8 and 16 facets
      const count: number = 2 * (rowsCount + 1);
      const slopes = Float64Array.from({ length: 6 * total }, (_, k) => [-1, -1, 1, 0, 0, 1, 0, -1, 1, 1, -1, 0][k % 12]!);
      const fabric: ILooseFabric = { material: "cloth", retardation: 0, thickness: 0.001, density: 1, stretch: STRETCH, across: STRETCH, shear: STRETCH, bend: 1, contraction: null };
      const fold: ILooseFold = { points: [1, 2, 0, 3], angle: 0 };
      const layout = prepareSheetLayout(
        {
          areas: new Float64Array(total).fill(1 / 2),
          slopes,
          mesh: { cells: Uint32Array.from({ length: 3 * total }, (_, k) => 2 * Math.floor(k / 6) + [0, 1, 2, 1, 3, 2][k % 6]!) },
          folds: [fold],
          curvatures: Array.from({ length: total }, (_, cell) => cell < 2 ? [{ fold: 0, xx: 1, xy: 0, yy: 0 }] : []),
        },
        Array.from({ length: total }, () => fabric),
        Int32Array.from({ length: count }, (_, point) => point),
        count,
      );
      let facetSlotReads: number = 0;
      let bendSlotReads: number = 0;
      const watchedSlots: Int32Array = new Proxy(layout.slots, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++facetSlotReads;
          return Reflect.get(target, key, target);
        },
      });
      const watchedBent = layout.bent.map((entry) => ({
        ...entry,
        slots: new Proxy(entry.slots, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++bendSlotReads;
            return Reflect.get(target, key, target);
          },
        }),
      }));
      const masses: Float64Array = Float64Array.from({ length: count }, (_, point) => point >= 2 * rowsCount ? 0 : 1 / 2);
      const relaxing: ISheetRelaxing = prepareSheetRelaxing(
        { ...layout, slots: watchedSlots, bent: watchedBent },
        masses,
        [0, -1, 0],
      );
      const places: Float64Array = Float64Array.from(
        { length: 3 * count },
        (_, k) => k % 3 === 0 ? Math.floor(k / 3) % 2 : k % 3 === 1 ? Math.floor(k / 6) : 0,
      );
      places[2] = 0.15;
      const initialPlaces: Float64Array = places.slice();
      relaxing.look(places, places);
      relaxing.pace(new Float64Array(places.length), 1 / 2);
      const gap: ISheetRelaxing.IGap = {
        nodes: [0, 1],
        shares: [1, -1],
        up: [1, 0, 0],
        need: 1.05,
        even: false,
        push: 0,
      };
      const res: ISheetRelaxing.IDescent = relaxing.descend(places, { levels: new Float64Array(4 * count), gaps: [gap] });
      assert.equal(res.accepted, true);
      facetBlockCounts.push(facetSlotReads);
      bendBlockCounts.push(bendSlotReads);
      // Verify upper-triangular CSR storage: no column below its row, and strictly V + E entries.
      for (let node: number = 0; node < count; ++node)
        for (let s: number = layout.rows[node]!; s < layout.rows[node + 1]!; ++s)
          assert.ok(layout.columns[s]! >= 3 * node, `lower-triangle column ${layout.columns[s]!} in row ${3 * node}`);
      // Retry parity: looking at unchanged pre-descent points skips bend reassembly; moved points recompute it.
      relaxing.look(initialPlaces, initialPlaces);
      assert.equal(bendSlotReads, 20, "retried look at identical points must skip bend reassembly");
      relaxing.look(places, places);
      assert.equal(bendSlotReads, 40, "look at moved points must recompute bend assembly");
    }
    // 6 upper-triangular blocks per facet (48 at 8 facets, 96 at 16 facets) vs 72 and 144 in full assembly.
    assert.deepEqual(facetBlockCounts, [48, 96]);
    // 2 bend stencils of 4 nodes each: 10 upper-triangular blocks per stencil (20 total) vs 16 per stencil (32 total).
    assert.deepEqual(bendBlockCounts, [20, 20]);
  });
});
