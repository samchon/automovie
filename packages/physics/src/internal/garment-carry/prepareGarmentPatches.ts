import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IGarmentWall } from "./IGarmentWall";
import { orderPatches } from "./orderPatches";

/**
 * Move whole patches of a cloth together. A round over single edges carries a
 * pull one edge far, so cloth that has to slide over hundreds of edges would
 * take thousands of them.
 *
 * Every particle follows the patches near it by weights that fall to nothing at
 * their rims. The pull of all stretched edges is gathered on the patches, solved
 * there at once and handed back by the same weights: a Galerkin correction. A
 * particle that lies on a surface moves along it, in the matrix as in the pull
 * and in the step. A step is kept only while the edges' stretch falls.
 *
 * @reference H. Wang et al., Multi-resolution isotropic strain limiting, ACM
 *   Trans. Graph. 29(6), 2010: stretch is limited on coarse resolutions as well,
 *   since it converges slowly on the fine one alone. The patches, their weights
 *   and the contact inside the matrix are chosen here.
 *
 * @param props.count Particles of the cloth.
 * @param props.sides Pairs of particles that an edge, a button or a stitch joins.
 * @param props.lengths Length of each pair as it was worn.
 * @param props.held Particles that are drawn back to where the skin carries them.
 * @param props.hold Adds that draw at `positions` to `out`.
 * @param props.grip Its greatest stiffness, against 1 for an edge.
 * @returns Opens an independent workspace. Each pose starts at turn zero to take its own
 *   directions and factor. Each turn moves the
 *   particles in place, drawing the held ones towards `carried`, along the
 *   `walls` they lie on. `clear` pushes the particles off those after each step.
 */
