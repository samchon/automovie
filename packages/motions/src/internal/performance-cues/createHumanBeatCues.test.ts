import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanBeatCues } from "./createHumanBeatCues";

test("cues each beat at sixty over the tempo, with a downbeat opening each bar", () => {
  assert.deepEqual(createHumanBeatCues({ bpm: 120, count: 5, meter: 2, start: 1 }), [
    { name: "downbeat", time: 1 },
    { name: "beat", time: 1 },
    { name: "beat", time: 1.5 },
    { name: "downbeat", time: 2 },
    { name: "beat", time: 2 },
    { name: "beat", time: 2.5 },
    { name: "downbeat", time: 3 },
    { name: "beat", time: 3 },
  ]);
});

test("starts at zero in four-four by default", () => {
  const cues = createHumanBeatCues({ bpm: 60, count: 5 });
  assert.deepEqual(
    cues.filter(({ name }) => name === "downbeat").map(({ time }) => time),
    [0, 4],
  );
  assert.equal(cues.filter(({ name }) => name === "beat").length, 5);
});

test("refuses a tempo, count or meter at or below zero", () => {
  assert.throws(() => createHumanBeatCues({ bpm: 0, count: 1 }));
  assert.throws(() => createHumanBeatCues({ bpm: 60, count: 0 }));
  assert.throws(() => createHumanBeatCues({ bpm: 60, count: 1, meter: 0 }));
});
