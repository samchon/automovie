import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigLooseVolume,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseMaterial } from "./ILooseMaterial";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMesh } from "./ILooseMesh";
import type { IPartMesh } from "./IPartMesh";
import { blendPoints } from "./blendPoints";
import { createMesh } from "./createMesh";
import { fillDensity } from "./fillDensity";
import { prepareSheet } from "./prepareSheet";
import { prepareVolume } from "./prepareVolume";
import { spreadPoints } from "./spreadPoints";
import { weighMatter } from "./weighMatter";

/** Share of the tolerance around the surface of a volume at which it is met, since its points have no size. */
const SKIN: number = 1 / 10;

/** Share of the tolerance by which points of a cord that lie in one place are set apart. Nobody sees less. */
const APART: number = 1 / 10;

/**
 * List the loose parts that are made of points.
 *
 * Matter without a density counts as water. Neighbours of a cord that lie in one place are set apart by less than
 * the tolerance. Only what has no extent at all, such as a sheet without an area, has nothing that could move by itself.
 * It keeps its rest shape and goes with the root of its body.
 *
 * @param meshes Points and cells of parts that were cut before. One that does not fit its rig is left out and told.
 */
export function listMatters(
  report: IFindingReport,
  { bodies, tolerance }: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies" | "tolerance">,
  meshes: readonly IPartMesh[],
): IListed {
  const moved: { matter: ILooseMatter; weights: Weights }[] = [];
  const carried: ILooseMatter[] = [];
  const byBody = new Map<number, Map<number, IPartMesh[]>>();
  for (const entry of meshes) {
    let parts = byBody.get(entry.body);
    if (!parts) {
      parts = new Map();
      byBody.set(entry.body, parts);
    }
    const own = parts.get(entry.loose);
    if (own) own.push(entry);
    else parts.set(entry.loose, [entry]);
  }
  for (const [index, { body, rig: { rig }, loose }] of bodies.entries())
    for (const part of loose) {
      const found = rig.loose?.[part];
      if (!found) {
        report.tell(
          "reference",
          [body, part],
          "the number of a loose part of the rig",
          `Body ${body} has no loose part ${part}. It is left out.`,
          "Name a part that the rig declares.",
        );
        continue;
      }
      if (found.type === "joints") continue;
      const cut = byBody.get(body)?.get(part) ?? [];
      const same = cut.length === 1 ? cut[0]!.previous : undefined;
      if (same && same.matter.index === index && same.matter.mesh === cut[0]!.mesh) {
        moved.push({ matter: same.matter, weights: same });
        continue;
      }
      const dense: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume = fillDensity(
        report,
        body,
        keepLoss(report, body, found),
      );
      const rest: Float64Array = dense.type === "cord"
        ? spreadPoints(dense.rest, dense.closed, APART * tolerance.distance)
        : dense.rest;
      if (rest !== dense.rest)
        report.tell("range", [body, part], "points of a cord that lie apart", `Neighbouring points of loose part "${dense.id}" of body ${body} lie in one place. They are set apart by up to ${APART * tolerance.distance} metres along it.`, "Leave out points that lie in one place.");
      const declared: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume = {
        ...dense,
        rest,
      };
      const whole: ILooseMesh = createMesh(declared);
      const mesh: ILooseMesh = cut.find((one) => fits(one.mesh, whole))?.mesh ?? whole;
      if (cut.length > 0 && mesh === whole)
        report.tell(
          "conflict",
          [body, part],
          "a mesh that comes from the points and cells of its rig",
          `Loose part "${dense.id}" of body ${body} was cut before, and its mesh is not one of what its rig declares now. It goes on whole.`,
          "Go on with the rig that was cut, or begin the part without a memory.",
        );
      const matter: ILooseMatter = {
        index,
        part: { body, link: null, loose: part },
        declared,
        materials: listMaterials(rig.materials ?? [], declared),
        first: 0,
        count: mesh.count,
        mesh,
        rest: blendPoints(mesh, declared.rest),
        radius: declared.type === "cord"
          ? declared.flat?.thickness === undefined
            ? declared.radius
            : declared.flat.thickness / 2
          : declared.type === "sheet"
            ? declared.thickness / 2
            : SKIN * tolerance.distance,
      };
      if (declared.type !== "cord") {
        const own: ILooseMatter = declared.type === "sheet"
          ? prepareSheet(report, matter, declared)
          : prepareVolume(report, matter, declared);
        const weights: Float64Array = weighMatter(own);
        // Products of density and cell volume can overflow.
        const heavy = weights.some((weight) => weight > 0) &&
          weights.every((weight) => weight >= 0 && weight !== Infinity);
        if (!heavy)
          report.tell("range", [body, part], "cells with an extent", `Loose part "${declared.id}" of body ${body} has no extent that could move. It keeps its rest shape, goes with the root of its body and touches nothing.`, "Keep the points of its cells apart.");
        if (heavy) moved.push({ matter: own, weights });
        else carried.push(own);
        continue;
      }
      const weights = weighMatter(matter);
      const flat: number = mesh.parents.length === 0
        ? 0
        : weights.findIndex(
            // Products of linear density and length can overflow.
            (weight) => weight <= 0 || weight === Infinity,
          );
      if (flat >= 0) {
        report.tell(
          "range",
          [body, part, flat],
          "a cord with a length",
          `Loose part "${declared.id}" of body ${body} has no length that could move. It keeps its rest shape, goes with the root of its body and touches nothing.`,
          "State two points that lie apart, and a radius above 0.",
        );
        carried.push(matter);
        continue;
      }
      moved.push({ matter, weights });
    }
  let first: number = 0;
  const masses: Weights[] = [];
  const matters: ILooseMatter[] = [];
  for (const strung of [true, false])
    for (const { matter, weights } of moved) {
      if ((matter.declared.type === "cord") !== strung) continue;
      matters.push({ ...matter, first });
      masses.push(weights);
      first += matter.count;
    }
  return { matters, carried, masses };
}

