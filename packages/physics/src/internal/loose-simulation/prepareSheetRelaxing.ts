import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseSheet } from "./ILooseSheet";
import type { ISheetRelaxing } from "./ISheetRelaxing";
import { foldMoves } from "./foldMoves";
import { readFoldOpening } from "./readFoldOpening";

/**
 * Prepare to bring the potential of a sheet down for all its places at once, in long steps.
 *
 * A step seeks the least of the stretch, shear, bend, weight and inertia by the slope and the stiffness that they have
 * where the sheet stands. The equations of all places are solved together by conjugate gradients, since a round that
 * takes one place after the other carries a pull only one edge far, and a cloth is much stiffer than it is heavy. A place
 * that is held on a plane, or pressed against one, moves in that plane alone.
 *
 * Of the stiffness the parts that could turn the least into a greatest are left out.
 *
 * @param nodes Number of the place of each point. Points that are sewn together share one.
 * @param count How many places there are.
 * @param masses Kilograms at each place, 0 for one that does not move.
 * @param gravity Metres per second squared.
 * @param seconds How long a step is.
 * @reference D. Baraff and A. Witkin, Large steps in cloth simulation, SIGGRAPH 1998: one implicit step by conjugate
 *   gradients whose vectors are filtered to what the contacts leave free
 * @reference L. Armijo, Minimization of functions having Lipschitz continuous first partial derivatives, Pacific J. Math.
 *   16, 1966: a way is halved until it gains
 * @reference [Newton](https://github.com/newton-physics/newton): the filtered gradients with the inverse stiffness of
 *   each place before them, for cloth
 */
