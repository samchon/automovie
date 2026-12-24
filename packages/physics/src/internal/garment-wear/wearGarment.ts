import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSupport,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";
import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { adoptGarmentErrors } from "../garment-cut/adoptGarmentErrors";
import { createGarmentError } from "../garment-cut/createGarmentError";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import type { IGarmentLevel } from "../garment-newton/IGarmentLevel";
import { listGarmentTies } from "../garment-newton/listGarmentTies";
import { minimizeGarment } from "../garment-newton/minimizeGarment";
import { GARMENT_ACTIVATION } from "./GARMENT_ACTIVATION";
import { GARMENT_TUBE_JOINTS } from "./GARMENT_TUBE_JOINTS";
import type { IOpenGarment } from "./IOpenGarment";
import { closeGarmentSeams } from "./closeGarmentSeams";
import { findMisplacedOverlays } from "./findMisplacedOverlays";
import { levelGarment } from "./levelGarment";
import { measureGarmentEdges } from "./measureGarmentEdges";
import { measureGarmentExtension } from "./measureGarmentExtension";
import { measureGarmentOpening } from "./measureGarmentOpening";
import { openGarmentSeams } from "./openGarmentSeams";
import { placeGarment } from "./placeGarment";
import { prepareGarmentClearance } from "./prepareGarmentClearance";
import { suspendGarment } from "./suspendGarment";
import { wearerContainsAnyPoint } from "./wearerContainsAnyPoint";
import { wrapGarment } from "./wrapGarment";

/**
 * Sew a cut garment around its support and let it come to rest there.
 *
 * A cloth whose pieces all name the part of the body they go around starts wrapped,
 * with its seams joined. Any other stands flat about the body, stitches draw its
 * seams together before the weight acts, and the vertices join once the cloth rests
 * so. The solver starts and stays without contact, so the cloth cannot pass through
 * the body or itself.
 *
 * @param under Garments that already lie at rest below this one, each a fixed
 *   surface to it.
 * @reference GarmentCode d449629979 (MIT), `pygarment/meshgen/boxmeshgen.py` and
 *   `garment.py`: flat pieces about the body, drawn together before the weight acts.
 * @reference Codim-IPC 9c6cbe3a (Apache-2.0), `Projects/FEMShell/5_garments.py`: the
 *   pieces stay apart and stitches close the seams.
 * @reference GarmentCode-XL, arXiv 2610.15582: a settled garment is a fixed collider
 *   for the layers above it.
 */
