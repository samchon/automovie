import { STATE } from "../free-flight/STATE";
import type { ILooseRigid } from "./ILooseRigid";
import { readMomentum } from "./readMomentum";

/** Read how lightly each rigid body moves, as `ILooseSweep.inerts` states it. */
export function inertsOf(
  rigids: readonly ILooseRigid[],
  states: Float64Array,
  second: number,
): Float64Array {
  const out: Float64Array = new Float64Array(7 * rigids.length);
  for (const [number, rigid] of rigids.entries()) {
    const [xx, yy, zz, yz, zx, xy]: ArrayLike<number> & Iterable<number> = readMomentum(
      rigid,
      states.subarray(STATE * number, STATE * (number + 1)),
      second,
    ).inertia;
    const [a, b, c]: readonly number[] = [
      yy * zz - yz * yz,
      zx * yz - xy * zz,
      xy * yz - yy * zx,
    ];
    const whole: number = xx * a + xy * b + zx * c;
    out.set(
      [
        1 / rigid.mass,
        a / whole,
        (xx * zz - zx * zx) / whole,
        (xx * yy - xy * xy) / whole,
        (xy * zx - xx * yz) / whole,
        c / whole,
        b / whole,
      ],
      7 * number,
    );
  }
  return out;
}
