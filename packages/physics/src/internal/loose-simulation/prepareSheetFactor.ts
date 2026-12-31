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
  const dirtyTurn: Uint8Array = new Uint8Array(count);
  /** Earlier places needed by each turn, stored in reverse elimination order. */
  const stops = new Int32Array(count + 1);
  let found = new Int32Array(count);
  /** Precomputed destination index in `lower`/`values` for each `(turn, k)` entry of `found`. */
  let writePos = new Int32Array(count);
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

  function lay(
    blocks: Float64Array,
    ties: ISheetFactor.ITies,
    dirty?: Uint8Array,
  ): number {
    let full: boolean = dirty === undefined;
    if (!matches(ties)) {
      connect(ties);
      full = true;
    }
    if (!full) {
      dirtyTurn.fill(0);
      for (let node: number = 0; node < count; ++node) {
        if (dirty![node]) {
          for (let t: number = turns[node]!; t >= 0 && !dirtyTurn[t]; t = parents[t]!)
            dirtyTurn[t] = 1;
        }
      }
    }
    let done: number = 0;
    for (let turn: number = 0; turn < count; ++turn)
      if (full || dirtyTurn[turn]) done += take(turn, blocks, ties);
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
    if (writePos.length < stops[count]!)
      writePos = new Int32Array(2 * stops[count]!);
    ends.set(starts.subarray(0, count));
    for (let turn: number = 0; turn < count; ++turn) {
      const stopFrom: number = stops[turn]!;
      for (let k: number = stops[turn + 1]! - 1; k >= stopFrom; --k) {
        const at: number = found[k]!;
        const pos: number = ends[at]++;
        lower[pos] = turn;
        writePos[k] = pos;
      }
    }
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
    const w: Float64Array = work;
    const inv: Float64Array = inverses;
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
    const stopFrom: number = stops[turn]!;
    for (let k: number = stops[turn + 1]! - 1; k >= stopFrom; --k) {
      const at: number = found[k]!;
      const nine: number = 9 * at;
      const a: number = w[nine]!;
      const b: number = w[nine + 1]!;
      const c: number = w[nine + 2]!;
      const d: number = w[nine + 3]!;
      const e: number = w[nine + 4]!;
      const f: number = w[nine + 5]!;
      const g: number = w[nine + 6]!;
      const h: number = w[nine + 7]!;
      const i: number = w[nine + 8]!;
      const end: number = writePos[k]!;
      done += end - starts[at]! + 1;
      if (
        a === 0 && b === 0 && c === 0 &&
        d === 0 && e === 0 && f === 0 &&
        g === 0 && h === 0 && i === 0
      ) {
        const v: number = 9 * end;
        shares[v] = 0;
        shares[v + 1] = 0;
        shares[v + 2] = 0;
        shares[v + 3] = 0;
        shares[v + 4] = 0;
        shares[v + 5] = 0;
        shares[v + 6] = 0;
        shares[v + 7] = 0;
        shares[v + 8] = 0;
        continue;
      }
      w[nine] = 0;
      w[nine + 1] = 0;
      w[nine + 2] = 0;
      w[nine + 3] = 0;
      w[nine + 4] = 0;
      w[nine + 5] = 0;
      w[nine + 6] = 0;
      w[nine + 7] = 0;
      w[nine + 8] = 0;
      for (let p: number = starts[at]!, v: number = 9 * p; p < end; ++p, v += 9) {
        const to: number = 9 * others[p]!;
        const p0: number = shares[v]!;
        const p1: number = shares[v + 1]!;
        const p2: number = shares[v + 2]!;
        const p3: number = shares[v + 3]!;
        const p4: number = shares[v + 4]!;
        const p5: number = shares[v + 5]!;
        const p6: number = shares[v + 6]!;
        const p7: number = shares[v + 7]!;
        const p8: number = shares[v + 8]!;
        w[to]! -= p0 * a + p1 * d + p2 * g;
        w[to + 1]! -= p0 * b + p1 * e + p2 * h;
        w[to + 2]! -= p0 * c + p1 * f + p2 * i;
        w[to + 3]! -= p3 * a + p4 * d + p5 * g;
        w[to + 4]! -= p3 * b + p4 * e + p5 * h;
        w[to + 5]! -= p3 * c + p4 * f + p5 * i;
        w[to + 6]! -= p6 * a + p7 * d + p8 * g;
        w[to + 7]! -= p6 * b + p7 * e + p8 * h;
        w[to + 8]! -= p6 * c + p7 * f + p8 * i;
      }
      const six: number = 6 * at;
      const ixx: number = inv[six]!;
      const ixy: number = inv[six + 1]!;
      const ixz: number = inv[six + 2]!;
      const iyy: number = inv[six + 3]!;
      const iyz: number = inv[six + 4]!;
      const izz: number = inv[six + 5]!;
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
    }
    // The inverse of a symmetric matrix by its cofactors.
    const cfA: number = yy * zz - yz * yz;
    const cfB: number = xz * yz - xy * zz;
    const cfC: number = xy * yz - xz * yy;
    const by: number = 1 / (xx * cfA + xy * cfB + xz * cfC);
    const six: number = 6 * turn;
    inv[six] = cfA * by;
    inv[six + 1] = cfB * by;
    inv[six + 2] = cfC * by;
    inv[six + 3] = (xx * zz - xz * xz) * by;
    inv[six + 4] = (xy * xz - xx * yz) * by;
    inv[six + 5] = (xx * yy - xy * xy) * by;
    return done;
  }

  /** Add a block to what one place asks for, with its rows and columns as they are or changed. */
  function add(
    to: number,
    blocks: Float64Array,
    from: number,
    turned: boolean,
  ): void {
    const dst: number = 9 * to;
    if (turned) {
      work[dst]! += blocks[from]!;
      work[dst + 1]! += blocks[from + 3]!;
      work[dst + 2]! += blocks[from + 6]!;
      work[dst + 3]! += blocks[from + 1]!;
      work[dst + 4]! += blocks[from + 4]!;
      work[dst + 5]! += blocks[from + 7]!;
      work[dst + 6]! += blocks[from + 2]!;
      work[dst + 7]! += blocks[from + 5]!;
      work[dst + 8]! += blocks[from + 8]!;
    } else {
      work[dst]! += blocks[from]!;
      work[dst + 1]! += blocks[from + 1]!;
      work[dst + 2]! += blocks[from + 2]!;
      work[dst + 3]! += blocks[from + 3]!;
      work[dst + 4]! += blocks[from + 4]!;
      work[dst + 5]! += blocks[from + 5]!;
      work[dst + 6]! += blocks[from + 6]!;
      work[dst + 7]! += blocks[from + 7]!;
      work[dst + 8]! += blocks[from + 8]!;
    }
  }

  function solve(own: Float64Array): number {
    const srt: Float64Array = sorted;
    const vals: Float64Array = values;
    const low: Int32Array = lower;
    const inv: Float64Array = inverses;
    for (let turn: number = 0; turn < count; ++turn) {
      const to: number = 3 * turn;
      const from: number = 3 * order[turn]!;
      srt[to] = own[from]!;
      srt[to + 1] = own[from + 1]!;
      srt[to + 2] = own[from + 2]!;
    }
    for (let turn: number = 0; turn < count; ++turn) {
      const at: number = 3 * turn;
      const x: number = srt[at]!;
      const y: number = srt[at + 1]!;
      const z: number = srt[at + 2]!;
      const end: number = starts[turn + 1]!;
      if (x === 0 && y === 0 && z === 0) continue;
      for (let p: number = starts[turn]!, v: number = 9 * p; p < end; ++p, v += 9) {
        const to: number = 3 * low[p]!;
        srt[to]! -= vals[v]! * x + vals[v + 1]! * y + vals[v + 2]! * z;
        srt[to + 1]! -= vals[v + 3]! * x + vals[v + 4]! * y + vals[v + 5]! * z;
        srt[to + 2]! -= vals[v + 6]! * x + vals[v + 7]! * y + vals[v + 8]! * z;
      }
    }
    for (let turn: number = count - 1; turn >= 0; --turn) {
      const at: number = 3 * turn;
      const six: number = 6 * turn;
      const a: number = srt[at]!;
      const b: number = srt[at + 1]!;
      const c: number = srt[at + 2]!;
      const i0: number = inv[six]!;
      const i1: number = inv[six + 1]!;
      const i2: number = inv[six + 2]!;
      const i3: number = inv[six + 3]!;
      const i4: number = inv[six + 4]!;
      const i5: number = inv[six + 5]!;
      let x: number = i0 * a + i1 * b + i2 * c;
      let y: number = i1 * a + i3 * b + i4 * c;
      let z: number = i2 * a + i4 * b + i5 * c;
      const end: number = starts[turn + 1]!;
      for (let p: number = starts[turn]!, v: number = 9 * p; p < end; ++p, v += 9) {
        const from: number = 3 * low[p]!;
        const u: number = srt[from]!;
        const w: number = srt[from + 1]!;
        const t: number = srt[from + 2]!;
        x -= vals[v]! * u + vals[v + 3]! * w + vals[v + 6]! * t;
        y -= vals[v + 1]! * u + vals[v + 4]! * w + vals[v + 7]! * t;
        z -= vals[v + 2]! * u + vals[v + 5]! * w + vals[v + 8]! * t;
      }
      srt[at] = x;
      srt[at + 1] = y;
      srt[at + 2] = z;
    }
    for (let turn: number = 0; turn < count; ++turn) {
      const to: number = 3 * order[turn]!;
      const from: number = 3 * turn;
      own[to] = srt[from]!;
      own[to + 1] = srt[from + 1]!;
      own[to + 2] = srt[from + 2]!;
    }
    return 2 * starts[count]! + count;
  }
}
