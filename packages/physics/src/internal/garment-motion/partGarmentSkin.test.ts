import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { partGarmentSkin } from "./partGarmentSkin";

const [SIDE, CELLS]: [number, number] = [0.06, 6];
/** Metres between neighbouring vertices of the cloth, and those that two parts leave for it. */
const [SPACING, ROOM]: [number, number] = [0.02, 0.008];
/** Cloth over each of two boxes that rest 100 mm from each other. */
const [LEFT, RIGHT] = [[SIDE, SIDE / 2, SIDE / 2], [SIDE + 0.1, SIDE / 2, SIDE / 2]];

/** Closed boxes with finely divided faces, each from its lowest corner and with its own width along `X`. */
function boxes(rows: readonly (readonly [x: number, width: number])[]): { indices: number[]; xyz: Float64Array } {
  const indices: number[] = [];
  const xyz: number[] = [];
  for (const [x, width] of rows) {
    const known: Map<string, number> = new Map();
    const corner = (at: readonly number[]): number => {
      const key: string = at.join();
      if (!known.has(key)) {
        known.set(key, xyz.length / 3);
        xyz.push(x + width * at[0]! / CELLS, SIDE * at[1]! / CELLS, SIDE * at[2]! / CELLS);
      }
      return known.get(key)!;
    };
    for (let axis: number = 0; axis < 3; ++axis)
      for (const end of [0, CELLS])
        for (let i: number = 0; i < CELLS; ++i)
          for (let j: number = 0; j < CELLS; ++j) {
            const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, q]) => {
              const at: number[] = [0, 0, 0];
              at[axis] = end;
              at[(axis + 1) % 3] = i + p!;
              at[(axis + 2) % 3] = j + q!;
              return corner(at);
            });
            indices.push(...(end ? [a!, b!, c!, a!, c!, d!] : [a!, c!, b!, a!, d!, c!]));
          }
  }
  return { indices, xyz: Float64Array.from(xyz) };
}

/** Lead two boxes apart that stood `rest` metres from each other and now stand at `now`. */
function part(rest: number, now: number, cloth: readonly number[] = LEFT!): {
  ways: Float64Array;
  /** Room between the middles of the faces towards each other. */
  room: number;
} {
  const { indices, xyz } = boxes([[0, SIDE], [SIDE + rest, SIDE]]);
  const { xyz: posed } = boxes([[0, SIDE], [SIDE + now, SIDE]]);
  const ways: Float64Array = partGarmentSkin(indices, xyz, cloth, SPACING, ROOM)(posed);
  const middle: number[] = [];
  for (let i: number = 0; i < posed.length; i += 3)
    if (Math.abs(posed[i + 1]! - SIDE / 2) < 1e-9 && Math.abs(posed[i + 2]! - SIDE / 2) < 1e-9)
      middle.push(posed[i]! + ways[i]!);
  return { ways, room: middle[2]! - middle[1]! };
}

describe("partGarmentSkin", () => {
  it("leaves the room between two parts that lie in each other, and moves both alike", () => {
    for (const now of [-0.01, -0.002, 0.003]) {
      const { ways, room } = part(0.1, now, [...LEFT!, ...RIGHT!]);
      assert.ok(room > 7 / 8 * ROOM && room < 2 * ROOM, `${now}: ${room}`);
      const half: number = ways.length / 2;
      const [left, right] = [ways.subarray(0, half), ways.subarray(half)];
      assert.ok(Math.abs(Math.min(...left) + Math.max(...right)) < 1e-3, `${now}`);
    }
  });

  it("leaves the clothed part where it is drawn and moves the bare one", () => {
    const { ways, room } = part(0.1, -0.01);
    assert.ok(room > 7 / 8 * ROOM && room < 2 * ROOM, `${room}`);
    assert.ok(ways.subarray(0, ways.length / 2).every((way) => way === 0));
  });

  it("asks for no more room than the parts had when the garment was fitted", () => {
    assert.ok(part(0.004, 0.004).ways.every((way) => way === 0));
    const { room } = part(0.004, 0.001);
    assert.ok(room > 0.0035 && room < 0.0055, `${room}`);
  });

  it("moves nothing where the room is there, where no cloth comes, or in one thin part", () => {
    assert.ok(part(0.1, 0.009).ways.every((way) => way === 0));
    assert.ok(part(0.1, -0.01, [1, 1, 1]).ways.every((way) => way === 0));
    const { indices, xyz } = boxes([[0, 0.006]]);
    const { xyz: posed } = boxes([[0, 0.005]]);
    assert.ok(partGarmentSkin(indices, xyz, [0, 0, 0], SPACING, ROOM)(posed).every((way) => way === 0));
  });

  it("leaves a crease shut whose sides are too near along the skin for a cloth between them", () => {
    // A strip across `X` that folds along its middle until its ends nearly meet.
    const crease = (bend: number): { indices: number[]; xyz: Float64Array } => {
      const [step, last] = [0.005, 2 * CELLS];
      const indices: number[] = [];
      const xyz: number[] = [];
      for (let i: number = 0; i <= last; ++i)
        for (let j: number = 0; j <= last; ++j) {
          const way: number = (i - CELLS) * step;
          xyz.push(way * Math.cos(bend), Math.abs(way) * Math.sin(bend), j * step);
          if (i === last || j === last) continue;
          const a: number = i * (last + 1) + j;
          indices.push(a, a + 1, a + last + 1, a + 1, a + last + 2, a + last + 1);
        }
      return { indices, xyz: Float64Array.from(xyz) };
    };
    const { indices, xyz } = crease(0);
    const { xyz: posed } = crease(1.5);
    const lead = (spacing: number): Float64Array => partGarmentSkin(indices, xyz, [0, 0.01, 0.03], spacing, ROOM)(posed);
    assert.ok(lead(0.04).every((way) => way === 0));
    assert.ok(lead(0.01).some((way) => Math.abs(way) > 1e-3));
  });
});
