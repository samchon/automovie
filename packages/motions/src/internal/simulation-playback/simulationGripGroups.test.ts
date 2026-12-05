import { assert, test } from "../../../../../test/src/support/unit";

import type { IGrip } from "./bind-human-simulation-grips/IGrip";
import { prepareHumanSimulationGripGroups } from "./prepareHumanSimulationGripGroups";

test("keeps reciprocal bridges through overlap and adjacent windows, then splits at release", () => {
  const members = [{ subject: "a" }, { subject: "A" }, { subject: "Z" }, { subject: "b" }];
  const grips: readonly Pick<IGrip, "gripper" | "gripped" | "start" | "end">[] = [
    { gripper: 0, gripped: 1, start: 0, end: 4 },
    { gripper: 0, gripped: 1, start: 1, end: 3 },
    { gripper: 0, gripped: 1, start: 4, end: 8 },
    { gripper: 1, gripped: 0, start: 2, end: 8 },
    { gripper: 1, gripped: 2, start: 3, end: 7 },
    { gripper: 2, gripped: 1, start: 3, end: 7 },
    { gripper: 3, gripped: 2, start: 0, end: 8 },
    { gripper: 3, gripped: 3, start: 0, end: 8 },
  ];
  const at = prepareHumanSimulationGripGroups(grips, [9, 9, 6, 9], members);
  const alone = [undefined, undefined, undefined, undefined];
  const pair = ["grip:A,a", "grip:A,a", undefined, undefined];
  const bridge = ["grip:A,Z,a", "grip:A,Z,a", "grip:A,Z,a", undefined];

  for (const [step, expected] of [
    [6, pair],
    [1, alone],
    [3, bridge],
    [4, bridge],
    [5, bridge],
    [2, pair],
    [8, alone],
    [-1, alone],
    [3, bridge],
  ] as const) {
    const labels = at(step);
    assert.deepEqual(members.map((_, index) => labels[index]), expected);
  }
});

test("omits all groups when no reciprocal window survives an early release", () => {
  const members = [{ subject: "left" }, { subject: "right" }];
  const at = prepareHumanSimulationGripGroups(
    [
      { gripper: 0, gripped: 1, start: 0, end: 2 },
      { gripper: 1, gripped: 0, start: 2, end: 3 },
    ],
    [2, 3],
    members,
  );
  for (const step of [2, 0, 1, 3])
    assert.deepEqual(members.map((_, index) => at(step)[index]), [undefined, undefined]);
});

test("labels components once at the change steps and reads no member afterwards", () => {
  let reads: number = 0;
  const members = ["left", "right"].map((subject: string) => ({
    get subject(): string {
      ++reads;
      return subject;
    },
  }));
  const at = prepareHumanSimulationGripGroups(
    [
      { gripper: 0, gripped: 1, start: 0, end: 4 },
      { gripper: 1, gripped: 0, start: 1, end: 3 },
    ],
    [9, 9],
    members,
  );
  // One reciprocal component opens at step 1 and closes at step 3.
  assert.equal(reads, 2);
  for (const step of [2, 1, 2, 0, 3, 1, 2])
    assert.equal(at(step)[0], step === 1 || step === 2 ? "grip:left,right" : undefined);
  assert.equal(reads, 2);
});
