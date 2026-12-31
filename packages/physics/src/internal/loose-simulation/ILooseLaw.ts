import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IStreamShare } from "../influence/IStreamShare";
import type { ILooseEnd } from "./ILooseEnd";

/** A field or a fluid that acts on the points of loose parts. */
export interface ILooseLaw {
  /** The law. */
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IField | AutoMoviePhysicsInfluencePreparing.ILaw.IFluid;

  /** Its frame. */
  readonly frame: ILooseEnd;

  /** Numbers of the matters that it reaches. */
  readonly matters: readonly number[];

  /**
   * How the stream changes with the way along it, the height and the second, or `null`. Without the gusts of which it is made
   * nothing tells how fast it does.
   */
  readonly vary: (((along: number, height: number, second: number) => number) & Partial<Pick<IStreamShare, "harmonics">>) | null;

  /** Turns the frame into the plane of the waves near a place, or `null` for a plain surface. */
  readonly wave: ((
    second: number,
    place: readonly number[],
    frame: Float64Array,
  ) => void) | null;
}
