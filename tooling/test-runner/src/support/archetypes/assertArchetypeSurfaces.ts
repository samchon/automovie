import { assert } from "../unit";

import type { AutoMovieArchetype } from "../../../../../packages/archetypes/src/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFriction } from "../../../../../packages/archetypes/src/core/AutoMovieArchetypeFriction";

/**
 * Assert each named part's declared surface material and the body's resting
 * friction pair against concrete.
 *
 * @param model The built archetype.
 * @param surfaces Each part's expected material, or null for none declared.
 * @param friction The expected static and kinetic coefficients; undefined
 *   where no source measured that coefficient.
 */
export function assertArchetypeSurfaces(
  model: AutoMovieArchetype<string, string>,
  surfaces: Readonly<Record<string, AutoMovieArchetypeFriction.Material | null>>,
  friction: readonly [number | undefined, number | undefined],
): void {
  for (const [part, material] of Object.entries(surfaces))
    assert.equal(model.surface(part), material, `${model.id} part ${part}`);
  for (const [actual, expected, name] of [
    [model.body.friction, friction[0], "static"],
    [model.body.kineticFriction, friction[1], "kinetic"],
  ] as const)
    if (expected === undefined) assert.equal(actual, undefined, `${model.id} ${name} friction`);
    else assert.ok(Math.abs(actual! - expected) <= 1e-12, `${model.id} ${name} friction ${actual}, not ${expected}`);
}
