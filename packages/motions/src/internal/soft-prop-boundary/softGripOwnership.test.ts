import { assert, test } from "../../../../../test/src/support/unit";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import { placeHumanSoftBoundaryAnchor } from "./placeHumanSoftBoundaryAnchor";
import { selectHumanSoftGripOwners } from "./selectHumanSoftGripOwners";

test("keeps the last-started grip per particle and restores an earlier active grip after release", () => {
  const first: IHumanSoftGripAnchor = {
    particle: 2,
    person: "first",
    side: "left",
    start: 0,
    end: 4,
    place: () => assert.fail("ownership selection does not sample a hand socket"),
  };
  const second: IHumanSoftGripAnchor = {
    ...first,
    person: "second",
    start: 1,
    end: 2,
  };
  const sameStart: IHumanSoftGripAnchor = {
    ...second,
    person: "last declared",
    end: 3,
  };
  const independent: IHumanSoftGripAnchor = {
    ...first,
    particle: 6,
    person: "independent",
    start: 1.5,
  };
  const grips: readonly IHumanSoftGripAnchor[] = [
    second,
    independent,
    first,
    sameStart,
  ];

  assert.deepEqual(selectHumanSoftGripOwners(grips, 2), [independent, sameStart]);
  assert.deepEqual(selectHumanSoftGripOwners(grips, 3), [independent, first]);
  assert.deepEqual(selectHumanSoftGripOwners(grips, 1), [sameStart]);
  assert.deepEqual(selectHumanSoftGripOwners(grips, 0), [first]);
  assert.deepEqual(selectHumanSoftGripOwners(grips, 4), []);
});

test("rotates a local anchor before translating it into world space", () => {
  assert.deepEqual(
    placeHumanSoftBoundaryAnchor(
      {
        position: { x: 10, y: 20, z: 30 },
        rotation: { x: 0, y: 1, z: 0, w: 0 },
      },
      { x: 1, y: 2, z: 3 },
    ),
    { x: 9, y: 22, z: 27 },
  );
});
