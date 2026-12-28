import type { ISheetFactor } from "./ISheetFactor";
import type { ISheetRelaxing } from "./ISheetRelaxing";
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
  /** Whether each bears, and whether its places slide. */
  let acts: Uint8Array = evens;
  /** How stiff one distance is, nine numbers, and the places that distances tie beside the slots. */
  const holds: Float64Array = new Float64Array(9);
  const ties: ISheetFactor.ITies = {
    count: 0,
    nodes: new Int32Array(0),
    blocks: new Float64Array(0),
  };
  const factor: ISheetFactor = prepareSheetFactor(rows, columns, order, true);
  /** Blocks that were multiplied to take the equations apart the last time, and in all turns with them since. */
  let [laid, wasted]: [number, number] = [0, Infinity];
  /** Blocks that one turn with them multiplies, and how many distances began or ceased to act since they were taken apart. */
  let [once, stale]: [number, number] = [0, 0];
  /** What the step still misses, and where that asks it to go. */
  const [left, eased]: [Float64Array, Float64Array] = [
    pushes.slice(),
    pushes.slice(),
  ];
  /** Coordinates of the last bend linearization so retries at identical points reuse `opened`, `turns` and `bendings`. */
  let lookedPoints: Float64Array | undefined;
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
      if (masses[node] !== 0) least = Math.min(least, firm[node]!);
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
    stiffen();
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
      brace();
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
      turn += solve(levels, change === 0) + 1;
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
      if (lost >= ENOUGH * share * gains - rounds)
        return { turns: turn + 1, accepted: true, gain: half > 0 ? 0 : promised > rounds ? lost / promised : 1 };
    }
    // No share of the way gains, so the sheet stays where it was.
    places.set(tried);
    let rejected = 0;
    for (const value of step) rejected = Math.max(rejected, Math.abs(value));
    return { turns: turn + 1, accepted: false, gain: 0, rejected };

    /** Go to the end of the step, and read what it adds as the slope and the stiffness show it. */
    function show(): number {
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
    for (let k: number = 0; k < size; ++k) left[k] = -slope[k]!;
    filter(left, levels);
    // A new descent starts from a zero step, including after a retry.
    // Nothing asks for a correction if every free force already balances.
    if (first && left.every((value) => value === 0)) return 0;
    for (let node: number = 0; node < count; ++node)
      for (let slot: number = rows[node]!; slot < rows[node +
        1]!; ++slot)
        keep(joined, 9 * slot, node, columns[slot]! / 3, levels);
    for (let tie: number = 0; tie < ties.count; ++tie)
      keep(ties.blocks, 9 * tie, ties.nodes[2 * tie]!, ties.nodes[2 * tie + 1]!, levels);
    for (let node: number = 0; node < count; ++node) {
      const at: number = 9 * middles[node]!;
      for (let k: number = 0; k < 9; ++k) {
        const [a, b]: [number, number] = [(k / 3) | 0, k % 3];
        joined[at +
          k]! +=
          tight * (masses[node] === 0 ? (a === b ? 1 : 0) : levels[4 * node + a]! * levels[4 * node + b]!);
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
      for (let k: number = 0; k < size; ++k) {
        left[k]! -= asks[k]!;
        whole -= step[k]! * slope[k]!;
      }
    }
    way.fill(0);
    // Each distance that changed asks for a turn of its own. So many of them are taken apart anew at once.
    if (stale * once > laid) wasted = Infinity;
    for (let own: number = 1, fresh: boolean = false; ; ) {
      // The equations are taken apart anew once the turns with the old ones have cost as much as that does.
      if (wasted > laid) {
        if (fresh) break;
        fresh = true;
        laid = factor.lay(joined, ties);
        [wasted, stale] = [0, 0];
        work += laid;
        way.fill(0);
      }
      eased.set(left);
      const cost: number = factor.solve(eased);
      filter(eased, levels);
      once = cost + product;
      wasted += cost;
      work += cost;
      let next: number = 0;
      for (let k: number = 0; k < size; ++k) next += left[k]! * eased[k]!;
      if (next <= SHARE * SHARE * whole) break;
      for (let k: number = 0; k < size; ++k)
        way[k] = eased[k]! + (next /
        own) * way[k]!;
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
      // For a fresh factor the quadratic form includes at least the inertia
      // of every free direction and the holding stiffness of every other.
      // Stretch, bending and contact add positive semidefinite terms. Thus
      // r' A^-1 r <= |r|² / least. Otherwise keep the full energy check.
      if (fresh && least > 0 && square / least <= SHARE * SHARE * whole) break;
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
      values.fill(0, at, at + 9);
      return;
    }
    const [x, y, z]: [number, number, number] = [
      levels[4 * a]!,
      levels[4 * a + 1]!,
      levels[4 * a + 2]!,
    ];
    if (x !== 0 || y !== 0 || z !== 0)
      for (let k: number = at; k < at + 3; ++k) {
        const by: number = x * values[k]! +
          y * values[k +
          3]! +
          z * values[k +
          6]!;
        values[k]! -= by * x;
        values[k + 3]! -= by * y;
        values[k + 6]! -= by * z;
      }
    const [u, v, w]: [number, number, number] = [
      levels[4 * b]!,
      levels[4 * b + 1]!,
      levels[4 * b + 2]!,
    ];
    if (u !== 0 || v !== 0 || w !== 0)
      for (let k: number = at; k < at + 9; k += 3) {
        const by: number = u * values[k]! +
          v * values[k +
          1]! +
          w * values[k +
          2]!;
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
      [evens, acts, states, nests] = [new Uint8Array(room), new Uint8Array(room), new Uint8Array(room), new Int32Array(room)];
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
      for (let k: number = starts[gap]!; k < starts[gap + 1]!; ++k) {
        const at: number = leaning[k]!;
        const share: number = leans[k]!;
        x += share * places[at]!;
        y += share * places[at + 1]!;
        z += share * places[at + 2]!;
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
      const [ux, uy, uz]: [number, number, number] = [
        pulls[at]!,
        pulls[at + 1]!,
        pulls[at + 2]!,
      ];
      const [vx, vy, vz]: [number, number, number] = [
        pulls[at + 3]!,
        pulls[at + 4]!,
        pulls[at + 5]!,
      ];
      const [long, wide]: [number, number] = [
        Math.sqrt(ux * ux + uy * uy + uz * uz) - 1,
        Math.sqrt(vx * vx + vy * vy + vz * vz) - 1,
      ];
      const slant: number = ux * vx + uy * vy + uz * vz;
      sum +=
        (stiff[3 *
        cell]! * long * long +
        stiff[3 * cell +
        1]! * wide * wide +
        stiff[3 * cell +
        2]! * slant * slant) / 2;
    }
    return sum;
  }

  /** Read how the threads stand, and add their pull to the slope and their potential to a sum. */
  function pull(places: Float64Array, sum: number): number {
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      draw(places, cell, pulls);
      const [ux, uy, uz]: [number, number, number] = [
        pulls[at]!,
        pulls[at + 1]!,
        pulls[at + 2]!,
      ];
      const [vx, vy, vz]: [number, number, number] = [
        pulls[at + 3]!,
        pulls[at + 4]!,
        pulls[at + 5]!,
      ];
      const [along, across, shear]: [number, number, number] = [
        stiff[3 * cell]!,
        stiff[3 * cell + 1]!,
        stiff[3 * cell + 2]!,
      ];
      const long: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const wide: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      const drawn: number = long > 0 ? along * (1 - 1 / long) : 0;
      const tight: number = wide > 0 ? across * (1 - 1 / wide) : 0;
      const lean: number = ux * vx + uy * vy + uz * vz;
      sum +=
        (along * (long -
        1) * (long -
        1) +
        across * (wide -
        1) * (wide -
        1) +
        shear * lean * lean) / 2;
      const slant: number = shear * lean;
      for (let k: number = at; k < at + 6; ++k) threads[k] = pulls[k]!;
      // Each thread pulls along itself. Across itself it is stiff only while it is drawn.
      hard[3 * cell] = Math.max(0, drawn);
      hard[3 * cell + 1] = Math.max(0, tight);
      hard[3 * cell + 2] = slant;
      pulls[at] = drawn * ux + slant * vx;
      pulls[at + 1] = drawn * uy + slant * vy;
      pulls[at + 2] = drawn * uz + slant * vz;
      pulls[at + 3] = tight * vx + slant * ux;
      pulls[at + 4] = tight * vy + slant * uy;
      pulls[at + 5] = tight * vz + slant * uz;
      share(cell, slope);
    }
    return sum;
  }

  /** Read how both threads of a triangle go over some numbers of the places. */
  function draw(values: Float64Array, cell: number, out: Float64Array): void {
    const at: number = 6 * cell;
    const [a, b, c]: [number, number, number] = [
      corners[3 * cell]!,
      corners[3 * cell + 1]!,
      corners[3 * cell + 2]!,
    ];
    const [sa, ta, sb, tb, sc, tc]: [number, number, number, number, number, number] =
      [
        slopes[at]!,
        slopes[at + 1]!,
        slopes[at + 2]!,
        slopes[at + 3]!,
        slopes[at + 4]!,
        slopes[at + 5]!,
      ];
    for (let axis: number = 0; axis < 3; ++axis) {
      const [x, y, z]: [number, number, number] = [
        values[a + axis]!,
        values[b + axis]!,
        values[c + axis]!,
      ];
      out[at + axis] = sa * x + sb * y + sc * z;
      out[at + 3 + axis] = ta * x + tb * y + tc * z;
    }
  }

  /** Give the corners of a triangle what `pulls` holds of both its threads. */
  function share(cell: number, out: Float64Array): void {
    const at: number = 6 * cell;
    for (let corner: number = 0; corner < 3; ++corner) {
      const to: number = corners[3 * cell + corner]!;
      const [s, t]: [number, number] = [
        slopes[at + 2 * corner]!,
        slopes[at + 2 * corner + 1]!,
      ];
      out[to]! += s * pulls[at]! + t * pulls[at + 3]!;
      out[to + 1]! += s * pulls[at + 1]! + t * pulls[at + 4]!;
      out[to + 2]! += s * pulls[at + 2]! + t * pulls[at + 5]!;
    }
  }

  /** Lay together how stiff the places are against each other, but for the distances. */
  function stiffen(): void {
    blocks.set(bendings);
    for (let node: number = 0; node < count; ++node) {
      const at: number = 9 * middles[node]!;
      blocks[at]! += firm[node]!;
      blocks[at + 4]! += firm[node]!;
      blocks[at + 8]! += firm[node]!;
    }
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      const drawn: number = hard[3 * cell]!;
      const tight: number = hard[3 * cell + 1]!;
      const slant: number = hard[3 * cell + 2]!;
      const shear: number = stiff[3 * cell + 2]!;
      const u0: number = threads[at]!;
      const u1: number = threads[at + 1]!;
      const u2: number = threads[at + 2]!;
      const v0: number = threads[at + 3]!;
      const v1: number = threads[at + 4]!;
      const v2: number = threads[at + 5]!;
      const long: number = u0 * u0 + u1 * u1 + u2 * u2;
      const wide: number = v0 * v0 + v1 * v1 + v2 * v2;
      const along: number = long > 0 ? (stiff[3 * cell]! - drawn) / long : 0;
      const across: number = wide > 0
        ? (stiff[3 * cell + 1]! - tight) / wide
        : 0;
      const halfAbsSlant: number = Math.abs(slant) / 2;
      const halfSlant: number = slant / 2;
      const baseEvenU: number = drawn + halfAbsSlant;
      const baseEvenV: number = tight + halfAbsSlant;
      const s0: number = slopes[at]!;
      const t0: number = slopes[at + 1]!;
      const s1: number = slopes[at + 2]!;
      const t1: number = slopes[at + 3]!;
      const s2: number = slopes[at + 4]!;
      const t2: number = slopes[at + 5]!;
      const sArr: readonly [number, number, number] = [s0, s1, s2];
      const tArr: readonly [number, number, number] = [t0, t1, t2];
      const uArr: readonly [number, number, number] = [u0, u1, u2];
      const vArr: readonly [number, number, number] = [v0, v1, v2];
      const cellSlots: number = 6 * cell;
      const c0: number = corners[3 * cell]!;
      const c1: number = corners[3 * cell + 1]!;
      const c2: number = corners[3 * cell + 2]!;
      const cArr: readonly [number, number, number] = [c0, c1, c2];
      for (let i: number = 0; i < 3; ++i) {
        const si: number = sArr[i]!;
        const ti: number = tArr[i]!;
        // Diagonal 3x3 block (i, i) is symmetric.
        const diag: number = 9 * slots[cellSlots + i]!;
        const dEven: number = baseEvenU * si * si + baseEvenV * ti * ti + slant * si * ti;
        const dUU: number = along * si * si + shear * ti * ti;
        const dVV: number = across * ti * ti + shear * si * si;
        const dUV: number = shear * ti * si;
        for (let a: number = 0; a < 3; ++a) {
          const ua: number = uArr[a]!;
          const va: number = vArr[a]!;
          const cu: number = dUU * ua + dUV * va;
          const cv: number = dUV * ua + dVV * va;
          blocks[diag + 4 * a]! += dEven + cu * ua + cv * va;
          for (let b: number = a + 1; b < 3; ++b) {
            const val: number = cu * uArr[b]! + cv * vArr[b]!;
            blocks[diag + 3 * a + b]! += val;
            blocks[diag + 3 * b + a]! += val;
          }
        }
      }
      // Three upper-triangular off-diagonal pairs (0, 1), (0, 2), (1, 2) written once each.
      for (let p: number = 0; p < 3; ++p) {
        const rawI: number = p === 2 ? 1 : 0;
        const rawJ: number = p === 0 ? 1 : 2;
        const ci: number = cArr[rawI]!;
        const cj: number = cArr[rawJ]!;
        const blockIJ: number = 9 * slots[cellSlots + 3 + p]!;
        const row: number = ci <= cj ? rawI : rawJ;
        const col: number = ci <= cj ? rawJ : rawI;
        const si: number = sArr[row]!;
        const ti: number = tArr[row]!;
        const sj: number = sArr[col]!;
        const tj: number = tArr[col]!;
        const even: number = baseEvenU * si * sj + baseEvenV * ti * tj + halfSlant * (si * tj + ti * sj);
        const uu: number = along * si * sj + shear * ti * tj;
        const vv: number = across * ti * tj + shear * si * sj;
        const uv: number = shear * ti * sj;
        const vu: number = shear * si * tj;
        if (ci === cj) {
          for (let a: number = 0; a < 3; ++a) {
            const ua: number = uArr[a]!;
            const va: number = vArr[a]!;
            const cu: number = uu * ua + vu * va;
            const cv: number = uv * ua + vv * va;
            blocks[blockIJ + 4 * a]! += 2 * even;
            for (let b: number = 0; b < 3; ++b) {
              const val: number = cu * uArr[b]! + cv * vArr[b]!;
              blocks[blockIJ + 3 * a + b]! += val;
              blocks[blockIJ + 3 * b + a]! += val;
            }
          }
        } else {
          for (let a: number = 0; a < 3; ++a) {
            const ua: number = uArr[a]!;
            const va: number = vArr[a]!;
            const cu: number = uu * ua + vu * va;
            const cv: number = uv * ua + vv * va;
            blocks[blockIJ + 4 * a]! += even;
            for (let b: number = 0; b < 3; ++b)
              blocks[blockIJ + 3 * a + b]! += cu * uArr[b]! + cv * vArr[b]!;
          }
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
    for (let node: number = 0; node < count; ++node) {
      const at: number = 3 * node;
      if (masses[node] === 0) {
        values.fill(0, at, at + 3);
        continue;
      }
      const [x, y, z]: [number, number, number] = [
        levels[4 * node]!,
        levels[4 * node + 1]!,
        levels[4 * node + 2]!,
      ];
      const by: number = x * values[at]! +
        y * values[at +
        1]! +
        z * values[at +
        2]!;
      values[at]! -= by * x;
      values[at + 1]! -= by * y;
      values[at + 2]! -= by * z;
    }
  }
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
