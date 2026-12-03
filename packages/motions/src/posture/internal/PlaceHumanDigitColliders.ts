import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type {
  IHumanDigitColliderPlacement,
} from "./IHumanDigitColliderPlacement";

export type PlaceHumanDigitColliders = (
  bones: IAutoMovieResolvedBones,
) => IHumanDigitColliderPlacement[];
