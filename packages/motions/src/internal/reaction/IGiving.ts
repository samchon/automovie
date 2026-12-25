import type { IShown } from "../expression/IShown";
import type { SIGNS } from "../sign/SIGNS";

/** How a body that stands gives way along some way and comes back, over feet that stay. */
export interface IGiving {
  /** Degrees by which the trunk leans along the way. Negative, against it. */
  readonly lean: number;

  /** Legs by which the hips go along the way. Negative, against it. */
  readonly goes: number;

  /** Legs by which the hips sink. They do not when absent. */
  readonly sinks?: number;

  /** Degrees of further joints by `joint.axis`. */
  readonly bends?: IShown;

  /** A sign in which both hands do the same meanwhile. Absent, further statements or nobody say it. */
  readonly hands?: keyof typeof SIGNS;

  /** Weights of the face. */
  readonly face?: IShown;

  /** Seconds until it has given way, of staying there, and until it stands again. */
  readonly times: readonly [rises: number, holds: number, recovers: number];
}
