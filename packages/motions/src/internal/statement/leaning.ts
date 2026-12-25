import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The attitude of a trunk or a hull by its degrees: first over to the side, then nose up, then round to the left. */
export function leaning({ pitch = 0, yaw = 0, roll = 0 }: leaning.IAngles): IAutoMovieQuaternion {
  const [round, up, over] = [yaw, -pitch, roll].map((degrees: number): readonly [number, number] => {
    const half: number = (degrees * Math.PI) / 360;
    return [Math.cos(half), Math.sin(half)];
  }) as [readonly [number, number], readonly [number, number], readonly [number, number]];
  const [w, x, y, z] = [round[0] * up[0], round[0] * up[1], round[1] * up[0], -round[1] * up[1]] as const;
  return { x: x * over[0] + y * over[1], y: y * over[0] - x * over[1], z: z * over[0] + w * over[1], w: w * over[0] - z * over[1] };
}
export namespace leaning {
  /** Degrees: nose up, to the left, and over to the right side. */
  export interface IAngles {
    readonly pitch?: number;
    readonly yaw?: number;
    readonly roll?: number;
  }
}
