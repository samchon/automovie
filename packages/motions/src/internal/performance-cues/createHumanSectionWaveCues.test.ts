import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanSectionWaveCues } from "./createHumanSectionWaveCues";

test("cues each section at its distance over the wave's speed from its origin", () => {
  assert.deepEqual(createHumanSectionWaveCues({ start: 1, speed: 2, distances: [0, 2, 2, 5] }), [
    { name: "section", time: 1 },
    { name: "section", time: 2 },
    { name: "section", time: 2 },
    { name: "section", time: 3.5 },
  ]);
});

test("cues the seconds form as given", () => {
  assert.deepEqual(createHumanSectionWaveCues({ times: [0.5, 1, 1] }), [
    { name: "section", time: 0.5 },
    { name: "section", time: 1 },
    { name: "section", time: 1 },
  ]);
});

test("refuses no sections, a negative origin or value, a non-positive speed and a section out of order", () => {
  assert.throws(() => createHumanSectionWaveCues({ times: [] }));
  assert.throws(() => createHumanSectionWaveCues({ start: -1, speed: 1, distances: [0] }));
  assert.throws(() => createHumanSectionWaveCues({ start: 0, speed: 0, distances: [0] }));
  assert.throws(() => createHumanSectionWaveCues({ times: [-1] }));
  assert.throws(() => createHumanSectionWaveCues({ times: [2, 1] }));
});
