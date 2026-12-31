import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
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
  const blocked: AutoMoviePhysicsClearanceProof.IOpeningBlockedPiece[] = [];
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
        if (type === "untested") {
          if (spans.length === 0) {
            undecided.push({ start, end, pair: pair.index, reason: "unsupported" });
            continue;
          }
          for (let s: number = 0; s < spans.length; ++s) {
            const { from: begin, to: finish, worst, least } = spans[s]!;
            const spanStart: number = begin[0]!;
            const spanEnd: number = finish[0]!;
            if (least === -Infinity) {
              let through = spanEnd;
              let previous = -Infinity;
              for (;;) {
                const leaf = spans[s]!;
                for (const sample of [leaf.missed.from, leaf.worst, leaf.missed.to]) {
                  if (sample === null || !belowGap(sample)) continue;
                  const at = sample.at[0]!;
                  if (at === previous) continue;
                  blocked.push({
                    start: at, end: at, pair: pair.index, worst: sample, gapUpperBound: sample.gapUpperBound,
                  });
                  previous = at;
                }
                const next = spans[s + 1];
                if (next?.least !== -Infinity || next.from[0] !== through) break;
                through = next.to[0]!;
                ++s;
              }
              undecided.push({ start: spanStart, end: through, pair: pair.index, reason: "unsupported" });
              continue;
            }
            if (worst !== null && belowGap(worst))
              blocked.push({
                start: spanStart, end: spanEnd, pair: pair.index, worst, gapUpperBound: worst.gapUpperBound,
              });
            else
              undecided.push({ start: spanStart, end: spanEnd, pair: pair.index, reason: "unsupported" });
          }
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
          const { from: begin, to: finish, worst, least } = spans[s]!;
          const spanStart: number = begin[0]!;
          const spanEnd: number = finish[0]!;
          if (spanStart > cursor)
            minimumLowerBound = Math.min(minimumLowerBound, outside);
          cursor = spanEnd;
          // A witness alone answers the aggregate question. It cannot
          // exclude any positive duration of a span left without a bound.
          if (least === -Infinity) {
            let through = spanEnd;
            let previous = -Infinity;
            // Keep the observed poses before combining adjacent unknown
            // brackets. Two neighboring leaves share one endpoint.
            for (;;) {
              const leaf = spans[s]!;
              for (const sample of [leaf.missed.from, leaf.worst, leaf.missed.to]) {
                if (sample === null || !belowGap(sample)) continue;
                const at = sample.at[0]!;
                if (at === previous) continue;
                blocked.push({
                  start: at, end: at, pair: pair.index, worst: sample, gapUpperBound: sample.gapUpperBound,
                });
                previous = at;
              }
              const next = spans[s + 1];
              if (next?.least !== -Infinity || next.from[0] !== through) break;
              through = next.to[0]!;
              ++s;
            }
            cursor = through;
            undecided.push({
              start: spanStart,
              end: through,
              pair: pair.index,
              reason: isSpent ? "budget" : "unresolved",
            });
            continue;
          }
          if (worst !== null && belowGap(worst)) {
            blocked.push({
              start: spanStart,
              end: spanEnd,
              pair: pair.index,
              worst,
              gapUpperBound: worst.gapUpperBound,
            });
          } else if (isLastTurn) {
            undecided.push({
              start: spanStart,
              end: spanEnd,
              pair: pair.index,
              reason: fallbackReason,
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
    return worst.at[0]! < domain.to && (worst.gapUpperBound < gap ||
      (worst.gapUpperBound === gap && worst.gapUpperBoundExclusive === true));
  }

  blocked.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);
  undecided.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);

  return {
    minimumLowerBound,
    blocked,
    undecided,
  };
}
