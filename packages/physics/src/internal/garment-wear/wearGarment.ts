import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { adoptGarmentErrors } from "../garment-cut/adoptGarmentErrors";
import { createGarmentError } from "../garment-cut/createGarmentError";
import { GARMENT_TUBE_JOINTS } from "./GARMENT_TUBE_JOINTS";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IOpenGarment } from "./IOpenGarment";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { findMisplacedOverlays } from "./findMisplacedOverlays";
import { freeGarmentStart } from "./freeGarmentStart";
import { levelGarment } from "./levelGarment";
import { listGarmentTies } from "./listGarmentTies";
import { measureGarmentExtension } from "./measureGarmentExtension";
import { measureGarmentOpening } from "./measureGarmentOpening";
import { openGarmentSeams } from "./openGarmentSeams";
import { placeGarment } from "./placeGarment";
import { prepareGarmentClearance } from "./prepareGarmentClearance";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { readGarmentGap } from "./readGarmentGap";
import { readGarmentNear } from "./readGarmentNear";
import { settleGarment } from "./settleGarment";
import { suspendGarment } from "./suspendGarment";
import { wearerContainsAnyPoint } from "./wearerContainsAnyPoint";
import { wrapGarment } from "./wrapGarment";

/**
 * Sew a cut garment around its support and let it come to rest there.
 *
 * A cloth whose pieces all name the part of the body they go around starts wrapped,
 * with its seams joined. Any other stands flat about the body, stitches draw its
 * seams together before the weight acts, and the vertices join once the cloth rests
 * so. Then the whole cloth settles under its weight.
 *
 * What is stated wrongly, does not fit or does not come to rest is told, and the garment is worn as well as it can be.
 *
 * @param left Unit level vector toward the wearer's left.
 * @param under Garments that already lie at rest below this one, each a fixed
 *   surface to it.
 * @returns Places per sewn particle, or `null` for a garment that is only cut.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): flat pieces about the body, drawn together before the weight acts
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): stitches close the seams of pieces that stay apart
 * @reference [GarmentCode-XL](https://arxiv.org/abs/2610.15582): a settled garment is a fixed collider for those above it
 */
