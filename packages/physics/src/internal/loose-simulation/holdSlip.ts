import type { ILooseLever } from "./ILooseLever";
import type { ILooseSweep } from "./ILooseSweep";
import { pushLever } from "./pushLever";
import { weighLever } from "./weighLever";

/**
 * Take back the way by which one side has slipped, as far as the friction can.
 *
 * @param way Metres of the first side against the second across the touch.
 * @param most Greatest friction, newtons.
 * @reference Müller, Macklin, Chentanez, Jeschke and Kim, Detailed rigid body simulation with extended position
 *   based dynamics, Comput. Graph. Forum 39, 2020, section 3.5: the slip is taken back while the friction holds.
 */
export function holdSlip(
  sweep: ILooseSweep,
  lever: ILooseLever,
  way: readonly number[],
  most: number,
): IHeld {
  const size: number = Math.sqrt(
    way[0] * way[0] + way[1] * way[1] + way[2] * way[2],
  );
  if (!(size > 0)) return { force: [0, 0, 0], slips: false };
  const along: readonly number[] = way.map((value) => value / size);
  const light: number = weighLever(sweep, lever, along);
  if (light === 0) return { force: [0, 0, 0], slips: false };
  const slips: boolean = size > most * light;
  const pull: number = slips ? most : size / light;
  const force: readonly [number, number, number] = [
    -pull * along[0],
    -pull * along[1],
    -pull * along[2],
  ];
  pushLever(sweep, lever, force);
  return { force, slips };
}

/** What a friction did. */
interface IHeld {
  /** Newtons that the first side received. */
  readonly force: readonly [number, number, number];

  /** Whether it has reached its limit. */
  readonly slips: boolean;
}