export function prepareGarmentPatches(props: {
  readonly count: number;
  readonly sides: Uint32Array;
  readonly lengths: Float64Array;
  readonly held: readonly number[];
  readonly hold: (
    positions: Float64Array,
    carried: Float64Array,
    out: Float64Array,
  ) => void;
  readonly grip: number;
  /** Width of the active contact band in metres. */
  readonly band: number | Float64Array;
}): () => (
  positions: Float64Array,
  carried: Float64Array,
  walls: readonly IGarmentWall[],
  clear: () => void,
  turn: number,
) => void {
  const { count, sides, lengths, held, hold, grip } = props;
  const { firsts, starts, patches, weights } = layPatches(
    count,
    sides,
    lengths,
  );
  const wide: number = firsts.length;
  // Cholesky fills a row only from its first neighbour to its diagonal.
  const offsets = new Uint32Array(wide);
  let entries: number = 0;
  for (let i: number = 0; i < wide; ++i) {
    offsets[i] = entries - firsts[i]!;
    entries += i + 1 - firsts[i]!;
  }
  const stiffness: Float64Array = new Float64Array(count);
  for (const v of sides) ++stiffness[v]!;
  for (const v of held) stiffness[v]! += grip;

  return () => {
    const lower = new Float64Array(entries);
    const rightScratch: Float64Array = new Float64Array(wide);
    const solScratch: Float64Array = new Float64Array(wide);
    /** For each particle the projection onto the directions that its walls leave it. */
    const free: Float64Array = new Float64Array(9 * count);
    const pull: Float64Array = new Float64Array(3 * count);
    const block: Float64Array = new Float64Array(9);
    const way: Float64Array = new Float64Array(3);
    const normals: Float64Array = new Float64Array(6);
    const pivotTol: number = Number.EPSILON * Math.max(1, wide);
    const kept = new Float64Array(3 * count);
    let factored: boolean = false;
    return (positions, carried, walls, clear, turn) => {
      clear();
      let least: number = Infinity;
      for (let step: number = 0; step < STEPS; ++step) {
        const stretch: number = gather(positions, carried);
        if (stretch >= least) {
          if (step !== 0) positions.set(kept);
          return;
        }
        least = stretch;
        if (step === 0 && turn % RENEW === 0)
          factored = factor(positions, walls);
        if (!factored) return;
        kept.set(positions);
        restrict(rightScratch);
        solveFlatCholesky(lower, firsts, offsets, rightScratch, solScratch);
        move(positions, solScratch);
        clear();
      }
    };

    /** Write the pull on every particle and return the squared stretch behind it. */
    function gather(positions: Float64Array, carried: Float64Array): number {
      let stretch: number = 0;
      pull.fill(0);
      for (let i: number = 0; i < lengths.length; ++i) {
        const a: number = 3 * sides[2 * i]!;
        const b: number = 3 * sides[2 * i + 1]!;
        const x: number = positions[b]! - positions[a]!;
        const y: number = positions[b + 1]! - positions[a + 1]!;
        const z: number = positions[b + 2]! - positions[a + 2]!;
        const restLen: number = lengths[i]!;
        const sq: number = x * x + y * y + z * z;
        if (sq <= restLen * restLen) continue;
        const length: number = Math.sqrt(sq);
        const over: number = length - restLen;
        if (over <= 0) continue;
        stretch += over * over;
        const share: number = over / length;
        pull[a]! += share * x;
        pull[a + 1]! += share * y;
        pull[a + 2]! += share * z;
        pull[b]! -= share * x;
        pull[b + 1]! -= share * y;
        pull[b + 2]! -= share * z;
      }
      hold(positions, carried, pull);
      return stretch;
    }

    /** Read which way every particle may move, and factor the flat lower-triangular matrix in place. */
    function factor(
      positions: Float64Array,
      walls: readonly IGarmentWall[],
    ): boolean {
      for (let i: number = 0; i < count; ++i) release(positions, walls, i);
      lower.fill(0);
      for (let i: number = 0; i < count; ++i) join(i, i, stiffness[i]!);
      for (let i: number = 0; i < sides.length; i += 2)
        join(sides[i]!, sides[i + 1]!, -1);
      for (let i: number = 0; i < wide; ++i) {
        const offI: number = offsets[i]!;
        const first: number = firsts[i]!;
        for (let j: number = first; j < i; ++j) {
          let sum: number = lower[offI + j]!;
          const offJ: number = offsets[j]!;
          for (let k: number = Math.max(first, firsts[j]!); k < j; ++k)
            sum -= lower[offI + k]! * lower[offJ + k]!;
          const entry: number = sum / lower[offJ + j]!;
          if (AutoMovieGeometryMath.overflowsBinary64(entry)) return false;
          lower[offI + j] = entry;
        }
        let diag: number = lower[offI + i]! + RIDGE;
        if (AutoMovieGeometryMath.overflowsBinary64(diag)) return false;
        let taken: number = 0;
        for (let k: number = first; k < i; ++k) {
          const value: number = lower[offI + k]!;
          diag -= value * value;
          taken += value * value;
        }
        if (diag > pivotTol * Math.max(1, taken))
          lower[offI +
          i] = Math.sqrt(diag);
        else return false;
      }
      return true;
    }

    function release(
      positions: Float64Array,
      walls: readonly IGarmentWall[],
      i: number,
    ): void {
      let found: number = 0;
      for (const { planes, on, gaps } of walls) {
        if (!on[i] || found > 3) continue;
        const at: number = 3 * i;
        const to: number = 4 * i;
        const x: number = planes[to]!;
        const y: number = planes[to + 1]!;
        const z: number = planes[to + 2]!;
        if (
          x * positions[at]! + y * positions[at +
          1]! + z * positions[at +
          2]! - planes[to +
          3]! >
          gaps[i]! + (typeof props.band === "number" ? props.band : props.band[i]!)
        )
          continue;
        // The pull may still lift it off its own surface.
        if (
          found === 0 &&
          x * pull[at]! + y * pull[at +
          1]! + z * pull[at +
          2]! > 0
        )
          continue;
        const along: number = found
          ? x * normals[0]! + y * normals[1]! + z * normals[2]!
          : 0;
        const u: number = x - along * normals[0]!;
        const v: number = y - along * normals[1]!;
        const w: number = z - along * normals[2]!;
        const sq: number = u * u + v * v + w * w;
        if (sq < APART * APART) continue;
        const length: number = Math.sqrt(sq);
        normals[found] = u / length;
        normals[found + 1] = v / length;
        normals[found + 2] = w / length;
        found += 3;
      }
      for (let r: number = 0; r < 3; ++r)
        for (let c: number = 0; c < 3; ++c) {
          let value: number = r === c ? 1 : 0;
          for (let k: number = 0; k < found; k += 3)
            value -= normals[k +
            r]! * normals[k +
            c]!;
          free[9 * i + 3 * r + c] = value;
        }
    }

    /** Add the stiffness between two particles to every pair of their patches, below the diagonal. */
    function join(a: number, b: number, share: number): void {
      for (let r: number = 0; r < 3; ++r)
        for (let c: number = 0; c < 3; ++c) {
          let sum: number = 0;
          for (let k: number = 0; k < 3; ++k)
            sum += free[9 * a +
            3 * r +
            k]! * free[9 * b +
            3 * k +
            c]!;
          block[3 * r + c] = share * sum;
        }
      for (let i: number = starts[a]!; i < starts[a + 1]!; ++i)
        for (let j: number = starts[b]!; j < starts[b + 1]!; ++j) {
          const k: number = 3 * patches[i]!;
          const l: number = 3 * patches[j]!;
          const both: number = weights[i]! * weights[j]!;
          for (let r: number = 0; r < 3; ++r)
            for (let c: number = 0; c < 3; ++c) {
              const val: number = both * block[3 * r + c]!;
              if (l + c <= k + r) lower[offsets[k + r]! + l + c]! += val;
              if (a !== b && k + r <= l + c)
                lower[offsets[l +
                c]! +
                k +
                r]! += val;
            }
        }
    }

    /** Gather the pull on the patches into the flat scratch vector. */
    function restrict(right: Float64Array): void {
      right.fill(0);
      for (let i: number = 0; i < count; ++i)
        for (let axis: number = 0; axis < 3; ++axis) {
          let sum: number = 0;
          for (let c: number = 0; c < 3; ++c)
            sum += free[9 * i +
            3 * axis +
            c]! * pull[3 * i +
            c]!;
          for (let k: number = starts[i]!; k < starts[i +
            1]!; ++k)
            right[3 * patches[k]! +
            axis]! += weights[k]! * sum;
        }
    }

    function move(positions: Float64Array, steps: Float64Array): void {
      for (let i: number = 0; i < count; ++i) {
        way.fill(0);
        for (let k: number = starts[i]!; k < starts[i + 1]!; ++k)
          for (let axis: number = 0; axis < 3; ++axis)
            way[axis]! += weights[k]! * steps[3 * patches[k]! +
            axis]!;
        for (let axis: number = 0; axis < 3; ++axis)
          for (let c: number = 0; c < 3; ++c)
            positions[3 * i +
            axis]! += REACH * free[9 * i +
            3 * axis +
            c]! * way[c]!;
      }
    }
  };
}

