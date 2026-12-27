/**
 * Correct an aim by what the shot at it missed, again and again.
 *
 * The first correction is the miss itself, as if nothing but the aim decided where the shot ends. From then on the last
 * two shots tell how much of a correction arrives, and what the forces took of the last one is asked for at once.
 *
 * @param scales Weight of each number of the aim, one over what counts as met. It makes metres and radians comparable.
 * @returns The next aim, for an aim and what its shot missed.
 * @reference [scipy](https://github.com/scipy/scipy/blob/main/scipy/optimize/_nonlin.py): the step of `Anderson`
 *   mixing, with one earlier shot kept and no regularization
 */
export function prepareAiming(
  scales: readonly number[],
): (aim: ArrayLike<number>, miss: ArrayLike<number>) => Float64Array {
  let before: { readonly aim: ArrayLike<number>; readonly miss: ArrayLike<number> } | null = null;
  return (aim, miss) => {
    let [both, square]: [number, number] = [0, 0];
    if (before !== null)
      for (const [k, scale] of scales.entries()) {
        const change: number = scale * (miss[k]! - before.miss[k]!);
        both += change * scale * miss[k]!;
        square += change * change;
      }
    const share: number = square > 0 ? both / square : 0;
    const next: Float64Array = Float64Array.from(scales, (_, k) => {
      const plain: number = aim[k]! + miss[k]!;
      return share === 0
        ? plain
        : plain - share * (plain - before!.aim[k]! - before!.miss[k]!);
    });
    before = { aim, miss };
    return next;
  };
}
