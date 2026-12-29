import { FRAME } from "./FRAME";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidSurface } from "./IFluidSurface";
import { readPoint } from "./readPoint";
import { turnVector } from "./turnVector";

/**
 * Read how a solid lies in a fluid by the middles of its eight parts.
 *
 * The projection of a cell onto the normal is a sum of three uniform
 * intervals. Combine the two smaller ones, keeping the full span. The
 * resulting trapezoidal density is exact for a tilt about one cell axis.
 *
 * @param frames Frames of the links of its body.
 * @param carrier The frame that carries the fluid at that second.
 * @param width Metres over which a part comes in at least, 0 for a part that lies level to come in at once.
 */
export function readFlowPoints(
  { link, centre, axes, half }: IFlowSolid,
  frames: Float64Array,
  second: number,
  carrier: Float64Array,
  { wave }: IFluidSurface,
  width: number,
): readonly IFlowPoint[] {
  const own: Float64Array = frames.subarray(FRAME * link, FRAME * (link + 1));
  const middle: readonly [number, number, number] = readPoint(own, 0, centre);
  const arms: readonly (readonly number[])[] = axes.map((axis, index) =>
    turnVector(own, axis, half[index] / 2),
  );
  // Without waves, every corner shares the read-only carrier plane and cell span directly
  // without copying carrier's 18 floats 8 times per solid.
  if (wave === null) {
    const cx: number = carrier[0]!;
    const cy: number = carrier[1]!;
    const cz: number = carrier[2]!;
    const nx: number = carrier[4]!;
    const ny: number = carrier[7]!;
    const nz: number = carrier[10]!;
    let span: number = 0;
    let largest: number = 0;
    for (const arm of arms) {
      const reach: number = Math.abs(arm[0]! * nx + arm[1]! * ny + arm[2]! * nz);
      span += reach;
      largest = Math.max(largest, reach);
    }
    const major: number = Math.max(largest, span - largest);
    const minor: number = span - major;
    const wideStep: boolean = width > 2 * span;
    return Array.from({ length: 8 }, (_, corner): IFlowPoint => {
      const [x, y, z]: readonly number[] = middle.map((value, axis) =>
        arms.reduce(
          (sum, arm, index) =>
            corner & (1 << index) ? sum + arm[axis]! : sum - arm[axis]!,
          value,
        ),
      );
      const height: number = (x - cx) * nx + (y - cy) * ny + (z - cz) * nz;
      const depth: number = span - Math.abs(height);
      const tail: number = depth <= 0
        ? 0
        : depth < 2 * minor
          ? (depth / minor) * (depth / major) / 8
          : (depth - minor) / (2 * major);
      return {
        place: [x, y, z],
        share: wideStep
          ? Math.min(1, Math.max(0, 1 / 2 - height / width))
          : height < 0
            ? 1 - tail
            : tail,
        height,
        span,
        surface: carrier,
      };
    });
  }
  return Array.from({ length: 8 }, (_, corner): IFlowPoint => {
    const [x, y, z]: readonly number[] = middle.map((value, axis) =>
      arms.reduce(
        (sum, arm, index) =>
          corner & (1 << index) ? sum + arm[axis]! : sum - arm[axis]!,
        value,
      ),
    );
    const surface: Float64Array = carrier.slice();
    wave(second, [x, y, z], surface);
    const [nx, ny, nz]: readonly number[] = [
      surface[4]!,
      surface[7]!,
      surface[10]!,
    ];
    const height: number = (x - surface[0]!) * nx +
      (y - surface[1]!) * ny +
      (z - surface[2]!) * nz;
    let span: number = 0;
    let largest: number = 0;
    for (const arm of arms) {
      const reach: number = Math.abs(arm[0]! * nx + arm[1]! * ny + arm[2]! * nz);
      span += reach;
      largest = Math.max(largest, reach);
    }
    const major: number = Math.max(largest, span - largest);
    const minor: number = span - major;
    const depth: number = span - Math.abs(height);
    const tail: number = depth <= 0
      ? 0
      : depth < 2 * minor
        ? (depth / minor) * (depth / major) / 8
        : (depth - minor) / (2 * major);
    return {
      place: [x, y, z],
      share: width > 2 * span
        ? Math.min(1, Math.max(0, 1 / 2 - height / width))
        : height < 0
          ? 1 - tail
          : tail,
      height,
      span,
      surface,
    };
  });
}
