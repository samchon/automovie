import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { prepareResolveContactEventsCertified } from "./prepareResolveContactEventsCertified";

/**
 * Prepare the mutual stops of several moving weapons against several bodies.
 *
 * Delegates to {@link prepareResolveContactEventsCertified} and returns the
 * resolved stops in time order. Consumers requiring interval certification
 * should call `prepareResolveContactEventsCertified` directly to inspect
 * undecided spans.
 */
export function prepareResolveContactEvents(
  input: Omit<IAutoMovieResolveContactEvents.IInput, "start" | "end">,
): (start: number, end: number) => IAutoMovieResolveContactEvents.IEvent[] {
  const resolve = prepareResolveContactEventsCertified(input);
  return (
    start: number,
    end: number,
  ): IAutoMovieResolveContactEvents.IEvent[] =>
    resolve(start, end).events;
}
