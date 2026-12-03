import {
  AutoMovieArchetypeCart,
  type AutoMovieArchetypeRide,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

import { ArchetypeTowing } from "../../../../../packages/archetypes/src/core/internal/ArchetypeTowing";
import { nclose } from "../../internal/nclose";

/**
 * Admits wheel support according to the manufactured axle geometry.
 *
 * Scenarios:
 *
 * 1. A two-wheel gig can follow a distinct ground datum while a four-wheel
 *    carriage retains its declared front steering pivot on level ground.
 * 2. Authored ground on a fixed carriage is refused at runtime, and the options
 *    type rejects a terrain-driven gig without its ground reader.
 */
export function test_archetypes_core_towing_options(): void {
  type Id = AutoMovieArchetypeCart.Affordance;
  type Dimension = AutoMovieArchetypeCart.Dimension;
  type Options = AutoMovieArchetypeRide.ITowedOptions<Id, Dimension>;

  const gig: ReturnType<typeof AutoMovieArchetypeCart.create> =
    AutoMovieArchetypeCart.create({ kind: "cart", model: "dennettGig" });
  const carriage: ReturnType<typeof AutoMovieArchetypeCart.create> =
    AutoMovieArchetypeCart.create({ kind: "carriage" });
  const single: ArchetypeTowing.Support<Id> =
    AutoMovieArchetypeCart.towing(gig);
  const fixed: ArchetypeTowing.Support<Id> =
    AutoMovieArchetypeCart.towing(carriage);
  if (single.kind !== "singleAxle" || fixed.kind !== "fixedGround")
    throw new Error("Expected a single-axle gig and a fixed carriage");
  const ground: ArchetypeTowing.Ground = (
    x: number,
    z: number,
  ): ArchetypeTowing.IPlane => ({
    point: { x, y: 0, z },
    normal: { x: 0, y: 1, z: 0 },
  });

  const neutral: ArchetypeTowing.IPrepared<Id> = ArchetypeTowing.prepare(
    gig,
    "coupling",
    { type: "singleAxle", support: single },
  );
  const terrain: ArchetypeTowing.IPrepared<Id> = ArchetypeTowing.prepare(
    gig,
    "coupling",
    { type: "terrain", support: single, ground },
  );
  const level: ArchetypeTowing.IPrepared<Id> = ArchetypeTowing.prepare(
    carriage,
    "coupling",
    { type: "fixedGround", support: fixed },
  );
  const hitch: { x: number; y: number; z: number } =
    gig.affordance("coupling").frame.translation;
  TestValidator.predicate(
    "authored ground is independent of the trajectory datum",
    nclose(terrain.ground(hitch, 0, 2), 0, 1e-12) &&
      nclose(neutral.ground(hitch, 0, 2), 2, 0),
  );
  TestValidator.equals(
    "four-wheel carriage retains its steering",
    level.front?.turn,
    "frontAxle",
  );

  TestValidator.error("fixed ground refuses authored terrain", (): unknown => {
    // @ts-expect-error Terrain support uses one freely pitching axle.
    const options: Options = { type: "terrain", support: fixed, ground };
    return ArchetypeTowing.prepare(carriage, "coupling", options);
  });
  // The terrain variant reads the ground instead of the trajectory datum, so its type requires the reader.
  const groundless: { type: "terrain"; support: typeof single } extends Options
    ? true
    : false = false;
  TestValidator.equals("terrain requires its ground reader", groundless, false);
}
