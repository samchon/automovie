import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IMpfb } from "../../photo-training/mpfb/IMpfb";
import type { IMpfbTarget } from "../../photo-training/mpfb/IMpfbTarget";
import { buildMpfb } from "../../photo-training/mpfb/buildMpfb";

// A one-metre body quad plus a helper below the feet.
const OBJ: string = [
  "v 0 -5 2",
  "v 10 -5 2",
  "v 10 5 2",
  "v 0 5 2",
  "v 0 -100 0",
  "g body",
  "f 1/8 2/7 3/6 4/5",
  "g helper",
  "f 1 2 3 5",
].join("\n");

const MACRO: string = JSON.stringify({
  macrotargets: {
    gender: { parts: [{ lowest: 0, highest: 1, low: "female", high: "male" }] },
    age: {
      parts: [
        { lowest: 0, highest: 0.49, low: "child", high: "young" },
        { lowest: 0.51, highest: 1, low: "young", high: "old" },
      ],
    },
    muscle: { parts: [{ lowest: 0, highest: 1, low: "weak", high: "strong" }] },
    weight: { parts: [{ lowest: 0, highest: 1, low: "light", high: "heavy" }] },
    proportions: { parts: [{ lowest: 0, highest: 1, low: "", high: "ideal" }] },
    height: {
      parts: [
        { lowest: 0, highest: 0.49, low: "short", high: "" },
        { lowest: 0.51, highest: 1, low: "", high: "tall" },
      ],
    },
  },
});

// All test coordinates are at most two metres with a handful of operations.
function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);
}

describe("MPFB2 body sampling", () => {
  it("combines sparse families on a shared knot and grounds after weighting", async () => {
    const targets: IMpfbTarget[] = [
      { name: "asian-female-young", text: "# displacement\n0 0 -2 0\n4 0 -500 0" },
      { name: "universal-female-young-strong-heavy", text: "2 4 0 0" },
      { name: "female-young-strong-heavy-ideal", text: "2 0 0 8" },
      { name: "female-young-strong-heavy-tall", text: "2 0 8 0" },
    ];
    const model: IMpfb = await buildMpfb(OBJ, MACRO, targets);
    assert.deepEqual(model.faces, [[0, 1, 2, 3]]);
    const first: Float64Array = model.mesh([0, 0.5, 1, 0.5, 0.5, 0.5]);
    assert.equal(first.length, 12);
    close(first[2], 0);
    close(first[5], 0.066);
    close(first[6], 1.2);
    close(first[7], -0.4);
    close(first[8], 1.066);
    first[6] = 100;
    const tall: Float64Array = model.mesh([0, 0.5, 1, 0.5, 0, 1]);
    close(tall[6], 1.2);
    close(tall[7], -0.2);
    close(tall[8], 1.466);
    const opposite: Float64Array = model.mesh([1, 0.5, 1, 0.5, 0, 1]);
    close(opposite[8], 1);
  });

  it("applies the strict cutoff to the rounded component product", async () => {
    const model: IMpfb = await buildMpfb(OBJ, MACRO, [
      { name: "universal-male-young-strong-heavy", text: "2 0 10 0" },
    ]);
    close(model.mesh([0.02001, 0.5, 1, 0.5, 0, 0])[8], 1);
    close(model.mesh([0.02019, 0.5, 1, 0.5, 0, 0])[8], 1.0101);
  });

  it("rejects invalid samples and broken external geometry", async () => {
    const model: IMpfb = await buildMpfb(OBJ, MACRO, []);
    for (const value of [NaN, Infinity, -0.001, 1.001])
      assert.throws(() => model.mesh([0, 0, 0, 0, 0, value]), /parameter 5/);
    assert.throws(() => model.mesh([0]), /six/);
    await assert.rejects(buildMpfb(OBJ.replace("4/5", "6/5"), MACRO, []), /index/);
    await assert.rejects(buildMpfb(OBJ, MACRO, [{ name: "male", text: "5 0 1 0" }]), /row/);
    await assert.rejects(buildMpfb(OBJ, MACRO, [{ name: "male", text: "0 NaN 1 0" }]), /finite/);
    await assert.rejects(buildMpfb(OBJ, MACRO, [{ name: "unknown", text: "" }]), /factor/);
    await assert.rejects(buildMpfb(OBJ, MACRO.replace("gender", "missing"), []), /axis gender/);
  });
});
