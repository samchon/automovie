import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { ILooseLayer } from "../loose-simulation/ILooseLayer";
import { areaOfContact } from "../loose-simulation/areaOfContact";
import { pressMatter } from "../loose-simulation/pressMatter";

/**
 * Read on how wide a disk a ball lies when it is pressed on a surface.
 *
 * The depth follows from the push. Of an even spring it is its give times the push. Of a measured
 * layer it is found by halving, because the push rises with the depth. No patch is wider than the
 * layer lets the ball sink in, and a surface of which nobody knows how it gives way has none.
 *
 * @param radius Metres of the ball.
 * @returns Radius of the patch in metres, for a push in newtons.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: a ball on an elastic foundation.
 */
export function preparePatch(
  { compliance, pressed }: Pick<AutoMoviePhysicsImpact.IResponse, "compliance" | "pressed">,
  radius: number,
): (
  press: number,
) => number {
  if (!pressed)
    return (press) => (compliance === null ? 0 : Math.sqrt(2 * radius * Math.max(0, press) * compliance));
  const layers: readonly ILooseLayer[] = [{ side: 0, pressed }];
  function pushAt(depth: number): number {
    return pressMatter(
      { give: null, layers, sides: null },
      0,
      {
        area: areaOfContact({ edge: 0, round: 1, radius }, depth).area,
        part: 1,
      },
      depth,
    ).force;
  }
  // An even floor pushes back alike in every step, so the last answer mostly stands.
  let [known, wide]: [number, number] = [0, 0];
  return (press) => {
    if (press === known) return wide;
    let [low, high]: [number, number] = [0, pressed.greatest];
    if (press > 0)
      for (let turn: number = 0; turn < HALVINGS; ++turn) {
        const middle: number = (low + high) / 2;
        if (pushAt(middle) < press) low = middle;
        else high = middle;
      }
    [
      known,
      wide,
    ] = [press, press > 0 ? Math.min(radius, Math.sqrt(2 * radius * high)) : 0];
    return wide;
  };
}

/** Halvings after which a depth is known to the last bit. */
const HALVINGS: number = 53;
