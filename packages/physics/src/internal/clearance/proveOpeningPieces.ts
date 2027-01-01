import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { deeperBreach } from "./deeperBreach";
import { lowerSum } from "./lowerSum";
import { upperSum } from "./upperSum";

/**
 * Prove ordered continuous clearance pieces for pairs passing through one opening over
 * `domain = { from, to }`, preserving every proven breach span and unresolved bracket
 * without performing duration filtering or crossing-verdict reduction (#8813).
 *
 * Uses `until: "each"` across falling `slacks` so multiple separate interruptions (including
 * shallower secondary breaches) each retain their own ordered span and witness, refining
 * only spans that remain unresolved at the current slack.
 */
export function proveOpeningPieces(
  props: AutoMoviePhysicsClearanceProof.IOpeningPiecesProps,
): AutoMoviePhysicsClearanceProof.IOpeningPieces {
  const { ask, pairs, domain, gap, slacks, resolution, place, vary, bend, shapes, most } = props;
  if (pairs.length === 0)
    return { minimumLowerBound: Infinity, blocked: [], undecided: [] };
  if (
    domain.to <= domain.from ||
    domain.to - domain.from === Infinity ||
    gap < 0 ||
    resolution <= 0 ||
    slacks.length === 0
  ) {
    return {
      minimumLowerBound: -Infinity,
      blocked: [],
      undecided: pairs.map((_, pair) => ({
        start: domain.from,
        end: domain.to,
        pair,
        reason: "unsupported",
      })),
    };
  }

  let minimumLowerBound: number = Infinity;
  const points: AutoMoviePhysicsClearanceProof.IOpeningBlockedPiece[] = [];
  const blocked: AutoMoviePhysicsClearanceProof.IOpeningBlockedPiece[] = [];
  let refinedInterior = false;
  const undecided: AutoMoviePhysicsClearanceProof.IOpeningUndecidedPiece[] = [];

  interface IIndexedPair {
    readonly index: number;
    readonly a: number;
    readonly b: number;
  }
  interface IWorkPart {
    readonly interval: IAutoMovieMotionInterval;
    readonly pairs: IIndexedPair[];
  }

  // Hoist constant resolution buffer, domain slot and pose counter outside refinement loops.
  const resolutionBuf: Float64Array = Float64Array.of(resolution);
  let placedCount: number = 0;
  const countedPlace: AutoMoviePhysicsClearanceProof.Place = (at, out): void => {
    ++placedCount;
    place(at, out);
  };
  // Keep the terminal geometry for the travel bound. Only the next opening
  // owns that instant. Internal refinement cuts remain admitted.
  const empty: AutoMoviePhysicsClearanceProof.Empty = (from) => from[0] === domain.to;
  const initialPairs: IIndexedPair[] = new Array(pairs.length);
  for (let i: number = 0; i < pairs.length; ++i) {
    const p = pairs[i]!;
    initialPairs[i] = { index: i, a: p.a, b: p.b };
  }
  let parts: IWorkPart[] = [
    {
      interval: { start: domain.from, end: domain.to },
      pairs: initialPairs,
    },
  ];

  for (let turn: number = 0; turn < slacks.length; ++turn) {
    const slack: number = slacks[turn]!;
    const isLastTurn: boolean = turn === slacks.length - 1;
    // Only unresolved spans need a refinement queue. Do not retain a
    // previous turn's lookup while proving the narrower intervals.
    let nextList: IWorkPart[] | undefined;
    let nextPartsByStart: Map<number, Map<number, IWorkPart>> | undefined;
    const enqueue = (pair: IIndexedPair, start: number, end: number): void => {
      if (end <= start) return;
      nextPartsByStart ??= new Map();
      let byEnd = nextPartsByStart.get(start);
      if (byEnd === undefined) {
        byEnd = new Map();
        nextPartsByStart.set(start, byEnd);
      }
      const existing = byEnd.get(end);
      if (existing === undefined) {
        const part: IWorkPart = { interval: { start, end }, pairs: [pair] };
        byEnd.set(end, part);
        (nextList ??= []).push(part);
      } else {
        existing.pairs.push(pair);
      }
    };

    // The proof permits one slack below its threshold. Charging it twice
    // would join distinct breaches across a passage that keeps the gap.
    const paddedGap: number = upperSum(gap, slack);
    const outside: number = lowerSum(paddedGap, -slack);
    // Neighboring unresolved intervals often carry the same ordered pairs.
    // Reuse the immutable request only within this slack, never overwrite
    // a list already passed to the caller's proof.
    let previous: readonly IIndexedPair[] | undefined;
    let askPairs: AutoMoviePhysicsClearanceProof.IPair[] | undefined;
    for (let partIdx: number = 0; partIdx < parts.length; ++partIdx) {
      const { interval, pairs: active } = parts[partIdx]!;
      const activeCount: number = active.length;
      if (activeCount === 0) continue;
      const { start, end } = interval;
      // A budget is demanded only by an interval with a usable threshold.
      if (slack <= 0 || paddedGap === Infinity) {
        for (const pair of active)
          undecided.push({ start, end, pair: pair.index, reason: "unsupported" });
        minimumLowerBound = -Infinity;
        continue;
      }
      const budget: number = most !== undefined
        ? most(interval)
        : 4 * Math.ceil((end - start) / resolution) + 1024;
      const invalidBudget = budget < 1 || (budget !== Infinity && !Number.isInteger(budget));
      if (invalidBudget) {
        for (const pair of active)
          undecided.push({ start, end, pair: pair.index, reason: "budget" });
        minimumLowerBound = -Infinity;
        continue;
      }
      let matched: number = 0;
      if (previous?.length === activeCount)
        while (matched < activeCount && previous[matched] === active[matched]) ++matched;
      if (matched !== activeCount || askPairs === undefined) {
        askPairs = new Array(activeCount);
        for (let i: number = 0; i < activeCount; ++i) {
          const item: IIndexedPair = active[i]!;
          askPairs[i] = { type: "apart", a: item.a, b: item.b, gap: paddedGap };
        }
        previous = active;
      }
      placedCount = 0;
      const answers = ask({
        pairs: askPairs,
        domain: [{ from: start, to: end }],
        place: countedPlace,
        empty,
        vary,
        ...(bend !== undefined && { bend }),
        slack,
        resolution: resolutionBuf,
        until: "each",
        blockedGap: gap,
        most: budget,
        ...(shapes !== undefined && { shapes }),
      }).value;
      const isSpent: boolean = placedCount >= budget;

      for (let i: number = 0; i < activeCount; ++i) {
        const pair: IIndexedPair = active[i]!;
        const answer: AutoMoviePhysicsClearanceProof.IAnswer = answers[i]!;
        const { type, spans } = answer;
        if (type === "clear" && answer.least >= gap) {
          minimumLowerBound = Math.min(minimumLowerBound, answer.least);
          continue;
        }
        if (type === "untested" && spans.length === 0) {
          undecided.push({ start, end, pair: pair.index, reason: "unsupported" });
          continue;
        }
        const fallbackReason: AutoMoviePhysicsClearanceProof.OpeningUndecidedReason =
          type === "undecided" && isSpent ? "budget" : "unresolved";
        if (spans.length === 0) {
          if (isLastTurn) {
            undecided.push({ start, end, pair: pair.index, reason: fallbackReason });
          } else {
            enqueue(pair, start, end);
          }
          continue;
        }
        // Count the guaranteed floor only where this pass proved a clear
        // complement. A later pass may resolve the entire interval itself.
        let cursor: number = start;
        for (let s: number = 0; s < spans.length; ++s) {
          const span = spans[s]!;
          const { from: begin, to: finish, worst, least } = span;
          const spanStart: number = begin[0]!;
          const spanEnd: number = finish[0]!;
          if (spanStart > cursor)
            minimumLowerBound = Math.min(minimumLowerBound, outside);
          cursor = Math.max(cursor, spanEnd);
          const spanCause: AutoMoviePhysicsClearanceProof.OpeningUndecidedReason =
            span.cause ?? (least === -Infinity
              ? (type === "untested" ? "unsupported" : (isSpent ? "budget" : "unresolved"))
              : "unresolved");
          // A finite lower certificate covers the physical gap even if
          // rounding the padded threshold put this leaf below that cut.
          if (type !== "untested" && spanCause === "unresolved" && least >= gap &&
              ![span.missed.from, worst, span.missed.to].some((sample) => sample && belowGap(sample))) {
            minimumLowerBound = Math.min(minimumLowerBound, least);
            continue;
          }
          // The proof threshold was rounded up. A certificate for that
          // threshold covers the requested gap only with a strict upper bound.
          if (span.below && span.ceiling !== undefined &&
            (span.ceiling < gap || (span.ceiling === gap && span.ceilingExclusive)) &&
            worst !== null && belowGap(worst)) {
            if (turn > 0 || spanCause === "budget") refinedInterior = true;
            blocked.push({
              start: spanStart, end: spanEnd, pair: pair.index,
              worst, gapUpperBound: worst.gapUpperBound,
            });
            continue;
          }
          let witnessed = false;
          for (const sample of [span.missed.from, worst, span.missed.to]) {
            if (!sample || !belowGap(sample)) continue;
            witnessed = true;
            const at = sample.at[0]!;
            points.push({
              start: at, end: at, pair: pair.index,
              worst: sample, gapUpperBound: sample.gapUpperBound,
            });
          }
          // Once a witnessed boundary is within the requested time
          // resolution, a finer distance slack is unnecessary to locate
          // the interruption. Its duration still remains undecided.
          const located = witnessed && upperSum(spanEnd, -spanStart) <= resolution;
          if (spanCause === "unsupported" || spanCause === "budget" || isLastTurn || located) {
            undecided.push({
              start: spanStart,
              end: spanEnd,
              pair: pair.index,
              reason: span.cause ?? (spanCause === "unresolved" ? fallbackReason : spanCause),
            });
          } else {
            enqueue(pair, spanStart, spanEnd);
          }
        }
        if (cursor < end)
          minimumLowerBound = Math.min(minimumLowerBound, outside);
      }
    }
    // Stop before reading a finer slack or preparing any of its solids.
    if (nextList === undefined) break;
    parts = nextList;
  }

  // The proof used a padded threshold. Compare the witness with the
  // original gap, including a strict cut that rounded up to that gap.
  function belowGap(worst: AutoMoviePhysicsClearanceProof.IWorst): boolean {
    return worst.at[0]! >= domain.from && worst.at[0]! < domain.to && (worst.gapUpperBound < gap ||
      (worst.gapUpperBound === gap && worst.gapUpperBoundExclusive === true));
  }

  // Each proof joins its own certified leaves. A finer pass can extend
  // either end of an earlier interior. Join only at an exact shared cut,
  // never across an unresolved edge, even one shorter than resolution.
  if (refinedInterior && blocked.length > 1) {
    blocked.sort((a, b) => a.pair - b.pair || a.start - b.start);
    let size = 0;
    for (const part of blocked) {
      const prior = blocked[size - 1];
      if (prior && prior.pair === part.pair && prior.end === part.start) {
        const worst = deeperBreach(prior.worst, part.worst)!;
        blocked[size - 1] = {
          start: prior.start, end: part.end, pair: part.pair,
          worst, gapUpperBound: worst.gapUpperBound,
        };
      } else blocked[size++] = part;
    }
    blocked.length = size;
  }
  blocked.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);
  // Refinement may leave several adjacent leaves of the same cause.
  // Point evidence is carried independently of their union.
  undecided.sort((a, b) => a.pair - b.pair || a.start - b.start || a.end - b.end);
  let kept = 0;
  for (const part of undecided) {
    const prior = undecided[kept - 1];
    if (prior && prior.pair === part.pair && prior.reason === part.reason &&
        prior.end === part.start)
      undecided[kept - 1] = { ...prior, end: part.end };
    else undecided[kept++] = part;
  }
  undecided.length = kept;
  undecided.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);

  points.sort((a, b) => a.start - b.start || a.pair - b.pair);
  let count = 0;
  for (const point of points) {
    const prior = points[count - 1];
    if (prior && prior.start === point.start && prior.pair === point.pair) {
      if (deeperBreach(prior.worst, point.worst) === point.worst) points[count - 1] = point;
      continue;
    }
    points[count++] = point;
  }
  points.length = count;
  return {
    minimumLowerBound,
    ...(count && { points }),
    blocked,
    undecided,
  };
}
