import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryGarmentPlacement,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryGravity,
} from "@automovie/geometry";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createGarmentError } from "../garment-cut/createGarmentError";
import type { IGarmentLevel } from "./IGarmentLevel";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import type { IGarmentWear } from "./IGarmentWear";
import type { IOpenGarment } from "./IOpenGarment";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { countGarmentInside } from "./countGarmentInside";
import { findMisplacedOverlays } from "./findMisplacedOverlays";
import { freeGarmentStart } from "./freeGarmentStart";
import { levelGarment } from "./levelGarment";
import { listGarmentTies } from "./listGarmentTies";
import { measureGarmentExtension } from "./measureGarmentExtension";
import { measureGarmentOpening } from "./measureGarmentOpening";
import { openGarmentSeams } from "./openGarmentSeams";
import { prepareGarmentDistance } from "./prepareGarmentDistance";
import { prepareGarmentPanels } from "./prepareGarmentPanels";
import { prepareWearerObstacle } from "./prepareWearerObstacle";
import { raiseObstacles } from "./raiseObstacles";
import { readGarmentGap } from "./readGarmentGap";
import { readGarmentNear } from "./readGarmentNear";
import { settleGarment } from "./settleGarment";
import { suspendGarment } from "./suspendGarment";

/**
 * Prepare to sew a cut garment around its support and let it hang there.
 *
 * A piece that names a part of its wearer starts round it, and any other flat where it stands. Where the seams do not
 * meet so, stitches draw them together before the weight acts, and the vertices join. So laid, the garment has its shape
 * already. It then comes to rest under its weight, which lays its folds and lets its hems fall. Where a time is stated it
 * moves for no longer.
 *
 * What is stated wrongly or does not fit is told, and the garment is worn as well as it can be. That it still moves, still
 * crosses itself or was not known to within the tolerance on the way is told as a warning beside it.
 *
 * @param left Unit level vector toward the wearer's left.
 * @param under Garments that already lie at rest below this one, each a fixed
 *   surface to it.
 * @returns The stages of this fitting, or `null` for a garment that is only cut.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): flat pieces about the body, drawn together before the weight acts
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): stitches close the seams of pieces that stay apart
 * @reference [GarmentCode-XL](https://arxiv.org/abs/2610.15582): a settled garment is a fixed collider for those above it
 */
