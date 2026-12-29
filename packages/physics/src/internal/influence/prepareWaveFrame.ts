import {
  AutoMovieGeometryMath,
  type IAutoMovieGeometryKernelError,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { prepareFluidWaves } from "../fluid-waves/prepareFluidWaves";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { turnVector } from "./turnVector";

/**
 * Prepare how the surface of a fluid lies near a place while waves run over it.
 *
 * Near one place a surface of waves is a plane. That plane rises, falls and leans with the water, so a
 * thing that floats is borne, tilted and taken along by whatever reads a plane. It holds for a
 * thing that is small beside the waves. A greater one is read solid by solid.
 *
 * The waves are stated in the axes of the frame that carries the fluid, with their level above its XZ
 * plane. They run over that frame wherever it goes.
 *
 * @param gravity Metres per second squared, which the waves run by.
 * @returns The writer, or why the waves cannot be read. Its frame has its origin on the surface next to the
 *   place, along Y of the carrier, and moves with the water there.
 */
export function prepareWaveFrame(
  waves: NonNullable<IAutoMovieStagingInfluenceFluid["waves"]>,
  gravity: IAutoMovieVector3,
  onWarnings?: (
    warnings: readonly IAutoMovieGeometryKernelError<AutoMoviePhysicsFluidWaves.RefusalKind>[],
  ) => void,
): IWaveFrame | IKernelRefusal {
  const prepared = prepareFluidWaves(
    waves,
    AutoMovieGeometryMath.hypot(gravity.x, gravity.y, gravity.z),
  );
  if (!prepared.success) return prepared;
  if (prepared.warnings !== undefined && prepared.warnings.length > 0)
    onWarnings?.(prepared.warnings);
  let known: number | undefined;
  let read: ReturnType<AutoMoviePhysicsFluidWaves.IPrepared["frame"]>;
  return (second, place, frame): void => {
    if (second !== known) {
      read = prepared.value.frame(second);
      known = second;
    }
    const [dx, dy, dz]: readonly number[] = [0, 1, 2].map(
      (axis) => place[axis] - frame[axis],
    );
    const x: number = frame[3] * dx + frame[6] * dy + frame[9] * dz;
    const z: number = frame[5] * dx + frame[8] * dy + frame[11] * dz;
    const { height, normal: { x: a, y: b, z: c }, velocity } = read(x, z);

    const arm: readonly number[] = turnVector(frame, { x, y: height, z }, 1);
    const flows: readonly number[] = turnVector(frame, velocity, 1);
    const [wx, wy, wz] = frame.subarray(15, 18);
    const carried: readonly number[] = [
      wy * arm[2] - wz * arm[1],
      wz * arm[0] - wx * arm[2],
      wx * arm[1] - wy * arm[0],
    ];
    for (let axis: number = 0; axis < 3; ++axis) {
      frame[axis] += arm[axis];
      frame[12 + axis] += carried[axis] + flows[axis];
    }
    // The least turn from up to the normal, whose upward part is always above 0.
    const lean: number = 1 / (1 + b);
    for (let row: number = 3; row < 12; row += 3) {
      const [p, q, r] = frame.subarray(row, row + 3);
      frame[row] = p * (1 - a * a * lean) - q * a - r * a * c * lean;
      frame[row + 1] = p * a + q * b + r * c;
      frame[row + 2] = r * (1 - c * c * lean) - q * c - p * a * c * lean;
    }
  };
}

/** Writes the frame of the surface as it lies at a place, over the frame that carries the fluid. */
type IWaveFrame = (
  second: number,
  place: readonly number[],
  frame: Float64Array,
) => void;
