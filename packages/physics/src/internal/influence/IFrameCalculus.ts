import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** What bounds how frames move that are carried by others, for one kind of bound. */
export interface IFrameCalculus<T> {
  /** Bound a stored movement over `[from, to)`, in which it has no knot. */
  readonly move: (move: AutoMoviePhysicsInfluencePreparing.IMove, from: number, to: number) => T;

  /** Bound a frame that rests at a place. */
  readonly stay: (place: IAutoMovieVector3) => T;

  /** Bound a frame that moves inside another one. */
  readonly carry: (carrier: T, own: T) => T;

  /** Bound a frame as another one sees it that moves too. */
  readonly relate: (own: T, seen: T) => T;

  /** Take the origin of one frame and the attitude of another one, or none, whose turning has no bound. */
  readonly align: (place: T, attitude: T | null) => T;

  /** Bound the mean of several origins, with the axes of the world. */
  readonly mean: (members: readonly T[], shares: readonly number[]) => T;
}
