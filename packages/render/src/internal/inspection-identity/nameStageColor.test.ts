import assert from "node:assert/strict";
import { test } from "vitest";

import { nameStageColor } from "./nameStageColor";

test("gives forty stages forty colours, each named by its hue and code", (): void => {
  const stages: ReturnType<typeof nameStageColor>[] = Array.from(
    { length: 40 },
    (_: unknown, index: number): ReturnType<typeof nameStageColor> => nameStageColor(index),
  );
  assert.equal(new Set(stages.map(({ color }): number => color)).size, 40);
  assert.equal(new Set(stages.map(({ name }): string => name)).size, 40);
  for (const { name, color } of stages)
    assert.ok(name.endsWith(` ${color.toString(16).padStart(6, "0")}`));
  assert.deepEqual(nameStageColor(0), { name: "red ff0000", color: 0xff0000 });
});
