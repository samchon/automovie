import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IShown } from "../expression/IShown";
import type { SIGNS } from "../sign/SIGNS";

/** How a body that stands gives way along some way and comes back, over feet that stay. A table states plain numbers, and an act also takes drawn or tabled ones. */
export interface IGiving<Quantity extends IAutoMovieStagingNumber = number> {
  /** Degrees by which the trunk leans along the way. Negative, against it. */
  readonly lean: Quantity;

  /** Legs by which the hips go along the way. Negative, against it. */
  readonly goes: Quantity;

  /** Legs by which the hips sink. They do not when absent. */
  readonly sinks?: Quantity;

  /** Degrees of further joints by `joint.axis`. */
  readonly bends?: IShown<Quantity>;

  /** A sign in which both hands do the same meanwhile. Absent, further statements or nobody say it. */
  readonly hands?: keyof typeof SIGNS;

  /** Weights of the face. */
  readonly face?: IShown<Quantity>;

  /** Seconds until it has given way, of staying there, and until it stands again. */
  readonly times: readonly [rises: Quantity, holds: Quantity, recovers: Quantity];
}