/** Solve `L L^T x = b`. Row `i` of `L` holds nothing before column `firsts[i]`. */
function solveFlatCholesky(
  lower: Float64Array,
  firsts: Uint32Array,
  offsets: Uint32Array,
  right: Float64Array,
  out: Float64Array,
): void {
  const size: number = firsts.length;
  for (let i: number = 0; i < size; ++i) {
    let sum: number = right[i]!;
    const offI: number = offsets[i]!;
    for (let j: number = firsts[i]!; j < i; ++j)
      sum -= lower[offI + j]! * out[j]!;
    out[i] = sum / lower[offI + i]!;
  }
  for (let i: number = size - 1; i >= 0; --i) {
    const offI: number = offsets[i]!;
    const value: number = out[i]! / lower[offI + i]!;
    out[i] = value;
    for (let j: number = firsts[i]!; j < i; ++j)
      out[j]! -= lower[offI +
      j]! * value;
  }
}

/** Greatest steps that the patches take in one turn. */
const STEPS: number = 10;

/**
 * Share of a full step. The matrix is never softer than the pull of the
 * stretched edges, so that any share below 2 lowers their stretch.
 */
const REACH: number = 1.6;

/** Turns that share one factor of the matrix. */
const RENEW: number = 3;

/** Stiffness of a patch that nothing else holds, against 1 for an edge. */
const RIDGE: number = 0.001;

/** Least sine between two surfaces that leaves a particle its own direction for each. */
const APART: number = 0.01;

/**
 * Lay patches over the cloth, each round a particle that no earlier one lies
 * within `spread` of, measured along the edges. The patches of particle `i` and
 * their weights, which sum to one, stand from `starts[i]` to `starts[i + 1]`.
 * `firsts` tells for each of the three rows of a patch the first column that may hold something.
 */
