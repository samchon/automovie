import { AutoMovieArchetypeMoldedCrate } from "@automovie/archetypes";
import { AutoMovieEngineFraming } from "@automovie/engine";
import type {
  IAutoMovieEnvironment,
  IAutoMovieFurnishingLayout,
  IAutoMovieFurnishingPiece,
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieStageSetPiece,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieArchetypeRefusal } from "../../../../packages/archetypes/src/core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeEnvironment } from "../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing";
import { nclose } from "../internal/predicates";

/**
 * Pin that an infeasible furnishing refuses with the value that works: the
 * nearest clear origin, the origin range inside the room, the count that fits
 * or the furnished roles.
 *
 * Scenarios:
 *
 * 1. A crate override centred inside a `keepClear` door swing is refused at
 *    `overrides.crate` with the requested origin as its value. Its fix names
 *    the nearest clear origin, which equals the least of the four single-axis
 *    exits from the swing grown by the crate's rest box, and furnishing again
 *    there succeeds.
 * 2. The same crate in a room whose whole floor is kept clear is refused with a
 *    fix saying no clear origin exists.
 * 3. A crate override beyond the room's +X wall is refused at `overrides.crate.x`
 *    with the origin X range that keeps its box inside.
 * 4. A cafe asked for one table over its capacity is refused at `tables` with the
 *    count that fits as `feasible.maximum`, and that count furnishes.
 * 5. An override of a role the room does not furnish lists the furnished roles in
 *    code-unit order.
 * 6. A `keepClear` area outside the room is refused at `keepClear.<id>` with a fix
 *    stating the useful room's bounds.
 * 7. Every refusal is an `AutoMovieArchetypeRefusal`.
 */
