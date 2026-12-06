import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionClock } from "./motionClock";
import { prepareHumanPhaseAliases } from "./prepareHumanPhaseAliases";
import { prepareHumanPhaseProgress } from "./prepareHumanPhaseProgress";
import { readAuthoredHumanPhases } from "./readAuthoredHumanPhases";
import { readHumanReachPhaseInstant } from "./readHumanReachPhaseInstant";

const clock = motionClock(4, [
  { name: "strokeStart", time: 0.5 },
  { name: "stroke", time: 1.5 },
  { name: "strokeEnd", time: 3.5 },
]);

test("lets aliases address time and progress even when the source event is silent", () => {
  const aliases = prepareHumanPhaseAliases(
    "names",
    { approach: "lift", contact: "touch", release: "settled" },
    clock,
    [],
    readHumanReachPhaseInstant,
  );
  const phases = readAuthoredHumanPhases(clock, {
    aliases,
    silent: ["strokeStart", "stroke", "strokeEnd"],
    uses: [],
  });

  assert.deepEqual(phases.events(), [
    { name: "lift", time: 0.5 },
    { name: "touch", time: 1.5 },
    { name: "settled", time: 3.5 },
  ]);
  assert.equal(phases.time("touch"), 1.5);
  assert.equal(phases.linear("touch", "settled")(2), 0.25);
  assert.equal(phases.ratio("touch", "settled")(2.5), 0.5);
  assert.equal(phases.end, 4);
});

test("names the author field that reuses a clock instant or an earlier alias", () => {
  const cases = [
    [{ approach: "start" }, "names.approach"],
    [{ contact: "strokeEnd" }, "names.contact"],
    [{ contact: "onset" }, "names.contact"],
    [{ approach: "repeat", release: "repeat" }, "names.release"],
  ] as const;
  for (const [names, axis] of cases)
    assert.throws(
      () => prepareHumanPhaseAliases("names", names, clock, ["onset"], readHumanReachPhaseInstant),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis,
    );
});

test("clamps scalar phase progress in either direction and refuses a collapsed span", () => {
  const increasing = prepareHumanPhaseProgress({ from: 2, to: 6, shape: "linear" });
  assert.deepEqual([5, 1, 3, 7, 5].map(increasing), [0.75, 0, 0.25, 1, 0.75]);

  const decreasing = prepareHumanPhaseProgress({ from: 6, to: 2 });
  // The smooth shape's minimum-jerk quintic has value 53/512 at a quarter share.
  assert.deepEqual([7, 5, 4, 2, 1].map(decreasing), [0, 53 / 512, 0.5, 1, 1]);
  assert.throws(
    () => prepareHumanPhaseProgress({ from: 2, to: 2 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "to",
  );
});
