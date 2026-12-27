import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerson } from "./IPerson";
import { nearestPerson } from "./nearestPerson";

const PEOPLE: readonly IPerson[] = [
  { id: "a", name: "A", sex: "female", age: 30, height: 170, weight: 60 },
  { id: "b", name: "B", sex: "female", age: 30, height: 170, weight: 110 },
  { id: "c", name: "C", sex: "male", age: 48, height: 175, weight: 80 },
];

test("a finished person is the nearest to their own figure", (): void => {
  for (const person of PEOPLE) assert.equal(nearestPerson(person, PEOPLE), person);
});

test("the nearest person has the asked sex, however far the rest lies", (): void => {
  assert.equal(nearestPerson({ sex: "male", age: 30, height: 170, weight: 60 }, PEOPLE).id, "c");
});

test("a difference counts as a share of what its input spans", (): void => {
  // 22 years are 22/72 of the ages and 25 kg are 25/110 of the weights, so the weight is nearer.
  const people: readonly IPerson[] = [
    { id: "older", name: "Older", sex: "male", age: 52, height: 175, weight: 80 },
    { id: "heavier", name: "Heavier", sex: "male", age: 30, height: 175, weight: 105 },
  ];
  assert.equal(nearestPerson({ sex: "male", age: 30, height: 175, weight: 80 }, people).id, "heavier");
});
