import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import type { IClearanceSolid } from "./IClearanceSolid";
import { cylinderSides } from "./cylinderSides";
import { cylinderSpread } from "./cylinderSpread";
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
      if (rule.kind === "plane")
        return packGround(solid, rule.originHeight, rule.slopeX, rule.slopeZ);
    }
    if (solid.kind === "terrain" || solid.kind === "mesh")
      return packSurface(solid, trees[link]![number]!);
    const capsule = solid.kind === "hull" ? solid.affineCapsule : undefined;
    if (capsule)
      return {
        type: "convex", solid, corners: cores[link]![number]!, spread: 0,
        enclosure: capsule.excess,
      };
    if (solid.kind !== "cylinder")
      return { type: "convex", solid, corners: cores[link]![number]!, spread: 0 };
    const { sides, excess } = spread === undefined
      ? { sides: CYLINDER_SIDES, excess: cylinderSpread(solid.radius, CYLINDER_SIDES) }
      : cylinderSides(solid.radius, spread);
    return {
      type: "convex",
      solid,
      corners: sides === CYLINDER_SIDES ? cores[link]![number]! : encloseCylinder(solid, sides),
      spread: excess,
    };
  });
}
