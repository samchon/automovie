import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { runHelpers } from "../../../internal/locomotion/runHelpers";
import { sum } from "../../../internal/statement/sum";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { AutoMovieMotionRun } from "./AutoMovieMotionRun";

const START = { from: STAGE_START, body: "a", by: "leg", leans: 0.35 } as const;
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];
const STEPS: readonly [AutoMovieMotionRun.IStep, ...AutoMovieMotionRun.IStep[]] = [
  { z: 0.9, stands: 0.22, flies: 0.12 },
  { z: 1.8, stands: 0.22, flies: 0.12 },
];

describe("Running and running to a stop", (): void => {
  test("a sprint starts from whole feet and then stands on the pads of one foot at a time and on neither in the air", (): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionRun.run({ ...START, id: "runs", steps: STEPS, first: "left", heels: false }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "air1", "land1", "mid1", "leaves2", "air2", "land2", "end"]);
    const [left, right] = [["leftToePads"], ["rightToePads"]];
    assert.deepEqual(beats.map(sites), [FEET, right, [], [], left, left, [], [], right, right]);
    const [stand, air] = [sum({ value: 0.22, factor: 0.5 }), sum({ value: 0.12, factor: 0.5 })];
    assert.deepEqual(beats.slice(1, -1).map(delay), [0.35, 0.22, air, air, stand, stand, air, air]);
  });

  test("a run on whole feet lifts the heel once the body is over the foot", (): void => {
    const { beats, sites } = readSupports(AutoMovieMotionRun.run({ ...START, id: "runs", steps: STEPS }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "land1", "mid1", "leaves2", "land2", "end"]);
    const last = ["leftHeel", "leftToePads"];
    assert.deepEqual(beats.map(sites), [FEET, ["leftToePads"], [], ["rightHeel", "rightToePads"], ["rightToePads"], [], last, last]);
  });

  test.each([["left", "right"], ["right", "left"]] as const)("a stop after a landing on the %s foot brings the %s one beside it within the stated second", (first, other): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionRun.runAndStop({ ...START, id: "halts", steps: [STEPS[0]], first }), "a");
    assert.deepEqual(beats, ["begin", "leans", "leaves1", "land1", "slows", "closes", "stands", "end"]);
    const landed = [`${first}Heel`, `${first}ToePads`];
    assert.deepEqual(beats.map(sites), [FEET, [`${other}ToePads`], [], landed, landed, FEET, FEET, FEET]);
    const halts = ["slows", "closes", "stands"].map(delay);
    assert.equal(halts.reduce<number>((all, one) => (assert.ok(typeof one === "number"), all + one), 0), AutoMovieMotionRun.HALT);
  });

  test("runHelpers declares a forefoot flight without adding time to the stride", (): void => {
    for (const heels of [false, true]) for (const flies of [0, 0.17]) {
      const { beats } = runHelpers.parts({
        body: "a", stood: STAGE_START, by: "scene", heels, first: "right",
        steps: [{ x: 0.4, z: 0.6, stands: 0.2, flies }],
      });
      const air = beats.find(({ name }) => name === "air1");
      const land = beats.find(({ name }) => name === "land1")!;
      if (heels || flies === 0) {
        assert.equal(air, undefined);
        assert.equal(land.arrives, flies);
      } else {
        assert.ok(air);
        // Two equal halves of the stated flight, which the reader of the staging takes.
        const half = { type: "sum", terms: [{ value: flies, factor: 0.5 }] };
        assert.deepEqual([air.arrives, land.arrives], [half, half]);
        assert.deepEqual(air.named.map(({ frame }) => frame.type === "body" ? frame.frame : null), ["rightToePads", "leftToePads"]);
      }
      assert.equal(land.named.some(({ frame }) => frame.type === "body" && frame.frame === "rightHeel"), !heels);
    }
  });

  test("runHelpers declares first-stride lean via aimed/aligned frame for sideward and zero-displacement strides", (): void => {
    const sideward = runHelpers.parts({ body: "a", stood: STAGE_START, by: "leg", steps: [{ x: 0.9, z: 0, stands: 0.22, flies: 0.12 }] });
    const sideLean = sideward.beats[0]!.root!;
    assert.equal(sideLean.in.type, "aligned");
    assert.equal(sideLean.in.place.type, "offset");
    assert.equal(sideLean.in.place.from.type, "aimed");
    const zero = runHelpers.parts({ body: "a", stood: STAGE_START, by: "leg", steps: [{ x: 0, z: 0, stands: 0.22, flies: 0.12 }] });
    const zeroLean = zero.beats[0]!.root!;
    assert.equal(zeroLean.in.type, "held");
    assert.equal(zeroLean.place?.x, 0);
    assert.equal(zeroLean.place?.z, 0);
  });
});
