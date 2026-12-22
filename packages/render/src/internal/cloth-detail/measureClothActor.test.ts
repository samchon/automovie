import assert from "node:assert/strict";
import { test } from "vitest";

import { measureClothActor } from "./measureClothActor";

test("bounds every garment and grows the bound by the drift", (): void => {
  const coat: number[] = [0, 0, 4, 3, 10, 0];
  const hat: number[] = [1, 24, 1, 2, 10, 2];
  assert.deepEqual(measureClothActor({ actor: "hero", priority: true }, [coat, [], hat], 0.5), {
    actor: "hero",
    priority: true,
    sphere: { center: { x: 1.5, y: 12, z: 2 }, radius: Math.hypot(1.5, 12, 2) + 0.5 },
    cylinder: { radius: 3, halfHeight: 12.5 },
  });
  assert.equal(measureClothActor({ actor: "hero" }, [[]], 0), null);
});
