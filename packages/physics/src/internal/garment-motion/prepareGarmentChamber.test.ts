import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentChamber, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { prepareGarmentChamber } from "./prepareGarmentChamber";

const [AROUND, ROWS, HEIGHT, DT]: [number, number, number, number] = [16, 6, 0.6, 0.01];
/** Hardly any air passes the cloth, and the pressure is at its balance at once. */
const TIGHT: IAutoMovieGarmentChamber = { permeability: 1e-9, relaxation: 1e-6, band: 0.1, turn: 0 };
const none = { x: 0, y: 0, z: 0 };

/** A cone along z whose wide or narrow mouth meets the air. Its masses are heavy enough to stand still. */
function prepare(props: {
  near: number;
  far: number;
  air?: IAutoMovieVector3;
  chamber?: Partial<IAutoMovieGarmentChamber>;
  filled?: (point: IAutoMovieVector3) => boolean;
  mass?: number;
}) {
  const rows: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= ROWS; ++j) {
    const radius: number = props.near + (props.far - props.near) * j / ROWS;
    for (let i: number = 0; i < AROUND; ++i) {
      const angle: number = 2 * Math.PI * i / AROUND;
      rows.push(radius * Math.cos(angle), radius * Math.sin(angle), HEIGHT * j / ROWS);
      if (j === ROWS) continue;
      const [a, b] = [AROUND * j + i, AROUND * j + (i + 1) % AROUND];
      indices.push(a, b, b + AROUND, a, b + AROUND, a + AROUND);
    }
  }
  const positions: Float64Array = Float64Array.from(rows);
  const velocities: Float64Array = new Float64Array(rows.length);
  const last: number = AROUND * ROWS;
  const result = prepareGarmentChamber({
    indices, positions, velocities, masses: Array.from({ length: rows.length / 3 }, () => props.mass ?? 1e9),
    rims: [
      Array.from({ length: AROUND }, (_, i) => i),
      Array.from({ length: AROUND }, (_, i) => last + (AROUND - i) % AROUND),
    ],
    chamber: { ...TIGHT, ...props.chamber }, air: () => props.air ?? none, filled: props.filled ?? (() => false), interval: DT,
  });
  return { ...result, positions, velocities };
}

const area = (radius: number): number => AROUND * radius ** 2 * Math.sin(2 * Math.PI / AROUND) / 2;
const stagnation = (speed: number): number => AIR_DENSITY * speed ** 2 / 2;
const wind = { x: 0, y: 0, z: 5 };

/** The force on the cloth in newtons. */
function read(term: ReturnType<typeof prepare>["term"], size: number): Float64Array {
  const gradient: Float64Array = new Float64Array(size);
  term.force(gradient);
  return gradient.map((value) => -value / DT ** 2);
}

describe("prepareGarmentChamber", () => {
  it("balances what comes in and what goes out", () => {
    for (const [near, far] of [[0.3, 0.2], [0.2, 0.3], [0.2, 0.05]] as const) {
      const one = prepare({ near, far, air: wind });
      one.begin(0);
      const expected: number = stagnation(5) * area(near) ** 2 / (area(near) ** 2 + area(far) ** 2);
      assert.ok(nclose(one.pressure(), expected, 1e-6), `${one.pressure()} vs ${expected}`);
    }
  });

  it("has no pressure in still air, and sucks at a cloth that opens", () => {
    const one = prepare({ near: 0.2, far: 0.2 });
    one.begin(0);
    assert.equal(one.pressure(), 0);
    for (let i: number = 0; i < one.positions.length; ++i) if (i % 3 !== 2) one.velocities[i] = one.positions[i]!;
    one.begin(0);
    assert.ok(one.pressure() < 0);
  });

  it("nears its balance at the rate of its relaxation", () => {
    const at = (relaxation: number): number => {
      const one = prepare({ near: 0.2, far: 0.2, air: wind, chamber: { relaxation } });
      one.begin(0);
      return one.pressure();
    };
    assert.ok(nclose(at(0.05) / at(1e-6), 1 - Math.exp(-DT / 0.05), 1e-9));
  });

  it("loses the pressure as its mouth closes, without a jump", () => {
    let last: number = Infinity;
    for (const near of [0.2, 0.1, 0.05, 0.02, 0.005, 1e-4]) {
      const one = prepare({ near, far: 0.2, air: wind });
      one.begin(0);
      assert.ok(one.pressure() < last, `${near}: ${one.pressure()}`);
      last = one.pressure();
    }
    assert.ok(last < 1e-6, `${last}`);
    const stopped = prepare({ near: 0.2, far: 0.2, air: wind, filled: ({ z }) => z < 0.01 });
    stopped.begin(0);
    assert.equal(stopped.pressure(), 0);
  });

  it("lets air through the cloth", () => {
    const at = (permeability: number): number => {
      const one = prepare({ near: 0.2, far: 0.2, air: wind, chamber: { permeability } });
      one.begin(0);
      return one.pressure();
    };
    assert.ok(at(1) < at(0.1) && at(0.1) < at(1e-9));
  });

  it("presses the cloth outward away from the rims, and pushes a rim the way the air leaves", () => {
    const still = prepare({ near: 0.2, far: 0.2, air: wind });
    still.begin(0);
    const force: Float64Array = read(still.term, still.positions.length);
    const outward = (row: number): number => {
      const k: number = 3 * AROUND * row;
      return force[k]! * Math.sign(still.positions[k]!);
    };
    assert.ok(outward(3) > 0 && outward(3) > outward(0) && outward(3) > outward(6));
    const along = (values: Float64Array, row: number): number =>
      values.reduce((sum, value, i) => sum + (i % 3 === 2 && Math.floor(i / 3 / AROUND) === row ? value : 0), 0);
    const turned = prepare({ near: 0.2, far: 0.2, air: wind, chamber: { turn: 0.5 } });
    turned.begin(0);
    const jet: number = along(read(turned.term, still.positions.length), 6) - along(force, 6);
    // Half of the momentum 2 Cd A Δp of the air that leaves.
    assert.ok(nclose(jet, 0.6 * area(0.2) * turned.pressure(), 1e-9), `${jet}`);
  });

  it("does not overshoot with a light cloth", () => {
    const one = prepare({ near: 0.2, far: 0.2, air: wind, mass: 1e-5, chamber: { relaxation: 1e-6 } });
    one.begin(0);
    const heavy = prepare({ near: 0.2, far: 0.2, air: wind });
    heavy.begin(0);
    assert.ok(one.pressure() > 0 && one.pressure() < heavy.pressure() / 2, `${one.pressure()}`);
  });
});
