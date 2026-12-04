import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentModule,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieArchetypeEnvironment as Environment } from "../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { vclose } from "../internal/vclose";

/**
 * Resolves tagged and saved environment placements in the same frame.
 *
 * Scenarios:
 *
 * 1. An absolute root and an anchor-relative offset give the same positions as
 *    their saved untagged forms.
 */
export function test_environment_reference_modes(): void {
  const use: IAutoMovieEnvironmentModule =
    (): ReturnType<IAutoMovieEnvironmentModule> => ({});
  const actual: IAutoMovieEnvironment = Environment.create({
    id: "tagged",
    items: {
      first: { use, at: { type: "absolute", x: 2, y: 3, z: 4 } },
      second: {
        use,
        at: { type: "anchor", anchor: "first", offset: { x: 1, y: -1, z: 2 } },
      },
    },
  });
  const saved: IAutoMovieEnvironment = Environment.create({
    id: "saved",
    items: {
      first: { use, at: { x: 2, y: 3, z: 4 } },
      second: { use, at: { anchor: "first", offset: { x: 1, y: -1, z: 2 } } },
    },
  });
  TestValidator.predicate(
    "anchor offset is expressed in the anchored frame",
    vclose(actual.anchors.second!.translation, { x: 3, y: 2, z: 6 }, 0) &&
      vclose(saved.anchors.second!.translation, { x: 3, y: 2, z: 6 }, 0),
  );
}
