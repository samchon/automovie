import { assert, describe, test } from "../../../../../test/src/support/unit";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import { prepareHumanSoftGripOwners } from "./prepareHumanSoftGripOwners";

/** A grip on its own particle whose start getter counts its reads. */
function countedGrip(
  particle: number,
  start: number,
  end: number,
): { grip: IHumanSoftGripAnchor; reads: () => number } {
  let reads: number = 0;
  return {
    grip: {
      particle,
      person: `counted ${particle}`,
      side: "left",
      get start(): number {
        ++reads;
        return start;
      },
      end,
      place: () => assert.fail("Selecting ownership does not sample the socket"),
    },
    reads: (): number => reads,
  };
}

describe("prepareHumanSoftGripOwners", () => {
  test("updates the read interval after a discovered close without changing past results", () => {
    const earliest: IHumanSoftGripAnchor = {
      particle: 2,
      person: "first",
      side: "left",
      start: 1,
      end: 6,
      place: () => assert.fail("Selecting ownership does not sample the socket"),
    };
    const independent: IHumanSoftGripAnchor = {
      ...earliest,
      particle: 3,
      person: "independent",
      end: 5,
    };
    const discovered: IHumanSoftGripAnchor = {
      ...earliest,
      person: "later declared",
      side: "right",
      end: 4,
    };
    const owners = prepareHumanSoftGripOwners([earliest, independent, discovered]);
    assert.deepEqual(owners.at(1.5), []);
    owners.add(earliest);
    owners.add(independent);
    const previous = owners.at(1.5);
    assert.deepEqual(previous, [earliest, independent]);

    owners.add(discovered);
    assert.deepEqual(owners.at(1.5), [independent, discovered]);
    assert.deepEqual(previous, [earliest, independent]);
    assert.deepEqual(owners.entries, [earliest, independent, discovered]);

    assert.deepEqual(owners.at(5), [earliest]);
    assert.deepEqual(owners.at(4), [earliest, independent]);
    assert.deepEqual(owners.at(6), []);
    assert.deepEqual(owners.at(0.75), []);
    assert.deepEqual(owners.at(1), [independent, discovered]);
    assert.deepEqual(owners.at(-0), []);
  });

  test("selects once per interval between bounds across repeated, reversed and shuffled reads", () => {
    // Bounds 1, 2 and 3 split the film into four intervals.
    const { grip, reads } = countedGrip(4, 1, 3);
    const owners = prepareHumanSoftGripOwners([grip, { start: 2, end: 3 }]);
    owners.add(grip);
    const prepared: number = reads();
    owners.at(1);
    // Each selection reads the only grip's start a fixed number of times.
    const selection: number = reads() - prepared;
    assert.ok(selection > 0);
    for (const t of [1.25, 1.5, 1.999, 1.5, 1]) owners.at(t);
    assert.equal(reads(), prepared + selection, "one selection inside [1, 2)");
    for (const t of [2.5, 2, 2.75]) owners.at(t);
    assert.equal(reads(), prepared + 2 * selection, "one more inside [2, 3)");
    for (const t of [0.5, 0, -1, 3, 3.5]) owners.at(t);
    assert.equal(reads(), prepared + 4 * selection, "one each for the outer intervals");
  });

  test("returns the owners of the interval holding each instant", () => {
    const { grip } = countedGrip(4, 1, 3);
    const owners = prepareHumanSoftGripOwners([grip, { start: 2, end: 3 }]);
    owners.add(grip);
    for (const [t, expected] of [
      [2.5, [grip]],
      [0.999, []],
      [1, [grip]],
      [3, []],
      [2.999, [grip]],
      [-Infinity, []],
      [Infinity, []],
    ] as const)
      assert.deepEqual(owners.at(t), expected, `owners at ${t} s`);
  });
});
