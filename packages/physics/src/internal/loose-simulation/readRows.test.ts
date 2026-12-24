import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FRAME } from "../influence/FRAME";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseRow } from "./ILooseRow";
import type { ILooseRowReading } from "./ILooseRowReading";
import { multiplyTurns } from "./multiplyTurns";
import { readRows } from "./readRows";

type Turn = readonly [number, number, number];

function curve(value: number, rate: number = 0): IAutoMovieStagedCurve {
  return { kind: "scalar", width: 1, times: Float64Array.of(0, 10), coefficients: Float64Array.of(value, rate, 0, 0) };
}
function held(axis: ILooseRow["axis"], value: number, rate: number = 0): ILooseRow {
  return { axis, least: curve(value, rate), most: curve(value, rate) };
}
/** The quaternion of a rotation vector. */
function turnOf([x, y, z]: Turn): [number, number, number, number] {
  const size: number = Math.hypot(x, y, z);
  const share: number = size === 0 ? 0.5 : Math.sin(size / 2) / size;
  return [share * x, share * y, share * z, Math.cos(size / 2)];
}
function end(place: Turn, [x, y, z, w]: readonly number[]): { readonly place: [number, number, number]; readonly frame: Float64Array } {
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame({ position: { x: place[0], y: place[1], z: place[2] }, rotation: { x, y, z, w } }, frame, 0);
  return { place: [...place], frame };
}
function near(found: number, wanted: number, most: number, what: string): void {
  assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
}

describe("The six numbers between both ends of a hold", (): void => {
  const FAR: readonly number[] = turnOf([0.4, -0.7, 0.2]);
  const AXES = [0, 1, 2, 3, 4, 5] as const;

  test("each row tells how its number grows with a small movement of the first end", (): void => {
    for (const between of [[0, 0, 0], [0.004, -0.002, 0.003], [0.5, 1.1, -0.3], [-1.5, 2, 1.2]] satisfies readonly Turn[]) {
      const far = end([1, 2, 3], FAR);
      const turned: readonly number[] = multiplyTurns(FAR, turnOf(between));
      const rows: readonly ILooseRow[] = AXES.map((axis) => held(axis, 0));
      function read(step: readonly number[]): readonly ILooseRowReading[] {
        const place: Turn = [1.5 + step[0], 1.7 + step[1], 3.2 + step[2]];
        // One row at a time, because three held turns choose the vector by where they are held.
        return rows.map((row) => readRows([row], end(place, multiplyTurns(turnOf([step[3], step[4], step[5]]), turned)), far, 1)[0]);
      }
      const now: readonly ILooseRowReading[] = read([0, 0, 0, 0, 0, 0]);
      for (const k of [0, 1, 2]) near(now[3 + k].miss, between[k], 1e-12, "the turn itself");
      for (const move of AXES) {
        const [more, less]: readonly (readonly ILooseRowReading[])[] = [1e-5, -1e-5].map((size) => read(AXES.map((one) => (one === move ? size : 0))));
        for (const axis of AXES) near(now[axis].way[move], (more[axis].miss - less[axis].miss) / 2e-5, 1e-8, `number ${axis} with movement ${move} at ${between.join()}`);
      }
    }
  });

  test("a held turn close to half a turn is met on the side on which it is held", (): void => {
    const far = end([0, 0, 0], FAR);
    const rows: readonly ILooseRow[] = [held(3, 0), held(4, 0), held(5, 179)];
    for (const degrees of [178, 181]) {
      const [x, y, z] = readRows(rows, end([0, 0, 0], multiplyTurns(FAR, turnOf([0, 0, (degrees * Math.PI) / 180]))), far, 1);
      near(z.miss, ((degrees - 179) * Math.PI) / 180, 1e-12, `miss at ${degrees} degrees`);
      near(Math.max(Math.abs(x.miss), Math.abs(y.miss)), 0, 1e-12, "miss about the other axes");
    }
  });

  test("a bound pushes only what has passed it, and tells how fast it goes", (): void => {
    const far = end([0, 0, 0], FAR);
    function at(x: number, row: ILooseRow): ILooseRowReading {
      const [i, j, k]: readonly number[] = [3, 6, 9].map((column) => far.frame[column]);
      return readRows([row], end([x * i, x * j, x * k], FAR), far, 2)[0];
    }
    const row: ILooseRow = { axis: 0, least: null, most: curve(0.1, 0.05) };
    assert.deepEqual([at(0.15, row).state, at(-5, row).state], ["free", "free"]);
    const passed: ILooseRowReading = at(0.23, row);
    near(passed.miss, 0.03, 1e-12, "way past a bound that has gone to 0.2");
    assert.deepEqual([passed.state, passed.rate], ["pushed", 0.05]);
    near(at(-0.3, { axis: 0, least: curve(-0.1), most: null }).miss, -0.2, 1e-12, "way below a least value");
    const [moving] = [at(0.25, held(0, 0.1, 0.05))];
    near(moving.miss, 0.05, 1e-12, "miss against a value that moves");
    assert.deepEqual([moving.state, moving.rate], ["held", 0.05]);
  });
});
