/**
 * Correct an aim by what the shot at it missed, again and again.
 *
 * The first correction is the miss itself, as if nothing but the aim decided where the shot ends. From then on the last
 * two shots tell how much of a correction arrives, and what the forces took of the last one is asked for at once.
 *
 * @param scales Weight of each number of the aim, one over what counts as met. It makes metres and radians comparable.
 * @returns The next aim from the measured miss. The optional contact sequence distinguishes rebound branches.
 * @reference [scipy](https://github.com/scipy/scipy/blob/main/scipy/optimize/_nonlin.py): the step of `Anderson`
 *   mixing, with one earlier shot kept and no regularization
 */
export function prepareAiming(
  scales: readonly number[],
): IAiming {
  interface IPrevious {
    readonly aim: ArrayLike<number>;
    readonly miss: ArrayLike<number>;
    readonly contacts: readonly number[];
    readonly error: number;
    readonly mixed: boolean;
  }
  let before: IPrevious | null = null;
  const seen: number[][] = [];
  // A repeated launch alone can still improve after a different secant
  // or a rejected extrapolation. Include every value used by the mixer.
  function visit(...state: number[]): number {
    if (before) {
      state.push(before.error, Number(before.mixed));
      for (let k = 0; k < scales.length; ++k)
        state.push(before.aim[k]!, before.miss[k]!);
      for (const solid of before.contacts) state.push(solid);
    }
    const prior = seen.findIndex((entry) => entry.length === state.length &&
      entry.every((value, k) => Object.is(value, state[k])));
    if (prior < 0) seen.push(state);
    return prior;
  }
  const correct: IAiming = Object.assign(adjust, { visit });
  return correct;

  function adjust(
    aim: ArrayLike<number>,
    miss: ArrayLike<number>,
    touches: readonly { readonly solid: number }[] = [],
  ): Float64Array {
    const contacts = touches.map(({ solid }) => solid);
    let error = 0;
    for (const [k, scale] of scales.entries()) error += (scale * miss[k]!) * (scale * miss[k]!);
    // A trial has already been flown. A failed extrapolation costs no
    // extra evaluation here and its residual never enters the secant.
    if (before?.mixed && !(error < before.error)) {
      const saved = before;
      before = null;
      return Float64Array.from(scales, (_, k) => saved.aim[k]! + saved.miss[k]!);
    }
    if (before && (before.contacts.length !== contacts.length ||
        contacts.some((solid, k) => solid !== before!.contacts[k]))) before = null;
    let [both, square]: [number, number] = [0, 0];
    if (before !== null)
      for (const [k, scale] of scales.entries()) {
        const change: number = scale * (miss[k]! - before.miss[k]!);
        both += change * scale * miss[k]!;
        square += change * change;
      }
    // A difference inside the rounding error of the two readings
    // cannot determine the fraction of the previous correction.
    const floor = Number.EPSILON * Number.EPSILON * Math.max(error, before?.error ?? 0);
    const share: number = square > floor && Math.abs(both) < Infinity ? both / square : 0;
    const next: Float64Array = Float64Array.from(scales, (_, k) => {
      const plain: number = aim[k]! + miss[k]!;
      return share === 0
        ? plain
        : plain - share * (plain - before!.aim[k]! - before!.miss[k]!);
    });
    before = { aim, miss, contacts, error, mixed: share !== 0 };
    return next;
  }
}

interface IAiming {
  (aim: ArrayLike<number>, miss: ArrayLike<number>, touches?: readonly { readonly solid: number }[]): Float64Array;
  /** First round with this complete input and correction history, or -1 for a new state. */
  readonly visit: (...state: number[]) => number;
}
