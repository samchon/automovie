import type { IAutoMovieHumanInput } from "@automovie/interface";

import { M_AVERAGE } from "../../../internal/people/M_AVERAGE";

/** Supply the measured record without inferring survey age or joint centres. */
export function sdkBody(id: string): IAutoMovieHumanInput {
  return {
    type: "human",
    id,
    location: { file: "internal/people/M_AVERAGE.ts", line: 9, column: 1 },
    parameters: M_AVERAGE.params,
    massKg: M_AVERAGE.mass,
  };
}
