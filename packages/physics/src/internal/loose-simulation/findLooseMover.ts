import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseMover } from "./ILooseMover";

/**
 * Find what moves a link, or a frame that belongs to none, and list it once.
 *
 * A link is found among the led solids, and the first link of a led body by the movement of
 * its root.
 *
 * @param movers The list so far. What is new is added.
 * @returns Its number in the list, or -1 when nobody tells how it moves.
 */
export function findLooseMover(
  { bodies, led }: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies" | "led">,
  movers: ILooseMover[],
  frame: AutoMoviePhysicsInfluencePreparing.IFrameMoving | AutoMoviePhysicsInfluencePreparing.IFrameMade | { readonly type: "link"; readonly body: number; readonly link: number },
): number {
  // Nothing alone moves a frame that is made of others.
  if (frame.type === "made") return -1;
  if (frame.type === "moves")
    return movers.push({ body: -1, link: -1, move: frame.move }) -
    1;
  const { body, link } = frame;
  const known: number = movers.findIndex(
    (one) => one.body === body && one.link === link,
  );
  if (known >= 0) return known;
  const solid: AutoMoviePhysicsLooseSimulation.ILed | undefined = led.find(
    (one) => one.body === body && one.link === link,
  );
  if (solid) return movers.push({ body, link, move: solid.move }) - 1;
  const pieces = bodies.find((one) => one.body === body)?.pieces;
  if (
    link !== 0 ||
    !pieces ||
    pieces.holder >= 0 ||
    !pieces.place ||
    !pieces.attitude
  )
    return -1;
  return movers.push({ body, link, move: { place: pieces.place, attitude: pieces.attitude } }) -
    1;
}
