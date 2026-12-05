import type { IAutoMovieMotionHumanLexiconParams } from "@automovie/interface";

/**
 * The nocking's parameters with the arrow's own `nock` socket laid on the
 * receiver when the composition names none.
 * Parameter params: The nocking's parameters.
 * Returns: The parameters naming the arrow's socket.
 */
export function byNock(
  params: IAutoMovieMotionHumanLexiconParams["archery"]["nockArrow"],
): IAutoMovieMotionHumanLexiconParams["archery"]["nockArrow"] {
  return params.onto === undefined || params.onto.via !== undefined
    ? params
    : { ...params, onto: { ...params.onto, via: "nock" } };
}
