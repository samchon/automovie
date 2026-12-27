import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryScalarIntervalsSelection,
  IAutoMovieRecoveryScalarWindow,
} from "@automovie/interface";

import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import { settleRecoveryScalarIntervals } from "./settleRecoveryScalarIntervals";

/**
 * Selects complete saved slabs by positive overlap with a physical window.
 * Levels, an order or a window that do not have their meaning as given are read
 * with the one that they can have, and told.
 */
export function selectRecoveryScalarIntervals(
  givenLevelsMm: readonly number[],
  givenOrder: readonly number[],
  givenWindowMm?: Readonly<IAutoMovieRecoveryScalarWindow> | undefined,
): IAutoMovieRecoveryScalarIntervalsSelection.IResult {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const { levelsMm, order = [], windowMm }: ReturnType<typeof settleRecoveryScalarIntervals> =
    settleRecoveryScalarIntervals(
      { levelsMm: givenLevelsMm, order: givenOrder, windowMm: givenWindowMm },
      {
        levelsMm: "$input.levelsMm",
        order: "$input.order",
        windowMm: "$input.windowMm",
      },
      found,
    );
  if (levelsMm.length < 2)
    throw new Error("Two different scalar levels are required");
  const intervals: number[] = order.filter(
    (id: number): boolean =>
      !windowMm ||
      (levelsMm[id]! < windowMm.upperMm &&
        levelsMm[id + 1]! > windowMm.lowerMm),
  );
  let lower: number = Infinity,
    upper: number = -Infinity;
  for (const id of intervals) {
    lower = Math.min(lower, levelsMm[id]!);
    upper = Math.max(upper, levelsMm[id + 1]!);
  }
  return noteRecoverySettings(
    {
      intervals,
      windowMm: windowMm ? [windowMm.lowerMm, windowMm.upperMm] : null,
      wholeSlabBoundsMm: intervals.length ? [lower, upper] : null,
      excludedIntervals: order.length - intervals.length,
    },
    found,
  );
}
