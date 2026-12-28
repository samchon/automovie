import type { ISheetFactor } from "./ISheetFactor";
import { orderSheet } from "./orderSheet";

/**
 * Prepare to solve the equations of all places of a sheet without rounds.
 *
 * A cloth is many thousand times stiffer along itself than what holds it back from sliding as a whole. Rounds that end where
 * most of the miss is gone leave just that slide open, and the cloth seems to rest.
 *
 * Its triangles always tie the same places, so their order is told once. What else ties places may change each time.
 *
 * @param rows Where the slots of each place begin.
 * @param columns Three times the other place of each slot. Each pair has both of its slots, and each place its own.
 * @param order Elimination order for these rows and columns.
 * @reference T. A. Davis, Algorithm 849: a concise sparse Cholesky factorization package, ACM Trans. Mathematical Software
 *   31, 2005: row after row along the elimination tree, here with three by three blocks
 */
export function prepareSheetFactor(
  rows: Int32Array,
  columns: Int32Array,
  order: Int32Array = orderSheet(rows, columns),
  symmetric: boolean = false,
): ISheetFactor {
  const count: number = rows.length - 1;
  const turns: Int32Array = new Int32Array(count);
  for (let turn: number = 0; turn < count; ++turn) turns[order[turn]!] = turn;
  /** At which turn the other place of each slot is taken out (used for full symmetric CSR). */
  const befores: Int32Array = symmetric
    ? new Int32Array(0)
    : Int32Array.from(columns, (other) => turns[other / 3]!);
  // For upper-triangular CSR (`symmetric = true`), index each off-diagonal slot once under its later elimination turn.
  const diagSlots: Int32Array = symmetric ? new Int32Array(count) : new Int32Array(0);
  const inStarts: Int32Array = symmetric ? new Int32Array(count + 1) : new Int32Array(0);
  let inFroms: Int32Array = new Int32Array(0);
  let inSlots: Int32Array = new Int32Array(0);
  let inTurned: Uint8Array = new Uint8Array(0);
  if (symmetric) {
    let offCount: number = 0;
    for (let node: number = 0; node < count; ++node) {
      const tu: number = turns[node]!;
      for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
        const other: number = columns[slot]! / 3;
        if (other === node) {
          diagSlots[tu] = slot;
        } else {
          const tv: number = turns[other]!;
          const hi: number = tu > tv ? tu : tv;
          ++inStarts[hi + 1]!;
          ++offCount;
        }
      }
    }
    for (let turn: number = 0; turn < count; ++turn)
      inStarts[turn + 1]! += inStarts[turn]!;
    inFroms = new Int32Array(offCount);
    inSlots = new Int32Array(offCount);
    inTurned = new Uint8Array(offCount);
    const cursor: Int32Array = inStarts.slice(0, count);
    for (let node: number = 0; node < count; ++node) {
      const tu: number = turns[node]!;
      for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
        const other: number = columns[slot]! / 3;
        if (other === node) continue;
        const tv: number = turns[other]!;
        if (tv < tu) {
          const pos: number = cursor[tu]++;
          inFroms[pos] = tv;
          inSlots[pos] = slot;
          inTurned[pos] = 1;
        } else {
          const pos: number = cursor[tv]++;
          inFroms[pos] = tu;
          inSlots[pos] = slot;
          inTurned[pos] = 0;
        }
      }
    }
  }
  const parents: Int32Array = new Int32Array(count);
  const marks: Int32Array = new Int32Array(count);
  const starts: Int32Array = new Int32Array(count + 1);
  const ends: Int32Array = new Int32Array(count);
  const path: Int32Array = new Int32Array(count);
  /** Earlier places needed by each turn, stored in reverse elimination order. */
  const stops = new Int32Array(count + 1);
  let found = new Int32Array(count);
  /** Endpoints in order, copied because contact assembly writes into the same arrays on the next turn. */
  let pairs = new Int32Array(0);
  let known: number = -1;
  const work: Float64Array = new Float64Array(9 * count);
  /** Inverse of what is left at each place, six numbers of a symmetric block. */
  const inverses: Float64Array = new Float64Array(6 * count);
  const sorted: Float64Array = new Float64Array(3 * count);
  /** The first tie that is read at each turn, and the one after each. */
  const firsts: Int32Array = new Int32Array(count);
  let nexts: Int32Array = new Int32Array(0);
  let [lower, values]: [Int32Array, Float64Array] = [
    new Int32Array(0),
    new Float64Array(0),
  ];
  return { lay, solve };

  function lay(blocks: Float64Array, ties: ISheetFactor.ITies): number {
    if (!matches(ties)) connect(ties);
    ends.set(starts.subarray(0, count));
    let done: number = 0;
    for (let turn: number = 0; turn < count; ++turn)
      done += take(turn, blocks, ties);
    return done;
  }

  /** Both the endpoints and their order determine the path along which the contributions are summed. */
  function matches({ count, nodes }: ISheetFactor.ITies): boolean {
    if (known !== count) return false;
    for (let k: number = 0; k < 2 * count; ++k)
      if (nodes[k] !== pairs[k]) return false;
    return true;
  }

  /** Count the filled slots and keep the paths that found them for every numeric factor with these connections. */
  function connect(ties: ISheetFactor.ITies): void {
    known = ties.count;
    if (pairs.length < 2 * known) pairs = new Int32Array(4 * known);
    pairs.set(ties.nodes.subarray(0, 2 * known));
    if (nexts.length < ties.count) nexts = new Int32Array(2 * ties.count);
    firsts.fill(-1);
    for (let tie: number = 0; tie < ties.count; ++tie) {
      const turn: number = Math.max(
        turns[ties.nodes[2 * tie]!]!,
        turns[ties.nodes[2 * tie + 1]!]!,
      );
      nexts[tie] = firsts[turn]!;
      firsts[turn] = tie;
    }
    parents.fill(-1);
    marks.fill(-1);
    starts.fill(0);
    for (let turn: number = 0; turn < count; ++turn) {
      marks[turn] = turn;
      stops[turn + 1] = stops[turn]!;
      if (symmetric) {
        for (let p: number = inStarts[turn]!; p < inStarts[turn + 1]!; ++p)
          climb(inFroms[p]!, turn);
      } else {
        const node: number = order[turn]!;
        for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot)
          if (befores[slot]! < turn)
            climb(befores[slot]!, turn);
      }
      for (let tie: number = firsts[turn]!; tie >= 0; tie = nexts[tie]!)
        climb(firstOf(ties, tie), turn);
    }
    for (let turn: number = 0; turn < count; ++turn)
      starts[turn +
      1]! += starts[turn]!;
    if (lower.length < starts[count]!)
      [lower, values] = [new Int32Array(2 * starts[count]!), new Float64Array(18 * starts[count]!)];
  }

  /** The place of a tie that comes first. */
  function firstOf({ nodes }: ISheetFactor.ITies, tie: number): number {
    return Math.min(turns[nodes[2 * tie]!]!, turns[nodes[2 * tie + 1]!]!);
  }

  /** Count a turn at all places above one on which it depends, and tell each its next one. */
  function climb(from: number, turn: number): void {
    let long: number = 0;
    for (let at: number = from; marks[at] !== turn; at = parents[at]!) {
      path[long++] = at;
      if (parents[at] === -1) parents[at] = turn;
      ++starts[at + 1]!;
      marks[at] = turn;
    }
    let end: number = stops[turn + 1]!;
    if (end + long > found.length) {
      const more = new Int32Array(2 * (end + long));
      more.set(found);
      found = more;
    }
    while (long > 0) found[end++] = path[--long]!;
    stops[turn + 1] = end;
  }

  /** Take out what the places before it already hold of one place. */
  function take(
    turn: number,
    blocks: Float64Array,
    ties: ISheetFactor.ITies,
  ): number {
    // Both lists change between two calls alone, and a loop reads a name of its own faster.
    const others: Int32Array = lower;
    const shares: Float64Array = values;
    let done: number = 0;
    let own: number = 0;
    if (symmetric) {
      own = 9 * diagSlots[turn]!;
      for (let p: number = inStarts[turn]!; p < inStarts[turn + 1]!; ++p)
        add(inFroms[p]!, blocks, 9 * inSlots[p]!, inTurned[p] === 1);
    } else {
      const node: number = order[turn]!;
      for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
        const from: number = befores[slot]!;
        if (from === turn) own = 9 * slot;
        if (from >= turn) continue;
        // The slot tells what the other place asks for here, so its rows and columns change places.
        add(from, blocks, 9 * slot, true);
      }
    }
    for (let tie: number = firsts[turn]!; tie >= 0; tie = nexts[tie]!) {
      const from: number = firstOf(ties, tie);
      add(from, ties.blocks, 9 * tie, turns[ties.nodes[2 * tie]!] === turn);
    }
    let xx: number = blocks[own]!;
    let xy: number = blocks[own + 1]!;
    let xz: number = blocks[own + 2]!;
    let yy: number = blocks[own + 4]!;
    let yz: number = blocks[own + 5]!;
    let zz: number = blocks[own + 8]!;
    for (let k: number = stops[turn + 1]! - 1; k >= stops[turn]!; --k) {
      const at: number = found[k]!;
      const nine: number = 9 * at;
      const a: number = work[nine]!;
      const b: number = work[nine + 1]!;
      const c: number = work[nine + 2]!;
      const d: number = work[nine + 3]!;
      const e: number = work[nine + 4]!;
      const f: number = work[nine + 5]!;
      const g: number = work[nine + 6]!;
      const h: number = work[nine + 7]!;
      const i: number = work[nine + 8]!;
      for (let k: number = nine; k < nine + 9; ++k) work[k] = 0;
      const end: number = ends[at]!;
      done += end - starts[at]! + 1;
      for (let p: number = starts[at]!; p < end; ++p) {
        const to: number = 9 * others[p]!;
        const v: number = 9 * p;
        const p0: number = shares[v]!;
        const p1: number = shares[v + 1]!;
        const p2: number = shares[v + 2]!;
        const p3: number = shares[v + 3]!;
        const p4: number = shares[v + 4]!;
        const p5: number = shares[v + 5]!;
        const p6: number = shares[v + 6]!;
        const p7: number = shares[v + 7]!;
        const p8: number = shares[v + 8]!;
        work[to]! -= p0 * a + p1 * d + p2 * g;
        work[to + 1]! -= p0 * b + p1 * e + p2 * h;
        work[to + 2]! -= p0 * c + p1 * f + p2 * i;
        work[to + 3]! -= p3 * a + p4 * d + p5 * g;
        work[to + 4]! -= p3 * b + p4 * e + p5 * h;
        work[to + 5]! -= p3 * c + p4 * f + p5 * i;
        work[to + 6]! -= p6 * a + p7 * d + p8 * g;
        work[to + 7]! -= p6 * b + p7 * e + p8 * h;
        work[to + 8]! -= p6 * c + p7 * f + p8 * i;
      }
      const six: number = 6 * at;
      const ixx: number = inverses[six]!;
      const ixy: number = inverses[six + 1]!;
      const ixz: number = inverses[six + 2]!;
      const iyy: number = inverses[six + 3]!;
      const iyz: number = inverses[six + 4]!;
      const izz: number = inverses[six + 5]!;
      const v: number = 9 * end;
      const l0: number = a * ixx + d * ixy + g * ixz;
      const l1: number = a * ixy + d * iyy + g * iyz;
      const l2: number = a * ixz + d * iyz + g * izz;
      const l3: number = b * ixx + e * ixy + h * ixz;
      const l4: number = b * ixy + e * iyy + h * iyz;
      const l5: number = b * ixz + e * iyz + h * izz;
      const l6: number = c * ixx + f * ixy + i * ixz;
      const l7: number = c * ixy + f * iyy + i * iyz;
      const l8: number = c * ixz + f * iyz + i * izz;
      shares[v] = l0;
      shares[v + 1] = l1;
      shares[v + 2] = l2;
      shares[v + 3] = l3;
      shares[v + 4] = l4;
      shares[v + 5] = l5;
      shares[v + 6] = l6;
      shares[v + 7] = l7;
      shares[v + 8] = l8;
      xx -= l0 * a + l1 * d + l2 * g;
      xy -= l0 * b + l1 * e + l2 * h;
      xz -= l0 * c + l1 * f + l2 * i;
      yy -= l3 * b + l4 * e + l5 * h;
      yz -= l3 * c + l4 * f + l5 * i;
      zz -= l6 * c + l7 * f + l8 * i;
      others[end] = turn;
      ends[at] = end + 1;
    }
    // The inverse of a symmetric matrix by its cofactors.
    const [a, b, c]: [number, number, number] = [
      yy * zz - yz * yz,
      xz * yz - xy * zz,
      xy * yz - xz * yy,
    ];
    const by: number = 1 / (xx * a + xy * b + xz * c);
    const six: number = 6 * turn;
    inverses[six] = a * by;
    inverses[six + 1] = b * by;
    inverses[six + 2] = c * by;
    inverses[six + 3] = (xx * zz - xz * xz) * by;
    inverses[six + 4] = (xy * xz - xx * yz) * by;
    inverses[six + 5] = (xx * yy - xy * xy) * by;
    return done;
  }

  /** Add a block to what one place asks for, with its rows and columns as they are or changed. */
  function add(
    to: number,
    blocks: Float64Array,
    from: number,
    turned: boolean,
  ): void {
    for (let a: number = 0; a < 3; ++a)
      for (let b: number = 0; b < 3; ++b)
        work[9 * to +
        3 * a +
        b]! += blocks[from +
        (turned ? 3 * b + a : 3 * a + b)]!;
  }

  function solve(own: Float64Array): number {
    for (let turn: number = 0; turn < count; ++turn) {
      const [to, from]: [number, number] = [3 * turn, 3 * order[turn]!];
      sorted[to] = own[from]!;
      sorted[to + 1] = own[from + 1]!;
      sorted[to + 2] = own[from + 2]!;
    }
    for (let turn: number = 0; turn < count; ++turn) {
      const at: number = 3 * turn;
      const x: number = sorted[at]!;
      const y: number = sorted[at + 1]!;
      const z: number = sorted[at + 2]!;
      for (let p: number = starts[turn]!; p < ends[turn]!; ++p) {
        const to: number = 3 * lower[p]!;
        const v: number = 9 * p;
        sorted[to]! -= values[v]! * x + values[v + 1]! * y + values[v + 2]! * z;
        sorted[to +
          1]! -=
          values[v +
          3]! * x + values[v +
          4]! * y + values[v +
          5]! * z;
        sorted[to +
          2]! -=
          values[v +
          6]! * x + values[v +
          7]! * y + values[v +
          8]! * z;
      }
    }
    for (let turn: number = count - 1; turn >= 0; --turn) {
      const [at, six]: [number, number] = [3 * turn, 6 * turn];
      const [a, b, c]: [number, number, number] = [
        sorted[at]!,
        sorted[at + 1]!,
        sorted[at + 2]!,
      ];
      let x: number = inverses[six]! * a +
        inverses[six +
        1]! * b +
        inverses[six +
        2]! * c;
      let y: number = inverses[six +
        1]! * a +
        inverses[six +
        3]! * b +
        inverses[six +
        4]! * c;
      let z: number = inverses[six +
        2]! * a +
        inverses[six +
        4]! * b +
        inverses[six +
        5]! * c;
      for (let p: number = starts[turn]!; p < ends[turn]!; ++p) {
        const from: number = 3 * lower[p]!;
        const v: number = 9 * p;
        const u: number = sorted[from]!;
        const w: number = sorted[from + 1]!;
        const t: number = sorted[from + 2]!;
        x -= values[v]! * u + values[v + 3]! * w + values[v + 6]! * t;
        y -= values[v + 1]! * u + values[v + 4]! * w + values[v + 7]! * t;
        z -= values[v + 2]! * u + values[v + 5]! * w + values[v + 8]! * t;
      }
      sorted[at] = x;
      sorted[at + 1] = y;
      sorted[at + 2] = z;
    }
    for (let turn: number = 0; turn < count; ++turn) {
      const [to, from]: [number, number] = [3 * order[turn]!, 3 * turn];
      own[to] = sorted[from]!;
      own[to + 1] = sorted[from + 1]!;
      own[to + 2] = sorted[from + 2]!;
    }
    return 2 * starts[count]! + count;
  }
}
