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
  test("a nested miss leaves both touching siblings for the outer visit", () => {
    const tree = AutoMoviePhysicsBoxTree.prepare();
    tree.put(7, cube(0, 0, 1));
    tree.put(3, cube(1, 0, 1));
    const touch = cube(1, 0, 0);
    const found: number[] = [];
    tree.visit(touch, (id) => {
      found.push(id);
      if (found.length === 1) assert.deepEqual(meet(tree, cube(4, 4, 1)), []);
    });
    assert.deepEqual(found.sort((a, b) => a - b), [3, 7]);
    assert.deepEqual(meet(tree, touch), [3, 7]);
  });

  test("nested hits and early exits leave each visit in its own order", () => {
    const tree = AutoMoviePhysicsBoxTree.prepare();
    const all = cube(0, 0, 16);
    for (let i = 0; i < 8; ++i) tree.put(i, cube(2 * i, 0, 1));
    const alone: number[] = [];
    tree.visit(all, (id) => { alone.push(id); });
    assert.deepEqual([...alone].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
    const stop = new Error("first hit");
    for (const stopOuter of [false, true, false]) {
      const outer: number[] = [];
      const inner: number[] = [];
      const first: number[] = [];
      const go = (): void => tree.visit(all, (id) => {
        outer.push(id);
        if (outer.length !== 1) return;
        tree.visit(cube(4, 0, 4), (other) => {
          inner.push(other);
          if (inner.length !== 1) return;
          assert.throws(() => tree.visit(all, (hit) => {
            first.push(hit);
            throw stop;
          }), (error: unknown) => error === stop);
        });
        if (stopOuter) throw stop;
      });
      if (stopOuter) assert.throws(go, (error: unknown) => error === stop);
      else go();
      assert.deepEqual(first, alone.slice(0, 1));
      assert.deepEqual(inner, alone.filter((id) => id >= 2 && id <= 4));
      assert.deepEqual(outer, stopOuter ? alone.slice(0, 1) : alone);
      assert.deepEqual(meet(tree, cube(6, 0, 1)), [3]);
    }
  });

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
