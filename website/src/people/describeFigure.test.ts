import assert from "node:assert/strict";
import { test } from "vitest";

import { describeFigure } from "./describeFigure";

test("weight changes the estimated body and height keeps the requested units across edits", () => {
  const input = { sex: "male", age: 30, height: 175, weight: 76 } as const;
  const first = describeFigure(input);
  const heavier = describeFigure({ ...input, weight: 95 });
  const taller = describeFigure({ ...input, height: 176 });
  assert.equal(first.parameters.body.anatomy.stature, 1750);
  assert.equal(taller.parameters.body.anatomy.stature, 1760);
  assert.equal(heavier.massKg, 95);
  assert.ok(heavier.parameters.body.anatomy.waistCircumference! > first.parameters.body.anatomy.waistCircumference!);
  assert.deepEqual(first.parameters.appearance, heavier.parameters.appearance);
  assert.deepEqual(describeFigure(input), first);
  const adult = describeFigure({ ...input, sex: "female", age: 18 });
  assert.equal(adult.parameters.body.ageYears, 18);
  assert.equal(adult.parameters.body.anatomy.sex, "female");
  assert.throws(() => describeFigure({ ...input, age: 17 }), /adult/u);
});
