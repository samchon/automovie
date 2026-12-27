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
export const prepareGarmentCarrying: IAutoMovieGarmentSolver["prepareCarrying"] = (
  skin,
) => {
  const sheet = prepareGarmentSheet(skin.indices, skin.positions.length / 3);
  const root = boxGarmentSheet(sheet, skin.positions);
  const followed: ReturnType<typeof prepareGarmentFollow> = prepareGarmentFollow(
    skin,
    sheet,
    root,
  );
  if (!followed.success) return followed;
  const follow = followed.value;
  const bearer: IGarmentTouch = prepareGarmentTouch(
    sheet,
    skin.positions,
    skin.thickness,
    root,
  );
  // Every outer layer can rest on the same frozen layer. Its neutral boxes
  // depend on the vertices and their incidence, never on the requested gap.
  const supports = new Map<ArrayLike<number>, Map<ArrayLike<number>, {
    sheet: ReturnType<typeof prepareGarmentSheet>;
    root: ReturnType<typeof boxGarmentSheet>;
  }>>();
  let posed: ArrayLike<number> = skin.positions;
  return { success: true, value: { pose, bind } };

  function pose(positions: ArrayLike<number>): void {
    posed = positions;
    bearer.pose(positions);
  }

  function touchOf(
    { positions, indices, thickness }: IAutoMovieGarmentSolver.IObstacle,
  ): IGarmentTouch {
    let surfaces = supports.get(positions);
    if (!surfaces) supports.set(positions, surfaces = new Map());
    let support = surfaces.get(indices);
    if (!support) {
      const sheet = prepareGarmentSheet(indices, positions.length / 3);
      support = { sheet, root: boxGarmentSheet(sheet, positions) };
      surfaces.set(indices, support);
    }
    // A contact reader owns its offsets, refitted boxes and current normals.
    return prepareGarmentTouch(
      support.sheet,
      positions,
      thickness,
      support.root,
    );
  }

  function bind(
    cloth: IAutoMovieGarmentSolver.ICarried,
  ): ReturnType<IAutoMovieGarmentSolver.ICarrier["bind"]> {
    const chart: Float64Array = Float64Array.from(cloth.positions);
    // Binding reads the neutral surface even when a previous layer has already moved.
    // A variable skin offset changes the closest contact but not the underlying skin.
    const anchors = skin.thickness?.faces
      ? undefined
      : new Uint32Array(chart.length / 3);
    if (posed !== skin.positions) bearer.pose(skin.positions);
    const { settle, addLayer } = prepareGarmentSettle({
      chart,
      anchors,
      indices: cloth.indices,
      flat: cloth.flat,
      thickness: cloth.thickness,
      stretch: cloth.stretch,
      held: cloth.held,
      ties: cloth.ties,
      under: [{ touch: bearer, gap: cloth.clearance, solid: true }],
    });
    if (posed !== skin.positions) bearer.pose(posed);
    const bound: ReturnType<typeof follow> = follow(chart, anchors);
    if (!bound.success) return bound;
    // A failed binding may be retried with fresh copies of the same lower
    // layers. Only a cloth the skin can carry needs their neutral surfaces.
    const beneath: readonly IGarmentTouch[] = cloth.under.map(touchOf);
    for (const [i, touch] of beneath.entries())
      addLayer(touch, cloth.under[i]!.clearance);
    const carry = bound.value;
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