export function wearGarment(
  cut: IAutoMovieGarmentCut,
  support: IAutoMovieGarmentSupport,
  left: IAutoMovieVector3,
  under: readonly IGarmentObstacle[] = [],
): IAutoMovieResult<IAutoMovieGarmentSolver.IWorn, IAutoMovieArchetypeError, IAutoMovieGarmentSolver.IWorn | null> {
  const { topology, pattern } = cut;
  const { wearer, fabric, at, fastened, gravity } = support;
  const errors: IAutoMovieArchetypeError[] = [];
  const warnings: IAutoMovieArchetypeError[] = [];
  function tell(axis: string, value: unknown, reason: string, fix?: string): void {
    errors.push(createGarmentError(cut, axis, value, reason, fix));
  }
  if (!topology) {
    tell("density", cut.density, "the pieces are cut and never sewn");
    return { success: false, value: null, errors };
  }
  if (topology.indices.length === 0) {
    tell("density", cut.density, "the garment has no cloth that could be worn");
    return { success: false, value: null, errors };
  }
  if (fabric.density !== cut.density)
    tell("fabric.density", fabric.density, `the garment was cut from ${cut.density} kg/m². It is worn with the weight of its cut`);
  const clearance: number = Math.max(support.clearance, fabric.thickness / 2);
  if (support.clearance < clearance)
    tell("clearance", support.clearance, `the cloth's middle lies half its thickness off the skin, so ${clearance} m are kept`);
  const stretch: number = Math.max(0, support.stretch);
  if (support.stretch < 0)
    tell("stretch", support.stretch, "a stretch limit is not negative, so none is admitted");
  if (cut.closures.length && !fastened)
    tell("fastened", null, `the garment closes at ${cut.closures.map(({ id }) => id).join(", ")}, so its wearer states which are shut. It is worn open`);
  for (const id of fastened ?? [])
    if (!cut.closures.some((closure) => closure.id === id))
      tell("fastened", id, "a shut closure is one of the cut's");

  const placements: IAutoMovieGarmentCut["placements"] = placeAll();
  const placed: Float64Array = placeGarment(topology, placements, at, left);
  for (
    const { id, side, above, below } of
    findMisplacedOverlays(topology, placed)
  )
    tell(`pieces[${topology.panels[above[0]!]!}].placement`, side,
      `overlay ${id} lies on the ${side} face of ${topology.panels[below[0]!]!}, and the piece does not start on that side`);

  const obstacles: readonly IGarmentObstacle[] = [{ positions: wearer.positions, indices: wearer.indices, clearance }, ...under];
  const gap: number = readGarmentGap(obstacles);
  const surfaces = obstacles.flatMap((obstacle, i) =>
    (obstacle.indices.length === 0 ? [] : [prepareGarmentDistance(obstacle, i > 0)]));
  const levels: readonly IGarmentLevel[] = levelGarment(cut, topology, at.y);
  const wrapped: boolean = pattern.panels.every(({ id }) => placements[id]!.around);
  wrapGarment({ topology, cut: { placements, folds: cut.folds }, wearer, under, at, left, placed, thickness: fabric.thickness, clearance });
  // Pieces that are all wrapped already meet at their seams, so they are sewn from the first step.
  const start: Float64Array = closeGarmentSeams(topology, wrapped ? placed : draw(topology));
  if (!wrapped) freeGarmentStart(topology, start, obstacles, surfaces, fabric.thickness, gap);
  const settled: IAutoMovieStagingResult<Float64Array, Float64Array> = settleGarment(
    cut,
    topology,
    fabric,
    start,
    obstacles,
    levels,
    listGarmentTies(topology, fastened),
    gravity ?? Gravity.down(),
  );
  if (!settled.success)
    for (const { value, reason, fix } of settled.errors) tell("at", value, reason, fix);
  for (const { value, reason, fix } of settled.warnings ?? [])
    warnings.push({ ...createGarmentError(cut, "at", value, reason, fix), severity: "warning" });

  const positions: Float64Array = settled.value;
  const { extension, place, yarns } = measureGarmentExtension(topology, pattern, positions);
  if (extension > stretch)
    tell("stretch", support.stretch, `${place} must stretch by ${extension}${yarns} to fit`);
  tellInside(topology, positions);
  const clear = prepareGarmentClearance({
    support: { wearer, fabric, clearance },
    under,
    indices: topology.indices.map((i) => topology.particles[i]!),
    count: topology.masses.length,
  });
  const close = clear.success ? clear.value(positions) : clear.errors;
  if (close) errors.push(...adoptGarmentErrors(cut.name, close));

  const value: IAutoMovieGarmentSolver.IWorn = { positions, extension };
  const beside = warnings.length ? { warnings } : {};
  return errors.length ? { success: false, value, errors, ...beside } : { success: true, value, ...beside };

  /** Give each piece a start. A garment of which not every part can be wrapped stands flat about the wearer. */
  function placeAll(): IAutoMovieGarmentCut["placements"] {
    const all: Record<string, IAutoMovieGarmentCut.IPlacement> = { ...cut.placements };
    for (const { id } of pattern.panels) {
      if (all[id]) continue;
      tell(`pieces[${id}].placement`, null, "a worn piece states where it stands. This one begins at the middle of its wearer");
      all[id] = { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } };
    }
    let whole: boolean = true;
    for (const [id, { around }] of Object.entries(all))
      for (const joint of around ? GARMENT_TUBE_JOINTS[around] : [])
        if (!wearer.joints[joint]) {
          whole = false;
          tell(`pieces[${id}].placement.around`, around, `the wearer has no joint ${joint}`);
        }
    return whole
      ? all
      : Object.fromEntries(Object.entries(all).map(([id, { around: _around, ...flat }]) => [id, flat]));
  }

  /** Draw the seams of the flat pieces together, before the weight acts. */
  function draw(sewn: IAutoMovieGarmentTopology): Float64Array {
    const open: IOpenGarment = openGarmentSeams(sewn, cut.density ?? fabric.density);
    freeGarmentStart(open.topology, placed, obstacles, surfaces, fabric.thickness, gap);
    const drawn: Float64Array = settleGarment(
      cut,
      open.topology,
      fabric,
      placed,
      obstacles,
      levels.length
        ? levels.flatMap(({ particle, height }) =>
            open.copies[particle]!.map((copy): IGarmentLevel => ({ particle: copy, height })))
        : suspendGarment(sewn, placed),
      open.stitches,
      { x: 0, y: 0, z: 0 },
    ).value;
    const widest = measureGarmentOpening(open.topology, open.stitches, drawn);
    // Contact keeps the two sides of a seam as far apart as their cloth is thick, until they are one.
    const thick: number = Math.max(1, ...(sewn.plies ?? [])) *
      pattern.panels.reduce((most, panel) => Math.max(most, panel.fabric?.thickness ?? 0), fabric.thickness);
    if (widest && widest.gap > thick + 2 * readGarmentNear(fabric.thickness)) {
      const { place, yarns, extension } = measureGarmentExtension(open.topology, pattern, drawn);
      tell("at", at, `the seam at ${widest.place} is kept ${widest.gap} m apart, while ${place} stretches by ${extension}${yarns}. It is sewn over that gap`);
    }
    return drawn;
  }

  /** Tell which pieces lie in the wearer. */
  function tellInside(sewn: IAutoMovieGarmentTopology, places: Float64Array): void {
    if (!wearerContainsAnyPoint(wearer, places)) return;
    for (const { id } of pattern.panels) {
      const inside: number = sewn.panels.filter((panel, i) => {
        const first: number = 3 * sewn.particles[i]!;
        return panel === id && wearerContainsAnyPoint(wearer, places.subarray(first, first + 3));
      }).length;
      if (inside) tell(`pieces[${id}].placement`, placements[id], `the piece lies inside the body with ${inside} of its vertices`);
    }
  }
}
