import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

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
    !Number.isFinite(domain.from) ||
    !Number.isFinite(domain.to) ||
    !(domain.to > domain.from) ||
    !Number.isFinite(gap) ||
    !(gap >= 0) ||
    !Number.isFinite(resolution) ||
    !(resolution > 0) ||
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
  const nextPartsByStart: Map<number, Map<number, IWorkPart>> = new Map();

  for (let turn: number = 0; turn < slacks.length; ++turn) {
    const slack: number = slacks[turn]!;
    const isLastTurn: boolean = turn === slacks.length - 1;
    const nextList: IWorkPart[] = [];
    if (!isLastTurn) nextPartsByStart.clear();
    const enqueue = (pair: IIndexedPair, start: number, end: number): void => {
      if (!(end > start)) return;
      let byEnd = nextPartsByStart.get(start);
      if (byEnd === undefined) {
        byEnd = new Map();
        nextPartsByStart.set(start, byEnd);
      }
      const existing = byEnd.get(end);
      if (existing === undefined) {
        const part: IWorkPart = { interval: { start, end }, pairs: [pair] };
        byEnd.set(end, part);
        nextList.push(part);
      } else {
        existing.pairs.push(pair);
      }
    };

    const paddedGap: number = gap + 2 * slack;
    for (let partIdx: number = 0; partIdx < parts.length; ++partIdx) {
      const { interval, pairs: active } = parts[partIdx]!;
      const activeCount: number = active.length;
      if (activeCount === 0) continue;
      const { start, end } = interval;
      const budget: number = most !== undefined
        ? most(interval)
        : 4 * Math.ceil((end - start) / resolution) + 1024;
      const askPairs: AutoMoviePhysicsClearanceProof.IPair[] = new Array(activeCount);
      for (let i: number = 0; i < activeCount; ++i) {
        const item: IIndexedPair = active[i]!;
        askPairs[i] = { type: "apart", a: item.a, b: item.b, gap: paddedGap };
      }
      placedCount = 0;
      const answers = ask({
        // Add 2*slack so any clear span strictly keeps `gap` even after proof slack.
        pairs: askPairs,
        domain: [{ from: start, to: end }],
        place: countedPlace,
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
        // Outside reported spans, the proof established clearance at least gap + slack.
        minimumLowerBound = Math.min(minimumLowerBound, gap + slack);
        for (let s: number = 0; s < spans.length; ++s) {
          const { from: begin, to: finish, worst } = spans[s]!;
          const spanStart: number = begin[0]!;
          const spanEnd: number = finish[0]!;
          if (worst !== null && worst.distance < gap) {
            blocked.push({
              start: spanStart,
              end: spanEnd,
              pair: pair.index,
              worst,
              gapUpperBound: worst.distance,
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
      }
    }
    parts = nextList;
  }

  blocked.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);
  undecided.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);

  return {
    minimumLowerBound,
    blocked,
    undecided,
  };
}
