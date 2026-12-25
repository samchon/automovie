import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieRigSolid,
  IAutoMovieRigSolidMesh,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { CYLINDER_SIDES } from "./CYLINDER_SIDES";
import { buildGroundTree } from "./buildGroundTree";
import { buildSurfaceTree } from "./buildSurfaceTree";
import { clearanceFinding } from "./clearanceFinding";
import { encloseCylinder } from "./encloseCylinder";
import { encloseLink } from "./encloseLink";
import { mendSurface } from "./mendSurface";
import { placeSurfaceCorners } from "./placeSurfaceCorners";
import { surfaceFault } from "./surfaceFault";

/**
 * Work out what a distance needs of the solids of each link.
 *
 * Of a broken solid all that can be read is taken, and the link says what is wrong with it.
 */
export function prepareClearance({
  links: stated,
}: AutoMoviePhysicsClearancePreparing.IProps): IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared, AutoMoviePhysicsClearancePreparing.IPrepared> {
  const producer: string = "AutoMoviePhysicsClearancePreparing.prepare";
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const faults: (string | null)[] = stated.map(() => null);
  const trees: (Float64Array | null)[][] = stated.map(() => []);
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = [];
  for (const [link, own] of stated.entries()) {
    const { parent } = own;
    const isCarried: boolean = parent < link && parent >= -1;
    const solids: IAutoMovieRigSolid[] = [];
    links.push({ ...own, parent: isCarried ? parent : -1, solids });
    if (!isCarried)
      tell(link, {
        kind: "reference",
        segments: ["links", link, "parent"],
        value: parent,
        expected: "The number of a link that stands before it, or -1 for the world",
        reason: `Link ${link} is carried by ${parent}, which does not stand before it. It counts as carried by nothing.`,
        fix: "List each carrier before what it carries.",
      });
    for (const [number, solid] of own.solids.entries()) {
      const fault: string | null = solid.kind === "mesh"
        ? surfaceFault(solid)
        : null;
      if (fault !== null)
        tell(link, {
          kind: "range",
          segments: ["links", link, "solids", number],
          value: solid.id,
          expected: "Triangles that are a surface, and that bound a volume where the solid states it",
          reason: `Solid ${solid.id} ${fault}`,
          fix: "Repair the triangles, or state that the surface is open.",
        });
      if (solid.kind === "mesh") {
        const surface: IAutoMovieRigSolidMesh | null = fault === null
          ? solid
          : mendSurface(solid);
        if (surface)
          add(link, solids, surface, buildSurfaceTree(placeSurfaceCorners(surface)));
        continue;
      }
      if (
        solid.kind !== "terrain" ||
        (solid.ground.depth === undefined &&
          (solid.ground.rule.kind === "constant" ||
          solid.ground.rule.kind === "plane"))
      ) {
        add(link, solids, solid, null);
        continue;
      }
      const ground: ReturnType<typeof buildGroundTree> = buildGroundTree(
        solid.ground,
      );
      if (ground) add(link, solids, solid, ground.tree);
      if (!ground?.isWhole)
        tell(link, {
          kind: "range",
          segments: ["links", link, "solids", number],
          value: solid.id,
          expected: "A ground whose height rule covers a boundary with an area",
          reason: `Solid ${solid.id} is a ground, and its height rule gives no face over the whole boundary.`,
          fix: "Give a boundary that lies within the extent of the rule.",
        });
    }
  }
  const cores: (Separation.ISeparationCore | null)[][] = links.map(
    ({ solids }) => solids.map(core),
  );
  const balls: Float64Array = new Float64Array(4 * links.length);
  for (const [link, { solids }] of links.entries())
    encloseLink(
      cores[link]!,
      // The triangles of a ground may end where it does not, and it stands in the world wherever its link is.
      trees[link]!.map((tree, number) => solids[number]!.kind === "terrain" ? null : tree),
      balls.subarray(4 * link, 4 * link + 4),
    );
  const value: AutoMoviePhysicsClearancePreparing.IPrepared = {
    links,
    balls,
    trees,
    cores,
    faults,
  };
  return errors.length > 0
    ? { success: false, value, errors }
    : { success: true, value };

  function tell(
    link: number,
    fault: Parameters<typeof clearanceFinding>[1],
  ): void {
    errors.push(clearanceFinding(producer, fault));
    faults[link] ??= fault.reason;
  }

  function add(
    link: number,
    solids: IAutoMovieRigSolid[],
    solid: IAutoMovieRigSolid,
    tree: Float64Array | null,
  ): void {
    solids.push(solid);
    trees[link]!.push(tree);
  }

  function core(solid: IAutoMovieRigSolid): Separation.ISeparationCore | null {
    if (solid.kind === "mesh" || solid.kind === "terrain") return null;
    return solid.kind === "cylinder"
      ? encloseCylinder(solid, CYLINDER_SIDES)
      : Separation.prepareSeparationCore(solid);
  }
}
