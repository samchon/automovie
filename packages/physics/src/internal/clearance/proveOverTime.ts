import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearanceOpen } from "./IClearanceOpen";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";
import type { IPartBounds } from "./IPartBounds";
import { boundAxisGap } from "./boundAxisGap";
import { boundPairWidth } from "./boundPairWidth";
import { boundPartBend } from "./boundPartBend";
import { boundPartTravel } from "./boundPartTravel";
import { boundPassingWidth } from "./boundPassingWidth";
import { boxesStayApart } from "./boxesStayApart";
import { deeperBreach } from "./deeperBreach";
import { joinUnproven } from "./joinUnproven";
import { placeClearancePose } from "./placeClearancePose";
import { preparePartBounds } from "./preparePartBounds";
import { readClearanceEnd } from "./readClearanceEnd";
import { sweptApart } from "./sweptApart";

/**
 * Walk a domain of one parameter from its two ends.
 *
 * A signed distance changes by no more than the points of both parts travel, so over a
 * span with the excesses `a` and `b` at its ends and the travel `L` it never falls
 * below `(a + b - L) / 2`. A point leaves the straight line between its two places by at
 * most `h² K / 8` when its acceleration stays below `K`, which gives a second bound for
 * two parts that slide past each other. A span that neither of them clears is halved,
 * the earlier half first, down to the resolution and only then below it. Where the deepest place of each breach is asked, every breach but
 * the deepest one is walked again on its own.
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
  const excludes: ReturnType<typeof sweptApart> | undefined =
    closed.length === 0 ? sweptApart(links.length) : undefined;
  let passing: Float64Array | undefined;
  let placed: number = 0;
  /** The span of which `moves` tells. */
  let varied: readonly [IClearancePose, IClearancePose] | null = null;
  /** Over that span, first for each pair and then for each closed distance. */
  const travels: IPartBounds = preparePartBounds(
    [...pairs, ...closed],
    (part, common) =>
      boundPartTravel(
        links,
        part,
        common,
        varied![0].places,
        varied![1].places,
        moves,
        scratch,
      ),
  );
  const accelerations: IPartBounds = preparePartBounds(pairs, (part, common) =>
    boundPartBend(
      links,
      part,
      common,
      varied![0].places,
      varied![1].places,
      moves,
      rates,
      scratch,
    ),
  );
  /** Where the walk writes what it finds of each pair. */
  const found: IClearanceFinding[] = [...findings];
  const loopCache: Map<IClearancePose, Float64Array> = new Map();

  if (most < 1) {
    for (const finding of findings) {
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({
        from: Float64Array.of(from),
        to: Float64Array.of(to),
        least: -Infinity,
        worst: null,
        missed: { from: null, to: null },
      });
    }
    return false;
  }
  const start: IClearancePose = place(from);
  if (to > from && placed >= most) {
    for (let index: number = 0; index < pairs.length; ++index) {
      const finding: IClearanceFinding = findings[index]!;
      const { breach }: IClearanceEnd = read(index, start, 0);
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push({
        from: Float64Array.of(from),
        to: Float64Array.of(to),
        least: -Infinity,
        worst: breach,
        missed: { from: breach, to: null },
      });
    }
    return false;
  }
  const enough: boolean = walkBetween(
    start,
    to > from ? place(to) : start,
    pairs.map((_, index) => index),
  );
  if (enough && until === "each")
    for (const index of pairs.keys()) deepen(index);
  return enough;

  /** Settle pairs between two poses. Returns whether the poses were enough. */
  function walkBetween(
    start: IClearancePose,
    end: IClearancePose,
    asked: readonly number[],
  ): boolean {
    vary(start, end);
    const stack: ISpan[] = [
      {
        from: start,
        to: end,
        pairs: asked.map((index) => {
          const enough: number = travels.of(index);
          const first: IClearanceEnd = read(index, start, enough);
          return {
            index,
            first,
            last: end === start ? first : read(index, end, enough),
          };
        }),
      },
    ];
    // Open spans at the resolution wait for all others, each one halved before any of its halves.
    // So a pair that stays at its limit does not spend the poses of what comes after it.
    const late: ISpan[] = [];
    let next: number = 0;
    while (stack.length > 0 || next < late.length) {
      const isLate: boolean = stack.length === 0;
      const span: ISpan = isLate ? late[next++]! : stack.pop()!;
      const [one, other]: readonly [number, number] = [
        span.from.at[0]!,
        span.to.at[0]!,
      ];
      if (empty !== undefined && empty(span.from.at, span.to.at)) continue;
      vary(span.from, span.to);
      const loopState: "invalid" | "open" | "closed" = checkLoops(span);
      if (loopState === "invalid") {
        for (const open of span.pairs) {
          const finding: IClearanceFinding = found[open.index]!;
          if (finding.done) continue;
          leave(finding, span, { ...open, worst: null });
          finding.done = true;
        }
        continue;
      }
      if (loopState === "open") continue;
      const middle: number = one + (other - one) / 2;
      /** No number lies between the two ends. */
      const last: boolean = middle <= one || middle >= other;
      const fine: boolean = last || other - one <= resolution;
      const bends: { known: boolean } = { known: false };
      const kept: IClearanceOpen[] = span.pairs.filter(
        (open) => !settles(open, span, fine, last, bends),
      );
      if (kept.length === 0) continue;
      // The first breach is the earliest one only when nothing waits.
      if (fine && !isLate && until !== "first") {
        late.push({ ...span, pairs: kept });
        continue;
      }
      if (placed >= most) {
        stack.push({ ...span, pairs: kept });
        break;
      }
      const between: IClearancePose = place(middle);
      // What reaches beyond the travel of the whole span clears both halves.
      const readings: readonly IClearanceEnd[] = kept.map(({ index }) =>
        read(index, between, travels.of(index)),
      );
      const earlier: ISpan = {
        from: span.from,
        to: between,
        pairs: kept.map(({ index, first }, i) => ({
          index,
          first,
          last: readings[i]!,
        })),
      };
      const later: ISpan = {
        from: between,
        to: span.to,
        pairs: kept.map(({ index, last: end }, i) => ({
          index,
          first: readings[i]!,
          last: end,
        })),
      };
      if (isLate) late.push(earlier, later);
      else stack.push(later, earlier);
    }
    const left: readonly ISpan[] = [...stack.reverse(), ...late.slice(next)];
    for (const span of left)
      for (const open of span.pairs) {
        const finding: IClearanceFinding = found[open.index]!;
        if (finding.done) continue;
        leave(finding, span, {
          ...open,
          worst: deeperBreach(open.first.breach, open.last.breach),
        });
      }
    return left.length === 0;
  }

  /** Nothing is known of how near a pair comes in a span but what was read at its ends. */
  function leave(
    finding: IClearanceFinding,
    span: ISpan,
    { first, last, worst }: IClearanceOpen & Pick<AutoMoviePhysicsClearanceProof.ISpan, "worst">,
  ): void {
    finding.admitted = true;
    finding.least = -Infinity;
    finding.spans.push({
      from: span.from.at,
      to: span.to.at,
      least: -Infinity,
      worst,
      missed: { from: first.breach, to: last.breach },
    });
  }

  /**
   * Look for the deepest place of each breach of a pair. The walk over the whole has gone after
   * the deepest of all, so any other one is walked again on its own. One for which the poses do
   * not last keeps what the walk has read of it.
   */
  function deepen(index: number): void {
    const { spans, unbound }: IClearanceFinding = findings[index]!;
    if (unbound) return;
    const breaches: readonly AutoMoviePhysicsClearanceProof.ISpan[] = joinUnproven(
      spans,
    );
    if (breaches.length < 2) return;
    const { gap }: IClearancePair = pairs[index]!;
    spans.length = 0;
    for (const breach of breaches) {
      const { least, worst } = breach;
      if (
        worst === null ||
        least >= worst.distance - slack ||
        placed + 2 > most
      ) {
        spans.push(breach);
        continue;
      }
      const alone: IClearanceFinding = {
        least: Infinity,
        admitted: false,
        done: false,
        unbound: false,
        deepest: worst.distance - gap,
        spans: [],
      };
      found[index] = alone;
      const settled: boolean = walkBetween(
        place(breach.from[0]!),
        place(breach.to[0]!),
        [index],
      );
      found[index] = findings[index]!;
      if (!settled || alone.spans.length === 0) spans.push(breach);
      // Only what is deeper than the known place was looked for, so that place still counts.
      else spans.push(...joinUnproven(alone.spans).map((span) =>
        span.from[0]! <= worst.at[0]! && worst.at[0]! <= span.to[0]!
          ? { ...span, worst: deeperBreach(worst, span.worst) }
          : span));
    }
  }

  /** Close a pair over a span when it is clear there, or when halving would tell no more. */
  function settles(
    open: IClearanceOpen,
    span: ISpan,
    fine: boolean,
    last: boolean,
    bends: { known: boolean },
  ): boolean {
    const { index, first, last: second }: IClearanceOpen = open;
    const finding: IClearanceFinding = found[index]!;
    if (finding.done) return true;
    const travel: number = travels.of(index);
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
      !Number.isFinite(first.near) ||
      !Number.isFinite(second.near) ||
      Number.isNaN(first.far) ||
      Number.isNaN(second.far)
    ) {
      leave(finding, span, { ...open, worst: null });
      finding.done = true;
      return true;
    }
    let low: number = first.near / 2 + second.near / 2 - travel / 2;
    if (low < -slack) {
      const widened: number = straight(index, first, second, span, bends);
      if (!Number.isNaN(widened)) low = Math.max(low, widened);
    }
    if (low < -slack) {
      const breached: boolean = first.breach !== null || second.breach !== null;
      const below: boolean = first.far / 2 + second.far / 2 + travel / 2 <
        -slack;
      // The deepest place is looked for only where it can be deeper by more than the slack.
      const deepest: boolean = until === "first" ||
        low >= finding.deepest - slack;
      // Where only the lower bound of a reading is short, a finer step helps no more.
      const vague: boolean = fine &&
        first.far / 2 + second.far / 2 - travel / 2 >= Math.min(finding.deepest - slack, -slack - gape);
      if (!last && !vague && !(breached &&
        deepest &&
        (fine ||
        below)))
        return false;
      finding.spans.push({
        from: span.from.at,
        to: span.to.at,
        least: low + pairs[index]!.gap,
        worst: deeperBreach(first.breach, second.breach),
        missed: { from: first.breach, to: second.breach },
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
    const finding: IClearanceFinding = found[index]!;
    if (bend === undefined || pair.type !== "apart") return -Infinity;
    const [one, other]: readonly [Float64Array, Float64Array] = [
      span.from.places,
      span.to.places,
    ];
    const width: number = Math.max(boundPairWidth(pair, first.normal, one, other, scratch), boundPairWidth(pair, second.normal, other, one, scratch)) -
      pair.gap;
    const short: boolean = width <
      (until === "first" ? -slack : finding.deepest - slack);
    if (short && (pair.a.hull === null ||
      pair.b.hull === null))
      return -Infinity;
    if (!bends.known) bend(span.from.at[0]!, span.to.at[0]!, rates);
    bends.known = true;
    const acceleration: number = accelerations.of(index);
    const time: number = span.to.at[0]! - span.from.at[0]!;
    const along: number = width - (time * time * acceleration) / 8;
    // Try a separating axis once for the entire sweep. A rotating hull
    // may have constant reach even where its bending bound is large.
    if (along < 0 && span.from === start && span.to.at[0] === to &&
        first.breach === null && second.breach === null) {
      const separated = boundAxisGap(pair, links, one, other, moves, rates);
      if (separated >= 0) return separated;
    }
    if (short) {
      if (acceleration !== 0) return -Infinity;
      passing ??= new Float64Array(3);
      const across: number = boundPassingWidth(pair, one, other, passing, scratch) -
        pair.gap;
      if (across >= -slack || first.near < -slack || second.near < -slack)
        return across;
      return boxesStayApart(
        pair,
        one,
        other,
        pair.gap - slack,
        passing,
        scratch,
      )
        ? -slack
        : across;
    }
    return along;
  }

  function place(at: number): IClearancePose {
    ++placed;
    return placeClearancePose(walk, Float64Array.of(at));
  }
  function vary(one: IClearancePose, other: IClearancePose): void {
    const a: number = one.at[0]!;
    const b: number = other.at[0]!;
    if (varied !== null && a === varied[0].at[0] && b === varied[1].at[0])
      return;
    varied = [one, other];
    travels.renew();
    accelerations.renew();
    if (b > a) props.vary(one.at, other.at, moves);
    else moves.fill(0);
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
      excludes,
    );
    const finding: IClearanceFinding = found[index]!;
    if (reading.breach !== null)
      finding.deepest = Math.min(finding.deepest, reading.far);
    return reading;
  }
  function readLoopAt(pose: IClearancePose, loopIndex: number): number {
    let cached: Float64Array | undefined = pose.loops ?? loopCache.get(pose);
    if (cached === undefined) {
      cached = new Float64Array(closed.length).fill(NaN);
      loopCache.set(pose, cached);
    }
    let value: number = cached[loopIndex]!;
    if (Number.isNaN(value)) {
      const raw: number = closed[loopIndex]!.read!(pose.places);
      // Store sentinel -Infinity for invalid non-finite readings so the closure is still called once.
      value = Number.isFinite(raw) ? raw : -Infinity;
      cached[loopIndex] = value;
    }
    return value;
  }
  /** Inspect all closed loops once per span for invalid readings/bounds or proven opening. */
  function checkLoops(span: ISpan): "invalid" | "open" | "closed" {
    if (closed.length === 0) return "closed";
    let anyOpen: boolean = false;
    for (let i: number = 0; i < closed.length; ++i) {
      const r1: number = readLoopAt(span.from, i);
      const r2: number = span.to === span.from ? r1 : readLoopAt(span.to, i);
      const travel: number = travels.of(pairs.length + i);
      if (!Number.isFinite(r1) || !Number.isFinite(r2) || Number.isNaN(travel))
        return "invalid";
      if (Math.abs(r1) / 2 + Math.abs(r2) / 2 - travel / 2 > gape)
        anyOpen = true;
    }
    return anyOpen ? "open" : "closed";
  }
}

/** A part of the parameter that is still open for some pairs. */
interface ISpan {
  readonly from: IClearancePose;
  readonly to: IClearancePose;
  readonly pairs: readonly IClearanceOpen[];
}
