import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBalance } from "../../operations/AutoMoviePhysicsBalance";
import { findOverloadedPatch } from "./findOverloadedPatch";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const UP: IAutoMovieVector3 = at(0, 1, 0);

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} is not ${expected}`);
}

/** Unit square on the ground that begins at `x`. */
const square = (x: number): IAutoMovieVector3[] =>
  [at(x, 0, 0), at(x + 1, 0, 0), at(x + 1, 0, 1), at(x, 0, 1)];

describe("findOverloadedPatch", (): void => {
  const patches = [
    { corners: [at(-1, 0, 0)], most: 30 },
    { corners: [at(1, 0, 0)], most: Infinity },
  ];
  const ask = (x: number) =>
    findOverloadedPatch({ normal: UP, patches, force: 100, centre: at(x, 0, 0) });

  test("is the lever rule between two points", (): void => {
    // Moments about x = 1: the left point presses 100 * (1 - x) / 2.
    const found = ask(-0.5)!;
    assert.equal(found.patch, 0);
    close(found.least, 75);
    // At its most of 30 N the right point gives 70 N and the moment misses by 100 * 1.5 - 30 * 2.
    close(found.excess, 90);
  });

  test("names nothing within the limit, on it, or beyond all corners", (): void => {
    assert.equal(ask(0.5), null);
    assert.equal(ask(0.4), null);
    assert.equal(ask(-2), null);
  });

  test("lets the others press where they help most", (): void => {
    // The unlimited square presses on its near edge x = 2, the limited one on its far edge x = 0.
    for (const turn of [
      (p: IAutoMovieVector3) => p,
      (p: IAutoMovieVector3) => at(p.z, p.x, p.y),
    ]) {
      const found = AutoMoviePhysicsBalance.findOverloadedPatch({
        normal: turn(UP),
        patches: [
          { corners: square(0).map(turn), most: 40 },
          { corners: square(2).map(turn), most: Infinity },
        ],
        force: 100,
        centre: turn(at(0.8, 0, 0.5)),
      })!;
      assert.equal(found.patch, 0);
      close(found.least, 60);
      close(found.excess, 40);
    }
  });

  test("takes the patch that misses by the larger moment", (): void => {
    const found = findOverloadedPatch({
      normal: UP,
      patches: [
        { corners: [at(-1, 0, 0)], most: 40 },
        { corners: [at(1, 0, 0)], most: 40 },
      ],
      force: 100,
      centre: at(0.5, 0, 0),
    })!;
    assert.equal(found.patch, 1);
    close(found.least, 75);
  });

  test("asks nothing of one patch alone or of a patch that can give all", (): void => {
    assert.equal(findOverloadedPatch({ normal: UP, patches: [patches[0]!], force: 100, centre: at(-1, 0, 0) }), null);
    assert.equal(findOverloadedPatch({
      normal: UP, patches: [{ corners: [at(-1, 0, 0)], most: 100 }, patches[1]!], force: 100, centre: at(-0.5, 0, 0),
    }), null);
  });
});
