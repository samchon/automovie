import { AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import { GARMENT_STITCH } from "../garment-newton/GARMENT_STITCH";
import type { IGarmentPin } from "../garment-newton/IGarmentPin";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { tieGarmentParticles } from "../garment-newton/tieGarmentParticles";
import { GARMENT_ACTIVATION } from "../garment-wear/GARMENT_ACTIVATION";
import { measureGarmentEdges } from "../garment-wear/measureGarmentEdges";
import { placementError } from "../inspection/placementError";
import { readSoftRims } from "../soft-body-topology/readSoftRims";
import { prepareWindField } from "../wind/prepareWindField";
import { prepareGarmentMotion } from "./prepareGarmentMotion";
import { prepareGarmentSurfaces } from "./prepareGarmentSurfaces";
import { prepareGarmentWind } from "./prepareGarmentWind";

/** Newton steps that one step may take, as many as a garment may take to be worn. */
const STEPS: number = 1000;

/**
 * Lead a fitted garment to the entry pose, then integrate it over the boundaries.
 *
 * The body grows and walks to its entry pose while the cloth's velocities are forgotten,
 * the pre-roll that every cloth simulation of an animated body begins with. Each step is
 * divided so that no surface travels farther than one edge of the cloth in a part of it,
 * which keeps the linear contact constraints close to the surfaces they stand for.
 */
export function replayGarment(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  worn: Motion.IWorn,
  below: readonly Motion.ILayer[] = [],
): IAutoMovieResult<Motion.IHistory, IAutoMovieConstraintError, null> {
  const { topology, fabric, solids, approach, frames: poses } = worn;
  const { solver } = domain;
  const { rims, errors } = readSoftRims(domain);
  const reject = (path: string, value: unknown, expected: string): void => {
    errors.push(placementError(path, value, expected));
  };
  if (!boundaries.length || boundaries.length - 1 > solver.maxSteps)
    reject("boundaries", boundaries.length, "step zero through the final admitted step");
  if (poses.length !== boundaries.length)
    reject("worn.frames", poses.length, "one pose of the wearer per boundary");
  if (!approach.length) reject("worn.approach", 0, "at least the pose of the wearer at step zero");
  for (const row of [...approach, ...poses])
    if (row.length !== solids.length) {
      reject("worn.solids", row.length, "one frame per solid in every pose");
      break;
    }
  if (domain.rest.length !== 3 * topology.masses.length)
    reject("rest", domain.rest.length, "three coordinates per particle of the sewn cloth");
  for (const { id, history } of below)
    if (history.approach.length !== approach.length || history.frames.length < boundaries.length)
      reject("below[" + id + "]", [history.approach.length, history.frames.length],
        "a garment solved over the same approach poses and boundaries");
  const { aerodynamics } = worn;
  const wind = aerodynamics && prepareWindField(aerodynamics.wind);
  if (wind && !wind.success) reject("worn.aerodynamics.wind." + wind.axis, wind.value, wind.fix);
  for (const name of ["wind","aerodynamics", "pressure", "skin", "tethers", "cuffHandoff"] as const)
    if (domain[name as keyof typeof domain]) reject(name, domain[name as keyof typeof domain], "a load that a worn garment has a law for");
  const prepared = prepareGarmentFabric(topology, worn.pattern, fabric, {
    stretch: worn.stretch, activation: GARMENT_ACTIVATION,
  });
  if (!prepared.success) for (const { path, value, reason } of prepared.errors) reject("worn." + path, value, reason);
  if (!prepared.success || errors.length) return { success: false, value: null, errors };

  const start: Float64Array = Float64Array.from(domain.rest);
  const spacing: number = meanEdge(domain.indices, measureGarmentEdges(topology));
  const beside = prepareGarmentSurfaces(domain, boundaries, worn, start, spacing, below);
  if (!beside.success) return beside;
  const { surfaces, at } = beside.value;

  let way: number = 0;
  let last: Float64Array = at(poses[0]!, 0);
  for (let step: number = 1; step < poses.length; ++step) {
    const next: Float64Array = at(poses[step]!, step);
    way = Math.max(way, travel(last, next));
    last = next;
  }
  const parts: number = Math.max(1, Math.ceil(way / spacing));
  const interval: number = solver.fixedStepDuration / parts;
  const friction: number = domain.contact?.friction ?? 0;
  const motion = prepareGarmentMotion({
    topology, potential: prepared.value.potential(), fabric, start, surfaces,
    fastened: worn.fastened,
    gravity: solver.gravity, friction: () => friction, interval, steps: STEPS,
  });
  const breeze = aerodynamics && wind?.success ? prepareGarmentWind({
    indices: domain.indices, positions: motion.positions, velocities: motion.velocities,
    aerodynamics, field: wind.value, interval,
  }) : undefined;
  /** The loads of a step besides those of the cloth itself. */
  const loads = (step: number): IGarmentTerm[] => {
    const joins = boundaries[step]!.joins?.map(({ left, right }): [number, number] => [left, right]) ?? [];
    return [
      ...(joins.length ? [tieGarmentParticles(motion.positions, joins, () => interval * interval * GARMENT_STITCH)] : []),
      ...(breeze ? [breeze.term] : []),
    ];
  };
  const place = (particle: number): IAutoMovieVector3 => ({
    x: motion.positions[3 * particle]!, y: motion.positions[3 * particle + 1]!, z: motion.positions[3 * particle + 2]!,
  });

  /** Anchors that never move are not in the samples. */
  const fixed: [number, IAutoMovieVector3][] = domain.anchors.flatMap(({ particle, position, binding }) =>
    position && !binding ? [[particle, position] as [number, IAutoMovieVector3]] : []);
  const held = (step: number): Map<number, IAutoMovieVector3> => new Map([
    ...fixed,
    ...boundaries[step]!.anchors.map(({ particle, position }): [number, IAutoMovieVector3] => [particle, position]),
  ]);
  /** The wearer's own anchors, which go with its frames before step zero too. */
  const own = domain.anchors.flatMap(({ particle, binding }) => {
    if (binding?.kind !== "actor-bone" || binding.actor !== worn.wearer) return [];
    const solid: number = solids.findIndex(({ id }) => id === binding.bone);
    return solid < 0 ? [] : [{ particle, solid, offset: binding.offset }];
  });
  let pins: Map<number, IAutoMovieVector3> = new Map();
  /** Carry the surfaces and the pins to their next places. Return why the cloth stays behind. */
  function carry(
    from: Float64Array,
    to: Float64Array,
    next: Map<number, IAutoMovieVector3>,
    count: number,
    step: number,
    resting: boolean,
    read?: (pins: readonly IGarmentPin[]) => void,
  ): string | null {
    const terms: readonly IGarmentTerm[] = loads(step);
    for (const { left, right, width } of boundaries[step]!.joins ?? [])
      if (width !== undefined && V.distance(place(left), place(right)) > width)
        return `the joined particles ${left} and ${right} within ${width} m of each other`;
    // A particle that was free until now starts where it is.
    const before: Map<number, IAutoMovieVector3> = new Map(
      Array.from(next.keys(), (particle) => [particle, pins.get(particle) ?? place(particle)]));
    for (let i: number = 1; i <= count; ++i) {
      const ratio: number = i / count;
      for (let k: number = 0; k < to.length; ++k)
        motion.goal[k] = i === count ? to[k]! : from[k]! + ratio * (to[k]! - from[k]!);
      const row: IGarmentPin[] = Array.from(next, ([particle, position]) => ({
        particle, position: V.addScaled(V.scale(before.get(particle)!, 1 - ratio), position, ratio),
      }));
      // The air of step zero holds during the approach.
      breeze?.begin(resting ? 0 : (step - 1 + ratio) * solver.fixedStepDuration);
      const result = motion.advance({ pins: row, resting, terms });
      if (!result.done)
        return `a step that converges, unlike part ${i} of ${count} after ${result.iterations} Newton steps, ` +
          `the last taking ${result.share} of ${result.speed} m/s`;
      if (!resting && solver.drag)
        for (let k: number = 0; k < motion.velocities.length; ++k)
          motion.velocities[k]! /= 1 + interval * solver.drag;
      read?.(row);
    }
    pins = next;
    return null;
  }
  const parted = (from: Float64Array, to: Float64Array): number =>
    Math.max(1, Math.ceil(travel(from, to) / spacing));

  const entry: Map<number, IAutoMovieVector3> = held(0);
  const origins: Map<number, IAutoMovieVector3> = new Map(Array.from(entry.keys(), (particle) => [particle, place(particle)]));
  let current: Float64Array = Float64Array.from(surfaces.flatMap(({ positions }) => Array.from(positions)));
  const led: Float64Array[] = [];
  for (const [i, pose] of approach.entries()) {
    // Others hold the cloth from step zero on, and draw it there meanwhile.
    const ratio: number = approach.length > 1 ? i / (approach.length - 1) : 1;
    const next: Map<number, IAutoMovieVector3> = new Map(Array.from(entry, ([particle, position]) =>
      [particle, V.addScaled(V.scale(origins.get(particle)!, 1 - ratio), position, ratio)]));
    for (const { particle, solid, offset } of own)
      if (entry.has(particle)) next.set(particle, Rigid.preparePoint(pose[solid]!)(offset));
    const to: Float64Array = at(pose, 0, i);
    const failure: string | null = carry(current, to, next, parted(current, to), 0, true);
    if (failure) {
      reject("worn.approach[" + i + "]", i, failure);
      return { success: false, value: null, errors };
    }
    current = to;
    led.push(motion.positions.slice());
  }

  const hands: Map<number, string> = new Map();
  for (const { binding, particle } of domain.anchors)
    if (binding?.kind === "actor-bone" && (binding.bone === "rightHand" || binding.bone === "leftHand"))
      hands.set(particle, binding.bone + "/" + binding.actor);
  const frames: Float64Array[] = [motion.positions.slice()];
  const forces: Map<string, IAutoMovieVector3>[] = [new Map()];
  for (let step: number = 1; step < boundaries.length; ++step) {
    const total: Map<string, IAutoMovieVector3> = new Map();
    const to: Float64Array = at(poses[step]!, step);
    const failure: string | null = carry(current, to, held(step), parts, step, false, (row) => {
      for (const pin of row) {
        const hand: string | undefined = hands.get(pin.particle);
        // The hand bears the reverse of what holds the cloth.
        if (hand) total.set(hand, V.addScaled(total.get(hand) ?? { x: 0, y: 0, z: 0 }, motion.reaction(pin), -1 / parts));
      }
    });
    if (failure) {
      reject("boundaries[" + step + "]", step, failure);
      return { success: false, value: null, errors };
    }
    current = to;
    frames.push(motion.positions.slice());
    forces.push(total);
  }
  return { success: true, value: { approach: led, frames, forces, rims } };
}

function meanEdge(indices: readonly number[], length: (a: number, b: number) => number): number {
  let sum: number = 0;
  for (let i: number = 0; i < indices.length; ++i)
    sum += length(indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!);
  return sum / indices.length;
}

/** The longest way of a vertex between two places of the surfaces. */
function travel(from: Float64Array, to: Float64Array): number {
  let most: number = 0;
  for (let i: number = 0; i < from.length; i += 3)
    most = Math.max(most, Math.hypot(to[i]! - from[i]!, to[i + 1]! - from[i + 1]!, to[i + 2]! - from[i + 2]!));
  return most;
}