export function test_environment_furnishing_refusals(): void {
  const crate: IAutoMovieModel = AutoMovieArchetypeMoldedCrate.create({}, 1021);
  const rest: IAutoMoviePropBox =
    AutoMovieEngineFraming.computeModelRestExtent(crate)!;
  const swing: IAutoMovieFurnishingLayout["keepClear"] = {
    swing: { x: -0.5, z: -0.5, width: 1, depth: 1 },
  };
  function room(
    layout: Omit<IAutoMovieFurnishingLayout, "room"> & {
      room?: IAutoMovieFurnishingLayout["room"];
    },
    pieces: Record<string, IAutoMovieFurnishingPiece> = {
      crate: { model: crate, place: { kind: "at", at: { x: 2, z: 2 } } },
    },
  ): () => IAutoMovieEnvironment {
    return (): IAutoMovieEnvironment =>
      AutoMovieArchetypeEnvironment.create({
        id: "home",
        items: {
          room: {
            use: AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
              room: { width: 6, depth: 6 },
              ...layout,
              pieces,
            }),
          },
        },
      });
  }

  // Scenario 1: the crate's origin may not lie in the swing grown by its box,
  // so with the room far away the nearest clear origin is the nearest of the
  // four exits, each moving one coordinate onto a grown edge.
  const request: { x: number; z: number } = { x: 0.1, z: 0.2 };
  const exits: Array<{ x: number; z: number }> = [
    { x: -0.5 - rest.max.x, z: request.z },
    { x: 0.5 - rest.min.x, z: request.z },
    { x: request.x, z: -0.5 - rest.max.z },
    { x: request.x, z: 0.5 - rest.min.z },
  ];
  const expected: { x: number; z: number } = exits.reduce(
    (
      best: { x: number; z: number },
      exit: { x: number; z: number },
    ): { x: number; z: number } =>
      Math.hypot(exit.x - request.x, exit.z - request.z) <
      Math.hypot(best.x - request.x, best.z - request.z)
        ? exit
        : best,
  );
  const blocked: AutoMovieArchetypeRefusal = refusal(
    room({ keepClear: swing, overrides: { crate: { at: request } } }),
  );
  const named: RegExpMatchArray | null = blocked.fix.match(
    /x (-?[\d.e+-]+), z (-?[\d.e+-]+)/,
  );
  const clear: { x: number; z: number } = {
    x: Number(named?.[1]),
    z: Number(named?.[2]),
  };
  const moved: IAutoMovieEnvironment = room({
    keepClear: swing,
    overrides: { crate: { at: clear } },
  })();
  const placed: IAutoMovieStageSetPiece = moved.stage.set.find(
    (piece: IAutoMovieStageSetPiece): boolean =>
      piece.node === "home/room/crate",
  )!;
  TestValidator.predicate(
    "an override in the swing names the nearest clear origin, which furnishes",
    blocked.kind === "site" &&
      blocked.archetype === "home/room" &&
      blocked.axis === "overrides.crate" &&
      JSON.stringify(blocked.value) === JSON.stringify(request) &&
      blocked.reason.includes("keepClear.swing") &&
      named !== null &&
      nclose(clear.x, expected.x, 1e-12) &&
      nclose(clear.z, expected.z, 1e-12) &&
      nclose(placed.position.x, clear.x, 1e-9) &&
      nclose(placed.position.z, clear.z, 1e-9),
  );

  // Scenario 2: nothing of the floor is left for the crate.
  const full: AutoMovieArchetypeRefusal = refusal(
    room({
      room: { width: 1.5, depth: 1.5 },
      keepClear: { floor: { x: -0.75, z: -0.75, width: 1.5, depth: 1.5 } },
      overrides: { crate: { at: { x: 0, z: 0 } } },
    }),
  );
  TestValidator.predicate(
    "an override with no clear origin in the room says so",
    full.axis === "overrides.crate" &&
      full.fix.includes("no clear origin exists in the room"),
  );

  // Scenario 3: the origin X range keeps the box between the side walls.
  const outside: AutoMovieArchetypeRefusal = refusal(
    room({ overrides: { crate: { at: { x: 5, z: 0 } } } }),
  );
  TestValidator.predicate(
    "an override beyond the wall gives the origin range inside the room",
    outside.kind === "site" &&
      outside.axis === "overrides.crate.x" &&
      outside.feasible?.kind === "range" &&
      nclose(outside.feasible.minimum!, -3 - rest.min.x, 1e-12) &&
      nclose(outside.feasible.maximum!, 3 - rest.max.x, 1e-12),
  );

  // Scenario 4: the count that fits, read from one over it.
  function cafe(tables: number): () => IAutoMovieEnvironment {
    return (): IAutoMovieEnvironment =>
      AutoMovieArchetypeEnvironment.create({
        id: "bistro",
        items: {
          cafe: {
            use: AutoMovieArchetypeEnvironmentFurnishing.cafeKit({
              room: { width: 8, depth: 7 },
              tables,
            }),
          },
        },
      });
  }
  const crowded: AutoMovieArchetypeRefusal = refusal(cafe(50));
  const fits: number =
    crowded.feasible?.kind === "range" ? crowded.feasible.maximum! : 0;
  const over: AutoMovieArchetypeRefusal = refusal(cafe(fits + 1));
  TestValidator.predicate(
    "one table over capacity gives the count that fits, and that count furnishes",
    fits >= 1 &&
      over.kind === "parameter" &&
      over.archetype === "bistro/cafe" &&
      over.axis === "tables" &&
      over.value === fits + 1 &&
      over.feasible?.kind === "range" &&
      over.feasible.minimum === 1 &&
      over.feasible.maximum === fits &&
      cafe(fits)().stage.set.some(
        (piece: IAutoMovieStageSetPiece): boolean =>
          piece.node === `bistro/cafe/table-${fits}`,
      ),
  );

  // Scenario 5: the furnished roles, sorted by code unit.
  const unknown: AutoMovieArchetypeRefusal = refusal(
    room(
      { overrides: { sofa: { at: { x: 0, z: 0 } } } },
      {
        zeta: { model: crate, place: { kind: "at", at: { x: 2, z: 2 } } },
        Alpha: { model: crate, place: { kind: "at", at: { x: -2, z: -2 } } },
      },
    ),
  );
  TestValidator.predicate(
    "an unknown role lists the furnished roles",
    unknown.axis === "overrides.sofa" &&
      unknown.feasible?.kind === "alternatives" &&
      JSON.stringify(unknown.feasible.values) ===
        JSON.stringify(["Alpha", "zeta"]),
  );

  // Scenario 6: the useful room's bounds are -3 to 3 on both axes.
  const area: AutoMovieArchetypeRefusal = refusal(
    room({ keepClear: { bad: { x: 2.5, z: 0, width: 1, depth: 1 } } }),
  );
  TestValidator.predicate(
    "a keepClear area outside the room gives the room's bounds",
    area.axis === "keepClear.bad" &&
      area.fix.includes("x from -3 to 3") &&
      area.fix.includes("z from -3 to 3"),
  );
}

/*
 * The structured refusal a build throws, failing when it throws anything else
 * or nothing.
 */
function refusal(build: () => unknown): AutoMovieArchetypeRefusal {
  try {
    build();
  } catch (error: unknown) {
    if (error instanceof AutoMovieArchetypeRefusal) return error;
    throw error;
  }
  throw new Error("the build was expected to refuse");
}
