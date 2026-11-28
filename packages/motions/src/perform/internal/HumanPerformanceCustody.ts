import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/*
 * Select a prop's displayed grip, second hand, rest and flight cutoff at a film
 * second once from its sorted grip spans (`HumanPerformanceHold`): the latest
 * grip still holding carries it, a performer's other hand on a prop that
 * performer already holds steadies it, and with none holding, the one released
 * last left it.
 * Parameter grips: The prop's grip spans, sorted.
 * Parameter seconds: Film seconds.
 * Parameter takeSocket: Whether a socket grip closing exactly at the second takes
 * the prop, as a supplied pose used for aiming may.
 * Returns: The carriers and the last closure before the second.
 */
export function HumanPerformanceCustody(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  seconds: number,
  takeSocket: boolean,
): HumanPerformanceCustody.ICustody {
  const cells: ICells | undefined = indexes.get(grips);
  return cells === undefined
    ? select(grips, seconds, takeSocket)
    : { ...cell(cells, grips, seconds, takeSocket) };
}

/*
 * Companion types of HumanPerformanceCustody.
 */
export namespace HumanPerformanceCustody {
  /*
   * Index a prop's prepared spans, whose times, bones, mounts and sides no
   * longer change. A selection depends on the second only through which span
   * starts and ends it lies on or between, so it is constant on each such
   * cell: every later read of the spans reuses the selection the first read of
   * its cell made, with the socket rule kept apart where a span starts.
   * Parameter grips: The prepared spans, sorted.
   */
  export function prepare(
    grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  ): void {
    const bounds: number[] = [
      ...new Set(grips.flatMap((g): number[] => [g.from, g.to])),
    ].sort((a: number, b: number): number => a - b);
    indexes.set(grips, {
      bounds,
      at: [[], []],
      between: [],
    });
  }

  /*
   * The carriers picked by the frame's usual grip and flight precedence.
   */
  export interface ICustody {
    /*
     * The latest carrier that still holds the prop.
     */
    active: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
    /*
     * The other hand when it steadies the active carrier's grip.
     */
    steady: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
    /*
     * The last carrier to let go, whose final frame supplies unlaunched rest.
     */
    released: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
    /*
     * Film second of the last closure before the query, which overrides older
     * flights.
     */
    since: number;
  }
}

/*
 * The cells of one prop's prepared spans: the sorted distinct span times, the
 * selections at each time without and with the socket rule, and the
 * selections between consecutive times (index k lies after k times).
 */
interface ICells {
  bounds: readonly number[];
  at: [
    (HumanPerformanceCustody.ICustody | undefined)[],
    (HumanPerformanceCustody.ICustody | undefined)[],
  ];
  between: (HumanPerformanceCustody.ICustody | undefined)[];
}

const indexes: WeakMap<
  readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  ICells
> = new WeakMap();

/* The selection of the cell holding a second, made at its first read. */
function cell(
  cells: ICells,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  seconds: number,
  takeSocket: boolean,
): HumanPerformanceCustody.ICustody {
  // The count of span times before the second.
  let low: number = 0;
  let high: number = cells.bounds.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (cells.bounds[middle]! < seconds) low = middle + 1;
    else high = middle;
  }
  // Only a span starting exactly at the second reads the socket rule.
  const list: (HumanPerformanceCustody.ICustody | undefined)[] =
    cells.bounds[low] === seconds
      ? cells.at[takeSocket ? 1 : 0]
      : cells.between;
  return (list[low] ??= select(grips, seconds, takeSocket));
}

/* The linear selection over a prop's sorted grip spans. */
function select(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  seconds: number,
  takeSocket: boolean,
): HumanPerformanceCustody.ICustody {
  // The latest grip still holding carries it; with none holding, the one released last left it.
  let active: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  let steady: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  let released: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  let since: number = -Infinity;
  for (const g of grips) {
    // At closure the world frame comes from the previous carrier. A supplied
    // pose used for aiming can take the authored socket chain at that instant.
    const from: number = g.from;
    if (
      from > seconds ||
      (from === seconds &&
        g.bone === undefined &&
        (g.mount === undefined || !takeSocket))
    )
      continue;
    if (from < seconds) since = Math.max(since, from);
    if (seconds <= g.to) {
      // A performer's other hand on a prop that performer already holds
      // steadies it and does not take it over: a camera's far end held
      // with the right hand on the grip.
      const steadies: boolean =
        active !== undefined &&
        active.bone === undefined &&
        active.mount === undefined &&
        g.bone === undefined &&
        g.mount === undefined &&
        active.subject === g.subject &&
        active.side !== g.side;
      if (!steadies) {
        active = g;
        steady = undefined;
      } else steady = g;
    } else if (released === undefined || g.to >= released.to) released = g;
  }
  return { active, steady, released, since };
}