export function prepareSheetRelaxing(
  { areas, slopes, mesh: { cells }, folds, curvatures }: Pick<ILooseSheet, "areas" | "slopes" | "mesh" | "folds" | "curvatures">,
  fabrics: readonly ILooseFabric[],
  nodes: ArrayLike<number>,
  count: number,
  masses: Float64Array,
  gravity: readonly [number, number, number],
  seconds: number,
): ISheetRelaxing {
  const total: number = areas.length;
  const corners: Int32Array = Int32Array.from(cells, (point) => 3 * nodes[point]!);
  const ends: Int32Array = Int32Array.from(folds.flatMap(({ points }) => points.map((point) => 3 * nodes[point]!)));
  /** Newtons per metre of both threads and of the shear, by the area of each triangle. */
  const stiff: Float64Array = new Float64Array(3 * total);
  let hardest: number = 0;
  for (let cell: number = 0; cell < total; ++cell) {
    const { stretch, across, shear } = fabrics[cell]!;
    stiff.set([areas[cell]! * stretch!, areas[cell]! * across!, areas[cell]! * shear!], 3 * cell);
    hardest = Math.max(hardest, stretch!, across!);
  }
  /** Of each share of a fold in the bend of a triangle its fold and three numbers. */
  const bends: readonly { readonly bend: number; readonly shares: readonly ILooseSheet.ICurvature[] }[] =
    curvatures.flatMap((shares, cell) => {
      const bend: number = areas[cell]! * fabrics[cell]!.bend;
      return bend > 0 && shares.length > 0 ? [{ bend, shares }] : [];
    });

  const size: number = 3 * count;
  const pushes: Float64Array = new Float64Array(size);
  const stood: Float64Array = new Float64Array(size);
  const firm: Float64Array = masses.map((mass) => mass / (seconds * seconds));
  const angles: Float64Array = new Float64Array(folds.length);
  const moments: Float64Array = new Float64Array(folds.length);
  const turns: Float64Array = new Float64Array(12 * folds.length);
  /** The slope of the potential, what is left of it, the way of a turn, what that asks for, and the step. */
  const [slope, left, way]: [Float64Array, Float64Array, Float64Array] = [pushes.slice(), pushes.slice(), pushes.slice()];
  const [asks, step, eased, tried]: [Float64Array, Float64Array, Float64Array, Float64Array] =
    [pushes.slice(), pushes.slice(), pushes.slice(), pushes.slice()];
  /** Both threads of each triangle as unit ways, and their stiffness along and across themselves. */
  const threads: Float64Array = new Float64Array(6 * total);
  const pulls: Float64Array = new Float64Array(6 * total);
  const hard: Float64Array = new Float64Array(3 * total);
  /** Inverse of the stiffness around each place, its three rows from the diagonal on. */
  const gives: Float64Array = new Float64Array(6 * count);
  /** Up to two unit ways, square to each other, that each place may not go. */
  const barred: Float64Array = new Float64Array(6 * count);
  return { look, descend };

  /** Read what bends, weighs and moves on where the sheet stands now. */
  function look(points: Float64Array, places: Float64Array, moves: Float64Array): void {
    stood.set(places);
    for (let k: number = 0; k < size; ++k) {
      const node: number = (k / 3) | 0;
      pushes[k] = -masses[node]! * gravity[k % 3]! - firm[node]! * moves[k]!;
    }
    for (let fold: number = 0; fold < folds.length; ++fold) {
      const { points: [a, b, c, d], angle } = folds[fold]!;
      angles[fold] = readFoldOpening(foldMoves(points, a, b, c, d, turns.subarray(12 * fold, 12 * fold + 12)), angle);
    }
    bend(pushes);
  }

  function descend(places: Float64Array, { levels, walls, gaps }: ISheetRelaxing.IBounds): ISheetRelaxing.IDescent {
    slope.set(pushes);
    for (let k: number = 0; k < size; ++k) {
      step[k] = places[k]! - stood[k]!;
      slope[k]! += firm[(k / 3) | 0]! * step[k]!;
    }
    swing(step, slope);
    pull(places);
    const kept: readonly ISheetRelaxing.IGap[] = gaps.filter(({ nodes: own, shares, up, need, even }) => {
      let [gap, pressed]: [number, number] = [-need, 0];
      for (let k: number = 0; k < own.length; ++k)
        for (let axis: number = 0; axis < 3; ++axis) {
          gap += shares[k]! * up[axis]! * places[3 * own[k]! + axis]!;
          pressed += shares[k]! * up[axis]! * slope[3 * own[k]! + axis]!;
        }
      if (gap >= 0 && !even) return gap <= TOUCH && pressed > 0;
      for (let k: number = 0; k < own.length; ++k)
        for (let axis: number = 0; axis < 3; ++axis) slope[3 * own[k]! + axis]! += TIGHT * hardest * gap * shares[k]! * up[axis]!;
      return true;
    });
    bar(places, levels, walls);
    ease(kept);

    // Conjugate gradients. What a place may not do is taken out of each vector.
    step.fill(0);
    for (let k: number = 0; k < size; ++k) left[k] = masses[(k / 3) | 0]! > 0 ? -slope[k]! : 0;
    filter(left);
    let own: number = loosen();
    way.set(eased);
    const enough: number = SHARE * SHARE * own;
    let turn: number = 0;
    while (own > enough && turn < TURNS) {
      ++turn;
      act(way, kept);
      let work: number = 0;
      for (let k: number = 0; k < size; ++k) work += way[k]! * asks[k]!;
      const goes: number = own / work;
      for (let k: number = 0; k < size; ++k) {
        step[k]! += goes * way[k]!;
        left[k]! -= goes * asks[k]!;
      }
      const next: number = loosen();
      for (let k: number = 0; k < size; ++k) way[k] = eased[k]! + (next / own) * way[k]!;
      own = next;
    }
    // Contacts that begin or end on the way make the least of the step no least of all. Go only as far as it gains.
    let gains: number = 0;
    for (let k: number = 0; k < size; ++k) gains -= slope[k]! * step[k]!;
    // Near the least a way gains less than what the sum of so many numbers is rounded by.
    const before: number = weigh(places, gaps);
    const began: number = before + Number.EPSILON * size * Math.abs(before);
    tried.set(places);
    let share: number = 1;
    for (let half: number = 0; half < HALVES; ++half, share /= 2) {
      ++turn;
      for (let k: number = 0; k < size; ++k) places[k] = tried[k]! + share * step[k]!;
      if (weigh(places, gaps) <= began - ENOUGH * share * gains) break;
    }
    return { turns: turn + 1, whole: share === 1 };
  }

  /** The potential of a step, but for what stays the same in all of it. */
  function weigh(places: Float64Array, gaps: readonly ISheetRelaxing.IGap[]): number {
    let sum: number = 0;
    for (let k: number = 0; k < size; ++k) {
      const gone: number = places[k]! - stood[k]!;
      eased[k] = gone;
      left[k] = 0;
      sum += (pushes[k]! + (firm[(k / 3) | 0]! * gone) / 2) * gone;
    }
    if (bends.length > 0) {
      swing(eased, left);
      for (let k: number = 0; k < size; ++k) sum += (left[k]! * eased[k]!) / 2;
    }
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      draw(places, cell, pulls);
      const [ux, uy, uz]: [number, number, number] = [pulls[at]!, pulls[at + 1]!, pulls[at + 2]!];
      const [vx, vy, vz]: [number, number, number] = [pulls[at + 3]!, pulls[at + 4]!, pulls[at + 5]!];
      const [long, wide]: [number, number] = [Math.sqrt(ux * ux + uy * uy + uz * uz) - 1, Math.sqrt(vx * vx + vy * vy + vz * vz) - 1];
      const slant: number = ux * vx + uy * vy + uz * vz;
      sum += (stiff[3 * cell]! * long * long + stiff[3 * cell + 1]! * wide * wide + stiff[3 * cell + 2]! * slant * slant) / 2;
    }
    for (const { nodes: own, shares, up, need, even } of gaps) {
      let gap: number = -need;
      for (let k: number = 0; k < own.length; ++k)
        for (let axis: number = 0; axis < 3; ++axis) gap += shares[k]! * up[axis]! * places[3 * own[k]! + axis]!;
      if (gap < 0 || even) sum += (TIGHT * hardest * gap * gap) / 2;
    }
    return sum;
  }

  /** Read how the threads stand, and add their pull to the slope. */
  function pull(places: Float64Array): void {
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      draw(places, cell, pulls);
      const [ux, uy, uz]: [number, number, number] = [pulls[at]!, pulls[at + 1]!, pulls[at + 2]!];
      const [vx, vy, vz]: [number, number, number] = [pulls[at + 3]!, pulls[at + 4]!, pulls[at + 5]!];
      const [along, across, shear]: [number, number, number] = [stiff[3 * cell]!, stiff[3 * cell + 1]!, stiff[3 * cell + 2]!];
      const long: number = Math.sqrt(ux * ux + uy * uy + uz * uz);
      const wide: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      const drawn: number = long > 0 ? along * (1 - 1 / long) : 0;
      const tight: number = wide > 0 ? across * (1 - 1 / wide) : 0;
      const slant: number = shear * (ux * vx + uy * vy + uz * vz);
      threads.set([ux, uy, uz, vx, vy, vz], at);
      // Each thread pulls along itself. Across itself it is stiff only while it is drawn.
      hard.set([Math.max(0, drawn), Math.max(0, tight), slant], 3 * cell);
      pulls.set([
        drawn * ux + slant * vx, drawn * uy + slant * vy, drawn * uz + slant * vz,
        tight * vx + slant * ux, tight * vy + slant * uy, tight * vz + slant * uz,
      ], at);
      share(cell, slope);
    }
  }

  /** Read how both threads of a triangle go over some numbers of the places. */
  function draw(values: Float64Array, cell: number, out: Float64Array): void {
    const at: number = 6 * cell;
    const [a, b, c]: [number, number, number] = [corners[3 * cell]!, corners[3 * cell + 1]!, corners[3 * cell + 2]!];
    const [sa, ta, sb, tb, sc, tc]: [number, number, number, number, number, number] =
      [slopes[at]!, slopes[at + 1]!, slopes[at + 2]!, slopes[at + 3]!, slopes[at + 4]!, slopes[at + 5]!];
    for (let axis: number = 0; axis < 3; ++axis) {
      const [x, y, z]: [number, number, number] = [values[a + axis]!, values[b + axis]!, values[c + axis]!];
      out[at + axis] = sa * x + sb * y + sc * z;
      out[at + 3 + axis] = ta * x + tb * y + tc * z;
    }
  }

  /** Give the corners of a triangle what `pulls` holds of both its threads. */
  function share(cell: number, out: Float64Array): void {
    const at: number = 6 * cell;
    for (let corner: number = 0; corner < 3; ++corner) {
      const to: number = corners[3 * cell + corner]!;
      const [s, t]: [number, number] = [slopes[at + 2 * corner]!, slopes[at + 2 * corner + 1]!];
      out[to]! += s * pulls[at]! + t * pulls[at + 3]!;
      out[to + 1]! += s * pulls[at + 1]! + t * pulls[at + 4]!;
      out[to + 2]! += s * pulls[at + 2]! + t * pulls[at + 5]!;
    }
  }

  /** Read into `asks` what the stiffness asks for a way of all places. */
  function act(ways: Float64Array, gaps: readonly ISheetRelaxing.IGap[]): void {
    for (let k: number = 0; k < size; ++k) asks[k] = firm[(k / 3) | 0]! * ways[k]!;
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      draw(ways, cell, pulls);
      const [ux, uy, uz]: [number, number, number] = [threads[at]!, threads[at + 1]!, threads[at + 2]!];
      const [vx, vy, vz]: [number, number, number] = [threads[at + 3]!, threads[at + 4]!, threads[at + 5]!];
      const [dx, dy, dz]: [number, number, number] = [pulls[at]!, pulls[at + 1]!, pulls[at + 2]!];
      const [ex, ey, ez]: [number, number, number] = [pulls[at + 3]!, pulls[at + 4]!, pulls[at + 5]!];
      const [drawn, tight, slant]: [number, number, number] = [hard[3 * cell]!, hard[3 * cell + 1]!, hard[3 * cell + 2]!];
      const long: number = ux * ux + uy * uy + uz * uz;
      const wide: number = vx * vx + vy * vy + vz * vz;
      const half: number = Math.abs(slant) / 2;
      const p: number = long > 0 ? ((stiff[3 * cell]! - drawn) * (ux * dx + uy * dy + uz * dz)) / long : 0;
      const q: number = wide > 0 ? ((stiff[3 * cell + 1]! - tight) * (vx * ex + vy * ey + vz * ez)) / wide : 0;
      const m: number = stiff[3 * cell + 2]! * (vx * dx + vy * dy + vz * dz + ux * ex + uy * ey + uz * ez);
      const [own, other]: [number, number] = [drawn + half, tight + half];
      const both: number = slant / 2;
      pulls[at] = p * ux + own * dx + both * ex + m * vx;
      pulls[at + 1] = p * uy + own * dy + both * ey + m * vy;
      pulls[at + 2] = p * uz + own * dz + both * ez + m * vz;
      pulls[at + 3] = q * vx + other * ex + both * dx + m * ux;
      pulls[at + 4] = q * vy + other * ey + both * dy + m * uy;
      pulls[at + 5] = q * vz + other * ez + both * dz + m * uz;
      share(cell, asks);
    }
    swing(ways, asks);
    for (const { nodes: own, shares, up } of gaps) {
      let goes: number = 0;
      for (let k: number = 0; k < own.length; ++k)
        for (let axis: number = 0; axis < 3; ++axis) goes += shares[k]! * up[axis]! * ways[3 * own[k]! + axis]!;
      for (let k: number = 0; k < own.length; ++k)
        for (let axis: number = 0; axis < 3; ++axis) asks[3 * own[k]! + axis]! += TIGHT * hardest * goes * shares[k]! * up[axis]!;
    }
    filter(asks);
  }

  /** Add how the push of the folds changes with a way of all places. */
  function swing(ways: Float64Array, out: Float64Array): void {
    if (bends.length === 0) return;
    for (let fold: number = 0; fold < folds.length; ++fold) {
      let turned: number = 0;
      for (let corner: number = 0; corner < 4; ++corner)
        for (let axis: number = 0; axis < 3; ++axis)
          turned += turns[12 * fold + 3 * corner + axis]! * ways[ends[4 * fold + corner]! + axis]!;
      angles[fold] = turned;
    }
    bend(out);
  }

  /** Add the push of the angles that the folds have opened by. */
  function bend(out: Float64Array): void {
    moments.fill(0);
    for (const { bend: hardness, shares } of bends) {
      let [u, v, w]: [number, number, number] = [0, 0, 0];
      for (const { fold, xx, xy, yy } of shares) {
        u += xx * angles[fold]!;
        v += xy * angles[fold]!;
        w += yy * angles[fold]!;
      }
      for (const { fold, xx, xy, yy } of shares) moments[fold]! += hardness * (u * xx + 2 * v * xy + w * yy);
    }
    for (let fold: number = 0; fold < folds.length; ++fold)
      for (let corner: number = 0; corner < 4; ++corner)
        for (let axis: number = 0; axis < 3; ++axis)
          out[ends[4 * fold + corner]! + axis]! += moments[fold]! * turns[12 * fold + 3 * corner + axis]!;
  }

  /** Read which ways each place may not go. A wall that nothing presses it against bars none. */
  function bar(places: Float64Array, levels: Float64Array, walls: Float64Array): void {
    barred.fill(0);
    for (let node: number = 0; node < count; ++node) {
      const [at, four, six]: [number, number, number] = [3 * node, 4 * node, 6 * node];
      for (let axis: number = 0; axis < 3; ++axis) barred[six + axis] = levels[four + axis]!;
      const [x, y, z]: [number, number, number] = [walls[four]!, walls[four + 1]!, walls[four + 2]!];
      if (x === 0 && y === 0 && z === 0) continue;
      const free: number = x * places[at]! + y * places[at + 1]! + z * places[at + 2]! - walls[four + 3]!;
      if (free > TOUCH) continue;
      const lean: number = x * barred[six]! + y * barred[six + 1]! + z * barred[six + 2]!;
      const rest: number = Math.sqrt(Math.max(0, 1 - lean * lean));
      // A wall along the level bars nothing more.
      if (rest * rest <= 4 * Number.EPSILON) continue;
      const [u, v, w]: [number, number, number] =
        [(x - lean * barred[six]!) / rest, (y - lean * barred[six + 1]!) / rest, (z - lean * barred[six + 2]!) / rest];
      // What the level holds already does not press.
      if (u * slope[at]! + v * slope[at + 1]! + w * slope[at + 2]! > 0) barred.set([u, v, w], six + 3);
    }
  }

  function filter(values: Float64Array): void {
    for (let node: number = 0; node < count; ++node) {
      const at: number = 3 * node;
      if (masses[node] === 0) {
        values.fill(0, at, at + 3);
        continue;
      }
      for (let six: number = 6 * node; six < 6 * node + 6; six += 3) {
        const [x, y, z]: [number, number, number] = [barred[six]!, barred[six + 1]!, barred[six + 2]!];
        const by: number = x * values[at]! + y * values[at + 1]! + z * values[at + 2]!;
        values[at]! -= by * x;
        values[at + 1]! -= by * y;
        values[at + 2]! -= by * z;
      }
    }
  }

  /** Invert the stiffness around each place, with all others standing. */
  function ease(gaps: readonly ISheetRelaxing.IGap[]): void {
    for (let node: number = 0; node < count; ++node) gives.set([firm[node]!, 0, 0, firm[node]!, 0, firm[node]!], 6 * node);
    const add = (to: number, by: number, x: number, y: number, z: number): void => {
      gives[to]! += by * x * x;
      gives[to + 1]! += by * x * y;
      gives[to + 2]! += by * x * z;
      gives[to + 3]! += by * y * y;
      gives[to + 4]! += by * y * z;
      gives[to + 5]! += by * z * z;
    };
    for (let cell: number = 0; cell < total; ++cell) {
      const at: number = 6 * cell;
      const [ux, uy, uz]: [number, number, number] = [threads[at]!, threads[at + 1]!, threads[at + 2]!];
      const [vx, vy, vz]: [number, number, number] = [threads[at + 3]!, threads[at + 4]!, threads[at + 5]!];
      const [drawn, tight, slant]: [number, number, number] = [hard[3 * cell]!, hard[3 * cell + 1]!, hard[3 * cell + 2]!];
      const long: number = ux * ux + uy * uy + uz * uz;
      const wide: number = vx * vx + vy * vy + vz * vz;
      for (let corner: number = 0; corner < 3; ++corner) {
        const to: number = 2 * corners[3 * cell + corner]!;
        const [s, t]: [number, number] = [slopes[at + 2 * corner]!, slopes[at + 2 * corner + 1]!];
        if (long > 0) add(to, ((stiff[3 * cell]! - drawn) * s * s) / long, ux, uy, uz);
        if (wide > 0) add(to, ((stiff[3 * cell + 1]! - tight) * t * t) / wide, vx, vy, vz);
        add(to, stiff[3 * cell + 2]!, s * vx + t * ux, s * vy + t * uy, s * vz + t * uz);
        const even: number = drawn * s * s + tight * t * t + (Math.abs(slant) * (s * s + t * t)) / 2 + slant * s * t;
        gives[to]! += even;
        gives[to + 3]! += even;
        gives[to + 5]! += even;
      }
    }
    for (const { bend: hardness, shares } of bends)
      for (const { fold, xx, xy, yy } of shares)
        for (let corner: number = 0; corner < 4; ++corner) {
          const from: number = 12 * fold + 3 * corner;
          add(2 * ends[4 * fold + corner]!, hardness * (xx * xx + 2 * xy * xy + yy * yy), turns[from]!, turns[from + 1]!, turns[from + 2]!);
        }
    for (const { nodes: own, shares, up } of gaps)
      for (let k: number = 0; k < own.length; ++k) add(6 * own[k]!, TIGHT * hardest * shares[k]! * shares[k]!, ...up);
    for (let node: number = 0; node < count; ++node) {
      if (masses[node] === 0) continue;
      const six: number = 6 * node;
      const [xx, xy, xz, yy, yz, zz]: [number, number, number, number, number, number] =
        [gives[six]!, gives[six + 1]!, gives[six + 2]!, gives[six + 3]!, gives[six + 4]!, gives[six + 5]!];
      // The inverse of a symmetric matrix by its cofactors.
      const [a, b, c]: [number, number, number] = [yy * zz - yz * yz, xz * yz - xy * zz, xy * yz - xz * yy];
      const by: number = 1 / (xx * a + xy * b + xz * c);
      gives.set([a * by, b * by, c * by, (xx * zz - xz * xz) * by, (xy * xz - xx * yz) * by, (xx * yy - xy * xy) * by], six);
    }
  }

  /** Read into `eased` where each place would go alone, and how much that gains. */
  function loosen(): number {
    for (let node: number = 0; node < count; ++node) {
      const [at, six]: [number, number] = [3 * node, 6 * node];
      const [x, y, z]: [number, number, number] = [left[at]!, left[at + 1]!, left[at + 2]!];
      eased[at] = gives[six]! * x + gives[six + 1]! * y + gives[six + 2]! * z;
      eased[at + 1] = gives[six + 1]! * x + gives[six + 3]! * y + gives[six + 4]! * z;
      eased[at + 2] = gives[six + 2]! * x + gives[six + 4]! * y + gives[six + 5]! * z;
    }
    filter(eased);
    let gains: number = 0;
    for (let k: number = 0; k < size; ++k) gains += left[k]! * eased[k]!;
    return gains;
  }
}

/** Share of the slope that a step may leave, since the next one starts from a new slope. */
const SHARE: number = 1 / 100;

/** Turns after which a step is taken as it is. A bound on the work. */
const TURNS: number = 400;

/** Share of the gain that the slope promises which a way has to bring. The usual one of a backtracking search. */
const ENOUGH: number = 1e-4;

/** Halvings of a way at most. One that is a thousandth of the least of the step gains nothing any more. */
const HALVES: number = 10;

/** How much stiffer than the hardest thread a distance between places is. Its rest is mended behind the step. */
const TIGHT: number = 10;

/** Metres within which two things touch. Far below what is seen or kept clear, above what rounding leaves. */
const TOUCH: number = 1e-9;
