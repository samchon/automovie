import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import type { IRigidMomentum } from "./IRigidMomentum";
import { MOMENTA } from "./MOMENTA";
import { addBlock } from "./addBlock";
import { readMomentum } from "./readMomentum";

/**
 * Write weight, outside forces and what the change of the momentum of rigid bodies needs.
 *
 * The change of the outside forces and of the inertia with the place is left out of the
 * system. That changes the number of rounds and not the answer.
 *
 * @param outside Forces beside weight on each of them.
 * @param states Thirteen numbers for each rigid body at the present places, speeds too.
 * @param from The state at the begin of the step.
 * @param near Share of it in what lies behind.
 * @param far Share of the state before it.
 * @param reach Seconds that turn what is left into a rate.
 * @param kicks Newton seconds and newton metre seconds about each root that the step takes in.
 * @param second The end of the step, just before it when something jumps there.
 * @param roots The root of each of them there, from {@link writeRoots}.
 */
export function writeRigids(
  { props: { gravity }, rigids, work }: ILooseCase,
  system: ILooseSystem,
  outside: ILooseSpan["outside"],
  states: Float64Array,
  from: ILooseState,
  near: number,
  far: number,
  reach: number,
  kicks: Float64Array,
  second: number,
  roots: readonly Float64Array[],
  rate: number = reach,
): void {
  if (!(system.activeRigids ?? rigids.length)) return;
  const { right, scratch, elimination: { starts } } = system;
  const pull: readonly [number, number, number] = [
    gravity.x,
    gravity.y,
    gravity.z,
  ];
  // Assembly finishes before elimination. A six-wide pivot has room
  // for the mass block, wrench and momentum calculation together.
  const size = 36 + 6 + 24 + MOMENTA;
  const shared = scratch && scratch.length >= size ? scratch : undefined;
  const release = shared ? undefined : work?.reserve(size * Float64Array.BYTES_PER_ELEMENT);
  try {
    const buffer = shared ?? new Float64Array(size);
    const block = buffer.subarray(0, 36);
    block.fill(0);
    const force = buffer.subarray(36, 42);
    const momentum = buffer.subarray(42, size);
    const inertScale: number = 1 / (reach * rate);
    for (let number: number = 0; number < rigids.length; ++number) {
      if (system.rigids[number] < 0) continue;
      const rigid = rigids[number]!;
      const { mass } = rigid;
      const acting = outside[number];
      rigid.watch?.(states, from.places);
      const node: number = system.rigids[number]!;
      const to: number = starts[node]!;
      const at: number = STATE * number;
      const state: Float64Array = states.subarray(at, at + STATE);
      // turnInertia returns a fresh symmetric matrix for this body.
      const done = work?.reserve(6 * Float64Array.BYTES_PER_ELEMENT);
      try {
        const { values, inertia }: IRigidMomentum = readMomentum(
          rigid,
          state,
          second,
          momentum,
        );
        const momAt: number = MOMENTA * number;
        for (let axis: number = 0; axis < 3; ++axis) {
          // The two history weights sum to one. Subtract speeds first so
          // a common translation cannot supply a fictitious force.
          const speed = from.rigids[at + 7 + axis]!;
          const previous = from.rigidsBefore[at + 7 + axis]!;
          const drive = far === 0 || previous === speed ? speed : speed + far * (previous - speed);
          right[to +
            axis]! +=
            mass * (pull[axis]! -
            (state[7 +
            axis]! -
            drive) / rate);
          right[to + 3 + axis]! -=
            (values[axis]! -
              near * from.momenta[momAt +
              axis]! -
              far * from.momentaBefore[momAt +
              axis]!) / rate;
        }
        if (acting) {
          const root: Float64Array = roots[number]!;
          force.fill(0);
          acting.read(second, root, force);
          const x: number = root[0]! - state[0]!;
          const y: number = root[1]! - state[1]!;
          const z: number = root[2]! - state[2]!;
          const u: number = force[0]! + kicks[6 * number]! / rate;
          const v: number = force[1]! + kicks[6 * number + 1]! / rate;
          const w: number = force[2]! + kicks[6 * number + 2]! / rate;
          const a: number = force[3]! + kicks[6 * number + 3]! / rate;
          const b: number = force[4]! + kicks[6 * number + 4]! / rate;
          const c: number = force[5]! + kicks[6 * number + 5]! / rate;
          right[to]! += u;
          right[to + 1]! += v;
          right[to + 2]! += w;
          right[to + 3]! += a + y * w - z * v;
          right[to + 4]! += b + z * u - x * w;
          right[to + 5]! += c + x * v - y * u;
        }

        block[0] = mass;
        block[7] = mass;
        block[14] = mass;
        const [xx, yy, zz, yz, zx, xy] = inertia;
        block[21] = xx;
        block[22] = xy;
        block[23] = zx;
        block[27] = xy;
        block[28] = yy;
        block[29] = yz;
        block[33] = zx;
        block[34] = yz;
        block[35] = zz;
        addBlock(system, node, node, block, inertScale);
      } finally {
        done?.();
      }
    }
  } finally {
    release?.();
  }
}
