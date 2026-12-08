import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorFoot,
} from "@automovie/interface";

/**
 * A foot's sole socket by its point name.
 */
export function soleSocket(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]>,
): IAutoMovieHumanoidSurfaces.IFrame {
  const name: AutoMovieHumanoidSocket = `${point}${side === "left" ? "Left" : "Right"}`;
  return context.body.surfaces.sockets[name];
}
