import {
  AutoMovieGeometryMath,
  AutoMovieGeometryModel,
  AutoMovieGeometryRefusalOperations,
  AutoMovieGeometrySeparationOperations,
  type IAutoMovieGeometryModelSweep,
} from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieRigForm,
} from "@automovie/interface";

import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ISweepMeeting } from "./ISweepMeeting";
import type { ISweepPair } from "./ISweepPair";
import { SWEEP_GAP } from "./SWEEP_GAP";
import { difference } from "./difference";
import { rate } from "./rate";
import { stepTo } from "./stepTo";

type ISweepMoment = IAutoMovieGeometryModelSweep.IMoment;

interface IQueueEntry {
  readonly order: number;
  readonly pair: ISweepPair;
  phase: number;
  probes: number;
  witnessed?: true;
}

interface IPieceJointRate {
  readonly id: string;
  readonly slide: number;
  readonly turn: number;
  readonly offset: number;
}

/**
 * Find the first contact of any solids on any chain of joints.
 *
 * Bound travel by absolute slide rates, angular rates times pivot reach and
 * form travel. A gap interval proves a witness by its upper endpoint and
 * licenses a step only by its lower endpoint.
 *
 * @reference Mirtich, Impulse-based Dynamic Simulation of Rigid Body Systems, 1996:
 *   conservative advancement
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): conservative advancement, the method alone
 * @param moments The coordinate rows, with the original law for nonlinear motion.
 * @param pairs The pairs in the order in which simultaneous contacts are preferred.
 * @param obstacles What the pairs name, where it stands. One that no pair names may be null.
 * @param exactLimit The incumbent box entry, including a tie at phase one.
 * @param changing The form of each part whose shape changes on the way. Its pairs name no solid.
 * @param initial The base pose when it also describes phase zero.
 */
