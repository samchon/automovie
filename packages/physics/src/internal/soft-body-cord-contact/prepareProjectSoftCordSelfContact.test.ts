import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareProjectSoftCordSelfContact } from "./prepareProjectSoftCordSelfContact";

/**
 * A four-particle cord whose segment 0 runs along x at z = 0 and whose segment
 * 2 runs along y at height `z`; segment 1 joins them.
 */
function crossing(z: number): {
  position: Float64Array;
  predicted: Float64Array;
  inverseMass: Float64Array;
} {
  const points: number[] = [-1, 0, 0, 1, 0, 0, 0, -1, z, 0, 1, z];
  return {
    position: Float64Array.from(points),
    predicted: Float64Array.from(points),
    inverseMass: Float64Array.from([1, 1, 1, 1]),
  };
}

test("projects two crossing nonadjacent segments apart to two radii", () => {
  // The closest points are both midpoints, s = t = 1 / 2, 0.1 m apart, so C =
  // 0.1 - 2 * 0.1 = -0.1 and n = (0, 0, -1). Each gradient is n / 2 in size, so
  // lambda = 0.1 / (4 / 4) and each particle moves 0.05 along -n or +n.
  const moment = crossing(0.1);
  const contacts: number = prepareProjectSoftCordSelfContact({
    count: 4,
    radius: 0.1,
    friction: 0,
  })(moment);
  assert.equal(contacts, 1);
  const z: number[] = [2, 5, 8, 11].map((at: number): number => moment.predicted[at]!);
  for (const [at, expected] of [-0.05, -0.05, 0.15, 0.15].entries())
    assert.ok(nclose(z[at]!, expected, 1e-15), `z[${at}] = ${z[at]}`);
  // Only the normal moves: the x and y coordinates are untouched.
  for (const at of [0, 1, 3, 4, 6, 7, 9, 10])
    assert.equal(moment.predicted[at], moment.position[at]);
});

test("leaves segments farther apart than two radii", () => {
  const moment = crossing(0.3);
  assert.equal(
    prepareProjectSoftCordSelfContact({ count: 4, radius: 0.1, friction: 0 })(
      moment,
    ),
    0,
  );
  assert.deepEqual(Array.from(moment.predicted), Array.from(moment.position));
});

test("keeps no cell of an earlier pass when one projector serves interleaved runs", () => {
  // A reused grid would list the 0.1 m crossing's segment 2 in a cell the
  // 0.3 m or translated pass never filled; each pass must match its own
  // closed form whatever pass ran before it.
  const project = prepareProjectSoftCordSelfContact({ count: 4, radius: 0.1, friction: 0 });
  for (const [z, shift, contacts] of [
    [0.1, 0, 1],
    [0.3, 0, 0],
    [0.1, 1000, 1],
    [0.3, -1000, 0],
    [0.1, 0, 1],
  ] as const) {
    const moment = crossing(z);
    for (let at: number = 0; at < 12; at += 3) {
      moment.position[at] += shift;
      moment.predicted[at] += shift;
    }
    assert.equal(project(moment), contacts, `z ${z} shift ${shift}`);
    // An active pass moves each end 0.05 m along z; an idle one moves none.
    const heights: number[] =
      contacts === 1 ? [-0.05, -0.05, 0.15, 0.15] : [0, 0, z, z];
    for (const [at, expected] of heights.entries())
      assert.ok(nclose(moment.predicted[2 + 3 * at]!, expected, 1e-15), `z ${z} shift ${shift} at ${at}`);
  }
});

test("projects the eligible suffix of a single cell in segment order", () => {
  const rest: number[] = [0, 3, 0, 4, 3, 0, 4, 5, 0, 0, 5, 0, 0, 1, 0, 4, 1, 0];
  const position: Float64Array = new Float64Array(rest);
  const predicted: Float64Array = position.slice();
  const contacts: number = prepareProjectSoftCordSelfContact({ count: 6, radius: 2, friction: 0 })({
    position,
    predicted,
    inverseMass: Float64Array.of(1, 0, 0, 0, 0, 0),
  });
  // The upper strip is two meters from the first segment and pushes its
  // only movable endpoint down by two. The lower strip then shares that point.
  const separated: number[] = rest.slice();
  separated[1] = 1;
  assert.deepEqual([...predicted], separated);
  assert.deepEqual([...position], rest);
  assert.equal(contacts, 2);
});

test("finds one contact across the origin and both signed 32-bit cell boundaries", () => {
  // Antiparallel length-4, radius-2 segments 2 m apart, midpoints in adjacent 8 m cells.
  const project = prepareProjectSoftCordSelfContact({ count: 4, radius: 2, friction: 0 });
  for (const b of [0, -(2 ** 34), 2 ** 34]) {
    const position: Float64Array = Float64Array.of(b, b - 1, -b, b + 4, b - 1, -b, b + 4, b + 1, -b, b, b + 1, -b);
    const predicted: Float64Array = position.slice();
    assert.equal(project({ position, predicted, inverseMass: Float64Array.of(1, 1, 1, 1) }), 1);
    // Only the two closest endpoints move, one metre apart each.
    // Compared by value: a rewritten zero coordinate may change sign.
    const expected: number[] = [...position].map((value, i) => (i === 1 ? value - 1 : i === 10 ? value + 1 : value));
    assert.ok(predicted.every((value, i) => value === expected[i]));
  }
});

