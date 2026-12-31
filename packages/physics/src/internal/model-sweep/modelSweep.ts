import {
  AutoMovieGeometryRefusalOperations,
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryModelSweep,
} from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieModelSweepSample,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigForm,
  IAutoMovieTransform,
} from "@automovie/interface";

import { upperSum } from "../clearance/upperSum";
import type { ISweepPair } from "./ISweepPair";
import { SWEEP_GAP } from "./SWEEP_GAP";
import { advanceSweep } from "./advanceSweep";
import { difference } from "./difference";
import { sweepSeparated } from "./sweepSeparated";

/**
 * Find the first contact on the way between two states. Boxes that one hinge or slide
 * carries are solved exactly. Every other solid, chain of joints, bent transmission and
 * part whose shape a channel changes, and each pair whose exact roots cannot be told apart, is advanced by its gap.
 *
 * An end past its stop is told and swept as asked. An obstacle that cannot be read and a
 * moving part without a collider are told and left out.
 */
export function modelSweep(
  record: IAutoMovieGeometryModelSweep,
): IAutoMovieModelSweepSample {
  type ISweepRoot = AutoMovieGeometrySeparationOperations.ISweepRoot;
  type Overlaps = ReturnType<typeof AutoMovieGeometrySeparationOperations.prepareBoxOverlaps>;
  type Sweep = (
    moving: IAutoMoviePhysicalShapeBox, obstacle: IAutoMoviePhysicalShapeBox, limit: ISweepRoot | null,
  ) => ISweepRoot | null;
  const { start, end } = record;
  /** The box around each readable obstacle, with its place in the request. */
  const obstacles: (readonly [number, IAutoMoviePhysicalShapeBox])[] = [];
  for (const [i, read] of record.obstacles.entries())
    if (read) obstacles.push([i, read.box]);
  const clear: IAutoMovieModelSweepSample = {
    type: "sweep",
    phase: null,
    part: null,
  };
  if (!obstacles.length) return clear;

  const moments: readonly IAutoMovieGeometryModelSweep.IMoment[] = record.pieces();
  const motion = moments[0]!.motion;
  // A table that bends inside the way, and a drive that is no straight line, leave no
  // coordinate affine from one end to the other.
  const bent: boolean = motion !== undefined || moments.length > 2 ||
    record.drives.some((id) => start[id]?.[0] !== end[id]?.[0]);
  const fixed: Record<string, readonly number[]> = Object.create(null);
  /** The one joint that carries each link, or null for a link that several joints or axes move. */
  const carriers: Map<string, string | null> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const driven: IAutoMovieModelProducts.IJoint[] = [];
  const held: Set<string> = new Set();
  let moves: boolean = false;
  let startsAtBase: boolean = true;
  for (const joint of record.joints) {
    const { id, parent, rest } = joint;
    const carrier: string | null | undefined = parent === null
      ? undefined
      : carriers.get(parent);
    const row: readonly number[] = start[id]!;
    const changed: boolean = (motion?.rates.get(id) ?? 0) > 0 || moments.some((moment) =>
      moment.state[id]!.some((value, i) => value !== row[i]),
    );
    moves ||= changed;
    if (changed) {
      const single: boolean = !bent &&
        carrier === undefined &&
        joint.axes.length === 1;
      carriers.set(id, single ? id : null);
      if (single) driven.push(joint);
    } else if (carrier !== undefined) carriers.set(id, carrier);
    const home: readonly number[] = joint.axes.map((axis) => axis.home ?? 0);
    fixed[id] = changed ? home : row;
    if (changed && row.some((value, i) => value !== home[i])) startsAtBase = false;
    if (
      (parent !== null &&
      held.has(parent)) ||
      (!changed &&
      row.some((value, i) => value !== home[i]))
    )
      held.add(id);
    frames.set(id, parent === null ? rest : AutoMovieGeometryTransform.compose(frames.get(parent)!, rest));
  }
  // A channel that stays keeps the shape that it gives, also away from rest.
  for (const id of Object.keys(start)) if (!Object.hasOwn(fixed, id)) fixed[id] = start[id]!;
  /** The form of each part whose shape changes on the way, by its place in the drawing order. */
  const changing: Map<number, IAutoMovieRigForm> = new Map();
  const formOf: Map<string, IAutoMovieRigForm> = new Map();
  for (const { form } of record.forms) {
    const value: number = start[form.channel]![0]!;
    if ((motion?.rates.get(form.channel) ?? 0) > 0 ||
        moments.some((moment) => moment.state[form.channel]![0] !== value))
      for (const id of form.replace) formOf.set(id, form);
  }
  if (formOf.size)
    for (const [index, { id }] of record.parts.entries()) {
      const form: IAutoMovieRigForm | undefined = formOf.get(id);
      if (form && Object.hasOwn(record.solids, id) && record.solids[id]!.length) changing.set(index, form);
    }
  if (!moves && !changing.size) return clear;
  // Remove just the variable coordinates. A fixed descendant then rides
  // its ancestor rigidly and a stationary support has no carrier at all.
  // Without affine projections the initial pose already supplies the collider list.
  const base: IAutoMovieGeometryModelSweep.IPose = record.pose(bent ? start : fixed);
  const sweeps: Map<string, Sweep> = new Map();
  const padded = new Map<number, IAutoMoviePhysicalShapeBox>();
  for (const { id, axes } of driven) {
    if (held.has(id)) continue;
    const frame: IAutoMovieTransform = frames.get(id)!;
    const axis: IAutoMovieModelProducts.IAxis = axes[0]!;
    // The frame stands at rest, so the travel counts from there.
    const home: number = axis.home ?? 0;
    const a: number = start[id]![0]! - home;
    const b: number = end[id]![0]! - home;
    // An inexact home subtraction must retain its pose allowance.
    if (!exactOffset(start[id]![0]!, home, a) || !exactOffset(end[id]![0]!, home, b)) continue;
    const travel = Math.max(difference(start[id]![0]!, home), difference(end[id]![0]!, home));
    let exact: Overlaps | undefined;
    sweeps.set(id, (moving, obstacle, limit): ISweepRoot | null => {
      if (sweepSeparated(moving, obstacle, axis.unit === "deg" ? frame.translation : null,
        axis.direction, travel))
        return null;
      exact ??= AutoMovieGeometrySeparationOperations.prepareBoxOverlaps(frame, axis, a, b);
      return exact(moving, obstacle, limit).next().value;
    });
  }

  let first: ISweepRoot | null = null;
  let winner: number = -1;
  const every: ISweepPair[] = [];
  /** Pairs that need the advance, with the first moment at which their enclosing boxes meet. */
  const pending: [ISweepPair, ISweepRoot | null][] = [];
  for (const [index, part] of record.parts.entries()) {
    if (changing.has(index)) {
      // No box root holds while the box itself changes, so its gap is advanced.
      for (const [i] of obstacles) {
        const pair: ISweepPair = { part: index, shape: null, obstacle: i };
        every.push(pair);
        pending.push([pair, null]);
      }
      continue;
    }
    if (!Object.hasOwn(record.links, part.id)) continue;
    const carrier: string | null | undefined = carriers.get(
      record.links[part.id]!,
    );
    if (carrier === undefined) continue;
    const shapes: readonly IAutoMoviePhysicalShape[] =
      base.shapes(index);
    if (!shapes.length) {
      record.tell(
        "reference",
        ["parts", index],
        `The moving part ${part.id} has no collider, so nothing is swept for it.`,
        part.id,
      );
      continue;
    }
    const sweep: Sweep | undefined = carrier === null || held.has(record.links[part.id]!)
      ? undefined
      : sweeps.get(carrier);
    for (const [k, shape] of shapes.entries()) {
      const box: IAutoMoviePhysicalShapeBox | undefined = sweep &&
        attempt(() => AutoMovieGeometrySeparationOperations.sweepEnclosure(shape));
      for (const [i, obstacle] of obstacles) {
        const exactPair = shape.kind === "box" && record.obstacles[i]!.solid.kind === "box";
        const pair: ISweepPair = { part: index, shape: k, obstacle: i,
          ...(exactPair && carrier !== null ? { exact: true as const } : {}) };
        every.push(pair);
        const entry: ISweepRoot | null | undefined = sweep && box
          ? attempt(() => sweep(box, exactPair ? obstacle : enclosure(i, obstacle), first))
          : undefined;
        if (entry === null) continue;
        if (
          !entry ||
          shape.kind !== "box" ||
          record.obstacles[i]!.solid.kind !== "box"
        ) {
          pending.push([pair, entry ?? null]);
          continue;
        }
        const order: number | undefined = first
          ? attempt(() => AutoMovieGeometrySeparationOperations.compareSweepRoots(entry, first!))
          : -1;
        // Advance the unresolved challenger against the incumbent's phase.
        if (order === undefined) pending.push([pair, null]);
        else if (order < 0) {
          first = entry;
          winner = index;
        }
      }
    }
  }
  const phase: number | null | undefined = first &&
    attempt(() => AutoMovieGeometrySeparationOperations.sweepFraction(first!));
  const exact: { phase: number; part: number } | null = typeof phase === "number"
    ? { phase, part: winner }
    : null;
  // A pair whose boxes meet no earlier than the first exact contact cannot come before it.
  const rest: ISweepPair[] = phase === undefined ? every : pending.filter((
    [pair, entry],
  ) => {
    if (!entry || !first) return true;
    const order: number | undefined = attempt(() => AutoMovieGeometrySeparationOperations.compareSweepRoots(entry, first!));
    return order === undefined || order < 0 || (order === 0 && pair.part < winner);
  }).map(([pair]) => pair);
  const met = rest.length
    ? advanceSweep(
        record,
        moments,
        rest,
        placeObstacles(rest),
        exact?.phase,
        changing,
        bent || startsAtBase ? base : undefined,
      )
    : null;
  if (
    !met ||
    exact && exact.part < met.pair.part && met.phase === exact.phase
  )
    return exact ? { type: "sweep", phase: exact.phase, part: record.parts[exact.part]!.id } : clear;
  const part: string = record.parts[met.pair.part]!.id;
  if (!met.certain) record.tell("uncertain", ["obstacles", met.pair.obstacle],
    `The distance of ${part} to ${record.obstacles[met.pair.obstacle]!.solid.id} cannot be decided at phase ${met.phase}, which is taken as their contact.`,
    part);
  return { type: "sweep", phase: met.phase, part };

  /** Prepare the obstacles that these pairs name. */
  function placeObstacles(
    pairs: readonly ISweepPair[],
  ): readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[] {
    const named: Set<number> = new Set(pairs.map(({ obstacle }) => obstacle));
    return record.obstacles.map((obstacle, i) =>
      obstacle && named.has(i) ? AutoMovieGeometrySeparationOperations.prepareSeparationCore(obstacle.solid) : null,
    );
  }

  /** A local cube of this half width contains the contact ball in any orientation. */
  function enclosure(i: number, box: IAutoMoviePhysicalShapeBox): IAutoMoviePhysicalShapeBox {
    const prior = padded.get(i);
    if (prior) return prior;
    const { x, y, z } = box.halfExtents;
    const halfExtents = { x: upperSum(x, SWEEP_GAP), y: upperSum(y, SWEEP_GAP), z: upperSum(z, SWEEP_GAP) };
    if (Math.max(halfExtents.x, halfExtents.y, halfExtents.z) === Infinity)
      throw new RangeError("No finite enclosure for the contact gap");
    const result = { ...box, halfExtents };
    padded.set(i, result);
    return result;
  }

  function exactOffset(value: number, home: number, offset: number): boolean {
    return (Math.abs(value) >= Math.abs(home)
      ? (value - offset) - home : (-home - offset) + value) === 0;
  }

  /** Read an exact answer, or nothing where the arithmetic cannot certify one. */
  function attempt<Value>(read: () => Value): Value | undefined {
    try {
      return read();
    } catch (error) {
      if (!(error instanceof RangeError) &&
          !(error instanceof AutoMovieGeometryRefusalOperations.SolverRefusal)) throw error;
      return undefined;
    }
  }
}