export function wearGarment(
  cut: IAutoMovieGarmentCut,
  support: IAutoMovieGarmentSupport,
  left: IAutoMovieVector3,
  under: readonly IGarmentObstacle[] = [],
): IAutoMovieResult<{ positions: Float64Array; extension: number }, IAutoMovieArchetypeError, null> {
  const { topology, pattern } = cut;
  const { wearer, fabric, clearance, stretch, at, fastened } = support;
  const errors: IAutoMovieArchetypeError[] = [];
  const reject = (axis: string, value: unknown, reason: string): void => {
    errors.push(createGarmentError(cut, axis, value, reason));
  };
  if (!topology)
    reject("density", cut.density, "the pieces are cut and never sewn");
  else if (fabric.density !== cut.density)
    reject("fabric.density", fabric.density, `the garment was cut from ${cut.density} kg/m²`);
  for (const { id } of pattern.panels)
    if (!cut.placements[id])
      reject(`pieces[${id}].placement`, null, "a worn piece states where it stands");
  for (const [id, { around }] of Object.entries(cut.placements))
    for (const joint of around ? GARMENT_TUBE_JOINTS[around] : [])
      if (!wearer.joints[joint])
        reject(`pieces[${id}].placement.around`, around, `the wearer has no joint ${joint}`);
  if (clearance < fabric.thickness / 2)
    reject("clearance", clearance, "the cloth's middle lies half its thickness off the skin");
  if (stretch < 0)
    reject("stretch", stretch, "a stretch limit is not negative");
  if (cut.closures.length && !fastened)
    reject("fastened", null, `the garment closes at ${cut.closures.map(({ id }) => id).join(", ")}, so its wearer states which are shut`);
  for (const id of fastened ?? [])
    if (!cut.closures.some((closure) => closure.id === id))
      reject("fastened", id, "a shut closure is one of the cut's");
  if (!topology || errors.length)
    return { success: false, value: null, errors };

  const limit = { stretch, activation: GARMENT_ACTIVATION };
  const prepared = prepareGarmentFabric(topology, pattern, fabric, limit);
  if (!prepared.success) return refuse(prepared.errors);
  const { unresolvedFaces } = prepared.value;
  if (unresolvedFaces.length) {
    // Such a face would fold at no cost.
    reject(
      "spacing",
      unresolvedFaces,
      "the vertices stand too far apart to bend every face",
    );
    return { success: false, value: null, errors };
  }
  const levels: readonly IGarmentLevel[] = levelGarment(cut, topology, at.y);
  const open: IOpenGarment = openGarmentSeams(topology, fabric.density);
  const pieces = prepareGarmentFabric(open.topology, pattern, fabric, limit);
  if (!pieces.success) return refuse(pieces.errors);
  const placed: Float64Array = placeGarment(topology, cut.placements, at, left);
  for (
    const { id, side, above, below } of
    findMisplacedOverlays(topology, placed)
  )
    reject(`pieces[${topology.panels[above[0]!]!}].placement`, side,
      `overlay ${id} lies on the ${side} face of ${topology.panels[below[0]!]!}, and the piece does not start on that side`);
  if (errors.length) return { success: false, value: null, errors };
  wrapGarment({
    topology,
    cut,
    wearer,
    under,
    at,
    left,
    placed,
    thickness: fabric.thickness,
    clearance,
  });
  // Float32 rounds each normal coordinate by at most 2^-24 of its
  // magnitude. Reserve both endpoints' displacement at the initial
  // scene scale in the potential only. The draw is still checked with
  // the exact requested clearance, even if particles leave this box.
  let scale = 0;
  for (const { positions } of [wearer, ...under, { positions: placed }])
    for (let i = 0; i < positions.length; ++i)
      scale = Math.max(scale, Math.abs(positions[i]!));
  const margin = 2 * Math.sqrt(3) * scale / (1 << 24);
  const obstacles = [{ positions: wearer.positions, indices: wearer.indices, clearance }, ...under]
    .map((one) => ({ ...one, clearance: one.clearance + margin }));
  // Contact keeps each particle on its side of the skin, so it starts outside.
  if (wearerContainsAnyPoint(wearer, placed)) {
    for (const { id } of pattern.panels) {
      const inside: string[] = topology.flat.flatMap(({ x, y }, i) => {
        const [px, py, pz] = placed.subarray(3 * i, 3 * i + 3);
        return topology.panels[i] === id && wearerContainsAnyPoint(wearer, [px!, py!, pz!])
          ? [
              `(${x.toFixed(3)}, ${y.toFixed(3)}) at (${px!.toFixed(3)}, ${py!.toFixed(3)}, ${pz!.toFixed(3)})`,
            ]
          : [];
      });
      if (inside.length)
        reject(`pieces[${id}].placement`, cut.placements[id],
          `the piece starts inside the body with ${inside.length} of its vertices, the first being ${inside[0]}`);
    }
    return { success: false, value: null, errors };
  }
  /** How long the last rest took, as a refusal names it. */
  let rested: string = "";
  let final: ReturnType<typeof measureGarmentExtension> | undefined;
  let previous = Infinity;
  // Pieces that are all wrapped already meet at their seams, so they are sewn from
  // the first step.
  const wrapped: boolean = pattern.panels.every(
    ({ id }) => cut.placements[id]!.around,
  );
  const drawn = wrapped
    ? { success: true as const, value: placed }
    : rest(
        open.topology,
        pieces.value.potential(),
        placed,
        levels.length
          ? levels.flatMap(({ particle, height }) =>
              open.copies[particle]!.map(
                (draw): IGarmentLevel => ({ particle: draw, height }),
              ),
            )
          : suspendGarment(topology, placed),
        open.stitches,
      );
  if (!drawn.success) return drawn;
  const worn = rest(
    topology,
    prepared.value.potential(),
    closeGarmentSeams(topology, drawn.value),
    levels,
  );
  if (!worn.success) return worn;
  const { extension, place, yarns } = final ??
    measureGarmentExtension(topology, pattern, worn.value);
  if (extension <= stretch)
    return { success: true, value: { positions: worn.value, extension } };
  reject(
    "stretch",
    stretch,
    `${place} must stretch by ${extension}${yarns} to fit${rested}`,
  );
  return { success: false, value: null, errors };

  /** Let a cloth, sewn or still in pieces, come to rest from a start clear of everything. */
  function rest(
    cloth: IAutoMovieGarmentTopology,
    potential: Fabric.IPotential,
    start: Float64Array,
    levels: readonly IGarmentLevel[],
    stitches?: IOpenGarment["stitches"],
  ): IAutoMovieResult<Float64Array, IAutoMovieArchetypeError, null> {
    const { masses } = cloth;
    const count: number = masses.length;
    const indices: number[] = cloth.indices.map((i) => cloth.particles[i]!);
    const clear = prepareGarmentClearance({
      support,
      under,
      indices,
      count,
      ...(stitches ? { sewn: topology!.particles } : {}),
    });
    if (!clear.success) return refuse(clear.errors);
    const contacts = prepareGarmentContacts({
      count,
      held: new Set(),
      indices,
      obstacles,
      rest: measureGarmentEdges(cloth),
      thickness: fabric.thickness + margin,
      activation: GARMENT_ACTIVATION,
      ...(stitches ? { sewn: topology!.particles } : {}),
    });
    contacts.positions.set(start);
    const pose: Float64Array = contacts.positions.subarray(0, 3 * count);
    const before = clear.value(pose);
    if (before) {
      if (!stitches) return refuse(before);
      for (const { value } of before) {
        const { kind, pair, clothFace, otherFace, gap } = value as Contact.IWitness;
        const piece = (face: number): string => topology!.panels[cloth.indices[3 *
          face]!]!;
        const id: string = piece(clothFace);
        const other: string = pair === "wearer"
          ? "the body"
          : piece(otherFace) === id
            ? "itself"
            : `"${piece(otherFace)}"`;
        const triangle = (face: number): string => cloth.indices.slice(3 * face, 3 * face + 3)
          .map((i) => {
            const { x, y } = cloth.flat[i]!;
            return "(" + x + "," + y + ")";
          }).join(" ");
        const witness = pair === "self"
          ? triangle(otherFace)
          : "body face " + otherFace;
        reject(
          `pieces[${id}].placement`,
          cut.placements[id],
          `the piece starts against ${other} (${kind}, gap ${gap} m): ${triangle(clothFace)} against ${witness}`,
        );
      }
      return { success: false, value: null, errors };
    }
    const result = minimizeGarment({
      potential,
      contacts,
      masses,
      held: new Set(),
      weight: Gravity.STANDARD,
      activation: GARMENT_ACTIVATION,
      offset: Math.max(clearance, fabric.thickness, ...under.map((one) => one.clearance)) + margin,
      acceleration: 0,
      steps: STEPS,
      levels,
      wrapped: wrapped && !stitches,
      stitches,
      ties: listGarmentTies(cloth, fastened),
      refine: stitches ? undefined : (positions): boolean => {
        final = measureGarmentExtension(cloth, pattern, positions);
        if (final.extension > stretch && final.extension < previous) {
          potential.hold(positions);
          previous = final.extension;
          final = undefined;
          return true;
        }
        return false;
      },
      close: (positions): Float64Array => {
        const joined: Float64Array = closeGarmentSeams(topology!, positions);
        return Float64Array.from(positions, (_, i) =>
          joined[3 * topology!.particles[Math.floor(i / 3)]! + i % 3]!);
      },
    });
    rested =
      ` after ${result.steps} steps and ${result.iterations} Newton steps`;
    if (!result.settled) {
      reject("at", at, `the cloth does not come to rest there within ${result.steps} steps ` +
        `and ${result.iterations} Newton steps, the last taking ${result.share} of ${result.speed} m/s`);
      return { success: false, value: null, errors };
    }
    if (!result.closed) {
      // The cloth lies at rest in its pieces, pulled tight over something.
      const { extension, place, yarns } = measureGarmentExtension(
        cloth,
        pattern,
        pose,
      );
      const opening = measureGarmentOpening(cloth, stitches ?? [], pose);
      // Where the pieces were placed, so that a seam held apart by a limb can
      // be told from one placed across it.
      const point = (p: IAutoMovieVector3 | null | undefined): string =>
        p
          ? `(${p.x.toFixed(3)}, ${p.y.toFixed(3)}, ${p.z.toFixed(3)})`
          : "none";
      const { leftUpperLeg, rightUpperLeg } = wearer.joints;
      // Where its copies started and came to rest tells a seam placed across
      // a limb from one drawn around it on the way.
      const vertex = (p: ArrayLike<number>, i: number): string => point({
        x: p[3 * i]!,
        y: p[3 * i + 1]!,
        z: p[3 * i + 2]!,
      });
      const open: string = (opening
        ? `; its seam at ${opening.place} stays ${opening.gap} m apart, its copies placed at ` +
          `${vertex(start, opening.pair[0])} and ${vertex(start, opening.pair[1])} and resting at ` +
          `${vertex(pose, opening.pair[0])} and ${vertex(pose, opening.pair[1])}`
        : "") + rested + `; placed at ${point(at)} with its left toward ${point(left)}` +
        ` between hips ${point(leftUpperLeg)} and ${point(rightUpperLeg)}`;
      if (extension > stretch)
        reject("stretch", stretch, `${place} must stretch by ${extension}${yarns} before its seams meet${open}`);
      else reject("at", at, `the body keeps the seams from meeting${open}`);
      return { success: false, value: null, errors };
    }
    // Joined copies touch each other until they are one particle.
    const after = stitches ? null : clear.value(pose);
    return after ? refuse(after) : { success: true, value: pose.slice() };
  }
  function refuse(
    sources: readonly IAutoMovieGeometryError[],
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return {
      success: false,
      value: null,
      errors: adoptGarmentErrors(cut.name, sources),
    };
  }
}

/** The forty seconds of the source's `max_sim_steps` in the solver's steps. */
const STEPS: number = 1000;
