import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearanceOpen } from "./IClearanceOpen";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";
import { boundPairBend } from "./boundPairBend";
import { boundPairTravel } from "./boundPairTravel";
import { boundPairWidth } from "./boundPairWidth";
import { deeperBreach } from "./deeperBreach";
import { placeClearancePose } from "./placeClearancePose";
import { readClearanceEnd } from "./readClearanceEnd";

/**
 * Walk a domain of one parameter from its two ends.
 *
 * A signed distance changes by no more than the points of both parts travel, so over a
 * span with the excesses `a` and `b` at its ends and the travel `L` it never falls
 * below `(a + b - L) / 2`. A point leaves the straight line between its two places by at
 * most `h² K / 8` when its acceleration stays below `K`, which gives a second bound for
 * two parts that slide past each other. A span that neither of them clears is halved,
 * the earlier half first.
 *
 * @reference [hpp-core](https://github.com/humanoid-path-planner/hpp-core): the margin
 *   test of a continuous validation
 * @returns Whether the poses were enough. If not, every span that is still open stands
 *   among those that are not proven.
 */
export function proveOverTime(walk: IClearanceWalk): boolean {
  const { props, links, pairs, closed, open: gape, findings, work } = walk;
  const { slack, until, most, domain, bend, empty } = props;
  const { from, to }: AutoMoviePhysicsClearanceProof.IRange = domain[0]!;
  const resolution: number = props.resolution[0]!;
  const moves: Float64Array = new Float64Array(3 * links.length);
  const rates: Float64Array = new Float64Array(4 * links.length);
  const scratch: Float64Array = new Float64Array(3);
  let placed: number = 0;

  if (most < 1) {
    for (const finding of findings) {
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({
        from: Float64Array.of(from),
        to: Float64Array.of(to),
        worst: null,
      });
    }
    return false;
  }
  const start: IClearancePose = place(from);
  if (to > from && placed >= most) {
    for (let index: number = 0; index < pairs.length; ++index) {
      const finding: IClearanceFinding = findings[index]!;
      const reading: IClearanceEnd = read(index, start, 0);
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({
        from: Float64Array.of(from),
        to: Float64Array.of(to),
        worst: reading.breach,
      });
    }
    return false;
  }
  const end: IClearancePose = to > from ? place(to) : start;
  vary(start, end);
  const stack: ISpan[] = [
    {
      from: start,
      to: end,
      pairs: pairs.map((_, index) => {
        const enough: number = travelOf(index, start, end);
        return {
          index,
          first: read(index, start, enough),
          last: read(index, end, enough),
        };
      }),
    },
  ];
  while (stack.length > 0) {
    const span: ISpan = stack.pop()!;
    const [one, other]: readonly [number, number] = [
      span.from.at[0]!,
      span.to.at[0]!,
    ];
    if (empty !== undefined && empty(span.from.at, span.to.at)) continue;
    vary(span.from, span.to);
    if (closed.some((loop) => invalidLoop(loop, span))) {
      for (const { index } of span.pairs) {
        const finding: IClearanceFinding = findings[index]!;
        if (finding.done) continue;
        finding.admitted = true;
        finding.least = -Infinity;
        finding.spans.push({
          from: span.from.at,
          to: span.to.at,
          worst: null,
        });
        finding.done = true;
      }
      continue;
    }
    if (closed.some((loop) => opens(loop, span))) continue;
    const middle: number = one + (other - one) / 2;
    /** No number lies between the two ends. */
    const last: boolean = middle <= one || middle >= other;
    const fine: boolean = last || other - one <= resolution;
    const bends: { known: boolean } = { known: false };
    const kept: IClearanceOpen[] = span.pairs.filter(
      (open) => !settles(open, span, fine, last, bends),
    );
    if (kept.length === 0) continue;
    if (placed >= most) {
      stack.push({ ...span, pairs: kept });
      break;
    }
    const between: IClearancePose = place(middle);
    // What reaches beyond the travel of the whole span clears both halves.
    const readings: readonly IClearanceEnd[] = kept.map(({ index }) =>
      read(index, between, travelOf(index, span.from, span.to)),
    );
    stack.push(
      {
        from: between,
        to: span.to,
        pairs: kept.map(({ index, last: end }, i) => ({
          index,
          first: readings[i]!,
          last: end,
        })),
      },
      {
        from: span.from,
        to: between,
        pairs: kept.map(({ index, first }, i) => ({
          index,
          first,
          last: readings[i]!,
        })),
      },
    );
  }
  for (const span of [...stack].reverse())
    for (const { index, first, last } of span.pairs) {
      const finding: IClearanceFinding = findings[index]!;
      if (finding.done) continue;
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({
        from: span.from.at,
        to: span.to.at,
        worst: deeperBreach(first.breach, last.breach),
      });
    }
  return stack.length === 0;

  /** Close a pair over a span when it is clear there, or when halving would tell no more. */
  function settles(
    { index, first, last: second }: IClearanceOpen,
    span: ISpan,
    fine: boolean,
    last: boolean,
    bends: { known: boolean },
  ): boolean {
    const finding: IClearanceFinding = findings[index]!;
    if (finding.done) return true;
    const travel: number = travelOf(index, span.from, span.to);
    if (Number.isNaN(travel)) {
      finding.unbound = true;
      finding.done = true;
      return true;
    }
    if (travel === Infinity) {
      finding.unbound ||= fine;
      finding.done = finding.unbound;
      return fine;
    }
    if (
      Number.isNaN(first.near) ||
      Number.isNaN(second.near) ||
      Number.isNaN(first.far) ||
      Number.isNaN(second.far)
    ) {
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({
        from: span.from.at,
        to: span.to.at,
        worst: null,
      });
      finding.done = true;
      return true;
    }
    let low: number = (first.near + second.near - travel) / 2;
    if (low < -slack) {
      const widened: number = straight(index, first, second, span, bends);
      if (!Number.isNaN(widened)) low = Math.max(low, widened);
    }
    if (low < -slack) {
      const breached: boolean = first.breach !== null || second.breach !== null;
      const below: boolean = (first.far + second.far + travel) / 2 < -slack;
      // The deepest place is looked for only where it can be deeper by more than the slack.
      const deepest: boolean = until === "first" ||
        low >= finding.deepest - slack;
      // Where only the lower bound of a reading is short, a finer step helps no more.
      const vague: boolean = fine &&
        (first.far + second.far -
        travel) / 2 >= Math.min(finding.deepest - slack, -slack - gape);
      if (!last && !vague && !(breached &&
        deepest &&
        (fine ||
        below)))
        return false;
      finding.spans.push({
        from: span.from.at,
        to: span.to.at,
        worst: deeperBreach(first.breach, second.breach),
      });
      if (until === "first" && breached) {
        // Nothing is known of what follows the first breach.
        low = -Infinity;
        finding.done = true;
      }
    }
    // A span that is halved says nothing yet, because both halves may be dropped.
    finding.admitted = true;
    finding.least = Math.min(finding.least, low);
    return true;
  }

  /** The bound by the width along one direction. The rates of a span are asked once for all its pairs. */
  function straight(
    index: number,
    first: IClearanceEnd,
    second: IClearanceEnd,
    span: ISpan,
    bends: { known: boolean },
  ): number {
    const pair: IClearancePair = pairs[index]!;
    if (bend === undefined || pair.type !== "apart") return -Infinity;
    const [one, other]: readonly [Float64Array, Float64Array] = [
      span.from.places,
      span.to.places,
    ];
    const width: number = Math.max(boundPairWidth(pair, first.normal, one, other, scratch), boundPairWidth(pair, second.normal, other, one, scratch)) -
      pair.gap;
    if (width < -slack) return -Infinity;
    if (!bends.known) bend(span.from.at[0]!, span.to.at[0]!, rates);
    bends.known = true;
    const time: number = span.to.at[0]! - span.from.at[0]!;
    return width -
      (time *
      time *
      boundPairBend(links, pair, one, other, moves, rates, scratch)) / 8;
  }

  function place(at: number): IClearancePose {
    ++placed;
    return placeClearancePose(walk, Float64Array.of(at));
  }
  function vary(one: IClearancePose, other: IClearancePose): void {
    if (other.at[0]! > one.at[0]!) props.vary(one.at, other.at, moves);
    else moves.fill(0);
  }
  function travelOf(
    index: number,
    one: IClearancePose,
    other: IClearancePose,
  ): number {
    return boundPairTravel(
      links,
      pairs[index]!,
      one.places,
      other.places,
      moves,
      scratch,
    );
  }
  function read(
    index: number,
    pose: IClearancePose,
    enough: number,
  ): IClearanceEnd {
    const reading: IClearanceEnd = readClearanceEnd(
      pairs[index]!,
      pose,
      enough,
      slack + gape,
      work,
    );
    const finding: IClearanceFinding = findings[index]!;
    if (reading.breach !== null)
      finding.deepest = Math.min(finding.deepest, reading.far);
    return reading;
  }
  /** Whether a closed-loop reading or its travel bound produced NaN on a span. */
  function invalidLoop(loop: IClearancePair, span: ISpan): boolean {
    const [one, other]: readonly [Float64Array, Float64Array] = [
      span.from.places,
      span.to.places,
    ];
    return (
      Number.isNaN(loop.read!(one)) ||
      Number.isNaN(loop.read!(other)) ||
      Number.isNaN(boundPairTravel(links, loop, one, other, moves, scratch))
    );
  }
  /** Whether the two ends of a loop stay apart over a whole span. */
  function opens(loop: IClearancePair, span: ISpan): boolean {
    const [one, other]: readonly [Float64Array, Float64Array] = [
      span.from.places,
      span.to.places,
    ];
    return (Math.abs(loop.read!(one)) + Math.abs(loop.read!(other)) -
      boundPairTravel(links, loop, one, other, moves, scratch)) / 2 >
      gape;
  }
}

/** A part of the parameter that is still open for some pairs. */
interface ISpan {
  readonly from: IClearancePose;
  readonly to: IClearancePose;
  readonly pairs: readonly IClearanceOpen[];
}
