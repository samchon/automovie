import assert from "node:assert/strict";
import type * as THREE from "three";
import { test } from "vitest";

import { colorMaskAddresses } from "./colorMaskAddresses";

test("keeps the colour of an address whatever stands beside it, and tells all apart", (): void => {
  const alone: number = colorMaskAddresses(["chair"]).get("chair")!.getHex();
  const many: string[] = Array.from({ length: 300 }, (_: unknown, i: number): string => `prop ${i}`);
  const crowd: Map<string, THREE.Color> = colorMaskAddresses([...many, "chair"].reverse());
  assert.equal(crowd.get("chair")!.getHex(), alone);
  const more: Map<string, THREE.Color> = colorMaskAddresses([...many, "chair", "table"]);
  assert.ok(many.filter((id: string): boolean => crowd.get(id)!.getHex() !== more.get(id)!.getHex()).length <= 1);
  assert.equal(new Set([...more.values()].map((color: THREE.Color): number => color.getHex())).size, 302);
});
