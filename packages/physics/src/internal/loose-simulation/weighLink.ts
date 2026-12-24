import type { IAutoMovieRigLink } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import { assumeMass } from "../influence/assumeMass";
import { readSolidSphere } from "../influence/readSolidSphere";
import type { IBodyMass } from "./IBodyMass";

/** Share of `m r²` that is the inertia of an even ball. */
const BALL: number = 2 / 5;

/**
 * Read the mass of a link in its own axes.
 *
 * One that nobody stated is that of its solids in water, as a ball around their middle. Without a
 * solid it counts as nothing. Both are told.
 *
 * @param name The link in the finding.
 */
export function weighLink(report: IFindingReport, { mass, solids }: Pick<IAutoMovieRigLink, "mass" | "solids">, name: readonly [body: number, link: number]): IBodyMass {
  if (mass) {
    const { moments, products } = mass;
    return { mass: mass.mass, centre: mass.centre, inertia: Float64Array.of(moments.x, moments.y, moments.z, products.x, products.y, products.z) };
  }
  const spheres = solids.map(readSolidSphere).filter((sphere) => sphere !== null);
  const assumed: number = spheres.length > 0 ? assumeMass(solids) : 0;
  report.tell("missing", [...name, assumed], "the mass of each link", `The mass of link ${name[1]} of body ${name[0]} is not known. ${assumed} kilograms are assumed${assumed > 0 ? ", spread as in an even ball around its solids" : ", because it has no solid"}.`, "Give the link a mass, or its material a density.");
  const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => spheres.reduce((sum, sphere) => sum + sphere[axis], 0) / Math.max(1, spheres.length));
  const radius: number = Math.max(0, ...spheres.map(([a, b, c, wide]) => wide + Math.sqrt((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2)));
  const even: number = BALL * assumed * radius * radius;
  return { mass: assumed, centre: { x, y, z }, inertia: Float64Array.of(even, even, even, 0, 0, 0) };
}
