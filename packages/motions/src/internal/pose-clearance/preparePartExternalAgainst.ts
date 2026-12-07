import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IAgainst } from "./IAgainst";
import type { IMeasuredPart } from "./IMeasuredPart";
import { prepareAgainst } from "./prepareAgainst";
import { preparePartExternalDistance as prepareExternalDistance } from "./preparePartExternalDistance";

export function preparePartExternalAgainst(
  part: IMeasuredPart,
  against: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[],
): readonly IAgainst[] {
  return part.profile.map(({ shapes }) =>
    prepareAgainst(shapes, against, prepareExternalDistance),
  );
}
