import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportTrajectoryKey } from "./ISupportTrajectoryKey";
import type { ISupportTrajectoryTrajectory } from "./ISupportTrajectoryTrajectory";
import { supportTrajectoryBearings } from "./supportTrajectoryBearings";

describe("supportTrajectoryBearings", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const contact = (identity: string, part: string): ISupportContactPlaced =>
    ({ identity, part }) as unknown as ISupportContactPlaced;
  const leftFoot = contact("left@floor", "leftFoot");
  const rightFoot = contact("right@floor", "rightFoot");
  const hand = contact("hand@rail", "leftHand");
  const key = (contacts: ISupportContactPlaced[]): ISupportTrajectoryKey => ({
    posture,
    contacts,
    place: (placed) => (placed.identity === "left@floor" ? { x: 0.1, y: 0, z: 0 } : { x: -0.1, y: 0, z: 0 }),
  });
  const everyLevel = { level: () => true } as unknown as ISupportTrajectoryTrajectory;

  test("writes nothing without a level predicate", () => {
    assert.equal(supportTrajectoryBearings(body, undefined, [key([leftFoot])]), undefined);
    assert.equal(supportTrajectoryBearings(body, {} as unknown as ISupportTrajectoryTrajectory, [key([leftFoot])]), undefined);
  });

  test("writes each level foot at every key, skipping hands and unlevel feet", () => {
    const leftOnly = { level: (placed: ISupportContactPlaced) => placed.identity === "left@floor" } as unknown as ISupportTrajectoryTrajectory;
    const bearings = supportTrajectoryBearings(body, leftOnly, [key([leftFoot, rightFoot, hand]), key([leftFoot])])!;
    assert.deepEqual(bearings.keys.map((writes) => writes.length), [1, 1]);
  });

  test("holds a foot over an interval only when the next key keeps it", () => {
    const bearings = supportTrajectoryBearings(body, everyLevel, [key([leftFoot, rightFoot]), key([leftFoot]), key([])])!;
    assert.deepEqual(bearings.keys.map((writes) => writes.length), [2, 1, 0]);
    assert.deepEqual(bearings.intervals.map((writes) => writes.length), [1, 0, 0]);
    assert.equal(bearings.intervals[0]![0], bearings.keys[0]![0]);
  });

  test("skips a foot its key cannot place", () => {
    const unplaced: ISupportTrajectoryKey = { ...key([leftFoot]), place: () => null };
    assert.deepEqual(supportTrajectoryBearings(body, everyLevel, [unplaced])!.keys, [[]]);
  });
});
