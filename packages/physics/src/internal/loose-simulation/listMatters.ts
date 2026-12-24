import type { IAutoMovieRigLooseCord, IAutoMovieRigLooseSheet, IAutoMovieRigLooseVolume, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMesh } from "./ILooseMesh";
import { LOOSE } from "./LOOSE";
import { blendPoints } from "./blendPoints";
import { createMesh } from "./createMesh";

/** Share of the tolerance around the surface of a volume at which it is met, since its points have no size. */
const SKIN: number = 1 / 10;

/** The kinds of matter in the order of the list. The direct solution knows the numbers of cords alone. */
const KINDS = ["cord", "sheet", "volume"] as const;

/**
 * List the loose parts that are made of points, cords first, then sheets, then volumes.
 *
 * @param meshes Their points and cells as they are now, in this order, or `null` for those of
 *   the rig.
 */
export function listMatters(
  { bodies, tolerance }: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies" | "tolerance">,
  meshes: readonly ILooseMesh[] | null,
): IAutoMovieStagingResult<readonly ILooseMatter[]> {
  const declared: { readonly index: number; readonly part: number; readonly matter: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume }[] = [];
  for (const [index, { body, rig: { rig }, loose }] of bodies.entries())
    for (const part of loose) {
      const matter = rig.loose?.[part];
      if (!matter)
        return refuseInfluence(LOOSE, "reference", [body, part], "the number of a loose part of the rig", `Body ${body} has no loose part ${part}.`, "Name a part that the rig declares.");
      if (matter.type === "joints") continue;
      const { id, damping, rest }: typeof matter = matter;
      if (damping !== undefined && !(damping >= 0 && damping < 1))
        return refuseInfluence(LOOSE, "range", damping, "a share from 0 up to, but not, 1", `Loose part "${id}" loses ${damping} of its speed in a second.`, "State a share below 1.");
      const { count, cells }: ILooseMesh = createMesh(matter);
      const used: ReadonlySet<number> = new Set(cells);
      if (cells.some((point) => point >= count))
        return refuseInfluence(LOOSE, "reference", [body, part], `cells of the points 0 to ${count - 1}`, `Loose part "${id}" of body ${body} has a cell with a point that it does not have.`, "Number the points from 0.");
      if (used.size < count)
        return refuseInfluence(LOOSE, "range", [body, part], "points that belong to a cell", `Point ${Array.from({ length: count }, (_, point) => point).find((point) => !used.has(point))} of loose part "${id}" belongs to no cell, so it has no mass.`, "Leave it out.");
      if (rest.some((value) => !Number.isFinite(value)))
        return refuseInfluence(LOOSE, "range", [body, part], "finite rest places", `A rest place of loose part "${id}" is no number.`, "State three numbers for each point.");
      declared.push({ index, part, matter });
    }
  const sorted = KINDS.flatMap((kind) => declared.filter(({ matter }) => matter.type === kind));
  const out: ILooseMatter[] = [];
  let first: number = 0;
  for (const [number, { index, part, matter }] of sorted.entries()) {
    const mesh: ILooseMesh = meshes?.[number] ?? createMesh(matter);
    const { body, rig: { rig } } = bodies[index];
    out.push({
      index, part: { body, link: null, loose: part }, declared: matter, material: rig.materials?.find(({ id }) => id === matter.material) ?? null,
      first, count: mesh.count, mesh, rest: blendPoints(mesh, matter.rest),
      radius: matter.type === "cord" ? matter.radius : matter.type === "sheet" ? matter.thickness / 2 : SKIN * tolerance.distance,
    });
    first += mesh.count;
  }
  return { success: true, value: out };
}
