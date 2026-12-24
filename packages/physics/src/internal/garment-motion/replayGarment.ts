import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieConstraintError,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import type { IClothParent } from "../cloth-cut/IClothParent";
import { expandClothParents } from "../cloth-cut/expandClothParents";
import { partClothLips } from "../cloth-cut/partClothLips";
import { pickClothIslands } from "../cloth-cut/pickClothIslands";
import { prepareClothBlades } from "../cloth-cut/prepareClothBlades";
import { prepareClothCut } from "../cloth-cut/prepareClothCut";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import { GARMENT_STITCH } from "../garment-newton/GARMENT_STITCH";
import type { IGarmentPin } from "../garment-newton/IGarmentPin";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { tieGarmentParticles } from "../garment-newton/tieGarmentParticles";
import { GARMENT_ACTIVATION } from "../garment-wear/GARMENT_ACTIVATION";
import { measureGarmentEdges } from "../garment-wear/measureGarmentEdges";
import { placementError } from "../inspection/placementError";
import { readSoftRims } from "../soft-body-topology/readSoftRims";
import { mixWindStreams } from "../wind/mixWindStreams";
import { prepareWindField } from "../wind/prepareWindField";
import { prepareGarmentBodies } from "./prepareGarmentBodies";
import { prepareGarmentRun } from "./prepareGarmentRun";
import { prepareGarmentSleep } from "./prepareGarmentSleep";
import { prepareGarmentSurfaces } from "./prepareGarmentSurfaces";

/**
 * Lead a fitted garment to the entry pose, then integrate it over the boundaries.
 *
 * The body goes to its entry pose while the cloth's velocities are forgotten, the
 * pre-roll that every cloth simulation of an animated body begins with. Each step is
 * divided so that no surface travels farther than one edge of the cloth in a part of it,
 * which keeps the linear contact constraints close to the surfaces they stand for.
 *
 * The cloth moves in world coordinates, where a wearer that turns or brakes needs no
 * apparent forces: the cloth keeps its own velocity, and the body moves under it.
 */
