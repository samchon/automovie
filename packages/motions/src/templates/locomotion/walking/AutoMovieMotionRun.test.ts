import assert from "node:assert/strict";
import { test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionRun } from "./AutoMovieMotionRun";

const run = { body: "a", stood: STAGE_START, by: "leg", steps: AutoMovieMotionRun.paced([[0.8, 0.28, 0.05], [1, 0.25, 0.1], [0.8, 0.28, 0.05]]) } as const;

/** The turns to the left that the beats of a run and its stop state for the hips and the chest. */
const turnsOf = (trunk?: AutoMovieMotionRun.IRun["trunk"]): Readonly<Record<string, readonly [hips: unknown, chest: unknown]>> => {
  const { beats, halt } = AutoMovieMotionRun.parts({ ...run, ...(trunk === undefined ? {} : { trunk }) });
  return Object.fromEntries([...beats, ...halt.beats].map(({ name, root, named }) => [
    name, [root?.facing, named.find(({ frame }) => JSON.stringify(frame) === JSON.stringify(onPart("a", "chest")))?.facing],
  ]));
};

test("as a foot leaves, pelvis and chest are turned to the side of the foot that lands next, and place is open at leaves", (): void => {
  const { leaves1, mid1, leaves2, stands } = turnsOf({ pelvis: 6, chest: 18 });
  // The right foot lands first.
  assert.deepEqual(leaves1, [-6, -18]);
  assert.deepEqual(leaves2, [6, 18]);
  assert.deepEqual(mid1, [0, undefined]);
  assert.deepEqual(stands, [0, 0]);
  const { beats } = AutoMovieMotionRun.parts({ ...run, trunk: AutoMovieMotionRun.TRUNK });
  assert.equal(beats.find(({ name }) => name === "leaves1")!.root?.place, undefined);
  assert.equal(beats.find(({ name }) => name === "leaves2")!.root?.place, undefined);
  assert.notEqual(beats.find(({ name }) => name === "mid1")!.root?.place, undefined);
});

test("the trunk is not turned where nothing is stated, and turns as stated when TRUNK or a step overrides it", (): void => {
  for (const [hips, chest] of Object.values(turnsOf())) {
    assert.ok(hips === undefined || hips === 0);
    assert.equal(chest, undefined);
  }
  assert.deepEqual(turnsOf(AutoMovieMotionRun.TRUNK).leaves2, [6, 17.5]);
  const [first, second, third] = run.steps;
  const { beats } = AutoMovieMotionRun.parts({
    ...run,
    trunk: AutoMovieMotionRun.TRUNK,
    steps: [first, { ...second!, trunk: null }, third!],
  });
  const leaves2 = beats.find(({ name }) => name === "leaves2")!;
  assert.equal(leaves2.root?.facing, 0);
  assert.equal(leaves2.named.find(({ frame }) => JSON.stringify(frame) === JSON.stringify(onPart("a", "chest"))), undefined);
});

test("swings are declared per run or step as joint bends, mid-steps warm-start swing knees, and halting hangs both arms", (): void => {
  const [first, second, third] = run.steps;
  const { beats, halt } = AutoMovieMotionRun.parts({
    ...run,
    swings: ["left"],
    steps: [first, { ...second!, swings: [] }, { ...third!, swings: ["right"] }],
  });
  const armsAt = (name: string): readonly string[] => Array.from(new Set(
    (beats.find((beat) => beat.name === name)!.bends ?? [])
      .map(({ coordinate }) => coordinate.of)
      .filter((of) => of.endsWith("UpperArm")),
  ));
  assert.deepEqual(armsAt("leaves1"), ["leftUpperArm"]);
  assert.deepEqual(armsAt("leaves2"), []);
  assert.deepEqual(armsAt("leaves3"), ["rightUpperArm"]);
  // No Cartesian palm goals are emitted on leaves or halt stands.
  for (const beat of [...beats, ...halt.beats]) {
    assert.equal(beat.named.some(({ frame }) => frame.type === "body" && (frame.frame ?? "").endsWith("Palm")), false);
  }
  const mid1 = beats.find((beat) => beat.name === "mid1")!;
  assert.equal(mid1.joints.length, 1);
  assert.deepEqual(mid1.joints[0]?.keys[0]?.values.map(({ of }) => of), ["leftUpperLeg", "leftLowerLeg"]);
  const slows = halt.beats.find((beat) => beat.name === "slows")!;
  assert.equal(slows.joints.length, 1);
  const stands = halt.beats.find((beat) => beat.name === "stands")!;
  assert.ok((stands.bends ?? []).length >= 8);
});
