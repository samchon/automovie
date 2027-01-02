import type { ISheetFactor } from "./ISheetFactor";
import type { ISheetRelaxing } from "./ISheetRelaxing";
import { contactOffset } from "./contactOffset";
import { foldMoves } from "./foldMoves";
import { prepareSheetFactor } from "./prepareSheetFactor";
import type { prepareSheetLayout } from "./prepareSheetLayout";
import { readFoldOpening } from "./readFoldOpening";
import { solveRelaxationShare } from "./solveRelaxationShare";

/**
 * Prepare to bring the potential of a sheet down for all its places at once, in long steps.
 *
 * A step seeks the least of the stretch, shear, bend, weight and inertia by the slope and the stiffness that they have
 * where the sheet stands. The equations of all places are solved together, and so far that no slide of the whole is left
 * open, though a cloth is much stiffer than it is heavy. A place that is held on a plane moves in that plane
 * alone. Of the stiffness the parts that could turn the least into a greatest are left out.
 *
 * @param masses Kilograms at each place, 0 for one that does not move.
 * @param gravity Metres per second squared.
 * @reference M. Hintermüller, K. Ito and K. Kunisch, The primal-dual active set strategy as a semismooth Newton method,
 *   SIAM J. Optimization 13, 2002: what bears is told anew from the solved step
 * @reference D. Baraff and A. Witkin, Large steps in cloth simulation, SIGGRAPH 1998: one implicit step, filtered to what
 *   the planes leave free
 * @reference M. R. Hestenes, Multiplier and gradient methods, J. Optimization Theory and Applications 4, 1969: a distance
 *   is kept by a push that takes over what it misses, so its stiffness stays low
 * @reference L. Armijo, Minimization of functions having Lipschitz continuous first partial derivatives, Pacific J. Math.
 *   16, 1966: a way is halved until it gains
 */
