import type { IAutoMovieStagingScalar } from "@automovie/interface";

import { sharedMoment } from "./sharedMoment";
import { sharedNumber } from "./sharedNumber";

/** Bind one number or the inputs of one keyed curve across its consumers. */
export function sharedScalar(
  id: string,
  scalar: IAutoMovieStagingScalar,
): IAutoMovieStagingScalar {
  return typeof scalar === "number" || "type" in scalar
    ? sharedNumber(id, scalar)
    : {
        keys: scalar.keys.map((key, index: number) => ({
          at: sharedMoment(`${id}.at${index}`, key.at),
          value: sharedNumber(`${id}.value${index}`, key.value),
          ...(key.rate === undefined ? {} : { rate: sharedNumber(`${id}.rate${index}`, key.rate) }),
        })),
      };
}
