import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseState } from "./ILooseState";
import { blendPoints } from "./blendPoints";

interface ITarget {
  readonly drive: (before: ILooseState, places: Float64Array, begin: number, end: number) => void;
  readonly check: (places: Float64Array, end: number) => void;
}

/** Bind the active targets to the current mesh, including points introduced by cuts. */
export function prepareSheetSupports(
  one: ILooseCase,
  middle: number,
  led: readonly boolean[],
): readonly ITarget[] | undefined {
  const supports = one.props.supports;
  return supports?.flatMap((support) => {
    if (middle < support.during.start || middle >= support.during.end) return [];
    const matter: ILooseMatter | undefined = one.matters.find(({ part }) =>
      part.body === support.body && part.loose === support.part);
    return matter ? [bind(one, matter, led, support, supports.length > 1)] : [];
  });
}

/**
 * Prescribe the free prediction, leaving the same particles to answer the sheet,
 * holds and contacts. The existing step derives speeds from accepted positions.
 * During closure a cubic takes the remaining position and velocity differences
 * to zero. Recompute from the incoming state so continuation needs no extra history.
 */
function bind(
  { report, distance }: ILooseCase,
  { first, count, declared, mesh }: ILooseMatter,
  led: readonly boolean[],
  { statement, body, part, during, closes = 0, read }: AutoMoviePhysicsLooseSimulation.ISupport,
  shared: boolean,
): ITarget {
  const closed: number = during.start + closes;
  const offset: number = 3 * first;
  const left: readonly number[] = statement < 0 ? [] : [statement];
  let saved: Float64Array | undefined;
  let target: Float64Array | null = null;
  let at: number | undefined;
  let settled: boolean = false;
  function sample(second: number, side: "before" | "after"): Float64Array | null {
    const row: Float64Array | null = read(second, side);
    if (!row || row.length !== declared.rest.length) {
      if (report.once(`support:${statement}:${body}:${part}`))
        report.tell("missing", [statement, body, part, second], `${declared.rest.length} fitted coordinates`,
          `The support of sheet ${part} on body ${body} has no matching fit at second ${second}. The sheet moves without it.`,
          "Supply world positions in the sheet's particle order.", left, "error");
      return null;
    }
    return count * 3 === row.length ? row : blendPoints(mesh, row);
  }
  function check(places: Float64Array, second: number): void {
    if (target === null || !settled) return;
    let worst: number = 0;
    for (let k: number = 0; k < target.length; k += 3) {
      const x: number = places[offset + k]! - target[k]!;
      const y: number = places[offset + k + 1]! - target[k + 1]!;
      const z: number = places[offset + k + 2]! - target[k + 2]!;
      worst = Math.max(worst, Math.sqrt(x * x + y * y + z * z));
    }
    if (worst > distance && report.once(`fitted:${statement}:${body}:${part}`))
      report.tell("conflict", [statement, body, part, second, worst], `a fit within ${distance} metres`,
        `Sheet ${part} on body ${body} misses its support by ${worst} metres at second ${second}. The constrained state is kept.`,
        "Match the incoming state and holds to the fit or give the support time to close.", left);
  }
  return {
    check,
    drive: (before, places, begin, end) => {
      const closing: boolean = end < closed;
      if (begin === during.start && closes === 0) {
        target = sample(begin, "after");
        settled = true;
        check(before.places, begin);
      }
      // A reader can reuse its buffer. Keep the previous target only while closing.
      const start: Float64Array | null = closing
        ? at === begin ? target : sample(begin, "after")?.slice() ?? null
        : null;
      target = sample(end, "before");
      at = end;
      settled = !closing;
      if (target === null) return;
      if (closing) {
        target = target.slice();
        if (start === null) return;
      } else if (shared) {
        // A second support can reuse the same reader before the check.
        saved ??= new Float64Array(target.length);
        saved.set(target);
        target = saved;
      }
      const u: number = closing ? (end - begin) / (closed - begin) : 1;
      const tail: number = (1 - u) * (1 - u);
      for (let k: number = 0; k < target.length; ++k) {
        if (led[first + Math.floor(k / 3)]) continue;
        const i: number = offset + k;
        const to: number = target[k]!;
        places[i] = start === null ? to : to + tail * (
          (1 + 2 * u) * (before.places[i]! - start[k]!) +
          (end - begin) * before.speeds[i]! - (to - start[k]!)
        );
      }
    },
  };
}
