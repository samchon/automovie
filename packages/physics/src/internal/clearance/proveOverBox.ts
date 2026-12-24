import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";
import { LOOP_CLOSURE } from "./LOOP_CLOSURE";
import { boundPairTravel } from "./boundPairTravel";
import { placeClearancePose } from "./placeClearancePose";
import { readClearanceEnd } from "./readClearanceEnd";
import { readLoopSize } from "./readLoopSize";

/** A box of the domain that is still open for some pairs. */
interface IBox {
  readonly from: Float64Array;
  readonly to: Float64Array;
  readonly pairs: readonly number[];
}

/**
 * Walk a domain of any number of parameters from the centres of boxes.
 *
 * With `R` the greatest travel of the points of both parts from the centre to any place
 * in the box, the excess stays within `e(centre) - R` and `e(centre) + R`. A box that
 * this does not settle is halved across the parameter that adds most to `R`, the first
 * of equal ones.
 *
 * Every place in the box is reached from its centre by one half of each range. So `R`
 * adds the greater half of every parameter, each asked alone.
 *
 * @returns Whether the poses were enough. If not, every box that is still open stands
 *   among those that are not proven.
 */
export function proveOverBox(walk: IClearanceWalk): boolean {
  const { props, links, pairs, closed, findings, work } = walk;
  const { slack, most, domain, resolution, empty } = props;
  const count: number = domain.length;
  /** The moves of the whole box, then those by each parameter alone. */
  const moves: readonly Float64Array[] = Array.from({ length: count + 1 }, () => new Float64Array(3 * links.length));
  const halves: readonly [Float64Array, Float64Array] = [new Float64Array(3 * links.length), new Float64Array(3 * links.length)];
  const scratch: Float64Array = new Float64Array(3);
  let placed: number = 0;
  const stack: IBox[] = [{
    from: Float64Array.from(domain, (range) => range.from),
    to: Float64Array.from(domain, (range) => range.to),
    pairs: [...pairs.keys()],
  }];
  while (stack.length > 0) {
    const box: IBox = stack.pop()!;
    if (empty !== undefined && empty(box.from, box.to)) continue;
    if (placed >= most) {
      stack.push(box);
      break;
    }
    ++placed;
    const centre: Float64Array = box.from.map((from, k) => from + (box.to[k]! - from) / 2);
    const pose: IClearancePose = placeClearancePose(walk, centre, scratch);
    measure(box, centre);
    if (closed.some((loop) => Math.abs(loop.read!(pose.places)) - travelOf(loop, pose, 0) > LOOP_CLOSURE * readLoopSize(loop, pose.places, scratch))) continue;
    // A side that no number divides counts as fine.
    const fine: boolean = centre.every((value, k) => box.to[k]! - box.from[k]! <= resolution[k]! || value <= box.from[k]! || value >= box.to[k]!);
    const kept: number[] = box.pairs.filter((index) => !settles(index, box, pose, fine));
    if (kept.length === 0) continue;
    const across: number = widest(kept, box, centre, pose);
    const [left, right]: readonly [Float64Array, Float64Array] = [box.to.slice(), box.from.slice()];
    left[across] = centre[across]!;
    right[across] = centre[across]!;
    stack.push({ from: right, to: box.to, pairs: kept }, { from: box.from, to: left, pairs: kept });
  }
  for (const box of [...stack].reverse())
    for (const index of box.pairs) {
      const finding: IClearanceFinding = findings[index]!;
      if (finding.done) continue;
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({ from: box.from, to: box.to, worst: null });
    }
  return stack.length === 0;

  /** Close a pair in a box when it is clear there, or when halving would tell no more. */
  function settles(index: number, { from, to }: IBox, pose: IClearancePose, fine: boolean): boolean {
    const finding: IClearanceFinding = findings[index]!;
    if (finding.done) return true;
    const travel: number = travelOf(pairs[index]!, pose, 0);
    if (travel === Infinity) {
      finding.unbound ||= fine;
      finding.done = finding.unbound;
      return fine;
    }
    const reading: IClearanceEnd = readClearanceEnd(pairs[index]!, pose, travel, slack, work);
    if (reading.breach !== null) finding.deepest = Math.min(finding.deepest, reading.far);
    const low: number = reading.near - travel;
    // Once a breach is known, only a deeper one is looked for.
    if (low < -slack && !fine && !(finding.deepest < 0 && low >= finding.deepest - slack)) return false;
    // A box that is halved says nothing yet, because both halves may be dropped.
    finding.admitted = true;
    finding.least = Math.min(finding.least, low);
    if (low < -slack) finding.spans.push({ from, to, worst: reading.breach });
    return true;
  }

  /** The parameter that adds most to the travel of an open pair and can still be halved. */
  function widest(open: readonly number[], { from, to }: IBox, centre: Float64Array, pose: IClearancePose): number {
    let most: number = -1;
    let across: number = 0;
    for (const [k, middle] of centre.entries()) {
      if (middle <= from[k]! || middle >= to[k]!) continue;
      const travel: number = open.reduce((sum, index) => Math.max(sum, travelOf(pairs[index]!, pose, k + 1)), 0);
      // Beyond its resolution a side is halved only when no other one is left.
      const part: number = to[k]! - from[k]! <= resolution[k]! ? 0 : travel;
      if (part <= most) continue;
      most = part;
      across = k;
    }
    return across;
  }

  function travelOf(pair: IClearancePair, { places }: IClearancePose, which: number): number {
    return boundPairTravel(links, pair, places, places, moves[which]!, scratch);
  }

  /** Ask for the moves of each parameter alone, on both sides of the centre, and add the greater ones. */
  function measure({ from, to }: IBox, centre: Float64Array): void {
    const [whole, ...parts] = moves as readonly [Float64Array, ...Float64Array[]];
    whole.fill(0);
    for (const [k, part] of parts.entries()) {
      const [low, high]: readonly [Float64Array, Float64Array] = [centre.slice(), centre.slice()];
      low[k] = from[k]!;
      high[k] = to[k]!;
      if (high[k]! > low[k]!) {
        props.vary(low, centre, halves[0]);
        props.vary(centre, high, halves[1]);
      } else for (const half of halves) half.fill(0);
      for (const [at, value] of halves[0].entries()) {
        part[at] = Math.max(value, halves[1][at]!);
        if (at % 3 < 2) whole[at]! += part[at]!;
      }
    }
    if (count === 0) return;
    // How far a link stands from its turning point depends on all parameters together.
    props.vary(from, to, halves[0]);
    for (let at: number = 2; at < whole.length; at += 3) for (const each of moves) each[at] = halves[0][at]!;
  }
}
