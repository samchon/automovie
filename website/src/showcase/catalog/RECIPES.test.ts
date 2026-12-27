import assert from "node:assert/strict";
import { test } from "vitest";

import { declare } from "../runtime/declare";
import { MOTIONS } from "./MOTIONS";
import { RECIPES } from "./RECIPES";

test("every card has one scene of its own and every scene has its card", (): void => {
  const ids = MOTIONS.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(RECIPES).sort(), [...ids].sort());
  assert.equal(new Set(Object.values(RECIPES)).size, ids.length);
});

test("the bodies of each scene have different names and its people and models are declared", (): void => {
  for (const { id } of MOTIONS) {
    const { declarations, staging } = declare(id, RECIPES[id]());
    const bodies = staging.bodies.map((body) => body.id);
    assert.equal(new Set(bodies).size, bodies.length, id);
    assert.deepEqual(["floor", ...declarations.map((declaration) => declaration.id)], bodies, id);
  }
});
