import {
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeMaterial as material,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

/**
 * Contact coefficients are admitted from explicit values or a measured pair.
 *
 * Scenarios:
 *
 * 1. A declared material survives admission. An absent material refuses.
 * 2. Restitution stays unknown without an explicit value. Both interval limits and
 *    an interior value are valid. A value outside either end refuses.
 * 3. Friction resolves a measured pair in either operand order and refuses a pair
 *    with no measurement.
 * 4. A drinkware fill above one refuses on its axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names material and friction admission, unknown and authored restitution, and the fill range.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public coefficient selectors and makes a real drinkware request with an overfull fill.
 * @evidence contracts/development/testing.md#independent-expectations Zero and one bound a ratio, so 1.5 lies outside it. A measured friction pair identifies the same row in each operand order.
 */
export function test_archetypes_internal_material_admission(): void {
  TestValidator.equals(
    "declared material",
    material.admit("rubber", "test"),
    "rubber",
  );
  TestValidator.error("a missing material", (): unknown =>
    material.admit(undefined, "test"),
  );
  TestValidator.equals(
    "material does not supply restitution by itself",
    material.restitution("rubber", undefined, "test"),
    null,
  );
  for (const value of [0, 1 / 2, 1])
    TestValidator.equals(
      "authored coefficient",
      material.restitution("rubber", value, "test"),
      value,
    );
  TestValidator.error("negative coefficient", (): unknown =>
    material.restitution("rubber", -1 / 2, "test"),
  );
  TestValidator.error("coefficient beyond one", (): unknown =>
    material.restitution("rubber", 3 / 2, "test"),
  );
  const invalidRatios: readonly [string, () => unknown][] = [
    [
      "fill",
      () => AutoMovieArchetypeDrinkware.create({ kind: "cup", fill: 1.5 }),
    ],
  ];
  const failures: string[] = [];
  for (const [axis, call] of invalidRatios) {
    try {
      call();
      failures.push(`${axis} accepted a ratio above one`);
    } catch (error) {
      if (!(error instanceof AutoMovieArchetypeRefusal) || error.axis !== axis)
        failures.push(`${axis} did not give a structured parameter refusal`);
    }
  }
  TestValidator.equals("invalid ratio admissions", failures, []);

  const original: material.IFriction = material.friction(
    "concrete",
    "rubber",
    "test",
  );
  const reversed: material.IFriction = material.friction(
    "rubber",
    "concrete",
    "test",
  );
  TestValidator.predicate(
    "operand order names the same measured row",
    original === reversed,
  );
  TestValidator.error("unmeasured friction pair", (): unknown =>
    material.friction("paper", "stone", "test"),
  );
}
