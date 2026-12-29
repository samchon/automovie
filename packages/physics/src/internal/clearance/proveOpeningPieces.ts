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
    readonly pairs: readonly IIndexedPair[];
  }

  let parts: readonly IWorkPart[] = [
    {
      interval: { start: domain.from, end: domain.to },
      pairs: pairs.map(({ a, b }, index): IIndexedPair => ({ index, a, b })),
    },
  ];

  for (let turn: number = 0; turn < slacks.length; ++turn) {
    const slack: number = slacks[turn]!;
    const isLastTurn: boolean = turn === slacks.length - 1;
    const nextParts: Map<string, { readonly interval: IAutoMovieMotionInterval; readonly pairs: IIndexedPair[] }> = new Map();
    const enqueue = (pair: IIndexedPair, interval: IAutoMovieMotionInterval): void => {
      if (!(interval.end > interval.start)) return;
      const key: string = `${interval.start}\0${interval.end}`;
      const existing = nextParts.get(key);
      if (existing === undefined) nextParts.set(key, { interval, pairs: [pair] });
      else existing.pairs.push(pair);
    };

    for (const { interval, pairs: active } of parts) {
      if (active.length === 0) continue;
      const { start, end } = interval;
      const budget: number = most !== undefined
        ? most(interval)
        : 4 * Math.ceil((end - start) / resolution) + 1024;
      let placed: number = 0;
      const answers = ask({
        // Add 2*slack so any clear span strictly keeps `gap` even after proof slack.
        pairs: active.map(({ a, b }) => ({ type: "apart", a, b, gap: gap + 2 * slack })),
        domain: [{ from: start, to: end }],
        place: (at, out) => {
          ++placed;
          place(at, out);
        },
        vary,
        ...(bend !== undefined && { bend }),
        slack,
        resolution: Float64Array.of(resolution),
        until: "each",
        most: budget,
        ...(shapes !== undefined && { shapes }),
      }).value;
      const isSpent: boolean = placed >= budget;

      for (let i: number = 0; i < active.length; ++i) {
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
            enqueue(pair, interval);
          }
          continue;
        }
        // Outside reported spans, the proof established clearance at least gap + slack.
        minimumLowerBound = Math.min(minimumLowerBound, gap + slack);
        for (const { from: begin, to: finish, worst } of spans) {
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
            enqueue(pair, { start: spanStart, end: spanEnd });
          }
        }
      }
    }
    parts = [...nextParts.values()];
  }

  blocked.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);
  undecided.sort((a, b) => a.start - b.start || a.end - b.end || a.pair - b.pair);

  return {
    minimumLowerBound,
    blocked,
    undecided,
  };
}
