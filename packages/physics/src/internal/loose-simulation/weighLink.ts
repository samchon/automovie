import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { fillLink } from "../contents-weighing/fillLink";
import type { IFindingReport } from "../findings/IFindingReport";
import { assumeLinkMass } from "../influence/assumeLinkMass";
import type { IBodyMass } from "./IBodyMass";

/**
 * Read the mass of a link in its own axes.
 *
 * One that nobody stated is that of its solids in water, as a ball around their middle. Without a
 * solid it counts as nothing. Both are told. What a vessel holds counts by how full it is.
 *
 * @param name The link in the finding.
 * @param rig The rig of the link.
 * @param values The value of each coordinate.
 */
export function weighLink(
  report: IFindingReport,
  link: Pick<IAutoMovieRigLink, "contents" | "mass" | "solids">,
  name: readonly [body: number, link: number],
  rig: IAutoMovieResolvedRig,
  values: readonly number[],
  channel: (id: string) => number | undefined,
): IBodyMass {
  const taken: IAutoMovieRigMass = link.mass ?? assumeLinkMass(link.solids);
  const { mass: assumed } = taken;
  if (!link.mass)
    report.tell("missing", [...name, assumed], "the mass of each link", `The mass of link ${name[1]} of body ${name[0]} is not known. ${assumed} kilograms are assumed${assumed > 0 ? ", spread as in an even ball around its solids" : ", because it has no solid"}.`, "Give the link a mass, or its material a density.");
  const { mass, centre, moments, products } = fillLink(
    rig,
    link,
    taken,
    (coordinate) => values[coordinate],
    channel,
  );
  return {
    mass,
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
