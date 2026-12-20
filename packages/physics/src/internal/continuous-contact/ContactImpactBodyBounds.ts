import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

/**
 * The bodies' instantaneous world bounds at one lockstep grid second, by
 * place: a body's conservative bounds at that second, or undefined at any
 * other second or for a body that supplies none.
 */
export type ContactImpactBodyBounds = (
  place: number,
  t: number,
) => IAutoMovieResolveContactEvents.IBounds | undefined;
