import assert from "node:assert/strict";
import { test } from "vitest";

import type { IControl } from "./IControl";
import { mpfbDocument } from "./mpfbDocument";
import { mpfbControls } from "./mpfbControls";

test("MHM exports exactly the editable macro controls in model order", () => {
  const rows: IControl[] | null = mpfbControls([0, 0.25, 0.5, 0.75, 1, 0.625], [0, 0, 0, 0, 0.125, 0]);
  assert.ok(rows);
  const updated: IControl[] = rows.map((row: IControl, index: number): IControl =>
    index === 4 ? { ...row, value: 0.375 } : row);
  assert.equal(mpfbDocument(updated), [
    "version v1.2.0", "name AutoMovie",
    "modifier macrodetails/Gender 0",
    "modifier macrodetails/Age 0.25",
    "modifier macrodetails-universal/Muscle 0.5",
    "modifier macrodetails-universal/Weight 0.75",
    "modifier macrodetails-proportions/BodyProportions 0.375",
    "modifier macrodetails-height/Height 0.625",
    "",
  ].join("\n"));
  assert.ok(Math.abs(updated[4]!.initial - 1) < 1e-12);
  assert.ok(Math.abs(updated[4]!.error - 0.125) < 1e-12);
});

test("incomplete, invalid or unbounded settings cannot become slider rows", () => {
  const six: number[] = [0, 0, 0, 0, 0, 0];
  assert.equal(mpfbControls([], six), null);
  assert.equal(mpfbControls(six, six.slice(1)), null);
  for (const value of [-0.1, 1.1])
    assert.equal(mpfbControls([value, ...six.slice(1)], six), null);
  for (const error of [-1])
    assert.equal(mpfbControls(six, [error, ...six.slice(1)]), null);
});

test("another document names its own sliders and character", () => {
  const rows: IControl[] | null = mpfbControls([0.5], [0.25], ["torso/Girth"]);
  assert.ok(rows);
  assert.equal(mpfbDocument(rows, "Second\nbody"), "version v1.2.0\nname Second body\nmodifier torso/Girth 0.5\n");
});
