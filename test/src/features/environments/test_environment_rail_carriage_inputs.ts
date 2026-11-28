import { AutoMovieArchetypeRailCarriage as Carriage } from "@automovie/archetypes";
import type { IAutoMovieAffordance } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../internal/nclose";

/**
 * Separates carriage dimensions from the numeric seed.
 *
 * Scenarios:
 *
 * 1. Seedless height is 0.45 m, and an authored 0.44 m is measured from the aisle
 *    to the displayed seat.
 * 2. A seed repeats the same admitted height and preserves the named carriage,
 *    door and boarding contacts.
 * 3. A competing options object cannot occupy the numeric seed argument.
 */
export function test_environment_rail_carriage_inputs(): void {
  const defaults: ReturnType<typeof Carriage.create> = Carriage.create();
  const fixed: ReturnType<typeof Carriage.create> = Carriage.create({
    id: "shuttle",
    seatHeight: 0.44,
  });
  TestValidator.equals("authored scene id", fixed.id, "shuttle");
  TestValidator.predicate(
    "literal cabin-relative seat heights",
    nclose(defaults.dimensions.seatHeight!, 0.45, 1e-12) &&
      nclose(
        fixed.affordance("seat").frame.translation.y -
          fixed.affordance("aisle").frame.translation.y,
        0.44,
        1e-12,
      ),
  );

  const seeded: ReturnType<typeof Carriage.create> = Carriage.create({}, 31);
  const repeated: ReturnType<typeof Carriage.create> = Carriage.create({}, 31);
  const height: number = seeded.dimensions.seatHeight!;
  TestValidator.predicate(
    "seeded height is repeatable within its band",
    Number.isFinite(height) &&
      height >= 17 * 0.0254 &&
      height <= 19 * 0.0254 &&
      nclose(height, repeated.dimensions.seatHeight!, 0),
  );
  TestValidator.equals(
    "seed does not change the contact vocabulary",
    seeded.affordances.map(
      (contact: IAutoMovieAffordance): string => contact.id,
    ),
    defaults.affordances.map(
      (contact: IAutoMovieAffordance): string => contact.id,
    ),
  );
  // The old signature admitted a seat-height bag here, so this fails to compile on it.
  const optionsAsSeed: Pick<Carriage.IParams, "seatHeight"> extends Parameters<
    typeof Carriage.create
  >[1]
    ? true
    : false = false;
  TestValidator.equals(
    "a second options object cannot occupy the seed",
    optionsAsSeed,
    false,
  );
}
