import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryScalarWindow,
} from "@automovie/interface";

import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";

/**
 * The levels, the order of work and the window with the one meaning that each
 * can have: levels in increasing order without repetitions, an order that names
 * every slab once, and a window from its lower to its upper bound. Whatever is
 * changed is told with the value given.
 *
 * @param paths Where the input of the operation holds each part.
 * @param found Takes the findings.
 */
export function settleRecoveryScalarIntervals(
  { levelsMm, order, windowMm }: IScalarIntervals,
  paths: Readonly<Record<keyof IScalarIntervals, string>>,
  found: IAutoMovieRecoveryError.IAdmission[],
): IScalarIntervals {
  const read: string = "Correct the input, or read the result with this finding.";
  let levels: readonly number[] = levelsMm;
  if (
    levelsMm.some(
      (level: number, i: number): boolean => i > 0 && level <= levelsMm[i - 1]!,
    )
  ) {
    levels =
      [...new Set(levelsMm)].sort((a: number, b: number): number => a - b);
    found.push(
      recoveryAdmissionFinding(
        paths.levelsMm,
        levelsMm,
        "Levels in increasing order, each of them once.",
        "The levels are out of order or repeated. They are read in increasing order, each of them once.",
        read,
      ),
    );
  }
  let settledOrder: readonly number[] | undefined = order;
  if (order !== undefined) {
    const slabs: number[] = Array.from(
      { length: Math.max(0, levels.length - 1) },
      (_: unknown, i: number): number => i,
    );
    const known: ReadonlySet<number> = new Set(slabs);
    const named: Set<number> = new Set(
      order.filter((id: number): boolean => known.has(id)),
    );
    if (named.size !== slabs.length || order.length !== slabs.length) {
      settledOrder = [...new Set([...named, ...slabs])];
      found.push(
        recoveryAdmissionFinding(
          paths.order,
          order,
          `Each of the slabs 0 to ${slabs.length - 1} once.`,
          "The order does not name every slab once. The slabs that it names come first and the others follow in source order.",
          read,
        ),
      );
    }
  }
  let settledWindow: Readonly<IAutoMovieRecoveryScalarWindow> | undefined = windowMm;
  if (windowMm !== undefined && !(windowMm.lowerMm < windowMm.upperMm)) {
    const exchanged: boolean = windowMm.upperMm < windowMm.lowerMm;
    settledWindow =
      exchanged ? { lowerMm: windowMm.upperMm, upperMm: windowMm.lowerMm } : undefined;
    found.push(
      recoveryAdmissionFinding(
        paths.windowMm,
        windowMm,
        "A lower bound below the upper bound.",
        exchanged
          ? "The bounds are exchanged. They are read in increasing order."
          : "The window has no width. It is read as absent.",
        read,
      ),
    );
  }
  return { levelsMm: levels, order: settledOrder, windowMm: settledWindow };
}

/** Levels that bound slabs, and what is asked of these slabs. */
interface IScalarIntervals {
  readonly levelsMm: readonly number[];
  readonly order?: readonly number[] | undefined;
  readonly windowMm?: Readonly<IAutoMovieRecoveryScalarWindow> | undefined;
}
