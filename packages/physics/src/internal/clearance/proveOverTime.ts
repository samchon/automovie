import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceEnd } from "./IClearanceEnd";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearanceOpen } from "./IClearanceOpen";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";
import type { IPartBounds } from "./IPartBounds";
import type { ITurnedHulls } from "./ITurnedHulls";
import { boundAxisGap } from "./boundAxisGap";
import { boundPairWidth } from "./boundPairWidth";
import { boundPartBend } from "./boundPartBend";
import { boundPartTravel } from "./boundPartTravel";
import { boundPassingWidth } from "./boundPassingWidth";
import { boxesStayApart } from "./boxesStayApart";
import { deeperBreach } from "./deeperBreach";
import { hullsStayApart } from "./hullsStayApart";
import { joinUnproven } from "./joinUnproven";
import { placeClearancePose } from "./placeClearancePose";
import { preparePartBounds } from "./preparePartBounds";
import { readClearanceEnd } from "./readClearanceEnd";
import { readClosedDistance } from "./readClosedDistance";
import { surfacePairStaysApart } from "./surfacePairStaysApart";
import { sweptApart } from "./sweptApart";
import { turnsInItself } from "./turnsInItself";
import { lowerHalf } from "./lowerHalf";
import { lowerSum } from "./lowerSum";
import { upperHalf } from "./upperHalf";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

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
  const { props, links, pairs, closed, open: gape, findings, work, shapes } = walk;
  const { slack, until, most, domain, bend, empty } = props;
  const { from, to }: AutoMoviePhysicsClearanceProof.IRange = domain[0]!;
  const resolution: number = props.resolution[0]!;
  const moves: Float64Array = new Float64Array(3 * links.length);
  let rates: Float64Array | undefined;
  let spanBendsKnown: boolean = false;
  const scratch: Float64Array = new Float64Array(3);
  /** Hull corners of the open poses, turned once for every direction and pair that reads them. */
  const turned: ITurnedHulls = new WeakMap();
  const excludes: ReturnType<typeof sweptApart> | undefined =
    closed.length === 0 ? sweptApart(links.length) : undefined;
  let passing: Float64Array | undefined;
  let forward: Float64Array | undefined;
  let backward: Float64Array | undefined;
  let placed: number = 0;
  /** The span of which `moves` tells. */
  let varied: readonly [IClearancePose, IClearancePose] | null = null;
  /** Whether each link is static across the entire root domain, filled after root vary. */
  const rootStaticLinks: Uint8Array = new Uint8Array(links.length);
  let rootStaticReady: boolean = false;
  const domainTurnsCache: Map<IClearancePart, Map<number, boolean>> = new Map();
  function turnsCheck(
    link: number,
    part: IClearancePart,
    first: Float64Array,
  ): boolean {
    if (part.axes === null) return false;
    let chainStatic: boolean = rootStaticReady;
    if (chainStatic) {
      for (
        let k: number = part.link;
        k !== link && k >= 0;
        k = links[k]!.parent
      ) {
        if (rootStaticLinks[k] === 0) {
          chainStatic = false;
          break;
        }
      }
    }
    if (chainStatic) {
      let byLink = domainTurnsCache.get(part);
      if (byLink === undefined) {
        byLink = new Map();
        domainTurnsCache.set(part, byLink);
      }
      const cached = byLink.get(link);
      if (cached !== undefined) return cached;
      const result: boolean = turnsInItself(links, link, part, first, scratch);
      byLink.set(link, result);
      return result;
    }
    const pose: IClearancePose = varied![0];
    let byPart = pose.turns;
    if (byPart === undefined) {
      byPart = new Map();
      pose.turns = byPart;
    }
    let byLink = byPart.get(part);
    if (byLink === undefined) {
      byLink = new Map();
      byPart.set(part, byLink);
    }
    const cached = byLink.get(link);
    if (cached !== undefined) return cached;
    const result: boolean = turnsInItself(links, link, part, first, scratch);
    byLink.set(link, result);
    return result;
  }
  /** Over that span, first for each pair and then for each closed distance. */
  const travels: IPartBounds = preparePartBounds(
    closed.length === 0 ? pairs : [...pairs, ...closed],
    (part, common) =>
      shapes !== undefined && !part.measured
        ? shapes.travelOf(
            part,
            common,
            varied![0],
            varied![1],
            moves,
            scratch,
            turnsCheck,
          )
        : boundPartTravel(
            links,
            part,
            common,
            varied![0].places,
            varied![1].places,
            moves,
            scratch,
            turnsCheck,
          ),
  );
  // Share travels' (part, common) slot mapping lazily when straight() first needs bend().
  let accelerations: IPartBounds | undefined;
  /** Where the walk writes what it finds of each pair. */
  const found: IClearanceFinding[] = [...findings];
  /** Where the walk stopped although the deepest place of the span is not known to the slack. */
  const stopped: Map<AutoMoviePhysicsClearanceProof.ISpan, ISpan> = new Map();

  const firstAt = Float64Array.of(from);
  const lastAt = to > from ? Float64Array.of(to) : firstAt;
  if (empty?.(firstAt, lastAt)) return true;
  const start: IClearancePose = placeClearancePose(walk, firstAt);
  ++placed;
  if (to > from && placed >= most) {
    for (let index: number = 0; index < pairs.length; ++index) {
      const finding: IClearanceFinding = findings[index]!;
      const first: IClearanceEnd = read(index, start, 0);
      const { breach } = first;
      if (finding.fault !== null) continue;
      if (stopAtFirst(index, first)) continue;
      finding.admitted = true;
      finding.least = -Infinity;
      finding.spans.push(markCause({
        from: start.at,
        to: lastAt,
        least: -Infinity,
        worst: breach,
        missed: { from: breach, to: null },
      }, "budget"));
    }
    return false;
  }
  // A breach at the admitted origin settles an ordered query before
  // asking for a future pose, shape or motion bound. Keep the readings
  // of the remaining pairs to avoid measuring the origin twice.
  let origin: IClearanceEnd[] | undefined;
  if (until === "first" && start.counts && to > from) {
    origin = pairs.map((_, index) => {
      const reading = read(index, start, 0);
      stopAtFirst(index, reading);
      return reading;
    });
    if (findings.every((finding) => finding.done)) return true;
  }
  const end: IClearancePose = to > from ? placeClearancePose(walk, lastAt) : start;
  if (end !== start) ++placed;
  vary(start, end);
  for (let l: number = 0; l < links.length; ++l)
    rootStaticLinks[l] = moves[3 * l] === 0 && moves[3 * l + 1] === 0 ? 1 : 0;
  rootStaticReady = true;
  const enough: boolean = walkOver([
    {
      from: start,
      to: end,
      pairs: pairs.map((pair, index) => {
        const initial = origin?.[index];
        if (initial && findings[index]!.done)
          return { index, first: initial, last: initial };
        const enough: number = travels.of(index);
        // A cutoff at the origin gives only a lower bound. Read the
        // other end before widening that search: together the two
        // endpoint cones may already certify the entire span.
        const censored = initial && pair.type !== "measured" && initial.far === Infinity &&
          initial.near >= 0 && initial.near < enough;
        if (censored && shapes === undefined && enough < Infinity) {
          const last = read(index, end, enough);
          const low = lowerSum(lowerSum(lowerHalf(initial.near), lowerHalf(last.near)), -upperHalf(enough));
          if (last.near < Infinity && low >= 0) return { index, first: initial, last };
          return { index, first: read(index, start, enough), last };
        }
        const first: IClearanceEnd = initial === undefined || censored ? read(index, start, enough) : initial;
        if (end === start || stopAtFirst(index, first)) return { index, first, last: first };
        if (enough === 0 && pair.type !== "measured") {
          const breach = first.breach;
          if (!breach && first.near >= -slack &&
            (shapes === undefined || !shapes.isDynamic(pair, start, end)))
            return { index, first, last: first };
          // Cancelling a common carrier preserves distance but can move
          // both witnesses. Reuse them only in the same world frames.
          if (breach && shapes === undefined && unchanged(pair.a.link) && unchanged(pair.b.link)) {
            const last: IClearanceEnd = {
              ...first,
              breach: end.counts ? {
                ...breach, at: end.at, pointA: { ...breach.pointA },
                pointB: { ...breach.pointB }, normal: { ...breach.normal },
              } : null,
            };
            if (last.breach && breach.projection)
              Object.defineProperty(last.breach, "projection", { value: breach.projection });
            return { index, first, last };
          }
        }
        return { index, first, last: read(index, end, enough) };
      }),
    },
  ]);
  if (enough && until === "each")
    for (const index of pairs.keys()) deepen(index);
  return enough;

  /**
   * The first admitted breach closes an ordered prefix at its own pose.
   * Earlier unresolved spans stay in the answer. Later poses cannot
   * improve the time, even when they would give a deeper witness.
   */
  function stopAtFirst(index: number, reading: IClearanceEnd): boolean {
    const witness = reading.breach;
    if (until !== "first" || witness === null) return false;
    const finding = found[index]!;
    finding.admitted = true;
    finding.done = true;
    finding.least = -Infinity;
    finding.spans.push({
      from: witness.at,
      to: witness.at,
      least: lowerSum(reading.near, pairs[index]!.gap),
      worst: witness,
      missed: { from: witness, to: witness },
    });
    return true;
  }

  function unchanged(link: number): boolean {
    const begin = 7 * link;
    for (let i = begin; i < begin + 7; ++i)
      if (!Object.is(start.places[i], end.places[i])) return false;
    return true;
  }

  /** Settle the pairs of open spans, the earliest one first. Returns whether the poses were enough. */
  function walkOver(open: ISpan[]): boolean {
    let stack: ISpan[] = open.reverse();
    // Open spans at the resolution wait for all others, each one halved before any of its halves.
    // So a pair that stays at its limit does not spend the poses of what comes after it.
    let late: ISpan[] = [];
    let isLate: boolean = false;
    while (stack.length > 0 || late.length > 0) {
      if (stack.length === 0) {
        // Process a breadth level in order. Pop its poses as we go and
        // reuse its empty stack for the children of the following level.
        const emptyStack = stack;
        stack = late.reverse();
        late = emptyStack;
        isLate = true;
      }
      const span: ISpan = stack.pop()!;
      const one: number = span.from.at[0]!;
      const other: number = span.to.at[0]!;
      if (shapes && span.pairs.some(({ index }) => found[index]!.fault !== null)) {
        let active = 0;
        for (const open of span.pairs) {
          const finding = found[open.index]!;
          if (finding.fault === null) span.pairs[active++] = open;
          else leave(finding, span, {
            ...open, worst: deeperBreach(open.first.breach, open.last.breach),
          }, "unsupported");
        }
        span.pairs.length = active;
        if (!active) continue;
        delete span.waited;
      }
      if (until === "first" && span.pairs.every(({ index }) => found[index]!.done))
        continue;
      if (empty !== undefined && (span.from !== start || span.to !== end) &&
        empty(span.from.at, span.to.at)) continue;
      const middle: number = one + (other - one) / 2;
      /** No number lies between the two ends. */
      const last: boolean = middle <= one || middle >= other;
      const fine: boolean = last || upperSum(other, -one) <= resolution;
      const spanPairs: IClearanceOpen[] = span.pairs;
      const { waited } = span;
      // What left the pairs of a waiting span open changes only with their deepest place.
      const known: ISpan["waited"] = waited !== undefined && spanPairs.every(({ index }, i) =>
        !found[index]!.done && found[index]!.deepest === waited[i]!.deepest) ? waited : undefined;
      if (known === undefined) {
        vary(span.from, span.to);
        const loops: "unbound" | "open" | "closed" = checkLoops(span);
        if (loops === "unbound") {
          for (const open of span.pairs) {
            const finding: IClearanceFinding = found[open.index]!;
            if (finding.done) continue;
            leave(finding, span, {
              ...open,
              worst: until === "first"
                ? open.first.breach ?? open.last.breach
                : deeperBreach(open.first.breach, open.last.breach),
            }, "unsupported");
          }
          continue;
        }
        if (loops === "open") continue;
        spanBendsKnown = false;
        // Compact active pairs in place to avoid per-span `pairs.filter` and `{ ...span }` copies.
        let count: number = 0;
        for (let i: number = 0; i < spanPairs.length; ++i) {
          const openItem: IClearanceOpen = spanPairs[i]!;
          if (!settles(openItem, span, fine, last)) {
            spanPairs[count++] = openItem;
          }
        }
        spanPairs.length = count;
      }
      const keptCount: number = spanPairs.length;
      if (keptCount === 0) continue;
      // The first breach is the earliest one only when nothing waits.
      if (fine && !isLate && until !== "first") {
        span.waited = spanPairs.map(({ index }) => ({
          deepest: found[index]!.deepest,
          travel: travels.of(index),
        }));
        late.push(span);
        continue;
      }
      if (placed >= most) {
        stack.push(span);
        break;
      }
      const between: IClearancePose = place(middle);
      // The popped span owns its compacted list. The stopped spans keep
      // their own lists, so only the later sibling needs another one.
      const laterPairs: IClearanceOpen[] = new Array(keptCount);
      for (let i: number = 0; i < keptCount; ++i) {
        const openItem: IClearanceOpen = spanPairs[i]!;
        const travel = known === undefined ? travels.of(openItem.index) : known[i]!.travel;
        const reading: IClearanceEnd = read(openItem.index, between, travel);
        const prior = fine && (props.preserveLeaves || props.blockedGap !== undefined) ? travel : undefined;
        spanPairs[i] = {
          index: openItem.index,
          first: openItem.first,
          last: reading,
          previousTravel: prior,
          obstruction: openItem.obstruction,
        };
        laterPairs[i] = {
          index: openItem.index,
          first: reading,
          last: openItem.last,
          previousTravel: prior,
          obstruction: openItem.obstruction,
        };
      }
      const earlier: ISpan = {
        from: span.from,
        to: between,
        pairs: spanPairs,
      };
      const later: ISpan = {
        from: between,
        to: span.to,
        pairs: laterPairs,
      };
      if (isLate) late.push(earlier, later);
      else stack.push(later, earlier);
    }
    if (stack.length === 0 && late.length === 0) return true;
    late.reverse();
    while (stack.length > 0 || late.length > 0) {
      const span: ISpan = stack.pop() ?? late.pop()!;
      for (const open of span.pairs) {
        const finding: IClearanceFinding = found[open.index]!;
        if (finding.fault !== null) {
          leave(finding, span, {
            ...open, worst: deeperBreach(open.first.breach, open.last.breach),
          }, "unsupported");
          continue;
        }
        if (finding.done) continue;
        if (stopAtFirst(open.index, open.first)) continue;
        leave(finding, span, {
          ...open,
          worst: until === "first" ? open.last.breach : deeperBreach(open.first.breach, open.last.breach),
        }, "budget");
        if (until === "first" && open.last.breach !== null) finding.done = true;
      }
    }
    return false;
  }

  /** Nothing is known of how near a pair comes in a span but what was read at its ends. */
  function leave(
    finding: IClearanceFinding,
    span: ISpan,
    { first, last, worst, obstruction }: IClearanceOpen & Pick<AutoMoviePhysicsClearanceProof.ISpan, "worst">,
    cause: AutoMoviePhysicsClearanceProof.ISpan["cause"],
  ): void {
    finding.admitted = true;
    finding.least = -Infinity;
    finding.spans.push(markCause({
      from: span.from.at,
      to: span.to.at,
      // Exhaustion limits the deepest search. A certificate inherited
      // from a containing span still covers this entire subinterval.
      ...(cause === "budget" && obstruction && { below: true, ...obstruction }),
      least: -Infinity,
      worst,
      missed: { from: first.breach, to: last.breach },
    }, cause));
  }

  function markCause(
    span: AutoMoviePhysicsClearanceProof.ISpan,
    cause: AutoMoviePhysicsClearanceProof.ISpan["cause"],
  ): AutoMoviePhysicsClearanceProof.ISpan {
    if (cause !== undefined)
      Object.defineProperty(span, "cause", { value: cause, enumerable: false, configurable: true });
    return span;
  }

  /**
   * Look for the deepest place of each breach of a pair. The walk over the whole has gone after
   * the deepest of all, so in any other one it goes on from each span at which it stopped, with
   * what is read there. One for which the poses do not last keeps what the walk has read of it.
   */
  function deepen(index: number): void {
    const { spans, unbound }: IClearanceFinding = findings[index]!;
    if (unbound || findings[index]!.fault !== null) {
      for (const part of spans) stopped.delete(part);
      return;
    }
    const parts: readonly AutoMoviePhysicsClearanceProof.ISpan[] = [...spans].sort(
      (one, other) => one.from[0]! - other.from[0]!,
    );
    const separate = props.preserveLeaves || props.blockedGap !== undefined;
    const breaches: readonly AutoMoviePhysicsClearanceProof.ISpan[] = joinUnproven(parts, separate);
    if (breaches.length < 2) {
      for (const part of parts) stopped.delete(part);
      return;
    }
    const { gap }: IClearancePair = pairs[index]!;
    spans.length = 0;
    let next: number = 0;
    for (const breach of breaches) {
      const { worst } = breach;
      const begin: number = next;
      while (next < parts.length && parts[next]!.to[0]! <= breach.to[0]!) ++next;
      const own: readonly AutoMoviePhysicsClearanceProof.ISpan[] = parts.slice(
        begin,
        next,
      );
      const isShallow = ({ least }: AutoMoviePhysicsClearanceProof.ISpan): boolean =>
        worst !== null && least < upperSum(worst.gapUpperBound, -slack);
      const open: (ISpan | undefined)[] = own
        .filter(isShallow)
        .map((part) => stopped.get(part));
      for (const part of own) stopped.delete(part);
      if (worst === null || open.length === 0 || !open.every((one) => one !== undefined)) {
        spans.push(breach);
        continue;
      }
      const alone: IClearanceFinding = {
        least: Infinity,
        admitted: false,
        done: false,
        unbound: false,
        fault: null,
        deepest: upperSum(worst.gapUpperBound, -gap),
        spans: [],
      };
      found[index] = alone;
      const settled: boolean = walkOver(open);
      found[index] = findings[index]!;
      if (alone.fault !== null) {
        spans.push(markCause({
          ...breach,
          below: false,
          least: -Infinity,
          worst: deeperBreach(worst, alone.observed ?? null),
        }, "unsupported"), ...parts.slice(next));
        findings[index]!.fault = alone.fault;
        findings[index]!.done = true;
        return;
      }
      const known: readonly AutoMoviePhysicsClearanceProof.ISpan[] = [
        ...own.filter((part) => !isShallow(part)),
        ...alone.spans,
      ];
      if (!settled || known.length === 0) spans.push(breach);
      // Only what is deeper than the known place was looked for, so that place still counts.
      else spans.push(...joinUnproven(known, separate).map((span) =>
        span.from[0]! <= worst.at[0]! && worst.at[0]! <= span.to[0]!
          ? markCause({ ...span, worst: deeperBreach(worst, span.worst) }, span.cause)
          : span));
    }
  }

  /** Close a pair over a span when it is clear there, or when halving would tell no more. */
  function settles(
    open: IClearanceOpen,
    span: ISpan,
    fine: boolean,
    last: boolean,
  ): boolean {
    const { index, first, last: second }: IClearanceOpen = open;
    const finding: IClearanceFinding = found[index]!;
    if (finding.done) return true;
    if (stopAtFirst(index, first)) return true;
    const travel: number = travels.of(index);
    if (travel < 0) {
      finding.unbound = true;
      leave(finding, span, {
        ...open,
        worst: until === "first"
          ? open.first.breach ?? open.last.breach
          : deeperBreach(open.first.breach, open.last.breach),
      }, "unsupported");
      return true;
    }
    if (travel === Infinity) {
      if (!fine) return false;
      finding.unbound = true;
      leave(finding, span, {
        ...open,
        worst: until === "first"
          ? open.first.breach ?? open.last.breach
          : deeperBreach(open.first.breach, open.last.breach),
      }, "unsupported");
      return true;
    }
    // A distance can overflow, and an infinite one bounds nothing between the ends.
    if (
      AutoMovieGeometryMath.overflowsBinary64(first.near) ||
      AutoMovieGeometryMath.overflowsBinary64(second.near)
    ) {
      leave(finding, span, { ...open, worst: deeperBreach(first.breach, second.breach) }, "unresolved");
      return true;
    }
    // With no relative travel either endpoint bounds the whole span.
    // Halving the same odd subnormal twice would lose a tick at a tie.
    let low: number = travel === 0
      ? Math.max(first.near, second.near)
      : lowerSum(lowerSum(lowerHalf(first.near), lowerHalf(second.near)), -upperHalf(travel));
    if (low < -slack) {
      const widened: number = straight(index, first, second, span);
      if (widened > low) low = widened;
    }
    if (low >= -slack) return admit(finding, low);
    const breached: boolean = first.breach !== null || second.breach !== null;
    // When the left endpoint is excluded, a whole span below the gap
    // still does not locate the earliest admitted pose.
    const ceiling: number = upperSum(
      upperSum(upperHalf(first.far), upperHalf(second.far)),
      upperHalf(travel),
    );
    // Zero relative travel carries the endpoint's exact comparison across
    // the span even when the absolute upper bound rounds to the cutoff.
    const stationary = travel === 0 ? first.breach ?? second.breach : null;
    // A padded breach at the edge must not absorb a certified interior
    // when adjacent leaves are joined. Refine that edge as unresolved.
    const certified: boolean = until !== "first" && (stationary !== null || ceiling < -slack);
    const bound: number = certified
      ? stationary?.gapUpperBound ?? upperSum(ceiling, pairs[index]!.gap)
      : Infinity;
    const below: boolean = certified &&
      (props.blockedGap === undefined || bound < props.blockedGap ||
        (bound === props.blockedGap && stationary?.gapUpperBoundExclusive === true));
    // The deepest place is looked for only where it can be deeper by more than the slack.
    const deepestLimit: number = upperSum(finding.deepest, -slack);
    const deepest: boolean = until === "first" || low >= deepestLimit;
    // Where only the lower bound of a reading is short, a finer step helps no more.
    // A deeper breach elsewhere cannot settle the time of this edge.
    // When both poses clear the cut, try reducing the travel term before
    // renewing distance precision. Stop on flat readings or a stagnant bound.
    const refineEdge = fine && props.blockedGap !== undefined && !breached &&
      deepestLimit < upperSum(-slack, -gape) &&
      first.near > -slack && second.near > -slack && first.near !== second.near &&
      travel > 0 && travel < (open.previousTravel ?? Infinity);
    // A measurement keeps its mixed crossing bracket. On either side,
    // matching endpoint signs do not prove the intervening duration.
    // Refine only while the travel term can still decide the sign.
    if (fine && !last && until === "each" && props.preserveLeaves &&
        props.blockedGap === undefined && !below && !open.obstruction &&
        travel > 0 && travel < (open.previousTravel ?? Infinity) &&
        ((!breached && first.near > -slack && second.near > -slack) ||
          (first.breach && second.breach && first.far < -slack && second.far < -slack)))
      return false;
    const vague: boolean = fine && !refineEdge &&
      lowerSum(
        lowerSum(lowerHalf(first.far), lowerHalf(second.far)),
        -upperHalf(travel),
      ) >= Math.min(deepestLimit, upperSum(-slack, -gape));
    // An opening does not own its right endpoint. Once an unresolved
    // approach to that endpoint fits the time resolution, retain the
    // bracket. Further bisection can sample a rounded copy of the excluded
    // pose without proving where the physical crossing lies.
    const terminal = fine && props.blockedGap !== undefined && !span.to.counts &&
      span.from.counts && !breached && second.near < -slack;
    if (!last && !terminal && !vague && !(breached &&
      deepest &&
      (fine ||
      below))) {
      if (below && (props.preserveLeaves || props.blockedGap !== undefined) &&
          (!open.obstruction || bound < open.obstruction.ceiling))
        open.obstruction = {
          ceiling: bound,
          ...(stationary?.gapUpperBoundExclusive && { ceilingExclusive: true as const }),
        };
      return false;
    }
    const part: AutoMoviePhysicsClearanceProof.ISpan = markCause({
      from: span.from.at,
      to: span.to.at,
      ...(below ? {
        below: true,
        ceiling: bound,
        ...(stationary?.gapUpperBoundExclusive && { ceilingExclusive: true as const }),
      } : open.obstruction && { below: true, ...open.obstruction }),
      least: lowerSum(low, pairs[index]!.gap),
      worst: deeperBreach(first.breach, second.breach),
      missed: { from: first.breach, to: second.breach },
    }, "unresolved");
    finding.spans.push(part);
    // No breach is less deep than one of its places, so one known well enough here stays so.
    if (until === "each" && finding === findings[index] &&
      (part.worst === null || part.least < upperSum(part.worst.gapUpperBound, -slack)))
      stopped.set(part, { from: span.from, to: span.to, pairs: [open] });
    if (until !== "first" || !breached) return admit(finding, low);
    // Nothing is known of what follows the first breach.
    finding.done = true;
    return admit(finding, -Infinity);
  }

  /** Note the bound of a closed span. One that is halved says nothing yet, because both halves may be dropped. */
  function admit(finding: IClearanceFinding, low: number): true {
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
  ): number {
    const pair: IClearancePair = pairs[index]!;
    const finding: IClearanceFinding = found[index]!;
    if (bend === undefined || pair.type !== "apart") return -Infinity;
    if (shapes !== undefined && shapes.isDynamic(pair, span.from, span.to))
      return -Infinity;
    const [one, other]: readonly [Float64Array, Float64Array] = [
      span.from.places,
      span.to.places,
    ];
    const singleNormal: boolean =
      pair.common < 0 &&
      (pair.a.hull === null ||
        pair.b.hull === null ||
        (first.normal[0] === second.normal[0] &&
          first.normal[1] === second.normal[1] &&
          first.normal[2] === second.normal[2]));
    const clipHull = !singleNormal && pair.a.projectionError !== undefined &&
      pair.b.projectionError !== undefined &&
      (pair.a.solids.some(isHull) || pair.b.solids.some(isHull));
    if (clipHull) {
      forward ??= new Float64Array(2);
      backward ??= new Float64Array(2);
    }
    const width: number = lowerSum(
      singleNormal
        ? boundPairWidth(pair, first.normal, one, other, scratch, undefined, undefined, turned)
        : Math.max(
            boundPairWidth(pair, first.normal, one, other, scratch, clipHull ? forward : undefined, undefined, turned),
            boundPairWidth(pair, second.normal, other, one, scratch, clipHull ? backward : undefined, undefined, turned),
          ),
      -pair.gap,
    );
    const short: boolean = width <
      (until === "first" ? -slack : upperSum(finding.deepest, -slack));
    if (short && (pair.a.hull === null ||
      pair.b.hull === null))
      return -Infinity;
    if (rates === undefined) rates = new Float64Array(4 * links.length);
    if (accelerations === undefined) {
      const boundRates: Float64Array = rates;
      accelerations = travels.fork((part, common) =>
        boundPartBend(
          links,
          part,
          common,
          varied![0].places,
          varied![1].places,
          moves,
          boundRates,
          scratch,
          turnsCheck,
        ),
      );
    }
    if (!spanBendsKnown) bend(span.from.at[0]!, span.to.at[0]!, rates);
    spanBendsKnown = true;
    const acceleration: number = accelerations.of(index);
    // A negative bound is a missing one, and an infinite one spans a jump of a rate. Neither limits the sag.
    if (acceleration < 0 || acceleration === Infinity) return -Infinity;
    const time: number = upperSum(span.to.at[0]!, -span.from.at[0]!);
    let sag: number = 0;
    if (time > 0 && acceleration > 0) {
      const t2Hi: number = upperProduct(time, time);
      sag = upperHalf(upperHalf(upperHalf(upperProduct(t2Hi, acceleration))));
    }
    const along: number = lowerSum(width, -sag);
    // Try a separating axis once for the entire sweep. A rotating hull
    // may have constant reach even where its bending bound is large.
    if (along < 0 && span.from === start && span.to.at[0] === to &&
        first.breach === null && second.breach === null) {
      const separated = boundAxisGap(pair, links, one, other, moves, rates);
      if (separated >= 0) return separated;
    }
    // Surfaces that are apart at the start of a span can first be joined only at a vertex-face
    // or an edge-edge pair. Where nothing above settles the span, their straight ways, widened
    // by the sag, may settle it without another pose.
    const meshes = (bound: number): number =>
      bound < -slack && lowerSum(first.near, pair.gap) > 0 &&
        surfacePairStaysApart(pair, one, other, sag, slack)
        ? -slack
        : bound;
    if (short) {
      if (acceleration !== 0) {
        if (!clipHull || first.near < -slack || second.near < -slack)
          return meshes(-Infinity);
        passing ??= new Float64Array(3);
        return hullsStayApart(
          pair, one, other, slack, first.normal, second.normal,
          forward!, backward!, passing, scratch, turned, sag,
        ) ? -slack : meshes(-Infinity);
      }
      passing ??= new Float64Array(3);
      const across: number = lowerSum(
        boundPassingWidth(pair, one, other, passing, scratch),
        -pair.gap,
      );
      if (across >= -slack || first.near < -slack || second.near < -slack)
        return meshes(across);
      if (clipHull)
        return hullsStayApart(
          pair, one, other, slack, first.normal, second.normal,
          forward!, backward!, passing, scratch, turned,
        ) ? -slack : meshes(across);
      return boxesStayApart(
        pair,
        one,
        other,
        lowerSum(pair.gap, -slack),
        passing,
        scratch,
      )
        ? -slack
        : meshes(across);
    }
    return meshes(along);
  }

  function isHull(solid: IClearancePart["solids"][number]): boolean {
    return solid.type === "convex" && solid.solid.kind === "hull";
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
    accelerations?.renew();
    if (b > a) props.vary(one.at, other.at, moves);
    else moves.fill(0);
  }
  function read(
    index: number,
    pose: IClearancePose,
    enough: number,
  ): IClearanceEnd {
    const basePair: IClearancePair = pairs[index]!;
    const finding: IClearanceFinding = found[index]!;
    if (finding.fault !== null)
      return { near: -Infinity, far: Infinity, normal: ZERO_NORMAL, breach: null };
    let activePair: IClearancePair = basePair;
    if (shapes !== undefined) {
      const resolved = shapes.resolvePair(basePair, pose);
      if (resolved.fault !== null) {
        finding.fault = resolved.fault;
        finding.done = true;
        return { near: -Infinity, far: Infinity, normal: ZERO_NORMAL, breach: null };
      }
      activePair = resolved.pair;
    }
    const reading: IClearanceEnd = readClearanceEnd(
      activePair,
      pose,
      // A negative travel is the missing-bound sentinel. It must not
      // shrink the requested gap when deciding a single placed pose.
      Math.max(0, enough),
      slack,
      gape,
      work,
      activePair === basePair ? excludes : undefined,
    );
    if (reading.breach !== null) {
      finding.deepest = Math.min(finding.deepest, reading.far);
      if (shapes !== undefined && finding !== findings[index])
        finding.observed = deeperBreach(finding.observed ?? null, reading.breach)!;
    }
    return reading;
  }
  /** Tell whether a span opens a closed distance, may keep all closed, or has one that nothing bounds. */
  function checkLoops({ from: one, to: other }: ISpan): "unbound" | "open" | "closed" {
    let anyOpen: boolean = false;
    for (let index: number = 0; index < closed.length; ++index) {
      const apart: number = lowerSum(
        lowerHalf(Math.abs(readClosedDistance(closed, one, index))),
        lowerHalf(Math.abs(readClosedDistance(closed, other, index))),
      );
      const travel: number = travels.of(pairs.length + index);
      // A measured distance can overflow, and an infinite one proves no opening.
      if (travel < 0 || AutoMovieGeometryMath.overflowsBinary64(apart))
        return "unbound";
      if (lowerSum(apart, -upperHalf(travel)) > gape) anyOpen = true;
    }
    return anyOpen ? "open" : "closed";
  }
}

/** Zero normal placeholder used when a dynamic pair faults before reading. */
const ZERO_NORMAL: Float64Array = Float64Array.of(0, 0, 0);

/** A part of the parameter that is still open for some pairs. */
interface ISpan {
  readonly from: IClearancePose;
  readonly to: IClearancePose;
  readonly pairs: IClearanceOpen[];

  /** What each open pair was settled with before the span waited for all others. */
  waited?: readonly { readonly deepest: number; readonly travel: number }[];
}