/** Runs with the same material id can have different surface treatments. */
function listMaterials(
  known: readonly IAutoMovieRigMaterial[],
  declared: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume,
): readonly ILooseMaterial[] {
  const runs: readonly IAutoMovieRigLooseSheet.IPanel[] = declared.type === "sheet"
    ? (declared.panels ?? [])
    : [];
  const seen = new Map<string, Set<number | undefined>>();
  const result: ILooseMaterial[] = [];
  add(declared.material);
  for (const run of runs) add(run.material ?? declared.material, run.friction);
  return result;

  function add(id: string, friction?: number): void {
    let coefficients = seen.get(id);
    if (!coefficients) seen.set(id, coefficients = new Set());
    if (coefficients.has(friction)) return;
    coefficients.add(friction);
    result.push({
      id,
      material: known.find((one) => one.id === id) ?? null,
      ...(friction !== undefined && { friction }),
    });
  }
}

/** Cell weights on a fresh mesh, assembled point weights on an unchanged one. */
type Weights = Float64Array | NonNullable<IPartMesh["previous"]>;

/** The loose parts that are made of points. */
interface IListed {
  /** What is moved: the cords, then sheets and volumes. */
  readonly matters: readonly ILooseMatter[];

  /** Kilograms per cell or the previous part with its assembled masses, loads and radii. */
  readonly masses: readonly Weights[];

  /** What is only carried by the root of its body, in its rest shape. */
  readonly carried: readonly ILooseMatter[];
}

/** Whether a mesh can come from the points and cells that a rig declares. */
function fits(
  { count, cells, parents, points, sides }: ILooseMesh,
  whole: ILooseMesh,
): boolean {
  return cells.length * whole.parents.length === whole.cells.length * parents.length && points.length === 3 * count && cells.every((
    point,
  ) => point < count)
    && parents.every((cell) => cell < whole.parents.length) && points.every((
      point,
    ) => point < whole.count) && sides.every((
      { a, b, c = 0 },
    ) => a < count && b < count && c < count);
}

/** Keep the share of its speed that a part loses in a second below 1. */
function keepLoss<Matter extends { readonly id: string; readonly damping?: number }>(
  report: IFindingReport,
  body: number,
  matter: Matter,
): Matter {
  const { id, damping } = matter;
  if (damping === undefined || (damping >= 0 && damping < 1)) return matter;
  const nearest: number = damping >= 1 ? AutoMovieGeometryMath.adjacentFloat64(1, false) : 0;
  report.tell(
    "range",
    [damping, nearest],
    "a share from 0 up to, but not, 1",
    `Loose part "${id}" of body ${body} loses ${damping} of its speed in a second. ${nearest} is taken.`,
    "State a share below 1.",
  );
  return { ...matter, damping: nearest };
}
