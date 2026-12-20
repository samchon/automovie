import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import { prepareGarmentSupport } from "./prepareGarmentSupport";

function still(xyz: number[]): Contact.IMotion {
  return { start: xyz, end: xyz, indices: [0, 1, 2], deviation: 0 };
}

const trial: Contact.ITrial = {
  cloth: still([-1, -1, 0, 1, -1, 0, 0, 1, 0]),
  wearer: still([0, 0, -0.02, 1, 0, -1, 0, 1, -1]),
  clearance: 0.01, selfClearance: 0, activation: 0.012,
  timeTolerance: 1, budget: 1, collectSupport: true,
};

test("recover the material point opposing a skin corner inside the cloth face", () => {
  const result = Contact.check(trial);
  assert.ok(result.success);
  const support = result.value.support!;
  assert.equal(support.length, 1);
  const hit = support[0]!;
  assert.deepEqual(hit.cloth.weights, [0.25, 0.25, 0.5]);
  assert.equal(hit.wearer.weights[0], 1);
  assert.equal(hit.normal.z, 1);
  assert.equal(hit.gap, 0.01);
  const far = Contact.check({ ...trial, activation: 0.009 });
  assert.ok(far.success && far.value.support?.length === 0);
  const overlap = Contact.check({ ...trial, clearance: 0.021 });
  assert.ok(!overlap.success && overlap.value?.support === undefined);
});

test("support on two crossing edge interiors uses the accepted endpoint and both banks", () => {
  const cloth = still([-1, 0, 0, 1, 0, 0, 0, 0, -1]);
  const wearer = still([0, -1, 0.02, 0, 1, 0.02, 0, 0, 1]);
  const result = Contact.check({ ...trial, cloth, wearer: {
    ...wearer, start: [0, -1, 0.04, 0, 1, 0.04, 0, 0, 1],
  } });
  assert.ok(result.success);
  const hit = result.value.support![0]!;
  assert.deepEqual(hit.cloth.weights, [0.5, 0.5, 0]);
  assert.deepEqual(hit.wearer.weights, [0.5, 0.5, 0]);
  const normal: IAutoMovieVector3 = hit.normal;
  assert.equal(normal.z, -1);
  assert.equal(hit.gap, 0.01);
});

test("streamed skin support matches an exhaustive query under either chart diagonal", () => {
  const positions: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
  const skin: number[] = [];
  for (const [x, y, z] of [[0.3, -0.1, -0.02], [-0.3, 0.1, -0.02], [4, 0, -0.02]] as const)
    skin.push(x, y, z, x+0.1, y, -1, x, y+0.1, -1);
  const wearer = { ...still(skin), indices: Array.from({ length: 9 }, (_, i) => i) };
  for (const indices of [[0, 1, 2, 0, 2, 3], [0, 1, 3, 1, 2, 3]]) {
    const cloth = { ...still(positions), indices };
    const streamed = Contact.check({ ...trial, cloth, wearer });
    assert.ok(streamed.success);
    const witnesses = streamed.value.support!;
    assert.equal(witnesses.length, 2);
    for (let j: number = 0; j < 3; ++j) {
      const face = { ...wearer, indices: wearer.indices.slice(3*j, 3*j+3) };
      const single = Contact.check({ ...trial, cloth, wearer: face });
      assert.ok(single.success);
      const expected = single.value.support!.map((hit) => ({ ...hit, wearer: { ...hit.wearer, face: j } }));
      assert.deepEqual(witnesses.filter((hit) => hit.wearer.face === j), expected);
    }
    for (const { cloth: point, wearer: body } of witnesses)
      for (let axis: number = 0; axis < 2; ++axis) {
        let coordinate: number = 0;
        for (const [k, w] of point.weights.entries())
          coordinate += w * positions[3 * indices[3 * point.face + k]! + axis]!;
        assert.ok(Math.abs(coordinate - skin[9 * body.face + axis]!) <= 4 * Number.EPSILON);
      }
  }
});

test("a tilted cloth span preserves crossings, support and curved motion bounds", () => {
  const skin = still([0, 0, 0, 0.1, 0, 0.1, 0, 0.1, 0, 0, 0, -1, 0.1, 0, -0.9, 0, 0.1, -1]);
  const wearer = { ...skin, indices: [0, 1, 2, 3, 4, 5] };
  const start: number[] = [-1, -1, -0.8, 1, -1, 1.2, 0, 1, 0.2];
  for (const [offset, deviation] of [[0.2, 0], [0.025, 0], [-0.2, 0], [0.2, 0.15]] as const) {
    const cloth = { ...still(start), deviation,
      end: start.map((value, i) => i % 3 === 2 ? value + offset - 0.2 : value) };
    const result = Contact.check({ ...trial, wearer, cloth });
    const general = Contact.check({ ...trial, wearer: { ...wearer, end: Array.from(wearer.end) }, cloth });
    assert.deepEqual(result, general);
    if (offset < 0 || deviation > 0) assert.ok(!result.success);
    else assert.ok(result.success && (result.value.support!.length > 0) === (offset < 0.2));
  }
});

test("parallel skin corners keep their order on the activation boundary as cloth moves", () => {
  const skin: number[] = [
    1, 1, -0.125, 2, 1, -0.125, 1, 2, -0.125,
    3, 1, -0.125, 4, 1, -0.125, 3, 2, -0.125,
  ];
  const prepared = Contact.prepareStationary(skin, [0, 1, 2, 3, 4, 5], 3);
  assert.ok(prepared.success);
  for (const x of [0, 2, 3, 0]) {
    const cloth = still([x, 0, 0, x + 8, 0, 0, x, 8, 0]);
    const hit: Contact.Result = prepared.value.check({
      cloth, clearance: 1 / 16, activation: 1 / 16,
      selfClearance: 0, timeTolerance: 1, budget: 1, collectSupport: true,
    });
    assert.ok(hit.success);
    // Every included corner has a vertical projection exactly 1/8 m
    // away. Only the moving left edge can cut off a projection.
    const corners = [0, 1, 2, 3, 4, 5].filter((i) => skin[3*i]! >= x);
    const support: readonly Contact.ISupport[] = hit.value.support!;
    assert.deepEqual(support.map(({ wearer }) =>
      3 * wearer.face + wearer.weights.indexOf(1)), corners);
    for (const [i, contact] of support.entries()) {
      const vertex: number = corners[i]!;
      assert.equal(contact.gap, 1 / 16);
      assert.equal(x + 8 * contact.cloth.weights[1], skin[3*vertex]);
      assert.equal(8 * contact.cloth.weights[2], skin[3*vertex+1]);
    }
  }
});

test("a tiny interior skin edge still reaches the segment precision check", () => {
  const p = Float64Array.of(
    -8, -8, 0, 8, -8, 0, 0, 8, 0,
    0, 0, -0.125, 1e-199, 0, -0.125, 1, 1, -0.125,
  );
  const collect = prepareGarmentSupport(p, [0, 1, 2], 0, 1 / 16, 1 / 16, 128 * Number.EPSILON * 8, []);
  assert.throws(() => collect([3, 4, 5], 0), /nonzero scaled span/);
});
