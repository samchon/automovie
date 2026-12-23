import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import type { IClearanceSolid } from "./IClearanceSolid";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { encloseCylinder } from "./encloseCylinder";

/**
 * Take the solids of one link in the form in which distances are read.
 *
 * @param bodies The prepared links. Each solid has a distance by {@link clearanceFault}.
 * @param spread Metres by which a prism may stand out of its cylinder. Absent, the
 *   prepared one is taken.
 */
export function gatherClearanceSolids(
  { links, cores, trees }: AutoMoviePhysicsClearancePreparing.IPrepared,
  link: number,
  spread?: number,
): IClearanceSolid[] {
  return links[link]!.solids.map((solid, number): IClearanceSolid => {
    if (solid.kind === "terrain") {
      const { rule } = solid.ground;
      return {
        type: "ground",
        solid,
        height: rule.kind === "constant" ? rule.value : rule.kind === "plane" ? rule.originHeight : Number.NaN,
        slopeX: rule.kind === "plane" ? rule.slopeX : 0,
        slopeZ: rule.kind === "plane" ? rule.slopeZ : 0,
      };
    }
    if (solid.kind === "mesh") {
      const tree: Float64Array = trees[link]![number]!;
      const vertices: Float64Array = tree.subarray(SURFACE_TREE_HEADER + 8 * tree[0]!);
      return {
        type: "surface",
        solid,
        tree,
        corners: { count: vertices.length / 3, vertices, radius: 0, centre: tree.subarray(1, 4), reach: tree[4]! },
      };
    }
    if (solid.kind !== "cylinder") return { type: "convex", solid, corners: cores[link]![number]!, spread: 0 };
    let sides: number = CYLINDER_SIDES;
    // The least even number of sides that stand out by no more.
    if (spread !== undefined) for (sides = 4; out(sides) > spread; sides += 2);
    return {
      type: "convex",
      solid,
      corners: sides === CYLINDER_SIDES ? cores[link]![number]! : encloseCylinder(solid, sides),
      spread: out(sides),
    };

    function out(count: number): number {
      return solid.kind === "cylinder" ? solid.radius * (1 / AutoMovieGeometryMath.cos(Math.PI / count) - 1) : 0;
    }
  });
}