export function replayGarment(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  worn: Motion.IWorn,
  below: readonly Motion.ILayer[] = [],
): IAutoMovieResult<Motion.IHistory, IAutoMovieConstraintError, null> {
  const { fabric, solids, approach, frames: poses, cuts = [] } = worn;
  const { solver } = domain;
  const { rims, errors } = readSoftRims(domain);
  const reject = (path: string, value: unknown, expected: string): void => {
    errors.push(placementError(path, value, expected));
  };
  const refuse = (): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> => ({
    success: false,
    value: null,
    errors,
  });
  if (!boundaries.length || boundaries.length - 1 > solver.maxSteps)
    reject("boundaries", boundaries.length, "step zero through the final admitted step");
  if (poses.length !== boundaries.length)
    reject("worn.frames", poses.length, "one pose of the wearer per boundary");
  if (!approach.length)
    reject("worn.approach", 0, "at least the pose of the wearer at step zero");
  for (const row of [...approach, ...poses])
    if (row.length !== solids.length) {
      reject("worn.solids", row.length, "one frame per solid in every pose");
      break;
    }
  const { skin } = worn;
  if (
    skin &&
    (skin.approach.length !== approach.length ||
    skin.frames.length !== poses.length)
  )
    reject("worn.skin", [skin.approach.length, skin.frames.length], "the skin in every approach pose and boundary");
  if (domain.rest.length !== 3 * worn.topology.masses.length)
    reject("rest", domain.rest.length, "three coordinates per particle of the sewn cloth");
  for (const { id, history } of below)
    if (
      history.approach.length !== approach.length ||
      history.frames.length < boundaries.length
    )
      reject("below[" + id + "]", [history.approach.length, history.frames.length],
        "a garment solved over the same approach poses and boundaries");
  for (const cut of cuts)
    if (
      cut.type === "line" &&
      !(cut.points.length > 1 &&
      cut.start < cut.end &&
      worn.topology.panels.includes(cut.panel))
    )
      reject("worn.cuts[" + cut.id + "]", cut, "a line of two points or more on a panel, begun before it ends");
    else if (cut.type === "blade" && cut.edges.length < boundaries.length)
      reject("worn.cuts[" + cut.id + "]", cut.edges.length, "one place of the edge per boundary");
  const { aerodynamics } = worn;
  const wind = aerodynamics && prepareWindField(aerodynamics.wind);
  if (wind && !wind.success)
    reject("worn.aerodynamics.wind." + wind.axis, wind.value, wind.fix);
  for (
    const name of
    ["wind","aerodynamics", "pressure", "skin", "tethers", "cuffHandoff"] as const
  )
    if (domain[name as keyof typeof domain])
      reject(name, domain[name as keyof typeof domain], "a load that a worn garment has a law for");
  if (errors.length) return refuse();

  let topology: IAutoMovieGarmentTopology = worn.topology;
  let positions: Float64Array = Float64Array.from(domain.rest);
  let velocities: Float64Array = new Float64Array(positions.length);
  const spacing: number = meanEdge(
    domain.indices,
    measureGarmentEdges(topology),
  );
  const beside = prepareGarmentSurfaces(
    domain,
    boundaries,
    worn,
    positions,
    spacing,
    below,
  );
  if (!beside.success) return beside;
  const { surfaces, bodies: spans, at } = beside.value;

  let way: number = 0;
  let last: Float64Array = at(poses[0]!, 0);
  for (let step: number = 1; step < poses.length; ++step) {
    const next: Float64Array = at(poses[step]!, step);
    way = Math.max(way, travel(last, next));
    last = next;
  }
  const parts: number = Math.max(1, Math.ceil(way / spacing));
  const interval: number = solver.fixedStepDuration / parts;
  const field = wind?.success
    ? mixWindStreams(wind.value, aerodynamics!.streams ?? [])
    : undefined;
  const bodies = prepareGarmentBodies(
    field ? spans : [],
    aerodynamics?.shelter ?? 0,
  );
  /** Coordinates of the surfaces that meet the cloth, before those that only the air meets. */
  const borders: number = surfaces.reduce(
    (sum, { positions: xyz }) => sum + xyz.length,
    0,
  );
  let current: Float64Array = at(approach[0]!, 0, 0);
  for (
    let k: number = 0, from: number = 0;
    k < surfaces.length;
    from += surfaces[k++]!.positions.length
  )
    current.set(surfaces[k]!.positions, from);

  let sleep: ReturnType<typeof prepareGarmentSleep> | null = null;
  let running: IRun | null = null;
  /** Set the cloth that is awake in motion from where it lies now. Return whether its fabric admits that. */
  function launch(): boolean {
    const awake = pickClothIslands(
      topology,
      (particle) => !sleep?.asleep(particle),
    );
    const own: readonly number[] = awake.particles;
    const pressure: number = running?.run.pressure() ?? 0;
    running = null;
    if (!own.length) return true;
    let from: number = 0;
    const obstacles: IGarmentObstacle[] = surfaces.map(
      ({ positions: xyz, indices, clearance }) => ({
        indices,
        clearance,
        positions: current.slice(from, from += xyz.length),
      }),
    );
    if (own.length < topology.masses.length) {
      const still = pickClothIslands(topology, (particle) =>
        sleep!.asleep(particle),
      );
      obstacles.push({
        positions: pick(positions, still.particles),
        clearance: fabric.thickness,
        indices: still.topology.indices.map(
          (draw) => still.topology.particles[draw]!,
        ),
      });
    }
    const run = prepareGarmentRun({
      topology: awake.topology,
      worn,
      surfaces: obstacles,
      start: pick(positions, own),
      velocities: pick(velocities, own),
      gravity: solver.gravity,
      friction: domain.contact?.friction ?? 0,
      interval,
      steps: STEPS,
      ...(field && { air: { aerodynamics: aerodynamics!, field, bodies, pressure } }),
    });
    if (!run.success) {
      for (const { path, value, reason } of run.errors)
        reject("worn." + path, value, reason);
      return false;
    }
    running =
      { run: run.value, own, slots: new Map(own.map((particle, slot) => [particle, slot])) };
    return true;
  }
  if (!launch()) return refuse();
  const place = (particle: number): IAutoMovieVector3 =>
    ({
      x: positions[3 * particle]!,
      y: positions[3 * particle + 1]!,
      z: positions[3 * particle + 2]!,
    });

  /** Anchors that never move are not in the samples. */
  const fixed: [number, IAutoMovieVector3][] = domain.anchors.flatMap(
    ({ particle, position, binding }) =>
      position && !binding
        ? [[particle, position] as [number, IAutoMovieVector3]]
        : [],
  );
  const held = (step: number): Map<number, IAutoMovieVector3> => new Map([
    ...fixed,
    ...boundaries[step]!.anchors.map((
      { particle, position },
    ): [number, IAutoMovieVector3] => [particle, position]),
  ]);
  /** The wearer's own anchors, which go with its frames before step zero too. */
  const bound = domain.anchors.flatMap(({ particle, binding }) => {
    if (binding?.kind !== "actor-bone" || binding.actor !== worn.wearer)
      return [];
    const solid: number = solids.findIndex(({ id }) => id === binding.bone);
    return solid < 0 ? [] : [{ particle, solid, offset: binding.offset }];
  });
  let pins: Map<number, IAutoMovieVector3> = new Map();
  /** Carry the surfaces and the pins to their next places. Return why the cloth stays behind. */
  function carry(
    to: Float64Array,
    next: Map<number, IAutoMovieVector3>,
    count: number,
    step: number,
    resting: boolean,
    read?: (particle: number, force: IAutoMovieVector3) => void,
  ): string | null {
    const { run, own, slots } = running!;
    const { motion } = run;
    const from: Float64Array = current;
    const joins = boundaries[step]!.joins ?? [];
    for (const { left, right, width } of joins)
      if (width !== undefined && V.distance(place(left), place(right)) > width)
        return `the joined particles ${left} and ${right} within ${width} m of each other`;
    const terms: readonly IGarmentTerm[] = [
      ...(joins.length ? [tieGarmentParticles(motion.positions,
        joins.map(({ left, right }): [number, number] => [slots.get(left)!, slots.get(right)!]),
        () => interval * interval * GARMENT_STITCH)] : []),
      ...run.terms,
    ];
    // A particle that was free until now starts where it is.
    const rows = Array.from(next).flatMap(([particle, position]) => {
      const slot: number | undefined = slots.get(particle);
      return slot === undefined
        ? []
        : [
            {
              particle,
              slot,
              position,
              before: pins.get(particle) ?? place(particle),
            },
          ];
    });
    const goal: Float64Array = new Float64Array(to.length);
    for (let i: number = 1; i <= count; ++i) {
      const ratio: number = i / count;
      for (let k: number = 0; k < to.length; ++k)
        goal[k] = i === count ? to[k]! : from[k]! + ratio * (to[k]! - from[k]!);
      motion.goal.set(goal.subarray(0, borders));
      const row: IGarmentPin[] = rows.map(({ slot, before, position }) => ({
        particle: slot,
        position: V.addScaled(V.scale(before, 1 - ratio), position, ratio),
      }));
      bodies.place(goal, resting ? null : interval);
      // The air of step zero holds during the approach.
      run.begin(resting ? 0 : (step - 1 + ratio) * solver.fixedStepDuration);
      const result = motion.advance({ pins: row, resting, terms });
      if (!result.done)
        return `a step that converges, unlike part ${i} of ${count} after ${result.iterations} Newton steps, ` +
          `the last taking ${result.share} of ${result.speed} m/s` + (result.strain > result.stretch
            ? `, with a face stretched by ${result.strain} where ${result.stretch} is allowed` : "");
      if (!resting && solver.drag)
        for (let k: number = 0; k < motion.velocities.length; ++k)
          motion.velocities[k]! /= 1 + interval * solver.drag;
      for (const [slot, pin] of row.entries())
        read?.(rows[slot]!.particle, motion.reaction(pin));
    }
    for (const [slot, particle] of own.entries())
      for (let axis: number = 0; axis < 3; ++axis) {
        positions[3 * particle + axis] = motion.positions[3 * slot + axis]!;
        velocities[3 * particle + axis] = motion.velocities[3 * slot + axis]!;
      }
    pins = next;
    current = to;
    return null;
  }
  const parted = (to: Float64Array): number => Math.max(
    1,
    Math.ceil(travel(current, to) / spacing),
  );

  const entry: Map<number, IAutoMovieVector3> = held(0);
  const origins: Map<number, IAutoMovieVector3> = new Map(
    Array.from(entry.keys(), (particle) => [particle, place(particle)]),
  );
  const led: Float64Array[] = [];
  for (const [i, pose] of approach.entries()) {
    // Others hold the cloth from step zero on, and draw it there meanwhile.
    const ratio: number = approach.length > 1 ? i / (approach.length - 1) : 1;
    const next: Map<number, IAutoMovieVector3> = new Map(Array.from(entry, (
      [particle, position],
    ) =>
      [particle, V.addScaled(V.scale(origins.get(particle)!, 1 - ratio), position, ratio)]));
    for (const { particle, solid, offset } of bound)
      if (entry.has(particle))
        next.set(particle, Rigid.preparePoint(pose[solid]!)(offset));
    const to: Float64Array = at(pose, 0, i);
    const failure: string | null = carry(to, next, parted(to), 0, true);
    if (failure) {
      reject("worn.approach[" + i + "]", i, failure);
      return refuse();
    }
    led.push(positions.slice());
  }

  if (poses.length > 1 && solids.length) {
    velocities =
      follow(positions, poses[0]![0]!, poses[1]![0]!, solver.fixedStepDuration);
    running!.run.motion.velocities.set(velocities);
  }
  const cutter = cuts.length ? prepareClothCut(topology, fabric.density) : null;
  const blades = cutter && prepareClothBlades(cuts, cutter, spacing);
  const origin: IClothParent[] = [];
  const doze = (): ReturnType<typeof prepareGarmentSleep> => prepareGarmentSleep({
    topology, fastened: worn.fastened, surfaces: listFaces(surfaces),
    reach: Math.max(fabric.thickness, ...surfaces.map(({ clearance }) => clearance)) + GARMENT_ACTIVATION,
  });
  if (!field) sleep = doze();

  const hands: Map<number, string> = new Map();
  for (const { binding, particle } of domain.anchors)
    if (
      binding?.kind === "actor-bone" &&
      (binding.bone === "rightHand" ||
      binding.bone === "leftHand")
    )
      hands.set(particle, binding.bone + "/" + binding.actor);
  /** What each hand's particles bore in the last step that moved them. */
  const borne: Map<number, IAutoMovieVector3> = new Map();
  const frames: Float64Array[] = [positions.slice()];
  const forces: Map<string, IAutoMovieVector3>[] = [new Map()];
  for (let step: number = 1; step < boundaries.length; ++step) {
    const to: Float64Array = at(poses[step]!, step);
    const next: Map<number, IAutoMovieVector3> = held(step);
    let relaunch: boolean = false;
    blades?.lead(step, step * solver.fixedStepDuration, topology, positions);
    if (cutter?.changed()) {
      const cut = cutter.open();
      topology = cut.topology;
      positions = expandClothParents(positions, 3, cut.parents);
      velocities = expandClothParents(velocities, 3, cut.parents);
      partClothLips(
        positions,
        cut.lips,
        (fabric.thickness + GARMENT_ACTIVATION) / 2,
      );
      origin.push(...cut.parents);
      // The pieces are others now, and all of them are awake.
      if (sleep) sleep = doze();
      relaunch = true;
    }
    if (sleep) {
      const moved: number[] = boundaries[step]!.joins?.flatMap((
        { left, right },
      ) => [left, right]) ??
        [];
      for (const [particle, { x, y, z }] of next) {
        const before: IAutoMovieVector3 | undefined = pins.get(particle);
        if (!before || before.x !== x || before.y !== y || before.z !== z)
          moved.push(particle);
      }
      for (const particle of pins.keys())
        if (!next.has(particle)) moved.push(particle);
      if (
        sleep.disturb({ positions, velocities, from: current, to, moved, seconds: solver.fixedStepDuration })
      )
        relaunch = true;
    }
    if (relaunch && !launch()) return refuse();

    if (running) {
      for (const particle of hands.keys())
        if (
        !next.has(particle) ||
        running.slots.has(particle)
      )
        borne.delete(particle);
      const failure: string | null = carry(to, next, parts, step, false, (
        particle,
        force,
      ) => {
        // The hand bears the reverse of what holds the cloth.
        if (hands.has(particle))
          borne.set(particle, V.addScaled(borne.get(particle) ?? { x: 0, y: 0, z: 0 }, force, -1 / parts));
      });
      if (failure) {
        reject("boundaries[" + step + "]", step, failure);
        return refuse();
      }
    } else current = to;
    frames.push(positions.slice());
    const total: Map<string, IAutoMovieVector3> = new Map();
    for (const [particle, force] of borne) {
      const hand: string = hands.get(particle)!;
      total.set(hand, V.add(total.get(hand) ?? { x: 0, y: 0, z: 0 }, force));
    }
    forces.push(total);
    if (sleep?.observe(positions, solver.fixedStepDuration)) {
      for (let k: number = 0; k < velocities.length; ++k)
        if (
        sleep.asleep(Math.floor(k / 3))
      )
        velocities[k] = 0;
      if (!launch()) return refuse();
    }
  }
  for (const id of blades?.missed() ??
    [])
    reject("worn.cuts[" + id + "]", id, "a cut that meets the cloth");
  if (errors.length) return refuse();
  if (!cutter)
    return { success: true, value: { approach: led, frames, forces, rims } };

  /** Read a pose of the cloth on all the particles that it has in the end. */
  const complete = (row: ArrayLike<number>, width: number): Float64Array =>
    expandClothParents(
      row,
      width,
      origin.slice(row.length / width - worn.topology.masses.length),
    );
  const whole: IAutoMovieMotionIndexedCloth = {
    ...domain,
    rest: Array.from(complete(domain.rest, 3)),
    mass: [...topology.masses],
    indices: topology.indices.map((draw) => topology.particles[draw]!),
    ...(domain.uvs && { uvs: Array.from(complete(domain.uvs, 2)) }),
  };
  const named = readSoftRims(whole);
  return {
    success: true,
    value: {
      approach: led.map((row) => complete(row, 3)),
      frames: frames.map((row) => complete(row, 3)),
      forces,
      rims: named.rims,
      cut: { topology, domain: whole },
    },
  };
}

