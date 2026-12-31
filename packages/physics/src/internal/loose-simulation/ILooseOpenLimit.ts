import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** A limit that may be passed between the seconds that were read. */
export interface ILooseOpenLimit extends Pick<
  AutoMoviePhysicsInfluencePreparing.ILimit,
  "statement" | "type"
> {
  /** The second behind which it is not proved that it is kept. */
  readonly second: number;
}
