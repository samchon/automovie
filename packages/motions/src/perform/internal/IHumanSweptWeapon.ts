import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A prepared weapon swept over the film: live over a stated window, and placed
 * by its carrier alone, whatever stops a search has found.
 */
export interface IHumanSweptWeapon extends IAutoMovieResolveContactEvents.IWeapon {
  /* When it starts to be live, film seconds. */
  from: number;

  /* When it stops being live, film seconds. */
  to: number;

  /* Its tip at a film second, world metres. */
  position(seconds: number): IAutoMovieVector3;

  /* Its other end at a film second, world metres. */
  tail(seconds: number): IAutoMovieVector3;
}
