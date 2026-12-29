import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerson } from "./IPerson";
import { nearestPerson } from "./nearestPerson";
import { personEntry, reachExample } from "./readCast";
import { bakedFile } from "../stage/bakedFile";

const PEOPLE: readonly IPerson[] = [
  { id: "a", name: "A", sex: "female", age: 30, height: 170, weight: 60 },
  { id: "b", name: "B", sex: "female", age: 30, height: 170, weight: 110 },
  { id: "c", name: "C", sex: "male", age: 48, height: 175, weight: 80 },
];

test("Keep cast identity coherent and exclude withdrawn viewer payloads", () => {
  const performer = {
    id: "b", name: "B", massKg: 60.2,
    parameters: { body: { ageYears: 30, anatomy: { sex: "female" as const, stature: 1704 } } },
    notes: "private",
  };
  const reach = reachExample(performer);
  const entry = personEntry(performer);
  assert.deepEqual(reach, { id: "b", name: "B", stature: 1704 });
  assert.deepEqual(JSON.parse(JSON.stringify(entry)), {
    ...PEOPLE[0], id: reach.id, name: reach.name, height: Math.round(reach.stature / 10),
  });
  const offered = [PEOPLE[0]!, entry];
  assert.equal(bakedFile.path("people", nearestPerson(entry, offered).id), "/baked/people/b.bin");
  assert.equal(nearestPerson({ ...entry }, offered), offered[0]);
});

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
