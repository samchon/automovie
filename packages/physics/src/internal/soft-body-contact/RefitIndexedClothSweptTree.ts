import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";

/** Refit a pass's swept bounds and open its query. */
export type RefitIndexedClothSweptTree = (
  moment: IndexedClothMoment,
) => IndexedClothSweptQuery;
