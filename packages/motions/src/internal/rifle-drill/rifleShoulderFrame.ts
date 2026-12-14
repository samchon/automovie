import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The identity rotation. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The world origin. */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A quarter turn about +X carrying the frame's +Z onto world +Y. */
const UP: IAutoMovieQuaternion = {
  x: -Math.SQRT1_2,
  y: 0,
  z: 0,
  w: Math.SQRT1_2,
};

/**
 * The shooting shoulder's aimed frame for two-handed rifle drill: at the
 * shooting side's shoulder (`rightUpperArm` or `leftUpperArm`), with `+Y`
 * aimed toward the target as the action starts and `+Z` world up.
 *
 * Anchoring at the shoulder link adapts automatically to body stature and to
 * standing or kneeling stances. With no target, a point 10 m ahead of the
 * root on the heading stands in.
 *
 * @param context The occurrence; its start second reads the target.
 * @param hand The shooting hand whose shoulder seats the rifle butt.
 * @param target What is aimed at or faced.
 * @returns The aimed shoulder frame target or an aiming finding.
 */
export function rifleShoulderFrame(
  context: IAutoMovieMotionHumanActionContext,
  hand: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget | undefined,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  const aimed: ReturnType<ReturnType<typeof context.prepareAim>> | undefined =
    target === undefined
      ? undefined
      : context.prepareAim(target)(context.offset);
  if (aimed?.success === false) return aimed;
  const value: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: { type: "link", link: `${hand}UpperArm` },
    toward:
      aimed === undefined
        ? {
            type: "offset",
            of: { type: "root" },
            transform: { position: { x: 0, y: 0, z: 10 }, rotation: IDENTITY },
          }
        : {
            type: "world",
            transform: {
              position: aimed.value.point,
              rotation: IDENTITY,
            },
          },
    roll: { type: "world", transform: { position: ORIGIN, rotation: UP } },
  };
  return {
    success: true,
    value,
    ...(aimed?.warnings === undefined ? {} : { warnings: aimed.warnings }),
  };
}
