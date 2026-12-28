import { AutoMovieCompiler } from "@automovie/compiler";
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
    for (const declaration of declarations) {
      assert.equal(typeof declaration.id, "string", `${id} declaration id`);
      if (declaration.type === "part-model")
        assert.ok("part" in declaration.root, `${id} part-model root must be a use`);
    }
  }
});

test("part-model showcase props compile and expose the sites their motions bind", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [recipeId, propId, requiredSite] of [
      ["jump", "bar", null],
      ["scarf-turn", "scarf", "wear"],
    ] as const) {
      const recipe = RECIPES[recipeId]();
      const prop = recipe.props?.find(({ model }) => model.id === propId);
      assert.ok(prop, `${recipeId} declares prop ${propId}`);
      assert.equal(prop.model.type, "part-model");
      const compiled = compiler.model.compile(prop.model);
      assert.equal(compiled.success, true, `${recipeId}:${propId} compiles`);
      if (requiredSite !== null) {
        const sites = compiled.value.model.affordances.map((site) => site.id);
        assert.ok(sites.includes(requiredSite), `${recipeId}:${propId} exposes ${requiredSite}`);
      }
    }
  } finally {
    compiler.close();
  }
});
