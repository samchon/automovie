import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieHumanoidSurfaces, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";
import { humanFootOffsetArticulated } from "./humanFootOffsetArticulated";

/*
 * Resolve actual rest/socket geometry once, then evaluate actual toe flexion.
 * MTP queries return fresh subtraction values and foot-owned sockets retain
 * their ordinary borrowed point. The body geometry must stay unchanged until
 * the caller releases this bounded reader with its action; no query is
 * stored.
 */
export function prepareHumanFootOffset(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  point: HumanFootOffsetPreparePoint,
): (toes: number) => IAutoMovieVector3 {
  const foot: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
  if (point === "mtp") {
    const joint: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      body.rest[AutoMovieEngineBoneIndex[`${side}Toes`]]!,
      foot,
    );
    return (_toes: number): IAutoMovieVector3 => ({ ...joint });
  }
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`${point}${side === "left" ? "Left" : "Right"}`];
  if (socket.bone === `${side}Foot`)
    return (_toes: number): IAutoMovieVector3 => socket.point;
  const joint: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    body.rest[AutoMovieEngineBoneIndex[socket.bone]]!,
    foot,
  );
  return (toes: number): IAutoMovieVector3 =>
    humanFootOffsetArticulated(joint, socket.point, toes);
}

type HumanFootOffsetPreparePoint = "heel" | "ball" | "toe" | "sole" | "mtp";
