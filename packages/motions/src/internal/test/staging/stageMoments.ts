import type { IAutoMovieStagingInstant } from "@automovie/interface";

import { STAGE_START } from "./STAGE_START";

/** The moments that a stage gives to the acts on it: `start` at 0, and `close` where it has a length. */
export function stageMoments(seconds: number | undefined): readonly IAutoMovieStagingInstant[] {
  return [
    { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
    ...(seconds === undefined ? [] : [{ type: "instant" as const, id: "close", at: { type: "second" as const, second: seconds } }]),
  ];
}
