import { racketStanceTransfer } from "./racketStanceTransfer";

/*
 * Prepare a racket stance's weight transfer between two feet over a window: the
 * first foot swings over 17% to 43% of it and the second over 57% to 83%, so
 * both feet stand between the swings, and the pelvis shifts `SUPPORT_SHARE` of
 * the way toward the first foot's offset before its swing, on toward the
 * second's between the swings, and settles after the second, each shift on a
 * minimum-jerk ratio (provisional ratios).
 * Parameter start: The window's start, seconds.
 * Parameter end: The window's end, seconds.
 * Parameter first: The first bearing foot's lateral offset from the pelvis, metres.
 * Parameter second: The second's, metres.
 * Returns: The two swing windows and the reader of the pelvis's lateral offset
 * at a second.
 */
export function prepareRacketStanceTransfer(
  start: number,
  end: number,
  first: number,
  second: number,
): racketStanceTransfer.ITransfer {
  const span: number = end - start;
  const ratios: readonly [
    racketStanceTransfer.Window,
    racketStanceTransfer.Window,
  ] = racketStanceTransfer.SWING_RATIOS;
  const swings: readonly [
    racketStanceTransfer.Window,
    racketStanceTransfer.Window,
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
  const towardFirst: (t: number) => number = racketStanceTransfer.prepareEase({
    start,
    end: swings[0].start,
  });
  const towardSecond: (t: number) => number = racketStanceTransfer.prepareEase({
    start: swings[0].end,
    end: swings[1].start,
  });
  const settle: (t: number) => number = racketStanceTransfer.prepareEase({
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
        racketStanceTransfer.SUPPORT_SHARE *
        (first * (toward - onward) + second * (onward - settled))
      );
    },
  };
}
