import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { ILeverGap } from "./ILeverGap";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISoakGap } from "./ISoakGap";
import type { IWaveGap } from "./IWaveGap";
import { boundMeeting } from "./boundMeeting";
import { brakeGap } from "./brakeGap";
import { meetGap } from "./meetGap";
import { pushGap } from "./pushGap";
import { readSpeed } from "./readSpeed";
import { sizeTimes } from "./sizeTimes";

/**
 * Add the change of what bears the eight parts of a solid in a fluid that ends at its surface.
 *
 * Each part is borne by what it displaces, and settled along the normal of the surface by its damping. The damping goes against the
 * speed of the part, so its change with that speed is a loss where the state does not move the fluid.
 *
 * @param soak How the solid lies in the fluid, each part with the share that is borne. The damping follows from the whole wet share,
 *   also where other fluids take some of it.
 * @param frame Frame of the link of the solid at the begin.
 * @param water The frame that carries the fluid. Each part tells the surface near it.
 * @param length Seconds of the time.
 * @param mass Kilograms of the fluid that a whole part displaces.
 * @param settles Share of critical damping, not below 0.
 * @param isLoss Whether the state does not move the fluid.
 * @param lead Bounds the way from the root to a part.
 * @param weigh Bounds the weight of a kilogram of the fluid at a part.
 */
export function bearGap(
  sum: IInfluenceGap,
  soak: ISoakGap,
  frame: Float64Array,
  water: IMovedFrame,
  length: number,
  mass: number,
  settles: number,
  isLoss: boolean,
  lead: (part: ISoakGap.IPart) => ILeverGap,
  weigh: (part: ISoakGap.IPart) => { readonly read: number; readonly change: number; readonly strays: number },
): IInfluenceGap {
  const { frame: carrier }: IMovedFrame = water;
  let all: IInfluenceGap = sum;
  for (const part of soak.parts) {
    const { place, moved, goes, share, change }: ISoakGap.IPart = part;
    const most: number = Math.min(1, (share + change) * (1 + SPARE));
    if (most === 0) continue;
    const weight: ReturnType<typeof weigh> = weigh(part);
    const heavy: number = (weight.read + weight.strays + weight.change) * (1 + SPARE);
    const brake: ReturnType<typeof brakeGap> = brakeGap(soak, part.span, settles, weight, share);
    const { plane, change: waved, strays: waves, fastest }: IWaveGap = part.water;
    const [vx, vy, vz]: readonly [number, number, number] = readSpeed(frame, place);
    const [wx, wy, wz]: readonly [number, number, number] = readSpeed(plane, place);
    const far: number = (
      upperHypot3(place[0] - carrier[0]!, place[1] - carrier[1]!, place[2] - carrier[2]!) +
      sizeTimes(goes.speed + water.goes.speed, length)
    ) * (1 + SPARE);
    /** Greatest speed of the part against the fluid in the state that is read. */
    const passes: number = boundMeeting(
      upperHypot3(vx - wx, vy - wy, vz - wz), goes, water.goes, far, length, { strays: waves.flow, greatest: fastest },
    );
    const meets: ReturnType<typeof meetGap> = meetGap(far, moved, water.moved);
    /** How far the normal turns with the surface and with its waves, and the change of the speed along it. */
    const tilts: number = Math.min(2, (water.moved.turn + waved.lean) * (1 + SPARE));
    const sinks: number = (meets.placed + waved.flow + sizeTimes(tilts, passes)) * (1 + SPARE);
    /** Kilograms per second in the state that is read, the most of them, and their change. */
    const damped: number = sizeTimes(share, brake.read);
    const strongest: number = sizeTimes(most, brake.greatest) * (1 + SPARE);
    const damps: number = (sizeTimes(change, brake.greatest) + brake.loaded) * (1 + SPARE);
    const sped: number = sizeTimes(mass, sizeTimes(strongest, meets.sped)) * (1 + SPARE);
    all = pushGap(
      all,
      lead(part),
      sizeTimes(
        mass,
        sizeTimes(most, heavy) + sizeTimes(strongest, (passes + sinks + meets.sped) * (1 + SPARE)),
      ) * (1 + SPARE),
      {
        placed: sizeTimes(mass, (
          sizeTimes(change, heavy) +
          sizeTimes(share, weight.change) +
          sizeTimes(damps, (passes + sinks) * (1 + SPARE)) +
          sizeTimes(damped, sinks) +
          sizeTimes(damped, sizeTimes(passes, tilts))
        ) * (1 + SPARE)) * (1 + SPARE),
        sped,
        driven: isLoss ? 0 : sped,
      },
    );
  }
  return all;
}
