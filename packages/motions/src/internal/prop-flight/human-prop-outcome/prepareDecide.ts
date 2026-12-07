import type {
  IAutoMovieBody,
  IAutoMovieBodyContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieProjectileContinue,
} from "@automovie/interface";

import { radius as humanPropOutcomeRadius } from "./radius";
import { rebound as humanPropOutcomeRebound } from "./rebound";

/**
 * What a contact does by the body's data: stick, pass, bounce or roll, or
 * nothing, so it stays where it struck.
 * Parameter prop: The flying prop.
 * Returns: Of what it struck, the engine's outcome, or undefined to stay.
 * When a potential rebound has no declared normal
 * restitution or an invalid ratio.
 */
export function prepareDecide(
  prop: IAutoMovieMotionHumanProp,
  size: number | undefined = humanPropOutcomeRadius(prop),
): (
  struck: IAutoMovieMotionHumanPropFlight.IStruck,
) => IAutoMovieProjectileContinue.IOutcome | undefined {
  const body: IAutoMovieBody | undefined = prop.body;
  if (body === undefined) return (): undefined => undefined;
  const contact: IAutoMovieBodyContact | undefined =
    body.contact ?? undefined;
  const embed: number | undefined = contact?.embed;
  return (
    struck: IAutoMovieMotionHumanPropFlight.IStruck,
  ): IAutoMovieProjectileContinue.IOutcome | undefined =>
    embed === undefined
      ? humanPropOutcomeRebound(prop, body, contact, size, struck)
      : { kind: "stick", depth: embed };
}
