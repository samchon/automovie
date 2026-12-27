import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import type { IClearanceSolid } from "./IClearanceSolid";
import { encloseCylinder } from "./encloseCylinder";
import { packGround } from "./packGround";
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
      if (rule.kind === "constant") return packGround(solid, rule.value, 0, 0);
      if (rule.kind === "plane") return packGround(solid, rule.originHeight, rule.slopeX, rule.slopeZ);
    }
    if (solid.kind === "terrain" || solid.kind === "mesh")
      return packSurface(solid, trees[link]![number]!);
    if (solid.kind !== "cylinder")
      return { type: "convex", solid, corners: cores[link]![number]!, spread: 0 };
    const { sides, excess } = spread === undefined
      ? { sides: CYLINDER_SIDES, excess: out(CYLINDER_SIDES) }
      : cylinderSides(out, spread);
    return {
      type: "convex",
      solid,
      corners: sides === CYLINDER_SIDES ? cores[link]![number]! : encloseCylinder(solid, sides),
      spread: excess,
    };

    function out(count: number): number {
      return solid.kind === "cylinder" ? solid.radius * (1 / AutoMovieGeometryMath.cos(Math.PI / count) - 1) : 0;
    }
  });
}

/**
 * Find the first even count whose prism stays within the requested spread.
 * The excess decreases as pi/count decreases. Keep the accepted end and its
 * exact value so that equality and rounding use the same cosine as the prism.
 */
export function cylinderSides(out: (sides: number) => number, spread: number) {
  let sides = 4;
  let low = 2;
  let excess = out(sides);
  while (excess > spread) {
    low = sides;
    sides *= 2;
    excess = out(sides);
  }
  while (sides - low > 2) {
    const middle = 2 * Math.floor((low + sides) / 4);
    const value = out(middle);
    if (value > spread) low = middle;
    else {
      sides = middle;
      excess = value;
    }
  }
  return { sides, excess };
}
