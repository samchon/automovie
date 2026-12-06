import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import { prepareHumanSoftGripOwners } from "./prepareHumanSoftGripOwners";

/**
 * The selection the prepared owners must equal at an interval's first bound:
 * each particle's latest active grip, the last declared winning equal starts,
 * in declaration order.
 */
function selectOwners(
  grips: readonly IHumanSoftGripAnchor[],
  t: number,
): IHumanSoftGripAnchor[] {
  const held: Map<number, IHumanSoftGripAnchor> = new Map();
  for (const grip of grips) {
    if (grip.start > t || t >= grip.end) continue;
    const previous: IHumanSoftGripAnchor | undefined = held.get(grip.particle);
    if (previous === undefined || grip.start >= previous.start)
      held.set(grip.particle, grip);
  }
  return grips.filter(
    (grip: IHumanSoftGripAnchor): boolean => held.get(grip.particle) === grip,
  );
}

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

  test("reads no grip at any instant once the grip is added", () => {
    // Bounds 1, 2 and 3 split the film into four intervals.
    const { grip, reads } = countedGrip(4, 1, 3);
    const owners = prepareHumanSoftGripOwners([grip, { start: 2, end: 3 }]);
    owners.add(grip);
    const prepared: number = reads();
    for (const t of [1, 1.25, 1.5, 1.999, 1.5, 1, 2.5, 2, 2.75, 0.5, 0, -1, 3, 3.5])
      owners.at(t);
    assert.equal(reads(), prepared);
  });

  test("lets the later declaration win an equal start and a later start win a later declaration", () => {
    const first: IHumanSoftGripAnchor = {
      particle: 1,
      person: "first",
      side: "left",
      start: 1,
      end: 4,
      place: () => assert.fail("Selecting ownership does not sample the socket"),
    };
    const tied: IHumanSoftGripAnchor = { ...first, person: "tied", end: 3 };
    const earlier: IHumanSoftGripAnchor = { ...first, person: "earlier", start: 0 };
    const owners = prepareHumanSoftGripOwners([first, tied, earlier]);
    for (const grip of [first, tied, earlier]) owners.add(grip);
    for (const [t, expected] of [
      [0, [earlier]],
      [1, [tied]],
      [2, [tied]],
      [3, [first]],
      [4, []],
    ] as const)
      assert.deepEqual(owners.at(t), expected, `owners at ${t} s`);
  });

  test("matches a fresh selection at the interval's first bound after every late add", () => {
    const grip = (
      particle: number,
      person: string,
      start: number,
      end: number,
    ): IHumanSoftGripAnchor => ({
      particle,
      person,
      side: "right",
      start,
      end,
      place: () => assert.fail("Selecting ownership does not sample the socket"),
    });
    const grips: readonly IHumanSoftGripAnchor[] = [
      grip(0, "a", 0.5, 2.25),
      grip(1, "b", 0.5, 1.5),
      grip(0, "c", 1.5, 3),
      grip(0, "d", 0.5, 3),
      grip(2, "e", 2.25, 2.25),
      grip(1, "f", 1.5, 3),
      grip(1, "g", 1.5, 2.25),
    ];
    const bounds: readonly number[] = [0.5, 1.5, 2.25, 3];
    const owners = prepareHumanSoftGripOwners(grips);
    const added: IHumanSoftGripAnchor[] = [];
    for (const next of grips) {
      owners.add(next);
      added.push(next);
      for (const t of [-Infinity, 0, 0.5, 1, 1.5, 2, 2.25, 2.5, 3, 4, Infinity]) {
        const first: number =
          bounds.filter((bound: number): boolean => bound <= t).at(-1) ?? -Infinity;
        assert.deepEqual(
          owners.at(t),
          selectOwners(added, first),
          `owners at ${t} s after ${next.person}`,
        );
      }
    }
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

  test("keeps the last-started grip per particle and restores an earlier active grip after release", () => {
    const first: IHumanSoftGripAnchor = {
      particle: 2,
      person: "first",
      side: "left",
      start: 0,
      end: 4,
      place: () => assert.fail("Selecting ownership does not sample the socket"),
    };
    const second: IHumanSoftGripAnchor = { ...first, person: "second", start: 1, end: 2 };
    const sameStart: IHumanSoftGripAnchor = { ...second, person: "last declared", end: 3 };
    const independent: IHumanSoftGripAnchor = {
      ...first,
      particle: 6,
      person: "independent",
      start: 1.5,
    };
    const grips: readonly IHumanSoftGripAnchor[] = [second, independent, first, sameStart];
    const owners = prepareHumanSoftGripOwners(grips);
    for (const grip of grips) owners.add(grip);
    for (const [t, expected] of [
      [2, [independent, sameStart]],
      [3, [independent, first]],
      [1, [sameStart]],
      [0, [first]],
      [4, []],
    ] as const)
      assert.deepEqual(owners.at(t), expected, `owners at ${t} s`);
  });
});
