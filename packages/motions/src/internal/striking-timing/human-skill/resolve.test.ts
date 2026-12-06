import type { IAutoMovieProficiency } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AXES } from "./AXES";
import { resolve } from "./resolve";

test("fills each absent axis from the named level and keeps explicit ends", () => {
  // A trained performer sits at two thirds; zero, a quarter and one are
  // explicit overrides and must survive unchanged.
  const trained = resolve(
    { type: "level", level: "trained", axes: { timing: 0, path: 0.25, power: 1 } },
    "take",
  );
  assert.equal(trained.p, 2 / 3);
  assert.equal(trained.seed, "take");
  for (const axis of AXES)
    assert.equal(
      trained.axes[axis],
      axis === "timing" ? 0 : axis === "path" ? 0.25 : axis === "power" ? 1 : 2 / 3,
      axis,
    );
});

test("keeps a continuous level and its overrides", () => {
  const skill = resolve(
    { type: "continuous", p: 0.25, axes: { timing: 0, power: 1 } },
    "take",
  );
  assert.equal(skill.p, 0.25);
  for (const axis of AXES)
    assert.equal(
      skill.axes[axis],
      axis === "timing" ? 0 : axis === "power" ? 1 : 0.25,
      axis,
    );
  assert.equal(resolve({ type: "continuous", p: 1 }, "take").axes.reaction, 1);
});

test("refuses an overall level or an axis outside the unit interval", () => {
  for (const p of [-0.25, 1.25])
    assert.throws(() => resolve({ type: "continuous", p }, "take"));
  const axes: readonly [IAutoMovieProficiency.Axis, number][] = [
    ["timing", 1.25],
    ["path", -0.25],
  ];
  for (const [axis, value] of axes)
    assert.throws(
      () => resolve({ type: "continuous", p: 0.5, axes: { [axis]: value } }, "take"),
      (error: unknown): boolean => error instanceof Error && error.message.includes(axis),
    );
});
