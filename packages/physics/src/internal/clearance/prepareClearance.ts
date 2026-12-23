import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieRigSolid, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import { buildSurfaceTree } from "./buildSurfaceTree";
import { clearanceFinding } from "./clearanceFinding";
import { encloseCylinder } from "./encloseCylinder";
import { encloseLink } from "./encloseLink";
import { placeSurfaceCorners } from "./placeSurfaceCorners";
import { surfaceFault } from "./surfaceFault";

/** Work out what a distance needs of the solids of each link, or name all that are no solids. */
export function prepareClearance({
  links,
}: AutoMoviePhysicsClearancePreparing.IProps): IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared> {
  const producer: string = "AutoMoviePhysicsClearancePreparing.prepare";
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  for (const [link, { parent, solids }] of links.entries()) {
    if (parent >= link || parent < -1)
      errors.push(clearanceFinding(producer, {
        kind: "reference",
        segments: ["links", link, "parent"],
        value: parent,
        expected: "The number of a link that stands before it, or -1 for the world",
        reason: `Link ${link} is carried by ${parent}, which does not stand before it.`,
        fix: "List each carrier before what it carries.",
      }));
    for (const [number, solid] of solids.entries()) {
      const fault: string | null = solid.kind === "mesh" ? surfaceFault(solid) : null;
      if (fault !== null)
        errors.push(clearanceFinding(producer, {
          kind: "range",
          segments: ["links", link, "solids", number],
          value: solid.id,
          expected: "Triangles that are a surface, and that bound a volume where the solid states it",
          reason: `Solid ${solid.id} ${fault}`,
          fix: "Repair the triangles, or state that the surface is open.",
        }));
    }
  }
  if (errors.length > 0) return { success: false, value: null, errors };
  const cores: (Separation.ISeparationCore | null)[][] = links.map(({ solids }) => solids.map(core));
  const trees: (Float64Array | null)[][] = links.map(({ solids }) =>
    solids.map((solid) => solid.kind === "mesh" ? buildSurfaceTree(placeSurfaceCorners(solid)) : null));
  const balls: Float64Array = new Float64Array(4 * links.length);
  for (const link of links.keys()) encloseLink(cores[link]!, trees[link]!, balls.subarray(4 * link, 4 * link + 4));
  return { success: true, value: { links, balls, trees, cores } };

  function core(solid: IAutoMovieRigSolid): Separation.ISeparationCore | null {
    if (solid.kind === "mesh" || solid.kind === "terrain") return null;
    return solid.kind === "cylinder" ? encloseCylinder(solid, CYLINDER_SIDES) : Separation.prepareSeparationCore(solid);
  }
}
