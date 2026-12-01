import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieHumanoidSurfaces, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";
import { humanFootOffsetArticulated } from "./humanFootOffsetArticulated";

/*
 * Read a sole point in ankle-local metres with its actual toe articulation.
 * Parameter body: The canonical body owning rest joints and sole sockets.
 * Parameter side: The foot.
 * Parameter point: The sole socket, or the metatarsophalangeal joint itself.
 * Parameter toes: Toe flexion in degrees, positive lifting the toes; zero when
 * absent.
 * Returns: The original ankle-local offset; a foot-owned socket keeps its
 * borrowed point, while articulated/joint offsets are fresh.
 */
export function humanFootOffset(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  point: HumanFootOffsetPoint,
  toes: number = 0,
): IAutoMovieVector3 {
  const foot: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
  if (point === "mtp")
    return AutoMovieEngineVector3.subtract(body.rest[AutoMovieEngineBoneIndex[`${side}Toes`]]!, foot);
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`${point}${side === "left" ? "Left" : "Right"}`];
  if (socket.bone === `${side}Foot`) return socket.point;
  const joint: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    body.rest[AutoMovieEngineBoneIndex[socket.bone]]!,
    foot,
  );
  return humanFootOffsetArticulated(joint, socket.point, toes);
}

type HumanFootOffsetPoint = "heel" | "ball" | "toe" | "sole" | "mtp";
