import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import type { IClearanceSolid } from "./IClearanceSolid";
import { encloseCylinder } from "./encloseCylinder";
import { packSurface } from "./packSurface";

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
    if (solid.kind === "terrain" && solid.ground.depth === undefined) {
      const { rule } = solid.ground;
      if (rule.kind === "constant")
        return { type: "ground", solid, height: rule.value, slopeX: 0, slopeZ: 0 };
      if (rule.kind === "plane")
        return { type: "ground", solid, height: rule.originHeight, slopeX: rule.slopeX, slopeZ: rule.slopeZ };
    }
    if (solid.kind === "terrain" || solid.kind === "mesh")
      return packSurface(solid, trees[link]![number]!);
    if (solid.kind !== "cylinder")
      return { type: "convex", solid, corners: cores[link]![number]!, spread: 0 };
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
