import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Something whose movement is finished and that a loose part meets or hangs on. */
export interface ILooseMover {
  /** Number of the body, or -1 for a frame that belongs to none. */
  readonly body: number;

  /** Number of the link, or -1. */
  readonly link: number;

  /** Its movement in the world. */
  readonly move: AutoMoviePhysicsInfluencePreparing.IMove;

  /** Prepared for repeated carrier readings during one lag request. */
  readonly readFrame?: (second: number, side: "left" | "right", out: Float64Array) => void;
}
