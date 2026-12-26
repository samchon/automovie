import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import type { IGarmentTouch } from "./IGarmentTouch";
import { boxGarmentSheet } from "./boxGarmentSheet";
import { prepareGarmentFollow } from "./prepareGarmentFollow";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentSheet } from "./prepareGarmentSheet";
import { prepareGarmentTouch } from "./prepareGarmentTouch";

/**
 * Prepare a skin that carries cloth into its poses: every cloth first keeps its
 * place on the skin, and then gives until its edges have their length again and
 * it lies clear of the skin and of the cloths beneath it.
 */
export const prepareGarmentCarrying: IAutoMovieGarmentSolver["prepareCarrying"] = (skin) => {
  const sheet = prepareGarmentSheet(skin.indices, skin.positions.length / 3);
  const root = boxGarmentSheet(sheet, skin.positions);
  const followed: ReturnType<typeof prepareGarmentFollow> = prepareGarmentFollow(skin, sheet, root);
  if (!followed.success) return followed;
  const follow = followed.value;
  const bearer: IGarmentTouch = prepareGarmentTouch(sheet, skin.positions, skin.thickness, root);
  let posed: ArrayLike<number> = skin.positions;
  return { success: true, value: { pose, bind } };

  function pose(positions: ArrayLike<number>): void {
    posed = positions;
    bearer.pose(positions);
  }

  function bind(
    cloth: IAutoMovieGarmentSolver.ICarried,
  ): ReturnType<IAutoMovieGarmentSolver.ICarrier["bind"]> {
    const chart: Float64Array = Float64Array.from(cloth.positions);
    const bound: ReturnType<typeof follow> = follow(chart);
    if (!bound.success) return bound;
    const carry = bound.value;
    const beneath: readonly IGarmentTouch[] = cloth.under.map(touchOf);
    const settle: ReturnType<typeof prepareGarmentSettle> = prepareGarmentSettle({
      chart,
      indices: cloth.indices,
      flat: cloth.flat,
      thickness: cloth.thickness,
      stretch: cloth.stretch,
      held: cloth.held,
      ties: cloth.ties,
      under: [
        { touch: bearer, gap: cloth.clearance, solid: true },
        ...beneath.map((touch, i) => ({ touch, gap: cloth.under[i]!.clearance, solid: false })),
      ],
    });
    return {
      success: true,
      value: (under, unturned, pierced) => {
        for (const [i, touch] of beneath.entries()) touch.pose(under[i]!);
        const places: Float64Array = new Float64Array(chart.length);
        carry(posed, places, unturned);
        settle(places, pierced);
        return places;
      },
    };
  }
};

function touchOf({ positions, indices, thickness }: IAutoMovieGarmentSolver.ISurface): IGarmentTouch {
  return prepareGarmentTouch(prepareGarmentSheet(indices, positions.length / 3), positions, thickness);
}
