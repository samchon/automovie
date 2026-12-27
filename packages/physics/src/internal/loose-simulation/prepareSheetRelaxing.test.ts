import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseFabric } from "./ILooseFabric";
import type { ISheetRelaxing } from "./ISheetRelaxing";
import { prepareSheetRelaxing } from "./prepareSheetRelaxing";

describe("prepareSheetRelaxing", (): void => {
  const ROWS: number = 8;
  const STRETCH: number = 100;

  /** A strip of squares of one metre along y, two points in each row, without any bend. */
  function strip(masses: Float64Array, weight: number): ISheetRelaxing {
    const total: number = 2 * ROWS;
    const fabric: ILooseFabric = { material: "cloth", retardation: 0, thickness: 0.001, density: 1, stretch: STRETCH, across: STRETCH, shear: STRETCH, bend: 0, contraction: null };
    return prepareSheetRelaxing(
      {
        areas: new Float64Array(total).fill(1 / 2),
        // The lower triangle of a square has its corners at (0, 0), (1, 0) and (0, 1), the upper one at (1, 0), (1, 1) and (0, 1).
        slopes: Float64Array.from({ length: 6 * total }, (_, k) => [-1, -1, 1, 0, 0, 1, 0, -1, 1, 1, -1, 0][k % 12]!),
        mesh: { cells: Uint32Array.from({ length: 3 * total }, (_, k) => 2 * Math.floor(k / 6) + [0, 1, 2, 1, 3, 2][k % 6]!) } as Parameters<typeof prepareSheetRelaxing>[0]["mesh"],
        folds: [],
        curvatures: Array.from({ length: total }, () => []),
      },
      Array.from({ length: total }, () => fabric),
      Int32Array.from({ length: 2 * (ROWS + 1) }, (_, point) => point),
      2 * (ROWS + 1), masses, [0, -weight, 0],
    );
  }

  /** Relax until the places are known, with a new look for each step. */
  function relax(relaxing: ISheetRelaxing, places: Float64Array, bounds: ISheetRelaxing.IBounds): Float64Array {
    for (let look: number = 0; look < 60; ++look) {
      relaxing.look(places, places, new Float64Array(places.length), 4);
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
    relaxing.look(places, places, new Float64Array(places.length), 4);
    const { gain }: ISheetRelaxing.IDescent = relaxing.descend(places, { ...none(), gaps });
    // It stays nearly straight, so its potential loses nearly what was promised.
    assert.ok(Math.abs(gain - 1) < 1 / 4, String(gain));
    // Both sides of the floor bear its nine newtons together, and give way by that load over their stiffness at most.
    const below: readonly number[] = [0, 1].map((point) => -1 / 2 - places[3 * point + 1]!);
    assert.ok(below.every((way) => way > 0), String(below));
    assert.ok(below[0]! + below[1]! <= 9 / relaxing.tight + 1e-9, String(below));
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
});