/** Newton steps that one step may take, as many as a garment may take to be worn. */
const STEPS: number = 1000;

/** A cloth in motion, or null while all of it sleeps. */
interface IRun {
  readonly run: (ReturnType<typeof prepareGarmentRun> & { success: true })["value"];
  /** Particle of the whole cloth for each one in motion, and the other way round. */
  readonly own: readonly number[];
  readonly slots: ReadonlyMap<number, number>;
}

function meanEdge(
  indices: readonly number[],
  length: (a: number, b: number) => number,
): number {
  let sum: number = 0;
  for (let i: number = 0; i < indices.length; ++i)
    sum += length(indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!);
  return sum / indices.length;
}

/** The longest way of a vertex between two places of the surfaces. */
function travel(from: Float64Array, to: Float64Array): number {
  let most: number = 0;
  for (let i: number = 0; i < from.length; i += 3)
    most =
      Math.max(most, Math.hypot(to[i]! - from[i]!, to[i + 1]! - from[i + 1]!, to[i + 2]! - from[i + 2]!));
  return most;
}

/** Take some particles out of a row of coordinates. */
function pick(row: Float64Array, particles: readonly number[]): Float64Array {
  const values: Float64Array = new Float64Array(3 * particles.length);
  for (const [slot, particle] of particles.entries())
    for (let axis: number = 0; axis < 3; ++axis)
      values[3 * slot +
      axis] = row[3 * particle +
      axis]!;
  return values;
}

/** Vertices of the faces of all surfaces, in one count. */
function listFaces(surfaces: readonly IGarmentObstacle[]): number[] {
  let from: number = 0;
  return surfaces.flatMap(({ indices, positions }) => {
    const shift: number = from;
    from += positions.length / 3;
    return Array.from(indices, (i) => i + shift);
  });
}

/** Velocity of each point that goes with a solid from one frame to the next. */
function follow(
  positions: Float64Array,
  from: Frame,
  to: Frame,
  seconds: number,
): Float64Array {
  const place = Rigid.preparePoint(
    Rigid.prepareCompose(to)(Rigid.inverse(from)),
  );
  const velocities: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < positions.length; i += 3) {
    const { x, y, z } = place({
      x: positions[i]!,
      y: positions[i + 1]!,
      z: positions[i + 2]!,
    });
    velocities[i] = (x - positions[i]!) / seconds;
    velocities[i + 1] = (y - positions[i + 1]!) / seconds;
    velocities[i + 2] = (z - positions[i + 2]!) / seconds;
  }
  return velocities;
}
