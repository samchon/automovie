import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieRigLooseCord, IAutoMovieRigLooseSheet, IAutoMovieRigLooseVolume } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMesh } from "./ILooseMesh";
import type { IPartMesh } from "./IPartMesh";
import { blendPoints } from "./blendPoints";
import { createMesh } from "./createMesh";
import { prepareSheet } from "./prepareSheet";
import { prepareVolume } from "./prepareVolume";
import { weighMatter } from "./weighMatter";

/** Share of the tolerance around the surface of a volume at which it is met, since its points have no size. */
const SKIN: number = 1 / 10;

/** The loose parts that are made of points. */
interface IListed {
  /** The cords that are moved. */
  readonly matters: readonly ILooseMatter[];

  /** What is only carried by the root of its body, in its rest shape. */
  readonly carried: readonly ILooseMatter[];
}

/**
 * List the loose parts that are made of points.
 *
 * Only cords are moved so far. A sheet, a volume and a cord with a piece without a mass keep their
 * rest shape and go with the root of their body.
 *
 * @param meshes Points and cells of parts that were cut before. One that does not fit its rig is left out.
 */
export function listMatters(
  report: IFindingReport,
  { bodies, tolerance }: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies" | "tolerance">,
  meshes: readonly IPartMesh[],
): IListed {
  const matters: ILooseMatter[] = [];
  const carried: ILooseMatter[] = [];
  let first: number = 0;
  for (const [index, { body, rig: { rig }, loose }] of bodies.entries())
    for (const part of loose) {
      const found = rig.loose?.[part];
      if (!found) {
        report.tell("reference", [body, part], "the number of a loose part of the rig", `Body ${body} has no loose part ${part}. It is left out.`, "Name a part that the rig declares.");
        continue;
      }
      if (found.type === "joints") continue;
      if (found.rest.some((value) => !Number.isFinite(value))) {
        report.tell("range", [body, part], "finite rest places", `A rest place of loose part "${found.id}" of body ${body} is no number. The part is left out.`, "State three numbers for each point.");
        continue;
      }
      const declared: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume = keepLoss(report, body, found);
      const whole: ILooseMesh = createMesh(declared);
      const mesh: ILooseMesh = meshes.find((one) => one.body === body && one.loose === part && fits(one.mesh, whole))?.mesh ?? whole;
      const matter: ILooseMatter = {
        index, part: { body, link: null, loose: part }, declared, material: rig.materials?.find(({ id }) => id === declared.material) ?? null,
        first, count: mesh.count, mesh, rest: blendPoints(mesh, declared.rest),
        radius: declared.type === "cord" ? declared.radius : declared.type === "sheet" ? declared.thickness / 2 : SKIN * tolerance.distance,
      };
      if (declared.type !== "cord") {
        // @todo Move sheets and volumes by small steps.
        report.tell("uncalculated", [body, part], "a cord", `Loose part "${declared.id}" of body ${body} is a ${declared.type}, which is not moved here yet. It keeps its rest shape, goes with the root of its body and touches nothing.`, "Nothing in the declaration has to change.");
        const still: ILooseMatter = { ...matter, first: 0 };
        carried.push(declared.type === "sheet" ? prepareSheet(report, still, declared) : prepareVolume(report, still, declared));
        continue;
      }
      const flat: number = mesh.parents.length === 0 ? 0 : weighMatter(matter).findIndex((weight) => !(weight > 0 && weight < Infinity));
      if (flat >= 0) {
        report.tell("range", [body, part, flat], "pieces with a length and a density above 0", `Piece ${flat} of loose part "${declared.id}" of body ${body} has no mass at rest. The part keeps its rest shape, goes with the root of its body and touches nothing.`, "Leave the piece out, or keep its points apart.");
        carried.push({ ...matter, first: 0 });
        continue;
      }
      matters.push(matter);
      first += mesh.count;
    }
  return { matters, carried };
}

/** Whether a mesh can come from the points and cells that a rig declares. */
function fits({ count, cells, parents, points, sides }: ILooseMesh, whole: ILooseMesh): boolean {
  return cells.length * whole.parents.length === whole.cells.length * parents.length && points.length === 3 * count && cells.every((point) => point < count)
    && parents.every((cell) => cell < whole.parents.length) && points.every((point) => point < whole.count) && sides.every(({ a, b }) => a < count && b < count);
}

/** Keep the share of its speed that a part loses in a second below 1. */
function keepLoss<Matter extends { readonly id: string; readonly damping?: number }>(report: IFindingReport, body: number, matter: Matter): Matter {
  const { id, damping } = matter;
  if (damping === undefined || (damping >= 0 && damping < 1)) return matter;
  const nearest: number = damping >= 1 ? Math3.adjacentFloat64(1, false) : 0;
  report.tell("range", [damping, nearest], "a share from 0 up to, but not, 1", `Loose part "${id}" of body ${body} loses ${damping} of its speed in a second. ${nearest} is taken.`, "State a share below 1.");
  return { ...matter, damping: nearest };
}
