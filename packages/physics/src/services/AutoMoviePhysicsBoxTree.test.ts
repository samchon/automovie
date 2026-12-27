import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBoxTree } from "./AutoMoviePhysicsBoxTree";

/** The numbers of the boxes that a box meets, in rising order. */
function meet(tree: AutoMoviePhysicsBoxTree.ITree, box: readonly number[]): number[] {
  const found: number[] = [];
  tree.visit(box, (part: number): void => void found.push(part));
  return found.sort((a: number, b: number): number => a - b);
}

function cube(x: number, y: number, size: number): number[] {
  return [x, y, 0, x + size, y + size, size];
}

describe("AutoMoviePhysicsBoxTree", () => {
  test("finds what a comparison of all boxes finds, while they move, come and go", () => {
    for (const size of [0.001, 1, 1000]) {
      const tree: AutoMoviePhysicsBoxTree.ITree = AutoMoviePhysicsBoxTree.prepare();
      const boxes: Map<number, number[]> = new Map();
      for (let step: number = 0; step < 12; ++step) {
        for (let part: number = 0; part < 40; ++part) {
          // Every seventh one is out in every third step, and every other one stands still.
          if (part % 7 === 0 && step % 3 === 2) {
            tree.drop(part);
            boxes.delete(part);
            continue;
          }
          const shift: number = part % 2 === 0 ? 0 : step * 0.17 * ((part % 5) - 2);
          const box: number[] = cube(
            size * ((part % 8) * 0.9 + shift),
            size * (Math.floor(part / 8) * 0.9 - shift),
            size * (0.5 + (part % 3) * 0.3),
          );
          tree.put(part, box);
          boxes.set(part, box);
        }
        for (const box of boxes.values())
          assert.deepEqual(
            meet(tree, box),
            [...boxes]
              .filter(([, other]): boolean =>
                [0, 1, 2].every((axis: number): boolean =>
                  box[axis]! <= other[axis + 3]! && other[axis]! <= box[axis + 3]!,
                ),
              )
              .map(([part]): number => part)
              .sort((a: number, b: number): number => a - b),
          );
      }
    }
  });

  test("finds a box that only touches, and none by the room that a moving one keeps", () => {
    const tree: AutoMoviePhysicsBoxTree.ITree = AutoMoviePhysicsBoxTree.prepare();
    tree.put(3, cube(0, 0, 1));
    assert.deepEqual(meet(tree, cube(1, 0, 1)), [3]);
    tree.put(3, cube(-1, 0, 1));
    tree.put(3, cube(0, 0, 1));
    assert.deepEqual(meet(tree, cube(1.5, 0, 1)), []);
    tree.drop(3);
    tree.drop(3);
    assert.deepEqual(meet(tree, cube(0, 0, 1)), []);
  });
});
