import { assert, test } from "../../../../../test/src/support/unit";

import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";
import { prepareHumanSoftGripOwners } from "./prepareHumanSoftGripOwners";

test("updates the same epoch after a discovered close without changing past read records", () => {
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
  assert.deepEqual(owners.at(Number.NaN), [independent, discovered]);
  assert.deepEqual(owners.at(0.75), []);
});