test("counts an immovable pair once when neighbouring cell coordinates round together", () => {
  const project = prepareProjectSoftCordSelfContact({ count: 4, radius: 2, friction: 0 });
  const far: number = 2 ** 57;
  const position: Float64Array = Float64Array.of(far, -1, 0, far, -1, 4, far, 1, 4, far, 1, 0);
  assert.equal(project({ position, predicted: position.slice(), inverseMass: new Float64Array(4) }), 1);
});

test("visits reversed candidate cells in segment order", () => {
  const project = prepareProjectSoftCordSelfContact({ count: 6, radius: 2, friction: 0 });
  const stacked: Float64Array = Float64Array.of(0, 0, 0, 4, 0, 0, 4, 2, 0, 0, 2, 0, 0, -2, 0, 4, -2, 0);
  const projected: Float64Array = stacked.slice();
  project({ position: stacked, predicted: projected, inverseMass: Float64Array.of(1, 0, 0, 0, 0, 0) });
  // The endpoint leaves the upper segment first and lands on the lower one.
  assert.equal(projected[1], -2);
});

test("splits normal and Coulomb sliding corrections by inverse mass at both signs of 2^53", () => {
  const project = prepareProjectSoftCordSelfContact({ count: 4, radius: 0.125, friction: 0.5 });
  for (const sign of [-1, 1]) {
    const x: number = sign * 2 ** 53;
    const predicted: Float64Array = Float64Array.of(x, 0, 0, x + 2 * sign, 0, 0, x + 2 * sign, 0.125, 0, x + 4 * sign, 0.125, 0);
    const position: Float64Array = predicted.slice();
    position[5] = -0.25;
    assert.equal(project({ position, predicted, inverseMass: Float64Array.of(0, 1, 3, 0) }), 1);
    // 0.125 m penetration and 0.25 m travel, of which friction removes 0.0625 m; both split 1:3.
    assert.deepEqual([...predicted], [x, 0, 0, x + 2 * sign, -0.03125, -0.015625, x + 2 * sign, 0.21875, 0.046875, x + 4 * sign, 0.125, 0]);
  }
});

test("finds an immovable overlap where endpoint sums or cell indices overflow at 2^1023", () => {
  for (const x of [-(2 ** 1023), 2 ** 1023])
    for (const radius of [0.125, 2, 2 ** 992]) {
      const s: number = radius === 0.125 ? 0.0625 : 1;
      const position: Float64Array = Float64Array.of(x, -s, 0, x, -s, 4 * s, x, s, 4 * s, x, s, 0);
      const predicted: Float64Array = position.slice();
      const project = prepareProjectSoftCordSelfContact({ count: 4, radius, friction: 0 });
      assert.equal(project({ position, predicted, inverseMass: new Float64Array(4) }), 1, `${x} radius ${radius}`);
      assert.deepEqual([...predicted], [...position]);
    }
});

test("reads a source corrected by friction into a neighbouring cell for its next candidate", () => {
  const project = prepareProjectSoftCordSelfContact({ count: 6, radius: 2, friction: 1 });
  for (const x of [0, 2 ** 1023]) {
    const position: Float64Array = Float64Array.of(x, -2.875, 1, x, -1.875, 1, x, 3.125, 0, x, -4.875, 0, x, -7.125, -3, x, -13.125, -3);
    const predicted: Float64Array = position.slice();
    predicted[10] = -2.875;
    // The first contact restores y to -4.875 and z to -3, dropping the
    // midpoint into cell -1 of the 10 m grid; the 2.25 m gap to the later
    // candidate in cell -2 yields a 1.75 m normal and tangential correction.
    assert.equal(project({ position, predicted, inverseMass: Float64Array.of(0, 0, 0, 1, 0, 0) }), 2);
    assert.deepEqual([predicted[10], predicted[11]], [-3.125, -1.25]);
  }
});

test("tests no pair on a cord of fewer than three segments", () => {
  // Three particles have only adjacent segments, however close.
  const moment = {
    position: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 0, 0.01]),
    predicted: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 0, 0.01]),
    inverseMass: Float64Array.from([1, 1, 1]),
  };
  assert.equal(
    prepareProjectSoftCordSelfContact({ count: 3, radius: 0.1, friction: 0 })(
      moment,
    ),
    0,
  );
  assert.deepEqual(
    Array.from(moment.predicted),
    [0, 0, 0, 1, 0, 0, 0, 0, 0.01],
  );
});
