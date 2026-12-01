import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";

/*
 * A foot's three sole sockets on displayed bones, heel first, each placed on
 * the bone it rides: the toe socket of a profile with jointed toes moves with
 * the toes bone, not with the foot.
 * Parameter body: The body.
 * Parameter bones: The displayed bones.
 * Parameter side: The foot.
 * Returns: The heel, the ball and the toe.
 */
export function humanFootSockets(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanFoot.ISocket[] {
  return (["heel", "ball", "toe"] as const).map(
    (
      socket: IAutoMovieMotionHumanFoot.Socket,
    ): IAutoMovieMotionHumanFoot.ISocket => {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        body.surfaces.sockets[
          `${socket}${side === "left" ? "Left" : "Right"}`
        ];
      return {
        socket,
        point: AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
          frame,
          bones[AutoMovieEngineBoneIndex[frame.bone]]!,
        ),
      };
    },
  );
}