export function prepareSheetRelaxing(
  {
    count, total, corners, ends, stiff, tight, bends, bent, slopes, folds,
    rows, columns, middles, slots, order,
  }: ReturnType<typeof prepareSheetLayout>,
  masses: Float64Array,
  gravity: readonly [number, number, number],
): ISheetRelaxing {
  const size: number = 3 * count;
  const pushes: Float64Array = new Float64Array(size);
  const stood: Float64Array = new Float64Array(size);
  const firm: Float64Array = new Float64Array(count);
  /** Minimum stiffness supplied by inertia or by a constrained direction. */
  let least: number = 0;
  /** Inertia floor of the last unconstrained factor, even after a change of step duration. */
  let factoredLeast = 0;
  /** How far each fold had opened at the last look, and how far a way opens it. */
  const [opened, angles]: [Float64Array, Float64Array] = [
    new Float64Array(folds.length),
    new Float64Array(folds.length),
  ];
  const moments: Float64Array = new Float64Array(folds.length);
  const turns: Float64Array = new Float64Array(12 * folds.length);
  /** The slope of the potential, the step, where it begins, a way, and what a way asks for. */
  const [slope, step, tried]: [Float64Array, Float64Array, Float64Array] = [
    pushes.slice(),
    pushes.slice(),
    pushes.slice(),
  ];
  const [way, asks]: [Float64Array, Float64Array] = [
    pushes.slice(),
    pushes.slice(),
  ];
  /** How far places went since the last look, and what the folds push for it. */
  const [gone, swung]: [Float64Array, Float64Array] = [
    pushes.slice(),
    pushes.slice(),
  ];
  /** The slope without any distance, that with those that bear where a descent begins, and the step before the last contacts. */
  const [drawn, rises, past]: [Float64Array, Float64Array, Float64Array] = [
    pushes.slice(),
    pushes.slice(),
    pushes.slice(),
  ];
  /** Both threads of each triangle as unit ways, and their stiffness along and across themselves. */
  const threads: Float64Array = new Float64Array(6 * total);
  const pulls: Float64Array = new Float64Array(6 * total);
  const hard: Float64Array = new Float64Array(3 * total);

  /** Nine numbers for each slot, those of the bend and of all together. */
  const bendings: Float64Array = new Float64Array(9 * columns.length);
  const blocks: Float64Array = new Float64Array(9 * columns.length);
  /** The same with the distances whose places are tied anyway, and the slots of one of them. */
  const joined: Float64Array = blocks.slice();
  /** The slots of all pairs of places of each distance, where its own begin, and whether they are known or one has none. */
  let [spots, nests, states]: [Int32Array, Int32Array, Uint8Array] = [
    new Int32Array(0),
    new Int32Array(0),
    new Uint8Array(0),
  ];
  /** How the bend of a triangle goes with each of its places, in its three ways. */
  const ways: Float64Array = new Float64Array(
    9 * bent.reduce((most, { own }) => Math.max(most, own.length), 0),
  );
  /** The distances of the descent, where the places of each begin, those places and their shares, and its way. */
  let held: readonly ISheetRelaxing.IGap[] = [];
  let [starts, ups]: [Int32Array, Float64Array] = [
    new Int32Array(1),
    new Float64Array(0),
  ];
  let [leaning, leans]: [Int32Array, Float64Array] = [
    new Int32Array(0),
    new Float64Array(0),
  ];
  /** Newtons that each holds its places with at most, and whether it has no more than its metres either. */
  let [mosts, evens]: [Float64Array, Uint8Array] = [
    new Float64Array(0),
    new Uint8Array(0),
  ];
  /**
   * Newtons with which each pushes, and along the three axes with which it would hold its places if they did not slide. Both
   * go evenly with the places. So these are read with the places at the origin, where the descent begins, at the end of the
   * step before the last contacts and at the end of the step.
   */
  let [bases, begins, was, tells]: [Float64Array, Float64Array, Float64Array, Float64Array] = [
    mosts,
    mosts,
    mosts,
    mosts,
  ];
  /** Whether each bears, and whether its places slide; plus snapshot at the last `factor.lay()`. */
  let acts: Uint8Array = evens;
  let prevActs: Uint8Array = evens;
  /** Per-node dirty mask for scoped subtree incremental Cholesky updates within one descent. */
  const dirtyNodes: Uint8Array = new Uint8Array(count);
  let allDirty: boolean = true;
  /** How stiff one distance is, nine numbers, and the places that distances tie beside the slots. */
  const holds: Float64Array = new Float64Array(9);
  const ties: ISheetFactor.ITies = {
    count: 0,
    nodes: new Int32Array(0),
    blocks: new Float64Array(0),
  };
  const factor: ISheetFactor = prepareSheetFactor(rows, columns, order, true);
  /** Per-node constraint mask (0 = free, 1 = fixed mass 0, 2 = constrained plane) and compact index list. */
  const nodeMask: Uint8Array = new Uint8Array(count);
  const constrainedNodes: Int32Array = new Int32Array(count);
  let constrainedCount: number = 0;
  /** Blocks that were multiplied to take the equations apart the last time, and in all turns with them since. */
  let [laid, wasted]: [number, number] = [0, Infinity];
  /** Blocks that one turn with them multiplies, and how many distances began or ceased to act since they were taken apart. */
  let [once, stale]: [number, number] = [0, 0];
  /** Coordinates of the last bend linearization so retries at identical points reuse `opened`, `turns` and `bendings`. */
  let lookedPoints: Float64Array | undefined;
  /** What the step still misses, and where that asks it to go. */
  const [left, eased]: [Float64Array, Float64Array] = [
    pushes.slice(),
    pushes.slice(),
  ];
  return { look, pace, descend, press, tight };

  /** Read what bends where the sheet stands now. */
  function look(points: Float64Array, places: Float64Array): void {
    if (bends.length === 0) {
      stood.set(places);
      return;
    }
    if (lookedPoints !== undefined && lookedPoints.length === points.length) {
      let same: boolean = true;
      for (let k: number = 0; k < points.length; ++k) {
        if (!Object.is(lookedPoints[k], points[k])) {
          same = false;
          break;
        }
      }
      if (same) {
        stood.set(places);
        // The old snapshot used the places when the two arrays agreed.
        if (lookedPoints === stood && points !== places) lookedPoints = points.slice();
        return;
      }
    }
    // Unwelded sheets supply one coordinate array. Keep just the copy
    // already needed for inertia, also when a later look separates them.
    stood.set(places);
    if (points === places) lookedPoints = stood;
    else if (!lookedPoints || lookedPoints === stood || lookedPoints.length !== points.length)
      lookedPoints = points.slice();
    else lookedPoints.set(points);
    for (let fold: number = 0; fold < folds.length; ++fold) {
      const { points: [a, b, c, d], angle } = folds[fold]!;
      opened[fold] =
        readFoldOpening(foldMoves(points, a, b, c, d, turns.subarray(12 * fold, 12 * fold + 12)), angle);
    }
    bendings.fill(0);
    for (const { hardness, own, slots: to, shares } of bent) {
      const size: number = own.length;
      ways.fill(0, 0, 9 * size);
      for (const { fold, xx, xy, yy, at } of shares)
        for (let corner: number = 0; corner < 4; ++corner)
          for (let axis: number = 0; axis < 3; ++axis) {
            const turn: number = turns[12 * fold + 3 * corner + axis]!;
            const from: number = 9 * at[corner]! + axis;
            ways[from]! += xx * turn;
            ways[from + 3]! += xy * turn;
            ways[from + 6]! += yy * turn;
          }
      let at: number = 0;
      for (let i: number = 0; i < size; ++i) {
        const wi: number = 9 * i;
        const diag: number = 9 * to[at++]!;
        for (let a: number = 0; a < 3; ++a) {
          const ia0: number = ways[wi + a]!;
          const ia3: number = ways[wi + a + 3]!;
          const ia6: number = ways[wi + a + 6]!;
          bendings[diag + 4 * a]! += hardness * (ia0 * ia0 + 2 * ia3 * ia3 + ia6 * ia6);
          for (let b: number = a + 1; b < 3; ++b) {
            const val: number = hardness * (
              ia0 * ways[wi + b]! +
              2 * ia3 * ways[wi + b + 3]! +
              ia6 * ways[wi + b + 6]!
            );
            bendings[diag + 3 * a + b]! += val;
            bendings[diag + 3 * b + a]! += val;
          }
        }
        for (let j: number = i + 1; j < size; ++j) {
          const wj: number = 9 * j;
          const blockIJ: number = 9 * to[at++]!;
          for (let a: number = 0; a < 3; ++a) {
            const ia0: number = ways[wi + a]!;
            const ia3: number = ways[wi + a + 3]!;
            const ia6: number = ways[wi + a + 6]!;
            for (let b: number = 0; b < 3; ++b)
              bendings[blockIJ + 3 * a + b]! += hardness * (
                ia0 * ways[wj + b]! +
                2 * ia3 * ways[wj + b + 3]! +
                ia6 * ways[wj + b + 6]!
              );
          }
        }
      }
    }
  }

  /** Read what weighs and moves on in a step from there. */
  function pace(speeds: Float64Array, seconds: number): void {
    least = tight;
    for (let node: number = 0; node < count; ++node) {
      firm[node] = masses[node]! / (seconds * seconds);
      // Overflow of even one inertial diagonal invalidates the energy bound.
      if (masses[node] !== 0) least = firm[node]! < Infinity ? Math.min(least, firm[node]!) : 0;
    }
    for (let k: number = 0; k < size; ++k) {
      const node: number = (k / 3) | 0;
      pushes[k] =
        -masses[node]! * gravity[k %
        3]! - firm[node]! * seconds * speeds[k]!;
    }
    if (bends.length) bend(opened, pushes);
  }

  function descend(
    places: Float64Array,
    { levels, gaps }: ISheetRelaxing.IBounds,
  ): ISheetRelaxing.IDescent {
    slope.set(pushes);
    let away: boolean = false;
    for (let k: number = 0; k < size; ++k) {
      step[k] = places[k]! - stood[k]!;
      if (step[k] === 0) continue;
      away = true;
      slope[k]! += firm[(k / 3) | 0]! * step[k]!;
    }
    // Where the sheet still stands as it was looked at, its way adds nothing.
    if (away) swing(step, slope);
    const stands: number = pull(places, away ? drift(places) : 0);
    // With no contact equations an exactly zero slope already gives
    // the zero step. Keep the energy and acceptance tests unchanged.
    let balanced: boolean = !away && gaps.length === 0;
    if (balanced)
      for (let k: number = 0; k < size; ++k)
        if (slope[k] !== 0 || Object.is(places[k], -0)) {
          balanced = false;
          break;
        }
    if (!balanced) stiffen();
    allDirty = true;
    drawn.set(slope);
    tried.set(places);
    step.fill(0);
    pack(gaps);
    tell(places, begins);
    tells.set(begins);
    const leant: number = lean(begins);
    const before: number = stands + leant;
    /** What the potential is rounded by. Near the least a way gains less than that. */
    let rounds: number = 0;
    /** What a step adds to the potential of the sheet as its slope and its stiffness show it, with that of the distances. */
    let shown: number = leant;

    // Contacts that begin or end on the way are taken into the equations or out of them, from the same begin. So are those
    // whose places begin to slide or to stay. Each time the step goes on only as far as all of it gains, since a contact
    // that begins and ends in turn would never be told.
    mark();
    let turn: number = 0;
    for (let change: number = 0;; ++change) {
      past.set(step);
      was.set(tells);
      slope.set(drawn);
      if (!balanced) brace();
      // Only what bears where it begins makes the slope there.
      if (change === 0) {
        rises.set(slope);
        // What the places are rounded by, against what pulls there.
        let coarse: number = 0;
        for (let k: number = 0; k < size; ++k)
          coarse +=
            Math.abs(drawn[k]!) + Math.abs(rises[k]!) + Math.abs(pushes[k]!);
        rounds = ROUNDED * Number.EPSILON * (size * Math.abs(before) + coarse);
      }
      turn += balanced ? 1 : solve(levels, change === 0) + 1;
      let shows: number = show();
      const whole: boolean = shows <= shown + rounds;
      if (!whole) {
        turn += 2;
        shorten();
        shows = show();
      }
      shown = shows;
      const differs: boolean = mark();
      // Its last changes gain little, but what a step still misses then lets a sheet through itself.
      if (change === CHANGES || (whole && !differs)) break;
    }
    // The threads turn on the way, so the least of the step is no least of all. Go only as far as it gains.
    const promised: number = leant - shown;
    let gains: number = 0;
    for (let k: number = 0; k < size; ++k) gains -= rises[k]! * step[k]!;
    for (
      let half: number = 0, share: number = 1;
      half < HALVES;
      ++half, share /= 2
    ) {
      ++turn;
      // The last call of show left the full step and its contact readings here.
      if (half > 0) {
        for (let k: number = 0; k < size; ++k)
          places[k] = tried[k]! + share * step[k]!;
        tell(places, tells);
      }
      const lost: number = before - weigh(places) - lean(tells);
      if (lost >= ENOUGH * share * gains - rounds) {
        if (balanced && half === 0)
          return { turns: turn + 1, accepted: true, gain: 1, balanced: true };
        return { turns: turn + 1, accepted: true, gain: half > 0 ? 0 : promised > rounds ? lost / promised : 1 };
      }
    }
    // No share of the way gains, so the sheet stays where it was.
    places.set(tried);
    let rejected = 0;
    for (const value of step) rejected = Math.max(rejected, Math.abs(value));
    return { turns: turn + 1, accepted: false, gain: 0, rejected };

    /** Go to the end of the step, and read what it adds as the slope and the stiffness show it. */
    function show(): number {
      if (balanced) return 0;
      for (let k: number = 0; k < size; ++k) places[k] = tried[k]! + step[k]!;
      act(step, blocks);
      tell(places, tells);
      let sum: number = lean(tells);
      for (let k: number = 0; k < size; ++k)
        sum += (drawn[k]! +
        asks[k]! / 2) * step[k]!;
      return sum;
    }

    /** Bring the step back to the least between it and the one before, where what is met on the way already bears. */
    function shorten(): void {
      for (let k: number = 0; k < size; ++k) way[k] = step[k]! - past[k]!;
      act(way, blocks);
      let [slants, curves]: [number, number] = [0, 0];
      for (let k: number = 0; k < size; ++k) {
        slants += drawn[k]! * way[k]! + past[k]! * asks[k]!;
        curves += way[k]! * asks[k]!;
      }
      const share: number = solveRelaxationShare(
        slants,
        curves,
        tight,
        held.length,
        evens,
        mosts,
        was,
        tells,
      );
      for (let k: number = 0; k < size; ++k)
        step[k] = past[k]! + share * way[k]!;
    }
  }

  /**
   * Read the step to the least. What a place may not do is taken out of the equations on both sides, and it is held there
   * by a stiffness of its own.
   *
   * What was taken apart before is nearly the same, but for some contacts and turned threads. So conjugate gradients go on
   * from it, and what they still miss is told in energy, in which a slow slide of all places counts as much as it does.
   *
   * @returns How much work it was, in reads of all slots.
   */
  function solve(levels: Float64Array, first: boolean): number {
    // Identify fixed (`masses[node] === 0`) and plane-constrained (`levels` nonzero) nodes once.
    constrainedCount = 0;
    for (let node: number = 0; node < count; ++node) {
      let mask: number = 0;
      if (masses[node] === 0) {
        mask = 1;
      } else {
        const l4: number = 4 * node;
        if (levels[l4] !== 0 || levels[l4 + 1] !== 0 || levels[l4 + 2] !== 0)
          mask = 2;
      }
      nodeMask[node] = mask;
      if (mask !== 0) constrainedNodes[constrainedCount++] = node;
    }
    for (let k: number = 0; k < size; ++k) left[k] = -slope[k]!;
    if (constrainedCount > 0) filter(left, levels);
    // A new descent starts from a zero step, including after a retry.
    // Nothing asks for a correction if every free force already balances.
    if (first) {
      let allZero: boolean = true;
      for (let k: number = 0; k < size; ++k)
        if (left[k] !== 0) {
          allZero = false;
          break;
        }
      if (allZero) return 0;
    }
    if (constrainedCount > 0) {
      for (let node: number = 0; node < count; ++node) {
        const maskA: number = nodeMask[node]!;
        const rowEnd: number = rows[node + 1]!;
        if (maskA !== 0) {
          for (let slot: number = rows[node]!; slot < rowEnd; ++slot)
            keep(joined, 9 * slot, node, columns[slot]! / 3, levels);
        } else {
          for (let slot: number = rows[node]!; slot < rowEnd; ++slot) {
            const other: number = columns[slot]! / 3;
            if (nodeMask[other] !== 0)
              keep(joined, 9 * slot, node, other, levels);
          }
        }
      }
      for (let tie: number = 0; tie < ties.count; ++tie) {
        const a: number = ties.nodes[2 * tie]!;
        const b: number = ties.nodes[2 * tie + 1]!;
        if (nodeMask[a] !== 0 || nodeMask[b] !== 0)
          keep(ties.blocks, 9 * tie, a, b, levels);
      }
      for (let ci: number = 0; ci < constrainedCount; ++ci) {
        const node: number = constrainedNodes[ci]!;
        const at: number = 9 * middles[node]!;
        if (nodeMask[node] === 1) {
          joined[at]! += tight;
          joined[at + 4]! += tight;
          joined[at + 8]! += tight;
        } else {
          const l4: number = 4 * node;
          const lx: number = levels[l4]!;
          const ly: number = levels[l4 + 1]!;
          const lz: number = levels[l4 + 2]!;
          const tlx: number = tight * lx;
          const tly: number = tight * ly;
          const tlz: number = tight * lz;
          joined[at]! += tlx * lx;
          joined[at + 1]! += tlx * ly;
          joined[at + 2]! += tlx * lz;
          joined[at + 3]! += tly * lx;
          joined[at + 4]! += tly * ly;
          joined[at + 5]! += tly * lz;
          joined[at + 6]! += tlz * lx;
          joined[at + 7]! += tlz * ly;
          joined[at + 8]! += tlz * lz;
        }
      }
    }
    // What the step at the end of the last contacts misses.
    const fullSlots: number = 2 * columns.length - count;
    const product: number = fullSlots + 2 * ties.count;
    let work: number = 0;
    let whole: number = 0;
    if (!first) {
      ask(step);
      work += product;
      let square: number = 0;
      for (let k: number = 0; k < size; ++k) {
        left[k]! -= asks[k]!;
        square += left[k]! * left[k]!;
        whole -= step[k]! * slope[k]!;
      }
      // A changed contact can leave the previous step within the same energy
      // bound. Test the new residual before either refactoring or substituting.
      const floor = constrainedCount === 0 ? Math.min(least, factoredLeast) : 0;
      if (withinEnergy(square, floor, whole)) return Math.ceil(work / fullSlots);
    }
    way.fill(0);
    // Each distance that changed asks for a turn of its own. So many of them are taken apart anew at once.
    // Note `laid` counts 3x3 mat-mat multiplies (~3x cost of a mat-vec unit in `once`).
    if (stale * once > 3 * laid) wasted = Infinity;
    for (let own: number = 1, fresh: boolean = false; ; ) {
      // The equations are taken apart anew once the turns with the old ones have cost as much as that does.
      if (wasted > laid) {
        if (fresh) break;
        fresh = true;
        if (allDirty) {
          laid = factor.lay(joined, ties);
          factoredLeast = constrainedCount === 0 ? least : 0;
          allDirty = false;
        } else {
          dirtyNodes.fill(0);
          let anyDirty: boolean = false;
          for (let gap: number = 0; gap < held.length; ++gap) {
            const cur: number = acts[gap]!;
            const prev: number = prevActs[gap]!;
            if (cur !== prev || (cur & SLIDES) !== 0 || (prev & SLIDES) !== 0) {
              const from: number = starts[gap]!;
              const end: number = starts[gap + 1]!;
              for (let k: number = from; k < end; ++k)
                dirtyNodes[leaning[k]! / 3] = 1;
              anyDirty = true;
            }
          }
          // BESIDE blocks use the same gap endpoints marked above. Between
          // packs only bearing changes and sliding change their stiffness.
          // A different ordered list of endpoints forces a full lay in the factor.
          if (anyDirty) {
            const inc: number = factor.lay(joined, ties, dirtyNodes);
            work += inc;
            if (laid === 0) laid = inc;
          }
          for (let gap: number = 0; gap < held.length; ++gap) prevActs[gap] = acts[gap]!;
          [wasted, stale] = [0, 0];
          way.fill(0);
          continue;
        }
        for (let gap: number = 0; gap < held.length; ++gap) prevActs[gap] = acts[gap]!;
        [wasted, stale] = [0, 0];
        work += laid;
        way.fill(0);
      }
      eased.set(left);
      const cost: number = factor.solve(eased);
      if (constrainedCount > 0) filter(eased, levels);
      once = cost + product;
      wasted += cost;
      work += cost;
      let next: number = 0;
      for (let k: number = 0; k < size; ++k) next += left[k]! * eased[k]!;
      if (next <= SHARE * SHARE * whole) break;
      const beta: number = next / own;
      for (let k: number = 0; k < size; ++k)
        way[k] = eased[k]! + beta * way[k]!;
      own = next;
      ask(way);
      wasted += product;
      work += product;
      let curves: number = 0;
      for (let k: number = 0; k < size; ++k) curves += way[k]! * asks[k]!;
      const goes: number = own / curves;
      let square: number = 0;
      whole = 0;
      for (let k: number = 0; k < size; ++k) {
        step[k]! += goes * way[k]!;
        left[k]! -= goes * asks[k]!;
        square += left[k]! * left[k]!;
        whole -= step[k]! * slope[k]!;
      }
      // Stretch, bending and contact add positive semidefinite terms.
      // Bound both the current inverse and the preconditioner by the
      // smaller inertia floor. This can certify the next energy check
      // without another substitution, even with an older factor.
      const floor = fresh ? least : constrainedCount === 0 ? Math.min(least, factoredLeast) : 0;
      if (withinEnergy(square, floor, whole)) break;
    }
    return Math.ceil(work / fullSlots);
  }

  /** Read into `asks` what a way of all places asks for with the distances that act. */
  function ask(goes: Float64Array): void {
    act(goes, joined);
    for (let tie: number = 0; tie < ties.count; ++tie) {
      const [a, b, at]: [number, number, number] = [
        3 * ties.nodes[2 * tie]!,
        3 * ties.nodes[2 * tie + 1]!,
        9 * tie,
      ];
      for (let i: number = 0; i < 3; ++i)
        for (let j: number = 0; j < 3; ++j) {
          asks[a + i]! += ties.blocks[at + 3 * i + j]! * goes[b + j]!;
          asks[b + j]! += ties.blocks[at + 3 * i + j]! * goes[a + i]!;
        }
    }
  }

  /** Take out of a block what its two places may not do. */
  function keep(
    values: Float64Array,
    at: number,
    a: number,
    b: number,
    levels: Float64Array,
  ): void {
    if (masses[a] === 0 || masses[b] === 0) {
      values[at] = 0;
      values[at + 1] = 0;
      values[at + 2] = 0;
      values[at + 3] = 0;
      values[at + 4] = 0;
      values[at + 5] = 0;
      values[at + 6] = 0;
      values[at + 7] = 0;
      values[at + 8] = 0;
      return;
    }
    const la: number = 4 * a;
    const x: number = levels[la]!;
    const y: number = levels[la + 1]!;
    const z: number = levels[la + 2]!;
    if (x !== 0 || y !== 0 || z !== 0)
      for (let k: number = at; k < at + 3; ++k) {
        const by: number = x * values[k]! + y * values[k + 3]! + z * values[k + 6]!;
        values[k]! -= by * x;
        values[k + 3]! -= by * y;
        values[k + 6]! -= by * z;
      }
    const lb: number = 4 * b;
    const u: number = levels[lb]!;
    const v: number = levels[lb + 1]!;
    const w: number = levels[lb + 2]!;
    if (u !== 0 || v !== 0 || w !== 0)
      for (let k: number = at; k < at + 9; k += 3) {
        const by: number = u * values[k]! + v * values[k + 1]! + w * values[k + 2]!;
        values[k]! -= by * u;
        values[k + 1]! -= by * v;
        values[k + 2]! -= by * w;
      }
  }

  function press(places: Float64Array): void {
    tell(places, tells);
    for (const [gap, one] of held.entries()) {
      const at: number = 4 * gap;
      one.push = one.even ? tells[at]! : Math.max(0, tells[at]!);
      if (!one.rub) continue;
      const long: number = longOf(
        tells[at + 1]!,
        tells[at + 2]!,
        tells[at + 3]!,
      );
      const share: number = long > one.rub.most ? one.rub.most / long : 1;
      for (let axis: number = 0; axis < 3; ++axis)
        one.rub.pull[axis] = share * tells[at +
        1 +
        axis]!;
    }
  }

  /** Lay the distances one after the other, since a descent reads them again and again. */
  function pack(gaps: readonly ISheetRelaxing.IGap[]): void {
    held = gaps;
    const parts: number = gaps.reduce(
      (sum, { nodes: own }) => sum + own.length,
      0,
    );
    if (leaning.length < parts)
      [leaning, leans] = [new Int32Array(2 * parts), new Float64Array(2 * parts)];
    const most: number = gaps.reduce(
      (sum, { nodes: own }) => sum + (own.length * (own.length - 1)) / 2,
      0,
    );
    if (ties.nodes.length < 2 * most)
      [ties.nodes, ties.blocks] = [new Int32Array(4 * most), new Float64Array(18 * most)];
    if (spots.length < 2 * most + parts)
      spots = new Int32Array(2 * (2 * most + parts));
    if (mosts.length < gaps.length) {
      const room: number = 2 * gaps.length;
      [starts, ups, mosts] = [new Int32Array(room + 1), new Float64Array(3 * room), new Float64Array(room)];
      [evens, acts, prevActs, states, nests] = [new Uint8Array(room), new Uint8Array(room), new Uint8Array(room), new Uint8Array(room), new Int32Array(room)];
      bases = new Float64Array(4 * room);
      [begins, was, tells] = [bases.slice(), bases.slice(), bases.slice()];
    }
    states.fill(0, 0, gaps.length);
    let part: number = 0;
    let nest: number = 0;
    for (let gap: number = 0; gap < gaps.length; ++gap) {
      const { nodes: own, shares, up, need, even, push, rub }: ISheetRelaxing.IGap = gaps[gap]!;
      nests[gap] = nest;
      nest += (own.length * (own.length + 1)) / 2;
      const x: number = up[0];
      const y: number = up[1];
      const z: number = up[2];
      ups[3 * gap] = x;
      ups[3 * gap + 1] = y;
      ups[3 * gap + 2] = z;
      evens[gap] = even ? 1 : 0;
      mosts[gap] = rub ? rub.most : 0;
      let a: number = rub ? rub.pull[0]! : 0;
      let b: number = rub ? rub.pull[1]! : 0;
      let c: number = rub ? rub.pull[2]! : 0;
      for (let k: number = 0; k < own.length; ++k, ++part) {
        const at: number = 3 * own[k]!;
        const share: number = shares[k]!;
        leaning[part] = at;
        leans[part] = share;
        if (!rub) continue;
        a += tight * share * stood[at]!;
        b += tight * share * stood[at + 1]!;
        c += tight * share * stood[at + 2]!;
      }
      starts[gap + 1] = part;
      const out: number = a * x + b * y + c * z;
      bases[4 * gap] = push + tight * need;
      bases[4 * gap + 1] = a - out * x;
      bases[4 * gap + 2] = b - out * y;
      bases[4 * gap + 3] = c - out * z;
    }
  }

  /** Read with what each distance pushes, and with what it would hold its places if they did not slide. */
  function tell(places: Float64Array, to: Float64Array): void {
    for (let gap: number = 0; gap < held.length; ++gap) {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      const pair = held[gap]!;
      if (pair.own !== undefined) {
        x = contactOffset(places, pair.nodes, pair.shares, pair.own, 0);
        y = contactOffset(places, pair.nodes, pair.shares, pair.own, 1);
        z = contactOffset(places, pair.nodes, pair.shares, pair.own, 2);
      } else {
        for (let k: number = starts[gap]!; k < starts[gap + 1]!; ++k) {
          const at: number = leaning[k]!;
          const share: number = leans[k]!;
          x += share * places[at]!;
          y += share * places[at + 1]!;
          z += share * places[at + 2]!;
        }
      }
      const a: number = ups[3 * gap]!;
      const b: number = ups[3 * gap + 1]!;
      const c: number = ups[3 * gap + 2]!;
      const off: number = a * x + b * y + c * z;
      const at: number = 4 * gap;
      to[at] = bases[at]! - tight * off;
      if (mosts[gap] === 0) continue;
      to[at + 1] = bases[at + 1]! - tight * (x - off * a);
      to[at + 2] = bases[at + 2]! - tight * (y - off * b);
      to[at + 3] = bases[at + 3]! - tight * (z - off * c);
    }
  }

  /** Read which distances bear and which places slide at the end of the step, and tell whether any of it is new. */
  function mark(): boolean {
    let differs: boolean = false;
    for (let gap: number = 0; gap < held.length; ++gap) {
      const at: number = 4 * gap;
      const most: number = mosts[gap]!;
      const slides: boolean = most > 0 &&
        longOf(tells[at + 1]!, tells[at + 2]!, tells[at + 3]!) > most;
      const does: number = (evens[gap] === 1 || tells[at]! > 0 ? BEARS : 0) +
        (slides ? SLIDES : 0);
      if (acts[gap] !== does) {
        differs = true;
        ++stale;
      }
      acts[gap] = does;
    }
    return differs;
  }

  /**
   * Add to the slope with what the distances push and hold their places where the descent begins, and read how that changes.
   * Places that slide are held with the most, which only turns with their way.
   *
   * What a solid does to a triangle ties places that the triangle ties itself. So it goes into their slots, and the solve
   * does not cost more for it.
   */
  function brace(): void {
    ties.count = 0;
    joined.set(blocks);
    for (let gap: number = 0; gap < held.length; ++gap) {
      const bears: boolean = (acts[gap]! & BEARS) !== 0;
      const most: number = mosts[gap]!;
      if (!bears && most === 0) continue;
      const at: number = 4 * gap;
      const x: number = ups[3 * gap]!;
      const y: number = ups[3 * gap + 1]!;
      const z: number = ups[3 * gap + 2]!;
      const push: number = bears ? begins[at]! : 0;
      let [a, b, c]: [number, number, number] = [push * x, push * y, push * z];
      // Share of the stiffness across the distance that a slide leaves, and which way the places slide.
      let share: number = 1;
      let [u, v, w]: [number, number, number] = [0, 0, 0];
      if (most > 0) {
        const [p, q, r]: [number, number, number] = [
          begins[at + 1]!,
          begins[at + 2]!,
          begins[at + 3]!,
        ];
        let more: number = 0;
        if (acts[gap]! & SLIDES) {
          const long: number = longOf(
            tells[at + 1]!,
            tells[at + 2]!,
            tells[at + 3]!,
          );
          share = most / long;
          [
            u,
            v,
            w,
          ] = [tells[at + 1]! / long, tells[at + 2]! / long, tells[at + 3]! / long];
          more = most - share * (p * u + q * v + r * w);
        }
        a += share * p + more * u;
        b += share * q + more * v;
        c += share * r + more * w;
      }
      const [out, across]: [number, number] = [
        bears ? tight : 0,
        most > 0 ? share * tight : 0,
      ];
      const xy: number = out * x * y - across * (x * y + u * v);
      const xz: number = out * x * z - across * (x * z + u * w);
      const yz: number = out * y * z - across * (y * z + v * w);
      holds[0] = across * (1 - x * x - u * u) + out * x * x;
      holds[1] = xy;
      holds[2] = xz;
      holds[3] = xy;
      holds[4] = across * (1 - y * y - v * v) + out * y * y;
      holds[5] = yz;
      holds[6] = xz;
      holds[7] = yz;
      holds[8] = across * (1 - z * z - w * w) + out * z * z;
      const from: number = starts[gap]!;
      const own: number = starts[gap + 1]! - from;
      for (let k: number = from; k < from + own; ++k) {
        const to: number = leaning[k]!;
        slope[to]! -= leans[k]! * a;
        slope[to + 1]! -= leans[k]! * b;
        slope[to + 2]! -= leans[k]! * c;
      }
      if (states[gap] === 0)
        states[gap] = locate(from, own, nests[gap]!) ? FOUND : BESIDE;
      if (states[gap] === FOUND) {
        let spotAt: number = nests[gap]!;
        for (let i: number = 0; i < own; ++i) {
          const ni: number = leaning[from + i]!;
          const wi: number = leans[from + i]!;
          put(joined, spots[spotAt++]!, wi * wi);
          for (let j: number = i + 1; j < own; ++j) {
            const nj: number = leaning[from + j]!;
            const wj: number = leans[from + j]!;
            put(joined, spots[spotAt++]!, ni === nj ? 2 * wi * wj : wi * wj);
          }
        }
        continue;
      }
      for (let i: number = 0; i < own; ++i) {
        const node: number = leaning[from + i]! / 3;
        put(joined, middles[node]!, leans[from + i]! * leans[from + i]!);
        for (let j: number = i + 1; j < own; ++j) {
          const other: number = leaning[from + j]! / 3;
          const by: number = leans[from + i]! * leans[from + j]!;
          if (other === node) {
            put(joined, middles[node]!, 2 * by);
            continue;
          }
          const tie: number = ties.count++;
          ties.nodes[2 * tie] = node;
          ties.nodes[2 * tie + 1] = other;
          ties.blocks.fill(0, 9 * tie, 9 * tie + 9);
          put(ties.blocks, tie, by);
        }
      }
    }
  }

  /** Add a share of the stiffness of one distance to a block. */
  function put(values: Float64Array, block: number, by: number): void {
    for (let k: number = 0; k < 9; ++k)
      values[9 * block +
      k]! += by * holds[k]!;
  }

  /** Read into `spots` the upper-triangular slots of all pairs of some places, or tell that one pair has none. */
  function locate(from: number, own: number, to: number): boolean {
    let at: number = to;
    for (let i: number = 0; i < own; ++i) {
      const ni: number = leaning[from + i]!;
      for (let j: number = i; j < own; ++j) {
        const nj: number = leaning[from + j]!;
        const node: number = (ni <= nj ? ni : nj) / 3;
        const other: number = ni <= nj ? nj : ni;
        let slot: number = rows[node]!;
        while (slot < rows[node + 1]! && columns[slot] !== other) ++slot;
        if (slot === rows[node + 1]) return false;
        spots[at++] = slot;
      }
    }
    return true;
  }

  /** What the distances add to the potential. */
  function lean(from: Float64Array): number {
    let sum: number = 0;
    for (let gap: number = 0; gap < held.length; ++gap) {
      const at: number = 4 * gap;
      const push: number = from[at]!;
      if (push > 0 || evens[gap] === 1) sum += push * push;
      const most: number = mosts[gap]!;
      if (most === 0) continue;
      const long: number = longOf(from[at + 1]!, from[at + 2]!, from[at + 3]!);
      sum += long > most ? most * (2 * long - most) : long * long;
    }
    return sum / (2 * tight);
  }

  /** What weight, inertia and bend give a step of its potential. */
  function drift(places: Float64Array): number {
    let sum: number = 0;
    for (let k: number = 0; k < size; ++k) {
      const far: number = places[k]! - stood[k]!;
      gone[k] = far;
      swung[k] = 0;
      sum += (pushes[k]! + (firm[(k / 3) | 0]! * far) / 2) * far;
    }
    if (bends.length > 0) {
      swing(gone, swung);
      for (let k: number = 0; k < size; ++k) sum += (swung[k]! * gone[k]!) / 2;
    }
    return sum;
  }

  /** The potential of a step without any distance, but for what stays the same in all of it. */
  function weigh(places: Float64Array): number {
    let sum: number = drift(places);
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      draw(places, cell, pulls);
      const ux: number = pulls[at]!;
      const uy: number = pulls[at + 1]!;
      const uz: number = pulls[at + 2]!;
      const vx: number = pulls[at + 3]!;
      const vy: number = pulls[at + 4]!;
      const vz: number = pulls[at + 5]!;
      const long: number = Math.sqrt(ux * ux + uy * uy + uz * uz) - 1;
      const wide: number = Math.sqrt(vx * vx + vy * vy + vz * vz) - 1;
      const slant: number = ux * vx + uy * vy + uz * vz;
      const st: number = 3 * cell;
      sum +=
        (stiff[st]! * long * long +
          stiff[st + 1]! * wide * wide +
          stiff[st + 2]! * slant * slant) / 2;
    }
    return sum;
  }

  /** Read how the threads stand, and add their pull to the slope and their potential to a sum. */
  function pull(places: Float64Array, sum: number): number {
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      draw(places, cell, pulls);
      const ux: number = pulls[at]!;
      const uy: number = pulls[at + 1]!;
      const uz: number = pulls[at + 2]!;
      const vx: number = pulls[at + 3]!;
      const vy: number = pulls[at + 4]!;
      const vz: number = pulls[at + 5]!;
      const st: number = 3 * cell;
      const along: number = stiff[st]!;
      const across: number = stiff[st + 1]!;
      const shear: number = stiff[st + 2]!;
      const long: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const wide: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      const drawn: number = long > 0 ? along * (1 - 1 / long) : 0;
      const tightV: number = wide > 0 ? across * (1 - 1 / wide) : 0;
      const lean: number = ux * vx + uy * vy + uz * vz;
      sum +=
        (along * (long - 1) * (long - 1) +
          across * (wide - 1) * (wide - 1) +
          shear * lean * lean) / 2;
      const slant: number = shear * lean;
      threads[at] = ux;
      threads[at + 1] = uy;
      threads[at + 2] = uz;
      threads[at + 3] = vx;
      threads[at + 4] = vy;
      threads[at + 5] = vz;
      // Each thread pulls along itself. Across itself it is stiff only while it is drawn.
      hard[st] = drawn > 0 ? drawn : 0;
      hard[st + 1] = tightV > 0 ? tightV : 0;
      hard[st + 2] = slant;
      pulls[at] = drawn * ux + slant * vx;
      pulls[at + 1] = drawn * uy + slant * vy;
      pulls[at + 2] = drawn * uz + slant * vz;
      pulls[at + 3] = tightV * vx + slant * ux;
      pulls[at + 4] = tightV * vy + slant * uy;
      pulls[at + 5] = tightV * vz + slant * uz;
      share(cell, slope);
    }
    return sum;
  }

  /** Read how both threads of a triangle go over some numbers of the places. */
  function draw(values: Float64Array, cell: number, out: Float64Array): void {
    const at: number = 6 * cell;
    const c3: number = 3 * cell;
    const a: number = corners[c3]!;
    const b: number = corners[c3 + 1]!;
    const c: number = corners[c3 + 2]!;
    const sa: number = slopes[at]!;
    const ta: number = slopes[at + 1]!;
    const sb: number = slopes[at + 2]!;
    const tb: number = slopes[at + 3]!;
    const sc: number = slopes[at + 4]!;
    const tc: number = slopes[at + 5]!;
    const ax: number = values[a]!;
    const bx: number = values[b]!;
    const cx: number = values[c]!;
    out[at] = sa * ax + sb * bx + sc * cx;
    out[at + 3] = ta * ax + tb * bx + tc * cx;
    const ay: number = values[a + 1]!;
    const by: number = values[b + 1]!;
    const cy: number = values[c + 1]!;
    out[at + 1] = sa * ay + sb * by + sc * cy;
    out[at + 4] = ta * ay + tb * by + tc * cy;
    const az: number = values[a + 2]!;
    const bz: number = values[b + 2]!;
    const cz: number = values[c + 2]!;
    out[at + 2] = sa * az + sb * bz + sc * cz;
    out[at + 5] = ta * az + tb * bz + tc * cz;
  }

  /** Give the corners of a triangle what `pulls` holds of both its threads. */
  function share(cell: number, out: Float64Array): void {
    const at: number = 6 * cell;
    const c3: number = 3 * cell;
    const pu0: number = pulls[at]!;
    const pu1: number = pulls[at + 1]!;
    const pu2: number = pulls[at + 2]!;
    const pv0: number = pulls[at + 3]!;
    const pv1: number = pulls[at + 4]!;
    const pv2: number = pulls[at + 5]!;
    const to0: number = corners[c3]!;
    const s0: number = slopes[at]!;
    const t0: number = slopes[at + 1]!;
    out[to0]! += s0 * pu0 + t0 * pv0;
    out[to0 + 1]! += s0 * pu1 + t0 * pv1;
    out[to0 + 2]! += s0 * pu2 + t0 * pv2;
    const to1: number = corners[c3 + 1]!;
    const s1: number = slopes[at + 2]!;
    const t1: number = slopes[at + 3]!;
    out[to1]! += s1 * pu0 + t1 * pv0;
    out[to1 + 1]! += s1 * pu1 + t1 * pv1;
    out[to1 + 2]! += s1 * pu2 + t1 * pv2;
    const to2: number = corners[c3 + 2]!;
    const s2: number = slopes[at + 4]!;
    const t2: number = slopes[at + 5]!;
    out[to2]! += s2 * pu0 + t2 * pv0;
    out[to2 + 1]! += s2 * pu1 + t2 * pv1;
    out[to2 + 2]! += s2 * pu2 + t2 * pv2;
  }

  /** Lay together how stiff the places are against each other, but for the distances. */
  function stiffen(): void {
    blocks.set(bendings);
    for (let node: number = 0; node < count; ++node) {
      const at: number = 9 * middles[node]!;
      const f: number = firm[node]!;
      blocks[at]! += f;
      blocks[at + 4]! += f;
      blocks[at + 8]! += f;
    }
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      const st: number = 3 * cell;
      const drawn: number = hard[st]!;
      const tightV: number = hard[st + 1]!;
      const slant: number = hard[st + 2]!;
      const shear: number = stiff[st + 2]!;
      const u0: number = threads[at]!;
      const u1: number = threads[at + 1]!;
      const u2: number = threads[at + 2]!;
      const v0: number = threads[at + 3]!;
      const v1: number = threads[at + 4]!;
      const v2: number = threads[at + 5]!;
      const long: number = u0 * u0 + u1 * u1 + u2 * u2;
      const wide: number = v0 * v0 + v1 * v1 + v2 * v2;
      const along: number = long > 0 ? (stiff[st]! - drawn) / long : 0;
      const across: number = wide > 0 ? (stiff[st + 1]! - tightV) / wide : 0;
      const halfAbsSlant: number = Math.abs(slant) / 2;
      const halfSlant: number = slant / 2;
      const baseEvenU: number = drawn + halfAbsSlant;
      const baseEvenV: number = tightV + halfAbsSlant;
      const s0: number = slopes[at]!;
      const t0: number = slopes[at + 1]!;
      const s1: number = slopes[at + 2]!;
      const t1: number = slopes[at + 3]!;
      const s2: number = slopes[at + 4]!;
      const t2: number = slopes[at + 5]!;
      const c0: number = corners[st]!;
      const c1: number = corners[st + 1]!;
      const c2: number = corners[st + 2]!;
      // Precompute symmetric outer products u*u^T, v*v^T and u*v^T once for all 6 blocks of this triangle.
      const uu00: number = u0 * u0, uu01: number = u0 * u1, uu02: number = u0 * u2;
      const uu11: number = u1 * u1, uu12: number = u1 * u2, uu22: number = u2 * u2;
      const vv00: number = v0 * v0, vv01: number = v0 * v1, vv02: number = v0 * v2;
      const vv11: number = v1 * v1, vv12: number = v1 * v2, vv22: number = v2 * v2;
      const uv00: number = u0 * v0, uv01: number = u0 * v1, uv02: number = u0 * v2;
      const uv10: number = u1 * v0, uv11: number = u1 * v1, uv12: number = u1 * v2;
      const uv20: number = u2 * v0, uv21: number = u2 * v1, uv22: number = u2 * v2;
      const sym01: number = uv01 + uv10;
      const sym02: number = uv02 + uv20;
      const sym12: number = uv12 + uv21;

      // Three symmetric diagonal 3x3 blocks (0,0), (1,1), (2,2).
      for (let i: number = 0; i < 3; ++i) {
        const si: number = i === 0 ? s0 : i === 1 ? s1 : s2;
        const ti: number = i === 0 ? t0 : i === 1 ? t1 : t2;
        const diag: number = 9 * slots[at + i]!;
        const s2i: number = si * si;
        const t2i: number = ti * ti;
        const sti: number = si * ti;
        const dEven: number = baseEvenU * s2i + baseEvenV * t2i + slant * sti;
        const dUU: number = along * s2i + shear * t2i;
        const dVV: number = across * t2i + shear * s2i;
        const dUV: number = shear * sti;
        const o01: number = dUU * uu01 + dVV * vv01 + dUV * sym01;
        const o02: number = dUU * uu02 + dVV * vv02 + dUV * sym02;
        const o12: number = dUU * uu12 + dVV * vv12 + dUV * sym12;
        blocks[diag]! += dEven + dUU * uu00 + dVV * vv00 + 2 * dUV * uv00;
        blocks[diag + 1]! += o01;
        blocks[diag + 2]! += o02;
        blocks[diag + 3]! += o01;
        blocks[diag + 4]! += dEven + dUU * uu11 + dVV * vv11 + 2 * dUV * uv11;
        blocks[diag + 5]! += o12;
        blocks[diag + 6]! += o02;
        blocks[diag + 7]! += o12;
        blocks[diag + 8]! += dEven + dUU * uu22 + dVV * vv22 + 2 * dUV * uv22;
      }
      // Three upper-triangular off-diagonal pairs (0, 1), (0, 2), (1, 2) written once each.
      for (let p: number = 0; p < 3; ++p) {
        const ci: number = p === 2 ? c1 : c0;
        const cj: number = p === 0 ? c1 : c2;
        const blockIJ: number = 9 * slots[at + 3 + p]!;
        let si: number, ti: number, sj: number, tj: number;
        if (p === 0) {
          if (ci <= cj) { si = s0; ti = t0; sj = s1; tj = t1; }
          else { si = s1; ti = t1; sj = s0; tj = t0; }
        } else if (p === 1) {
          if (ci <= cj) { si = s0; ti = t0; sj = s2; tj = t2; }
          else { si = s2; ti = t2; sj = s0; tj = t0; }
        } else {
          if (ci <= cj) { si = s1; ti = t1; sj = s2; tj = t2; }
          else { si = s2; ti = t2; sj = s1; tj = t1; }
        }
        const even: number = baseEvenU * si * sj + baseEvenV * ti * tj + halfSlant * (si * tj + ti * sj);
        const uu: number = along * si * sj + shear * ti * tj;
        const vv: number = across * ti * tj + shear * si * sj;
        const uv: number = shear * ti * sj;
        const vu: number = shear * si * tj;
        if (ci === cj) {
          const sumUV: number = uv + vu;
          const m01: number = 2 * (uu * uu01 + vv * vv01) + sumUV * sym01;
          const m02: number = 2 * (uu * uu02 + vv * vv02) + sumUV * sym02;
          const m12: number = 2 * (uu * uu12 + vv * vv12) + sumUV * sym12;
          blocks[blockIJ]! += 2 * (even + uu * uu00 + vv * vv00 + sumUV * uv00);
          blocks[blockIJ + 1]! += m01;
          blocks[blockIJ + 2]! += m02;
          blocks[blockIJ + 3]! += m01;
          blocks[blockIJ + 4]! += 2 * (even + uu * uu11 + vv * vv11 + sumUV * uv11);
          blocks[blockIJ + 5]! += m12;
          blocks[blockIJ + 6]! += m02;
          blocks[blockIJ + 7]! += m12;
          blocks[blockIJ + 8]! += 2 * (even + uu * uu22 + vv * vv22 + sumUV * uv22);
        } else {
          blocks[blockIJ]! += even + uu * uu00 + vv * vv00 + (uv + vu) * uv00;
          blocks[blockIJ + 1]! += uu * uu01 + vv * vv01 + uv * uv01 + vu * uv10;
          blocks[blockIJ + 2]! += uu * uu02 + vv * vv02 + uv * uv02 + vu * uv20;
          blocks[blockIJ + 3]! += uu * uu01 + vv * vv01 + uv * uv10 + vu * uv01;
          blocks[blockIJ + 4]! += even + uu * uu11 + vv * vv11 + (uv + vu) * uv11;
          blocks[blockIJ + 5]! += uu * uu12 + vv * vv12 + uv * uv12 + vu * uv21;
          blocks[blockIJ + 6]! += uu * uu02 + vv * vv02 + uv * uv20 + vu * uv02;
          blocks[blockIJ + 7]! += uu * uu12 + vv * vv12 + uv * uv21 + vu * uv12;
          blocks[blockIJ + 8]! += even + uu * uu22 + vv * vv22 + (uv + vu) * uv22;
        }
      }
    }
  }

  /** Read into `asks` what a symmetric upper-triangular stiffness in the slots asks for a way of all places. */
  function act(goes: Float64Array, values: Float64Array): void {
    asks.fill(0);
    for (let node: number = 0; node < count; ++node) {
      const rowAt: number = 3 * node;
      let x: number = asks[rowAt]!;
      let y: number = asks[rowAt + 1]!;
      let z: number = asks[rowAt + 2]!;
      const gx: number = goes[rowAt]!;
      const gy: number = goes[rowAt + 1]!;
      const gz: number = goes[rowAt + 2]!;
      for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
        const other: number = columns[slot]!;
        const block: number = 9 * slot;
        const b0: number = values[block]!;
        const b1: number = values[block + 1]!;
        const b2: number = values[block + 2]!;
        const b3: number = values[block + 3]!;
        const b4: number = values[block + 4]!;
        const b5: number = values[block + 5]!;
        const b6: number = values[block + 6]!;
        const b7: number = values[block + 7]!;
        const b8: number = values[block + 8]!;
        if (other === rowAt) {
          x += b0 * gx + b1 * gy + b2 * gz;
          y += b3 * gx + b4 * gy + b5 * gz;
          z += b6 * gx + b7 * gy + b8 * gz;
        } else {
          const ox: number = goes[other]!;
          const oy: number = goes[other + 1]!;
          const oz: number = goes[other + 2]!;
          x += b0 * ox + b1 * oy + b2 * oz;
          y += b3 * ox + b4 * oy + b5 * oz;
          z += b6 * ox + b7 * oy + b8 * oz;
          asks[other]! += b0 * gx + b3 * gy + b6 * gz;
          asks[other + 1]! += b1 * gx + b4 * gy + b7 * gz;
          asks[other + 2]! += b2 * gx + b5 * gy + b8 * gz;
        }
      }
      asks[rowAt] = x;
      asks[rowAt + 1] = y;
      asks[rowAt + 2] = z;
    }
  }

  /** Add how the push of the folds changes with a way of all places. */
  function swing(ways: Float64Array, out: Float64Array): void {
    if (bends.length === 0) return;
    for (let fold: number = 0; fold < folds.length; ++fold) {
      let turned: number = 0;
      for (let corner: number = 0; corner < 4; ++corner)
        for (let axis: number = 0; axis < 3; ++axis)
          turned +=
            turns[12 * fold +
            3 * corner +
            axis]! * ways[ends[4 * fold +
            corner]! +
            axis]!;
      angles[fold] = turned;
    }
    bend(angles, out);
  }

  /** Add the push of the angles that the folds have opened by. */
  function bend(angles: Float64Array, out: Float64Array): void {
    moments.fill(0);
    for (const { bend: hardness, shares } of bends) {
      let [u, v, w]: [number, number, number] = [0, 0, 0];
      for (const { fold, xx, xy, yy } of shares) {
        u += xx * angles[fold]!;
        v += xy * angles[fold]!;
        w += yy * angles[fold]!;
      }
      for (const { fold, xx, xy, yy } of shares)
        moments[fold]! +=
        hardness * (u * xx +
        2 * v * xy +
        w * yy);
    }
    for (let fold: number = 0; fold < folds.length; ++fold)
      for (let corner: number = 0; corner < 4; ++corner)
        for (let axis: number = 0; axis < 3; ++axis)
          out[ends[4 * fold +
            corner]! +
            axis]! +=
            moments[fold]! * turns[12 * fold +
            3 * corner +
            axis]!;
  }

  /** Take out what a place may not do: all of one that does not move, and what leads out of its level. */
  function filter(values: Float64Array, levels: Float64Array): void {
    for (let ci: number = 0; ci < constrainedCount; ++ci) {
      const node: number = constrainedNodes[ci]!;
      const at: number = 3 * node;
      if (nodeMask[node] === 1) {
        values[at] = 0;
        values[at + 1] = 0;
        values[at + 2] = 0;
        continue;
      }
      const l4: number = 4 * node;
      const x: number = levels[l4]!;
      const y: number = levels[l4 + 1]!;
      const z: number = levels[l4 + 2]!;
      const by: number = x * values[at]! + y * values[at + 1]! + z * values[at + 2]!;
      values[at]! -= by * x;
      values[at + 1]! -= by * y;
      values[at + 2]! -= by * z;
    }
  }
}