export function advanceSweep(
  record: IAutoMovieGeometryModelSweep,
  moments: readonly ISweepMoment[], pairs: readonly ISweepPair[], obstacles: readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[],
  exactLimit: number | undefined, changing: ReadonlyMap<number, IAutoMovieRigForm>,
  initial?: IAutoMovieGeometryModelSweep.IPose,
): ISweepMeeting | null {
  type Joint = IAutoMovieModelProducts.IJoint;
  const limit = exactLimit ?? 1;
  const motion = moments[0]!.motion;
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const against: readonly AutoMovieGeometrySeparationOperations.ISeparationCore[] = obstacles.filter((core) => core !== null);
  // Size the shared workspace from the placements the first probes will use.
  let last: IScene = { phase: 0, posed: initial ?? record.pose(moments[0]!.state), solids: new Map() };
  let trialScene: IScene | undefined;
  const rigid: AutoMovieGeometrySeparationOperations.ISeparationCore[] = [];
  for (const { part } of pairs) {
    if (changing.has(part) || last.solids.has(part)) continue;
    const placed: readonly AutoMovieGeometrySeparationOperations.IPlacedCore[] = last.posed.cores(part);
    last.solids.set(part, { placed });
    for (const { core } of placed) rigid.push(core);
  }
  const work: AutoMovieGeometrySeparationOperations.ISeparationWorkspace | undefined = rigid.length
    ? AutoMovieGeometrySeparationOperations.createSeparationWorkspace([...rigid, ...against])
    : undefined;
  const found: AutoMovieGeometrySeparationOperations.ISeparation = AutoMovieGeometrySeparationOperations.createSeparation();
  /** The moving joints above each joint, from the base outwards, itself included. */
  const chains: Map<string, readonly Joint[]> = new Map();
  /** The joints and channels that change on the way. */
  const moving: ReadonlySet<string> = new Set(
    Object.entries(moments[0]!.state).flatMap(([id, row]) =>
      (motion?.rates.get(id) ?? 0) > 0 ||
      moments.some(({ state }) => state[id]!.some((value, i) => value !== row[i])) ? [id] : []),
  );
  const axisLengths: Map<string, readonly number[]> = new Map();
  interface IPath {
    readonly size: number;
    readonly units: number;
    readonly atRest: boolean;
  }
  const paths = new Map<string, IPath>();
  for (const joint of record.joints) {
    const above: readonly Joint[] = (joint.parent !== null &&
      chains.get(joint.parent)) ||
      [];
    const moves: boolean = moving.has(joint.id);
    chains.set(joint.id, moves ? [...above, joint] : above);
    const parent = joint.parent === null ? undefined : paths.get(joint.parent);
    const { x, y, z } = joint.rest.translation;
    let size = upperSum(parent?.size ?? 0, upperSum(Math.abs(x), upperSum(Math.abs(y), Math.abs(z))));
    let units = upperSum(parent?.units ?? 0, 1);
    let atRest = parent?.atRest ?? true;
    for (const [i, axis] of joint.axes.entries()) {
      const home = axis.home ?? 0;
      const start = record.start[joint.id]![i]!;
      atRest &&= start === home;
      let extent = Math.abs(home);
      for (const moment of moments) extent = Math.max(extent, Math.abs(moment.state[joint.id]![i]!));
      const speed = motion?.rates.get(joint.id);
      if (speed !== undefined && speed < Infinity) extent = upperSum(extent, upperProduct(speed, 0.5));
      units = upperSum(units, 1);
      if (axis.unit === "deg") units = upperSum(units, upperProduct(extent, 1 / 32));
      else size = upperSum(size, upperProduct(2, extent));
    }
    paths.set(joint.id, { size, units, atRest });
    if (moves) {
      axisLengths.set(
        joint.id,
        joint.axes.map(({ direction }) =>
          upperSum(upperSum(Math.abs(direction.x), Math.abs(direction.y)), Math.abs(direction.z))),
      );
    }
  }

  const pieceJointCache: Map<string, IPieceJointRate>[] = [];
  const formRates: Map<IAutoMovieRigForm, number>[] = [];
  const pieceChainCache: Map<string, readonly IPieceJointRate[]>[] = [];

  // Binary min-heap ordered by (phase, order) for O(log P) priority updates.
  const heap: IQueueEntry[] = pairs.map((pair, order) => ({ order, pair, phase: 0, probes: 0 }));
  while (heap.length > 0) {
    const next = heap[0]!;
    const { pair, phase } = next;
    if (phase > limit) break;
    if (next.witnessed) return { pair, phase, certain: true };
    if (++next.probes > MAX_ADVANCES) return { pair, phase, certain: false };
    let step: ReturnType<typeof advance>;
    try {
      step = advance(pair, phase);
    } catch (error) {
      if (!(error instanceof AutoMovieGeometryRefusalOperations.SolverRefusal) &&
          !(error instanceof RangeError)) throw error;
      return { pair, phase, certain: false };
    }
    // The first terminal entry in (phase, drawing, obstacle) order wins.
    if (step.met && step.phase === phase) return { pair, phase, certain: step.certain };
    if (phase >= limit || step.phase > limit) popMin();
    else if (!(step.phase > phase)) return { pair, phase, certain: false };
    else {
      if (step.met) next.witnessed = true;
      next.phase = step.phase;
      siftDown(0);
    }
  }
  return null;

  function less(a: IQueueEntry, b: IQueueEntry): boolean {
    return a.phase < b.phase || (a.phase === b.phase && a.order < b.order);
  }

  function popMin(): void {
    const tail: IQueueEntry = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = tail;
      siftDown(0);
    }
  }

  function siftDown(index: number): void {
    const count: number = heap.length;
    let i: number = index;
    const item: IQueueEntry = heap[i]!;
    for (;;) {
      const left: number = (i << 1) + 1;
      if (left >= count) break;
      const right: number = left + 1;
      const smallest: number =
        right < count && less(heap[right]!, heap[left]!) ? right : left;
      if (!less(heap[smallest]!, item)) break;
      heap[i] = heap[smallest]!;
      i = smallest;
    }
    heap[i] = item;
  }

  interface IScene {
    readonly phase: number;
    readonly posed: IAutoMovieGeometryModelSweep.IPose;
    readonly solids: Map<number, IPosedPart>;
  }

  /** The solids of one part at a phase and the workspace that fits their faces. */
  interface IPosedPart {
    readonly placed: readonly AutoMovieGeometrySeparationOperations.IPlacedCore[];
    /** Changing shapes need their own workspace. Fixed shapes share one. */
    readonly room?: AutoMovieGeometrySeparationOperations.ISeparationWorkspace;
  }

  /** The model at one phase. Pairs that wait for the same phase share it. */
  function scene(phase: number, k: number): IScene {
    if (last.phase === phase) return last;
    if (trialScene?.phase === phase) {
      last = trialScene;
      return last;
    }
    const a: ISweepMoment = moments[k]!;
    const b: ISweepMoment = moments[k + 1]!;
    const share: number = (phase - a.phase) / (b.phase - a.phase);
    const state: IAutoMovieModelReader.IState = share === 0 ? a.state : share === 1 ? b.state
      : motion ? motion.at(phase)
      : Object.fromEntries(Object.entries(a.state).map(([id, row]) =>
        [id, moving.has(id) ? row.map((value, i) => value * (1 - share) + b.state[id]![i]! * share) : row]));
    last = { phase, posed: record.pose(state), solids: new Map() };
    return last;
  }

  /** The piece that begins at or before a phase, and the last one at the end of the way. */
  function piece(phase: number): number {
    let lo: number = 0;
    let hi: number = moments.length - 2;
    while (lo < hi) {
      const mid: number = (lo + hi + 1) >>> 1;
      if (moments[mid]!.phase <= phase) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  function chainInfo(k: number, link: string): readonly IPieceJointRate[] {
    let byLink = pieceChainCache[k];
    if (!byLink) {
      byLink = new Map<string, readonly IPieceJointRate[]>();
      pieceChainCache[k] = byLink;
    }
    const cached = byLink.get(link);
    if (cached) return cached;
    let byJoint = pieceJointCache[k];
    if (!byJoint) {
      byJoint = new Map<string, IPieceJointRate>();
      pieceJointCache[k] = byJoint;
    }
    const a = moments[k]!;
    const b = moments[k + 1]!;
    const joints = chains.get(link)!.map((joint): IPieceJointRate => {
      const known = byJoint.get(joint.id);
      if (known) return known;
      const lengths = axisLengths.get(joint.id)!;
      let slide = 0;
      let turn = 0;
      let offset = 0;
      for (const [i, axis] of joint.axes.entries()) {
        const from = a.state[joint.id]![i]!;
        const to = b.state[joint.id]![i]!;
        const speed = motion?.rates.get(joint.id) ?? rate(from, to, a.phase, b.phase);
        if (axis.unit === "deg") {
          turn = upperSum(turn, upperProduct(speed, AutoMovieGeometryMath.adjacentFloat64(Math.PI / 180, true)));
        } else {
          slide = upperSum(slide, upperProduct(speed, lengths[i]!));
          // The posed joint is after every axis. A later slide, even a
          // held one, offsets the final frame from an earlier turn axis.
          if (turn) {
            const home = axis.home ?? 0;
            const extent = Math.max(difference(from, home), difference(to, home));
            offset = upperSum(offset, upperProduct(extent, lengths[i]!));
          }
        }
      }
      const info = { id: joint.id, slide, turn, offset };
      byJoint.set(joint.id, info);
      return info;
    });
    byLink.set(link, joints);
    return joints;
  }

  function placement({ posed, solids }: IScene, pair: ISweepPair): IPosedPart {
    let posedPart: IPosedPart | undefined = solids.get(pair.part);
    if (!posedPart) {
      const shapes: readonly AutoMovieGeometrySeparationOperations.IPlacedCore[] = posed.cores(pair.part);
      // A changed shape may have more faces than the one at the first moment.
      posedPart = changing.has(pair.part) ? {
        placed: shapes,
        room: AutoMovieGeometrySeparationOperations.createSeparationWorkspace([...shapes.map(({ core }) => core), ...against]),
      } : { placed: shapes };
      solids.set(pair.part, posedPart);
    }
    return posedPart;
  }

  /**
   * Enclose pose arithmetic separately from separation's error on the
   * supplied frames. A frame path uses rest composition, axis motion,
   * inverse rest and part placement. Each rotation applies two cross
   * products and each quaternion product has four terms per component.
   * Reserve 256 rounding units per stage, four stages per link or axis,
   * including normalization. An angle contributes its absolute magnitude
   * in radians as well (pi / 180 < 1 / 32). For n*u <= 1/2 the standard
   * gamma_n bound is at most 2*n*u. Beyond that, decline the bound.
   */
  function placementError(part: number, solid: AutoMovieGeometrySeparationOperations.IPlacedCore, phase: number, pivot = false): number {
    const source = record.parts[part]!;
    const path = Object.hasOwn(record.links, source.id) ? paths.get(record.links[source.id]!) : undefined;
    if (!pivot && !changing.has(part) && (!path || (phase === 0 && path.atRest))) return 0;
    const factor = upperProduct(upperSum(path?.units ?? 0, 2), 1024 * Number.EPSILON);
    if (!(factor <= 1)) return Infinity;
    let size = upperSum(path?.size ?? 0, solid.core.reach);
    const rest = source.transform?.translation;
    for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
      size = upperSum(size, Math.abs(rest?.[axis] ?? 0));
      size = upperSum(size, Math.abs(solid.place[i]!));
      size = upperSum(size, Math.abs(solid.core.centre[i]!));
    }
    return upperProduct(factor, Math.max(size, Number.MIN_VALUE / Number.EPSILON));
  }

  /** Read both bounds from one query. Refine an ambiguous polyhedral gap. */
  function measure(
    pair: ISweepPair, solid: AutoMovieGeometrySeparationOperations.IPlacedCore, room: AutoMovieGeometrySeparationOperations.ISeparationWorkspace,
    phase: number,
  ): { near: number; far: number } {
    const obstacle = obstacles[pair.obstacle]!;
    const threshold = pair.exact ? 0 : SWEEP_GAP;
    const error = placementError(pair.part, solid, phase);
    if (error === Infinity) return { near: -Infinity, far: Infinity };
    // An exact competing box can tie a sphere at the initial projected
    // distance. Resolve that distance before using it to order the pair.
    const rank = exactLimit !== undefined && phase === 0 && (solid.core.count === 1 || obstacle.count === 1);
    for (let pass = rank ? 1 : 0; pass <= 1; ++pass) {
      const refine = pass === 1;
      if (!AutoMovieGeometrySeparationOperations.separateCores(solid.core, solid.place, 0, obstacle, still, 0,
        Infinity, room, found, false, refine)) break;
      const lower = room.certified ? room.sphere.near : -upperSum(-found.distance, room.under);
      const higher = room.certified ? room.sphere.far : upperSum(found.distance, room.over);
      const near = -upperSum(-lower, error);
      const far = upperSum(higher, error);
      if (room.certified || refine || near > threshold || far <= threshold ||
          solid.core.disc || obstacle.disc) return { near, far };
    }
    return { near: -Infinity, far: Infinity };
  }

  function advance(
    pair: ISweepPair, phase: number,
  ): { met: boolean; certain: boolean; phase: number } {
    const k = piece(phase);
    const current = scene(phase, k);
    const form = changing.get(pair.part);
    const { placed, room } = placement(current, pair);
    const surface = form ? changeRate(form, k) : 0;
    const threshold = pair.exact ? 0 : SWEEP_GAP;
    let safe = moments[k + 1]!.phase;
    let trial = Math.min(safe, limit);
    const link = record.links[record.parts[pair.part]!.id];
    const direct = !motion && !form && phase === moments[k]!.phase &&
      link !== undefined && chains.has(link) && chainInfo(k, link).every((joint) => !joint.turn);
    let unresolved = !placed.length || (pair.shape !== null && !placed[pair.shape]);
    for (const [shape, solid] of placed.entries()) {
      if (pair.shape !== null && pair.shape !== shape) continue;
      const { near, far } = measure(pair, solid, room ?? work!, phase);
      if (far <= threshold) return { met: true, certain: true, phase };
      if (!(near > threshold)) unresolved = true;
      if (phase >= limit) continue;
      const speed = closing(pair.part, solid, current.posed, k, phase, surface);
      if (speed === 0) continue;
      safe = Math.min(safe, stepTo(phase, -upperSum(-near, threshold), speed));
      trial = Math.min(trial, stepTo(phase, near, speed, direct));
    }
    // A witness may use the full distance to physical intersection. A
    // failed probe can never advance past the shorter threshold exclusion.
    if (trial > phase && trial > safe && (direct || trial - phase > 2 * (safe - phase))) {
      trialScene = scene(trial, k);
      const probe = placement(trialScene, pair);
      last = current;
      for (const [shape, solid] of probe.placed.entries()) {
        if (pair.shape !== null && pair.shape !== shape) continue;
        if (measure(pair, solid, probe.room ?? work!, trial).far <= threshold)
          return { met: true, certain: true, phase: trial };
      }
    }
    if (unresolved || (phase < limit && !(safe > phase)))
      return { met: true, certain: false, phase };
    return { met: false, certain: true, phase: safe };
  }

  function changeRate(form: IAutoMovieRigForm, k: number): number {
    let byForm = formRates[k];
    if (!byForm) {
      byForm = new Map<IAutoMovieRigForm, number>();
      formRates[k] = byForm;
    }
    const known = byForm.get(form);
    if (known !== undefined) return known;
    const a = moments[k]!;
    const b = moments[k + 1]!;
    const from = a.state[form.channel]![0]!;
    const to = b.state[form.channel]![0]!;
    const speed = motion?.rates.get(form.channel) ?? rate(from, to, a.phase, b.phase);
    const least = motion ? -upperSum(-from, speed) : Math.min(from, to);
    const most = motion ? upperSum(from, speed) : Math.max(from, to);
    const result = speed === Infinity ? Infinity :
      AutoMovieGeometryModel.boundRigFormChange(form, least, most, speed);
    byForm.set(form, result);
    return result;
  }

  /** Bound the remaining surface speed from the leaf to the root. */
  function closing(
    part: number, solid: AutoMovieGeometrySeparationOperations.IPlacedCore, posed: IScene["posed"],
    k: number, phase: number, surface: number,
  ): number {
    const id = record.parts[part]!.id;
    if (!Object.hasOwn(record.links, id)) return surface;
    const joints = chainInfo(k, record.links[id]!);
    const left = difference(moments[k + 1]!.phase, phase);
    let speed = surface;
    for (let j = joints.length - 1; j >= 0; --j) {
      const joint = joints[j]!;
      speed = upperSum(speed, joint.slide);
      if (!joint.turn) continue;
      if (joint.turn === Infinity || speed === Infinity) return Infinity;
      const pivot = posed.joint(joint.id).translation;
      let reach = upperSum(solid.core.reach, joint.offset);
      for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
        reach = upperSum(reach, Math.abs(solid.core.centre[i]!));
        reach = upperSum(reach, difference(solid.place[i]!, pivot[axis]));
      }
      reach = upperSum(reach, upperProduct(speed, left));
      reach = upperSum(reach, upperProduct(2, placementError(part, solid, phase, true)));
      speed = upperSum(speed, upperProduct(joint.turn, reach));
    }
    return speed;
  }
}

/** Exhaustion is an undecided interval. It never certifies clearance. */
const MAX_ADVANCES: number = 65536;
