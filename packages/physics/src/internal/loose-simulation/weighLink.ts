import type {
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import { assumeLinkMass } from "../influence/assumeLinkMass";
import type { IBodyMass } from "./IBodyMass";

/**
 * Read the mass of a link in its own axes.
 *
 * One that nobody stated is that of its solids in water, as a ball around their middle. Without a
 * solid it counts as nothing. Both are told.
 *
 * @param name The link in the finding.
 */
export function weighLink(
  report: IFindingReport,
  { mass, solids }: Pick<IAutoMovieRigLink, "mass" | "solids">,
  name: readonly [body: number, link: number],
): IBodyMass {
  const taken: IAutoMovieRigMass = mass ?? assumeLinkMass(solids);
  const { mass: assumed, centre, moments, products } = taken;
  if (!mass)
    report.tell("missing", [...name, assumed], "the mass of each link", `The mass of link ${name[1]} of body ${name[0]} is not known. ${assumed} kilograms are assumed${assumed > 0 ? ", spread as in an even ball around its solids" : ", because it has no solid"}.`, "Give the link a mass, or its material a density.");
  return {
    mass: assumed,
    centre,
    inertia: Float64Array.of(
      moments.x,
      moments.y,
      moments.z,
      products.x,
      products.y,
      products.z,
    ),
  };
}
