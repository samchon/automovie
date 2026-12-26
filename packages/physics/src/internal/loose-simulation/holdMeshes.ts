import { turnVector } from "../influence/turnVector";
import type { IHoldPassCache } from "./IHoldPassCache";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import { gripEnd } from "./gripEnd";
import { isBorne } from "./isBorne";
import { loadEnd } from "./loadEnd";
import { measurePair } from "./measurePair";
import { moveRows } from "./moveRows";
import { multiplyTurns } from "./multiplyTurns";
import { readEnd } from "./readEnd";
import { readFrameTurn } from "./readFrameTurn";
import { readGrips } from "./readGrips";
import { readHold } from "./readHold";
import { readOpen } from "./readOpen";
import { readOpening } from "./readOpening";
import { readRows } from "./readRows";
import { readStrand } from "./readStrand";
import { readTurn } from "./readTurn";
import { yieldStrand } from "./yieldStrand";

const ZERO_MOMENT: readonly [number, number, number] = Object.freeze([0, 0, 0]);

/**
 * Keep both ends of the holds of sheets and volumes together in a small step, all directions of a hold at once.
 *
 * What turns the axes of a place on points moves these points, as in the system of cords and rigid bodies. A turn
 * gives way as little as a touch does, because points may not be able to follow all of it.
 *
 * A way through several places that is longer than its length pulls all of them with one force along it. While it is
 * shorter it does nothing.
 *
 * A tie keeps the rest distance along the current line of centres. Drawing two
 * surfaces to contact instead shortens only the gap outside their thickness.
 * The contact itself prevents compression.
 *
 * @reference [Müller et al.](https://matthias-research.github.io/pages/publications/posBasedDyn.pdf)
 *   distance constraint, equations 10 and 11.
 *
 * @param numbers The holds.
 * @param before The state at the begin of the step.
 * @param begin Its second.
 * @param second End of the step.
 */
