import type { IAutoMovieStagingInterval } from "@automovie/interface";

import type { StatementDraft } from "./StatementDraft";
import { measured } from "./measured";

/** The wish that the common weight of bodies stays over what bears them. No body asks for none. */
export function balancing(
  bodies: readonly string[],
  interval: IAutoMovieStagingInterval,
): readonly StatementDraft[] {
  return bodies.length === 0
    ? []
    : [measured("balance", interval, { type: "support", bodies }, { least: 0 })];
}
