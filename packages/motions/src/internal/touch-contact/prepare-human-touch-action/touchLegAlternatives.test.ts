import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { touchLegAlternatives } from "./touchLegAlternatives";

test("an approach and a retreat can shorten independently on the same clock", (): void => {
  const paths: ReturnType<typeof touchLegAlternatives> = touchLegAlternatives(0.1, 0.04, true, true);
  assert.equal(paths.length, 3);
  for (const [index, path] of paths.entries()) {
    assert.ok(nclose(path.approach, index === 1 ? 0.1 : 0.04, 0));
    assert.ok(nclose(path.retreat, index === 0 ? 0.1 : 0.04, 0));
  }
});

test("an absent leg or equal lift never repeats a path", (): void => {
  for (const lift of [0, 0.1, 0.12])
    assert.equal(touchLegAlternatives(0.1, lift, true, true).length, 0);
  assert.equal(touchLegAlternatives(0.1, 0.04, false, false).length, 0);
  for (const approach of [true, false]) {
    const paths: ReturnType<typeof touchLegAlternatives> =
      touchLegAlternatives(0.1, 0.04, approach, !approach);
    assert.equal(paths.length, 1);
    assert.ok(nclose(paths[0]!.approach, approach ? 0.04 : 0.1, 0));
    assert.ok(nclose(paths[0]!.retreat, approach ? 0.1 : 0.04, 0));
  }
});
