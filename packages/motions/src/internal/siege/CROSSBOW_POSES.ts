import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Crossbow `grip` poses in the shooting eye's aimed frame (+Y toward the
 * target, +Z world up), with the stock's `butt` to `rail` axis aligned along
 * the pose's +Z:
 *
 * - `aim`: stock shouldered with the grip 0.36 m ahead of and 0.09 m below the
 *   shooting eye so the butt meets the shoulder/cheek and the rail sights down
 *   the line of aim (provisional).
 * - `ready`: lowered ready carriage 0.30 m ahead and 0.52 m below the eye with
 *   the rail pitched 45 degrees down (provisional).
 * - `recoil`: stock kicked 0.02 m back and pitched 6 degrees up immediately
 *   after bolt release (provisional).
 */
export const CROSSBOW_POSES: Readonly<
  Record<"aim" | "ready" | "recoil", IAutoMovieRigidTransform>
> = {
  aim: {
    position: { x: 0, y: 0.36, z: -0.09 },
    rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  },
  ready: {
    position: { x: 0, y: 0.3, z: -0.52 },
    rotation: {
      x: -Math.sin((3 * Math.PI) / 8),
      y: 0,
      z: 0,
      w: Math.cos((3 * Math.PI) / 8),
    },
  },
  recoil: {
    position: { x: 0, y: 0.34, z: -0.075 },
    rotation: {
      x: -Math.sin((42 * Math.PI) / 180),
      y: 0,
      z: 0,
      w: Math.cos((42 * Math.PI) / 180),
    },
  },
};
