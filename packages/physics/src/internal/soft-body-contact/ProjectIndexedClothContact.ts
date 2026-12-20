import type { IAutoMovieProjectSoftClothSelfContact as Cloth } from "@automovie/interface";

import type { IndexedClothMoment } from "./IndexedClothMoment";

/** Project one pass of indexed cloth contacts in place. */
export type ProjectIndexedClothContact = (
  moment: IndexedClothMoment,
) => Cloth.IResult;
