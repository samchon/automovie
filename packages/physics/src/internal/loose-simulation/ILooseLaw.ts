import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** A field or a fluid that acts on the points of loose parts. */
export interface ILooseLaw {
  /** The law. */
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IField | AutoMoviePhysicsInfluencePreparing.ILaw.IFluid;

  /** Number of the mover that carries its frame. */
  readonly mover: number;

  /** The frame in that mover as a frame that stands, or `null` when it is the mover itself. */
  readonly own: Float64Array | null;

  /** Numbers of the matters that it reaches. */
  readonly matters: readonly number[];

  /** How the stream changes with the way along it, the height and the second, or `null`. */
  readonly vary: ((along: number, height: number, second: number) => number) | null;
}
