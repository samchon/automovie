import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";
import type { IndexedClothSweptQuery } from "../soft-body-contact/IndexedClothSweptQuery";
import { prepareIndexedClothSweptTree } from "../soft-body-contact/prepareIndexedClothSweptTree";

/**
 * The wearer and lower layers occupy the same boxes in the static and swept
 * passes. Bind their bounds once. Only the cloth query reads a new prediction.
 * The solver completes each synchronous pass before selecting the next.
 */
export function prepareFrozenGarmentTree(
  features: readonly IndexedClothFeature[],
  gap: number,
  position: Float64Array,
  end: Float64Array,
): (mode: "still" | "swept") => IndexedClothSweptQuery {
  const moment = { position, predicted: position, inverseMass: new Float64Array(0) };
  const query = prepareIndexedClothSweptTree(features, gap, true)()(moment);
  return (mode) => {
    moment.predicted = mode === "still" ? position : end;
    return query;
  };
}