function layPatches(
  count: number, sides: Uint32Array, lengths: Float64Array,
): { firsts: Uint32Array; starts: Uint32Array; patches: Uint32Array; weights: Float64Array } {
  const [rows, fill]: [Uint32Array, Uint32Array] = [
    new Uint32Array(count + 1),
    new Uint32Array(count),
  ];
  for (const v of sides) ++rows[v + 1]!;
  for (let i: number = 0; i < count; ++i) rows[i + 1]! += rows[i]!;
  const [ends, ways]: [Uint32Array, Float64Array] = [
    new Uint32Array(sides.length),
    new Float64Array(sides.length),
  ];
  for (let i: number = 0; i < sides.length; ++i) {
    const from: number = sides[i]!;
    const at: number = rows[from]! + fill[from]!++;
    ends[at] = sides[i ^ 1]!;
    ways[at] = lengths[i >> 1]!;
  }

  const covered: Uint8Array = new Uint8Array(count);
  const found: [number, number][][] = Array.from({ length: count }, () => []);
  const distStamp: Int32Array = new Int32Array(count);
  const distVal: Float64Array = new Float64Array(count);
  const visited: Int32Array = new Int32Array(count);
  // Coarsen by two edge lengths, capped by the available path. A single
  // edge retains one independent correction at either end. Without a
  // positive edge each disconnected point needs only its own unit weight.
  let sum = 0;
  let positive = 0;
  for (const length of lengths) if (length > 0) {
    sum += length;
    ++positive;
  }
  const spread: number = positive > 0 ? Math.min(sum, 2 * sum / positive) : Infinity;
  const twoSpread: number = 2 * spread;
  let stamp: number = 0;
  let size: number = 0;
  for (let seed: number = 0; seed < count; ++seed) {
    if (covered[seed]) continue;
    ++stamp;
    distStamp[seed] = stamp;
    distVal[seed] = 0;
    let visitedCount: number = 0;
    visited[visitedCount++] = seed;
    const queue: number[] = [seed];
    for (let head: number = 0; head < queue.length; ++head) {
      const v: number = queue[head]!;
      const dv: number = distVal[v]!;
      const end: number = rows[v + 1]!;
      for (let i: number = rows[v]!; i < end; ++i) {
        const nb: number = ends[i]!;
        const next: number = dv + ways[i]!;
        if (next >= twoSpread) continue;
        if (distStamp[nb] === stamp) {
          if (next >= distVal[nb]!) continue;
          distVal[nb] = next;
          queue.push(nb);
        } else {
          distStamp[nb] = stamp;
          distVal[nb] = next;
          visited[visitedCount++] = nb;
          queue.push(nb);
        }
      }
    }
    for (let k: number = 0; k < visitedCount; ++k) {
      const v: number = visited[k]!;
      const distance: number = distVal[v]!;
      if (distance < spread) covered[v] = 1;
      const share: number = 1 - distance / twoSpread;
      found[v]!.push([size, share * share]);
    }
    ++size;
  }

  // Two patches act on each other where one particle, or both of a pair, follow them.
  const beside: Set<number>[] = Array.from({ length: size }, () => new Set());
  const couple = (
    some: readonly [number, number][],
    others: readonly [number, number][],
  ): void => {
    for (const [a] of some)
      for (const [b] of others)
        if (a !== b) {
          beside[a]!.add(b);
          beside[b]!.add(a);
        }
  };
  for (const list of found) couple(list, list);
  for (let i: number = 0; i < sides.length; i += 2)
    couple(found[sides[i]!]!, found[sides[i + 1]!]!);
  const seats: Uint32Array = orderPatches(beside);
  const firsts: Uint32Array = new Uint32Array(3 * size);
  for (const [patch, others] of beside.entries())
    firsts.fill(
      3 * [...others].reduce((least, other) => Math.min(least, seats[other]!), seats[patch]!),
      3 * seats[patch]!,
      3 * seats[patch]! + 3,
    );

  const starts: Uint32Array = new Uint32Array(count + 1);
  for (let i: number = 0; i < count; ++i)
    starts[i +
    1] = starts[i]! + found[i]!.length;
  const [patches, weights]: [Uint32Array, Float64Array] = [
    new Uint32Array(starts[count]!),
    new Float64Array(starts[count]!),
  ];
  for (const [i, list] of found.entries()) {
    const sum: number = list.reduce((total, [, weight]) => total + weight, 0);
    for (const [k, [patch, weight]] of list.entries()) {
      patches[starts[i]! + k] = seats[patch]!;
      weights[starts[i]! + k] = weight / sum;
    }
  }
  return { firsts, starts, patches, weights };
}
