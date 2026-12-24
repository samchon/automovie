import { FRAME } from "./FRAME";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidSurface } from "./IFluidSurface";
import { readPoint } from "./readPoint";
import { turnVector } from "./turnVector";

/**
 * Read how a solid lies in a fluid by the middles of its eight parts.
 *
 * Each part comes in evenly over its own height, so a block that lies level is borne by its depth, and
 * one that leans or lies on a slope is borne more on its lower side.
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
  return Array.from({ length: 8 }, (_, corner): IFlowPoint => {
    const [x, y, z]: readonly number[] = middle.map((value, axis) =>
      arms.reduce(
        (sum, arm, index) =>
          corner & (1 << index) ? sum + arm[axis] : sum - arm[axis],
        value,
      ),
    );
    const surface: Float64Array = carrier.slice();
    wave?.(second, [x, y, z], surface);
    const [nx, ny, nz]: readonly number[] = [
      surface[4],
      surface[7],
      surface[10],
    ];
    const height: number = (x - surface[0]) * nx +
      (y - surface[1]) * ny +
      (z - surface[2]) * nz;
    const span: number = arms.reduce(
      (sum, arm) => sum + Math.abs(arm[0] * nx + arm[1] * ny + arm[2] * nz),
      0,
    );
    const over: number = Math.max(2 * span, width);
    return {
      place: [x, y, z],
      share: over > 0
        ? Math.min(1, Math.max(0, 1 / 2 - height / over))
        : height < 0
          ? 1
          : 0,
      height,
      span,
      surface,
    };
  });
}