export function holdMeshes(
  one: ILooseCase,
  sweep: ILooseSweep,
  numbers: readonly number[],
  before: ILooseState,
  begin: number,
  second: number,
  totals?: Float64Array,
  checkBreaks: boolean = true,
  cache?: IHoldPassCache,
): IHolding {
  const { jumped, bonds, give } = before;
  const loads: ILooseLoad[] = [];
  const parted: number[] = [];
  if (numbers.length === 0) return { loads, parted };
  const { places, states, lightness, forces, length } = sweep;
  const square: number = length * length;
  let nodes: { readonly points: readonly number[]; readonly rigids: readonly number[] } | null = null;
  for (let n: number = 0; n < numbers.length; ++n) {
    const hold: number = numbers[n]!;
    const spec = one.holds[hold]!;
    const { statement, a, b, over, directions, turns, rows, breaks } = spec;
    /** What brings both together where nothing before counts is no lasting pull. */
    function part(force: readonly number[], moment: readonly number[]): void {
      if (totals) {
        const at: number = 6 * hold;
        totals[at]! += force[0]!;
        totals[at + 1]! += force[1]!;
        totals[at + 2]! += force[2]!;
        totals[at + 3]! += moment[0]!;
        totals[at + 4]! += moment[1]!;
        totals[at + 5]! += moment[2]!;
      }
      if (checkBreaks && !jumped && !isBorne(breaks, force, moment)) parted.push(hold);
    }
    if (
      over === undefined &&
      !turns &&
      rows.length === 0 &&
      !a.made &&
      !a.site &&
      !a.along &&
      a.own === null &&
      a.rigid < 0 &&
      a.mover < 0 &&
      a.points.length === 1 &&
      a.weights[0] === 1
    ) {
      const pa: number = a.points[0]!;
      const la: number = lightness[pa]!;
      const a3: number = 3 * pa;
      if (
        !b.made &&
        !b.site &&
        !b.along &&
        b.own === null &&
        b.rigid < 0 &&
        b.mover < 0 &&
        b.points.length === 1 &&
        b.weights[0] === 1 &&
        directions.length === 9 &&
        directions[0] === 1 &&
        directions[1] === 0 &&
        directions[2] === 0 &&
        directions[3] === 0 &&
        directions[4] === 1 &&
        directions[5] === 0 &&
        directions[6] === 0 &&
        directions[7] === 0 &&
        directions[8] === 1
      ) {
        const pb: number = b.points[0]!;
        const lb: number = lightness[pb]!;
        const b3: number = 3 * pb;
        const denom: number = square * la + square * lb;
        if (denom > 0) {
          let fx: number;
          let fy: number;
          let fz: number;
          if (spec.gap === undefined) {
            let opening: readonly [number, number, number] | undefined = cache?.openings.get(hold);
            if (opening === undefined) {
              opening = readOpening(one, spec, before, begin, second);
              cache?.openings.set(hold, opening);
            }
            fx = (places[a3]! - opening[0] - places[b3]!) / denom;
            fy = (places[a3 + 1]! - opening[1] - places[b3 + 1]!) / denom;
            fz = (places[a3 + 2]! - opening[2] - places[b3 + 2]!) / denom;
          } else {
            const gap: number = measurePair(places, pa, pb);
            let target: number;
            if (spec.gap === "contact") {
              target = one.radii[pa]! + one.radii[pb]!;
              if (gap <= target) continue;
              const open: number = readOpen(spec, second);
              if (open > 0) {
                const remaining: number = Math.max(0, measurePair(before.places, pa, pb) - target);
                target += remaining * (open / readOpen(spec, begin));
                if (gap <= target) continue;
              }
            } else target = spec.gap;
            if (gap === target) continue;
            // Coincident ends retain their last direction if one is known.
            // Otherwise the unmet length remains visible to the residual check.
            const line: Float64Array = gap > 0 ? places : before.places;
            const distance: number = gap > 0 ? gap : measurePair(line, pa, pb);
            if (distance === 0) continue;
            const force: number = (gap - target) / denom / distance;
            fx = force * (line[a3]! - line[b3]!);
            fy = force * (line[a3 + 1]! - line[b3 + 1]!);
            fz = force * (line[a3 + 2]! - line[b3 + 2]!);
          }
          forces[a3]! -= fx;
          forces[a3 + 1]! -= fy;
          forces[a3 + 2]! -= fz;
          forces[b3]! += fx;
          forces[b3 + 1]! += fy;
          forces[b3 + 2]! += fz;
          const scaleA: number = square * la;
          const scaleB: number = square * lb;
          if (scaleA !== 0) {
            places[a3]! -= scaleA * fx;
            places[a3 + 1]! -= scaleA * fy;
            places[a3 + 2]! -= scaleA * fz;
          }
          if (scaleB !== 0) {
            places[b3]! += scaleB * fx;
            places[b3 + 1]! += scaleB * fy;
            places[b3 + 2]! += scaleB * fz;
          }
          if (totals || (checkBreaks && !jumped && breaks !== null))
            part([fx, fy, fz], ZERO_MOMENT);
        }
        continue;
      }
      if (
        !b.made &&
        !b.site &&
        !b.along &&
        b.rigid < 0 &&
        b.mover >= 0 &&
        b.points.length === 0 &&
        directions.length === 3
      ) {
        let opening = cache?.openings.get(hold);
        if (opening === undefined) {
          opening = readOpening(one, spec, before, begin, second);
          cache?.openings.set(hold, opening);
        }
        let target = cache?.targets.get(hold);
        if (target === undefined) {
          const far = readEnd(one, b, places, states, second);
          const ox: number = directions[0]!;
          const oy: number = directions[1]!;
          const oz: number = directions[2]!;
          const way = far.frame ? turnVector(far.frame, { x: ox, y: oy, z: oz }, 1) : [ox, oy, oz];
          const wx: number = way[0]!;
          const wy: number = way[1]!;
          const wz: number = way[2]!;
          target = {
            fx: far.place[0],
            fy: far.place[1],
            fz: far.place[2],
            wx,
            wy,
            wz,
            w2: wx * wx + wy * wy + wz * wz,
          };
          cache?.targets.set(hold, target);
        }
        const nx: number = places[a3]!;
        const ny: number = places[a3 + 1]!;
        const nz: number = places[a3 + 2]!;
        const miss: number =
          target.wx * (nx - opening[0] - target.fx) +
          target.wy * (ny - opening[1] - target.fy) +
          target.wz * (nz - opening[2] - target.fz);
        const denom: number = square * la * target.w2;
        const pull: number = denom > 0 ? miss / denom : 0;
        const fxForce: number = pull * target.wx;
        const fyForce: number = pull * target.wy;
        const fzForce: number = pull * target.wz;
        if (pull !== 0) {
          forces[a3]! -= fxForce;
          forces[a3 + 1]! -= fyForce;
          forces[a3 + 2]! -= fzForce;
          const scaleA: number = square * la;
          if (scaleA !== 0) {
            places[a3]! -= scaleA * fxForce;
            places[a3 + 1]! -= scaleA * fyForce;
            places[a3 + 2]! -= scaleA * fzForce;
          }
        }
        if (totals || (checkBreaks && !jumped && breaks !== null))
          part([fxForce, fyForce, fzForce], ZERO_MOMENT);
        loads.push({
          statement,
          mover: b.mover,
          rigid: -1,
          force: [fxForce, fyForce, fzForce],
          moment: [0, 0, 0],
          point: [nx, ny, nz],
        });
        continue;
      }
    }
    if (nodes === null) {
      nodes = {
        points: Array.from(one.masses, (_, point) => point),
        rigids: one.rigids.map((_, rigid) => rigid),
      };
    }
    const activeNodes = nodes;
    if (over) {
      const way = { ...one.holds[hold], over };
      const read = readStrand(one, way, places, states, second);
      const { stops } = read;
      const { miss, give: soft } = yieldStrand(one, way, read, give, before, begin, second);
      if (miss <= 0) continue;
      const pulled: ICondition["pulled"] = stops.map(({ end, place, way }) => ({
        way: [...way, 0, 0, 0],
        grips: gripEnd(one, activeNodes, end, 1, place, places, states, second).grips,
      }));
      const [pull]: Float64Array = pullRows(sweep, [{ pulled, miss, give: soft }]);
      part([pull, 0, 0], [0, 0, 0]);
      for (const { end, place, way: [x, y, z] } of stops)
        loads.push(...loadEnd(one, end, { statement, point: place, force: [-pull * x, -pull * y, -pull * z], moment: [0, 0, 0] }, places, states, second));
      continue;
    }

    const { near, far, lever, across } = readHold(
      one,
      one.holds[hold],
      places,
      states,
      second,
    );
    const grips: readonly ILooseGrip[] = [
      ...gripEnd(one, activeNodes, a, 1, near.place, places, states, second).grips,
      ...gripEnd(one, activeNodes, b, -1, near.place, places, states, second).grips,
    ];
    const [ox, oy, oz] = readOpening(
      one,
      one.holds[hold],
      before,
      begin,
      second,
    );
    /** The first end without the way that is not closed yet. */
    const met: readonly [number, number, number] = [
      near.place[0] - ox,
      near.place[1] - oy,
      near.place[2] - oz,
    ];
    const soft: number = give / (lever * lever);
    const conditions: { readonly way: readonly number[]; readonly miss: number; readonly give: number }[] = [];
    for (let at: number = 0; at < directions.length; at += 3) {
      const own = {
        x: directions[at],
        y: directions[at + 1],
        z: directions[at + 2],
      };
      const way: readonly number[] = far.frame
        ? turnVector(far.frame, own, 1)
        : [own.x, own.y, own.z];
      conditions.push({
        way: [...way, 0, 0, 0],
        miss: way.reduce(
          (sum, value, axis) => sum + value * (met[axis] - far.place[axis]),
          0,
        ),
        give: 0,
      });
    }
    if (turns) {
      const [x, y, z, w] = multiplyTurns(
        readFrameTurn(far.frame!),
        bonds.subarray(4 * hold, 4 * hold + 4),
      );
      const miss: readonly number[] = across(
        readTurn(multiplyTurns(readFrameTurn(near.frame!), [-x, -y, -z, w])),
      );
      for (let axis: number = 0; axis < 3; ++axis)
        conditions.push({ way: [0, 0, 0, ...across([0, 1, 2].map((
        k,
      ) => (k === axis ? 1 : 0)))], miss: miss[axis], give: soft });
    }
    for (
      const [k, { way, miss, state }] of
      readRows(rows, { ...near, place: met }, far, second).entries()
    )
      if (state !== "free")
        conditions.push(rows[k].axis > 2 ? { way: [0, 0, 0, ...across(way.slice(3))], miss, give: soft } : { way, miss, give: 0 });
    if (conditions.length === 0) continue;

    const pulls: Float64Array = pullRows(
      sweep,
      conditions.map(({ way, miss, give: soft }) => ({
        pulled: [{ grips, way }],
        miss,
        give: soft,
      })),
    );
    const force: readonly number[] = [0, 1, 2, 3, 4, 5].map((axis) =>
      conditions.reduce((sum, { way }, row) => sum + pulls[row] * way[axis], 0),
    );
    part(force, force.slice(3));
    for (const [end, sign] of [[a, -1], [b, 1]] as const)
      loads.push(...loadEnd(one, end, {
        statement, point: near.place, force: [sign * force[0], sign * force[1], sign * force[2]], moment: [sign * force[3], sign * force[4], sign * force[5]],
      }, places, states, second));
  }
  return { loads, parted };
}