/** A rounded-away residual or overflowing work cannot certify a substitution. */
function withinEnergy(square: number, floor: number, whole: number): boolean {
  const allowed: number = SHARE * SHARE * whole;
  return floor > 0 && floor < Infinity && whole < Infinity &&
    allowed >= Number.MIN_VALUE / Number.EPSILON &&
    square >= Number.MIN_VALUE / Number.EPSILON && square / floor <= allowed;
}

function longOf(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}

/** What of a distance acts, in one number: that it bears, and that its places slide. */
const [BEARS, SLIDES]: readonly [number, number] = [1, 2];

/** Where the pairs of places of a distance lie: all in slots, or beside them. */
const [FOUND, BESIDE]: readonly [number, number] = [1, 2];

/** Share that a step may miss, as the root of its energy. What it leaves is smaller than what the turn of the threads does. */
const SHARE: number = 1 / 1000;

/** Share of the gain that the slope promises which a way has to bring. The usual one of a backtracking search. */
const ENOUGH: number = 1e-4;

/** Halvings of a way at most. A thousandth of a step tells nothing any more. */
const HALVES: number = 10;

/** Roundings of a place in its potential, for a sheet that lies within some metres of the origin. */
const ROUNDED: number = 16;

/** How often what bears is told anew in a descent at most. A bound on the work. */
const CHANGES: number = 40;
