import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IClothNeighbours } from "./IClothNeighbours";
import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import { prepareClothNeighbours } from "./prepareClothNeighbours";

const SIDE: number = 5;
const COUNT: number = SIDE * SIDE;
const GAP: number = 1 / 64;
const triangles: [number, number, number][] = [];
const edges: [number, number][] = [];
for (let row: number = 0; row < SIDE; ++row)
  for (let column: number = 0; column < SIDE; ++column) {
    const a: number = row * SIDE + column;
    if (column + 1 < SIDE) edges.push([a, a + 1]);
    if (row + 1 < SIDE) edges.push([a, a + SIDE]);
    if (column + 1 < SIDE && row + 1 < SIDE)
      triangles.push([a, a + SIDE, a + 1], [a + 1, a + SIDE, a + SIDE + 1]);
  }

describe("prepareClothNeighbours", () => {
  // The travel per step sets how often the cloth is gathered again: a slow
  // cloth keeps its list, a fast one leaves its room at each step.
  it.each([
    ["at rest", 0, 0],
    ["moving slowly", 1 / 1024, 1 / 4096],
    ["moving fast", 1 / 4, 1 / 64],
    ["pushed out of its room within a pass", 1 / 1024, 1 / 2],
  ])("visits the pairs of a full search in slot order %s", (_, travel, push) => {
    const draw: () => number = sequence();
    const neighbours: IClothNeighbours =
      prepareClothNeighbours({ count: COUNT, triangles, edges, gap: GAP })();
    // Two layers of a folded sheet, a little more than the gap apart.
    const position: Float64Array = new Float64Array(3 * COUNT);
    for (let particle: number = 0; particle < COUNT; ++particle) {
      const row: number = Math.floor(particle / SIDE);
      position[3 * particle] = (particle % SIDE) / 8;
      position[3 * particle + 1] = Math.min(row, SIDE - 1 - row) / 8;
      position[3 * particle + 2] = row < SIDE / 2 ? 0 : 1.5 * GAP;
    }
    let visits: number = 0;
    for (let step: number = 0; step < 6; ++step) {
      const predicted: Float64Array = position.map(
        (value: number): number => value + travel * draw(),
      );
      const moment: IndexedClothMoment =
        { position, predicted, inverseMass: new Float64Array(COUNT) };
      for (let sweep: number = 0; sweep < 3; ++sweep) {
        neighbours.begin(moment);
        const start: IndexedClothMoment =
          { ...moment, position: position.slice(), predicted: predicted.slice() };
        const compare = (
          owner: IndexedClothFeature,
          features: readonly IndexedClothFeature[],
          first: number,
          near: (visit: (slot: number) => void) => void,
        ): void => {
          const expected: number[] = [];
          features.forEach((feature: IndexedClothFeature, slot: number): void => {
            if (
              slot >= first &&
              !feature.some((particle: number): boolean => owner.includes(particle)) &&
              meets(owner, moment, feature, start)
            )
              expected.push(slot);
          });
          const visited: number[] = [];
          near((slot: number): void => {
            visited.push(slot);
            // A contact moves its owner while the visit goes on.
            for (const particle of owner)
              predicted[3 * particle + 2]! += push * draw();
          });
          assert.deepEqual(visited, expected);
          visits += visited.length;
        };
        for (let point: number = 0; point < COUNT; ++point)
          compare([point], triangles, 0, (visit) => neighbours.faces(point, visit));
        for (let edge: number = 0; edge < edges.length; ++edge)
          compare(edges[edge]!, edges, edge + 1, (visit) => neighbours.edges(edge, visit));
      }
      position.set(predicted);
    }
    assert.ok(visits > 0);
  });
});

/** The definition of a pair, evaluated without a tree or a list. */
function meets(
  owner: IndexedClothFeature,
  current: IndexedClothMoment,
  feature: IndexedClothFeature,
  start: IndexedClothMoment,
): boolean {
  return [0, 1, 2].every((axis: number): boolean => {
    const read = (ids: IndexedClothFeature, moment: IndexedClothMoment): number[] =>
      ids.flatMap((particle: number): number[] => [
        moment.position[3 * particle + axis]!,
        moment.predicted[3 * particle + axis]!,
      ]);
    const mine: number[] = read(owner, current);
    const other: number[] = read(feature, start);
    return Math.min(...mine) <= Math.max(...other) + GAP &&
      Math.min(...other) <= Math.max(...mine) + GAP;
  });
}

/** A fixed sequence of values between -1 and 1. */
function sequence(): () => number {
  let state: number = 1;
  return (): number => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state / 2147483648 - 1;
  };
}
