import type { IWayCondition } from "./IWayCondition";
import type { IWayCurve } from "./IWayCurve";
import type { IWayLoad } from "./IWayLoad";

/** Write the sum of the bent beams of all conditions that hold as one curve. */
export function loadBeam(
  conditions: readonly IWayCondition[],
  held: readonly number[],
  forces: readonly number[],
  ease: Float64Array,
  measure: number,
): IWayCurve {
  const square: Float64Array = new Float64Array(ease.length);
  const cube: Float64Array = new Float64Array(ease.length);
  const loads: IWayLoad[] = held.map((index, k) => {
    const { share, slope }: IWayCondition = conditions[index]!;
    const jump: Float64Array = slope.map(
      (value, freedom) => forces[k]! * value * ease[freedom]!,
    );
    const rest: number = (1 - share) ** 2;
    for (const [freedom, value] of jump.entries()) {
      square[freedom]! += (value * share * rest) / 2;
      cube[freedom]! -= (value * rest * (1 + 2 * share)) / 6;
    }
    return { share, jump };
  });
  return {
    loads: loads.sort((a, b) => a.share - b.share),
    square,
    cube,
    measure,
  };
}
