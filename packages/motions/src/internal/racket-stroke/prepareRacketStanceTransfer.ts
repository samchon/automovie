import type { RacketStanceWindow } from "./RacketStanceWindow";

import type { IRacketStanceTransfer } from "./IRacketStanceTransfer";
import { prepareRacketStanceEase } from "./prepareRacketStanceEase";

/** Move support between two staggered foot swings over an action-local interval. */
export function prepareRacketStanceTransfer(
  start: number,
  end: number,
  first: number,
  second: number,
): IRacketStanceTransfer {
  const span: number = end - start;
  const ratios: readonly [
    RacketStanceWindow,
    RacketStanceWindow,
  ] = SWING_RATIOS;
  const swings: readonly [
    RacketStanceWindow,
    RacketStanceWindow,
  ] = [
    {
      start: start + ratios[0].start * span,
      end: start + ratios[0].end * span,
    },
    {
      start: start + ratios[1].start * span,
      end: start + ratios[1].end * span,
    },
  ];
  const towardFirst: (t: number) => number = prepareRacketStanceEase({
    start,
    end: swings[0].start,
  });
  const towardSecond: (t: number) => number = prepareRacketStanceEase({
    start: swings[0].end,
    end: swings[1].start,
  });
  const settle: (t: number) => number = prepareRacketStanceEase({
    start: swings[1].end,
    end,
  });
  return {
    swings,
    offset: (t: number): number => {
      const toward: number = towardFirst(t);
      const onward: number = towardSecond(t);
      const settled: number = settle(t);
      return (
        SUPPORT_SHARE *
        (first * (toward - onward) + second * (onward - settled))
      );
    },
  };
}

/**
 * Ratios of a stance entry or recovery at which each foot leaves and lands.
 */
const SWING_RATIOS: readonly [RacketStanceWindow, RacketStanceWindow] = [
  { start: 0.17, end: 0.43 },
  { start: 0.57, end: 0.83 },
];

/**
 * The portion of the horizontal distance to the bearing ankle the authored
 * pelvis shift covers.
 */
const SUPPORT_SHARE: number = 0.65;