export function wearGarment(
  cut: IAutoMovieGarmentCut,
  support: IAutoMovieGarmentSolver.IWearSupport,
  left: IAutoMovieVector3,
  under: readonly IGarmentObstacle[],
): IAutoMovieResult<IGarmentWear, IAutoMovieArchetypeError, null> {
  const { topology: cloth, pattern } = cut;
  const { wearer, fabric, at, fastened, gravity, deviation = 0 } = support;
  const errors: IAutoMovieArchetypeError[] = [];
  const warnings: IAutoMovieArchetypeError[] = [];
  function tell(
    axis: string,
    value: unknown,
    reason: string,
    fix?: string,
  ): void {
    errors.push(createGarmentError(cut, axis, value, reason, fix));
  }
  function warn(
    axis: string,
    value: unknown,
    reason: string,
    fix?: string,
  ): void {
    warnings.push({
      ...createGarmentError(cut, axis, value, reason, fix),
      severity: "warning",
    });
  }
  if (!cloth) {
    tell("density", cut.density, "the pieces are cut and never sewn");
    return { success: false, value: null, errors };
  }
  const topology: IAutoMovieGarmentTopology = cloth;
  if (topology.indices.length === 0) {
    tell("density", cut.density, "the garment has no cloth that could be worn");
    return { success: false, value: null, errors };
  }
  if (fabric.density !== cut.density)
    tell("fabric.density", fabric.density, `the garment was cut from ${cut.density} kg/m². It is worn with the weight of its cut`);
  const clearance: number = Math.max(
    support.clearance,
    fabric.thickness / 2 + deviation,
  );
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

  const moves: { stitches?: number; weight?: number } = {};
  for (const key of ["stitches", "weight"] as const) {
    const stated: number | undefined = support.moves?.[key];
    if (stated === undefined) continue;
    if (stated > 0) moves[key] = stated;
    else tell(`moves.${key}`, stated, "a cloth moves for a time above 0, so it is worn as it comes to rest");
  }

  let rings: Map<string, AutoMovieGeometryGarmentPlacement.IGarmentRing> | undefined;
  const placements: IAutoMovieGarmentCut["placements"] = placeAll();
  for (const [i, { around }] of cut.holds.entries())
    if (around !== undefined)
      hasRing(`holds[${i}].around`, around, "Nothing holds the opening");
  const placed: Float64Array = AutoMovieGeometryGarmentPlacement.placeGarment(
    topology,
    placements,
    at,
    left,
    rings,
  );
  for (
    const { id, side, above, below } of
    findMisplacedOverlays(topology, placed)
  )
    tell(`pieces[${topology.panels[above[0]!]!}].placement`, side,
      `overlay ${id} lies on the ${side} face of ${topology.panels[below[0]!]!}, and the piece does not start on that side`);

  const measured = AutoMovieGeometryGarment.measureThickness(
    topology,
    pattern,
    fabric.thickness,
  );
  const near: number = readGarmentNear(fabric.thickness);
  const clothRadius: number = (measured.maximum + near) / 2;
  const varies: boolean = measured.faces !== undefined;
  const obstacles: IGarmentObstacle[] = [
    prepareWearerObstacle(wearer, clearance),
    ...under,
  ];
  const surfaces: ReturnType<typeof prepareGarmentDistance>[] = [];
  const surfaceClearances: number[] = [];
  let skin: ReturnType<typeof prepareGarmentDistance> | undefined;
  for (const [index, obstacle] of obstacles.entries()) {
    if (!obstacle.indices.length) continue;
    try {
      // Outward triangles may have a free rim. A closed support passes the
      // same fan and orientation checks and still uses winding for its sign.
      const distance = prepareGarmentDistance(obstacle, true);
      if (index === 0) skin = distance;
      surfaces.push(distance);
      // Match the maximum outward shift of `raiseObstacles` + `raiseSurface`
      // (`by / SHARPEST`, with `SHARPEST = 1/2`) plus the cloth particle radius,
      // so `suspendGarment` never pins a horizontal seam chord into a raised solid.
      if (index === 0 && varies) {
        const by: number = Math.max(0, deviation + near / 2);
        const solidClearance: number = Math.max(0, obstacle.clearance - deviation + near / 2);
        surfaceClearances.push(2 * by + Math.max(clothRadius, solidClearance));
      } else {
        const lowerFaces = obstacle.thickness?.faces;
        let maxLower: number = obstacle.thickness?.base ?? 0;
        if (lowerFaces)
          for (let f: number = 0; f < lowerFaces.length; ++f) {
            const faceThickness: number = lowerFaces[f]!;
            if (faceThickness > maxLower) maxLower = faceThickness;
          }
        const lowerExtra: number = lowerFaces
          ? (maxLower - obstacle.thickness!.base) / 2
          : 0;
        const by: number = Math.max(
          0,
          obstacle.clearance + (near - measured.base) / 2 + lowerExtra,
        );
        surfaceClearances.push(2 * by + clothRadius);
      }
    } catch (error) {
      if (
        !(error instanceof
        AutoMovieGeometryMeshInspectionOperations.SignedMeshFeatureError)
      )
        throw error;
      const axis: string = index === 0
        ? "wearer.indices"
        : `under[${index - 1}].indices`;
      tell(
        axis,
        obstacle.indices.length / 3,
        error.message,
        "Supply outward triangles with one fan at each vertex and no repeated faces.",
      );
      // Preserve the obstacle numbering for other, independently usable layers.
      obstacles[index] = { ...obstacle, indices: [] };
    }
  }
  const gap: number = readGarmentGap(obstacles, fabric.thickness);
  const levels: readonly IGarmentLevel[] = levelGarment(
    cut,
    topology,
    at.y,
    rings && { rings, places: placed },
  );
  const heights: ReadonlySet<number> = new Set(
    levels.map(({ particle }) => particle),
  );
  const wrapped: boolean = rings !== undefined && AutoMovieGeometryGarmentPlacement.wrapGarment({
    topology,
    placements,
    rings,
    surfaces: obstacles,
    places: placed,
    shut: (topology.closures ?? []).filter(({ id }) => fastened?.includes(id)).map((
      { left: a, right: b },
    ) => [a, b]),
    held: new Set([...topology.particles.keys()].filter((draw) => heights.has(topology.particles[draw]!))),
    gap,
    apart: 2 * fabric.thickness,
  });
  // Moving the laid cloth clear must not erase a placement wholly inside the wearer.
  const buried: Set<string> = new Set(topology.panels);
  if (skin)
    for (const [draw, id] of topology.panels.entries()) {
      if (!buried.has(id)) continue;
      const first: number = 3 * draw;
      if (
        skin([placed[first]!, placed[first + 1]!, placed[first + 2]!]).gap >=
        0
      )
        buried.delete(id);
    }
  // The wearer and all finished layers stand still through sewing and settling.
  const solids = raiseObstacles(obstacles, measured, deviation);
  const open: IOpenGarment = openGarmentSeams(
    topology,
    cut.density ?? fabric.density,
    pattern,
  );
  const panels: ReturnType<typeof prepareGarmentPanels> = prepareGarmentPanels(
    pattern,
  );
  let seam: string | undefined;
  let clearanceMoves: string = "";
  let seamMoves: string = "";
  let openCrossings: string = "";
  let joinedCrossings: string = "";
  return { success: true, value: { draw, hang, finish } };

  function hang(
    drawing: ReturnType<IGarmentWear["draw"]>,
  ): ReturnType<typeof settleGarment> {
    if (drawing) report(drawing);
    const drawn = drawing?.value ?? placed;
    const start: Float64Array = closeGarmentSeams(
      topology,
      drawn,
      open.weights,
    );
    // Only a missed seam needs the strain on both sides of the join.
    // Clearing moves the joined points in place. Settling reads them unchanged.
    if (seam !== undefined) {
      const sewn = measureGarmentExtension(topology, panels, start);
      seam += `, ${sewn.extension} immediately after joining`;
      seamMoves = describeMoves("joining", sewn, drawn, start, topology);
    }
    let joinedFirst: number = 0;
    const joined = freeGarmentStart(
      topology,
      start,
      surfaces,
      fabric.thickness,
      gap,
      (count): void => {
        joinedFirst = count;
      },
    );
    tellCrossed(topology, joined, "where it begins to hang");
    if (seam !== undefined) {
      seam +=
        `, ${measureGarmentExtension(topology, panels, start).extension} after clearing the joined cloth`;
      joinedCrossings = `${joinedFirst} to ${joined.length}`;
    }
    const settled: ReturnType<typeof settleGarment> = settleGarment(
      cut,
      topology,
      fabric,
      start,
      solids,
      levels,
      { ties: listGarmentTies(topology, fastened) },
      gravity ?? AutoMovieGeometryGravity.down(),
      moves.weight,
      stretch,
      measured,
      panels,
    );
    return settled;
  }

  function finish(
    settled: ReturnType<typeof settleGarment>,
  ): ReturnType<IAutoMovieGarmentSolver["wear"]> {
    const positions: Float64Array = settled.value;
    const { extension, place, yarns } = measureGarmentExtension(
      topology,
      panels,
      positions,
    );
    if (seam !== undefined)
      tell("at", at, `${seam} and ${extension} after settling. ` +
        `After clearing the supports, untangling changed the number of edge piercings from ${openCrossings} in the open cloth ` +
        `and from ${joinedCrossings} in the joined cloth before settling.${clearanceMoves}${seamMoves}`);
    report(settled);
    if (extension > stretch)
      tell("stretch", support.stretch,
        `${place} must stretch by ${extension}${yarns} ${settled.rests ? "to fit" : "where it is. The cloth still moves there, so its fit is not known"}`);
    tellInside(positions);

    const value: IAutoMovieGarmentSolver.IWorn = { positions, extension };
    const beside = warnings.length ? { warnings } : {};
    return errors.length
      ? { success: false, value, errors, ...beside }
      : { success: true, value, ...beside };
  }

  /** Give each piece a start. One whose part the wearer does not state stands flat about it. */
  function placeAll(): IAutoMovieGarmentCut["placements"] {
    const all: Record<string, IAutoMovieGarmentCut.IPlacement> = {
      ...cut.placements,
    };
    for (const { id } of pattern.panels) {
      if (all[id]) continue;
      tell(
        `pieces[${id}].placement`,
        null,
        "a worn piece states where it stands. This one begins at the middle of its wearer",
      );
      all[id] =
        { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } };
    }
    for (const [id, placement] of Object.entries(all)) {
      if (placement.around === undefined) continue;
      if (
        hasRing(`pieces[${id}].placement.around`, placement.around, "The piece begins flat")
      )
        continue;
      const { around, within, ...flat } = placement;
      all[id] = flat;
    }
    return all;
  }

  /** Whether the wearer states a ring, with what is left out without it told. */
  function hasRing(axis: string, name: string, otherwise: string): boolean {
    // Even unnamed rings determine which surface belongs to a named one.
    if (!rings) {
      rings = new Map();
      for (const [other, ring] of Object.entries(wearer.rings ?? {})) {
        const prepared: AutoMovieGeometryGarmentPlacement.IGarmentRing | null = AutoMovieGeometryGarmentPlacement.prepareGarmentRing(ring);
        if (prepared) rings.set(other, prepared);
      }
    }
    if (rings.has(name)) return true;
    tell(
      axis,
      name,
      wearer.rings?.[name]
        ? `the wearer's ring "${name}" goes round no line. ${otherwise}`
        : `the wearer states no ring "${name}", only ${[...rings.keys()].join(", ") || "none at all"}. ${otherwise}`,
      "Name one of the wearer's rings, or state that ring on the wearer.",
    );
    return false;
  }

  /** Keep the findings in the order of the two solves, even if the joined cloth hangs without trouble. */
  function report(
    result: IAutoMovieStagingResult<Float64Array, Float64Array>,
  ): void {
    if (!result.success)
      for (const { kind, value, reason, fix } of result.errors)
        (kind === "undecided" ? warn : tell)("at", value, reason, fix);
    for (const { value, reason, fix } of result.warnings ??
      [])
      warn("at", value, reason, fix);
  }

  /** Draw the seams together before the weight acts, unless they meet already. */
  function draw(): ReturnType<IGarmentWear["draw"]> {
    if (!open.stitches.length) return null;
    // A corner keeps the greatest thickness of the faces that meet there.
    const full = measured.faces
      ? new Float64Array(topology.particles.length)
      : undefined;
    if (full)
      for (const [corner, row] of topology.indices.entries())
        full[row] =
          Math.max(full[row]!, measured.faces![Math.floor(corner / 3)]!);
    const thicknessAt = (a: number, b: number): number =>
      full ? full[a]! / 2 + full[b]! / 2 : measured.base;
    const tolerance: number = 2 * readGarmentNear(fabric.thickness);
    // An obstacle's clearance cannot excuse a wider opening at a seam.
    const limit = (a: number, b: number): number => Math.min(
      gap,
      thicknessAt(a, b) + tolerance,
    );
    const initial = measureGarmentOpening(
      open.topology,
      open.stitches,
      placed,
      limit,
    );
    if (!initial || initial.gap <= limit(...initial.pair)) return null;
    // The first clearance moves the laid panels in place. Retain their
    // start only when the stitches must draw distinct copies together.
    const laid: Float64Array = placed.slice();
    let first: number = 0;
    const cleared = freeGarmentStart(
      open.topology,
      placed,
      surfaces,
      fabric.thickness,
      gap,
      (count): void => {
        first = count;
      },
    );
    tellCrossed(open.topology, cleared, "before the seams are drawn together");
    const pins: readonly IGarmentLevel[] = levels.length
      ? levels.flatMap(({ particle, ...level }) =>
          open.copies[particle]!.map(
            (copy): IGarmentLevel => ({ ...level, particle: copy }),
          ),
        )
      : wrapped
        ? []
        : suspendGarment(
            topology,
            placed,
            open.copies,
            surfaces,
            near,
            surfaceClearances,
          );
    const drawing: IAutoMovieStagingResult<Float64Array, Float64Array> = settleGarment(
      cut,
      open.topology,
      fabric,
      placed,
      solids,
      pins,
      open.stitches,
      { x: 0, y: 0, z: 0 },
      moves.stitches,
      stretch,
      measured,
      panels,
    );
    const drawn: Float64Array = drawing.value;
    const widest = measureGarmentOpening(
      open.topology,
      open.stitches,
      drawn,
      thicknessAt,
    );
    if (widest && widest.gap > thicknessAt(...widest.pair) + tolerance) {
      const { place, yarns, extension } = measureGarmentExtension(
        open.topology,
        panels,
        drawn,
      );
      const original = measureGarmentExtension(open.topology, panels, laid);
      const before = measureGarmentExtension(open.topology, panels, placed);
      clearanceMoves =
        describeMoves("clearing the pieces", before, laid, placed, open.topology);
      openCrossings = `${first} to ${cleared.length}`;
      seam = `the seam at ${widest.place} is kept ${widest.gap} m apart, while ${place} stretches by ${extension}${yarns}. It is sewn over that gap. ` +
        `The ${wrapped ? "wrapped" : "flat"} placement began with a gap of ${initial.gap} m at ${initial.place}. ` +
        `The maximum extension was ${original.extension} at ${original.place} before clearing the pieces. ` +
        `It then peaked at ${before.place}, with ${pins.length} height constraints for drawing. ` +
        `The maximum extensions per flat metre were ${before.extension} before drawing the seams, ${extension} after drawing`;
    }
    return drawing;
  }

  /** Follow the same three corners across a step, even when joining has changed their particle numbers. */
  function describeMoves(
    step: string, peak: ReturnType<typeof measureGarmentExtension>,
    before: Float64Array, after: Float64Array, next: IAutoMovieGarmentTopology,
  ): string {
    if (!peak.corners.length || peak.extension === 0) return "";
    const changes = peak.corners.map((draw) => {
      const { x, y } = topology.flat[draw]!;
      const particle = next.particles[draw]!;
      const from = before.subarray(3 * draw, 3 * draw + 3);
      const to = after.subarray(3 * particle, 3 * particle + 3);
      return `vertex ${draw} at (${x}, ${y}) moved from (${from.join(", ")}) to (${to.join(", ")})`;
    });
    return ` At the peak after ${step}, ${peak.place}, in metres, ${changes.join(", ")}.`;
  }

  /** Tell in how many places the laid cloth crosses itself, and name the first by its two pieces. */
  function tellCrossed(
    sewn: IAutoMovieGarmentTopology,
    crossings: ReturnType<typeof freeGarmentStart>,
    when: string,
  ): void {
    if (!crossings.length) return;
    const place = (particle: number): string => {
      const vertex: number = sewn.particles.indexOf(particle);
      const { x, y } = sewn.flat[vertex]!;
      return `"${sewn.panels[vertex]}" at (${x.toFixed(3)}, ${y.toFixed(3)})`;
    };
    const [edge, , face] = crossings[0]!;
    warn(
      "at",
      at,
      `the laid cloth still crosses itself ${when}, in ${crossings.length} places, first ${place(edge!)} through ${place(face!)}`,
      "Place its pieces farther apart.",
    );
  }

  /** Tell which pieces lie in the wearer. */
  function tellInside(places: Float64Array): void {
    if (!skin) return;
    const counts: ReadonlyMap<string, number> = countGarmentInside(
      skin,
      open,
      places,
    );
    for (const { id } of pattern.panels) {
      const inside: number = counts.get(id) ?? 0;
      if (inside)
        tell(`pieces[${id}].placement`, placements[id], `the piece lies inside the body with ${inside} of its vertices`);
      else if (buried.has(id))
        tell(`pieces[${id}].placement`, placements[id], "the piece began entirely inside the body and was moved out");
    }
  }
}
