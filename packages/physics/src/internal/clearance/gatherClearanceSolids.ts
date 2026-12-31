import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IRoundForm } from "./IRoundForm";
import { encloseCylinder } from "./encloseCylinder";
import { packGround } from "./packGround";
import { packSurface } from "./packSurface";
import { planCylinder } from "./planCylinder";

/**
 * Take the solids of one link in the form in which distances are read.
 *
 * @param bodies The prepared links. Each solid has a distance by {@link clearanceFault}.
 * @param spread Metres by which a prism may stand out of its cylinder. Absent, the
 *   prepared one is taken.
 * @param forms Angles and faces that the prisms of one preparation share.
 */
export function gatherClearanceSolids(
  { links, cores, trees }: AutoMoviePhysicsClearancePreparing.IPrepared,
  link: number,
  spread?: number,
  surface: typeof packSurface = packSurface,
  forms: Map<number, IRoundForm> = new Map(),
): IClearanceSolid[] {
  return links[link]!.solids.map((solid, number): IClearanceSolid => {
    if (solid.kind === "terrain" && solid.ground.depth === undefined) {
      const { rule } = solid.ground;
      if (rule.kind === "constant") return packGround(solid, rule.value, 0, 0);
      if (rule.kind === "plane")
        return packGround(solid, rule.originHeight, rule.slopeX, rule.slopeZ);
    }
    if (solid.kind === "terrain" || solid.kind === "mesh")
      return surface(solid, trees[link]![number]!);
    const capsule = solid.kind === "hull" ? solid.affineCapsule : undefined;
    if (capsule)
      return {
        type: "convex", solid, corners: cores[link]![number]!, spread: 0,
        enclosure: capsule.excess,
      };
    if (solid.kind !== "cylinder")
      return { type: "convex", solid, corners: cores[link]![number]!, spread: 0 };
    const { sides, excess } = planCylinder(solid.radius, spread);
    return {
      type: "convex",
      solid,
      corners: sides === CYLINDER_SIDES ? cores[link]![number]! : encloseCylinder(solid, sides, forms),
      spread: excess,
    };
  });
}
