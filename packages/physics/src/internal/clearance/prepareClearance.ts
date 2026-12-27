import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieRigSolid,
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
export function prepareClearance(
  { links: stated }: AutoMoviePhysicsClearancePreparing.IProps,
  known?: Map<IAutoMovieRigSolid, IShape>,
  temporary?: ReadonlySet<IAutoMovieRigSolid>,
): IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared, AutoMoviePhysicsClearancePreparing.IPrepared> {
  const producer: string = "AutoMoviePhysicsClearancePreparing.prepare";
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const faults: (string | null)[] = stated.map(() => null);
  const trees: (Float64Array | null)[][] = stated.map(() => []);
  const cores: (Separation.ISeparationCore | null)[][] = stated.map(() => []);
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
      const previous = known?.get(solid);
      if (previous) {
        solids.push(solid);
        trees[link]!.push(previous.tree);
        cores[link]!.push(previous.core);
        continue;
      }
      const solidFault: string | null = nonFiniteSolidFault(solid);
      if (solidFault !== null) {
        tell(link, {
          kind: "range",
          segments: ["links", link, "solids", number],
          value: solid.id,
          expected: "A solid with finite placement and dimensions",
          reason: `Solid ${solid.id} ${solidFault}`,
          fix: "Give finite coordinates, rotations and nonnegative sizes for every solid.",
        });
        continue;
      }
      if (solid.kind === "mesh") {
        const corners: Float64Array = placeSurfaceCorners(solid);
        const fault: string | null = surfaceFault(solid, "positions", corners);
        if (fault !== null)
          tell(link, {
            kind: "range",
            segments: ["links", link, "solids", number],
            value: solid.id,
            expected: "Triangles that are a surface, and that bound a volume where the solid states it",
            reason: `Solid ${solid.id} ${fault}`,
            fix: "Repair the triangles, or state that the surface is open.",
          });
        const kept: ReturnType<typeof mendSurface> = fault === null
          ? { surface: solid, corners }
          : mendSurface(solid);
        if (kept)
          add(link, solids, kept.surface, buildSurfaceTree(kept.corners), fault === null);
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
      if (ground) add(link, solids, solid, ground.tree, ground.isWhole);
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
    valid: boolean = true,
  ): void {
    const form = core(solid);
    solids.push(solid);
    trees[link]!.push(tree);
    cores[link]!.push(form);
    // Broken shapes must produce diagnostics at each occurrence in the new order.
    if (known && valid && !temporary?.has(solid))
      known.set(solid, { tree, core: form });
  }

  function core(solid: IAutoMovieRigSolid): Separation.ISeparationCore | null {
    if (solid.kind === "mesh" || solid.kind === "terrain") return null;
    return solid.kind === "cylinder"
      ? encloseCylinder(solid, CYLINDER_SIDES)
      : Separation.prepareSeparationCore(solid);
  }
}

interface IShape {
  readonly tree: Float64Array | null;
  readonly core: Separation.ISeparationCore | null;
}

function isFiniteTransform(
  transform: {
    readonly position: { readonly x: number; readonly y: number; readonly z: number };
    readonly rotation: {
      readonly x: number;
      readonly y: number;
      readonly z: number;
      readonly w: number;
    };
  },
): boolean {
  const { position, rotation } = transform;
  return (
    Number.isFinite(position.x) &&
    Number.isFinite(position.y) &&
    Number.isFinite(position.z) &&
    Number.isFinite(rotation.x) &&
    Number.isFinite(rotation.y) &&
    Number.isFinite(rotation.z) &&
    Number.isFinite(rotation.w)
  );
}

function nonFiniteSolidFault(solid: IAutoMovieRigSolid): string | null {
  if (solid.kind === "terrain") {
    const { ground } = solid;
    if (ground.depth !== undefined && !Number.isFinite(ground.depth))
      return "has a non-finite ground depth.";
    for (const point of ground.boundary)
      if (!Number.isFinite(point.x) || !Number.isFinite(point.z))
        return "has a non-finite boundary coordinate.";
    for (const hole of ground.holes)
      for (const point of hole)
        if (!Number.isFinite(point.x) || !Number.isFinite(point.z))
          return "has a non-finite hole coordinate.";
    if (ground.rule.kind === "constant" && !Number.isFinite(ground.rule.value))
      return "has a non-finite ground height.";
    if (
      ground.rule.kind === "plane" &&
      (!Number.isFinite(ground.rule.originHeight) ||
        !Number.isFinite(ground.rule.slopeX) ||
        !Number.isFinite(ground.rule.slopeZ))
    )
      return "has a non-finite ground plane.";
    return null;
  }
  if (!isFiniteTransform(solid.transform)) return "has a non-finite placement.";
  if (solid.kind === "mesh") return null;
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(z) ||
      x < 0 ||
      y < 0 ||
      z < 0
    )
      return "has non-finite or negative box half-extents.";
    return null;
  }
  if (solid.kind === "sphere") {
    if (!Number.isFinite(solid.radius) || solid.radius < 0)
      return "has a non-finite or negative radius.";
    return null;
  }
  if (solid.kind === "capsule" || solid.kind === "cylinder") {
    if (
      !Number.isFinite(solid.radius) ||
      solid.radius < 0 ||
      !Number.isFinite(solid.halfLength) ||
      solid.halfLength < 0
    )
      return `has a non-finite or negative ${solid.kind} dimension.`;
    return null;
  }
  for (const point of solid.points)
    if (
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      !Number.isFinite(point.z)
    )
      return "has a non-finite hull vertex.";
  return null;
}
