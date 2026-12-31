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
import type { IWaveChange } from "./IWaveChange";
import type { IWaveReader } from "./IWaveReader";
import { prepareWaveChange } from "./prepareWaveChange";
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
  precisionFailure?: (error: RangeError) => never,
): IWaveFrame | IKernelRefusal {
  const prepared = prepareFluidWaves(
    waves,
    AutoMovieGeometryMath.hypot(gravity.x, gravity.y, gravity.z),
    precisionFailure !== undefined,
  );
  if (!prepared.success) return prepared;
  if (prepared.warnings !== undefined && prepared.warnings.length > 0)
    onWarnings?.(prepared.warnings);
  const { value: sea } = prepared;
  let known: number | undefined;
  let read: ReturnType<AutoMoviePhysicsFluidWaves.IPrepared["frame"]>;
  // Force, entry and rate bounds revisit the same cells. Retain at most
  // one cubic's seven seconds and one solid's nine places per second.
  type Row = { x: number; z: number; value: AutoMoviePhysicsFluidWaves.ISample };
  const samples = precisionFailure ? new Map<number, Row[]>() : undefined;
  let cells: Row[] | undefined;
  /** How fast the waves can change, prepared when it is first asked for all bodies and bounds of the request. */
  let changes: IWaveChange | null | undefined;
  return Object.assign(write, {
    change: (): IWaveChange | null => {
      if (changes === undefined) changes = prepareWaveChange(waves, sea);
      return changes;
    },
    // A caller that names what failed reads and keeps every place by itself.
    ...(precisionFailure ? {} : { all }),
  });

  function write(second: number, place: readonly number[], frame: Float64Array): void {
    if (second !== known) {
      read = sea.frame(second);
      known = second;
      if (samples) {
        cells = samples.get(second);
        if (!cells) {
          if (samples.size === 7) samples.delete(samples.keys().next().value!);
          cells = [];
          samples.set(second, cells);
        }
      }
    }
    const [x, z] = locate(place, frame);
    lay(frame, x, z, sample(x, z));
  }

  function all(
    second: number,
    places: readonly (readonly number[])[],
    frames: readonly Float64Array[],
  ): void {
    const path: Float64Array = new Float64Array(3 * places.length);
    for (const [at, place] of places.entries())
      path.set([...locate(place, frames[at]!), second], 3 * at);
    for (const [at, found] of sea.series(path).entries())
      lay(frames[at]!, path[3 * at]!, path[3 * at + 1]!, found);
  }

  /** Horizontal coordinates of a place along the X and Z axes of the frame that carries the fluid. */
  function locate(place: readonly number[], frame: Float64Array): readonly [number, number] {
    const [dx, dy, dz]: readonly number[] = [0, 1, 2].map(
      (axis) => place[axis] - frame[axis],
    );
    return [
      frame[3] * dx + frame[6] * dy + frame[9] * dz,
      frame[5] * dx + frame[8] * dy + frame[11] * dz,
    ];
  }

  /** Move the carrying frame onto the surface as it was read at these coordinates. */
  function lay(
    frame: Float64Array,
    x: number,
    z: number,
    { height, normal: { x: a, y: b, z: c }, velocity }: AutoMoviePhysicsFluidWaves.ISample,
  ): void {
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
  }

  function sample(x: number, z: number): AutoMoviePhysicsFluidWaves.ISample {
    if (!precisionFailure) return read(x, z);
    if (cells)
      for (const cell of cells)
        if (cell.x === x && cell.z === z) return cell.value;
    try {
      const value = read(x, z);
      if (cells && cells.length < 9) cells.push({ x, z, value });
      return value;
    } catch (error) {
      if (error instanceof RangeError)
        return precisionFailure(new RangeError(`At second ${known} and horizontal coordinates (${x}, ${z}) in metres, the wave reader reported "${error.message}"`));
      throw error;
    }
  }
}

/** Writes the frame of the surface as it lies at a place, over the frame that carries the fluid. */
interface IWaveFrame extends IWaveReader {
  /** Prepares how fast the waves can change, or gives `null` where nothing bounds that. */
  readonly change: () => IWaveChange | null;
}
