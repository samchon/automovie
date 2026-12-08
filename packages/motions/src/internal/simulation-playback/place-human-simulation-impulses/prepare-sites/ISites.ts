import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IImpulseSite } from "../IImpulseSite";

export interface ISites {
  sites: readonly IImpulseSite[];
  demands: readonly ReadonlyMap<number, ReadonlySet<AutoMovieHumanoidBone>>[];
}