/** What the holds did. */
interface IHolding {
  /** What the ends receive that are no points. */
  readonly loads: readonly ILooseLoad[];

  /** Numbers of the holds whose pull exceeded their bound. */
  readonly parted: readonly number[];
}

/** One condition of a hold. */
interface ICondition {
  /** What it pulls, each along six numbers in world axes: a way and a turn. */
  readonly pulled: readonly { readonly grips: readonly ILooseGrip[]; readonly way: readonly number[] }[];
  readonly miss: number;

  /** What it gives way for each newton or newton metre. */
  readonly give: number;
}

/** Meet all conditions of a hold together, and return their forces. */
function pullRows(
  sweep: ILooseSweep,
  conditions: readonly ICondition[],
): Float64Array {
  const count: number = conditions.length;
  /** How the conditions grow with each point and each body. One of them may take part in several ways. */
  const [points, bodies]: readonly Map<number, Float64Array>[] = [
    new Map(),
    new Map(),
  ];
  for (const [row, { pulled }] of conditions.entries())
    for (const { grips, way } of pulled)
      for (const { node, point, numbers: own } of readGrips(grips, way)) {
        const [all, key, width]: readonly [Map<number, Float64Array>, number, number] = point < 0
          ? [bodies, node, 6]
          : [points, point, 3];
        const sum: Float64Array = all.get(key) ??
          new Float64Array(width * count);
        all.set(key, sum);
        for (let k: number = 0; k < width; ++k) sum[width * row + k] += own[k];
      }
  const list: readonly number[] = [...points.keys()];
  const moves: Float64Array = new Float64Array(3 * list.length * count);
  for (const [k, point] of list.entries())
    for (let row: number = 0; row < count; ++row)
      moves.set(points.get(point)!.subarray(3 * row, 3 * row + 3), 3 * (list.length * row + k));
  const gives: Float64Array = Float64Array.from(
    { length: count * count },
    (_, k) => (k % (count + 1) === 0 ? conditions[k / (count + 1)].give : 0),
  );
  return moveRows(
    sweep,
    list,
    moves,
    Float64Array.from(conditions, ({ miss }) => miss),
    gives,
    0,
    [...bodies].map(([rigid, own]) => ({ rigid, moves: own })),
  );
}
